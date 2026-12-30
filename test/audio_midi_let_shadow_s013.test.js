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

const compile = (body) => compileProgram(`search synth, filter\nseed 7\n${body}\nrender(o0)`)

const passKeys = (graph) => graph.passes.map((pass) => pass.effectKey ?? null)

// A descriptor without its `_ast`: the parsed tree carries source line numbers,
// and a shadowing `let` adds a line, so only the resolved meaning is compared.
const strip = (value) => {
  if (Array.isArray(value)) return value.map(strip)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).filter(([key]) => key !== '_ast').map(([key, v]) => [key, strip(v)]),
    )
  }
  return value
}

// The automation descriptor an argument actually resolved to, plus the plain
// numeric slots used by the non-vacuity guards.
const view = (graph) => ({
  keys: passKeys(graph),
  scaleX: strip(graph.passes[0].uniforms?.scaleX ?? null),
  scaleY: strip(graph.passes[0].uniforms?.scaleY ?? null),
  octaves: graph.passes[0].uniforms?.octaves ?? null,
  seed: graph.passes[0].uniforms?.seed ?? null,
  alpha: graph.passes.find((p) => p.effectKey === 'synth.solid')?.uniforms.alpha ?? null,
})

const diagnosticsOf = async (promise) => {
  try {
    await promise
  } catch (error) {
    assert.equal(error.code, 'ERR_COMPILATION_FAILED')
    return error.diagnostics.filter((d) => d.severity === 'error')
  }
  assert.fail('expected the program to be refused')
}

const refuses = async (body, code, message) => {
  const errors = await diagnosticsOf(compile(body))
  assert.deepEqual(errors.map((d) => d.code), [code])
  if (message) assert.match(errors[0].message, message)
  return errors
}

// `let audio` / `let midi` in the same program must not disturb the builtin
// automation calls: same chain, same resolved descriptor as the unshadowed
// control. Non-vacuity: the control really is an Audio/Midi descriptor.
for (const { builtin, kind, args } of [
  { builtin: 'audio', kind: 'Audio', args: 'band: audioBand.low, channel: 1' },
  { builtin: 'midi', kind: 'Midi', args: 'channel: 1, name: "P", id: "p"' },
]) {
  test(`let ${builtin} does not shadow the builtin ${builtin}() call`, async () => {
    const shadowed = await compile(
      `let ${builtin} = 0.5\nnoise(scaleX: ${builtin}(${args})).write(o0)`,
    )
    const control = await compile(`noise(scaleX: ${builtin}(${args})).write(o0)`)
    assert.deepEqual(view(shadowed), view(control))
    assert.deepEqual(passKeys(shadowed), ['synth.noise', null])
    assert.equal(shadowed.passes[0].uniforms.scaleX.type, kind)
  })

  test(`let ${builtin} is still readable as a value next to the builtin call`, async () => {
    const graph = await compile(
      `let ${builtin} = 0.5\nnoise(scaleX: ${builtin}(${args})).write(o0)\nsolid(color: #203040, alpha: ${builtin}).write(o1)`,
    )
    assert.equal(graph.passes[0].uniforms.scaleX.type, kind)
    // Non-vacuity: the binding is live, so the shadow really exists.
    assert.equal(view(graph).alpha, 0.5)
  })
}

// Both names shadowed at once, each builtin call still resolving.
test('let audio and let midi together do not shadow either builtin call', async () => {
  const shadowed = await compile(
    'let audio = 0.25\nlet midi = 0.5\n'
    + 'noise(scaleX: audio(band: audioBand.low), scaleY: midi(channel: 1)).write(o0)\n'
    + 'solid(color: #203040, alpha: audio).write(o1)',
  )
  const control = await compile(
    'noise(scaleX: audio(band: audioBand.low), scaleY: midi(channel: 1)).write(o0)',
  )
  assert.deepEqual(passKeys(shadowed), ['synth.noise', null, 'synth.solid', null])
  assert.equal(shadowed.passes[0].uniforms.scaleX.type, 'Audio')
  assert.equal(shadowed.passes[0].uniforms.scaleY.type, 'Midi')
  assert.equal(shadowed.passes[0].uniforms.scaleX.band, control.passes[0].uniforms.scaleX.band)
  assert.equal(shadowed.passes[0].uniforms.scaleY.channel, 1)
  assert.equal(view(shadowed).alpha, 0.25)
})

// A shadowing let must not change how a nested builtin call is evaluated.
test('a shadowing let does not disturb nested audio() automation', async () => {
  const body = 'noise(scaleX: audio(band: audioBand.low, min: audioBand.raw)).write(o0)'
  const shadowed = await compile(`let audio = 0.5\n${body}`)
  const control = await compile(body)
  assert.deepEqual(view(shadowed), view(control))
  assert.equal(shadowed.passes[0].uniforms.scaleX.type, 'Audio')
})

// A `let` whose value is the builtin call itself still works when read back.
for (const { name, call } of [
  { name: 'audio', call: 'audio(band: audioBand.low, channel: 1)' },
  { name: 'midi', call: 'midi(channel: 1)' },
]) {
  test(`let ${name} bound to ${name}() itself compiles and feeds an argument`, async () => {
    const graph = await compile(`let ${name} = ${call}\nnoise(scaleX: ${name}).write(o0)`)
    assert.deepEqual(passKeys(graph), ['synth.noise', null])
    assert.equal(graph.passes[0].uniforms.scaleX.type, name === 'audio' ? 'Audio' : 'Midi')
  })
}

// --- no unexpected crashes: shadowed and unshadowed agree -------------------

// Invalid builtin arguments behind a shadowing let stay ordinary diagnostics,
// exactly as they do without the binding, and the compile still resolves.
test('invalid audio() arguments behind let audio() behave like the control', async () => {
  const body = 'noise(scaleX: audio(band: 99, channel: 0)).write(o0)'
  const shadowed = await compile(`let audio = 0.5\n${body}`)
  const control = await compile(body)
  assert.deepEqual(view(shadowed), view(control))
  assert.equal(shadowed.passes[0].uniforms.scaleX.type, 'Audio')
})

// Grammar-level refusals of the builtin calls are identical with and without
// the binding: no different exception type, no crash.
for (const builtin of ['audio', 'midi']) {
  test(`an incomplete ${builtin}() call fails the same way when the name is let-bound`, async () => {
    const pattern = new RegExp(`${builtin}\\(\\) requires`)
    await assert.rejects(compile(`noise(scaleX: ${builtin}()).write(o0)`), pattern)
    await assert.rejects(
      compile(`let ${builtin} = 0.5\nnoise(scaleX: ${builtin}()).write(o0)`),
      pattern,
    )
  })
}

// Using a shadowing let inside the matching call's own argument list resolves
// to the binding, not to a recursive builtin call.
test('let audio is readable inside an audio() argument list', async () => {
  const graph = await compile('let audio = 0.5\nnoise(scaleX: audio(band: audioBand.low, min: audio)).write(o0)')
  assert.equal(graph.passes[0].uniforms.scaleX.type, 'Audio')
  assert.equal(graph.passes[0].uniforms.scaleX.min, 0.5)
})

// --- _seed with random calls: S013, shadowed or not ------------------------

// (builtin-registry parity: each random call is also exercised beside a
//  shadowing `let audio`, so shadowing cannot hide the diagnostic.)
for (const call of ['randInt(1, 5)', 'pick(1, 2, 3)', 'rand(0, 1)', 'chance(0.5)']) {
  test(`_seed: ${call} raises S013`, async () => {
    await refuses(`noise(_seed: ${call}).write(o0)`, 'S013', /must be a literal/)
  })

  test(`_seed: ${call} still raises S013 next to let audio`, async () => {
    await refuses(
      `let audio = 0.5\nnoise(_seed: ${call}, scaleX: audio(band: audioBand.low)).write(o0)`,
      'S013',
      /must be a literal/,
    )
  })

  test(`_seed: ${call} still raises S013 next to let midi`, async () => {
    await refuses(
      `let midi = 0.5\nnoise(_seed: ${call}, scaleX: midi(channel: 1)).write(o0)`,
      'S013',
      /must be a literal/,
    )
  })
}

// Random calls in arithmetic keep the S013 code rather than falling back to the
// non-integer S012, with a shadowing let in scope.
for (const nested of ['randInt(1, 5) + 1', '-randInt(1, 5)']) {
  test(`_seed: ${nested} is S013, not S012, next to let audio`, async () => {
    await refuses(
      `let audio = 0.5\nnoise(_seed: ${nested}, scaleX: audio(band: audioBand.low)).write(o0)`,
      'S013',
      /must be a literal/,
    )
  })
}

// Valid integer literals compile cleanly, shadowed or not, and stamp the same
// whole-number seed.
for (const literal of ['0', '9', '4294967295', '3 * 3']) {
  test(`_seed: ${literal} compiles cleanly`, async () => {
    const graph = await compile(`noise(_seed: ${literal}).write(o0)`)
    assert.deepEqual(passKeys(graph), ['synth.noise', null])
    assert.ok(Number.isInteger(graph.passes[0].uniforms.seed))
  })
}

test('_seed: 9 stamps the same seed with and without a shadowing let', async () => {
  const plain = await compile('noise(_seed: 9).write(o0)')
  const shadowed = await compile(
    'let audio = 0.5\nlet midi = 0.5\n'
    + 'noise(_seed: 9, scaleX: audio(band: audioBand.low), scaleY: midi(channel: 1)).write(o0)',
  )
  assert.deepEqual(plain.passes[0].uniforms.seed, shadowed.passes[0].uniforms.seed)
  assert.equal(shadowed.passes[0].uniforms.scaleX.type, 'Audio')
  assert.equal(shadowed.passes[0].uniforms.scaleY.type, 'Midi')
})

// The stamped seed is really the literal's: different literals differ, while a
// repeat of the same one is stable. Non-vacuity for the block above.
test('different literal _seeds stamp different values, repeats are stable', async () => {
  const zero = (await compile('noise(_seed: 0).write(o0)')).passes[0].uniforms.seed
  const nine = (await compile('noise(_seed: 9).write(o0)')).passes[0].uniforms.seed
  const again = (await compile('noise(_seed: 9).write(o0)')).passes[0].uniforms.seed
  assert.notEqual(zero, nine)
  assert.equal(nine, again)
  for (const seed of [zero, nine]) {
    assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 4294967295)
  }
})

// A random call is legal outside _seed, so the S013 cases above are about the
// _seed: slot and not about random calls being refused outright.
test('a random call outside _seed still compiles, shadowed or not', async () => {
  const graph = await compile('let audio = 0.5\nnoise(octaves: randInt(1, 5), scaleX: audio(band: audioBand.low)).write(o0)')
  const octaves = graph.passes[0].uniforms.octaves
  assert.ok(Number.isInteger(octaves) && octaves >= 1 && octaves <= 5)
  assert.equal(graph.passes[0].uniforms.scaleX.type, 'Audio')
})

// --- boundary: _seed limits, with and without a shadowing let --------------

// The accepted range ends at 4294967295 inclusive; one past it, or any value
// that lands outside after arithmetic, is S012 rather than a silent wrap.
for (const { body, code } of [
  { body: '4294967295', code: null },
  { body: '4294967295 + 1', code: 'S012' },
  { body: '4294967295 * 2', code: 'S012' },
  { body: '0 - 1', code: 'S012' },
  { body: '9 / 2', code: 'S012' },
  { body: '4294967296 - 1', code: null },
]) {
  test(`_seed: ${body} is ${code ?? 'accepted'}, shadowed or not`, async () => {
    const shadow = 'let audio = 0.5\nlet midi = 0.5\n'
    if (code) {
      const errors = await diagnosticsOf(compile(`noise(_seed: ${body}).write(o0)`))
      assert.deepEqual(errors.map((d) => d.code), [code])
      await refuses(`${shadow}noise(_seed: ${body}).write(o0)`, code, /_seed must be a whole number/)
      return
    }
    const plain = await compile(`noise(_seed: ${body}).write(o0)`)
    const shadowed = await compile(
      `${shadow}noise(_seed: ${body}, scaleX: audio(band: audioBand.low)).write(o0)`,
    )
    assert.equal(plain.passes[0].uniforms.seed, shadowed.passes[0].uniforms.seed)
    assert.equal(shadowed.passes[0].uniforms.scaleX.type, 'Audio')
  })
}

// The upper bound really is the literal's own seed, not an off-by-one wrap:
// 4294967296 - 1 must stamp exactly what the bare literal 4294967295 stamps.
test('_seed: 4294967296 - 1 stamps the 4294967295 seed', async () => {
  const top = (await compile('noise(_seed: 4294967295).write(o0)')).passes[0].uniforms.seed
  const computed = (await compile('noise(_seed: 4294967296 - 1).write(o0)')).passes[0].uniforms.seed
  assert.equal(computed, top)
  const below = (await compile('noise(_seed: 4294967294).write(o0)')).passes[0].uniforms.seed
  assert.notEqual(top, below)
})

// `_skip` shares the random-call refusal with `_seed`, and a literal `_skip`
// stays legal beside both shadowing lets.
test('_skip follows the same random-call rule, shadowed or not', async () => {
  const shadow = 'let audio = 0.5\nlet midi = 0.5\n'
  await refuses('noise(_skip: randInt(1, 5)).write(o0)', 'S013', /_skip/)
  await refuses(`${shadow}noise(_skip: pick(1, 2)).write(o0)`, 'S013', /_skip/)
  const graph = await compile(`${shadow}noise(_skip: 0, scaleX: audio(band: audioBand.low)).write(o0)`)
  assert.deepEqual(passKeys(graph), ['synth.noise', null])
  assert.equal(graph.passes[0].uniforms.scaleX.type, 'Audio')
})

// --- binding-shape edge cases ---------------------------------------------

// Re-declaring the shadowed name keeps the last binding, exactly like any
// other name, and leaves the builtin call resolving.
for (const builtin of ['audio', 'midi']) {
  test(`a repeated let ${builtin} keeps the last value and never shadows the call`, async () => {
    const args = builtin === 'audio' ? 'band: audioBand.low' : 'channel: 1'
    const graph = await compile(
      `let ${builtin} = 0.1\nlet ${builtin} = 0.9\n`
      + `noise(scaleX: ${builtin}(${args})).write(o0)\n`
      + `solid(color: #203040, alpha: ${builtin}).write(o1)`,
    )
    assert.deepEqual(passKeys(graph), ['synth.noise', null, 'synth.solid', null])
    assert.equal(graph.passes[0].uniforms.scaleX.type, builtin === 'audio' ? 'Audio' : 'Midi')
    assert.equal(view(graph).alpha, 0.9)
  })
}

// A shadowing binding declared after the call it shares a name with still
// resolves the call to the builtin.
test('a let audio declared after the call does not change it', async () => {
  const shadowed = await compile(
    'noise(scaleX: audio(band: audioBand.low)).write(o0)\nlet audio = 0.5\nsolid(color: #203040, alpha: audio).write(o1)',
  )
  const control = await compile('noise(scaleX: audio(band: audioBand.low)).write(o0)')
  assert.deepEqual(view(shadowed).scaleX, view(control).scaleX)
  assert.equal(view(shadowed).alpha, 0.5)
})

// Shadowing a member path's root (`audioBand`) must not retarget the band.
test('let audioBand does not change audio(band:) resolution', async () => {
  const shadowed = await compile('let audioBand = 0.25\nnoise(scaleX: audio(band: audioBand.low)).write(o0)')
  const control = await compile('noise(scaleX: audio(band: audioBand.low)).write(o0)')
  assert.deepEqual(view(shadowed), view(control))
  assert.equal(shadowed.passes[0].uniforms.scaleX.band, control.passes[0].uniforms.scaleX.band)
})

// Both shadowed names in one argument list, each read as a value and each
// builtin still resolving.
test('both lets are readable inside the opposite builtin call', async () => {
  const shadowed = await compile(
    'let audio = 0.25\nlet midi = 0.5\n'
    + 'noise(scaleX: audio(band: audioBand.low, min: midi), scaleY: midi(channel: 1, min: audio)).write(o0)',
  )
  const control = await compile(
    'noise(scaleX: audio(band: audioBand.low, min: 0.5), scaleY: midi(channel: 1, min: 0.25)).write(o0)',
  )
  assert.deepEqual(view(shadowed), view(control))
  assert.equal(shadowed.passes[0].uniforms.scaleX.min, 0.5)
  assert.equal(shadowed.passes[0].uniforms.scaleY.min, 0.25)
})

// A `part` body is another scope: a shadowing let inside it, or beside the
// `use()`, must not break the builtin call there either.
for (const { name, prelude } of [
  { name: 'inside the part body', prelude: '' },
  { name: 'beside the part', prelude: 'let audio = 0.5\n' },
]) {
  test(`let audio ${name} leaves audio() intact`, async () => {
    const inner = name === 'inside the part body' ? 'let audio = 0.5\n' : ''
    const graph = await compile(
      `${prelude}part p { ${inner}noise(scaleX: audio(band: audioBand.low)) }\nuse(p).write(o0)`,
    )
    assert.deepEqual(passKeys(graph), ['synth.noise', null])
    assert.equal(graph.passes[0].uniforms.scaleX.type, 'Audio')
    assert.equal(graph.passes[0].uniforms.scaleX.band, 0)
  })
}

// --- line-ending equivariance ---------------------------------------------

// The shadowing analysis is line-break agnostic: the same program with CRLF
// or lone CR endings must resolve to the same meaning as the LF source.
for (const { name, eol } of [{ name: 'CRLF', eol: '\r\n' }, { name: 'CR', eol: '\r' }]) {
  test(`shadowed program compiles the same with ${name} line endings`, async () => {
    const body = 'let audio = 0.5\nlet midi = 0.5\n'
      + 'noise(_seed: 9, scaleX: audio(band: audioBand.low), scaleY: midi(channel: 1)).write(o0)'
    const lf = await compile(body)
    const converted = await compileProgram(
      `search synth, filter\nseed 7\n${body}\nrender(o0)`.replaceAll('\n', eol),
    )
    assert.deepEqual(view(converted), view(lf))
    assert.deepEqual(passKeys(converted), passKeys(lf))
  })

  test(`a boundary _seed refusal keeps S012 with ${name} line endings`, async () => {
    const source = 'search synth, filter\nseed 7\nlet audio = 0.5\n'
      + 'noise(_seed: 4294967295 + 1, scaleX: audio(band: audioBand.low)).write(o0)\nrender(o0)'
    const errors = await diagnosticsOf(compileProgram(source.replaceAll('\n', eol)))
    assert.deepEqual(errors.map((d) => d.code), ['S012'])
  })

  test(`the accepted top _seed stamps the same with ${name} line endings`, async () => {
    const body = 'let audio = 0.5\n'
      + 'noise(_seed: 4294967295 + 0, scaleX: audio(band: audioBand.low)).write(o0)'
    const lf = await compile(body)
    const converted = await compileProgram(
      `search synth, filter\nseed 7\n${body}\nrender(o0)`.replaceAll('\n', eol),
    )
    assert.equal(converted.passes[0].uniforms.seed, lf.passes[0].uniforms.seed)
    assert.equal(converted.passes[0].uniforms.scaleX.type, 'Audio')
  })
}

// --- boundary: thresholds exactly at the accepted seed range ----------------

// An expression that lands on the top of the range is accepted and stamps the
// same seed as the bare literal, so neither end is off by one.
for (const { expr, literal } of [
  { expr: '4294967295 + 0', literal: '4294967295' },
  { expr: '4294967295 - 0', literal: '4294967295' },
  { expr: '1 * 4294967295 + 0', literal: '4294967295' },
  { expr: '2147483647 * 2 + 1', literal: '4294967295' },
  { expr: '4294967296 - 2', literal: '4294967294' },
]) {
  test(`_seed: ${expr} stamps the ${literal} seed, shadowed or not`, async () => {
    const shadow = 'let audio = 0.5\nlet midi = 0.5\n'
    const literalSeed = (await compile(`noise(_seed: ${literal}).write(o0)`)).passes[0].uniforms.seed
    const computed = await compile(`noise(_seed: ${expr}).write(o0)`)
    const shadowed = await compile(
      `${shadow}noise(_seed: ${expr}, scaleX: audio(band: audioBand.low)).write(o0)`,
    )
    assert.equal(computed.passes[0].uniforms.seed, literalSeed)
    assert.equal(shadowed.passes[0].uniforms.seed, literalSeed)
    assert.equal(shadowed.passes[0].uniforms.scaleX.type, 'Audio')
  })
}

// A result of exactly 2**32 is one past the range and is refused rather than
// wrapped back to 0.
test('_seed: 2147483648 * 2 is S012, shadowed or not', async () => {
  await refuses('noise(_seed: 2147483648 * 2).write(o0)', 'S012', /must be a whole number/)
  await refuses(
    'let audio = 0.5\nnoise(_seed: 2147483648 * 2).write(o0)',
    'S012',
    /must be a whole number/,
  )
})

// A non-literal _seed is refused as a non-literal whether it is a bare name or
// a descriptor, and a binding of that same name does not change the refusal.
for (const { label, value } of [
  { label: 'the bare name audio', value: 'audio' },
  { label: 'the audio() descriptor', value: 'audio(band: audioBand.low)' },
]) {
  test(`_seed: ${label} is S012, shadowed or not`, async () => {
    await refuses(`noise(_seed: ${value}).write(o0)`, 'S012', /must be a whole number/)
    await refuses(`let audio = 9\nnoise(_seed: ${value}).write(o0)`, 'S012', /must be a whole number/)
  })
}

// --- argument bounds: flagged descriptors stay flagged ----------------------

// An out-of-range argument is still accepted as a flagged descriptor, and the
// shadowing let changes nothing about the flagging or the resolved fields.
for (const { label, body, shadow } of [
  { label: 'audio(band: 5)', body: 'noise(scaleX: audio(band: 5)).write(o0)', shadow: 'let audio = 0.5\n' },
  { label: 'audio(band: -1)', body: 'noise(scaleX: audio(band: -1)).write(o0)', shadow: 'let audioBand = 0.25\n' },
  { label: 'midi(channel: 0)', body: 'noise(scaleX: midi(channel: 0)).write(o0)', shadow: 'let midi = 0.5\n' },
  { label: 'midi(channel: 17)', body: 'noise(scaleX: midi(channel: 17)).write(o0)', shadow: 'let midi = 0.5\n' },
]) {
  test(`${label} stays a flagged descriptor, shadowed or not`, async () => {
    const plain = await compile(body)
    const shadowed = await compile(shadow + body)
    assert.equal(plain.passes[0].uniforms.scaleX._invalid, true)
    assert.deepEqual(view(shadowed), view(plain))
  })
}

// The inclusive maxima are valid, so the accepted edges and the flagged ones
// above are genuinely different cases.
test('audio(band: 4) and midi(channel: 16) are the accepted maxima', async () => {
  const band = (await compile('noise(scaleX: audio(band: 4)).write(o0)')).passes[0].uniforms.scaleX
  const channel = (await compile('noise(scaleX: midi(channel: 16)).write(o0)')).passes[0].uniforms.scaleX
  assert.equal(band.band, 4)
  assert.ok(!band._invalid)
  assert.equal(channel.channel, 16)
  assert.ok(!channel._invalid)
  const shadowed = await compile(
    'let audio = 0.5\nlet midi = 0.5\n'
    + 'noise(scaleX: audio(band: 4), scaleY: midi(channel: 16)).write(o0)',
  )
  assert.deepEqual(strip(shadowed.passes[0].uniforms.scaleX), strip(band))
  assert.deepEqual(strip(shadowed.passes[0].uniforms.scaleY), strip(channel))
})

// --- malformed source: same thrown error, never a crash --------------------

// A parse error thrown from a malformed program keeps its class and message
// once the source location is normalized away, binding or not.
const parseFailure = async (body) => {
  try {
    await compile(body)
  } catch (error) {
    return {
      name: error.constructor.name,
      message: String(error.message).replace(/ at line \d+ col \d+$/, ''),
    }
  }
  assert.fail('expected the program to be refused')
}

for (const builtin of ['audio', 'midi']) {
  test(`an unterminated call fails the same way beside let ${builtin}`, async () => {
    const plain = await parseFailure('noise(scaleX: 1.write(o0)')
    assert.equal(plain.name, 'SyntaxError')
    assert.deepEqual(await parseFailure(`let ${builtin} = 0.5\nnoise(scaleX: 1.write(o0)`), plain)
  })
}

// --- declaration spelling and read order -----------------------------------

// The shadow is recognized however the declaration is spelled, and the builtin
// call beside it still resolves.
for (const { label, decl } of [
  { label: 'tab-separated', decl: 'let\taudio\t=\t0.5' },
  { label: 'trailed by a comment', decl: 'let audio = 0.5 // note' },
  { label: 'closed by a semicolon', decl: 'let audio = 0.5;' },
]) {
  test(`a ${label} let audio still leaves audio() intact`, async () => {
    const graph = await compile(
      `${decl}\nnoise(scaleX: audio(band: audioBand.low)).write(o0)\n`
      + 'solid(color: #203040, alpha: audio).write(o1)',
    )
    assert.deepEqual(passKeys(graph), ['synth.noise', null, 'synth.solid', null])
    assert.equal(graph.passes[0].uniforms.scaleX.type, 'Audio')
    assert.equal(view(graph).alpha, 0.5)
  })
}

// Each read takes the binding in force at that point: 0.1 before the
// redeclaration, 0.9 after it.
test('reads around a redeclared let audio see the binding in force', async () => {
  const graph = await compile(
    'let audio = 0.1\nsolid(color: #203040, alpha: audio).write(o0)\n'
    + 'let audio = 0.9\nsolid(color: #203040, alpha: audio).write(o1)',
  )
  const alphas = graph.passes
    .filter((pass) => pass.effectKey === 'synth.solid')
    .map((pass) => pass.uniforms.alpha)
  assert.deepEqual(alphas, [0.1, 0.9])
})

// --- argument boundary matrix: flagged edges stay flagged -------------------

// A fractional or out-of-range argument is accepted as a flagged descriptor,
// and a shadowing let changes neither the flag nor the resolved fields. The
// inclusive maxima (band 4, channel 32, midi channel 16) are not flagged, so
// the flagged rows below are genuinely different cases.
for (const { label, args, invalid } of [
  { label: 'audio(band: 1.5)', args: 'audio(band: 1.5)', invalid: true },
  { label: 'audio(band: -0)', args: 'audio(band: -0)', invalid: false },
  { label: 'audio(band: 4, channel: 32)', args: 'audio(band: 4, channel: 32)', invalid: false },
  { label: 'audio(band: 4, channel: 33)', args: 'audio(band: 4, channel: 33)', invalid: true },
  { label: 'audio(band: 4, channel: 0)', args: 'audio(band: 4, channel: 0)', invalid: true },
  { label: 'midi(channel: 1.5)', args: 'midi(channel: 1.5)', invalid: true },
  { label: 'midi(channel: 16)', args: 'midi(channel: 16)', invalid: false },
]) {
  test(`${label} keeps its flag beside let audio and let midi`, async () => {
    const body = `noise(scaleX: ${args}).write(o0)`
    const plain = await compile(body)
    const shadowed = await compile(`let audio = 0.5\nlet midi = 0.5\n${body}`)
    assert.equal(Boolean(plain.passes[0].uniforms.scaleX._invalid), invalid)
    assert.deepEqual(view(shadowed), view(plain))
  })
}

// The shadowed binding is a real number, so it can supply the band itself; the
// range check still applies to whatever value it carries.
for (const { value, invalid } of [
  { value: 2, invalid: false },
  { value: 4, invalid: false },
  { value: 5, invalid: true },
]) {
  test(`let audio = ${value} used as audio(band: audio) is ${invalid ? 'flagged' : 'accepted'}`, async () => {
    const graph = await compile(`let audio = ${value}\nnoise(scaleX: audio(band: audio)).write(o0)`)
    const descriptor = graph.passes[0].uniforms.scaleX
    assert.equal(descriptor.type, 'Audio')
    assert.equal(Boolean(descriptor._invalid), invalid)
    if (!invalid) assert.equal(descriptor.band, value)
  })
}

// `audioBand` alone is not a band member path, so it resolves to a flagged
// descriptor; the shadowing let of the same root does not change that.
test('audio(band: audioBand) without a member is flagged, shadowed or not', async () => {
  const plain = await compile('noise(scaleX: audio(band: audioBand)).write(o0)')
  const shadowed = await compile('let audio = 0.5\nnoise(scaleX: audio(band: audioBand)).write(o0)')
  assert.equal(plain.passes[0].uniforms.scaleX._invalid, true)
  assert.equal(plain.passes[0].uniforms.scaleX.band, undefined)
  assert.deepEqual(view(shadowed), view(plain))
})

// --- min/max range shapes ---------------------------------------------------

// min above the unit ceiling clamps to 1 and is not refused. With the default
// max of 1 the pair collapses to a constant; with a lower explicit max it
// survives inverted. The shadowing let changes neither outcome.
for (const { args, max } of [
  { args: 'audio(band: 0, min: 5)', max: 1 },
  { args: 'audio(band: 0, min: 5, max: 0.5)', max: 0.5 },
]) {
  test(`${args} clamps min to 1 and keeps max ${max}, shadowed or not`, async () => {
    const plain = await compile(`noise(scaleX: ${args}).write(o0)`)
    const descriptor = plain.passes[0].uniforms.scaleX
    assert.equal(descriptor.min, 1)
    assert.equal(descriptor.max, max)
    assert.deepEqual(
      view(await compile(`let audio = 0.5\nnoise(scaleX: ${args}).write(o0)`)),
      view(plain),
    )
  })
}

// midi() takes min/max verbatim, so an inverted pair survives untouched rather
// than being clamped the way audio() is.
test('midi(min: 0.9, max: 0.1) is kept verbatim, shadowed or not', async () => {
  const plain = await compile('noise(scaleX: midi(channel: 1, min: 0.9, max: 0.1)).write(o0)')
  const descriptor = plain.passes[0].uniforms.scaleX
  assert.equal(descriptor.min, 0.9)
  assert.equal(descriptor.max, 0.1)
  assert.deepEqual(
    view(await compile('let midi = 0.5\nnoise(scaleX: midi(channel: 1, min: 0.9, max: 0.1)).write(o0)')),
    view(plain),
  )
})

// --- malformed bindings and arguments --------------------------------------

// A null or undefined value is refused at the declaration, before the builtin
// call is reached, and both shadowed names report independently.
for (const { decl, name, args } of [
  { decl: 'let audio = null', name: 'audio', args: 'audio(band: 0)' },
  { decl: 'let midi = undefined', name: 'midi', args: 'midi(channel: 1)' },
]) {
  test(`${decl} is S004 and still leaves ${name}() available`, async () => {
    const errors = await diagnosticsOf(
      compile(`${decl}\nnoise(scaleX: ${args}).write(o0)`),
    )
    assert.deepEqual(errors.map((d) => d.code), ['S004'])
    assert.match(errors[0].message, new RegExp(`'${name}'`))
    const control = await compile(`noise(scaleX: ${args}).write(o0)`)
    assert.equal(control.passes[0].uniforms.scaleX.type, name === 'audio' ? 'Audio' : 'Midi')
  })
}

test('both null bindings report S004 in declaration order', async () => {
  const errors = await diagnosticsOf(
    compile(
      'let audio = null\nlet midi = null\n'
      + 'noise(scaleX: audio(band: 0), scaleY: midi(channel: 1)).write(o0)',
    ),
  )
  assert.deepEqual(errors.map((d) => d.code), ['S004', 'S004'])
  assert.match(errors[0].message, /'audio'/)
  assert.match(errors[1].message, /'midi'/)
})

// A self-referential binding is an automation cycle, not a silent identity
// binding for the builtin call that shares its name.
test('let audio = audio is an S001 cycle, not a builtin alias', async () => {
  const errors = await diagnosticsOf(compile('let audio = audio\nnoise(scaleX: audio).write(o0)'))
  assert.deepEqual(errors.map((d) => d.code), ['S001'])
  assert.match(errors[0].message, /cycle/i)
})

// A random call inside an effect held by a let is its own S013 refusal, worded
// apart from the literal-only _seed message, for either shadowed name.
for (const { name, call, args } of [
  { name: 'audio', call: 'randInt(1, 5)', args: 'audio(band: audioBand.low)' },
  { name: 'midi', call: 'pick(1, 5)', args: 'midi(channel: 1)' },
]) {
  test(`let ${name} holding an effect with ${call} is S013`, async () => {
    const errors = await diagnosticsOf(
      compile(`let ${name} = noise(octaves: ${call})\nnoise(scaleX: ${args}).write(o0)`),
    )
    assert.deepEqual(errors.map((d) => d.code), ['S013'])
    assert.match(errors[0].message, /held by a let/)
    assert.match(errors[0].message, new RegExp(`'${name}'`))
  })
}

// The selected-device requirements are grammar-level refusals: same class and
// message beside the shadowing let, with the source location normalized away.
for (const { label, args, pattern } of [
  { label: 'id without a name', args: 'audio(band: 0, id: "p")', pattern: /requires readable 'name'/ },
  { label: 'name without a channel', args: 'audio(band: 0, name: "P")', pattern: /requires both 'name' and 'channel'/ },
]) {
  test(`audio() ${label} fails the same way beside let audio`, async () => {
    const plain = await parseFailure(`noise(scaleX: ${args}).write(o0)`)
    assert.equal(plain.name, 'SyntaxError')
    assert.match(plain.message, pattern)
    assert.deepEqual(await parseFailure(`let audio = 0.5\nnoise(scaleX: ${args}).write(o0)`), plain)
  })
}

// A string channel is a compiler refusal with its own code and wording, and
// the shadowing let of either name does not change it.
for (const { args, name } of [
  { args: 'audio(band: 0, channel: "L")', name: 'audio' },
  { args: 'midi(channel: "L")', name: 'midi' },
]) {
  test(`a string channel in ${name}() is S001, shadowed or not`, async () => {
    const pattern = new RegExp(`String literal not allowed for ${name}\\(\\) channel`)
    for (const decl of ['', `let ${name} = 0.5\n`]) {
      const errors = await diagnosticsOf(compile(`${decl}noise(scaleX: ${args}).write(o0)`))
      assert.deepEqual(errors.map((d) => d.code), ['S001'])
      assert.match(errors[0].message, pattern)
    }
  })
}

// A literal far past 2**32 is refused as S012 rather than being rounded into
// range, with or without the shadowing lets in scope.
test('a 30-digit _seed literal is S012, shadowed or not', async () => {
  const huge = '123456789012345678901234567890'
  await refuses(`noise(_seed: ${huge}).write(o0)`, 'S012', /must be a whole number/)
  await refuses(
    `let audio = 0.5\nlet midi = 0.5\nnoise(_seed: ${huge}, scaleX: audio(band: 0)).write(o0)`,
    'S012',
    /must be a whole number/,
  )
})
