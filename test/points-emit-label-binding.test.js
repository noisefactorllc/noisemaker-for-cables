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

// A labelled emitter owns the particle state; life and pointsRender must keep
// reading that same labelled state for the whole chain instead of falling back
// to the positional node id (noisemaker 2.x db7bfb47).
const dsl = (emitArgs) => `search synth, points, render
noise().pointsEmit(${emitArgs}).life().pointsRender().write(o0)
render(o0)`

const labelled = await compileProgram(dsl('_id: "emit"'))
const unlabelled = await compileProgram(dsl(''))

const passesOf = (compiled, effectKey) => compiled.passes.filter((p) => p.effectKey === effectKey)
const suffix = 'id_emit@render.pointsEmit'
const labelledState = {
  xyzTex: `global_xyz_${suffix}`,
  velTex: `global_vel_${suffix}`,
  rgbaTex: `global_rgba_${suffix}`,
}

test('labelled pointsEmit registers the emitter state under its own label', () => {
  assert.deepEqual(labelled.elementKeys?.emit?.state, {
    global_xyz: labelledState.xyzTex,
    global_vel: labelledState.velTex,
    global_rgba: labelledState.rgbaTex,
    stateSize: `stateSize_${suffix}`,
  })
  assert.equal(labelled.stepStateKeys?.[1]?.op, 'render.pointsEmit')
  assert.deepEqual(labelled.stepStateKeys[1].state, labelled.elementKeys.emit.state)
})

test('the emit pass writes the labelled state textures', () => {
  const emit = passesOf(labelled, 'render.pointsEmit').find((p) => p.outputs.outXYZ)
  assert.ok(emit, 'labelled pointsEmit must compile a stateful pass')
  assert.equal(emit.inputs.xyzTex, labelledState.xyzTex)
  assert.equal(emit.inputs.velTex, labelledState.velTex)
  assert.equal(emit.inputs.rgbaTex, labelledState.rgbaTex)
  assert.equal(emit.outputs.outXYZ, labelledState.xyzTex)
  assert.equal(emit.outputs.outVel, labelledState.velTex)
  assert.equal(emit.outputs.outRGBA, labelledState.rgbaTex)
})

test('life reads and writes the labelled emitter state, never a positional key', () => {
  const emit = passesOf(labelled, 'render.pointsEmit').find((p) => p.outputs.outXYZ)
  const life = passesOf(labelled, 'points.life')
  const stateful = life.find((p) => p.inputs.velTex)

  assert.ok(stateful, 'life must compile a pass that consumes emitter velocity')
  assert.equal(stateful.inputs.xyzTex, emit.outputs.outXYZ)
  assert.equal(stateful.inputs.velTex, emit.outputs.outVel)
  assert.equal(stateful.inputs.rgbaTex, emit.outputs.outRGBA)
  // The binding survives life: its outputs stay the emitter's state textures.
  assert.equal(stateful.outputs.outXYZ, emit.outputs.outXYZ)
  assert.equal(stateful.outputs.outVel, emit.outputs.outVel)
  assert.equal(stateful.outputs.outRGBA, emit.outputs.outRGBA)

  // Life's own scratch state stays chain-scoped; the label never leaks into it.
  const owner = labelled.stepStateKeys[2].shared.global_xyz
  assert.equal(owner.ownerKey, suffix)
  assert.equal(owner.ownerOp, 'render.pointsEmit')
  assert.ok(Object.values(labelled.stepStateKeys[2].state).every((k) => !k.includes('id_emit')))
})

test('pointsRender samples the same labelled emitter state it emitted', () => {
  const emit = passesOf(labelled, 'render.pointsEmit').find((p) => p.outputs.outXYZ)
  const reads = passesOf(labelled, 'render.pointsRender').filter((p) => p.inputs.xyzTex)

  assert.equal(reads.length, 3)
  for (const pass of reads) {
    assert.equal(pass.inputs.xyzTex, emit.outputs.outXYZ)
    assert.equal(pass.inputs.rgbaTex, emit.outputs.outRGBA)
    assert.equal(pass.inputs.velTex, undefined)
  }
})

test('no pass in the labelled graph falls back to the unlabelled node id', () => {
  const keys = labelled.passes.flatMap((pass) => [
    ...Object.values(pass.inputs),
    ...Object.values(pass.outputs),
  ])
  for (const key of keys) assert.equal(key.includes('_node_1'), false, `stray positional key ${key}`)
})

test('unlabelled control keeps the positional node_1 binding and registers no element keys', () => {
  const emit = passesOf(unlabelled, 'render.pointsEmit').find((p) => p.outputs.outXYZ)
  assert.equal(emit.outputs.outXYZ, 'global_xyz_node_1')
  assert.deepEqual(Object.keys(unlabelled.elementKeys || {}), [])

  const renderReads = passesOf(unlabelled, 'render.pointsRender').filter((p) => p.inputs.xyzTex)
  assert.equal(renderReads.length, 3)
  for (const pass of renderReads) assert.equal(pass.inputs.xyzTex, 'global_xyz_node_1')
})
