import assert from 'node:assert/strict'
import { test } from 'node:test'

// The compiler boots its vendored core lazily and touches DOM globals while
// registering effects; stub just enough of the browser surface to stay offline.
globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis
globalThis.document ||= {
  body: { appendChild() {} },
  createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
  createElementNS: () => ({ style: {} }),
  head: { appendChild() {} },
}

const { compileProgram } = await import('../src/runtime/engine.js')

const compile = (lines) =>
  compileProgram(['search synth, synth3d, render', ...lines, 'render(o0)'].join('\n'))

const spec = (compiled, surface) => {
  const texture = compiled.textures.get(`global_${surface}`)
  assert.ok(texture, `global_${surface} must be allocated`)
  return texture
}

const render3dFor = (compiled, surface) =>
  compiled.passes.find(
    (pass) => pass.effectKey === 'render.render3d' && pass.inputs?.volumeCache === `global_${surface}`,
  )

// A volume/geometry copy takes its atlas size from the source at copy time.
// Overwriting the source surface afterwards with a differently sized volume must
// not retroactively re-size the copy: the copy keeps the atlas it was made from.
const COPY_THEN_OVERWRITE = [
  // Source: 16^3 volume published as vol0/geo0.
  'noise3d(_id: "a", volumeSize: x16).write3d(vol0, geo0)',
  // Copy vol0/geo0 into vol1/geo1 while vol0 still holds the x16 atlas.
  'read3d(vol0, geo0).write3d(vol1, geo1)',
  // Overwrite the source surface with a 32^3 volume.
  'noise3d(_id: "b", volumeSize: x32).write3d(vol0, geo0)',
  // Read back the copy, not the source.
  'read3d(vol1, geo1).render3d().write(o1)',
]

const copied = await compile(COPY_THEN_OVERWRITE)

test('a copied volume keeps its source atlas size after the source is overwritten', () => {
  const source = spec(copied, 'vol0')
  const copy = spec(copied, 'vol1')

  // The overwritten source now carries the x32 atlas.
  assert.equal(source.width.param, 'volumeSize_id_b@synth3d.noise3d')
  assert.equal(source.height.param, 'volumeSize_id_b@synth3d.noise3d')

  // The copy still carries the x16 atlas it was copied from.
  assert.equal(copy.width.param, 'volumeSize_id_a@synth3d.noise3d')
  assert.equal(copy.height.param, 'volumeSize_id_a@synth3d.noise3d')
  assert.notEqual(copy.width.param, source.width.param)
})

test('a copied geometry keeps its source atlas size after the source is overwritten', () => {
  const source = spec(copied, 'geo0')
  const copy = spec(copied, 'geo1')

  assert.equal(source.width.param, 'volumeSize_id_b@synth3d.noise3d')
  assert.equal(copy.width.param, 'volumeSize_id_a@synth3d.noise3d')
  assert.equal(copy.height.param, 'volumeSize_id_a@synth3d.noise3d')
})

test('the reader of the copy is sized by the copy, not by the overwritten source', () => {
  const renders = copied.passes.filter((pass) => pass.effectKey === 'render.render3d')
  const reader = render3dFor(copied, 'vol1')
  assert.ok(reader, 'the render3d must read global_vol1')
  assert.equal(reader.uniforms.volumeSize, 16)
  assert.equal(reader.uniforms['volumeSize_id_a@synth3d.noise3d'], 16)

  // Exactly one blit publishes the copy; it reads the source surface.
  const vol1Writer = copied.passes.find((pass) => pass.outputs?.color === 'global_vol1')
  assert.equal(vol1Writer.inputs.src, 'global_vol0')
  assert.equal(renders.length, 1)
})

// Distinct names stay isolated: two volumes and two geometries, no copies.
const ISOLATED = [
  'noise3d(_id: "a", volumeSize: x16).write3d(vol2, geo2)',
  'noise3d(_id: "b", volumeSize: x32).write3d(vol3, geo3)',
  'read3d(vol2, geo2).render3d().write(o0)',
]

const isolated = await compile(ISOLATED)

test('distinct named volume/geometry buffers remain isolated', () => {
  const vol2 = spec(isolated, 'vol2')
  const vol3 = spec(isolated, 'vol3')
  const geo2 = spec(isolated, 'geo2')
  const geo3 = spec(isolated, 'geo3')

  assert.equal(vol2.width.param, 'volumeSize_id_a@synth3d.noise3d')
  assert.equal(vol3.width.param, 'volumeSize_id_b@synth3d.noise3d')
  assert.equal(geo2.width.param, 'volumeSize_id_a@synth3d.noise3d')
  assert.equal(geo3.width.param, 'volumeSize_id_b@synth3d.noise3d')
  assert.notEqual(vol2.width.param, vol3.width.param)

  // Each surface has exactly one writer, sourced from its own generator.
  const writers = isolated.passes.filter((pass) => /^global_(vol|geo)\d$/.test(pass.outputs?.color || ''))
  assert.equal(writers.length, 4)
  const bySurface = Object.fromEntries(writers.map((pass) => [pass.outputs.color, pass.inputs.src]))
  assert.equal(bySurface.global_vol2, 'id_a@synth3d.noise3d_volumeCache')
  assert.equal(bySurface.global_geo2, 'id_a@synth3d.noise3d_geoBuffer')
  assert.equal(bySurface.global_vol3, 'id_b@synth3d.noise3d_volumeCache')
  assert.equal(bySurface.global_geo3, 'id_b@synth3d.noise3d_geoBuffer')

  const reader = render3dFor(isolated, 'vol2')
  assert.ok(reader)
  assert.equal(reader.uniforms.volumeSize, 16)
})

const blits = (compiled) =>
  compiled.passes.filter((pass) => /^global_(vol|geo)\d$/.test(pass.outputs?.color || ''))

// The same copy rule must hold in the shrinking direction: a copy of a large
// source keeps the large atlas even though the source later becomes small.
const SHRINKING_SOURCE = [
  'noise3d(_id: "a", volumeSize: x128).write3d(vol0, geo0)',
  'read3d(vol0, geo0).write3d(vol1, geo1)',
  'noise3d(_id: "b", volumeSize: x16).write3d(vol0, geo0)',
  'read3d(vol1, geo1).render3d().write(o1)',
]

const shrunk = await compile(SHRINKING_SOURCE)

test('a copy of a larger source keeps the larger atlas when the source shrinks', () => {
  const source = spec(shrunk, 'vol0')
  const copy = spec(shrunk, 'vol1')

  assert.equal(source.width.param, 'volumeSize_id_b@synth3d.noise3d')
  assert.equal(copy.width.param, 'volumeSize_id_a@synth3d.noise3d')
  assert.equal(copy.height.param, 'volumeSize_id_a@synth3d.noise3d')

  const reader = render3dFor(shrunk, 'vol1')
  assert.ok(reader)
  assert.equal(reader.uniforms.volumeSize, 128)
  assert.equal(reader.uniforms['volumeSize_id_a@synth3d.noise3d'], 128)
})

// A copy of a copy must not collapse back onto the newest source atlas.
const COPY_CHAIN = [
  'noise3d(_id: "a", volumeSize: x16).write3d(vol0, geo0)',
  'read3d(vol0, geo0).write3d(vol1, geo1)',
  'read3d(vol1, geo1).write3d(vol2, geo2)',
  'noise3d(_id: "b", volumeSize: x32).write3d(vol0, geo0)',
  'read3d(vol2, geo2).render3d().write(o1)',
]

const chained = await compile(COPY_CHAIN)

test('a chain of copies keeps the original atlas at every hop', () => {
  const source = spec(chained, 'vol0')
  const hop1 = spec(chained, 'vol1')
  const hop2 = spec(chained, 'vol2')

  assert.equal(source.width.param, 'volumeSize_id_b@synth3d.noise3d')
  for (const hop of [hop1, hop2]) {
    assert.equal(hop.width.param, 'volumeSize_id_a@synth3d.noise3d')
    assert.equal(hop.height.param, 'volumeSize_id_a@synth3d.noise3d')
  }
  assert.equal(spec(chained, 'geo2').width.param, 'volumeSize_id_a@synth3d.noise3d')

  // Each hop is blitted from the previous surface, so the chain is real.
  const bySurface = Object.fromEntries(blits(chained).map((pass) => [pass.outputs.color, pass.inputs.src]))
  assert.equal(bySurface.global_vol1, 'global_vol0')
  assert.equal(bySurface.global_vol2, 'global_vol1')
  assert.equal(bySurface.global_geo2, 'global_geo1')

  const reader = render3dFor(chained, 'vol2')
  assert.ok(reader)
  assert.equal(reader.uniforms.volumeSize, 16)
})

// Volume and geometry are sized from their own slot: a copy that reads a small
// volume and a large geometry must take each atlas from the matching slot
// instead of forcing both to a single size.
const CROSS_SIZED = [
  'noise3d(_id: "a", volumeSize: x16).write3d(vol0, geo0)',
  'noise3d(_id: "b", volumeSize: x32).write3d(vol1, geo1)',
  'read3d(vol0, geo1).write3d(vol2, geo2)',
  'read3d(vol2, geo2).render3d().write(o1)',
]

const crossSized = await compile(CROSS_SIZED)

test('a copy sizes each slot from its own source surface', () => {
  const volumeCopy = spec(crossSized, 'vol2')
  const geometryCopy = spec(crossSized, 'geo2')

  assert.equal(volumeCopy.width.param, 'volumeSize_id_a@synth3d.noise3d')
  assert.equal(volumeCopy.height.param, 'volumeSize_id_a@synth3d.noise3d')
  assert.equal(geometryCopy.width.param, 'volumeSize_id_b@synth3d.noise3d')
  assert.equal(geometryCopy.height.param, 'volumeSize_id_b@synth3d.noise3d')
  assert.notEqual(volumeCopy.width.param, geometryCopy.width.param)

  const bySurface = Object.fromEntries(blits(crossSized).map((pass) => [pass.outputs.color, pass.inputs.src]))
  assert.equal(bySurface.global_vol2, 'global_vol0')
  assert.equal(bySurface.global_geo2, 'global_geo1')

  const reader = render3dFor(crossSized, 'vol2')
  assert.ok(reader)
  assert.equal(reader.uniforms.volumeSize, 16)
})

test('atlas sizes outside the supported range are rejected before a copy runs', async () => {
  for (const volumeSize of ['x0', 'x1', 'x8', 'x256']) {
    await assert.rejects(
      () => compile([`noise3d(_id: "a", volumeSize: ${volumeSize}).write3d(vol0, geo0)`]),
      (error) => {
        assert.equal(error.code, 'ERR_COMPILATION_FAILED', `${volumeSize} must fail compilation`)
        assert.equal(Array.isArray(error.diagnostics), true)
        assert.equal(error.diagnostics[0].code, 'S003')
        assert.equal(error.diagnostics[0].severity, 'error')
        return true
      },
    )
  }

  // The smallest and largest supported sizes must still be accepted.
  for (const [volumeSize, expected] of [['x16', 16], ['x128', 128]]) {
    const compiled = await compile([`noise3d(_id: "a", volumeSize: ${volumeSize}).write3d(vol0, geo0)`])
    assert.equal(spec(compiled, 'vol0').width.param, 'volumeSize_id_a@synth3d.noise3d')
    const reader = compiled.passes.find((pass) => pass.effectKey === 'synth3d.noise3d')
    assert.equal(reader.uniforms.volumeSize, expected)
  }
})

test('a copy from the none geometry slot publishes no geometry atlas', async () => {
  const compiled = await compile([
    'noise3d(_id: "a", volumeSize: x32).write3d(vol0, geo0)',
    'read3d(vol0, none).write3d(vol1, none)',
  ])

  assert.equal(compiled.textures.has('global_geo1'), false)
  assert.equal(spec(compiled, 'vol1').width.param, 'volumeSize_id_a@synth3d.noise3d')

  const published = blits(compiled).map((pass) => pass.outputs.color).sort()
  assert.deepEqual(published, ['global_geo0', 'global_vol0', 'global_vol1'])
})

test('copying a surface onto itself does not emit a self-referential blit', async () => {
  const compiled = await compile([
    'noise3d(_id: "a", volumeSize: x16).write3d(vol0, geo0)',
    'read3d(vol0, geo0).write3d(vol0, geo0)',
  ])

  const published = blits(compiled)
  assert.equal(published.length, 2)
  for (const pass of published) {
    assert.notEqual(pass.inputs.src, pass.outputs.color, `${pass.outputs.color} must not blit from itself`)
  }
  assert.equal(spec(compiled, 'vol0').width.param, 'volumeSize_id_a@synth3d.noise3d')
})

// A source surface that is never written has no atlas to inherit. The copy must
// not borrow an atlas from an unrelated generator; it falls back to the
// compiler's chain default and no texture is allocated for the missing source.
test('an unwritten source surface lends no atlas to the copy', async () => {
  const compiled = await compile([
    'noise3d(_id: "a", volumeSize: x16).write3d(vol0, geo0)',
    'read3d(vol3, geo3).write3d(vol1, geo1)',
    'read3d(vol1, geo1).render3d().write(o1)',
  ])

  assert.equal(compiled.textures.has('global_vol3'), false)
  assert.equal(compiled.textures.has('global_geo3'), false)

  const reader = render3dFor(compiled, 'vol1')
  assert.ok(reader)
  assert.equal(reader.uniforms.volumeSize_chain_1, 64)
  assert.equal(reader.uniforms.volumeSize, 64)
  assert.equal('volumeSize_id_a@synth3d.noise3d' in reader.uniforms, false)
})
