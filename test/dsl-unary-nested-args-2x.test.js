import assert from 'node:assert/strict'
import { test } from 'node:test'

// Same shipped-browser-globals shim the other 2.x compiler tests install before
// pulling in the engine, so registerAllEffects() runs against the real catalog.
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

// `media` carries signed float parameters (rotation, offsetX) so a negative or
// double-negated argument reaches the uniform without range clamping, and a
// vec2 parameter (imageSize) so vector components are validated element-wise.
const media = (args) => `search synth\nseed 3\nmedia(${args}).write(o0)\nrender(o0)`

const solid = (args) => `search synth\nseed 3\nsolid(${args}).write(o0)\nrender(o0)`

const uniformsOf = async (source, effectKey) => {
  const graph = await compileProgram(source)
  const pass = graph.passes.find((candidate) => candidate.effectKey === effectKey)
  assert.ok(pass, `expected a ${effectKey} pass`)
  return pass.uniforms
}

// compileProgram only reports warnings through console.warn; errors throw.
const compileCapturingWarnings = async (source) => {
  const seen = []
  const previous = console.warn
  console.warn = (...args) => seen.push(args.join(' '))
  try {
    return { graph: await compileProgram(source), warnings: seen }
  } finally {
    console.warn = previous
  }
}

test('signed numeric arguments reach the uniform unclamped', async () => {
  const cases = [
    { arg: '-0.5', expected: -0.5 },
    { arg: '+-0.5', expected: -0.5 },
    { arg: '-+0.5', expected: -0.5 },
    { arg: '--0.5', expected: 0.5 },
    { arg: '+2.0', expected: 2 },
    { arg: '--1', expected: 1 },
    { arg: '-(0.5)', expected: -0.5 },
    { arg: '-((0.5))', expected: -0.5 },
    { arg: '-(-(-0.5))', expected: -0.5 },
    { arg: '+((+0.25))', expected: 0.25 },
  ]
  for (const { arg, expected } of cases) {
    assert.equal((await uniformsOf(media(`rotation: ${arg}`), 'synth.media')).rotation, expected, `rotation: ${arg}`)
    assert.equal((await uniformsOf(media(`offsetX: ${arg}`), 'synth.media')).offsetX, expected, `offsetX: ${arg}`)
  }
})

test('negative and positive vector components stay element-wise', async () => {
  assert.deepEqual((await uniformsOf(media('imageSize: vec2(-1, -0.5)'), 'synth.media')).imageSize, [-1, -0.5])
  assert.deepEqual((await uniformsOf(media('imageSize: vec2(--1, +2.0)'), 'synth.media')).imageSize, [1, 2])
  assert.deepEqual(
    (await uniformsOf(media('imageSize: vec2(-(1), -((0.5)))'), 'synth.media')).imageSize,
    [-1, -0.5],
  )
  assert.deepEqual((await uniformsOf(solid('color: vec3(-1, -0.5, 0.25)'), 'synth.solid')).color, [-1, -0.5, 0.25])
  assert.deepEqual((await uniformsOf(solid('color: vec3(--1, +0.5, -(0.25))'), 'synth.solid')).color, [1, 0.5, -0.25])
  assert.deepEqual(
    (await uniformsOf(solid('color: vec4(-1, -0.5, 0.25, -2)'), 'synth.solid')).color,
    [-1, -0.5, 0.25, -2],
  )
})

test('negative zero keeps its sign through unary minus', async () => {
  assert.ok(Object.is((await uniformsOf(media('rotation: -0.0'), 'synth.media')).rotation, -0))
})

test('a double-negated argument is not read as a decrement operator', async () => {
  const { graph, warnings } = await compileCapturingWarnings(media('rotation: --1'))
  const pass = graph.passes.find((candidate) => candidate.effectKey === 'synth.media')
  assert.equal(pass.uniforms.rotation, 1)
  assert.equal(warnings.filter((line) => /S00[12]/.test(line)).length, 0)
})

test('signed arguments to a range-clamped parameter are clamped, not rejected', async () => {
  assert.equal((await uniformsOf(solid('alpha: -0.5'), 'synth.solid')).alpha, 0)
  assert.equal((await uniformsOf(solid('alpha: --1'), 'synth.solid')).alpha, 1)
})

test('a nested parenthesised expression inside a call still evaluates', async () => {
  assert.equal((await uniformsOf(media('rotation: -((1 + 1) * 0.5)'), 'synth.media')).rotation, -1)
  assert.equal((await uniformsOf(media('offsetX: +(((0.5))) - 1'), 'synth.media')).offsetX, -0.5)
})

test('whitespace, newlines and comments around a sign still tokenize as one argument', async () => {
  assert.equal((await uniformsOf(media('rotation: - 0.5'), 'synth.media')).rotation, -0.5)
  assert.equal((await uniformsOf(media('rotation: /* before */ -0.5'), 'synth.media')).rotation, -0.5)
  assert.equal((await uniformsOf('search synth\nseed 3\nmedia(rotation: -\n-1).write(o0)\nrender(o0)', 'synth.media')).rotation, 1)
  assert.deepEqual(
    (await uniformsOf('search synth\nseed 3\nmedia(imageSize: vec2(-1,\n  -0.5)).write(o0)\nrender(o0)', 'synth.media')).imageSize,
    [-1, -0.5],
  )
})

// A nested call stays a Call node in the argument slot instead of being folded
// to its result, so the slot receives the default and the signed components
// beside it are unaffected: no sign is smeared onto a neighbour and nothing
// throws. Pinned so evaluating call arguments has to update this deliberately.
test('a nested call argument does not disturb signed siblings', async () => {
  assert.deepEqual(
    (await uniformsOf(media('imageSize: vec2(min(1, 2), -0.5)'), 'synth.media')).imageSize,
    [0, -0.5],
  )
  assert.deepEqual(
    (await uniformsOf(media('imageSize: vec2(max(-1, -2), +0.5)'), 'synth.media')).imageSize,
    [0, 0.5],
  )
  assert.deepEqual(
    (await uniformsOf(solid('color: vec3(min(1, 2), -0.5, --0.25)'), 'synth.solid')).color,
    [0, -0.5, 0.25],
  )
})

// The 2.x grammar folds unary minus only over Number nodes: a minus applied to a
// call result is a parse error rather than a silently dropped sign or a crash
// outside the diagnostic path. Pinned so widening the grammar has to update this
// expectation deliberately.
test('unary minus on a call result is a clean parse error, not a miscompile', async () => {
  for (const arg of ['-min(1, 2)', '-(abs(1))', '-sin(0.1)', '1 + min(1, 2)', 'abs(-1) * 2']) {
    await assert.rejects(
      () => compileProgram(media(`rotation: ${arg}`)),
      (error) => {
        assert.equal(diagnosticCode(error), 'P001', `${arg}: ${error.message}`)
        return true
      },
      `rotation: ${arg}`,
    )
  }
  // Unary plus consumes no operand of its own, so it is a plain no-op here.
  assert.equal((await uniformsOf(media('rotation: +min(1, 2)'), 'synth.media')).rotation, 0)
})

// A sign on a fold that lands on a non-finite value stays a Number node: the
// value reaches the slot validator, which warns and falls back to the default
// instead of throwing.
test('a signed non-finite fold is rejected by slot validation only', async () => {
  for (const arg of ['-1/0', '-0/0', '--1/0']) {
    const { graph, warnings } = await compileCapturingWarnings(media(`rotation: ${arg}`))
    const pass = graph.passes.find((candidate) => candidate.effectKey === 'synth.media')
    assert.equal(pass.uniforms.rotation, 0, `rotation: ${arg}`)
    assert.equal(warnings.filter((line) => /S002/.test(line)).length, 1, `rotation: ${arg}`)
  }
})

// The 2.x lexer reads a NUMBER as digits with an optional fractional part; an
// exponent is not part of the token, so `1e-3` splits into `1`, `e`, `-`, `3`.
// The parser then rejects it with P002 instead of silently compiling `1`, and
// nothing throws outside the diagnostic path. Pinned here so a future lexer
// change has to update this expectation deliberately.
const diagnosticCode = (error) => error?.diagnostic?.code ?? error?.code

test('exponent notation is reported as a parse error, not miscompiled', async () => {
  for (const arg of ['1e-3', '-1e-3', '+1e-3', '2.0e+3', '1E3', '1e3']) {
    await assert.rejects(
      () => compileProgram(media(`rotation: ${arg}`)),
      (error) => {
        assert.equal(diagnosticCode(error), 'P002', `${arg}: ${error.message}`)
        return true
      },
      `rotation: ${arg}`,
    )
  }
  // The plain decimal spelling of the same values compiles.
  assert.equal((await uniformsOf(media('rotation: -0.001'), 'synth.media')).rotation, -0.001)
})
