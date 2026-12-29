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

// The replay is of the draws the let already made, so an explicit seed inside
// the blend argument survives the copy instead of being re-derived per use.
const stamped = (chain) => `search synth, mixer
seed 7
let a = blendMode(blendTex: noise(_seed: 9))
let b = a
noise()${chain}.noise().write(o0)
render(o0)`

test('a copied binding replays a seed stamped on its inline blend draw', async () => {
  // 22 is the head draw, 92 the stamped blend argument, 61 the trailing call.
  assert.deepEqual(noiseSeeds(await compileProgram(stamped('.b()'))), [22, 92, 61])
  assert.deepEqual(noiseSeeds(await compileProgram(stamped('.b().b()'))), [22, 92, 92, 61])
  // Non-vacuity: unstamped, the same replay re-derives 61 per use instead.
  const plain = await compileProgram(program('.b()'))
  assert.deepEqual(noiseSeeds(plain), [22, 61, 61])
})

// Replaying two uses of one labelled draw would publish the same id twice, so
// the compiler refuses the program rather than silently merging the state.
test('a copy that would share one label between two uses is refused with S011', async () => {
  await assert.rejects(
    compileProgram(`search synth, mixer
seed 7
let a = blendMode(blendTex: noise(_id: "sub"))
let b = a
noise().b().b().write(o0)
render(o0)`),
    (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      assert.ok(
        error.diagnostics.some((d) => d.code === 'S011'),
        `expected an S011 diagnostic, saw ${JSON.stringify(error.diagnostics)}`,
      )
      return true
    },
  )
})

// The refusal follows the labelled draw itself, not the alias that reaches it:
// copies taken but never called do not spend its single use, and a second use
// through a different alias is still refused.
const aliased = (chain) => `search synth, mixer
seed 7
let a = blendMode(blendTex: noise(_id: "sub"))
let b = a
let c = b
noise()${chain}.noise().write(o0)
render(o0)`

test('unused copies leave the labelled draw available to one use', async () => {
  // Reaching the draw through its origin or through the copy chain gives the
  // same draws: the label is spent once, by the call.
  const fromOrigin = noiseSeeds(await compileProgram(aliased('.a()')))
  const fromCopy = noiseSeeds(await compileProgram(aliased('.c()')))
  assert.deepEqual(fromOrigin, [22, 61, 61])
  assert.deepEqual(fromCopy, fromOrigin)
})

// Taking a copy twice is not itself a use, so reaching the same draw through
// the far end of a copy chain must compile to exactly the origin's passes.
test('a two-hop copy chain reaches the same passes as its origin', async () => {
  const shape = (compiled) => compiled.passes.map((pass) => ({
    key: pass.effectKey,
    id: pass.id,
    seed: pass.uniforms.seed,
    inputs: pass.inputs,
    outputs: pass.outputs,
  }))

  assert.deepEqual(
    shape(await compileProgram(aliased('.c()'))),
    shape(await compileProgram(aliased('.a()'))),
  )
})

// One label spends one use, so every use past the first is reported, once.
test('three uses of one labelled draw are diagnosed twice', async () => {
  await assert.rejects(
    compileProgram(aliased('.b().b().b()')),
    (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      assert.deepEqual(error.diagnostics.map((d) => d.code), ['S011', 'S011'])
      return true
    },
  )
})

test('a second use through another alias is refused like a direct repeat', async () => {
  for (const chain of ['.c().c()', '.b().c()']) {
    await assert.rejects(
      compileProgram(aliased(chain)),
      (error) => {
        assert.equal(error.code, 'ERR_COMPILATION_FAILED')
        assert.deepEqual(error.diagnostics.map((d) => d.code), ['S011'])
        return true
      },
      `expected ${chain} to be refused`,
    )
  }
})
