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

// An explicit element seed decides the draw on its own: the let's name, an _id
// at the let or a second keyword argument must not move it, and stamping it at
// the use site replaces a seed inherited from the let.
test('a stamped _seed draws the same wherever it is written', async () => {
  const forms = [
    'noise(_seed: 5).write(o0)',
    'noise(_id: "k", _seed: 5).write(o0)',
    'let b = noise(_seed: 5)\nb().write(o0)',
    'let b = noise(_id: "k", _seed: 5)\nb().write(o0)',
    'let b = noise(_id: "k")\nb(_seed: 5).write(o0)',
  ]
  for (const form of forms) {
    const graph = await compileProgram(`search synth\nseed 7\n${form}\nrender(o0)`)
    assert.deepEqual(noiseSeeds(graph), [61], form)
  }

  const overridden = await compileProgram(
    'search synth\nseed 7\nlet b = noise(_id: "k", _seed: 3)\nb(_seed: 5).write(o0)\nrender(o0)',
  )
  assert.deepEqual(noiseSeeds(overridden), [61])
})

// _seed is a uint32 stamp, so both ends of 0..4294967295 are legal and every
// other shape is refused instead of being wrapped or truncated.
test('_seed is range-checked at the let and at the use site', async () => {
  const compile = (chain) => compileProgram(`search synth\nseed 7\n${chain}\nrender(o0)`)
  for (const [value, seed] of [['0', 86], ['4294967295', 17]]) {
    const atLet = await compile(`let b = noise(_seed: ${value})\nb().write(o0)`)
    assert.deepEqual(noiseSeeds(atLet), [seed], `_seed: ${value} at the let`)
    const atUse = await compile(`let b = noise()\nb(_seed: ${value}).write(o0)`)
    assert.deepEqual(noiseSeeds(atUse), [seed], `_seed: ${value} at the use`)
  }

  for (const bad of ['4294967296', '-1', '1.5', '"5"', 'true']) {
    for (const chain of [`let b = noise(_seed: ${bad})\nb().write(o0)`, `let b = noise()\nb(_seed: ${bad}).write(o0)`]) {
      await assert.rejects(
        () => compile(chain),
        (error) => {
          assert.equal(error.code, 'ERR_COMPILATION_FAILED')
          const errors = error.diagnostics.filter((d) => d.severity === 'error')
          assert.deepEqual(errors.map((d) => d.code), ['S012'], chain)
          assert.match(errors[0].message, /_seed must be a whole number/)
          return true
        },
      )
    }
  }
})

test('recompiling the same let program keeps its seeds', async () => {
  const source = 'search synth\nseed 7\nlet a = noise(_id: "k")\na().write(o0)\nrender(o0)'
  const seeds = await Promise.all([1, 2, 3].map(() => compileProgram(source).then(noiseSeeds)))
  assert.deepEqual(seeds, [[28], [28], [28]])
})
