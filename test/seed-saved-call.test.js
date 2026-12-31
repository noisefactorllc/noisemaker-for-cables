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

// Saved names hold a binding, not a frozen copy of the effect: the kit
// re-resolves the name where the call is rebound. So a bare alias (`let a =
// noise`, then `let d = a()`) draws seed 50 at the call site, and a copy taken
// before an outer rebind (`let c = a()` then `let a = noise()`, `let d = c`)
// calls a again through the `a` of that later line - seed 60, not the chain's
// original seed. Both graphs emit one synth.noise pass, so only the seed moves.
const bareAlias = 'search synth\nseed 7\nlet a = noise\nlet d = a()\nd().write(o0)\nrender(o0)'
const rebindCopy = [
  'search synth',
  'seed 7',
  'let a = noise().noise()',
  'let c = a()',
  'let a = noise()',
  'let d = c',
  'd().write(o0)',
  'render(o0)',
].join('\n')

const noiseSeeds = (compiled) => compiled.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.uniforms.seed)
const seededKeys = (compiled) => compiled.passes
  .filter((pass) => pass.uniforms?.seed !== undefined)
  .map((pass) => pass.effectKey)

test('a bare alias name resolves to the call-site seed 50', async () => {
  const compiled = await compileProgram(bareAlias)
  assert.deepEqual(noiseSeeds(compiled), [50])
  assert.deepEqual(seededKeys(compiled), ['synth.noise'])
})

test('a copied saved call re-resolves after an outer rebind and seeds 60', async () => {
  const compiled = await compileProgram(rebindCopy)
  assert.deepEqual(noiseSeeds(compiled), [60])
  assert.deepEqual(seededKeys(compiled), ['synth.noise'])
})

test('the alias and the rebound copy emit the same passes and differ only in seed', async () => {
  const bare = await compileProgram(bareAlias)
  const rebind = await compileProgram(rebindCopy)
  assert.deepEqual(bare.passes.map((p) => p.effectKey), rebind.passes.map((p) => p.effectKey))
  assert.notDeepEqual(noiseSeeds(bare), noiseSeeds(rebind))
})

// A chain is not a single effect, so calling a saved chain directly has no seed
// to resolve: the compiler rejects it as an unknown effect name (S001).
test('a direct call of a saved chain is refused with S001 for the chain name', async () => {
  for (const body of [
    'let a = noise().noise()\na().write(o0)\nrender(o0)',
    'let a = noise().noise()\nlet c = a()\nc().write(o0)\nrender(o0)',
  ]) {
    await assert.rejects(compileProgram(`search synth\nseed 7\n${body}`), (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      const hit = error.diagnostics.find((d) => d.code === 'S001'
        && d.message === "Unknown effect: 'a'")
      assert.ok(hit, `expected S001 for 'a', saw ${JSON.stringify(error.diagnostics)}`)
      return true
    })
  }
})

// --- edge cases -------------------------------------------------------------

// Seeds below are pinned to `seed 8` so each expectation is distinct from the
// `seed 7` numbers above. A resolved seed follows the effect a name holds, so
// two different names bound to one effect seed the same, and one name called
// twice keeps the seed it resolved the first time.
const seed8 = (body) => `search synth\nseed 8\n${body}`
const program = (...lines) => seed8(lines.join('\n'))

test('each call site of a shared alias resolves its own seed', async () => {
  const compiled = await compileProgram(seed8(
    'let a = noise\nlet d = a()\nlet e = a()\nd().write(o0)\ne().write(o1)\nrender(o1)'))
  assert.deepEqual(noiseSeeds(compiled), [78, 13])
})

test('repeating one saved call keeps its resolved seed', async () => {
  const compiled = await compileProgram(seed8(
    'let a = noise()\nlet c = a()\nc().write(o0)\nc().write(o1)\nrender(o1)'))
  assert.deepEqual(noiseSeeds(compiled), [33, 33])
})

test('two saved calls of the same origin keep distinct seeds', async () => {
  const compiled = await compileProgram(seed8(
    'let a = noise()\nlet c = a()\nlet e = a()\nc().write(o0)\ne().write(o1)\nrender(o1)'))
  assert.deepEqual(noiseSeeds(compiled), [33, 83])
})

// A copy is resolved from the name it reads, at the point that name is bound:
// rebinding `c` after `let d = c` moves nothing, while rebinding the origin `a`
// moves nothing either, because `c` already holds a saved effect.
test('a copy reads its name when the copy is bound, not when it is used', async () => {
  const base = await compileProgram(
    program('let a = noise()', 'let c = a()', 'let d = c', 'd().write(o0)', 'render(o0)'))
  const rebindBeforeBinding = await compileProgram(program(
    'let a = noise()', 'let c = a()', 'let c = noise()', 'let d = c', 'd().write(o0)', 'render(o0)'))
  const rebindAfterBinding = await compileProgram(program(
    'let a = noise()', 'let c = a()', 'let d = c', 'let c = noise()', 'd().write(o0)', 'render(o0)'))
  const originRebind = await compileProgram(program(
    'let a = noise()', 'let c = a()', 'let a = noise()', 'let d = c', 'd().write(o0)', 'render(o0)'))
  assert.deepEqual(noiseSeeds(base), [33])
  assert.deepEqual(noiseSeeds(rebindBeforeBinding), [78])
  assert.deepEqual(noiseSeeds(rebindAfterBinding), noiseSeeds(base))
  assert.deepEqual(noiseSeeds(originRebind), noiseSeeds(base))
})

test('a pinned _seed on the rebound name wins over the call-site seed', async () => {
  const compiled = await compileProgram('search synth\nseed 7\n'
    + 'let a = noise().noise()\nlet c = a()\nlet a = noise(_seed: 3)\nlet d = c\nd().write(o0)\nrender(o0)')
  assert.deepEqual(noiseSeeds(compiled), [93])
})

test('a saved call accepts the _seed range maximum', async () => {
  const max = await compileProgram('search synth\nseed 7\n'
    + 'let a = noise(_seed: 4294967295)\nlet d = a()\nd().write(o0)\nrender(o0)')
  assert.deepEqual(noiseSeeds(max), [17])
})

// A name bound to something that is not a single effect never resolves: the
// alias is used before it holds a value, and a saved chain has no seed.
test('saving a non-effect or a chain fails with the expected diagnostic', async () => {
  await assert.rejects(compileProgram(seed8('let a = blur\nlet d = a()\nd().write(o0)\nrender(o0)')),
    (error) => {
      const hit = error.diagnostics.find((d) => d.code === 'S003'
        && d.message === "Variable used before assignment: 'blur'")
      assert.ok(hit, `expected S003 for 'blur', saw ${JSON.stringify(error.diagnostics)}`)
      return true
    })

  for (const [body, name] of [
    ['let a = noise().noise()\nlet c = a\nlet d = c\nd().write(o0)\nrender(o0)', 'd'],
    ['let a = noise().noise()\nlet c = a\nc().write(o0)\nrender(o0)', 'c'],
  ]) {
    await assert.rejects(compileProgram(seed8(body)), (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      const hit = error.diagnostics.find((d) => d.code === 'S001'
        && d.message === `Unknown effect: '${name}'`)
      assert.ok(hit, `expected S001 for '${name}', saw ${JSON.stringify(error.diagnostics)}`)
      return true
    })
  }
})

test('a saved seed is stable across compiles and isolated between programs', async () => {
  const saved = seed8('let a = noise()\nlet c = a()\nlet d = c\nd().write(o0)\nrender(o0)')
  const first = await compileProgram(saved)
  const unrelated = await compileProgram(seed8('noise().write(o0)\nrender(o0)'))
  const second = await compileProgram(saved)
  assert.equal(first.diagnostics, undefined)
  assert.equal(second.diagnostics, undefined)
  assert.deepEqual(noiseSeeds(first), [33])
  assert.deepEqual(noiseSeeds(second), [33])
  assert.deepEqual(second.passes, first.passes)
  assert.equal(second.id, first.id)
  assert.notEqual(unrelated.id, first.id)
  assert.deepEqual(noiseSeeds(unrelated), [27])
})

test('a source that is not a program is refused before compiling', async () => {
  await assert.rejects(compileProgram(''), (error) => {
    assert.equal(error.code, undefined)
    assert.equal(error.diagnostics, undefined)
    assert.match(error.message, /Missing required 'search' directive/)
    return true
  })
  await assert.rejects(compileProgram(undefined), (error) => {
    assert.match(error.message, /source must be a string/)
    return true
  })
})

// --- copy chains, cycles and rebind order ------------------------------------

// Two levels of copying still resolve to the origin's saved seed. Rebinding the
// middle name before the copy is taken must move it, so the pair separates a
// compiler that re-resolves the copy from one that ignores the rebind.
test('copying twice keeps the origin seed, but rebinding the middle name moves it', async () => {
  const chain = (middle) => seed8([
    'let a = noise()', 'let c = a()', ...middle, 'let e = c', 'let d = e',
    'd().write(o0)', 'render(o0)',
  ].join('\n'))
  const plain = await compileProgram(chain([]))
  const rebound = await compileProgram(chain(['let c = noise()']))
  const originRebound = await compileProgram(chain(['let a = noise()']))
  assert.deepEqual(noiseSeeds(plain), [33])
  assert.deepEqual(noiseSeeds(rebound), [78])
  assert.deepEqual(noiseSeeds(originRebound), [33])
  assert.deepEqual(seededKeys(rebound), ['synth.noise'])
})

// The copy follows the rebound effect itself, so a pin on that effect reaches
// the copy - through two levels of `let e = c` / `let d = e` - and lands on the
// same seed as calling the pinned effect directly. Rebinding the origin instead
// of the middle name also reaches the copy: plain noise seeds 5 there, and the
// pinned rebind again seeds 93, so the copy is not frozen at the first bind.
test('a saved copy resolves the rebound effect, including a pin two copies deep', async () => {
  const rebound = (binding) => program(
    'let a = noise().noise()', 'let c = a()', binding, 'let e = c', 'let d = e',
    'd().write(o0)', 'render(o0)')
  const midPlain = await compileProgram(rebound('let c = noise()'))
  const midPinned = await compileProgram(rebound('let c = noise(_seed: 3)'))
  const originPlain = await compileProgram(rebound('let a = noise()'))
  const originPinned = await compileProgram(rebound('let a = noise(_seed: 3)'))
  const direct = await compileProgram(
    seed8('let a = noise(_seed: 3)\nlet d = a()\nd().write(o0)\nrender(o0)'))
  assert.deepEqual(noiseSeeds(midPlain), [77])
  assert.deepEqual(noiseSeeds(midPinned), [93])
  assert.deepEqual(noiseSeeds(originPlain), [5])
  assert.deepEqual(noiseSeeds(originPinned), [93])
  assert.deepEqual(noiseSeeds(midPinned), noiseSeeds(direct))
  assert.deepEqual(noiseSeeds(originPinned), noiseSeeds(direct))
  for (const compiled of [midPinned, originPinned]) {
    assert.deepEqual(seededKeys(compiled), ['synth.noise'])
  }
})

// Rebinding an already-saved name to something that is not a single effect is
// refused at compile time, even though the graph could have used the saved
// effect from before the rebind.
test('a saved copy under an origin rebound to a non-effect is refused', async () => {
  for (const body of [
    'let a = noise()\nlet c = a()\nlet a = blur\nlet d = c\nd().write(o0)\nrender(o0)',
    'let a = noise()\nlet c = a()\nlet a = blur\nlet e = c\nlet d = e\nd().write(o0)\nrender(o0)',
    'let a = noise()\nlet c = a()\nlet a = blur\nc().write(o0)\nrender(o0)',
  ]) {
    await assert.rejects(compileProgram(seed8(body)), (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      const hit = error.diagnostics.find((d) => d.code === 'S003'
        && d.message === "Variable used before assignment: 'blur'")
      assert.ok(hit, `expected S003 for 'blur', saw ${JSON.stringify(error.diagnostics)}`)
      return true
    })
  }
})

test('a self copy cycle is refused with an explicit diagnostic', async () => {
  for (const body of [
    'let a = noise()\nlet c = a()\nlet c = c\nc().write(o0)\nrender(o0)',
    'let c = c\nc().write(o0)\nrender(o0)',
  ]) {
    await assert.rejects(compileProgram(seed8(body)), (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      const hit = error.diagnostics.find((d) => d.code === 'S001'
        && d.message === 'Automation cycle detected: c -> c')
      assert.ok(hit, `expected the c -> c cycle diagnostic, saw ${JSON.stringify(error.diagnostics)}`)
      return true
    })
  }
})

// `let c = c()` is the call form of the same cycle: it is refused as an unknown
// effect name rather than reported as a cycle, so the diagnostic differs.
test('a self cycle written as a call is refused as an unknown effect', async () => {
  await assert.rejects(
    compileProgram(seed8('let c = c()\nc().write(o0)\nrender(o0)')),
    (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      const hit = error.diagnostics.find((d) => d.code === 'S001'
        && d.message === "Unknown effect: 'c'")
      assert.ok(hit, `expected S001 for 'c', saw ${JSON.stringify(error.diagnostics)}`)
      return true
    })
})

test('mutual and longer copy cycles terminate and keep the origin seed', async () => {
  const mutual = await compileProgram(
    seed8('let a = noise()\nlet c = a()\nlet e = c\nlet c = e\ne().write(o0)\nrender(o0)'))
  const threeWay = await compileProgram(program(
    'let a = noise()', 'let c = a()', 'let e = c', 'let c = e', 'let e = c', 'let f = c',
    'f().write(o0)', 'render(o0)'))
  for (const compiled of [mutual, threeWay]) {
    assert.deepEqual(noiseSeeds(compiled), [33])
    assert.deepEqual(seededKeys(compiled), ['synth.noise'])
  }
})

// A chain of bare aliases resolves where it is called: `let d = c()` reads the
// alias `c`, which holds `a`, which is the call site that gets a seed.
test('a chain of bare aliases resolves at the call site', async () => {
  const compiled = await compileProgram(
    seed8('let a = noise\nlet c = a\nlet d = c()\nd().write(o0)\nrender(o0)'))
  assert.deepEqual(noiseSeeds(compiled), [78])
})

test('a copy of a name assigned later in the program is refused', async () => {
  await assert.rejects(
    compileProgram(seed8('let c = a()\nlet a = noise()\nc().write(o0)\nrender(o0)')),
    (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      const hit = error.diagnostics.find((d) => d.code === 'S001'
        && d.message === "Unknown effect: 'a'")
      assert.ok(hit, `expected S001 for 'a', saw ${JSON.stringify(error.diagnostics)}`)
      return true
    })
})

// --- per-call seeds and their boundaries ------------------------------------

test('two pinned siblings of one name keep their own seeds', async () => {
  const compiled = await compileProgram(
    seed8('let a = noise()\nlet c = a(_seed: 11)\nlet d = a(_seed: 12)\n'
      + 'c().write(o0)\nd().write(o1)\nrender(o1)'))
  assert.deepEqual(noiseSeeds(compiled), [69, 79])
})

test('a call-site _seed on a bare alias wins over the program seed', async () => {
  const compiled = await compileProgram(
    seed8('let a = noise\nlet d = a(_seed: 5)\nd().write(o0)\nrender(o0)'))
  assert.deepEqual(noiseSeeds(compiled), [61])
})

const assertSeedError = async (seed, expectedSeeds) => {
  const bodies = expectedSeeds ?? [seed]
  await assert.rejects(
    compileProgram(`search synth\nseed 8\nlet a = noise(_seed: ${seed})\nlet d = a()\nd().write(o0)\nrender(o0)`),
    (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      const hit = error.diagnostics.find((d) => d.code === 'S012'
        && bodies.every((text) => d.message.includes(text)))
      assert.ok(hit, `expected S012 for ${seed}, saw ${JSON.stringify(error.diagnostics)}`)
      return true
    })
}

test('_seed endpoints are inclusive and out-of-range values are refused', async () => {
  const low = await compileProgram(
    'search synth\nseed 8\nlet a = noise(_seed: 0)\nlet d = a()\nd().write(o0)\nrender(o0)')
  assert.deepEqual(noiseSeeds(low), [86])
  for (const bad of [4294967296, -1, 1.5]) {
    await assertSeedError(bad, ['_seed must be a whole number from 0 to 4294967295', `'${bad}'`])
  }
})

test('_seed values that are not numbers are refused', async () => {
  await assertSeedError("'3'", ["_seed must be a whole number from 0 to 4294967295", "'3'"])
  await assertSeedError('NaN', ['_seed must be a whole number from 0 to 4294967295'])
})

test('the seed directive is rejected when duplicated or out of place', async () => {
  await assert.rejects(
    compileProgram('search synth\nseed 8\nseed 7\nnoise().write(o0)\nrender(o0)'),
    (error) => {
      assert.match(error.message, /Only one seed directive is allowed/)
      return true
    })
  await assert.rejects(
    compileProgram('seed 8\nnoise().write(o0)\nrender(o0)'),
    (error) => {
      assert.match(error.message, /must follow the search directive/)
      return true
    })
})
