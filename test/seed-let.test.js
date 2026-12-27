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

const noiseSeeds = (graph) => graph.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.uniforms.seed)

// The let value carries its own _id, so its seed key must stay separate from the
// key a later partial call derives from the call-site _id.
test('let value seed keys stay separate from partial call seed keys', async () => {
  const chained = await compileProgram(
    'search synth\nseed 7\nlet a = noise(_id: "k")\na().noise(_id: "k").write(o0)\nrender(o0)',
  )
  assert.equal(chained.passes.length, 3)
  assert.deepEqual(noiseSeeds(chained), [28, 77])

  const direct = await compileProgram(
    'search synth\nseed 7\nlet a = noise(_id: "k")\na(_id: "k").write(o0)\nrender(o0)',
  )
  assert.deepEqual(noiseSeeds(direct), [87])
})
