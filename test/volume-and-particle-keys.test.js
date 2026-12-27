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

const compile = (body) => compileProgram(['search synth, synth3d, points, render', body, 'render(o0)'].join('\n'))

const blitOf = (compiled, surface) => compiled.passes.find((pass) => pass.outputs?.color === `global_${surface}`)
const render3dPasses = (compiled) => compiled.passes.filter((pass) => pass.effectKey === 'render.render3d')

// Two labelled 3D generators write distinct volume/geometry names, and each
// render3d reads back only the volume name it asked for. `read3d()` is a
// starter, so each reader opens its own chain (volumeSize differs per volume,
// which makes a cross-wired binding visible in the numbers, not just the keys).
const TWO_VOLUMES = [
  'noise3d(_id: "a", volumeSize: x16).write3d(vol0, geo0)',
  'noise3d(_id: "b", volumeSize: x32).write3d(vol1, geo1)',
  'read3d(vol1, geo1).render3d().write(o0)',
  'read3d(vol0, geo0).render3d().write(o1)',
].join('\n')

const twoVolumes = await compile(TWO_VOLUMES)
const singleVolume = await compile([
  'noise3d(_id: "a", volumeSize: x16).write3d(vol0, geo0)',
  'read3d(vol0, geo0).render3d().write(o0)',
].join('\n'))

test('each write3d surface name gets its own blit sourced from its own generator', () => {
  const vol0 = blitOf(twoVolumes, 'vol0')
  const vol1 = blitOf(twoVolumes, 'vol1')
  assert.ok(vol0 && vol1, 'both volume surfaces must be published')

  // The blit that publishes global_vol0 reads the "a" volume cache and the one
  // that publishes global_vol1 reads the "b" cache: no shared source.
  assert.equal(vol0.inputs.src, 'id_a@synth3d.noise3d_volumeCache')
  assert.equal(vol1.inputs.src, 'id_b@synth3d.noise3d_volumeCache')
  assert.notEqual(vol0.inputs.src, vol1.inputs.src)
  assert.notEqual(vol0.outputs.color, vol1.outputs.color)

  const geo0 = blitOf(twoVolumes, 'geo0')
  const geo1 = blitOf(twoVolumes, 'geo1')
  assert.equal(geo0.inputs.src, 'id_a@synth3d.noise3d_geoBuffer')
  assert.equal(geo1.inputs.src, 'id_b@synth3d.noise3d_geoBuffer')

  // Exactly one writer per surface name, so nothing overwrites another volume.
  const writers = twoVolumes.passes.filter((pass) => /^global_vol\d$/.test(pass.outputs?.color || ''))
  assert.equal(writers.length, 2)
})

test('each render3d reads back only the volume name it requested', () => {
  const renders = render3dPasses(twoVolumes)
  assert.equal(renders.length, 2)

  const byVolume = Object.fromEntries(renders.map((pass) => [pass.inputs.volumeCache, pass]))
  assert.deepEqual(Object.keys(byVolume).sort(), ['global_vol0', 'global_vol1'])

  // Scoped volumeSize proves the binding: vol0 is x16, vol1 is x32. A shared
  // buffer would force one of these to carry the other's size.
  assert.equal(byVolume.global_vol0.uniforms.volumeSize, 16)
  assert.equal(byVolume.global_vol1.uniforms.volumeSize, 32)
  assert.equal(byVolume.global_vol0.uniforms['volumeSize_id_a@synth3d.noise3d'], 16)
  assert.equal(byVolume.global_vol1.uniforms['volumeSize_id_b@synth3d.noise3d'], 32)
})

test('volume bindings are identical to a graph that only ever had one volume', () => {
  // Non-vacuity control: the vol0 reader in the two-volume graph behaves
  // exactly like the lone-volume program, and differs from the vol1 reader.
  const control = render3dPasses(singleVolume)[0]
  const renders = render3dPasses(twoVolumes)
  const vol0Reader = renders.find((pass) => pass.inputs.volumeCache === 'global_vol0')

  assert.deepEqual(vol0Reader.inputs, control.inputs)
  assert.equal(vol0Reader.uniforms.volumeSize, control.uniforms.volumeSize)
  assert.notDeepEqual(
    renders.map((pass) => pass.inputs.volumeCache),
    [control.inputs.volumeCache, control.inputs.volumeCache],
  )
})

// Two labelled emitters in one program must not share xyz/vel/rgba state.
const TWO_EMITTERS = [
  'noise().pointsEmit(_id: "a").life().pointsRender().write(o0)',
  'noise().pointsEmit(_id: "b").life().pointsRender().write(o1)',
].join('\n')

const twoEmitters = await compile(TWO_EMITTERS)

const statefulEmit = (compiled, label) => compiled.passes
  .find((pass) => pass.effectKey === 'render.pointsEmit' && pass.outputs?.outXYZ?.includes(`id_${label}@`))

test('distinct emitter labels register distinct element state keys', () => {
  const keys = twoEmitters.elementKeys || {}
  assert.deepEqual(Object.keys(keys).sort(), ['a', 'b'])
  assert.equal(keys.a.key, 'id_a@render.pointsEmit')
  assert.equal(keys.b.key, 'id_b@render.pointsEmit')

  const stateKeys = (label) => Object.values(keys[label].state).sort()
  assert.deepEqual(stateKeys('a'), [
    'global_rgba_id_a@render.pointsEmit',
    'global_vel_id_a@render.pointsEmit',
    'global_xyz_id_a@render.pointsEmit',
    'stateSize_id_a@render.pointsEmit',
  ])
  // No key is shared between the two emitters.
  const shared = stateKeys('a').filter((key) => stateKeys('b').includes(key))
  assert.deepEqual(shared, [])
})

test('each emitter owns its own xyz/vel/rgba textures, never a colliding key', () => {
  const emitA = statefulEmit(twoEmitters, 'a')
  const emitB = statefulEmit(twoEmitters, 'b')
  assert.ok(emitA && emitB, 'both labelled emitters must compile a stateful pass')

  const stateTriple = (pass) => ({
    xyz: pass.outputs.outXYZ,
    vel: pass.outputs.outVel,
    rgba: pass.outputs.outRGBA,
  })

  assert.deepEqual(stateTriple(emitA), {
    xyz: 'global_xyz_id_a@render.pointsEmit',
    vel: 'global_vel_id_a@render.pointsEmit',
    rgba: 'global_rgba_id_a@render.pointsEmit',
  })
  assert.deepEqual(stateTriple(emitB), {
    xyz: 'global_xyz_id_b@render.pointsEmit',
    vel: 'global_vel_id_b@render.pointsEmit',
    rgba: 'global_rgba_id_b@render.pointsEmit',
  })

  // Each emitter reads back the textures it is about to write.
  for (const [emit, label] of [[emitA, 'a'], [emitB, 'b']]) {
    assert.equal(emit.inputs.xyzTex, emit.outputs.outXYZ)
    assert.equal(emit.inputs.velTex, emit.outputs.outVel)
    assert.equal(emit.inputs.rgbaTex, emit.outputs.outRGBA)
    assert.ok(emit.outputs.outXYZ.includes(label))
  }

  const overlap = [
    emitA.outputs.outXYZ, emitA.outputs.outVel, emitA.outputs.outRGBA,
  ].filter((key) => [
    emitB.outputs.outXYZ, emitB.outputs.outVel, emitB.outputs.outRGBA,
  ].includes(key))
  assert.deepEqual(overlap, [])
})

test('life and pointsRender follow their own emitter label through the chain', () => {
  for (const label of ['a', 'b']) {
    const emit = statefulEmit(twoEmitters, label)
    const other = label === 'a' ? 'b' : 'a'

    const life = twoEmitters.passes.filter((pass) => pass.effectKey === 'points.life'
      && pass.inputs?.velTex?.includes(`id_${label}@`))
    assert.equal(life.length, 1, `life must consume emitter ${label} state`)
    assert.equal(life[0].inputs.xyzTex, emit.outputs.outXYZ)
    assert.equal(life[0].outputs.outXYZ, emit.outputs.outXYZ)

    const reads = twoEmitters.passes.filter((pass) => pass.effectKey === 'render.pointsRender'
      && pass.inputs?.xyzTex?.includes(`id_${label}@`))
    assert.equal(reads.length, 3)
    for (const pass of reads) {
      assert.equal(pass.inputs.xyzTex, emit.outputs.outXYZ)
      assert.equal(pass.inputs.rgbaTex, emit.outputs.outRGBA)
      assert.equal(pass.inputs.velTex, undefined)
    }

    // Non-vacuity: the passes bound to this label are not the other label's.
    const boundToOther = twoEmitters.passes.filter((pass) => pass.effectKey === 'points.life'
      && pass.inputs?.velTex?.includes(`id_${other}@`))
    assert.equal(boundToOther.length, 1)
    assert.notEqual(boundToOther[0].inputs.xyzTex, emit.outputs.outXYZ)
    assert.notEqual(boundToOther[0].id, life[0].id)
  }
})

test('stateSize is scoped per emitter label, not shared positionally', () => {
  const scoped = (label) => twoEmitters.passes
    .flatMap((pass) => Object.keys(pass.uniforms || {}))
    .filter((key) => key.startsWith(`stateSize_id_${label}@`))

  assert.ok(scoped('a').length > 0)
  assert.ok(scoped('b').length > 0)

  const all = new Set(twoEmitters.passes.flatMap((pass) => Object.keys(pass.uniforms || {}))
    .filter((key) => key.startsWith('stateSize_')))
  assert.deepEqual([...all].sort(), [
    'stateSize_id_a@render.pointsEmit',
    'stateSize_id_b@render.pointsEmit',
  ])
})

// Keep the chain helper honest: it must actually isolate the two emitters.
test('the two emitter chains share no volume of particle state keys', () => {
  const keysOf = (compiled, label) => new Set(compiled.passes
    .flatMap((pass) => [...Object.values(pass.inputs || {}), ...Object.values(pass.outputs || {})])
    .map(String)
    .filter((key) => key.includes(`id_${label}@`)))

  const a = keysOf(twoEmitters, 'a')
  const b = keysOf(twoEmitters, 'b')
  assert.deepEqual([...a].filter((key) => b.has(key)), [])
  // xyz, vel and rgba: three state textures per emitter, none overlapping.
  assert.equal(a.size, 3)
  assert.equal(b.size, 3)
  assert.deepEqual([...a].sort(), [
    'global_rgba_id_a@render.pointsEmit',
    'global_vel_id_a@render.pointsEmit',
    'global_xyz_id_a@render.pointsEmit',
  ])
})
