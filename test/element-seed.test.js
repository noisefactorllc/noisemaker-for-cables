import assert from 'node:assert/strict'
import { test } from 'node:test'

// Real registry boot: the same DOM shim the other 2.x compiler tests install
// before pulling in the engine, so registerAllEffects() runs against the
// shipped browser globals.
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

// A per-element `_seed` replaces the `seed 7` directive for that element only:
// noise draws 92 instead of 8, and the next noise still draws 22.
const compile = (chain) => compileProgram(`search synth, mixer\nseed 7\n${chain}\nrender(o0)`)

const noiseSeeds = (graph) => graph.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.uniforms.seed)

test('a stamped element seed replaces the seed directive on that node', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9).write(o0)')), [92])
})

test('the next element in the chain returns to the derived seed', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9).noise().write(o0)')), [92, 22])
})

test('a stamped element seed survives the other keyword arguments', async () => {
  const graph = await compile('noise(_seed: 9, octaves: 3).write(o0)')
  assert.deepEqual(noiseSeeds(graph), [92])
  const noise = graph.passes.find((pass) => pass.effectKey === 'synth.noise')
  assert.equal(noise.uniforms.octaves, 3)
})

test('an authored seed parameter wins over the element seed', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(seed: 5, _seed: 9).write(o0)')), [5])
})

test('a stamped seed on an inline blend texture feeds the blend pass', async () => {
  const graph = await compile('noise().blendMode(blendTex: noise(_seed: 9)).write(o0)')
  assert.deepEqual(noiseSeeds(graph), [8, 92])

  const [base, texture] = graph.passes.filter((pass) => pass.effectKey === 'synth.noise')
  const blend = graph.passes.find((pass) => pass.effectKey === 'mixer.blendMode')
  assert.ok(blend, 'registered mixer.blendMode op must compile')
  // The chain node keeps the derived seed; only the labelled element restarts.
  assert.equal(base.uniforms.seed, 8)
  assert.equal(texture.uniforms.seed, 92)
  // The blend reads the stamped producer's output, and carries its seed.
  assert.equal(blend.inputs.tex, texture.outputs.fragColor)
  assert.equal(blend.inputs.inputTex, base.outputs.fragColor)
  assert.equal(blend.uniforms.seed, 92)
})

for (const bad of ['-1', '1.5']) {
  test(`_seed: ${bad} is refused as S012`, async () => {
    await assert.rejects(
      () => compile(`noise(_seed: ${bad}).write(o0)`),
      (error) => {
        assert.equal(error.code, 'ERR_COMPILATION_FAILED')
        const errors = error.diagnostics.filter((d) => d.severity === 'error')
        assert.deepEqual(errors.map((d) => d.code), ['S012'])
        assert.match(errors[0].message, /_seed must be a whole number/)
        return true
      },
    )
  })
}
