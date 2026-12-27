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

// Saved names hold a binding, not a frozen copy of the effect: the kit
// re-resolves the name where the call is rebound. So a bare alias (`let a =
// noise`, then `let d = a()`) draws seed 50 at the call site, and a copy taken
// before an outer rebind (`let c = a()` then `let a = noise()`, `let d = c`)
// calls a again through the `a` of that later line - seed 60, not the chain's
// original seed. Both graphs emit one synth.noise pass, so only the seed moves.
const bareAlias = 'search synth\nseed 7\nlet a = noise\nlet d = a()\nd().write(o0)\nrender(o0)'
const rebindCopy = [
  'search synth',
  'seed 7',
  'let a = noise().noise()',
  'let c = a()',
  'let a = noise()',
  'let d = c',
  'd().write(o0)',
  'render(o0)',
].join('\n')

const noiseSeeds = (compiled) => compiled.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.uniforms.seed)
const seededKeys = (compiled) => compiled.passes
  .filter((pass) => pass.uniforms?.seed !== undefined)
  .map((pass) => pass.effectKey)

test('a bare alias name resolves to the call-site seed 50', async () => {
  const compiled = await compileProgram(bareAlias)
  assert.deepEqual(noiseSeeds(compiled), [50])
  assert.deepEqual(seededKeys(compiled), ['synth.noise'])
})

test('a copied saved call re-resolves after an outer rebind and seeds 60', async () => {
  const compiled = await compileProgram(rebindCopy)
  assert.deepEqual(noiseSeeds(compiled), [60])
  assert.deepEqual(seededKeys(compiled), ['synth.noise'])
})

test('the alias and the rebound copy emit the same passes and differ only in seed', async () => {
  const bare = await compileProgram(bareAlias)
  const rebind = await compileProgram(rebindCopy)
  assert.deepEqual(bare.passes.map((p) => p.effectKey), rebind.passes.map((p) => p.effectKey))
  assert.notDeepEqual(noiseSeeds(bare), noiseSeeds(rebind))
})

// A chain is not a single effect, so calling a saved chain directly has no seed
// to resolve: the compiler rejects it as an unknown effect name (S001).
test('a direct call of a saved chain is refused with S001 for the chain name', async () => {
  for (const body of [
    'let a = noise().noise()\na().write(o0)\nrender(o0)',
    'let a = noise().noise()\nlet c = a()\nc().write(o0)\nrender(o0)',
  ]) {
    await assert.rejects(compileProgram(`search synth\nseed 7\n${body}`), (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      const hit = error.diagnostics.find((d) => d.code === 'S001'
        && d.message === "Unknown effect: 'a'")
      assert.ok(hit, `expected S001 for 'a', saw ${JSON.stringify(error.diagnostics)}`)
      return true
    })
  }
})
