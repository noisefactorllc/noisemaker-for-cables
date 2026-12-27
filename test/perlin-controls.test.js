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
const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

// Omitted Perlin arguments must land on whatever the registered definition
// declares, so compare against the catalog default and also pin the values
// the active 2.x kit ships (75/2). Pinning both catches a stale kit whose
// definition and intake agree with each other but with the wrong numbers.
const perlinPasses = (compiled) =>
  compiled.passes.filter((p) => p.effectKey === 'synth.perlin')
const pair = (pass) => [pass.uniforms.scale, pass.uniforms.octaves]

const omitted = await compileProgram('search synth\nperlin().write(o0)\nrender(o0)')
const single = perlinPasses(omitted)

// Reading the definition after the first compile: registration happens there.
const definition = core.getEffect('synth.perlin').globals
const catalog = { scale: definition.scale.default, octaves: definition.octaves.default }
assert.equal(single.length, 1)

test('omitted perlin uniforms carry the registered definition defaults', () => {
  assert.deepEqual(pair(single[0]), [catalog.scale, catalog.octaves])
  assert.equal(single[0].uniforms.scale, catalog.scale)
  assert.equal(single[0].uniforms.octaves, catalog.octaves)
  assert.deepEqual(pair(single[0]), [75, 2])
})

// Each single argument is deliberately the non-default value for its own slot,
// so an argument the intake ignores can no longer pass by coinciding with the
// default. The omitted partner is checked against the catalog default.
const octaveOnly = await compileProgram('search synth\nperlin(octaves:1).write(o0)\nrender(o0)')
const scaleOnly = await compileProgram('search synth\nperlin(scale:25).write(o0)\nrender(o0)')

test('one explicit perlin argument leaves the other at the catalog default', () => {
  const oct = perlinPasses(octaveOnly)[0]
  const scl = perlinPasses(scaleOnly)[0]
  assert.notEqual(1, catalog.octaves)
  assert.notEqual(25, catalog.scale)
  assert.deepEqual(pair(oct), [catalog.scale, 1])
  assert.deepEqual(pair(scl), [25, catalog.octaves])
  assert.equal(oct.uniforms.scale, catalog.scale)
  assert.equal(scl.uniforms.octaves, catalog.octaves)
})

// Two nodes on separate outputs in a single program: the explicit 25/1 pair
// stays 25/1 and the explicit 75/2 pair (which happens to equal the defaults)
// stays 75/2, in declaration order, with distinct pass ids.
const both = perlinPasses(
  await compileProgram(
    'search synth\nperlin(scale:25, octaves:1).write(o0)\nperlin(scale:75, octaves:2).write(o1)\nrender(o1)',
  ),
)

test('explicit 25/1 and 75/2 stay separate across outputs', () => {
  assert.equal(both.length, 2)
  assert.deepEqual(pair(both[0]), [25, 1])
  assert.deepEqual(pair(both[1]), [75, 2])
  assert.notEqual(both[0].id, both[1].id)
  assert.notEqual(both[0].outputs?.color, both[1].outputs?.color)
})
