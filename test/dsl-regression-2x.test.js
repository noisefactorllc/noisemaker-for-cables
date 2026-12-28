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
const { formatDslError, lex } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

// The 2.x lexer advances the column once per source character, resets it only
// on '\n', and treats '\r' and '\t' as ordinary one-column characters. The
// shipped formatter then splits the source on '\n' and draws the caret at
// `column - 1` characters into the rendered error row, so a CRLF line ending
// must not shift the caret and a leading tab must count as exactly one column.
// Both halves are pinned here for LF, CRLF, and tab-indented source, because an
// editor may hand the compiler any of them.
const LF = '\n'
const CRLF = '\r\n'
const lineEndings = [['LF', LF], ['CRLF', CRLF]]
const indentations = [['plain', ''], ['tab', '\t'], ['two spaces', '  ']]

// Each body is refused on a single, unambiguous token with a structured
// `error.diagnostic.location`; `needle` is the character the reported column
// must address, which keeps the assertions independent of the message text.
// The code is pinned as well, so a case that starts failing in the lexer
// (`L004`) rather than the parser (`P001`) is visible instead of silently
// exercising a different code path.
const refusals = [
  // ')' closing `noise(scale:)` — never the first character of a line.
  { name: 'missing value', body: 'noise(scale:)', needle: ')', code: 'P001', line: 2 },
  // ';' inside a `let` binding.
  { name: 'missing initializer', body: 'let x = ;', needle: ';', code: 'P001', line: 2 },
  // Tabs *inside* the line, so the column also has to count those as one each.
  { name: 'interior tabs', body: 'noise\t(\tscale:)', needle: ')', code: 'P001', line: 2 },
  // Lexer path: the column for `L004` comes from the token walker rather than
  // from `fail()`, so both column sources are covered.
  { name: 'surface out of range', body: 'o9.write(o0)', needle: 'o', code: 'L004', line: 2 },
]

const program = (nl, indent, body) =>
  `search synth${nl}${indent}${body}${nl}${indent}render(o0)`

const refusal = async (source) => {
  let error = null
  try {
    await compileProgram(source)
  } catch (caught) {
    error = caught
  }
  assert.ok(error, `expected a refusal for ${JSON.stringify(source)}`)
  assert.ok(error instanceof SyntaxError, `expected SyntaxError, got ${error?.name}`)
  assert.ok(error.diagnostic?.location, 'refusal carried no structured location')
  return error
}

// Renders the diagnostic frame and measures the caret against the numbered
// source row directly above it: rows are `  <lineNum> | <source text>`, so the
// body starts after ' | ' and the caret offset in the body is what has to
// equal `column - 1`.
function caretFrame(source, error, options) {
  const text = formatDslError(source, error, options)
  const rows = text.split('\n')
  const caretRow = rows.findIndex((row) => row.includes('^-- error here'))
  assert.notEqual(caretRow, -1, `no caret row rendered:\n${text}`)
  const row = rows[caretRow - 1]
  const bodyStart = row.indexOf(' | ') + 3
  assert.ok(bodyStart >= 3, `error row is not a numbered source row: ${JSON.stringify(row)}`)
  return {
    caretInBody: rows[caretRow].indexOf('^') - bodyStart,
    caretRow,
    gutter: row.slice(0, bodyStart),
    rowBody: row.slice(bodyStart),
    text,
  }
}

const lineOf = (source, line) => source.split('\n')[line - 1]

for (const { name: refusalName, body, needle, code, line } of refusals) {
  test(`caret lands on the offending token for LF, CRLF and tabbed lines (${refusalName})`, async () => {
    for (const [eolName, nl] of lineEndings) {
      for (const [indentName, indent] of indentations) {
        const source = program(nl, indent, body)
        const error = await refusal(source)
        const location = error.diagnostic.location
        const where = `${eolName}/${indentName}`
        assert.equal(error.diagnostic.code, code, `${where}: unexpected diagnostic code`)
        assert.equal(location.line, line, `${where}: wrong line`)

        // The reported column must address the needle character itself, and on
        // the tab/space cases it must be shifted by exactly the indentation
        // width — one column per character, whatever the character is.
        const sourceRow = lineOf(source, location.line)
        assert.equal(sourceRow[location.column - 1], needle,
          `${where}: column ${location.column} does not address ${JSON.stringify(needle)}`)
        const bare = await refusal(program(nl, '', body))
        assert.equal(location.column, bare.diagnostic.location.column + indent.length,
          `${where}: indentation changed the column by anything but its width`)

        for (const options of [undefined, { contextLines: 0 }, { contextLines: 1 }, { contextLines: 2 }]) {
          const { caretInBody, gutter, rowBody, text } = caretFrame(source, error, options)
          const label = `${where} ${JSON.stringify(options)}`
          assert.equal(caretInBody, location.column - 1, `${label}: caret is not under column ${location.column}`)
          // A CRLF row keeps its trailing '\r' — a character the lexer never
          // counts as a column, and one the formatter never strips, which is
          // exactly what keeps the caret under the needle.
          assert.equal(rowBody, sourceRow, `${label}: wrong source row`)
          assert.equal(caretInBody, rowBody.indexOf(needle), `${label}: caret is not on ${JSON.stringify(needle)}`)
          assert.equal(gutter, `  ${location.line} | `, `${label}: error row is not labelled line ${line}`)
          assert.ok(!/[^\n]*\r[^\n]*\^-- error here/.test(text), `${label}: caret row carries a CR`)

          // Frame layout: header, '--> line/column', blank, leading context
          // rows, the error row, the caret row, trailing context rows.
          const contextLines = options?.contextLines ?? 2
          const total = source.split('\n').length
          const leading = Math.min(contextLines, location.line - 1)
          const trailing = Math.min(contextLines, total - location.line)
          const rows = text.split('\n')
          assert.equal(rows.length, 3 + leading + 1 + 1 + trailing, `${label}: unexpected frame height`)
          assert.match(rows[1], new RegExp(`line ${location.line}, column ${location.column}$`),
            `${label}: header disagrees with the location`)
        }
      }
    }
  })
}

test('an unterminated argument list is reported at the start of the next line', async () => {
  // `noise(scale:` swallows the line break, so the parser reports the token
  // that follows it — the first character of the next line, which is the
  // indentation. The column therefore has to count that indentation exactly
  // once, and the caret has to sit on it rather than on the previous row.
  for (const [eolName, nl] of lineEndings) {
    for (const [indentName, indent] of indentations) {
      const source = `search synth${nl}${indent}noise(scale:${nl}${indent}render(o0)`
      const error = await refusal(source)
      const location = error.diagnostic.location
      const where = `${eolName}/${indentName}`
      assert.equal(location.line, 3, `${where}: wrong line`)
      assert.equal(location.column, indent.length + 1, `${where}: unexpected column`)
      assert.equal(lineOf(source, 3)[location.column - 1], 'r', `${where}: column misses 'render'`)

      for (const options of [undefined, { contextLines: 0 }]) {
        const { caretInBody, rowBody } = caretFrame(source, error, options)
        const label = `${where} ${JSON.stringify(options)}`
        assert.equal(rowBody, lineOf(source, 3), `${label}: wrong source row`)
        assert.equal(caretInBody, location.column - 1, `${label}: caret is not under the reported column`)
      }
    }
  }
})

test('gutter width does not shift the caret on a two-digit line number', async () => {
  // Line 12 widens the gutter; a formatter that assumed a one-character gutter
  // would move the caret by one column here.
  for (const [eolName, nl] of lineEndings) {
    const lines = ['search synth', ...Array.from({ length: 10 }, (_, i) => `// pad ${i + 1}`)]
    lines.push('\tnoise(scale:)', 'render(o0)')
    const source = lines.join(nl)
    const error = await refusal(source)
    const location = error.diagnostic.location
    assert.equal(location.line, 12, `${eolName}: wrong line`)
    assert.equal(lineOf(source, 12)[location.column - 1], ')', `${eolName}: column misses the token`)

    const { caretInBody, gutter, rowBody } = caretFrame(source, error, { contextLines: 2 })
    assert.equal(gutter, '  12 | ', `${eolName}: two-digit gutter`)
    assert.equal(caretInBody, location.column - 1, `${eolName}: caret is not under the reported column`)
    // The row keeps its trailing '\r' on CRLF, exactly as it does above.
    assert.equal(rowBody, lineOf(source, 12), `${eolName}: wrong source row`)
    assert.equal(rowBody.replace(/\r$/, ''), '\tnoise(scale:)', `${eolName}: wrong source text`)
  }
})

test('a valid CRLF, tab-indented program compiles identically to its LF form', async () => {
  const lines = ['search synth', '\tseed 3', '\tsolid(alpha: 0.5)', '\t.write(o0)', '\trender(o0)']
  const lf = await compileProgram(lines.join(LF))
  const crlf = await compileProgram(lines.join(CRLF))
  assert.deepEqual(crlf.passes, lf.passes, 'line endings changed the compiled graph')
  assert.ok(lf.passes.length > 0, 'fixture compiled to no passes')
})

// Pin for the single-line `/*...*/` block comment: it must be a token boundary,
// not a deletion. A comment stripper that cut the comment text out of the source
// string would lex `filter/*c*/feedback` as one identifier `filterfeedback` and
// `p3/*c*/noise` as `p3noise`; the shipped lexer must emit COMMENT between the
// two separate lexemes instead.
const shape = (tokens) => tokens.map((token) => `${token.type}:${token.lexeme}`)

test('a single-line block comment separates identifiers instead of gluing them', () => {
  assert.deepEqual(shape(lex('search synth, filter/*c*/feedback()')), [
    'SEARCH:search', 'IDENT:synth', 'COMMA:,', 'IDENT:filter',
    'COMMENT:/*c*/', 'IDENT:feedback', 'LPAREN:(', 'RPAREN:)', 'EOF:',
  ])
  assert.deepEqual(shape(lex('gamut p3/*c*/noise()')), [
    'IDENT:gamut', 'IDENT:p3', 'COMMENT:/*c*/', 'IDENT:noise',
    'LPAREN:(', 'RPAREN:)', 'EOF:',
  ])
  for (const [source, left, right] of [
    ['a/*c*/b', 'a', 'b'],
    ['a/***/b', 'a', 'b'],
    ['fi/*c*/lter', 'fi', 'lter'],
    ['re/*c*/nder(o0)', 're', 'nder'],
  ]) {
    const tokens = lex(source)
    const comment = tokens.findIndex((token) => token.type === 'COMMENT')
    assert.notEqual(comment, -1, `${source} lost its comment token`)
    assert.ok(comment > 0, `${source} has no left neighbour`)
    assert.equal(tokens[comment - 1].lexeme, left, `${source} left lexeme`)
    assert.equal(tokens[comment + 1].lexeme, right, `${source} right lexeme`)
  }
})

test('block comments are boundaries, not deletions, across a whole statement', () => {
  const withComments = lex('search/*a*/synth/*b*/,/*c*/filter')
  const spaced = lex('search synth , filter')
  assert.deepEqual(
    shape(withComments.filter((token) => token.type !== 'COMMENT')),
    shape(spaced),
  )
  assert.equal(withComments.filter((token) => token.type === 'COMMENT').length, 3)
})

test('a comment does not let an adjacent name parse as a directive', async () => {
  // The lexer keeps the comment as a boundary, so the parser sees two tokens
  // and refuses each adjacent form with its own code rather than reading a
  // silently glued name.
  for (const [source, code] of [
    ['search/*c*/synth\nrender(o0)', 'P004'],
    ['search synth\ngamut/*c*/p3\nrender(o0)', 'P012'],
    ['search synth\nseed/*c*/7\nrender(o0)', 'P011'],
  ]) {
    await assert.rejects(compileProgram(source), (error) => {
      assert.equal(error?.diagnostic?.code, code, `${JSON.stringify(source)}: ${error.message}`)
      return true
    }, `${JSON.stringify(source)} was accepted`)
  }
})
