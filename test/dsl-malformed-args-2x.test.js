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
// The parser is asked directly where the argument-list shape itself is the
// subject, so the claim is about the AST and not about a later stage.
const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js?malformed-args-trailing')

const HEADER = 'search synth\n'
const program = (body) => `${HEADER}${body}.write(o0)\nrender(o0)`

// Every malformed list is refused by the 2.x parser as a SyntaxError that
// carries exactly one `diagnostic`. The thrown value is pinned, not just the
// fact of a throw: code, message, line and column. A TypeError or RangeError
// escaping instead would fail the `instanceof SyntaxError` assertion.
async function refusal(body) {
  const source = program(body)
  const line = source.split('\n')[1]
  let error = null
  try {
    await compileProgram(source)
  } catch (caught) {
    error = caught
  }
  assert.ok(error, `${body}: expected a refusal, the program compiled`)
  assert.ok(error instanceof SyntaxError, `${body}: expected SyntaxError, got ${error?.name}`)
  const diagnostic = error.diagnostic
  assert.ok(diagnostic, `${body}: refusal carried no structured diagnostic`)
  assert.equal(diagnostic.severity, 'error', body)
  assert.equal(diagnostic.stage, 'parser', body)
  assert.equal(diagnostic.location?.line, 2, `${body}: expected the offending line`)
  // The reported column must land on the token the parser actually stopped at,
  // so a shifted span cannot pass as a location.
  const offending = line[diagnostic.location.column - 1]
  return { ...diagnostic, offending }
}

// Same contract, but the source stops dead at the end of the argument list so
// the parser meets EOF instead of the tokens `program()` would append. Without
// this the "truncated" cases above are really errors at `.write`, which cannot
// distinguish a truncated list from a complete one.
async function eofRefusal(body) {
  const source = `${HEADER}${body}`
  const line = source.split('\n')[1]
  let error = null
  try {
    await compileProgram(source)
  } catch (caught) {
    error = caught
  }
  assert.ok(error, `${body}: expected a refusal, the program compiled`)
  assert.ok(error instanceof SyntaxError, `${body}: expected SyntaxError, got ${error?.name}`)
  const diagnostic = error.diagnostic
  assert.ok(diagnostic, `${body}: refusal carried no structured diagnostic`)
  assert.equal(diagnostic.severity, 'error', body)
  assert.equal(diagnostic.stage, 'parser', body)
  assert.equal(diagnostic.location?.line, 2, `${body}: expected the offending line`)
  return { ...diagnostic, offending: line[diagnostic.location.column - 1], lineLength: line.length }
}

const tokens = (graph) => graph.passes.map((pass) => pass.uniforms ?? null)

// --- Missing value after the colon -----------------------------------------

test('a keyword whose value is missing is refused at the closing token', async () => {
  for (const body of ['noise(scale:)', 'noise(octaves:)', 'noise(octaves: )']) {
    const diagnostic = await refusal(body)
    assert.equal(diagnostic.code, 'P001', body)
    assert.equal(
      diagnostic.message,
      `Expected expression after '=' at line 2 col ${diagnostic.location.column}`,
      body,
    )
    assert.equal(diagnostic.offending, ')', `${body}: expected the column on ')'`)
  }
})

test('a missing value is refused before the later arguments are read', async () => {
  for (const [body, expected] of [
    ['noise(scale:, octaves: 2)', ','],
    ['noise(octaves:, seed: 3)', ','],
    ['noise(octaves: 2, seed:)', ')'],
  ]) {
    const diagnostic = await refusal(body)
    assert.equal(diagnostic.code, 'P001', body)
    assert.equal(
      diagnostic.message,
      `Expected expression after '=' at line 2 col ${diagnostic.location.column}`,
      body,
    )
    assert.equal(diagnostic.offending, expected, `${body}: column must sit on the token after ':'`)
  }
})

test('a missing value inside a nested call list is refused', async () => {
  const diagnostic = await refusal('noise(octaves: midi(channel:))')
  assert.equal(diagnostic.code, 'P001')
  assert.match(diagnostic.message, /^Expected expression after '='/)
})

// --- Leading, empty and double commas --------------------------------------

test('a leading or empty positional slot is refused on the comma', async () => {
  for (const body of ['noise(,)', 'noise(,,)', 'noise(, scale: 1)', 'noise(,1)']) {
    const diagnostic = await refusal(body)
    assert.equal(diagnostic.code, 'P001', body)
    assert.equal(diagnostic.message, `Unexpected token COMMA at line 2 col ${diagnostic.location.column}`, body)
    assert.equal(diagnostic.offending, ',', body)
  }
})

test('a double comma between positionals is refused, not dropped', async () => {
  const diagnostic = await refusal('noise(1,,2)')
  assert.equal(diagnostic.code, 'P001')
  assert.match(diagnostic.message, /^Unexpected token COMMA at line 2 col \d+$/)
  assert.equal(diagnostic.offending, ',')
  assert.equal(diagnostic.location.column, 9)
  // Non-vacuity: positional arguments in general compile, so the refusal is
  // about the empty slot and not about positional noise arguments.
  const accepted = await compileProgram(program('noise(1,2)'))
  assert.equal(accepted.passes[0].effectKey, 'synth.noise')
})

test('an empty slot inside an inline array is refused on the comma', async () => {
  for (const [body, column] of [['noise(scaleX: [1,,2])', 18], ['noise(scaleX: [,1])', 16]]) {
    const diagnostic = await refusal(body)
    assert.equal(diagnostic.code, 'P001', body)
    assert.equal(diagnostic.location.column, column, body)
    assert.equal(diagnostic.offending, ',', body)
  }
})

// An empty slot after keyword arguments is refused, but the pinned upstream
// parser labels it P007 "Cannot mix positional and keyword arguments" even
// though nothing positional is present. The refusal itself is correct:
// deterministic, pointing at the empty slot's comma, and never silent. The
// wording is an upstream defect recorded here by exact value so a change is
// visible; it is not this port's message to reword.
test('an empty slot after keyword arguments is refused at its comma (P007 wording)', async () => {
  for (const [body, column] of [
    ['noise(octaves: 2,, seed: 3)', 18],
    ['noise(octaves: 2,,)', 18],
    ['noise(octaves: 2, , seed: 3)', 19],
  ]) {
    const diagnostic = await refusal(body)
    assert.equal(diagnostic.code, 'P007', body)
    assert.equal(diagnostic.location.column, column, body)
    assert.equal(diagnostic.offending, ',', `${body}: the column must sit on the empty slot`)
    assert.equal(diagnostic.message, `Cannot mix positional and keyword arguments at line 2 col ${column}`, body)
  }
  // The same slot with a value is accepted and keeps both arguments.
  const accepted = await compileProgram(program('noise(octaves: 2, seed: 3)'))
  assert.equal(accepted.passes[0].uniforms.octaves, 2)
  assert.equal(accepted.passes[0].uniforms.seed, 3)
})

// --- Trailing commas (spec-consistent: accepted and ignored) --------------

test('a trailing comma changes nothing in a keyword call', async () => {
  const reference = tokens(await compileProgram(program('noise(octaves: 2, seed: 3)')))
  for (const body of [
    'noise(octaves: 2, seed: 3,)',
    'noise(octaves: 2, seed: 3, )',
    'noise(octaves: 2, seed: 3, // trailing comment\n)',
  ]) {
    assert.deepEqual(tokens(await compileProgram(program(body))), reference, body)
  }
})

test('a trailing comma after a positional argument changes nothing', async () => {
  const reference = tokens(await compileProgram(program('noise(1,2)')))
  assert.deepEqual(tokens(await compileProgram(program('noise(1,2,)'))), reference)
})

test('a trailing comma inside an inline array is accepted', async () => {
  const reference = tokens(await compileProgram(program('noise(scaleX: [1, 2])')))
  assert.deepEqual(tokens(await compileProgram(program('noise(scaleX: [1, 2,])'))), reference)
})

// The two literal spec forms. The parser is asked directly, so acceptance is
// shown on the argument list itself: a trailing comma must add no positional
// slot and no keyword, or an empty slot would have slipped through as a value.
test('noise(scale: 1,) and noise(1,) reach the parser as the same argument list', async () => {
  const call = (body) => core.parse(core.lex(program(body))).plans[0].chain[0]
  const strip = (node) => JSON.stringify(node, (key, value) => (key === 'loc' || key === 'position' ? undefined : value))
  for (const [withComma, without] of [
    ['noise(scale: 1,)', 'noise(scale: 1)'],
    ['noise(1,)', 'noise(1)'],
    ['noise(scaleX: 75, scaleY: 50,)', 'noise(scaleX: 75, scaleY: 50)'],
  ]) {
    const trailing = call(withComma)
    const reference = call(without)
    assert.equal(trailing.args.length, reference.args.length, withComma)
    assert.deepEqual(Object.keys(trailing.kwargs ?? {}), Object.keys(reference.kwargs ?? {}), withComma)
    assert.equal(strip(trailing), strip(reference), `${withComma}: the trailing comma changed the call`)
  }
  // `scale` is not a noise argument, so `noise(scale: 1)` is refused later, by
  // the argument check rather than the parser. The trailing comma must not
  // change that outcome either, in either direction.
  const outcome = async (body) => {
    try {
      return { accepted: true, tokens: tokens(await compileProgram(program(body))) }
    } catch (caught) {
      return { accepted: false, code: caught.code, diagnostics: caught.diagnostics }
    }
  }
  const unknownScale = await outcome('noise(scale: 1)')
  assert.equal(unknownScale.accepted, false)
  assert.equal(unknownScale.diagnostics[0].message, "Unknown argument 'scale' for noise()")
  assert.deepEqual(await outcome('noise(scale: 1,)'), unknownScale)
  assert.deepEqual(await outcome('noise(1,)'), await outcome('noise(1)'))
})

// --- Termination, determinism, and no silent acceptance --------------------

test('malformed lists fail identically on every run and terminate quickly', { timeout: 20_000 }, async () => {
  const bodies = [
    'noise(scale:)',
    'noise(scale:, octaves: 2)',
    'noise(,)',
    'noise(1,,2)',
    'noise(octaves: 2,, seed: 3)',
  ]
  for (const body of bodies) {
    const seen = []
    for (let run = 0; run < 3; run += 1) {
      const started = process.hrtime.bigint()
      const diagnostic = await refusal(body)
      const elapsed = Number((process.hrtime.bigint() - started) / 1_000_000n)
      assert.ok(elapsed < 5_000, `${body}: took ${elapsed}ms`)
      seen.push(`${diagnostic.code}|${diagnostic.message}`)
    }
    assert.equal(new Set(seen).size, 1, `${body}: unstable diagnostic: ${seen.join(' ; ')}`)
  }
})

// Sweep every comma arrangement over positional and keyword slots: a form is
// either refused with a parser code or accepted with no empty interior slot and
// no positional/keyword mixture, and its arguments survive.
test('no comma arrangement is silently accepted', { timeout: 60_000 }, async () => {
  const items = ['1', 'octaves: 3', 'seed: 4']
  const slots = ['', ...items]
  const bodies = new Set()
  for (const a of slots) for (const b of slots) bodies.add(`noise(${a},${b})`)
  for (const a of slots) for (const b of slots) for (const c of slots) bodies.add(`noise(${a},${b},${c})`)

  const kindOf = (slot) => (slot.trim() === '' ? 'empty' : slot.includes(':') ? 'keyword' : 'positional')
  let accepted = 0
  for (const body of bodies) {
    const slotsInBody = body.slice('noise('.length, -1).split(',')
    const interior = slotsInBody.slice(0, -1).map(kindOf)
    const kinds = new Set(interior.filter((kind) => kind !== 'empty'))
    try {
      const graph = await compileProgram(program(body))
      accepted += 1
      assert.equal(interior.includes('empty'), false, `${body}: accepted with an empty slot`)
      assert.equal(kinds.size > 1, false, `${body}: accepted a positional/keyword mix`)
      assert.ok(graph.passes[0].uniforms, body)
    } catch (caught) {
      assert.ok(caught instanceof SyntaxError, `${body}: non-parser failure ${caught?.name}`)
      assert.match(caught.diagnostic.code, /^P\d{3}$/, body)
    }
  }
  // Counts are pinned so a parser that starts dropping or refusing forms is caught.
  assert.equal(bodies.size, 80)
  assert.equal(accepted, 22)
})

// --- Separator boundaries the comma sweep cannot reach ---------------------

// A comment between the key and its colon takes the call off the keyword path:
// the key is read as a positional, so the ':' is what stops the list. The same
// comment after the colon is harmless, which is what makes the first case a
// boundary rather than a general comment defect.
test('a comment between a keyword and its colon is refused at the colon', async () => {
  const diagnostic = await refusal('noise(octaves /* c */: 2)')
  assert.equal(diagnostic.code, 'P002')
  assert.equal(diagnostic.location.column, 22)
  assert.equal(diagnostic.offending, ':')
  assert.equal(diagnostic.message, "Expect ')' at line 2 col 22")
  // Non-vacuity: the same comment one token later compiles and keeps its value.
  const accepted = await compileProgram(program('noise(octaves: /* c */ 2)'))
  assert.equal(accepted.passes[0].uniforms.octaves, 2)
})

// Call arguments reject a missing comma outright. Subchain arguments warn
// (P010) and carry on; that leniency must not leak into call argument lists.
test('two keywords with no comma between them are refused, not merged', async () => {
  const diagnostic = await refusal('noise(octaves: 2 seed: 3)')
  assert.equal(diagnostic.code, 'P002')
  assert.equal(diagnostic.location.column, 18)
  assert.equal(diagnostic.offending, 's', 'the column must sit on the token after the lost comma')
  assert.equal(diagnostic.message, "Expect ')' at line 2 col 18")
  const accepted = await compileProgram(program('noise(octaves: 2, seed: 3)'))
  assert.equal(accepted.passes[0].uniforms.seed, 3)
})

// An unterminated list is refused where the list ends, never compiled with the
// arguments read so far. The source stops at the list so the parser meets EOF:
// with `program()` the compiler would stop on the appended `.write` instead,
// and a list that swallowed the rest of the line would still report the same
// column. Each expected column is one past the last real character, which is
// what pins the truncation.
test('a truncated argument list is refused at end of input', async () => {
  for (const [body, code, column] of [
    ['noise(', 'P001', 7],
    ['noise(octaves: 2', 'P002', 17],
    ['noise(octaves: midi(channel:', 'P001', 29],
    ['noise(octaves: midi(channel: 1', 'P002', 31],
    ['noise(1,', 'P001', 9],
    ['noise(1,2', 'P002', 10],
    ['noise(octaves: (2)', 'P002', 19],
    ['noise(scaleX: [1, 2', 'P001', 20],
    ['noise(octaves: 2, seed:', 'P001', 24],
  ]) {
    const diagnostic = await eofRefusal(body)
    assert.equal(diagnostic.code, code, body)
    assert.equal(diagnostic.location.column, column, body)
    // Non-vacuity: the column is one past the last character, so it can only be
    // the EOF position — a list that ran on would have stopped on a token.
    assert.equal(diagnostic.offending, undefined, `${body}: column ${column} must be past the end of '${body}'`)
    assert.equal(column, diagnostic.lineLength + 1, `${body}: expected end-of-line + 1`)
    assert.match(diagnostic.message, /at line 2 col/, body)
  }
  // A whole-list token error is not an EOF error: two values with no comma stop
  // on the second value itself (column 18 of an 18-character body), which keeps
  // the EOF cases above from passing merely because "some column" was reported.
  const adjacent = await eofRefusal('noise(octaves: 2 3')
  assert.equal(adjacent.code, 'P002')
  assert.equal(adjacent.location.column, 18)
  assert.equal(adjacent.offending, '3')
  assert.equal(adjacent.lineLength - 1, adjacent.location.column - 1)
  // The same list closed compiles, so the refusals above are the missing token.
  const accepted = await compileProgram(program('noise(octaves: midi(channel: 1))'))
  assert.equal(accepted.passes[0].uniforms.octaves.channel, 1)
})

// The lexer, not the parser, owns this refusal. The thrown SyntaxError carries
// a full structured diagnostic (L002/lexer) as well as the message, and the
// span runs from the opening quote to the end of input, so a value silently
// dropped after the quote could not pass as either.
test('an unterminated string inside an argument is refused by the lexer', async () => {
  const source = `${HEADER}noise(type: "abc`
  const quote = source.indexOf('"')
  let error = null
  try {
    await compileProgram(source)
  } catch (caught) {
    error = caught
  }
  assert.ok(error, 'the program compiled with an unterminated string')
  assert.ok(error instanceof SyntaxError, `expected SyntaxError, got ${error?.name}`)
  const diagnostic = error.diagnostic
  assert.ok(diagnostic, 'the lexer refusal carried no structured diagnostic')
  assert.equal(diagnostic.code, 'L002')
  assert.equal(diagnostic.stage, 'lexer')
  assert.equal(diagnostic.severity, 'error')
  assert.deepEqual(diagnostic.location, { line: 2, column: 13 })
  assert.equal(diagnostic.span?.start, quote, 'the span must open on the quote')
  assert.equal(diagnostic.span?.end, source.length, 'the span must run to end of input')
  assert.equal(error.message, 'Unterminated string literal at line 2 col 13')
})

// The other lexer-owned boundary in the same position: an argument list whose
// trailing comment is never closed must report the comment, not a parse error
// at the unterminated list, and must not compile with the arguments read.
test('an unterminated comment inside an argument list is refused by the lexer', async () => {
  for (const [body, column] of [
    ['noise(octaves: 2 /* c', 18],
    ['noise(octaves: 2, seed: 3 /* c', 27],
  ]) {
    let error = null
    try {
      await compileProgram(`${HEADER}${body}`)
    } catch (caught) {
      error = caught
    }
    assert.ok(error, `${body}: expected a refusal`)
    assert.ok(error instanceof SyntaxError, `${body}: expected SyntaxError, got ${error?.name}`)
    assert.equal(error.diagnostic?.code, 'L003', body)
    assert.equal(error.diagnostic?.stage, 'lexer', body)
    assert.deepEqual(error.diagnostic?.location, { line: 2, column }, body)
    assert.match(error.message, /^Unterminated comment at line 2 col \d+$/, body)
  }
})

// --- Malformed keys --------------------------------------------------------

// A key is an identifier, not a string or an expression. Both near-misses are
// refused where the key ends, and neither is retried as a positional.
test('a quoted or doubled-colon keyword is refused, not read as a key', async () => {
  const quoted = await refusal('noise("octaves": 2)')
  assert.equal(quoted.code, 'P002')
  assert.equal(quoted.location.column, 16)
  assert.equal(quoted.offending, ':')
  const doubled = await refusal('noise(octaves:: 2)')
  assert.equal(doubled.code, 'P001')
  assert.equal(doubled.location.column, 15)
  assert.equal(doubled.offending, ':')
  assert.equal(doubled.message, "Expected expression after '=' at line 2 col 15")
  // Non-vacuity: the plain forms of both keys compile and keep their values.
  assert.equal((await compileProgram(program('noise(octaves: 2)'))).passes[0].uniforms.octaves, 2)
  assert.equal((await compileProgram(program('noise(octaves: 2, seed: 3)'))).passes[0].uniforms.seed, 3)
})

// --- Duplicate and prototype-named argument keys ---------------------------

// The 2.x call parser overwrites a repeated keyword without a warning, so the
// last value wins. Pinned by value and by the parsed list so a future duplicate
// check is a visible change rather than a silent one: the repeated key must
// occupy one keyword slot, not two, and must add no positional.
test('a repeated keyword takes its last value and is not summed or merged', async () => {
  const call = (body) => core.parse(core.lex(program(body))).plans[0].chain[0]
  const repeated = call('noise(octaves: 2, octaves: 3)')
  assert.deepEqual(Object.getOwnPropertyNames(repeated.kwargs), ['octaves'])
  assert.equal(Object.getOwnPropertyNames(repeated.kwargs).length, 1, 'the duplicate must not add a slot')
  assert.equal(repeated.args.length, 0, 'a keyword must not spill into a positional')
  assert.equal(repeated.kwargs.octaves.value, 3)

  const graph = await compileProgram(program('noise(octaves: 2, octaves: 3)'))
  assert.equal(graph.passes[0].uniforms.octaves, 3)
  // The single-value call is the reference: the duplicate must change the value
  // and nothing else in the uniform set.
  const single = await compileProgram(program('noise(octaves: 3)'))
  assert.deepEqual(Object.keys(graph.passes[0].uniforms), Object.keys(single.passes[0].uniforms))
  assert.deepEqual(graph.passes[0].uniforms, single.passes[0].uniforms)

  const seeded = await compileProgram(program('noise(seed: 5, seed: 7, octaves: 2)'))
  assert.equal(seeded.passes[0].uniforms.seed, 7)
  assert.equal(seeded.passes[0].uniforms.octaves, 2)
})

// Keys that name inherited members never reach the prototype: the parser keeps
// each one as an own key of the argument map, the engine then refuses it as an
// unknown argument for the effect, and Object.prototype gains no property.
test('prototype-named argument keys are refused as unknown arguments', async () => {
  const prototypeNames = Object.getOwnPropertyNames(Object.prototype).sort()
  const call = (body) => core.parse(core.lex(program(body))).plans[0].chain[0]
  for (const key of ['__proto__', 'constructor', 'prototype', 'toString', 'hasOwnProperty', 'valueOf']) {
    const body = `noise(${key}: 1)`
    // The key is real data in the argument map, not a prototype lookup: it is an
    // own property and the map still has its default prototype.
    const kwargs = call(body).kwargs
    assert.ok(Object.hasOwn(kwargs, key), `${body}: the key was not kept as an own argument`)
    assert.equal(Object.getPrototypeOf(kwargs), Object.prototype, `${body}: the argument map was re-parented`)
    assert.equal(Object.getOwnPropertyNames(kwargs).length, 1, `${body}: the map holds more than the key`)

    let error = null
    try {
      await compileProgram(program(body))
    } catch (caught) {
      error = caught
    }
    assert.ok(error, `${body}: a prototype-named key compiled`)
    assert.equal(error.code, 'ERR_COMPILATION_FAILED', body)
    assert.equal(error.diagnostics.length, 1, body)
    assert.equal(error.diagnostics[0].code, 'S001', body)
    assert.equal(error.diagnostics[0].severity, 'error', body)
    assert.equal(error.diagnostics[0].message, `Unknown argument '${key}' for noise()`, body)
    assert.equal(error.diagnostics[0].location.line, 2, body)
    // No inherited member was assigned, and no uniform leaked onto the prototype.
    assert.equal(Object.hasOwn(Object.prototype, key), prototypeNames.includes(key), `${body}: Object.prototype changed`)
    assert.equal(Object.hasOwn(Object.prototype, 'octaves'), false, body)
  }
  assert.deepEqual(Object.getOwnPropertyNames(Object.prototype).sort(), prototypeNames)
  assert.equal(Object.hasOwn(Object.prototype, 'octaves'), false, 'an argument leaked onto Object.prototype')
  assert.equal(({}).octaves, undefined, 'an argument leaked onto Object.prototype')
})
