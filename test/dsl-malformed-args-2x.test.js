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
  const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js?malformed-args-trailing')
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
