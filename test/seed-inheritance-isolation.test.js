import assert from 'node:assert/strict'
import { test } from 'node:test'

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

const compile = (body, seed = 7) =>
  compileProgram(`search synth, filter\nseed ${seed}\n${body}\nrender(o0)`)

// The draw columns that a seeded element resolves from inherited randomness.
const draws = (graph) => graph.passes
  .filter((pass) => pass.effectKey)
  .map((pass) => ({
    op: pass.effectKey,
    seed: pass.uniforms.seed,
    octaves: pass.uniforms.octaves,
    type: pass.uniforms.type,
    scaleX: pass.uniforms.scaleX,
    radiusX: pass.uniforms.radiusX,
    // `speed` carries a default value, but it becomes its own random draw as
    // soon as a sibling authors `speed: randInt(...)`, so the extra-draw test
    // below needs it in the compared row.
    speed: pass.uniforms.speed,
  }))

// noise() with three random draws, no authored seed.
const unit = 'noise(octaves: randInt(1, 8), type: randInt(1, 4), scaleX: randInt(1, 100))'
const siblings = (lines) => lines.map((line, i) => `${line}.write(o${i})`).join('\n')

// --- program-level `seed N` inheritance -------------------------------------

test('`seed N` inherits into every effect and each sibling draws its own values', async () => {
  const graph = await compile(siblings([unit, unit, unit]))
  const rows = draws(graph)
  assert.deepEqual(rows.map((r) => r.seed), [8, 22, 61])
  assert.deepEqual(rows.map((r) => r.op), ['synth.noise', 'synth.noise', 'synth.noise'])
  // Siblings must not silently share one draw set.
  assert.equal(new Set(rows.map((r) => JSON.stringify(r))).size, 3)
  for (const row of rows) {
    assert.ok(Number.isInteger(row.seed) && row.seed >= 1 && row.seed <= 100, `seed ${row.seed}`)
    assert.ok(row.octaves >= 1 && row.octaves <= 8, `octaves ${row.octaves}`)
    assert.ok(row.type >= 1 && row.type <= 4, `type ${row.type}`)
    assert.ok(row.scaleX >= 1 && row.scaleX <= 100, `scaleX ${row.scaleX}`)
  }
})

test('a different program seed changes inherited draws, in a fresh scope', async () => {
  const at = async (seed) => draws(await compile(siblings([unit, unit, unit]), seed))
  const seven = await at(7)
  const zero = await at(0)
  const ninetyNine = await at(99)
  assert.deepEqual(seven.map((r) => r.seed), [8, 22, 61])
  assert.deepEqual(zero.map((r) => r.seed), [88, 82, 60])
  assert.deepEqual(ninetyNine.map((r) => r.seed), [68, 28, 89])
  for (const rows of [zero, ninetyNine]) {
    for (const row of rows) {
      assert.ok(row.octaves >= 1 && row.octaves <= 8)
      assert.ok(row.type >= 1 && row.type <= 4)
    }
  }
})

test('without a `seed` directive the program still draws deterministically', async () => {
  const graph = await compileProgram(`search synth\n${unit}.write(o0)\n${unit}.write(o1)\nrender(o0)`)
  const rows = draws(graph)
  assert.equal(rows.length, 2)
  assert.notDeepEqual(rows[0], rows[1])
})

// --- sibling `_seed: K` local override isolation ----------------------------

const withOwnSeed = (k) =>
  `noise(_seed: ${k}, octaves: randInt(1, 8), type: randInt(1, 4), scaleX: randInt(1, 100))`

test('a sibling `_seed:` only re-seeds that sibling, never its neighbours', async () => {
  const base = draws(await compile(siblings([unit, unit, unit])))
  for (const pos of [0, 1, 2]) {
    const lines = [unit, unit, unit]
    lines[pos] = withOwnSeed(11)
    const rows = draws(await compile(siblings(lines)))
    assert.equal(rows.length, 3)
    // The whole local scope of that one sibling moved...
    assert.notDeepEqual(rows[pos], base[pos], `position ${pos} should re-seed`)
    // ...and every other sibling kept its exact deterministic draw values.
    for (const other of [0, 1, 2].filter((i) => i !== pos)) {
      assert.deepEqual(rows[other], base[other], `sibling ${other} of re-seeded ${pos}`)
    }
  }
})

test('a local `_seed:` overrides the inherited scope for that element only', async () => {
  const at = async (seed) => draws(await compile(siblings([withOwnSeed(11), unit, unit]), seed))
  const seven = (await at(7))[0]
  const ninetyNine = (await at(99))[0]
  assert.deepEqual(seven, ninetyNine)
  assert.equal(seven.seed, 69)
  assert.equal(seven.octaves, 2)
  assert.deepEqual(seven, { op: 'synth.noise', seed: 69, octaves: 2, type: 3, scaleX: 7, radiusX: undefined, speed: 25 })
  // The inherited siblings around it still track the program seed.
  const zero = draws(await compile(siblings([withOwnSeed(11), unit, unit]), 0))
  assert.deepEqual(zero.slice(1).map((r) => r.seed), [82, 60])
})

test('changing `_seed: K` to a new K leaves the other siblings untouched', async () => {
  const base = draws(await compile(siblings([unit, unit, unit])))
  const first = draws(await compile(siblings([withOwnSeed(11), unit, unit])))
  const second = draws(await compile(siblings([withOwnSeed(4242), unit, unit])))
  assert.notDeepEqual(first[0], second[0])
  assert.deepEqual(first.slice(1), base.slice(1))
  assert.deepEqual(second.slice(1), base.slice(1))
})

// --- adding draws, appending and inserting siblings ------------------------

// Literal octaves make each sibling identifiable across two compiles.
const tag = (octaves) => `noise(octaves: ${octaves}, scaleX: randInt(1, 100), type: randInt(1, 4))`
const named = (id, octaves) =>
  `noise(_id: "${id}", octaves: ${octaves}, scaleX: randInt(1, 100), type: randInt(1, 4))`

test('adding one more draw to a sibling does not disturb the others', async () => {
  const strip = ({ speed, ...rest }) => rest
  const base = draws(await compile(siblings([unit, unit, unit])))
  const wider = 'noise(octaves: randInt(1, 8), type: randInt(1, 4), scaleX: randInt(1, 100), speed: randInt(-100, 100))'
  // The widened sibling keeps every draw it already had, then draws one more.
  const alone = draws(await compile(siblings([wider])))
  const { speed, ...prior } = alone[0]
  assert.deepEqual(prior, strip(base[0]))
  // The extra `speed:` draw really is random, not the 25 default it would hold
  // with no `speed:` argument, and it lands inside the authored range.
  assert.equal(base[0].speed, 25)
  assert.notEqual(speed, 25)
  assert.ok(Number.isInteger(speed) && speed >= -100 && speed <= 100, `speed ${speed}`)
  // ...and neither neighbour moves.
  const rows = draws(await compile(siblings([wider, unit, unit])))
  assert.deepEqual(rows.slice(1), base.slice(1))
  const middle = draws(await compile(siblings([unit, wider, unit])))
  assert.deepEqual([middle[0], middle[2]], [base[0], base[2]])
  assert.ok(Number.isInteger(middle[1].speed) && middle[1].speed !== 25, 'extra draw is live mid-program too')
})

test('appending a whole new sibling leaves earlier siblings untouched', async () => {
  const three = draws(await compile(siblings([unit, unit, unit])))
  const four = draws(await compile(siblings([unit, unit, unit, unit])))
  assert.deepEqual(four.slice(0, 3), three)
  assert.equal(new Set(four.map((r) => JSON.stringify(r))).size, 4)
})

test('anonymous siblings are occurrence-keyed, so prepending renumbers them', async () => {
  // Documented behaviour, not isolation: an unnamed element is keyed by its
  // occurrence slot, so a sibling placed before it takes over its slot and its
  // drawn values, and each later sibling slides one slot down.
  const base = draws(await compile(siblings([tag(2), tag(3), tag(4)])))
  assert.deepEqual(base.map((r) => [r.octaves, r.seed]), [[2, 8], [3, 22], [4, 61]])
  const prepended = draws(await compile(siblings([tag(5), tag(2), tag(3), tag(4)])))
  assert.deepEqual(prepended.map((r) => [r.octaves, r.seed]), [[5, 8], [2, 22], [3, 61], [4, 33]])
})

test('inserting an anonymous sibling mid-program renumbers every later sibling', async () => {
  const base = draws(await compile(siblings([tag(2), tag(3), tag(4)])))
  const inserted = draws(await compile(siblings([tag(2), tag(5), tag(3), tag(4)])))
  // Slots 0 and 1 keep their values; the two original siblings that now sit in
  // slots 2 and 3 inherit those slots' draws instead of their own.
  assert.deepEqual(inserted.map((r) => [r.octaves, r.seed]), [[2, 8], [5, 22], [3, 61], [4, 33]])
  assert.notDeepEqual(inserted.slice(2).map((r) => r.seed), base.slice(1).map((r) => r.seed))
})

test('`_id:`-keyed siblings keep their draws when a sibling is prepended or inserted', async () => {
  const base = draws(await compile(siblings([named('a', 2), named('b', 3), named('c', 4)])))
  assert.deepEqual(base.map((r) => [r.octaves, r.seed]), [[2, 6], [3, 46], [4, 88]])
  const prepended = draws(await compile(siblings([named('x', 5), named('a', 2), named('b', 3), named('c', 4)])))
  assert.deepEqual(prepended.map((r) => r.octaves), [5, 2, 3, 4])
  assert.deepEqual(prepended.slice(1), base)
  const middle = draws(await compile(siblings([named('a', 2), named('x', 5), named('b', 3), named('c', 4)])))
  assert.deepEqual([middle[0], middle[2], middle[3]], base)
  assert.equal(middle[1].seed, 28)
})

test('a `_seed:` sibling holds its draws at any position, whatever the slot does', async () => {
  const pinned = (k, octaves) =>
    `noise(_seed: ${k}, octaves: ${octaves}, type: randInt(1, 4), scaleX: randInt(1, 100))`
  const base = draws(await compile(siblings([pinned(11, 2), pinned(12, 3)])))
  assert.deepEqual(base.map((r) => [r.seed, r.octaves]), [[69, 2], [79, 3]])
  // Prepending and mid-insertion move the siblings to new occurrence slots...
  const prepended = draws(await compile(siblings([pinned(13, 5), pinned(11, 2), pinned(12, 3)])))
  const middle = draws(await compile(siblings([pinned(11, 2), pinned(13, 5), pinned(12, 3)])))
  // ...but `_seed:`-pinned siblings are unaffected by the slot they land in.
  assert.deepEqual(prepended.slice(1), base)
  assert.deepEqual([middle[0], middle[2]], base)
  assert.deepEqual(prepended[0], middle[1])
  assert.equal(prepended[0].seed, 20)
})

test('a `_seed:` sibling inserted among `_id:`-keyed siblings only re-seeds itself', async () => {
  const base = draws(await compile(siblings([named('a', 2), named('b', 3), named('c', 4)])))
  const rows = draws(await compile(siblings([
    named('a', 2), 'noise(_id: "y", _seed: 11, octaves: 5)', named('b', 3), named('c', 4),
  ])))
  assert.equal(rows[1].seed, 69)
  assert.deepEqual([rows[0], rows[2], rows[3]], base)
  const onB = draws(await compile(siblings([
    named('a', 2),
    'noise(_id: "b", _seed: 11, octaves: 3, scaleX: randInt(1, 100), type: randInt(1, 4))',
    named('c', 4),
  ])))
  assert.deepEqual([onB[1].seed, onB[1].octaves], [69, 3])
  assert.deepEqual([onB[0], onB[2]], [base[0], base[2]])
})

// --- chains and parts keep the same isolation ------------------------------

test('multi-step chains keep per-chain draws and isolate a sibling `_seed:`', async () => {
  const chain = 'noise(octaves: randInt(1, 8)).blur(radiusX: randInt(1, 50), radiusY: randInt(1, 50))'
  const base = draws(await compile(siblings([chain, chain])))
  assert.deepEqual(base.map((r) => [r.op, r.seed]), [
    ['synth.noise', 8], ['filter.blur', 8], ['filter.blur', 8],
    ['synth.noise', 22], ['filter.blur', 22], ['filter.blur', 22],
  ])
  const rows = draws(await compile(siblings([
    'noise(_seed: 11, octaves: randInt(1, 8)).blur(radiusX: randInt(1, 50), radiusY: randInt(1, 50))',
    chain,
  ])))
  assert.deepEqual(rows.slice(3), base.slice(3))
  assert.deepEqual(rows.slice(0, 3).map((r) => r.seed), [69, 69, 69])
})

test('part uses keep sibling isolation, including `use(p, _seed: K)`', async () => {
  const prelude = 'part p { noise(octaves: randInt(1, 8), type: randInt(1, 4)) }'
  const base = draws(await compile(`${prelude}\n${siblings(['use(p)', 'use(p)', 'use(p)'])}`))
  assert.equal(new Set(base.map((r) => r.seed)).size, 3)
  const rows = draws(await compile(`${prelude}\n${siblings(['use(p)', 'use(p, _seed: 5)', 'use(p)'])}`))
  assert.equal(rows[1].seed, 67)
  assert.deepEqual([rows[0], rows[2]], [base[0], base[2]])
})

// --- repeatability and zero `_seed` leakage --------------------------------

test('repeated compiles of the same program are identical', async () => {
  const body = siblings([unit, withOwnSeed(11), unit])
  const first = draws(await compile(body))
  const second = draws(await compile(body))
  const third = draws(await compile(body))
  assert.deepEqual(second, first)
  assert.deepEqual(third, first)
})

test('program seed inheritance and sibling draws are stable across compiles too', async () => {
  const chain = 'noise(octaves: randInt(1, 8)).blur(radiusX: randInt(1, 50))'
  const once = draws(await compile(siblings([chain, unit, chain]), 99))
  const twice = draws(await compile(siblings([chain, unit, chain]), 99))
  assert.deepEqual(twice, once)
  // Re-seeding one sibling of the chain program stays stable as well.
  const body = siblings([chain, 'noise(_seed: 4, octaves: 3)', chain])
  assert.deepEqual(draws(await compile(body)), draws(await compile(body)))
})

test('`_seed` never leaks into uniforms, specs, shaders or step state', async () => {
  const bodies = [
    siblings([unit, withOwnSeed(11), unit]),
    siblings(['noise(_seed: 5, octaves: 2).blur(_seed: 6, radiusX: 3)', unit]),
    'part p { noise(_seed: 2, octaves: randInt(1, 8)) }\nuse(p).write(o0)\nuse(p, _seed: 9).write(o1)',
  ]
  for (const body of bodies) {
    const graph = await compile(body)
    for (const pass of graph.passes) {
      assert.equal(Object.hasOwn(pass.uniforms, '_seed'), false, `${pass.id} uniforms`)
      if (pass.uniformSpecs) {
        assert.equal(Object.hasOwn(pass.uniformSpecs, '_seed'), false, `${pass.id} uniformSpecs`)
      }
    }
    assert.equal(/_seed/.test(JSON.stringify(graph.passes)), false)
    assert.equal(/_seed/.test(JSON.stringify(graph.shaders ?? {})), false)
    assert.equal(/_seed/.test(JSON.stringify(graph.allocations ?? [])), false)
    assert.equal(/_seed/.test(JSON.stringify(graph.textures ?? [])), false)
    assert.equal(/_seed/.test(JSON.stringify(graph.stepStateKeys ?? {})), false)
    assert.equal(/_seed/.test(JSON.stringify(graph.sceneIR ?? {})), false)
    // Generated programs mention `_seed` only through the `nm_seed_u32` WGSL/GLSL
    // helper, which every seeded shader emits whether or not the source used
    // `_seed:`; strip it and no directive text may survive.
    for (const [key, program] of Object.entries(graph.programs ?? {})) {
      for (const [field, value] of Object.entries(program)) {
        if (typeof value !== 'string') continue
        assert.equal(value.split('nm_seed_u32').join('').includes('_seed'), false, `${key}.${field}`)
      }
    }
  }
})

test('`_seed` is consumed as a directive, leaving `seed` as the only seed uniform', async () => {
  const graph = await compile(siblings([withOwnSeed(11)]))
  const noise = graph.passes.find((pass) => pass.effectKey === 'synth.noise')
  assert.deepEqual(
    Object.keys(noise.uniformSpecs).filter((key) => /seed/.test(key)),
    ['seed'],
  )
  assert.equal(noise.uniforms.seed, 69)
  // `_seed:` is registered as a compiler directive, not an effect param: typing
  // it is accepted, while any other unknown argument is a hard S001 error.
  await assert.rejects(
    compile(siblings(['noise(_seedTypo: 11, octaves: 2)'])),
    (error) => error.code === 'ERR_COMPILATION_FAILED'
      && error.diagnostics.some((d) => d.code === 'S001' && /_seedTypo/.test(d.message)),
  )
})
