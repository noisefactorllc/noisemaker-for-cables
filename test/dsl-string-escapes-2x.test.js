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

test('a dangling backslash escape cannot close a literal', () => {
  // An odd trailing backslash is the "escape with no next character" path: it
  // consumes the end of the source, so the literal runs to EOF.
  const odd = 'a("abc\\'
  const oddError = lexError(odd)
  assert.equal(oddError.diagnostic.code, 'L002')
  assert.deepEqual(oddError.diagnostic.location, { line: 1, column: 3 })
  assert.equal(oddError.diagnostic.span.start, odd.indexOf('"'))
  assert.equal(oddError.diagnostic.span.end, odd.length)

  // An even trailing run is one complete escape pair, so nothing dangles: the
  // same code and column, with the span one character further along.
  const even = 'a("abc\\\\'
  const evenError = lexError(even)
  assert.equal(evenError.diagnostic.code, 'L002')
  assert.deepEqual(evenError.diagnostic.location, { line: 1, column: 3 })
  assert.equal(evenError.diagnostic.span.start, even.indexOf('"'))
  assert.equal(evenError.diagnostic.span.end, even.length)
  assert.equal(evenError.diagnostic.span.end, oddError.diagnostic.span.end + 1)
})

test('a run of four quotes after a triple-quoted body opens a new literal', () => {
  // """x"""" has no escaping: the first """ closes the body, the fourth quote
  // starts a fresh literal that never closes. It must not be merged silently.
  const src = 'a("""x"""") b'
  const error = lexError(src)
  const stray = src.lastIndexOf('"')

  assert.equal(error.diagnostic.code, 'L002')
  assert.equal(error.message, 'Unterminated string literal at line 1 col 10')
  assert.deepEqual(error.diagnostic.location, locationOf(src, stray))
  assert.equal(error.diagnostic.span.start, stray)
  assert.equal(error.diagnostic.span.end, src.length)
})

test('an empty triple-quoted body is a valid empty string and keeps positions', () => {
  const empty = strings('a("""""")')
  assert.equal(empty.length, 1)
  assert.equal(empty[0].lexeme, '')
  assert.deepEqual([empty[0].line, empty[0].col], [1, 3])

  const after = lex('a("""""")').filter((token) => token.type === 'RPAREN')
  assert.deepEqual([after[0].line, after[0].col], [1, 9], 'tokens after an empty triple keep their column')

  const multiline = 'a("""x\ny""") zz\nb(1)'
  const tail = lex(multiline).filter((token) => ['zz', 'b'].includes(token.lexeme))
  assert.deepEqual(tail.map(({ lexeme, line, col }) => [lexeme, line, col]), [['zz', 2, 7], ['b', 3, 1]])
})

test('a backslash is literal in a triple-quoted body but escapes a single quote delimiter', () => {
  const triple = 'a("""x\\""")'
  const [literal] = strings(triple)
  assert.equal(literal.lexeme, 'x\\', 'the backslash does not escape the closing """')

  // In a double-quoted literal the same backslash swallows the delimiter, so
  // the literal is unterminated rather than ending early.
  const quoted = 'a("x\\")'
  const error = lexError(quoted)
  assert.equal(error.diagnostic.code, 'L002')
  assert.deepEqual(error.diagnostic.location, locationOf(quoted, quoted.indexOf('"')))
  assert.equal(error.diagnostic.span.end, quoted.length)
})

test('adjacent literals stay two tokens and the parser rejects them', () => {
  const src = 'a("x""y")'
  assert.deepEqual(strings(src).map(({ lexeme, line, col }) => [lexeme, line, col]),
    [['x', 1, 3], ['y', 1, 6]])

  let error
  try {
    parse(lex(src))
  } catch (caught) {
    error = caught
  }
  assert.ok(error instanceof SyntaxError, 'adjacent literals must not parse as one string')
  assert.equal(error.diagnostic.code, 'P002')
  assert.equal(error.message, "Expect ')' at line 1 col 6")
  assert.deepEqual(error.diagnostic.location, { line: 1, column: 6 })
})

test('non-string sources and unsupported quote characters are refused by name', () => {
  assert.throws(() => lex(42), { name: 'TypeError', message: 'lex() expects a string source, got number' })
  assert.throws(() => lex(null), { name: 'TypeError', message: 'lex() expects a string source, got null' })

  const backtick = 'a(`x`)'
  const error = lexError(backtick)
  assert.equal(error.diagnostic.code, 'L001')
  assert.equal(error.message, "Unexpected character '`' at line 1 col 3")
  assert.deepEqual(error.diagnostic.span, { start: 2, end: 3 })
})

test('an unterminated triple-quoted literal reports its own message and full span', () => {
  const bare = 'a("""'
  const bareError = lexError(bare)
  assert.equal(bareError.diagnostic.code, 'L002')
  assert.equal(bareError.message, 'Unterminated triple-quoted string at line 1 col 3')
  assert.deepEqual(bareError.diagnostic.location, { line: 1, column: 3 })
  assert.deepEqual(bareError.diagnostic.span, { start: 2, end: bare.length })

  const src = 'a("""abc'
  const error = lexError(src)
  assert.equal(error.diagnostic.code, 'L002')
  assert.equal(error.message, 'Unterminated triple-quoted string at line 1 col 3')
  assert.deepEqual(error.diagnostic.location, locationOf(src, src.indexOf('"', 2)))
  assert.deepEqual(error.diagnostic.span, { start: 2, end: src.length })
  assert.equal(src.slice(error.diagnostic.span.start, error.diagnostic.span.end), '"""abc')

  // The triple form is distinguished from the single/double form by message
  // text, and both stay L002 so callers only need the one code.
  const single = lexError('a("abc')
  assert.equal(single.diagnostic.code, 'L002')
  assert.equal(single.message, 'Unterminated string literal at line 1 col 3')
  assert.notEqual(single.message, error.message)
})

test('an unterminated triple-quoted literal spanning lines points at its opening quote', () => {
  const src = 'search synth\nnoise(_id: """abc\ndef'
  const error = lexError(src)
  const quote = src.indexOf('"""')

  assert.equal(error.diagnostic.code, 'L002')
  assert.equal(error.diagnostic.stage, 'lexer')
  assert.deepEqual(error.diagnostic.location, locationOf(src, quote))
  assert.deepEqual(error.diagnostic.location, { line: 2, column: 12 })
  assert.deepEqual(error.diagnostic.span, { start: quote, end: src.length })

  // The same failure must survive the public compile() entry point, not just lex().
  let compiled
  try {
    compile(src)
  } catch (caught) {
    compiled = caught
  }
  assert.ok(compiled instanceof SyntaxError, 'compile() must rethrow the lexer diagnostic')
  assert.equal(compiled.diagnostic.code, 'L002')
  assert.deepEqual(compiled.diagnostic.span, { start: quote, end: src.length })
})

test('a CRLF line break terminates the literal and the span stops at the LF', () => {
  const src = 'a("abc\r\nb")'
  const error = lexError(src)
  const quote = src.indexOf('"')
  const lf = src.indexOf('\n')

  assert.equal(error.diagnostic.code, 'L002')
  assert.deepEqual(error.diagnostic.location, locationOf(src, quote))
  assert.deepEqual(error.diagnostic.location, { line: 1, column: 3 })
  assert.equal(error.diagnostic.span.start, quote)
  // The CR is consumed by the offending literal; the LF is where it stops.
  assert.equal(error.diagnostic.span.end, lf)
  assert.equal(src.slice(error.diagnostic.span.start, error.diagnostic.span.end), '"abc\r')

  // A bare CR is an ordinary character: it neither terminates nor splits lines.
  const bareCr = 'a("x\ry") zz'
  const tail = lex(bareCr).filter((token) => token.lexeme === 'zz')
  assert.deepEqual([tail[0].line, tail[0].col], [1, 10], 'a bare CR must not advance the line counter')
})

test('unterminated comments report L003 from both the top level and an inline expression', () => {
  const top = 'a(1) /* open\nb(1)'
  const topError = lexError(top)
  assert.equal(topError.diagnostic.code, 'L003')
  assert.equal(topError.message, 'Unterminated comment at line 1 col 6')
  assert.deepEqual(topError.diagnostic.location, locationOf(top, top.indexOf('/*')))
  assert.deepEqual(topError.diagnostic.span, { start: top.indexOf('/*'), end: top.length })

  const inline = 'a(() => /* open\nb(1)'
  const inlineError = lexError(inline)
  assert.equal(inlineError.diagnostic.code, 'L003')
  assert.equal(inlineError.diagnostic.stage, 'lexer')
  assert.equal(inlineError.message, 'Unterminated comment at line 1 col 9')
  assert.deepEqual(inlineError.diagnostic.location, locationOf(inline, inline.indexOf('/*')))
  assert.deepEqual(inlineError.diagnostic.span, { start: inline.indexOf('/*'), end: inline.length })
})

test('the other quote character is plain content inside a literal', () => {
  assert.deepEqual(strings('a("it\'s ok")').map((token) => token.lexeme), ["it's ok"])
  assert.deepEqual(strings("a('say \"hi\"')").map((token) => token.lexeme), ['say "hi"'])
  assert.deepEqual(strings('a("""x\'y"z""")').map((token) => token.lexeme), ['x\'y"z'])

  // A single quote is never a triple-quote delimiter, so `'''x'''` is not one
  // literal: it lexes as '' , 'x' , '' and the parser refuses the call.
  const singles = strings("a('''x''')")
  assert.deepEqual(singles.map((token) => token.lexeme), ['', 'x', ''])
  assert.throws(() => parse(lex("a('''x''')")), (error) => error.diagnostic.code === 'P002')
})

test('columns count UTF-16 units, so astral characters advance a column by two', () => {
  const src = 'a("\u{1f600}") zz'
  const [token] = strings(src)
  assert.equal(token.lexeme, '\u{1f600}')
  assert.equal(token.col, 3)
  assert.equal(token.position.start, src.indexOf('"'))
  assert.equal(token.position.end, src.indexOf('"') + 4, 'the astral character is two UTF-16 units')
  assert.equal(token.position.end - token.position.start, token.lexeme.length + 2)

  // The emoji occupies two columns, so `zz` lands at column 9 — not the 8 that
  // counting code points would give. This matches test/polymorphic-parity.test.js.
  const tail = lex(src).filter((entry) => entry.lexeme === 'zz')
  assert.deepEqual([tail[0].line, tail[0].col], [1, 9])

  const multiline = 'a("""\u{1f600}\n\u{1f600}x""") zz'
  const [triple] = strings(multiline)
  assert.equal(triple.lexeme, '\u{1f600}\n\u{1f600}x')
  const after = lex(multiline).filter((entry) => entry.lexeme === 'zz')
  assert.deepEqual([after[0].line, after[0].col], [2, 9], 'multiline columns are UTF-16 units as well')

  // A two-emoji prefix before an unterminated literal pushes the reported
  // column out by four, keeping the location and span in agreement.
  const broken = 'x("\u{1f600}\u{1f600}") noise(_id: "bad'
  const error = lexError(broken)
  const quote = broken.lastIndexOf('"')
  assert.equal(error.diagnostic.code, 'L002')
  assert.deepEqual(error.diagnostic.location, { line: 1, column: 22 })
  assert.deepEqual(error.diagnostic.location, locationOf(broken, quote))
  assert.equal(error.diagnostic.span.start, quote)
})
