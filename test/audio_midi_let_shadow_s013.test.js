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
