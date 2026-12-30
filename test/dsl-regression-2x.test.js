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

// The gutter labels of the rows a frame echoes, as strings, so a label that is
// not a whole line number ('2.1') or a row body that fell off the end of the
// source shows up as a wrong label instead of sliding past a numeric compare.
const echoedLines = (text) => text
  .split('\n')
  .map((row) => /^ {2}(\S+) \| /.exec(row))
  .filter(Boolean)
  .map((match) => match[1])

// A location past the last line is not something the parser produces today — a
// truncated program reports the position the EOF token reached, which is the
// last line of the source — so this branch is the guard for a caller that hands
// the formatter a stale location, e.g. one taken from an earlier revision of
// the source. It must draw the tail of the real program and say that the
// location is past the end rather than inventing a numbered row for it.
test('a location past the last line is drawn as end of program', () => {
  const source = 'search synth\nnoise(\nrender(o0)'
  const error = Object.assign(new SyntaxError('Unexpected token'), {
    diagnostic: { code: 'P001', message: 'Unexpected token', location: { line: 9, column: 2 } },
  })
  // The window is taken from the end of the program: a narrow one keeps only
  // the last rows, a wide one takes the whole program and no more, and the
  // synthetic line 9 is never echoed as a row.
  for (const [contextLines, expected] of [
    [0, ['3']],
    [1, ['3']],
    [1.9, ['3']],
    [2, ['2', '3']],
    [5, ['1', '2', '3']],
    [1e9, ['1', '2', '3']],
  ]) {
    const text = formatDslError(source, error, { contextLines })
    const rows = text.split('\n')
    assert.match(rows[1], /line 9, column 2$/, `ctx ${contextLines}: header lost the location`)
    assert.equal(rows.at(-1).trimEnd().endsWith('^-- end of program'), true,
      `ctx ${contextLines}: missing end-of-program marker:\n${rows.join('\n')}`)
    assert.deepEqual(echoedLines(text), expected, `ctx ${contextLines}: wrong rows echoed`)
  }
})

// `contextLines` is caller-supplied, so every non-count value must fall back to
// the documented default of 2 rather than reach the row loop as NaN or
// Infinity. A numeric one has to become a whole count: a fraction floors (1.9
// and 1 widen the window by the same one row either side), and a negative
// count leaves the frame with the error row and its caret only, exactly as a
// count of 0 does, instead of cutting into the rows above the error. A very
// large count simply ends at the real first and last rows. The labels of the
// echoed rows are asserted exactly, so a window that is off by one row - in
// either direction - fails.
test('a non-count contextLines falls back to the default window', () => {
  const source = ['search synth', 'seed 3', '// a', 'noise(scale:)', '// b', '// c', 'render(o0)'].join('\n')
  const error = Object.assign(new SyntaxError('Unexpected token'), {
    diagnostic: { code: 'P001', message: 'Unexpected token', location: { line: 4, column: 6 } },
  })
  const ALL = ['1', '2', '3', '4', '5', '6', '7']
  const at = (value) => {
    const text = formatDslError(source, error, value === undefined ? undefined : { contextLines: value })
    return { height: text.split('\n').length, rows: echoedLines(text) }
  }
  const withDefault = at(undefined)
  assert.deepEqual(withDefault, { height: 9, rows: ['2', '3', '4', '5', '6'] },
    'header, location, blank, two leading rows, the error row, the caret row, two trailing rows')
  for (const value of [NaN, Infinity, -Infinity, '2', null, {}, []]) {
    assert.deepEqual(at(value), withDefault, `contextLines ${String(value)} did not fall back to the default`)
  }
  // A negative or zero count leaves the error row and the caret only.
  const none = { height: 5, rows: ['4'] }
  for (const value of [-3, -0.5, 0]) {
    assert.deepEqual(at(value), none, `contextLines ${value} did not behave like 0`)
  }
  // A fraction floors: 1.9 is one row, exactly like 1, not two like 2.
  assert.deepEqual(at(1), { height: 7, rows: ['3', '4', '5'] }, 'contextLines 1')
  assert.deepEqual(at(1.9), at(1), 'a fraction must floor rather than round up')
  assert.notDeepEqual(at(1.9), at(2), 'a fraction must floor rather than round up')
  assert.deepEqual(at(2), withDefault, 'contextLines 2')
  // A count wider than the program stops at the real first and last row.
  assert.deepEqual(at(5), { height: 11, rows: ALL }, 'contextLines 5')
  assert.deepEqual(at(1e9), at(5), 'an oversized count must stop at the program')
  assert.deepEqual(at({}), withDefault, 'an options object without contextLines must use the default')
})

// A refusal that carries no usable location, and a source that is not text, are
// both reachable through this entry point: the formatter must degrade to a
// one-line message instead of throwing or inventing a column.
test('an unusable location or source degrades to a one-line message', () => {
  const source = 'search synth\nnoise(\nrender(o0)'
  const at = (line, column, message = 'Unexpected token') =>
    Object.assign(new SyntaxError(message), { diagnostic: { code: 'P001', message, location: { line, column } } })

  for (const [label, value] of [
    ['line 0', at(0, 3)],
    ['negative line', at(-4, 3)],
    ['fractional column', at(2, 3.5)],
    ['column past the whole source', at(2, 999)],
  ]) {
    assert.equal(formatDslError(source, value), 'SyntaxError: Unexpected token', `${label}: not a bare message`)
  }
  for (const [label, text] of [['null', null], ['empty', ''], ['not text', 42]]) {
    assert.equal(formatDslError(text, at(2, 2, 'Bad')), 'SyntaxError: Bad', `${label} source: not a bare message`)
  }
  // With no structured location the position is recovered from the message, and
  // the 'column' spelling is accepted alongside 'col'.
  assert.match(formatDslError(source, at(0, 0, 'Bad at line 2 col 6')), /line 2, column 6\n/, 'col form not recovered')
  assert.match(formatDslError(source, at(0, 0, 'Bad at line 3 column 4')), /line 3, column 4\n/, 'column form not recovered')
  assert.equal(formatDslError(source, undefined), 'Unknown error', 'a missing error must not throw')
})

// The column bound is checked against the whole source, not against the
// reported line: a column one past the source's last character is still
// usable, one further is not and has to degrade. A location recovered from the
// message is a fallback, so a usable structured location always wins over a
// position spelled into the message.
test('the usable column ends one past the last source character', () => {
  const source = 'search synth\nnoise(\nrender(o0)'
  assert.equal(source.length, 30, 'fixture length is part of the bound')
  const at = (line, column, message = 'Unexpected token') =>
    Object.assign(new SyntaxError(message), { diagnostic: { code: 'P001', message, location: { line, column } } })

  // The bound is one past the source's last character (`length + 1`), so a
  // column exactly there is usable and one character further is not.
  const bound = source.length + 1
  const atBound = formatDslError(source, at(2, bound))
  assert.match(atBound, new RegExp(`line 2, column ${bound}\\n`), 'the bound itself is usable')
  const frame = caretFrame(source, at(2, bound))
  assert.equal(frame.gutter, '  2 | ', 'the bound itself did not label the reported row')
  assert.equal(frame.rowBody, 'noise(', 'the bound itself did not show the reported row')
  assert.equal(frame.caretInBody, bound - 1, 'the bound itself did not draw its caret')
  assert.equal(formatDslError(source, at(2, bound + 1)), 'SyntaxError: Unexpected token',
    'a column past the whole source must degrade to a bare message')

  // The structured location addresses line 3, the message names line 2.
  const preferred = formatDslError(source, at(3, 4, 'Bad at line 2 col 6'))
  assert.match(preferred, /\n  --> line 3, column 4\n/, 'the message location overrode the structured one')
  assert.match(preferred, /^SyntaxError: Bad\n/, 'the message position leaked into the text')
  assert.deepEqual(preferred.split('\n').slice(2),
    ['', '  1 | search synth', '  2 | noise(', '  3 | render(o0)',
      '         ^-- error here'],
    'the frame does not show the row the location addresses')
})

// A position spelled into the message is read without the bound that a
// structured location gets, so its column can name a character far past the end
// of the source. The caret has to stop at the end of the source instead of
// indenting by a column that does not exist, and the header still reports the
// column the message named rather than quietly rewriting it.
test('a column recovered from the message is drawn at the end of the source', () => {
  const source = 'search synth\nnoise(\nrender(o0)'
  const error = Object.assign(new SyntaxError('Bad at line 2 col 999'), { diagnostic: { code: 'P001' } })
  const text = formatDslError(source, error)
  assert.deepEqual(text.split('\n'), [
    'SyntaxError: Bad',
    '  --> line 2, column 999',
    '',
    '  1 | search synth',
    '  2 | noise(',
    `${' '.repeat(6 + source.length)}^-- error here`,
    '  3 | render(o0)',
  ], 'the caret ran past the end of the source')
  // The same line with a column inside the row is drawn under that column, so
  // the clamp above is the end of the source and not a fixed offset.
  const inside = formatDslError(source, Object.assign(new SyntaxError('Bad at line 2 col 7'), { diagnostic: {} }))
  assert.equal(caretFrame(source, Object.assign(new SyntaxError('Bad at line 2 col 7'), { diagnostic: {} })).caretInBody,
    6, 'a column inside the row is not under the character it names')
  assert.equal(inside.split('\n')[1], '  --> line 2, column 7', 'the header lost the column')
})

// A location of line 0 is likewise only reachable from the message, and there
// is no row 0 to draw: the frame must stop after the header rather than label a
// row that does not exist or print a row body that was never in the source.
test('a location spelled into the message as line 0 draws no numbered rows', () => {
  const source = 'search synth\nnoise(\nrender(o0)'
  const error = Object.assign(new SyntaxError('Bad at line 0 col 3'), { diagnostic: { code: 'P001' } })
  const text = formatDslError(source, error)
  assert.deepEqual(text.split('\n'), ['SyntaxError: Bad', '  --> line 0, column 3'],
    'line 0 was drawn as a row instead of stopping after the header')
  assert.ok(!text.includes('undefined'), 'a row body that was never in the source leaked into the frame')
  assert.deepEqual(echoedLines(text), [], 'line 0 was echoed as a numbered row')
})
// A location on a wide-error-line: the row numbers in the window set the
// gutter width, so a negative count that is used as-is (instead of clamped to
// zero) narrows that width and slides the caret left. Clamping keeps the frame
// identical to a count of 0, caret included, on a three-digit line number.
test('a negative contextLines keeps the caret under its column on a wide gutter', () => {
  const lines = ['search synth', ...Array.from({ length: 98 }, (_, i) => `// pad ${i + 1}`), 'noise(scale:)', 'render(o0)']
  const source = lines.join('\n')
  assert.equal(lines.length, 101, 'fixture line count is part of the fixture')
  const error = Object.assign(new SyntaxError('Unexpected token'), {
    diagnostic: { code: 'P001', message: 'Unexpected token', location: { line: 100, column: 6 } },
  })
  const frame = (value) => formatDslError(source, error, { contextLines: value })
  const zero = frame(0)
  assert.deepEqual(zero.split('\n').slice(3), ['  100 | noise(scale:)', '             ^-- error here'],
    'a count of 0 did not leave the error row and its caret only')
  for (const value of [-1, -50, -98, -99]) {
    assert.equal(frame(value), zero, `contextLines ${value} did not behave like 0`)
  }
  // Measured against the row body, the caret sits under column 6 whatever the
  // gutter width is; the two counts must also produce the same frame, so a
  // clamp that drops out shows up either way.
  assert.equal(caretFrame(source, error, { contextLines: 0 }).caretInBody, 5, 'the caret is not under column 6')
  assert.equal(formatDslError(source, error, { contextLines: -98 }),
    formatDslError(source, error, { contextLines: 0 }), 'a negative count is not clamped to zero')
})

// The lexer's EOF token sits one column past the last character, and a trailing
// newline starts a new line for it — the position the parser reports for a
// truncated statement depends on both. A CR is an ordinary column on the line it
// appears on but, like any other character before a '\n', is discarded by the
// reset that the newline performs; only a CR with no newline after it survives
// into the EOF position.
test('the EOF token sits one column past the last character', () => {
  const eof = (source) => lex(source).at(-1)
  assert.deepEqual([eof('').type, eof('').line, eof('').col], ['EOF', 1, 1], 'empty source')
  assert.deepEqual([eof('ab').line, eof('ab').col], [1, 3], 'no newline at all')
  assert.deepEqual([eof('ab\ncd').line, eof('ab\ncd').col], [2, 3], 'last line without a newline')
  assert.deepEqual([eof('ab\n').line, eof('ab\n').col], [2, 1], 'trailing newline')
  assert.deepEqual([eof('\n').line, eof('\n').col], [2, 1], 'a lone newline')
  // CRLF ends the same way LF does: the CR is counted on line 1, then the '\n'
  // resets the column, so the CR does not leak a column into the next line.
  assert.deepEqual([eof('ab\r\n').line, eof('ab\r\n').col], [2, 1], 'trailing CRLF ends like LF')
  assert.deepEqual([eof('ab\r\ncd\r\n').line, eof('ab\r\ncd\r\n').col], [3, 1], 'CRLF on every line')
  // A CR that is *not* followed by a newline is an ordinary character: it keeps
  // its own column, so the EOF token is one past it rather than on a new line.
  assert.deepEqual([eof('ab\r').line, eof('ab\r').col], [1, 4], 'trailing CR without a newline')
  assert.deepEqual([eof('\r').line, eof('\r').col], [1, 2], 'a lone CR')
  // The token walker and the EOF position must agree: the last real token ends
  // before the trailing newline, and EOF alone occupies the new line.
  const inside = lex('ab\ncd')
  assert.deepEqual([inside.at(-2).lexeme, inside.at(-2).line, inside.at(-2).col], ['cd', 2, 1], 'last token position')
  assert.equal(lex('ab\ncd').at(-1).line, 2, 'EOF shares the last line when there is no newline')
})

// Non-text input is invariant: it must be refused as a type error before any
// surface-target pass, while an empty program is a plain DSL diagnostic.
test('a non-text program is refused as a type error, an empty one as a missing directive', async () => {
  for (const value of [null, undefined, 42, {}, true]) {
    await assert.rejects(compileProgram(value), (error) => {
      assert.equal(error?.name, 'TypeError', `${String(value)}: expected TypeError, got ${error?.name}`)
      return true
    }, `${String(value)} was accepted`)
  }
  for (const value of ['', '   ', '\n\n']) {
    await assert.rejects(compileProgram(value), (error) => {
      assert.equal(error?.diagnostic?.code, 'P004', `${JSON.stringify(value)}: unexpected code`)
      return true
    }, `${JSON.stringify(value)} was accepted`)
  }
})

// The `vol`/`geo` range checks are exclusive on both ends and case-sensitive,
// and `none` is the only non-indexed name that is accepted in either slot.
test('volume and geometry slot names are range- and case-checked', async () => {
  const target = (slots) => [
    'search synth3d',
    'noise3d(volumeSize: x16).write3d(vol0, geo0)',
    slots,
    'render(o1)',
  ].join('\n')
  for (const slots of ['write3d(vol7, geo7)', 'write3d(vol0, none)', 'write3d(none, geo0)', 'write3d(none, none)']) {
    await compileProgram(target(`noise3d(volumeSize: x16).${slots}.write(o1)`))
  }
  for (const [slots, slotName] of [
    ['write3d(vol8, geo0)', 'volume'],
    ['write3d(vol0, geo8)', 'geometry'],
    ['write3d(None, geo0)', 'volume'],
    ['write3d(vol0, Geo0)', 'geometry'],
    ['write3d(vol0x, geo0)', 'volume'],
  ]) {
    await assert.rejects(compileProgram(target(`noise3d(volumeSize: x16).${slots}.write(o1)`)), (error) => {
      const entries = error?.diagnostics ?? []
      assert.equal(entries.length, 1, `${slots}: expected exactly one diagnostic`)
      assert.equal(entries[0].code, 'S001', `${slots}: unexpected code`)
      assert.match(entries[0].message, new RegExp(`${slotName} slot$`), `${slots}: wrong slot reported`)
      return true
    }, `${slots} was accepted`)
  }
})

// A caller may hand the formatter a diagnostic whose fields are accessors that
// throw (a lazy getter over a detached record, say). Reading the structured
// location must not be able to take the frame down with it: the position has to
// fall back to the one spelled into the message, exactly as it does when the
// diagnostic is absent.
test('a diagnostic whose fields throw still yields a frame', () => {
  const source = 'search synth\nnoise(\nrender(o0)'
  const throwingDiagnostic = {
    message: 'Unexpected token at line 2 col 5',
    get diagnostic() {
      throw new Error('detached')
    },
  }
  const throwingLocation = {
    message: 'Unexpected token at line 2 col 5',
    diagnostic: {
      get location() {
        throw new Error('detached')
      },
    },
  }
  const unusable = formatDslError(source, { message: 'Unexpected token' })
  for (const [label, error] of [['diagnostic getter', throwingDiagnostic], ['location getter', throwingLocation]]) {
    const text = formatDslError(source, error)
    assert.match(text, /^SyntaxError: Unexpected token\n/, `${label}: message is not the bare token`)
    assert.match(text, /\n  --> line 2, column 5\n/, `${label}: the message position was not recovered`)
    assert.deepEqual(echoedLines(text), ['1', '2', '3'], `${label}: wrong rows echoed`)
    assert.notEqual(text, unusable, `${label}: the frame ignored the message position`)
  }
})

// The same entry point takes whatever the caller caught, not only a SyntaxError.
// A thrown string and a symbol are handed back as-is; any other value without a
// usable message is stringified rather than indexed as if it had one.
test('a thrown value that is not a syntax error is returned as its own text', () => {
  const source = 'search synth\nnoise(\nrender(o0)'
  assert.equal(formatDslError(source, 'boom'), 'boom', 'a thrown string was not returned as-is')
  assert.equal(formatDslError(source, Symbol('boom')), 'Symbol(boom)', 'a thrown symbol lost its text')
  assert.equal(formatDslError(source, { toString: () => 'custom failure' }), 'custom failure',
    'a thrown object was not stringified')
  // A message that is not text is not indexed for a location either; the value
  // still comes back as text instead of throwing.
  assert.equal(formatDslError(source, { message: 5 }), '[object Object]', 'a non-text message was indexed')
})

// A refusal that lists the parameters it accepts appends `. Valid: a, b` to the
// message. Only the position clause is stripped from the headline, so the list
// stays readable and no 'at line N col M' text survives into it.
test('the list of valid names survives, the position clause does not', () => {
  const source = 'search synth\nnoise(\nrender(o0)'
  const error = Object.assign(new SyntaxError("unknown parameter 'x' at line 2 col 1. Valid: a, b"), {
    diagnostic: { code: 'P003', message: "unknown parameter 'x' at line 2 col 1. Valid: a, b" },
  })
  const text = formatDslError(source, error)
  const headline = text.split('\n')[0]
  assert.equal(headline, "SyntaxError: unknown parameter 'x'. Valid: a, b", 'the headline lost its list or kept its position')
  assert.ok(!headline.includes('at line'), 'the position clause leaked into the headline')
  assert.match(text, /\n  --> line 2, column 1\n/, 'the header lost the location')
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
