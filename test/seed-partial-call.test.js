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

// Binding a saved partial call once more (`let c = b`) is the same draw as using
// `b` directly; saving the call again (`let c = b()`) draws at that new let.
test('aliasing a saved partial call keeps the draw it saved', async () => {
  const saved = await compileProgram(program('let b = a()\nb().write(o0)'))
  const aliased = await compileProgram(program('let b = a()\nlet c = b\nc().write(o0)'))
  assert.deepEqual(noiseSeeds(saved), [22])
  assert.deepEqual(noiseSeeds(aliased), noiseSeeds(saved))
  assert.deepEqual(
    aliased.passes.map((pass) => [pass.effectKey, pass.inputs]),
    saved.passes.map((pass) => [pass.effectKey, pass.inputs]),
  )

  const resaved = await compileProgram(program('let b = a()\nlet c = b()\nc().write(o0)'))
  assert.deepEqual(noiseSeeds(resaved), [83])
  assert.deepEqual(resaved.passes.map((pass) => pass.effectKey), saved.passes.map((pass) => pass.effectKey))
})

// A _seed stamped on a saved partial call is recorded at the let, so both uses
// of it draw that value; an authored seed: argument still wins over it.
test('a _seed stamp on a saved partial call holds across its uses', async () => {
  const stamped = await compileProgram(program('let b = a(_seed: 9)\nb().write(o0)\nb().write(o1)'))
  assert.deepEqual(noiseSeeds(stamped), [92, 92])

  const authored = await compileProgram(program('let b = a(_seed: 9)\nb(seed: 5).write(o0)'))
  assert.deepEqual(noiseSeeds(authored), [5])
})

// An _id in a saved partial call names the whole let value, so reusing it is the
// same "used more than once" mistake the direct-call form already refuses.
test('an _id inside a saved partial call is refused when the value is reused', async () => {
  const once = await compileProgram(program('let b = a(_id: "k")\nb().write(o0)'))
  assert.deepEqual(noiseSeeds(once), [1])

  for (const middle of [
    'let b = a(_id: "k")\nb().write(o0)\nb().write(o1)',
    'let b = a(_id: "k")\nlet c = b\nc().write(o0)\nb().write(o1)',
  ]) {
    await assert.rejects(
      () => compileProgram(program(middle)),
      (error) => {
        assert.equal(error.code, 'ERR_COMPILATION_FAILED')
        const errors = error.diagnostics.filter((d) => d.severity === 'error')
        assert.deepEqual(errors.map((d) => d.code), ['S011'], middle)
        assert.match(errors[0].message, /_id/)
        return true
      },
    )
  }
})
