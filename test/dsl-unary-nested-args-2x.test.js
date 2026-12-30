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

// Shared helpers for the boundary cases below. `media()`/`solid()` put the
// argument on line 3, so a diagnostic is checked against that exact line: the
// character under the reported column has to be the one the case names.
const ARG_LINE = 3
const lineOf = (source) => source.split('\n')[ARG_LINE - 1]

const refusalOf = async (source) => {
  try {
    await compileProgram(source)
  } catch (error) {
    assert.ok(error instanceof SyntaxError, `expected SyntaxError, got ${error?.name}`)
    assert.ok(error.diagnostic, `${JSON.stringify(source)}: refusal carried no structured diagnostic`)
    return error.diagnostic
  }
  assert.fail(`expected a refusal for ${JSON.stringify(source)}, the program compiled`)
}

const charUnderReport = (source, diagnostic) => lineOf(source)[diagnostic.location.column - 1]

test('a run of unary signs of any length folds by count, never by recursion limit', async () => {
  // Parity of the sign count decides the result; a lexer that folded only a
  // fixed prefix, or a parser that recursed per sign, would show up here.
  for (const count of [2, 3, 4, 5, 100, 101]) {
    const arg = `${'-'.repeat(count)}1`
    assert.equal((await uniformsOf(media(`rotation: ${arg}`), 'synth.media')).rotation, count % 2 === 1 ? -1 : 1, arg)
  }
  assert.equal((await uniformsOf(media(`rotation: ${'-+'.repeat(50)}-1`), 'synth.media')).rotation, -1)
})

test('a signed malformed operand is refused where the operand starts', async () => {
  // `-` over a literal that is not a Number: the sign must not swallow the
  // token as a negative value, and the refusal must name "Expected number".
  for (const [arg, offending] of [
    ['-true', 't'],
    ['-#f00', '#'],
    ['-"a"', '"'],
  ]) {
    const diagnostic = await refusalOf(media(`rotation: ${arg}`))
    assert.equal(diagnostic.code, 'P001', arg)
    assert.equal(diagnostic.message, 'Expected number', arg)
    assert.equal(charUnderReport(media(`rotation: ${arg}`), diagnostic), offending, `${arg}: column`)
  }
  // An OutputRef carries no lexer span, so the same refusal has no location.
  // Pinned deliberately: the error is still a parser diagnostic, not a throw
  // from codegen or the slot validator.
  const outputRef = await refusalOf(media('rotation: -o0'))
  assert.equal(outputRef.code, 'P001')
  assert.equal(outputRef.message, 'Expected number')
  assert.equal(outputRef.location, null)
})

test('a signed argument followed by more input is refused at the extra token', async () => {
  for (const [arg, extra] of [
    ['1 1', '1'],
    ['-1 1', '1'],
    ['-0.5 0.5', '0'],
    ['-((1))extra', 'e'],
  ]) {
    const source = media(`rotation: ${arg}`)
    const diagnostic = await refusalOf(source)
    assert.equal(diagnostic.code, 'P002', `${arg}: ${diagnostic.message}`)
    assert.equal(diagnostic.message, `Expect ')' at line ${ARG_LINE} col ${diagnostic.location.column}`, arg)
    assert.equal(charUnderReport(source, diagnostic), extra, `${arg}: column`)
  }
})

test('a sign with no operand is refused at the closing paren, not silently dropped', async () => {
  for (const [arg, offending] of [
    ['-', ')'],
    ['--', ')'],
    ['-( )', ')'],
    ['-/*x*/', '/'],
  ]) {
    const source = media(`rotation: ${arg}`)
    const diagnostic = await refusalOf(source)
    assert.equal(diagnostic.code, 'P001', `${arg}: ${diagnostic.code}`)
    assert.match(diagnostic.message, /^Unexpected token (RPAREN|COMMENT) at line 3 col \d+$/, arg)
    assert.equal(charUnderReport(source, diagnostic), offending, `${arg}: column`)
  }
})

test('a signed nested call inside a vector is refused, its signed sibling untouched', async () => {
  const source = media('imageSize: vec2(-min(1,2), -0.5)')
  const diagnostic = await refusalOf(source)
  assert.equal(diagnostic.code, 'P001')
  assert.equal(diagnostic.message, 'Expected number')
  assert.equal(charUnderReport(source, diagnostic), 'm', 'the column sits on the call to negate')

  // Unary plus consumes no operand, so the same slot is a no-op that lands the
  // default, and the signed sibling is unaffected.
  const { graph, warnings } = await compileCapturingWarnings(media('imageSize: vec2(+min(1,2), -0.5)'))
  const pass = graph.passes.find((candidate) => candidate.effectKey === 'synth.media')
  assert.deepEqual(pass.uniforms.imageSize, [0, -0.5])
  assert.equal(warnings.filter((line) => /S002/.test(line)).length, 1, 'only the defaulted component warns')
})

test('a short or comma-broken vector list defaults the slot once, with one warning', async () => {
  for (const arg of ['vec2(-1)', 'vec2(-1,)', 'vec3(-1 -0.5, 0.25)']) {
    const effectKey = arg.startsWith('vec2') ? 'synth.media' : 'synth.solid'
    const field = arg.startsWith('vec2') ? 'imageSize' : 'color'
    const source = arg.startsWith('vec2') ? media(`imageSize: ${arg}`) : solid(`color: ${arg}`)
    const { graph, warnings } = await compileCapturingWarnings(source)
    const pass = graph.passes.find((candidate) => candidate.effectKey === effectKey)
    assert.deepEqual(pass.uniforms[field], arg.startsWith('vec2') ? [1024, 1024] : [0.5, 0.5, 0.5], arg)
    assert.equal(warnings.filter((line) => /S002/.test(line)).length, 1, `${arg}: exactly one slot warning`)
  }
  // A trailing comma after a complete list stays accepted, sign and all.
  assert.deepEqual(
    (await uniformsOf(solid('color: vec4(-1, -0.5, 0.25, -2,)'), 'synth.solid')).color,
    [-1, -0.5, 0.25, -2],
  )
})

test('a signed non-finite vector component warns per element and never lands as NaN', async () => {
  const mediaCase = await compileCapturingWarnings(media('imageSize: vec2(2, -1/0)'))
  const mediaPass = mediaCase.graph.passes.find((candidate) => candidate.effectKey === 'synth.media')
  assert.deepEqual(mediaPass.uniforms.imageSize, [1024, 1024], 'the whole slot falls back')
  const finite = mediaCase.warnings.filter((line) => /S002/.test(line))
  assert.equal(finite.length, 1, mediaCase.warnings.join(' | '))
  assert.match(finite[0], /got -Infinity, requires a finite number/, 'the sign survives into the diagnostic')

  const solidCase = await compileCapturingWarnings(solid('color: vec4(-1/0, -0/0, --1/0, 1/0)'))
  const solidPass = solidCase.graph.passes.find((candidate) => candidate.effectKey === 'synth.solid')
  assert.deepEqual(solidPass.uniforms.color, [0.5, 0.5, 0.5])
  assert.equal(solidCase.warnings.filter((line) => /S002/.test(line)).length, 4, 'one warning per bad component')
  assert.ok(solidPass.uniforms.color.every(Number.isFinite), 'no NaN or Infinity reaches the uniform')
})

test('negative zero survives parenthesised negation inside a vector, element by element', async () => {
  // Object.is per component: a vector path that rebuilt the array through
  // arithmetic would turn the first -0 into +0 while leaving the rest.
  const color = (await uniformsOf(solid('color: vec3(-0.0, -(-0.0), --0.0)'), 'synth.solid')).color
  assert.deepEqual(color.map((value) => Object.is(value, -0)), [true, false, false])
  const wide = (await uniformsOf(solid('color: vec4(-0.0, -(-0.0), 1, 1)'), 'synth.solid')).color
  assert.deepEqual(wide.map((value) => Object.is(value, -0)), [true, false, false, false])
  const vector = (await uniformsOf(media('imageSize: vec2(-0.0, --0.0)'), 'synth.media')).imageSize
  assert.deepEqual(vector.map((value) => Object.is(value, -0)), [true, false])
})

test('deep nesting evaluates, and unbalanced nesting is a parse error, not a crash', async () => {
  const depth = 100
  const nested = `rotation: ${'('.repeat(depth)}-1${')'.repeat(depth)}`
  assert.equal((await uniformsOf(media(nested), 'synth.media')).rotation, -1)

  const unbalanced = `rotation: ${'('.repeat(depth * 2)}-1${')'.repeat(depth * 2 - 1)}`
  const source = media(unbalanced)
  const diagnostic = await refusalOf(source)
  assert.equal(diagnostic.code, 'P002', diagnostic.message)
  assert.ok(
    diagnostic.location.column > source.indexOf('-1'),
    `expected the report past the unterminated argument, got column ${diagnostic.location.column}`,
  )
  assert.equal(charUnderReport(source, diagnostic), '.', 'the report sits on the call that follows')
})
