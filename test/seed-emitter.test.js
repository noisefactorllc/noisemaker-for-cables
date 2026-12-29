import assert from 'node:assert/strict'
import { test } from 'node:test'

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

// The export kit ships these graphs through the same compiler this drives: a
// labelled emitter keeps its own seed and state-size scope, an unlabelled one
// derives both from its node id. Assert the compiled numbers, not just names.
const graph = (emitArgs) => `search synth, points, render
seed 7
noise().pointsEmit(${emitArgs}).life().pointsRender().write(o0)
render(o0)`

const labelled = await compileProgram(graph('_id: "emit"'))
const unlabelled = await compileProgram(graph(''))

const passesOf = (compiled, effectKey) => compiled.passes.filter((p) => p.effectKey === effectKey)
const seedsOf = (compiled, effectKey) => passesOf(compiled, effectKey).map((p) => p.uniforms.seed)
const matrixSeedsOf = (compiled, effectKey) => passesOf(compiled, effectKey).map((p) => p.uniforms.matrixSeed)

test('labelled emitter keeps a distinct seed from the unlabelled graph', () => {
  assert.equal(labelled.passes.length, unlabelled.passes.length)
  assert.deepEqual(
    labelled.passes.map((p) => p.effectKey),
    unlabelled.passes.map((p) => p.effectKey),
  )
  assert.deepEqual(labelled.passes.map((p) => p.id), unlabelled.passes.map((p) => p.id))

  assert.equal(passesOf(labelled, 'render.pointsEmit').length, 2)
  assert.deepEqual(seedsOf(labelled, 'render.pointsEmit'), [39, 39])
  assert.deepEqual(seedsOf(unlabelled, 'render.pointsEmit'), [93, 93])

  // Every downstream pass reads the emitter's seed, so the label propagates.
  assert.deepEqual(seedsOf(labelled, 'points.life'), [39, 39, 39, 39])
  assert.deepEqual(seedsOf(unlabelled, 'points.life'), [93, 93, 93, 93])
  assert.deepEqual(seedsOf(labelled, 'render.pointsRender'), [39, 39, 39, 39, 39, 39])
  assert.deepEqual(seedsOf(unlabelled, 'render.pointsRender'), [93, 93, 93, 93, 93, 93])

  // The upstream generator is untouched by the emitter label.
  assert.deepEqual(seedsOf(labelled, 'synth.noise'), [8])
  assert.deepEqual(seedsOf(unlabelled, 'synth.noise'), [8])
})

test('life and pointsRender carry matrixSeed 210 in both graphs', () => {
  assert.deepEqual(matrixSeedsOf(labelled, 'points.life'), [210, 210, 210, 210])
  assert.deepEqual(matrixSeedsOf(unlabelled, 'points.life'), [210, 210, 210, 210])
  assert.deepEqual(matrixSeedsOf(labelled, 'render.pointsRender'), [210, 210, 210, 210, 210, 210])
  assert.deepEqual(matrixSeedsOf(unlabelled, 'render.pointsRender'), [210, 210, 210, 210, 210, 210])

  // matrixSeed is inherited from the seed pass, not hardcoded to its default 42.
  assert.deepEqual(matrixSeedsOf(labelled, 'render.pointsEmit'), [undefined, undefined])
  assert.equal(matrixSeedsOf(labelled, 'points.life')[0] % 210, 0)
})

// A boundary seed of 0 is an authored value, not an absent one: the emitter and
// everything downstream must draw 100, not fall back to the labelled default 39.
test('an explicit emitter seed of 0 survives instead of falling back to the default', async () => {
  const zero = await compileProgram(graph('_id: "emit", _seed: 0'))
  const one = await compileProgram(graph('_id: "emit", _seed: 1'))

  assert.deepEqual(seedsOf(zero, 'render.pointsEmit'), [100, 100])
  assert.deepEqual(seedsOf(zero, 'points.life'), [100, 100, 100, 100])
  assert.deepEqual(seedsOf(one, 'render.pointsEmit'), [68, 68])

  // Non-vacuity: the same labelled graph without a seed draws 39.
  assert.notEqual(seedsOf(zero, 'render.pointsEmit')[0], seedsOf(labelled, 'render.pointsEmit')[0])
  assert.deepEqual(seedsOf(labelled, 'points.life'), [39, 39, 39, 39])

  // matrixSeed inherits the directive seed, so an authored 0 also stops it
  // from defaulting to 42.
  const zeroMatrix = await compileProgram(
    'search synth, points, render\nseed 7\nnoise().pointsEmit(_id: "emit").life(matrixSeed: 0).pointsRender().write(o0)\nrender(o0)',
  )
  assert.deepEqual(matrixSeedsOf(zeroMatrix, 'points.life'), [0, 0, 0, 0])
  assert.deepEqual(matrixSeedsOf(labelled, 'points.life'), [210, 210, 210, 210])
})

// matrixSeed is a discrete count, so a fractional argument rounds before the
// range check: rounding decides the value, clamping only applies afterwards.
test('matrixSeed rounds before clamping to its 0..1000 range', async () => {
  const at = async (value) => matrixSeedsOf(await compileProgram(
    `search synth, points, render\nseed 7\nnoise().pointsEmit(_id: "emit").life(matrixSeed: ${value}).pointsRender().write(o0)\nrender(o0)`,
  ), 'points.life')[0]

  assert.equal(await at(0.5), 1)
  assert.equal(await at(0.4), 0)
  assert.equal(await at(-0.4), 0)
  assert.equal(await at(999.4), 999)
  assert.equal(await at(1000.6), 1000)
  assert.equal(await at(1500), 1000)

  // Non-vacuity: the fractional neighbours straddling .5 stay distinct.
  assert.notEqual(await at(0.5), await at(0.4))
})

test('labelled emit scopes stateSize to its label instead of the node id', () => {
  const scopedKeys = (compiled) => compiled.passes
    .flatMap((p) => Object.keys(p.uniforms))
    .filter((key) => key.startsWith('stateSize_'))

  assert.deepEqual(
    [...new Set(scopedKeys(labelled))],
    ['stateSize_id_emit@render.pointsEmit'],
  )
  assert.deepEqual([...new Set(scopedKeys(unlabelled))], ['stateSize_node_1'])

  for (const pass of passesOf(labelled, 'render.pointsEmit')) {
    assert.equal(pass.uniforms['stateSize_id_emit@render.pointsEmit'], 256)
    assert.equal(pass.uniforms.stateSize, 256)
  }
})

test('seed is the only parameter the emitter label changes', () => {
  const stash = (compiled) => compiled.passes.map((pass) => {
    const rest = { ...pass.uniforms }
    delete rest.seed
    for (const key of Object.keys(rest)) {
      if (key.startsWith('stateSize_')) delete rest[key]
    }
    return rest
  })

  assert.deepEqual(stash(labelled), stash(unlabelled))

  // Spot-check the concrete life and pointsRender parameters.
  const life = passesOf(labelled, 'points.life')[0].uniforms
  assert.equal(life.typeCount, 6)
  assert.equal(life.attractionScale, 1)
  assert.equal(life.repulsionScale, 1)
  assert.equal(life.minRadius, 0.01)
  assert.equal(life.maxRadius, 0.08)
  assert.equal(life.maxSpeed, 0.003)
  assert.equal(life.friction, 0.1)
  assert.equal(life.boundaryMode, 0)
  assert.equal(life.symmetricForces, false)

  const render = passesOf(labelled, 'render.pointsRender')[0].uniforms
  assert.equal(render.density, 50)
  assert.equal(render.intensity, 75)
  assert.equal(render.zoom, 0.8)
  assert.deepEqual(render.rotation, [17.1887, 0, 0])
})

// A named emitter declares its three state textures under the label, and every
// particle stage binds its reads to those exact names. Life and trail scratch
// textures stay chain-scoped, so the label never leaks into their keys.
const statePassOf = (compiled, effectKey) => passesOf(compiled, effectKey)
  .find((pass) => pass.outputs.outXYZ)

const emitterState = (suffix) => ({
  inputs: {
    xyzTex: `global_xyz_${suffix}`,
    velTex: `global_vel_${suffix}`,
    rgbaTex: `global_rgba_${suffix}`,
  },
  outputs: {
    outXYZ: `global_xyz_${suffix}`,
    outVel: `global_vel_${suffix}`,
    outRGBA: `global_rgba_${suffix}`,
  },
})

const boundReads = (pass) => ({
  xyzTex: pass.inputs.xyzTex,
  velTex: pass.inputs.velTex,
  rgbaTex: pass.inputs.rgbaTex,
})

for (const [kind, compiled, suffix] of [
  ['labelled', labelled, 'id_emit@render.pointsEmit'],
  ['unlabelled', unlabelled, 'node_1'],
]) {
  test(`particle reads bind to the ${kind} emitter state`, () => {
    const expected = emitterState(suffix)

    // The emitter itself: declared inputs and, above all, its written outputs.
    const emit = statePassOf(compiled, 'render.pointsEmit')
    assert.deepEqual(boundReads(emit), expected.inputs)
    assert.deepEqual(emit.outputs, expected.outputs)

    // Life samples xyz/vel/rgba from those very output names and writes the
    // updated state back to them.
    const life = statePassOf(compiled, 'points.life')
    assert.deepEqual(boundReads(life), {
      xyzTex: emit.outputs.outXYZ,
      velTex: emit.outputs.outVel,
      rgbaTex: emit.outputs.outRGBA,
    })
    assert.deepEqual(boundReads(life), expected.inputs)
    assert.deepEqual({
      outXYZ: life.outputs.outXYZ,
      outVel: life.outputs.outVel,
      outRGBA: life.outputs.outRGBA,
    }, emit.outputs)

    // pointsRender samples exactly xyz + rgba, from the same emitter outputs.
    const renderReads = passesOf(compiled, 'render.pointsRender')
      .filter((pass) => pass.inputs.xyzTex)
    assert.equal(renderReads.length, 3)
    for (const pass of renderReads) {
      assert.equal(pass.inputs.xyzTex, emit.outputs.outXYZ)
      assert.equal(pass.inputs.rgbaTex, emit.outputs.outRGBA)
      assert.equal(pass.inputs.velTex, undefined)
    }

    // Chain-scoped scratch stays local, independent of the emitter label.
    assert.deepEqual({
      dataOut: life.outputs.outData,
      dataIn: life.inputs.dataTex,
      baseColorIn: life.inputs.baseColorTex,
      baseColorOut: passesOf(compiled, 'points.life')[1].outputs.fragColor,
    }, {
      dataOut: 'global_life_data_chain_0',
      dataIn: 'global_life_data_chain_0',
      baseColorIn: 'global_life_base_color_chain_0',
      baseColorOut: 'global_life_base_color_chain_0',
    })
    const trailReads = passesOf(compiled, 'render.pointsRender')
      .map((pass) => pass.inputs.trailTex)
      .filter(Boolean)
    assert.deepEqual(trailReads, Array(trailReads.length).fill('global_points_trail_chain_0'))
    assert.equal(trailReads.length, 2)
  })
}
