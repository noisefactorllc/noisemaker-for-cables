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
