import assert from 'node:assert/strict'
import { test } from 'node:test'

// The 2.x core bundle touches DOM globals at module scope.
globalThis.HTMLElement ||= class {}
globalThis.customElements ||= {
  define() {},
  get() {},
  whenDefined() {
    return Promise.resolve()
  },
}
globalThis.window ||= globalThis
globalThis.document ||= {
  body: { appendChild() {} },
  createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
  createElementNS: () => ({ style: {} }),
  head: { appendChild() {} },
}

const { compile, lex, parse } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')
const { compileProgram } = await import('../src/runtime/engine.js')

const strings = (src) => lex(src).filter((token) => token.type === 'STRING')

function lexError(src) {
  try {
    lex(src)
  } catch (error) {
    return error
  }
  assert.fail(`expected a lexer error for ${JSON.stringify(src)}`)
}

function locationOf(src, offset) {
  const before = src.slice(0, offset).split('\n')
  return { line: before.length, column: before[before.length - 1].length + 1 }
}

test('escaped quote and backslash stay intact in double-quoted strings', () => {
  const src = 'noise(_id: "a\\"b\\\\c").write(o0)'
  const [token] = strings(src)
  assert.equal(token.lexeme, 'a\\"b\\\\c')
  assert.equal(token.line, 1)
  assert.equal(token.col, 12)
  assert.equal(token.position.start, src.indexOf('"'))
  assert.equal(token.position.end, src.lastIndexOf('"') + 1)
})

test('escaped quote works in single-quoted and triple-quoted strings', () => {
  assert.equal(strings("a(_id: 'x\\'y')")[0].lexeme, "x\\'y")
  assert.equal(strings('a(_id: """x"y""")')[0].lexeme, 'x"y')
  assert.equal(strings('a(_id: """x""y""")')[0].lexeme, 'x""y')
})

test('escaped quotes survive lexing, parsing and compilation', async () => {
  const src = 'search synth, filter\nnoise().text(text: "q\\" and \\\\ end").write(o0)\nrender(o0)'
  const value = 'q\\" and \\\\ end'

  assert.equal(strings(src)[0].lexeme, value)

  const ast = parse(lex(src))
  const node = JSON.stringify(ast).includes(JSON.stringify(value).slice(1, -1))
  assert.ok(node, 'parsed AST should carry the raw (still escaped) string content')

  const compiled = await compileProgram(src)
  const pass = compiled.passes.find((entry) => entry.effectKey === 'filter.text')
  assert.ok(pass, 'expected a filter.text pass')
  assert.equal(pass.uniforms.text, value)
})

test('unterminated string at EOF reports L002 at the opening quote', () => {
  const src = 'search synth, filter\nnoise(_id: "abc'
  const error = lexError(src)
  const quote = src.indexOf('"')

  assert.ok(error instanceof SyntaxError)
  assert.equal(error.diagnostic.code, 'L002')
  assert.equal(error.diagnostic.stage, 'lexer')
  assert.equal(error.diagnostic.severity, 'error')
  assert.deepEqual(error.diagnostic.location, locationOf(src, quote))
  assert.deepEqual(error.diagnostic.location, { line: 2, column: 12 })
  assert.equal(error.diagnostic.span.start, quote)
  assert.equal(error.diagnostic.span.end, src.length)
  assert.equal(error.message, 'Unterminated string literal at line 2 col 12')
})

test('unescaped newline terminates the literal and reports the opening quote', () => {
  const src = 'search synth\nfilter(_id: "abc\n).write(o0)'
  const error = lexError(src)
  const quote = src.indexOf('"')
  const newline = src.indexOf('\n', quote)

  assert.equal(error.diagnostic.code, 'L002')
  assert.deepEqual(error.diagnostic.location, locationOf(src, quote))
  assert.deepEqual(error.diagnostic.location, { line: 2, column: 13 })
  assert.equal(error.diagnostic.span.start, quote)
  assert.equal(error.diagnostic.span.end, newline)
  assert.equal(error.message, 'Unterminated string literal at line 2 col 13')
})

test('escaped quote does not mask a later unterminated literal', () => {
  const src = 'a("x")\nnoise(_id: "a\\"b'
  const error = lexError(src)
  const quote = src.indexOf('"', src.indexOf('\n'))

  assert.equal(error.diagnostic.code, 'L002')
  assert.deepEqual(error.diagnostic.location, locationOf(src, quote))
  assert.deepEqual(error.diagnostic.location, { line: 2, column: 12 })
})

test('unterminated diagnostics stay accurate after earlier multiline strings', () => {
  const src = 'let s = """x\ny"""\na(1)\nnoise(_id: "bad'
  const error = lexError(src)
  const quote = src.lastIndexOf('"')

  assert.deepEqual(error.diagnostic.location, locationOf(src, quote))
  assert.deepEqual(error.diagnostic.location, { line: 4, column: 12 })
})

test('a backslash-newline continues the literal without shifting later diagnostics', () => {
  const continued = 'a(_id: "x\\\ny")'
  const [token] = strings(continued)
  assert.equal(token.lexeme, 'x\\\ny', 'the escaped newline stays in the raw lexeme')
  assert.equal(token.position.start, continued.indexOf('"'))

  const src = 'a("x\\\ny")\nb(1)\nnoise(_id: "bad'
  const error = lexError(src)
  const quote = src.lastIndexOf('"')

  assert.equal(error.diagnostic.code, 'L002')
  assert.deepEqual(error.diagnostic.location, locationOf(src, quote))
  assert.deepEqual(error.diagnostic.location, { line: 4, column: 12 })
})

test('unterminated literal inside an inline expression reports L002', () => {
  const eof = 'a(() => f("xy)'
  const error = lexError(eof)
  assert.equal(error.diagnostic.code, 'L002')
  assert.deepEqual(error.diagnostic.location, locationOf(eof, eof.indexOf('"')))

  const newline = 'a(() => f("xy\n))'
  const newlineError = lexError(newline)
  assert.equal(newlineError.diagnostic.code, 'L002')
  assert.deepEqual(newlineError.diagnostic.location, locationOf(newline, newline.indexOf('"')))
  assert.equal(newlineError.diagnostic.span.end, newline.indexOf('\n'))
})

test('escaped quotes inside an inline expression keep the expression intact', () => {
  const src = 'a(() => f("x\\"y"))'
  const [func] = lex(src).filter((token) => token.type === 'FUNC')
  assert.equal(func.lexeme, 'f("x\\"y")')
})
