import assert from 'node:assert/strict'
import { test } from 'node:test'

// Real registry boot: the same DOM shim the other 2.x compiler tests install
// before pulling in the engine, so registerAllEffects() runs against the
// shipped browser globals.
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

const compile = (body) => compileProgram(`search synth\nseed 7\n${body}\nrender(o0)`)

const noiseSeeds = (graph) => graph.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.uniforms.seed)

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
}

// --- valid integer literals: clean compile, deterministic seeded draws ------

test('_seed: 0 compiles and stamps the whole-number seed 0', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 0).write(o0)')), [86])
})

test('_seed: 9 compiles and stamps the whole-number seed 9', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9).write(o0)')), [92])
})

test('_seed: 9 also accepts an integral spelling (9.000)', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9.000).write(o0)')), [92])
})

test('the stamped seed is deterministic across repeated compiles', async () => {
  const first = noiseSeeds(await compile('noise(_seed: 9).write(o0)'))
  const second = noiseSeeds(await compile('noise(_seed: 9).write(o0)'))
  assert.deepEqual(first, [92])
  assert.deepEqual(second, first)
})

test('a stamped seed restarts keys, so the next element returns to seed 7', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9).noise().write(o0)')), [92, 22])
})

test('_seed: 4294967295 (the top of the range) is accepted', async () => {
  const seeds = noiseSeeds(await compile('noise(_seed: 4294967295).write(o0)'))
  assert.equal(seeds.length, 1)
  assert.ok(Number.isInteger(seeds[0]) && seeds[0] >= 0 && seeds[0] <= 4294967295)
})

// A valid literal _seed must also drive the rest of that element's random draws,
// not just the stamped seed uniform.
const noiseUniforms = async (body) => (await compile(body)).passes
  .find((pass) => pass.effectKey === 'synth.noise').uniforms

test('a literal _seed deterministically seeds the random draws of that element', async () => {
  const draw = 'noise(_seed: 9, octaves: randInt(1, 8), type: randInt(1, 4)).write(o0)'
  const first = await noiseUniforms(draw)
  const second = await noiseUniforms(draw)
  assert.deepEqual({ octaves: second.octaves, type: second.type }, { octaves: first.octaves, type: first.type })
  assert.ok(Number.isInteger(first.octaves) && first.octaves >= 1 && first.octaves <= 8)
  assert.ok(Number.isInteger(first.type) && first.type >= 1 && first.type <= 4)
})

test('different literal _seeds produce different draw sequences', async () => {
  const shape = 'noise(_seed: 0, octaves: randInt(1, 8), type: randInt(1, 4)).write(o0)'
  const zero = await noiseUniforms(shape)
  const nine = await noiseUniforms(shape.replace('_seed: 0', '_seed: 9'))
  assert.deepEqual(noiseSeeds(await compile(shape)), [86])
  assert.deepEqual(noiseSeeds(await compile(shape.replace('_seed: 0', '_seed: 9'))), [92])
  assert.notDeepEqual([zero.octaves, zero.type], [nine.octaves, nine.type])
})

// --- non-integer literals: S012 -------------------------------------------

for (const bad of ['1.5', '-1', '-1.5', '4294967296', '1/0']) {
  test(`_seed: ${bad} is refused as S012`, async () => {
    await refuses(`noise(_seed: ${bad}).write(o0)`, 'S012', /_seed must be a whole number from 0 to 4294967295/)
  })
}

test('_seed: 1.5 reports the offending value, not just the element', async () => {
  const errors = await diagnosticsOf(compile('noise(_seed: 1.5).write(o0)'))
  assert.match(errors[0].message, /'1\.5'/)
  assert.equal(errors[0].location.line, 3)
})

// --- non-number arguments: S012, no random call involved -------------------

test('_seed: randFloat(0, 1) is a non-integer expression and is refused as S012', async () => {
  await refuses('noise(_seed: randFloat(0, 1)).write(o0)', 'S012')
})

test('_seed: 0/0 (NaN) is refused as S012', async () => {
  await refuses('noise(_seed: 0/0).write(o0)', 'S012')
})

// --- let-bound identifiers: _seed stays literal-only -----------------------

test('_seed bound to an integer let in the same program is refused as S012', async () => {
  await refuses('let s = 2\nnoise(_seed: s).write(o0)', 'S012', /_seed must be a whole number/)
})

test('_seed bound to a non-integer let is also refused as S012', async () => {
  await refuses('let s = 1.5\nnoise(_seed: s).write(o0)', 'S012', /_seed must be a whole number/)
})

test('the same let is readable by an ordinary argument (octaves: s)', async () => {
  const graph = await compile('let s = 3\nnoise(octaves: s).write(o0)')
  assert.equal(graph.passes.find((p) => p.effectKey === 'synth.noise').uniforms.octaves, 3)
})

// --- random integer calls that would feed _seed: S013 ---------------------

for (const call of ['randInt(1, 5)', 'pick(1, 2, 3)', 'rand(0, 1)', 'chance(0.5)']) {
  test(`_seed: ${call} is refused as S013 (random call where a literal is required)`, async () => {
    await refuses(`noise(_seed: ${call}).write(o0)`, 'S013', /must be a literal/)
  })
}

// A random call hidden in arithmetic or a unary still counts as random, so the
// diagnostic stays S013 rather than degrading to the non-integer S012.
for (const nested of ['randInt(1, 5) + 1', '1.5 + randInt(1, 5)', '-randInt(1, 5)']) {
  test(`_seed: ${nested} is still refused as S013, not S012`, async () => {
    await refuses(`noise(_seed: ${nested}).write(o0)`, 'S013', /must be a literal/)
  })
}

test('non-random non-integer expressions stay S012 and never mention randomness', async () => {
  for (const expr of ['9 / 4', '3 * 0.5', 'randFloat(0, 1)']) {
    const errors = await diagnosticsOf(compile(`noise(_seed: ${expr}).write(o0)`))
    assert.deepEqual(errors.map((d) => d.code), ['S012'], `_seed: ${expr}`)
    assert.doesNotMatch(errors[0].message, /random/i)
  }
})

test('an integral expression such as 3 * 3 is accepted', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 3 * 3).write(o0)')), [92])
})

test('a random call is fine as an ordinary argument, and its draw is seeded', async () => {
  const graph = await compile('noise(octaves: randInt(1, 5)).write(o0)')
  const octaves = graph.passes.find((p) => p.effectKey === 'synth.noise').uniforms.octaves
  assert.ok(Number.isInteger(octaves) && octaves >= 1 && octaves <= 5)
})
