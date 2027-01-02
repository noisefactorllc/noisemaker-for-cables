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

// The pair above stays 75/2 on the second node, which is also the default, so a
// second node that ignored its arguments would pass it. Pair two nodes that are
// both off-default instead, then reverse the order so neither slot can inherit
// the other node's explicit value or the default.
const distinct = perlinPasses(
  await compileProgram(
    'search synth\nperlin(scale:25, octaves:1).write(o0)\nperlin(scale:40, octaves:3).write(o1)\nrender(o1)',
  ),
)
const mixed = perlinPasses(
  await compileProgram(
    'search synth\nperlin(scale:40, octaves:3).write(o0)\nperlin().write(o1)\nrender(o1)',
  ),
)

test('two off-default perlin nodes keep their own values, and an omitted node after them keeps the defaults', () => {
  assert.equal(distinct.length, 2)
  assert.deepEqual(pair(distinct[0]), [25, 1])
  assert.deepEqual(pair(distinct[1]), [40, 3])
  assert.notEqual(distinct[0].id, distinct[1].id)
  assert.equal(mixed.length, 2)
  assert.deepEqual(pair(mixed[0]), [40, 3])
  assert.deepEqual(pair(mixed[1]), [catalog.scale, catalog.octaves])
})

// Clamping is measured against the registered min/max, not literals, so the
// boundary tracks the definition the kit ships. Both arguments clamp in one
// pass and the sibling of a clamped argument keeps its explicit value.
const clamped = perlinPasses(
  await compileProgram(
    `search synth\nperlin(scale:${definition.scale.max + 1}, octaves:${definition.octaves.max + 1}).write(o0)\nrender(o0)`,
  ),
)
const clampedLow = perlinPasses(
  await compileProgram(
    `search synth\nperlin(scale:${definition.scale.min - 1}, octaves:1).write(o0)\nrender(o0)`,
  ),
)

test('perlin clamps to the registered min/max on both edges and leaves the sibling explicit', () => {
  assert.deepEqual(pair(clamped[0]), [
    definition.scale.max,
    definition.octaves.max,
  ])
  assert.deepEqual(pair(clampedLow[0]), [definition.scale.min, 1])
  assert.notEqual(definition.scale.max + 1, definition.scale.max)
  assert.notEqual(definition.octaves.max + 1, definition.octaves.max)
})

// The edges above are one past max and one before min, so they only prove that
// out-of-range values land on the edge -- an intake that rejected the edge
// value itself and fell back to the default would still pass them. The edge
// values must survive unchanged, in both slots at once, and must not be
// swapped: min scale only pairs with max octaves here.
const atEdges = perlinPasses(
  await compileProgram(
    `search synth\nperlin(scale:${definition.scale.min}, octaves:${definition.octaves.max}).write(o0)\nrender(o0)`,
  ),
)
const atEdgesFlipped = perlinPasses(
  await compileProgram(
    `search synth\nperlin(scale:${definition.scale.max}, octaves:${definition.octaves.min}).write(o0)\nrender(o0)`,
  ),
)

test('perlin keeps the registered min/max values themselves at both edges', () => {
  assert.notEqual(definition.scale.min, definition.scale.max)
  assert.notEqual(definition.octaves.min, definition.octaves.max)
  assert.deepEqual(pair(atEdges[0]), [definition.scale.min, definition.octaves.max])
  assert.deepEqual(pair(atEdgesFlipped[0]), [definition.scale.max, definition.octaves.min])
  assert.notDeepEqual(pair(atEdges[0]), pair(atEdgesFlipped[0]))
})

// octaves is an int parameter, so a fractional argument must round (or fall
// back) to a whole number the definition allows. Asserting only 1 against the
// max edge above would let 1.5 through as a non-integral uniform.
const fractional = perlinPasses(
  await compileProgram(
    `search synth\nperlin(octaves:${definition.octaves.min + 0.5}).write(o0)\nrender(o0)`,
  ),
)

test('a fractional perlin octaves argument still lands on a registered integer', () => {
  const octaves = fractional[0].uniforms.octaves
  assert.equal(Number.isInteger(octaves), true)
  assert.ok(octaves >= definition.octaves.min, `${octaves} below the min`)
  assert.ok(octaves <= definition.octaves.max, `${octaves} above the max`)
  assert.equal(fractional[0].uniforms.scale, catalog.scale)
})

// Rounding, not truncation, is what the pinned intake does: 2.5 is above the
// .5 boundary and 1.5 is exactly on it, so a Math.floor intake would report
// 2 and 1 here. Both stay integers, and the untouched slot keeps the default.
const roundedUp = perlinPasses(
  await compileProgram('search synth\nperlin(octaves:2.5).write(o0)\nrender(o0)'),
)
const roundedHalf = perlinPasses(
  await compileProgram('search synth\nperlin(octaves:1.5).write(o0)\nrender(o0)'),
)

test('fractional perlin octaves round rather than truncate, both at and above the half', () => {
  assert.equal(roundedUp[0].uniforms.octaves, 3)
  assert.equal(roundedHalf[0].uniforms.octaves, 2)
  assert.equal(Number.isInteger(roundedUp[0].uniforms.octaves), true)
  assert.equal(Number.isInteger(roundedHalf[0].uniforms.octaves), true)
  assert.equal(roundedUp[0].uniforms.scale, catalog.scale)
  assert.equal(roundedHalf[0].uniforms.scale, catalog.scale)
})

// scale is a float parameter, so an in-range fractional argument must survive
// verbatim instead of being rounded like octaves. 0.5 and 6.5 sit between the
// registered bounds and are distinct from both the default and each other.
const fractionalScale = perlinPasses(
  await compileProgram('search synth\nperlin(scale:0.5, octaves:6.5).write(o0)\nrender(o0)'),
)

test('an in-range fractional perlin scale is not rounded, while octaves still is', () => {
  assert.equal(fractionalScale[0].uniforms.scale, 0.5)
  assert.notEqual(fractionalScale[0].uniforms.scale, catalog.scale)
  assert.equal(fractionalScale[0].uniforms.octaves, 6)
  assert.ok(fractionalScale[0].uniforms.scale >= definition.scale.min)
  assert.ok(fractionalScale[0].uniforms.scale <= definition.scale.max)
})

// Out-of-range values clamp; they are not rejected and not reset to the
// default. Checked below min, above max, and far outside the bound so a clamp
// that only reads the first digit cannot pass.
const farOutside = perlinPasses(
  await compileProgram('search synth\nperlin(scale:-16777215, octaves:-16777215).write(o0)\nrender(o0)'),
)

test('far out-of-range perlin arguments clamp to the registered bounds instead of erroring', () => {
  assert.deepEqual(pair(farOutside[0]), [definition.scale.min, definition.octaves.min])
  assert.notDeepEqual(pair(farOutside[0]), [catalog.scale, catalog.octaves])
})
