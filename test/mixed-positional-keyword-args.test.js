import assert from 'node:assert/strict'
import { test } from 'node:test'

// The compiler and Pipeline touch DOM globals at import time; the unit suite
// runs without a browser, so provide the same inert stubs the runtime expects.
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

const HEADER = 'search synth, filter\n'

async function uniformsOf(body, effectKey) {
  const graph = await compileProgram(`${HEADER}${body}`)
  const pass = graph.passes.filter((entry) => entry.effectKey === effectKey).pop()
  assert.ok(pass, `${effectKey} must compile`)
  return pass.uniforms
}

async function failureOf(body) {
  try {
    await compileProgram(`${HEADER}${body}`)
  } catch (error) {
    return { name: error.name, codes: (error.diagnostics || []).map((d) => d.code) }
  }
  return { name: null, codes: [] }
}

// Non-vacuity floor: pure positionals really do bind in parameter order at the
// chain head, so the mixed cases below are not passing because positionals are
// ignored entirely.
test('pure positionals bind sequentially at the head', async () => {
  const uniforms = await uniformsOf('noise(4, 6).write(o0)', 'synth.noise')
  assert.equal(uniforms.type, 4)
  assert.equal(uniforms.octaves, 6)
})

// Discriminating case: the keyword is on the FIRST parameter, so "align by
// original index" and "bind to the remaining unbound parameters" disagree.
// This port aligns by index, and the positional aimed at the keyword-bound slot
// is discarded rather than sliding onto radiusY. Recorded, not assumed.
test('head: a keyword on the first parameter blocks that positional slot', async () => {
  const one = await uniformsOf('let b = blur(radiusX: 20)\nnoise().b(9).write(o0)', 'filter.blur')
  assert.equal(one.radiusX, 20)
  assert.equal(one.radiusY, 5, 'positional 9 does not slide onto radiusY')
})

// A keyword on a later parameter leaves the earlier slots to positionals, both
// at the chain head and after a dot.
test('head: positionals fill the slots before a later keyword', async () => {
  const uniforms = await uniformsOf('let n = noise(octaves: 6)\nn(4).write(o0)', 'synth.noise')
  assert.equal(uniforms.type, 4)
  assert.equal(uniforms.octaves, 6)
})

test('after a dot: positionals fill the slots before a later keyword', async () => {
  const uniforms = await uniformsOf('let b = blur(radiusY: 8)\nnoise().b(3).write(o0)', 'filter.blur')
  assert.equal(uniforms.radiusX, 3)
  assert.equal(uniforms.radiusY, 8)
})

// An explicit keyword wins over the positional written in its slot; positionals
// keep their own index.
test('an explicit keyword overrides the positional in its slot', async () => {
  const uniforms = await uniformsOf('let b = blur(radiusX: 20)\nnoise().b(9, 17).write(o0)', 'filter.blur')
  assert.equal(uniforms.radiusX, 20)
  assert.equal(uniforms.radiusY, 17)
})

// Rejections stay clean: surplus positionals are S009, a single written call
// may not mix the two forms, an unknown keyword is S001.
test('surplus positionals are S009', async () => {
  assert.deepEqual(
    (await failureOf('let b = blur(radiusX: 20)\nnoise().b(9, 18, 19).write(o0)')).codes,
    ['S009'],
  )
  const many = Array.from({ length: 14 }, (_, i) => i + 1).join(', ')
  assert.deepEqual((await failureOf(`let n = noise(seed: 9)\nn(${many}).write(o0)`)).codes, ['S009'])
})

test('mixing both forms in one written call is rejected', async () => {
  const failure = await failureOf('noise().blur(3, radiusY: 8).write(o0)')
  assert.equal(failure.name, 'SyntaxError')
})

test('an unknown keyword is S001', async () => {
  assert.deepEqual((await failureOf('noise(nope: 3).write(o0)')).codes, ['S001'])
})

test('a repeated keyword keeps the last value', async () => {
  const uniforms = await uniformsOf('noise(seed: 3, seed: 4).write(o0)', 'synth.noise')
  assert.equal(uniforms.seed, 4)
})

// Diagnostic paths carry a surface: the codes alone are not enough to prove the
// compiler points at the offending node, so assert location/identifier too.
async function rejectionOf(body) {
  try {
    await compileProgram(`${HEADER}${body}`)
  } catch (error) {
    const diag = (error.diagnostics || []).find((d) => d.severity === 'error')
    return { name: error.name, diag }
  }
  return { name: null, diag: null }
}

async function thrownOf(body) {
  try {
    await compileProgram(`${HEADER}${body}`)
  } catch (error) {
    return { name: error.name, message: String(error.message) }
  }
  return { name: null, message: '' }
}

async function warningsOf(body, header = HEADER) {
  const seen = []
  const originalWarn = console.warn
  console.warn = (...parts) => seen.push(parts.join(' '))
  try {
    await compileProgram(`${header}${body}`)
  } finally {
    console.warn = originalWarn
  }
  return seen
}

test('S009 names the first surplus positional and its column', async () => {
  const many = Array.from({ length: 14 }, (_, i) => i + 1).join(', ')
  const body = `noise(${many}).write(o0)`
  const { diag } = await rejectionOf(body)
  assert.equal(diag.code, 'S009')
  assert.match(diag.message, /takes 13$/)
  assert.equal(diag.identifier, '14', 'the 14th positional is the reported surplus')
  assert.deepEqual(diag.location, { line: 2, column: body.indexOf(' 14') + 2 })
})

// Boundary: exactly as many positionals as the spec declares is legal; the
// thirteenth binds the last parameter rather than tripping S009.
test('positional count equal to the spec length is accepted', async () => {
  const ok = Array.from({ length: 13 }, (_, i) => i + 1).join(', ')
  const uniforms = await uniformsOf(`noise(${ok}).write(o0)`, 'synth.noise')
  assert.equal(uniforms.hueRange, 13, '13th positional reaches the final parameter')
  assert.deepEqual((await failureOf(`noise(${ok}).write(o0)`)).codes, [])
})

// Reserved keys are not parameters: they must not consume a positional slot.
test('a reserved keyword does not shift positional binding', async () => {
  const uniforms = await uniformsOf('let n = noise(_seed: 7)\nn(4).write(o0)', 'synth.noise')
  assert.equal(uniforms.type, 4, 'positional 4 still binds the first parameter')
  assert.equal(uniforms.scaleX, 75, 'later parameters keep their defaults')
})

// Keyword values pass the same coercion and range checks as positionals; only
// the diagnostic should differ, not the resulting uniform.
test('a keyword value is clamped like the positional form', async () => {
  const viaKeyword = await uniformsOf('noise().blur(radiusX: 51).write(o0)', 'filter.blur')
  const viaPositional = await uniformsOf('noise().blur(51).write(o0)', 'filter.blur')
  assert.equal(viaKeyword.radiusX, 50)
  assert.equal(viaKeyword.radiusY, viaPositional.radiusY, 'the sibling slot is untouched')
  assert.equal(viaPositional.radiusX, 50)
  const warnings = await warningsOf('noise().blur(radiusX: 51).write(o0)')
  assert.deepEqual(warnings.map((w) => w.split(':')[0].replace('[noisemaker] ', '')), ['S002'])
})

test('a negative keyword clamps to the minimum, an int keyword rounds', async () => {
  const negative = await uniformsOf('noise().blur(radiusX: -4).write(o0)', 'filter.blur')
  assert.equal(negative.radiusX, 0)
  const rounded = await uniformsOf('noise().blur(radiusX: 3.5).write(o0)', 'filter.blur')
  assert.equal(rounded.radiusX, 4)
  assert.deepEqual(await warningsOf('noise().blur(radiusX: 3.5).write(o0)'), [])
})

test('a valid keyword and an unknown one report only S001', async () => {
  const { diag, name } = await rejectionOf('noise().blur(radiusX: 2, radiusZ: 3).write(o0)')
  assert.equal(name, undefined, 'semantic errors surface through diagnostics, not a thrown name')
  assert.equal(diag.code, 'S001')
  assert.match(diag.message, /Unknown argument 'radiusZ' for blur\(\)/)
})

test('a deprecated alias still binds and warns S007', async () => {
  const withPoints = 'search synth, filter, points\n'
  const aliasGraph = await compileProgram(`${withPoints}noise().flow(fieldTex: o1).write(o0)`)
  const canonicalGraph = await compileProgram(`${withPoints}noise().flow(heightTex: o1).write(o0)`)
  const aliasPass = aliasGraph.passes.filter((p) => p.effectKey === 'points.flow').pop()
  const canonicalPass = canonicalGraph.passes.filter((p) => p.effectKey === 'points.flow').pop()
  assert.equal(aliasPass.uniforms.fieldActive, 1, 'alias activates the fieldTex-backed input')
  assert.deepEqual(aliasPass.uniforms, canonicalPass.uniforms, 'alias is indistinguishable from the canonical name')
  const warnings = await warningsOf('noise().flow(fieldTex: o1).write(o0)', withPoints)
  assert.equal(warnings.length, 1)
  assert.match(warnings[0], /S007: param 'fieldTex' is deprecated, use 'heightTex'/)
})

// The keyword at the call site is the innermost binding and wins over a
// keyword supplied where the op was declared; untouched slots keep defaults.
test('a call-site keyword overrides the same keyword in the declaration', async () => {
  const uniforms = await uniformsOf('let b = blur(radiusX: 20)\nnoise().b(radiusX: 2).write(o0)', 'filter.blur')
  assert.equal(uniforms.radiusX, 2)
  assert.equal(uniforms.radiusY, 5, 'radiusY was never written, so it holds its default')
})

// The one-written-call rule is enforced on the resolving call, so it still
// fires when the positionals and the keyword meet through a variable.
test('mixing is rejected through a variable call, not just an inline call', async () => {
  const failure = await thrownOf('let b = blur(radiusX: 2)\nnoise().b(9, nope: 1).write(o0)')
  assert.equal(failure.name, 'SyntaxError')
  assert.match(failure.message, /Cannot mix positional and keyword arguments at line 3 col 14/)
})

// Keyword names match exactly; a different case is a miss, reported as the
// unknown-argument error rather than silently binding radiusX.
test('keyword matching is case-sensitive', async () => {
  const { diag } = await rejectionOf('noise().blur(RadiusX: 3).write(o0)')
  assert.equal(diag.code, 'S001')
  assert.match(diag.message, /Unknown argument 'RadiusX' for blur\(\)/)
  assert.equal(diag.location.line, 2)
})

// A deprecated alias and its canonical name do not stack: the pair resolves to
// one parameter and one warning, however the two are split across statements.
test('an alias at the declaration and the canonical name at the call warn once', async () => {
  const withPoints = 'search synth, filter, points\n'
  const graph = await compileProgram(`${withPoints}let b = flow(fieldTex: o1)\nnoise().b(heightTex: o2).write(o0)`)
  const pass = graph.passes.filter((p) => p.effectKey === 'points.flow').pop()
  assert.equal(pass.uniforms.fieldActive, 1)
  assert.equal(pass.uniforms.diffuseActive, 0, 'the canonical name still routes to heightTex')
  const warnings = await warningsOf('let b = flow(fieldTex: o1)\nnoise().b(heightTex: o2).write(o0)', withPoints)
  assert.equal(warnings.length, 1, 'one alias use, one warning')
})

// Values exactly on a declared bound are in range: no S002, no clamp.
test('keyword values on the exact bounds are accepted without S002', async () => {
  const uniforms = await uniformsOf('noise().blur(radiusX: 50, radiusY: 0).write(o0)', 'filter.blur')
  assert.equal(uniforms.radiusX, 50)
  assert.equal(uniforms.radiusY, 0)
  assert.deepEqual(await warningsOf('noise().blur(radiusX: 50, radiusY: 0).write(o0)'), [])
})

// Keywords go through the same type coercion as positionals: a numeric literal
// on a boolean parameter binds the boolean, not the raw number.
test('a keyword on a boolean parameter is coerced', async () => {
  const withPoints = 'search synth, filter, points\n'
  const graph = await compileProgram(`${withPoints}noise().flow(quantize: 1).write(o0)`)
  const pass = graph.passes.filter((p) => p.effectKey === 'points.flow').pop()
  assert.equal(pass.uniforms.quantize, true)
})

// Surplus positionals on a chain-after-dot call report the surplus node's own
// identifier and column, not the first positional's.
test('S009 on a chained call points at its own surplus positional', async () => {
  const call = 'noise().b(9, 17, 19).write(o0)'
  const { diag } = await rejectionOf(`let b = blur(radiusY: 8)\n${call}`)
  assert.equal(diag.code, 'S009')
  assert.match(diag.message, /'blur' takes 2$/)
  assert.equal(diag.identifier, '19')
  assert.deepEqual(diag.location, { line: 3, column: call.indexOf(' 19') + 2 })
})

// The one-written-call rule keys off the *form* of each argument, so it still
// rejects a reserved meta key written beside a positional, even though that key
// occupies no parameter slot of its own.
test('a reserved key beside a positional is still a mix', async () => {
  const failure = await thrownOf('noise(4, _seed: 7).write(o0)')
  assert.equal(failure.name, 'SyntaxError')
  assert.match(failure.message, /Cannot mix positional and keyword arguments at line 2 col 10/)
  const reversed = await thrownOf('noise(_seed: 7, 4).write(o0)')
  assert.equal(reversed.name, 'SyntaxError')
  assert.match(reversed.message, /Cannot mix positional and keyword arguments at line 2 col 17/)
})

// The mixing diagnostic is pinned to the keyword token, so a call that breaks
// the line after its positional reports the keyword's own line and column, not
// the start of the argument list.
test('mixing across a line break reports the keyword line', async () => {
  const failure = await thrownOf('noise(4,\n  octaves: 6).write(o0)')
  assert.equal(failure.name, 'SyntaxError')
  assert.match(failure.message, /Cannot mix positional and keyword arguments at line 3 col 3/)
})

// Mirror of the head case: a keyword on the LAST parameter discards the
// positional written in that slot instead of letting it slide back onto the
// remaining free parameter.
test('tail: a keyword on the last parameter blocks that positional slot', async () => {
  const uniforms = await uniformsOf('let b = blur(radiusY: 8)\nnoise().b(3, 4).write(o0)', 'filter.blur')
  assert.equal(uniforms.radiusX, 3)
  assert.equal(uniforms.radiusY, 8, 'positional 4 does not slide back onto radiusX')
})

// Meta keys are not parameters, so one written in the declaration invents no
// slot and cannot break binding: _skip suppresses the pass whether a
// positional, a keyword, or both accompany it.
test('a declaration meta key leaves the pass skipped and emits no diagnostic', async () => {
  const bodies = [
    'let b = blur(_skip: true)\nnoise().b(3).write(o0)',
    'let b = blur(_skip: true, radiusX: 9)\nnoise().b().write(o0)',
    'let b = blur(radiusY: 8, _skip: true)\nnoise().b(3).write(o0)',
  ]
  for (const body of bodies) {
    const graph = await compileProgram(`${HEADER}${body}`)
    assert.equal(
      graph.passes.filter((p) => p.effectKey === 'filter.blur').length,
      0,
      `_skip drops the pass: ${body}`,
    )
    assert.deepEqual(await warningsOf(body), [], `no warning spurious: ${body}`)
  }
})

// Range checks run on the declaration too, not only on the written call.
test('a clamped declaration keyword warns S002 and clamps', async () => {
  const uniforms = await uniformsOf('let b = blur(radiusX: 51)\nnoise().b().write(o0)', 'filter.blur')
  assert.equal(uniforms.radiusX, 50)
  const warnings = await warningsOf('let b = blur(radiusX: 51)\nnoise().b().write(o0)')
  assert.equal(warnings.length, 1)
  assert.match(warnings[0], /S002: Argument out of range for 'radiusX' in blur\(\) \(got 51, clamped to 50\)/)
})

// An alias and its canonical name resolve to one parameter, so writing both is
// one use and one warning, and the canonical value wins in either order.
test('an alias and its canonical name written together bind once', async () => {
  const withPoints = 'search synth, filter, points\n'
  const canonicalFirst = await compileProgram(
    `${withPoints}noise().flow(heightTex: o1, fieldTex: o2).write(o0)`,
  )
  const aliasFirst = await compileProgram(
    `${withPoints}noise().flow(fieldTex: o1, heightTex: o2).write(o0)`,
  )
  const of = (graph) => graph.passes.filter((p) => p.effectKey === 'points.flow').pop().uniforms
  assert.deepEqual(of(canonicalFirst), of(aliasFirst), 'order does not change the binding')
  assert.equal(of(aliasFirst).fieldActive, 1)
  assert.equal(of(aliasFirst).diffuseActive, 0, 'one input, reached through one parameter')
  for (const body of ['noise().flow(heightTex: o1, fieldTex: o2).write(o0)', 'noise().flow(fieldTex: o1, heightTex: o2).write(o0)']) {
    const warnings = await warningsOf(body, withPoints)
    assert.equal(warnings.length, 1, `one alias use, one warning: ${body}`)
  }
})

// Keyword type checking happens after a let call is merged, and the diagnostic
// still points at the value written at the call site.
test('a bad keyword type is reported at the call-site value', async () => {
  const { name, diag } = await rejectionOf('let n = noise(4)\nn(seed: "x").write(o0)')
  assert.equal(name, undefined)
  assert.equal(diag.code, 'S001')
  assert.match(diag.message, /String literal not allowed for numeric parameter 'seed'/)
  assert.deepEqual(diag.location, { line: 3, column: 9 })
})

// A trailing comma closes the keyword list without inventing an argument.
test('a trailing comma in a keyword list is accepted', async () => {
  const uniforms = await uniformsOf('noise(seed: 3, ).write(o0)', 'synth.noise')
  assert.equal(uniforms.seed, 3)
  assert.deepEqual(await warningsOf('noise(seed: 3, ).write(o0)'), [])
})
