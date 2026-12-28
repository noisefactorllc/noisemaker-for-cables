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
]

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
    await assertRefusedAt(literal, offset)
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
