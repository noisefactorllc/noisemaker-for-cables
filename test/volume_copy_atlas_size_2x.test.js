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
