import assert from 'node:assert/strict'
import { test } from 'node:test'

// Same shipped-browser-globals shim the other 2.x compiler tests install
// before pulling in the engine.
globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis
globalThis.document ||= {
  body: { appendChild() {} },
  createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
  createElementNS: () => ({ style: {} }),
  head: { appendChild() {} },
}

const { lex, parse } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

const shape = (source) => lex(source).map((t) => `${t.type}:${t.lexeme}`)

function refusal(source) {
  let error = null
  try {
    lex(source)
  } catch (caught) {
    error = caught
  }
  assert.ok(error, `${JSON.stringify(source)}: expected a refusal, it lexed cleanly`)
  assert.ok(error instanceof SyntaxError, `${JSON.stringify(source)}: got ${error?.name}`)
  const diagnostic = error.diagnostic
  assert.ok(diagnostic, `${JSON.stringify(source)}: no structured diagnostic`)
  return diagnostic
}

// --- An unclosed /* runs to EOF and is refused there ------------------------

test('an unclosed block comment at EOF is refused at the opening /*', () => {
  // Column/line are pinned to the opener, not to EOF, for openers that follow
  // code, indentation and blank lines.
  for (const [source, line, column] of [
    ['/*', 1, 1],
    ['/**', 1, 1],
    ['/*/', 1, 1],
    ['x = 1 /* trailing', 1, 7],
    ['search synth\n  /* * /', 2, 3],
    ['a\n\n  /* *** /// *\n', 3, 3],
    ['let f = () => 1 /* oops', 1, 17],
  ]) {
    const diagnostic = refusal(source)
    assert.equal(diagnostic.code, 'L003', JSON.stringify(source))
    assert.equal(diagnostic.stage, 'lexer', JSON.stringify(source))
    assert.equal(diagnostic.severity, 'error', JSON.stringify(source))
    assert.deepEqual(diagnostic.location, { line, column }, JSON.stringify(source))
  }
})

test('an unclosed comment never throws a non-SyntaxError or a bare crash', () => {
  // A scanner that ran past the end into undefined would surface as a
  // TypeError from String.prototype or an infinite loop; both are refusals
  // here instead.
  for (const source of ['/* /* /*', '/* * // / *', '/*\n\n\n', '/* 😀', '\t/*\r\n x']) {
    const diagnostic = refusal(source)
    assert.equal(diagnostic.code, 'L003', JSON.stringify(source))
    assert.ok(Number.isSafeInteger(diagnostic.location.line), JSON.stringify(source))
    assert.ok(Number.isSafeInteger(diagnostic.location.column), JSON.stringify(source))
  }
})

// --- A stray */ is not a comment close --------------------------------------

test('a stray */ is operator tokens, not a comment terminator', () => {
  assert.deepEqual(shape('*/'), ['STAR:*', 'SLASH:/', 'EOF:'])
  assert.deepEqual(shape('x */ y'), ['IDENT:x', 'STAR:*', 'SLASH:/', 'IDENT:y', 'EOF:'])
  assert.deepEqual(shape('/* a */ */'), ['COMMENT:/* a */', 'STAR:*', 'SLASH:/', 'EOF:'])
  assert.deepEqual(shape('*/ */'), ['STAR:*', 'SLASH:/', 'STAR:*', 'SLASH:/', 'EOF:'])
  // `*` followed by `/*/` is an unclosed comment, refused at the opener,
  // which is the one case where a stray close can start a comment.
  assert.equal(refusal('*/*/').code, 'L003')
  assert.deepEqual(refusal('*/*/').location, { line: 1, column: 2 })
})

test('the parser refuses a stray */ as an unexpected token at its column', () => {
  for (const [source, line, column] of [
    ['search synth\n*/', 2, 1],
    ['search synth\nlet x = 1 */\nrender(o0)', 2, 12],
  ]) {
    let error = null
    try {
      parse(lex(source))
    } catch (caught) {
      error = caught
    }
    assert.ok(error instanceof SyntaxError, JSON.stringify(source))
    assert.equal(error.diagnostic.stage, 'parser', JSON.stringify(source))
    assert.deepEqual(error.diagnostic.location, { line, column }, JSON.stringify(source))
  }
})

// --- Closed comments keep * and / inside the comment ------------------------

test('a closed comment holding * and / is one token and does not shift positions', () => {
  assert.deepEqual(shape('/* a * b / c **/x'), ['COMMENT:/* a * b / c **/', 'IDENT:x', 'EOF:'])
  assert.deepEqual(shape('/* / * // ** / */x'), ['COMMENT:/* / * // ** / */', 'IDENT:x', 'EOF:'])
  assert.deepEqual(shape('/* *** / ** */ x'), ['COMMENT:/* *** / ** */', 'IDENT:x', 'EOF:'])

  // The token after the comment must land on the right line and column: a
  // scanner that mis-counted the embedded slashes would drift here.
  const after = (source) => lex(source).find((t) => t.type === 'IDENT' && t.lexeme === 'r')
  assert.deepEqual(
    [after('q /* a * b / **/ r').line, after('q /* a * b / **/ r').col],
    [1, 18],
  )
  assert.deepEqual(
    [after('q /*\n* a\n*/ r').line, after('q /*\n* a\n*/ r').col],
    [3, 4],
  )

  // A comment is a boundary, not a deletion: neighbours stay separate.
  assert.deepEqual(shape('a/*c*/b'), ['IDENT:a', 'COMMENT:/*c*/', 'IDENT:b', 'EOF:'])
  assert.deepEqual(shape('/**/x'), ['COMMENT:/**/', 'IDENT:x', 'EOF:'])
})

test('a closed multi-line comment parses without complaint', () => {
  const ast = parse(lex('search synth\n/* a * / b **/\nnoise().write(o0)\nrender(o0)'))
  assert.ok(ast, 'a program with a closed */ failing comment did not parse')
})
