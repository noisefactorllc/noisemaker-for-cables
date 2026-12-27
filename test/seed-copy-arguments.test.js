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

// A let binding draws its inline blend arguments when it is declared, so every
// use of a copy must replay those draws in the same order.
const program = (chain) => `search synth, mixer
seed 7
let a = blendMode(blendTex: noise())
let b = a
noise()${chain}.noise().write(o0)
render(o0)`

const noiseSeeds = (compiled) => compiled.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.uniforms.seed)

test('a copied binding used once keeps the inline blend noise seed order', async () => {
  assert.deepEqual(noiseSeeds(await compileProgram(program('.b()'))), [22, 61, 61])
})

test('a copied binding used twice repeats the inline blend noise seed', async () => {
  assert.deepEqual(noiseSeeds(await compileProgram(program('.b().b()'))), [22, 61, 61, 61])
})
