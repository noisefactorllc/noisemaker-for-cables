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

// A `let` binding that aliases an instance (`let b = a`) must not draw on its
// own: `b()` draws once, seeded from the call site. Saving a partial call
// (`let b = a()`) binds the call result instead, so it keeps the call-site
// seed even when an _id is supplied at the let.
const program = (middle) => `search synth\nseed 7\nlet a = noise()\n${middle}`

test('direct alias and saved partial call draw once each, with distinct seeds', async () => {
  const aliased = await compileProgram(program('let b = a\nb().write(o0)'))
  assert.deepEqual(noiseSeeds(aliased), [96])

  const called = await compileProgram(program('let b = a()\nb().write(o0)'))
  assert.deepEqual(noiseSeeds(called), [22])

  const keyed = await compileProgram(program('let b = a(_id: "q")\nb().write(o0)'))
  assert.deepEqual(noiseSeeds(keyed), [88])

  for (const graph of [aliased, called, keyed]) {
    assert.equal(graph.passes.filter((pass) => pass.effectKey === 'synth.noise').length, 1)
  }
})
