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
const { lex } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

// Canonical 2.x grammar (shaders/src/lang/lexer.js:377-385,458-469): a NUMBER is
// `digits`, `digits.digits`, or `.digits`. Nothing else is numeric — no
// exponents, no hex, no `_` separators, no trailing point, no second point.
// These tables pin that grammar, so a lexer that starts accepting `1e-3` as one
// NUMBER has to update this file on purpose.
const VALID = [
  ['0', 0],
  ['7', 7],
  ['100', 100],
  ['0.5', 0.5],
  ['0.001', 0.001],
  ['99.375', 99.375],
  ['.5', 0.5],
  ['.000125', 0.000125],
  ['0.0', 0],
  ['.0', 0],
  // Leading zeros are not a separate token, so the value is the decimal the
  // literal spells and the lexeme is kept verbatim.
  ['007', 7],
  ['00.5', 0.5],
  ['1.50', 1.5],
  ['99.999', 99.999],
  // Full 53-bit mantissa round-trips exactly through the uniform.
  ['0.30000000000000004', 0.30000000000000004],
]

// `-` is its own MINUS token, so a signed literal reaches the uniform only
// through the unary path. These compare with Object.is so `-0` is not folded
// into `0` silently.
const SIGNED = [
  ['-1', -1],
  ['-.5', -0.5],
  ['-99.5', -99.5],
  ['-0', -0],
  ['-.0', -0],
  ['+1', 1],
  // Chained unary signs: each operator is a separate token and they cancel.
  ['--1', 1],
  ['- 1', -1],
  ['-+1', -1],
]

// Arithmetic in the argument slot is evaluated, not glued into the number
// token, so `1e-3` must not be reachable as `1e` minus `3`.
const EXPRESSIONS = [
  ['1+2', 3],
  ['2*0.25', 0.5],
  ['.5+.5', 1],
]

// Absolute source offsets in a program where a number appears on an earlier,
// longer line: number tokens append an offset to lexer coordinates that were
// moved to line 3, so the absolute index has to come from `src.indexOf`.
const ABSOLUTE_PROGRAM = 'search synth\nlet k = 0.25\nmedia(offsetX: .25)'

// `e`/`E` after a valid decimal, hex, underscore separators, a trailing point, a
// second point, and a point before the exponent. `offset` is the 0-based index
// inside the literal of the character the refusal must point at: the first
// character that cannot continue a canonical 2.x number token.
const INVALID = [
  ['1e-3', 1],
  ['2.5e+2', 3],
  ['1E3', 1],
  ['1e3', 1],
  ['2.0e+3', 3],
  ['.5e3', 2],
  ['1e', 1],
  ['1e+', 1],
  ['1e-', 1],
  ['1.5e', 3],
  ['3.e2', 1],
  ['1.2.3', 3],
  ['1..2', 1],
  ['0x10', 1],
  ['1_000', 1],
  ['1.', 1],
  ['12abc', 2],
  // Longer mantissas and deeper second points: the tail after the exponent
  // marker is refused at the marker, never parsed as a number.
  ['123.456e7', 7],
  ['.000125e-3', 7],
  ['1000000e0', 7],
  ['1.5E-12', 3],
  ['0.0000001.2', 9],
  ['9.5.5', 3],
]
const WITH_EXPONENT = ([literal]) => /[eE]/.test(literal)

// `media` carries `offsetX`, a float parameter whose range is [-100, 100], so
// every VALID literal above reaches the uniform unchanged and unclamped, which
// makes an exact comparison meaningful. `offsetX: 1234.5` clamps to 100 with an
// S002 warning, which is why the positive table stays inside the range.
const program = (literal) => `search synth\nseed 3\nmedia(offsetX: ${literal}).write(o0)\nrender(o0)`
const SOURCE_LINE = 3
const PREFIX = 'media(offsetX: '

// Every literal sits on line 3 after the identical prefix, so a diagnostic
// column maps straight back to an index inside the literal (1-based column).
const literalColumn = () => program('0').split('\n')[SOURCE_LINE - 1].indexOf(PREFIX) + PREFIX.length + 1

// compileProgram reports warnings through console.warn and throws structured
// SyntaxErrors for refusals; the graph it returns has no `diagnostics` field, so
// warnings are captured here rather than read off the graph.
async function compileCapturingWarnings(literal) {
  const warnings = []
  const previous = console.warn
  console.warn = (...args) => warnings.push(args.join(' '))
  try {
    return { graph: await compileProgram(program(literal)), warnings }
  } finally {
    console.warn = previous
  }
}

const numberTokens = (literal) => lex(`media(offsetX: ${literal})`).filter((token) => token.type === 'NUMBER')

// The table's invariant, checked once so every row can lean on it: lexing a
// refused literal yields a first NUMBER whose lexeme is exactly the prefix that
// stops at `offset`, and that token ends at the absolute index of that
// character. The tail may itself lex as more numbers (`1.2.3` is `1.2` then
// `.3`), which is precisely why the parser refuses: the leftover token is not
// the `)` it needs. A lexer that swallowed `1e` or `1.2.3` whole would break
// this before any column assertion ran.
function assertRefusalIsPrefix(literal, offset) {
  const numbers = numberTokens(literal)
  assert.ok(numbers.length >= 1, `${literal}: expected a NUMBER before the offending character`)
  assert.equal(numbers[0].lexeme, literal.slice(0, offset), `${literal}: first NUMBER must stop at the offending character`)
  assert.equal(numbers[0].position.end, PREFIX.length + offset, `${literal}: first NUMBER must end where the refusal starts`)
  assert.notEqual(offset, literal.length, `${literal}: the offending character must exist inside the literal`)
}

// A refusal must be a SyntaxError carrying one structured parser diagnostic on
// the offending character: right code, stage, severity, line and column, and the
// character under the reported column must be the one this case names.
async function assertRefusedAt(literal, offset) {
  let error = null
  try {
    await compileProgram(program(literal))
  } catch (caught) {
    error = caught
  }
  assert.ok(error, `${literal}: expected a refusal, the program compiled`)
  assert.ok(error instanceof SyntaxError, `${literal}: expected SyntaxError, got ${error?.name}`)
  const diagnostic = error.diagnostic
  assert.ok(diagnostic, `${literal}: refusal carried no structured diagnostic`)
  assert.equal(diagnostic.code, 'P002', `${literal}: code`)
  assert.equal(diagnostic.stage, 'parser', `${literal}: stage`)
  assert.equal(diagnostic.severity, 'error', `${literal}: severity`)
  assert.equal(diagnostic.location?.line, SOURCE_LINE, `${literal}: line`)
  assert.equal(diagnostic.location?.column, literalColumn() + offset, `${literal}: column`)
  const line = program(literal).split('\n')[SOURCE_LINE - 1]
  assert.equal(
    line[diagnostic.location.column - 1],
    literal[offset],
    `${literal}: column points at ${JSON.stringify(line[diagnostic.location.column - 1])}, expected ${JSON.stringify(literal[offset])}`,
  )
  assert.doesNotMatch(String(diagnostic.message), /NaN|Infinity/, `${literal}: message`)
}

test('integer, decimal and leading-dot literals lex to exactly one NUMBER token', () => {
  for (const [literal] of VALID) {
    const numbers = numberTokens(literal)
    assert.equal(numbers.length, 1, `${literal}: expected one NUMBER, got ${numbers.map((t) => `${t.type}:${t.lexeme}`).join(' ')}`)
    assert.equal(numbers[0].lexeme, literal, `${literal}: the whole literal is one token, never a prefix`)
    // The prefix is 15 characters, so the literal starts at column 16 and the
    // token spans exactly its own characters.
    assert.deepEqual(
      {
        line: numbers[0].position.line,
        column: numbers[0].position.column,
        start: numbers[0].position.start,
        end: numbers[0].position.end,
      },
      { line: 1, column: PREFIX.length + 1, start: PREFIX.length, end: PREFIX.length + literal.length },
      `${literal}: move/position`,
    )
  }
})

test('valid literals compile to their exact finite uniform value with no warnings', async () => {
  for (const [literal, expected] of VALID) {
    const { graph, warnings } = await compileCapturingWarnings(literal)
    const pass = graph.passes.find((candidate) => candidate.effectKey === 'synth.media')
    assert.ok(pass, `expected a synth.media pass for ${literal}`)
    // Exact equality, not approximate: a NaN, a truncation, or an exponent-only
    // parse would all fail here.
    assert.equal(pass.uniforms.offsetX, expected, `offsetX for ${literal}`)
    assert.ok(Number.isFinite(pass.uniforms.offsetX), `${literal}: uniform must be finite`)
    assert.deepEqual(warnings, [], `${literal}: expected no diagnostics, got ${warnings.join(' | ')}`)
  }
})

test('scientific notation is refused at the offending character, never truncated', async () => {
  for (const [literal, offset] of INVALID.filter(WITH_EXPONENT)) {
    await assertRefusedAt(literal, offset)
    // No silent truncation: the literal must not collapse into a single NUMBER
    // whose lexeme is a prefix such as `1` or `2.5`.
    const numbers = numberTokens(literal)
    assert.ok(
      numbers.length !== 1 || numbers[0].lexeme !== literal,
      `${literal}: lexed as one NUMBER ${JSON.stringify(numbers[0]?.lexeme)}`,
    )
  }
})

test('malformed numeric literals are refused with accurate line/column', async () => {
  for (const [literal, offset] of INVALID.filter((entry) => !WITH_EXPONENT(entry))) {
    assertRefusalIsPrefix(literal, offset)
    await assertRefusedAt(literal, offset)
  }
})

test('signed and leading-zero literals keep their exact numeric value', async () => {
  for (const [literal, expected] of [...SIGNED, ...VALID.filter(([text]) => /^0\d/.test(text))]) {
    const { graph, warnings } = await compileCapturingWarnings(literal)
    const pass = graph.passes.find((candidate) => candidate.effectKey === 'synth.media')
    assert.ok(pass, `expected a synth.media pass for ${literal}`)
    // Object.is, not assert.equal: -0 and 0 are different uniforms.
    assert.ok(Object.is(pass.uniforms.offsetX, expected), `${literal}: offsetX is ${String(pass.uniforms.offsetX)}, expected ${String(expected)}`)
    assert.deepEqual(warnings, [], `${literal}: expected no diagnostics, got ${warnings.join(' | ')}`)
  }
})

test('parenthesised arithmetic in the argument slot never becomes an exponent', async () => {
  for (const [literal, expected] of EXPRESSIONS) {
    const { graph, warnings } = await compileCapturingWarnings(literal)
    const pass = graph.passes.find((candidate) => candidate.effectKey === 'synth.media')
    assert.ok(pass, `expected a synth.media pass for ${literal}`)
    assert.equal(pass.uniforms.offsetX, expected, `offsetX for ${literal}`)
    assert.deepEqual(warnings, [], `${literal}: expected no diagnostics, got ${warnings.join(' | ')}`)
  }
})

test('a dot with no digits on either side is refused, not lexed as a number', async () => {
  const layout = [
    ['media(offsetX: .)', 0],
    ['media(offsetX: 1 .)', 1],
  ]
  for (const [source, expectedNumbers] of layout) {
    const dots = lex(source).filter((token) => token.type === 'DOT')
    assert.equal(dots.length, 1, `${source}: the lone dot must be a DOT token`)
    assert.equal(dots[0].lexeme, '.', `${source}: DOT lexeme`)
    assert.equal(lex(source).filter((token) => token.type === 'NUMBER').length, expectedNumbers, `${source}: NUMBER count`)
  }
  await assert.rejects(compileProgram(program('.')), (error) => {
    assert.ok(error instanceof SyntaxError, `expected SyntaxError, got ${error?.name}`)
    assert.equal(error.diagnostic?.code, 'P001', 'a lone dot fails where an argument was expected, not at the closing parenthesis')
    assert.equal(error.diagnostic?.location?.column, literalColumn(), 'lone dot: column')
    return true
  })
})

test('number token offsets are absolute even when an earlier line is longer', () => {
  const numbers = lex(ABSOLUTE_PROGRAM).filter((token) => token.type === 'NUMBER')
  assert.deepEqual(numbers.map((token) => token.lexeme), ['0.25', '.25'])
  assert.deepEqual(
    numbers.map(({ position }) => ({ line: position.line, column: position.column })),
    [{ line: 2, column: 9 }, { line: 3, column: 16 }],
  )
  for (const token of numbers) {
    // The lexer carries a moved line/column forward across the newline, so the
    // start index may not equal the character index of the lexeme on its own
    // line; it must still be a real index that lands on the lexeme.
    assert.equal(typeof token.position.start, 'number')
    assert.equal(typeof token.position.end, 'number')
    assert.equal(token.position.end - token.position.start, token.lexeme.length, `${token.lexeme}: span length`)
    assert.ok(token.position.start >= 0 && token.position.end <= ABSOLUTE_PROGRAM.length, `${token.lexeme}: span inside source`)
  }
  // The last literal's span is genuinely absolute, which is what the refusal
  // columns above rely on. lastIndexOf: the first '.25' in the source sits
  // inside the `0.25` on line 2.
  assert.equal(numbers[1].position.start, ABSOLUTE_PROGRAM.lastIndexOf('.25'))
})

test('a literal too large for a double is reported, never written as a uniform', async () => {
  const overflow = '9'.repeat(400)
  const { graph, warnings } = await compileCapturingWarnings(overflow)
  assert.equal(warnings.length, 1, `expected exactly one diagnostic, got ${warnings.join(' | ')}`)
  assert.match(warnings[0], /S002/, 'expected an S002 range warning')
  assert.match(warnings[0], /requires a finite number/, 'expected the non-finite branch of the message')
  const pass = graph.passes.find((candidate) => candidate.effectKey === 'synth.media')
  assert.ok(pass, 'expected a synth.media pass')
  assert.ok(Number.isFinite(pass.uniforms.offsetX), `offsetX is ${String(pass.uniforms.offsetX)}, expected a finite fallback`)
  assert.equal(pass.uniforms.offsetX, 0, 'the fallback for a non-finite number is the default, not a clamp')
})

test('a finite literal outside the parameter range clamps at the boundary', async () => {
  const cases = [
    ['100', 100, false],
    ['-100', -100, false],
    ['100.0001', 100, true],
    ['-100.0001', -100, true],
    ['1' + '0'.repeat(30), 100, true],
  ]
  for (const [literal, expected, warns] of cases) {
    const { graph, warnings } = await compileCapturingWarnings(literal)
    const pass = graph.passes.find((candidate) => candidate.effectKey === 'synth.media')
    assert.ok(pass, `expected a synth.media pass for ${literal}`)
    assert.equal(pass.uniforms.offsetX, expected, `offsetX for ${literal}`)
    assert.equal(warnings.length, warns ? 1 : 0, `${literal}: expected ${warns ? 'one' : 'no'} diagnostic, got ${warnings.join(' | ')}`)
    if (warns) assert.match(warnings[0], /^\[noisemaker\] S002: .*clamped to /, `${literal}: expected a clamp diagnostic`)
  }
})

test('non-ASCII digits are refused by the lexer instead of being parsed', async () => {
  for (const literal of ['\u0661', '\uff11', '\u00b2']) {
    await assert.rejects(compileProgram(program(literal)), (error) => {
      assert.ok(error instanceof SyntaxError, `${literal}: expected SyntaxError, got ${error?.name}`)
      assert.equal(error.diagnostic?.code, 'L001', `${literal}: code`)
      assert.equal(error.diagnostic?.stage, 'lexer', `${literal}: stage`)
      assert.equal(error.diagnostic?.location?.line, SOURCE_LINE, `${literal}: line`)
      assert.equal(error.diagnostic?.location?.column, literalColumn(), `${literal}: column`)
      return true
    })
  }
})

test('a compiled program never carries a NaN or non-finite uniform', async () => {
  const { graph, warnings } = await compileCapturingWarnings('0.5')
  assert.deepEqual(warnings, [])
  for (const pass of graph.passes) {
    for (const [key, value] of Object.entries(pass.uniforms ?? {})) {
      const components = Array.isArray(value) ? value : [value]
      for (const component of components) {
        if (typeof component === 'number') {
          assert.ok(Number.isFinite(component), `${pass.effectKey}.${key} has a non-finite component`)
        }
      }
    }
  }
})
