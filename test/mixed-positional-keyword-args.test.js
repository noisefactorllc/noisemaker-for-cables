import assert from 'node:assert/strict'
import { test } from 'node:test'

// The compiler and Pipeline touch DOM globals at import time; the unit suite
// runs without a browser, so provide the same inert stubs the runtime expects.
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

const HEADER = 'search synth, filter\n'

async function uniformsOf(body, effectKey) {
  const graph = await compileProgram(`${HEADER}${body}`)
  const pass = graph.passes.filter((entry) => entry.effectKey === effectKey).pop()
  assert.ok(pass, `${effectKey} must compile`)
  return pass.uniforms
}

async function failureOf(body) {
  try {
    await compileProgram(`${HEADER}${body}`)
  } catch (error) {
    return { name: error.name, codes: (error.diagnostics || []).map((d) => d.code) }
  }
  return { name: null, codes: [] }
}

// Non-vacuity floor: pure positionals really do bind in parameter order at the
// chain head, so the mixed cases below are not passing because positionals are
// ignored entirely.
test('pure positionals bind sequentially at the head', async () => {
  const uniforms = await uniformsOf('noise(4, 6).write(o0)', 'synth.noise')
  assert.equal(uniforms.type, 4)
  assert.equal(uniforms.octaves, 6)
})

// Discriminating case: the keyword is on the FIRST parameter, so "align by
// original index" and "bind to the remaining unbound parameters" disagree.
// This port aligns by index, and the positional aimed at the keyword-bound slot
// is discarded rather than sliding onto radiusY. Recorded, not assumed.
test('head: a keyword on the first parameter blocks that positional slot', async () => {
  const one = await uniformsOf('let b = blur(radiusX: 20)\nnoise().b(9).write(o0)', 'filter.blur')
  assert.equal(one.radiusX, 20)
  assert.equal(one.radiusY, 5, 'positional 9 does not slide onto radiusY')
})

// A keyword on a later parameter leaves the earlier slots to positionals, both
// at the chain head and after a dot.
test('head: positionals fill the slots before a later keyword', async () => {
  const uniforms = await uniformsOf('let n = noise(octaves: 6)\nn(4).write(o0)', 'synth.noise')
  assert.equal(uniforms.type, 4)
  assert.equal(uniforms.octaves, 6)
})

test('after a dot: positionals fill the slots before a later keyword', async () => {
  const uniforms = await uniformsOf('let b = blur(radiusY: 8)\nnoise().b(3).write(o0)', 'filter.blur')
  assert.equal(uniforms.radiusX, 3)
  assert.equal(uniforms.radiusY, 8)
})

// An explicit keyword wins over the positional written in its slot; positionals
// keep their own index.
test('an explicit keyword overrides the positional in its slot', async () => {
  const uniforms = await uniformsOf('let b = blur(radiusX: 20)\nnoise().b(9, 17).write(o0)', 'filter.blur')
  assert.equal(uniforms.radiusX, 20)
  assert.equal(uniforms.radiusY, 17)
})

// Rejections stay clean: surplus positionals are S009, a single written call
// may not mix the two forms, an unknown keyword is S001.
test('surplus positionals are S009', async () => {
  assert.deepEqual(
    (await failureOf('let b = blur(radiusX: 20)\nnoise().b(9, 18, 19).write(o0)')).codes,
    ['S009'],
  )
  const many = Array.from({ length: 14 }, (_, i) => i + 1).join(', ')
  assert.deepEqual((await failureOf(`let n = noise(seed: 9)\nn(${many}).write(o0)`)).codes, ['S009'])
})

test('mixing both forms in one written call is rejected', async () => {
  const failure = await failureOf('noise().blur(3, radiusY: 8).write(o0)')
  assert.equal(failure.name, 'SyntaxError')
})

test('an unknown keyword is S001', async () => {
  assert.deepEqual((await failureOf('noise(nope: 3).write(o0)')).codes, ['S001'])
})

test('a repeated keyword keeps the last value', async () => {
  const uniforms = await uniformsOf('noise(seed: 3, seed: 4).write(o0)', 'synth.noise')
  assert.equal(uniforms.seed, 4)
})
