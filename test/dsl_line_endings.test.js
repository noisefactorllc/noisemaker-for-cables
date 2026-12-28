import assert from 'node:assert/strict'
import { test } from 'node:test'

// LF/CRLF/CR line-break and diagnostic-position semantics of the 2.x DSL
// lexer. The lexer counts lines on LF only; CR is an ordinary single column
// character, so a lone CR never starts a new line and never shifts 1-based
// line numbers. CRLF therefore yields the same token coordinates as LF, while
// CR-only sources keep everything on one line.
//
// Same shipped-browser-globals shim the other 2.x compiler tests install
// before pulling in the engine module that carries the lexer.
globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis
globalThis.document ||= {
  body: { appendChild() {} },
  createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
  createElementNS: () => ({ style: {} }),
  head: { appendChild() {} },
}

const { compile, lex, parse } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

const tuples = (source) => lex(source).map(({ type, lexeme, line, col }) => ({ type, lexeme, line, col }))

function refusal(source, invoke) {
  let error = null
  try {
    invoke(source)
  } catch (caught) {
    error = caught
  }
  assert.ok(error, 'expected a refused source')
  assert.equal(error.name, 'SyntaxError')
  assert.ok(error.diagnostic, 'refusal carried no structured diagnostic')
  return error.diagnostic
}

test('LF is the only line break: CRLF reproduces LF token coordinates exactly', () => {
  const lf = '// header\nsearch synth\nlet x = "a"\nlet y = [1 2]\nrender(o0)'
  const crlf = lf.replaceAll('\n', '\r\n')
  const coordinates = (source) => tuples(source).map(({ type, line, col }) => [type, line, col])

  // A line comment keeps its CR inside the lexeme; every coordinate matches.
  assert.deepEqual(coordinates(crlf), coordinates(lf))
  assert.equal(tuples(crlf)[0].lexeme, '// header\r')

  const tokens = tuples(crlf)
  const lineOf = (lexeme) => tokens.find((t) => t.lexeme === lexeme).line
  assert.equal(lineOf('search'), 2)
  assert.equal(lineOf('render'), 5)
  assert.equal(tokens.at(-1).line, 5, 'EOF sits on the last LF-terminated line')
  assert.equal(tokens.at(-1).col, 11)
})

test('CRLF sources compile and parse cleanly', () => {
  const source = 'search synth\r\nlet x = 1\r\nrender(o0)\r\n'
  assert.equal(parse(lex(source)).vars.length, 1)
  assert.equal(typeof compile(source), 'object')
})

test('CR is a single column character, never a line break', () => {
  const tokens = tuples('a\rb')
  assert.deepEqual(tokens[0], { type: 'IDENT', lexeme: 'a', line: 1, col: 1 })
  assert.deepEqual(tokens[1], { type: 'IDENT', lexeme: 'b', line: 1, col: 3 })
  assert.deepEqual(tokens[2], { type: 'EOF', lexeme: '', line: 1, col: 4 })

  // The hidden source counter used for diagnostic spans agrees.
  const [, b] = lex('a\rb')
  assert.deepEqual({ line: b.position.line, column: b.position.column }, { line: 1, column: 3 })

  // Consecutive CRs each consume one column and still open no line.
  assert.deepEqual(
    tuples('a\r\rb').map(({ type, line, col }) => [type, line, col]),
    [['IDENT', 1, 1], ['IDENT', 1, 4], ['EOF', 1, 5]],
  )
})

test('CR keeps every later token on line 1 with column drift', () => {
  const tokens = tuples('search synth\rlet x = 1')
  const byLexeme = Object.fromEntries(tokens.map((t) => [t.lexeme, t]))
  assert.deepEqual(byLexeme.let, { type: 'LET', lexeme: 'let', line: 1, col: 14 })
  assert.deepEqual(byLexeme.x, { type: 'IDENT', lexeme: 'x', line: 1, col: 18 })
  // Tabbing is one column under CRLF, exactly as under LF.
  assert.deepEqual(tuples('\t\tx\r\n\ty').map(({ line, col }) => [line, col]), [[1, 3], [2, 2], [2, 3]])
})

test('// comments consume up to LF, so a lone CR stays inside the comment', () => {
  const crOnly = tuples('//c\rsearch synth')
  assert.equal(crOnly.length, 2, 'a CR must not end the comment')
  assert.equal(crOnly[0].type, 'COMMENT')
  assert.equal(crOnly[0].lexeme, '//c\rsearch synth')
  assert.equal(crOnly[1].type, 'EOF')

  const crlf = tuples('//c\r\nsearch synth')
  assert.equal(crlf[0].lexeme, '//c\r')
  assert.deepEqual([crlf[1].type, crlf[1].line, crlf[1].col], ['SEARCH', 2, 1])
})

test('block comments advance on LF only', () => {
  assert.deepEqual(tuples('/*a\r\nb*/x')[1], { type: 'IDENT', lexeme: 'x', line: 2, col: 4 })
  assert.deepEqual(tuples('/*a\rb*/x')[1], { type: 'IDENT', lexeme: 'x', line: 1, col: 8 })
})

test('parser diagnostics report 1-based LF lines for CRLF and stay on line 1 for CR', () => {
  const crlf = refusal('search synth\r\nrender("x")', compile)
  assert.equal(crlf.code, 'P005')
  assert.deepEqual(crlf.location, { line: 2, column: 8 })

  const cr = refusal('search synth\rrender("x")', compile)
  assert.equal(cr.code, 'P005')
  assert.deepEqual(cr.location, { line: 1, column: 21 }, 'CR must not shift the reported line')
})

test('lexer diagnostics keep accurate positions across CRLF', () => {
  const diagnostic = refusal('search synth\r\nlet x = "unterminated\r\n', lex)
  assert.equal(diagnostic.code, 'L002')
  assert.deepEqual(diagnostic.location, { line: 2, column: 9 })

  const crOnly = refusal('search synth\rlet x = "unterminated\r', lex)
  assert.deepEqual(crOnly.location, { line: 1, column: 22 })
})

test('escaped CR is an ordinary escape; escaped CRLF is refused, not silently moved', () => {
  // Supported: backslash + CR inside a string literal.
  const tokens = tuples('let s = "a\\\rb"\nlet t = 1')
  assert.deepEqual(tokens[3], { type: 'STRING', lexeme: 'a\\\rb', line: 1, col: 9 })
  assert.deepEqual(tokens[4], { type: 'LET', lexeme: 'let', line: 2, col: 1 }, 'later tokens keep positions')

  // Not supported by this lexer: the escape swallows the CR, the LF then
  // terminates the literal, so the diagnostic anchors at the string start.
  const diagnostic = refusal('let s = "a\\\r\nb"\nlet t = 1', lex)
  assert.equal(diagnostic.code, 'L002')
  assert.deepEqual(diagnostic.location, { line: 1, column: 9 })
})
