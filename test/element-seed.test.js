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

// A per-element `_seed` replaces the `seed 7` directive for that element only:
// noise draws 92 instead of 8, and the next noise still draws 22.
const compile = (chain) => compileProgram(`search synth, mixer\nseed 7\n${chain}\nrender(o0)`)

const noiseSeeds = (graph) => graph.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.uniforms.seed)

test('a stamped element seed replaces the seed directive on that node', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9).write(o0)')), [92])
})

test('the next element in the chain returns to the derived seed', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9).noise().write(o0)')), [92, 22])
})

test('a stamped element seed survives the other keyword arguments', async () => {
  const graph = await compile('noise(_seed: 9, octaves: 3).write(o0)')
  assert.deepEqual(noiseSeeds(graph), [92])
  const noise = graph.passes.find((pass) => pass.effectKey === 'synth.noise')
  assert.equal(noise.uniforms.octaves, 3)
})

test('an authored seed parameter wins over the element seed', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(seed: 5, _seed: 9).write(o0)')), [5])
})

test('a stamped seed on an inline blend texture feeds the blend pass', async () => {
  const graph = await compile('noise().blendMode(blendTex: noise(_seed: 9)).write(o0)')
  assert.deepEqual(noiseSeeds(graph), [8, 92])

  const [base, texture] = graph.passes.filter((pass) => pass.effectKey === 'synth.noise')
  const blend = graph.passes.find((pass) => pass.effectKey === 'mixer.blendMode')
  assert.ok(blend, 'registered mixer.blendMode op must compile')
  // The chain node keeps the derived seed; only the labelled element restarts.
  assert.equal(base.uniforms.seed, 8)
  assert.equal(texture.uniforms.seed, 92)
  // The blend reads the stamped producer's output, and carries its seed.
  assert.equal(blend.inputs.tex, texture.outputs.fragColor)
  assert.equal(blend.inputs.inputTex, base.outputs.fragColor)
  assert.equal(blend.uniforms.seed, 92)
})

for (const bad of ['-1', '1.5']) {
  test(`_seed: ${bad} is refused as S012`, async () => {
    await assert.rejects(
      () => compile(`noise(_seed: ${bad}).write(o0)`),
      (error) => {
        assert.equal(error.code, 'ERR_COMPILATION_FAILED')
        const errors = error.diagnostics.filter((d) => d.severity === 'error')
        assert.deepEqual(errors.map((d) => d.code), ['S012'])
        assert.match(errors[0].message, /_seed must be a whole number/)
        return true
      },
    )
  })
}

// --- integer spellings: the stamp is a value, not a token ------------------

for (const spelling of ['9.0', '09']) {
  test(`_seed: ${spelling} is a whole number and stamps the same seed as 9`, async () => {
    assert.deepEqual(noiseSeeds(await compile(`noise(_seed: ${spelling}).write(o0)`)), [92])
  })
}

// --- malformed stamps: non-numeric literals are refused, not coerced ------

for (const bad of ['"9"', 'true']) {
  test(`_seed: ${bad} is refused as S012, not coerced to a number`, async () => {
    await assert.rejects(
      () => compile(`noise(_seed: ${bad}).write(o0)`),
      (error) => {
        assert.equal(error.code, 'ERR_COMPILATION_FAILED')
        const errors = error.diagnostics.filter((d) => d.severity === 'error')
        assert.deepEqual(errors.map((d) => d.code), ['S012'])
        assert.match(errors[0].message, /_seed must be a whole number/)
        assert.equal(errors[0].location.line, 3)
        return true
      },
    )
  })
}

test('two refused stamps in one chain are both reported, each at its own value', async () => {
  await assert.rejects(
    () => compile('noise(_seed: 1.5).noise(_seed: -2).write(o0)'),
    (error) => {
      const errors = error.diagnostics.filter((d) => d.severity === 'error')
      assert.deepEqual(errors.map((d) => d.code), ['S012', 'S012'])
      assert.deepEqual(errors.map((d) => d.location.line), [3, 3])
      assert.deepEqual(errors.map((d) => d.location.column), [14, 33])
      return true
    },
  )
})

// --- state edges: a refused stamp, a skipped element, a second surface ----

test('a refused stamp leaves the following compiles clean', async () => {
  await assert.rejects(() => compile('noise(_seed: 1.5).write(o0)'))
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9).write(o0)')), [92])
  assert.deepEqual(noiseSeeds(await compile('noise().noise().write(o0)')), [8, 22])
})

test('a stamp on a skipped element does not leak to the next element', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9, _skip: true).noise().write(o0)')), [22])
})

test('a stamp applies to its own element only, not to a second surface', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9).write(o0)\nnoise().write(o1)')), [92, 22])
})

// --- the ends of the accepted range, as an element stamp -------------------

test('the top of the range is a legal stamp and one past it is refused', async () => {
  const top = await compile('noise(_seed: 4294967295).write(o0)')
  assert.deepEqual(noiseSeeds(top), [17])
  assert.equal((await compile('noise(_seed: 4294967295.0).write(o0)')).passes[0].uniforms.seed, 17)

  for (const bad of ['4294967296', '4294967295.4']) {
    await assert.rejects(
      () => compile(`noise(_seed: ${bad}).write(o0)`),
      (error) => {
        const errors = error.diagnostics.filter((d) => d.severity === 'error')
        assert.deepEqual(errors.map((d) => d.code), ['S012'], bad)
        assert.ok(errors[0].message.includes(bad), bad)
        return true
      },
    )
  }
})

test('a stamped zero is a stamp, not a missing one', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 0).write(o0)')), [86])
  // -0 is the same integer as 0, so it must stamp the same seed rather than -0.
  const negativeZero = (await compile('noise(_seed: -0).write(o0)')).passes[0].uniforms.seed
  assert.equal(negativeZero, 86)
  assert.equal(Object.is(negativeZero, -0), false)
})

// --- other non-literal shapes are refused, not coerced --------------------

test('a parenthesised literal is still a literal, a call and an array are not', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: (9)).write(o0)')), [92])

  for (const bad of ['noise()', '[9]']) {
    await assert.rejects(
      () => compile(`noise(_seed: ${bad}).write(o0)`),
      (error) => {
        const errors = error.diagnostics.filter((d) => d.severity === 'error')
        assert.deepEqual(errors.map((d) => d.code), ['S012'], bad)
        assert.match(errors[0].message, /_seed must be a whole number/)
        assert.equal(errors[0].location.line, 3)
        assert.equal(errors[0].location.column, 14)
        return true
      },
    )
  }
})

// --- skipped elements and blends: where the stamp check still runs --------

test('_skip hides an element but does not excuse a malformed stamp', async () => {
  await assert.rejects(
    () => compile('noise(_seed: 1.5, _skip: true).write(o0)'),
    (error) => {
      const errors = error.diagnostics.filter((d) => d.severity === 'error')
      assert.deepEqual(errors.map((d) => d.code), ['S012'])
      assert.equal(errors[0].location.column, 14)
      return true
    },
  )
  // An explicit false is not a skip: the element stays and keeps its stamp.
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9, _skip: false).noise().write(o0)')), [92, 22])
})

test('a malformed stamp on an inline blend texture is reported at its own column', async () => {
  await assert.rejects(
    () => compile('noise().blendMode(blendTex: noise(_seed: 1.5)).write(o0)'),
    (error) => {
      const errors = error.diagnostics.filter((d) => d.severity === 'error')
      assert.deepEqual(errors.map((d) => d.code), ['S012'])
      assert.equal(errors[0].location.line, 3)
      assert.equal(errors[0].location.column, 42)
      return true
    },
  )
})

test('a stamp on the blend call covers the blend and its inline texture', async () => {
  const graph = await compile('noise().blendMode(blendTex: noise(), _seed: 9).write(o0)')
  const [base, texture] = graph.passes.filter((pass) => pass.effectKey === 'synth.noise')
  const blend = graph.passes.find((pass) => pass.effectKey === 'mixer.blendMode')
  assert.equal(base.uniforms.seed, 8)
  assert.equal(texture.uniforms.seed, 40)
  assert.equal(blend.uniforms.seed, 40)
  assert.equal(blend.inputs.tex, texture.outputs.fragColor)
  assert.equal(blend.inputs.inputTex, base.outputs.fragColor)
})

// --- a repeated keyword: the last written stamp is the one that counts ----

test('a repeated _seed keyword is resolved by the last value written', async () => {
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9, _seed: 3).write(o0)')), [93])
  assert.deepEqual(noiseSeeds(await compile('noise(_seed: 9, _seed: 9).write(o0)')), [92])

  // The trailing value is the one checked, and it is reported where it stands.
  await assert.rejects(
    () => compile('noise(_seed: 9, _seed: 1.5).write(o0)'),
    (error) => {
      const errors = error.diagnostics.filter((d) => d.severity === 'error')
      assert.deepEqual(errors.map((d) => d.code), ['S012'])
      assert.equal(errors[0].location.column, 24)
      return true
    },
  )
})
