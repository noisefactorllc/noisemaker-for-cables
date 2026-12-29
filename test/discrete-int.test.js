import assert from 'node:assert/strict'
import { test } from 'node:test'

// Real registry boot: same DOM shim the 2.x emitter test uses before pulling in
// the engine, so registerAllEffects() runs against the shipped browser globals.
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

const DISCRETE_INT_LIMIT = 2 ** 24

test('noise octaves at the discrete-int boundary is refused as S016 before clamping, while the negative twin rounds then clamps', async () => {
  assert.equal(Math.round(16777215.5), DISCRETE_INT_LIMIT, 'positive half rounds onto the precision limit')
  assert.equal(Math.round(-16777215.5), -16777215, 'negative half rounds inside the precision limit')

  await assert.rejects(
    () => compileProgram('search synth\nnoise(octaves: 16777215.5).write(o0)\nrender(o0)'),
    (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      const errors = error.diagnostics.filter((d) => d.severity === 'error')
      assert.deepEqual(errors.map((d) => d.code), ['S016'])
      assert.match(errors[0].message, /octaves/)
      // Refused for precision, not reported as an out-of-range clamp.
      assert.equal(error.diagnostics.some((d) => d.code === 'S002'), false)
      return true
    },
  )

  const graph = await compileProgram('search synth\nnoise(octaves: -16777215.5).write(o0)\nrender(o0)')
  const noise = graph.passes.find((pass) => pass.effectKey === 'synth.noise')
  assert.ok(noise, 'registered synth.noise op must compile')
  assert.equal(noise.uniforms.octaves, 1)
  assert.equal(noise.uniformSpecs.octaves.min, 1)
  assert.equal(noise.uniformSpecs.octaves.max, 8)
})

// The precision limit is a property of rounding, not of the clamp range: every
// raw value whose round() lands on or beyond 2^24 is refused as S016, while its
// twin that rounds inside the limit is admitted and then clamped normally.
test('discrete-int S016 covers the whole |round(v)| >= 2^24 edge, not just the half value', async () => {
  const refusals = [
    ['16777215.5', 'positive half rounds onto the limit'],
    ['16777216', 'the limit itself is out of precision'],
    ['8388608 * 2', 'expressions evaluate before rounding'],
    ['-16777216', 'the negative limit is out of precision'],
    ['1/0', 'non-finite raw values are refused'],
    ['0/0', 'NaN raw values are refused'],
  ]
  for (const [value, label] of refusals) {
    await assert.rejects(
      () => compileProgram(`search synth\nnoise(octaves: ${value}).write(o0)\nrender(o0)`),
      (error) => {
        assert.equal(error.code, 'ERR_COMPILATION_FAILED', label)
        assert.deepEqual(
          error.diagnostics.filter((d) => d.severity === 'error').map((d) => d.code),
          ['S016'],
          `${label}: exactly one precision error, saw ${JSON.stringify(error.diagnostics)}`,
        )
        return true
      },
      `${label} (${value})`,
    )
  }

  // One raw value inside the limit is admitted and clamped to the declared max.
  const admitted = await compileProgram('search synth\nnoise(octaves: -16777216 + 1).write(o0)\nrender(o0)')
  const noise = admitted.passes.find((pass) => pass.effectKey === 'synth.noise')
  assert.ok(noise, 'a value that rounds inside the limit must compile')
  assert.equal(noise.uniforms.octaves, 1, '-16777215 rounds inside the limit, then clamps to min 1')
})

// S016 is per argument and independent of range clamping: a sibling clamping
// argument stays a warning instead of masking or duplicating the precision error.
test('S016 on one argument does not suppress the S002 clamp of a sibling argument', async () => {
  const rejectsWith = async (dsl) => {
    try {
      await compileProgram(dsl)
    } catch (error) {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      return error.diagnostics
    }
    return assert.fail('expected the out-of-precision argument to reject the program')
  }

  for (const args of ['octaves: 16777215.5, seed: 999', 'seed: 999, octaves: 16777215.5']) {
    const diagnostics = await rejectsWith(`search synth\nnoise(${args}).write(o0)\nrender(o0)`)
    assert.deepEqual(
      diagnostics.filter((d) => d.severity === 'error').map((d) => d.code),
      ['S016'],
      `${args}: one precision error`,
    )
    assert.deepEqual(
      diagnostics.filter((d) => d.code === 'S002').map((d) => d.severity),
      ['warning'],
      `${args}: the out-of-range sibling still reports a clamp warning`,
    )
  }
})
