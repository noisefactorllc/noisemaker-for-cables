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

const compile = (body) => compileProgram(`search synth, filter\n${body}\nrender(o0)`)

const effectKeys = (graph) => graph.passes.map((pass) => pass.effectKey ?? null)

// Whole-graph view: pass order, effect identity, and the uniform values that
// these programs actually set. Two graphs with equal views compiled the same
// chain, so a comparison against a control proves nothing was shadowed.
const view = (graph) => graph.passes.map((pass) => ({
  effectKey: pass.effectKey ?? null,
  octaves: pass.uniforms?.octaves ?? null,
  radiusX: pass.uniforms?.radiusX ?? null,
  alpha: pass.uniforms?.alpha ?? null,
  color: pass.uniforms?.color ?? null,
}))

const diagnosticsOf = async (promise) => {
  try {
    await promise
  } catch (error) {
    assert.equal(error.code, 'ERR_COMPILATION_FAILED')
    return error.diagnostics.filter((d) => d.severity === 'error')
  }
  assert.fail('expected the program to be refused')
}

// --- Non-effect lets named like catalog effects must not shadow the effect ---

// A numeric let named `noise` at the chain head still has to reach synth.noise,
// and the same binding still has to be readable as a number elsewhere.
test('numeric let named after a catalog effect does not shadow the head call', async () => {
  const shadowed = await compile(
    'let noise = 0.5\nnoise(octaves: 4).blur(radiusX: 3).write(o0)\nsolid(color: #203040, alpha: noise).write(o1)',
  )
  const control = await compile(
    'let v = 0.5\nnoise(octaves: 4).blur(radiusX: 3).write(o0)\nsolid(color: #203040, alpha: v).write(o1)',
  )
  assert.deepEqual(view(shadowed), view(control))
  assert.deepEqual(effectKeys(shadowed), [
    'synth.noise', 'filter.blur', 'filter.blur', null, 'synth.solid', null,
  ])
  assert.equal(shadowed.passes[0].uniforms.octaves, 4)
  assert.equal(shadowed.passes[1].uniforms.radiusX, 3)
  // Non-vacuity: the binding is live as a value, so it really is non-effect.
  assert.equal(shadowed.passes[4].uniforms.alpha, 0.5)
})

// `noise().blur(...)` after a numeric `let blur` keeps the catalog effect.
test('numeric let named after a dot-invoked catalog effect does not shadow it', async () => {
  const shadowed = await compile(
    'let blur = 0.25\nnoise().blur(radiusX: 3).write(o0)\nsolid(color: #203040, alpha: blur).write(o1)',
  )
  const control = await compile(
    'let v = 0.25\nnoise().blur(radiusX: 3).write(o0)\nsolid(color: #203040, alpha: v).write(o1)',
  )
  assert.deepEqual(view(shadowed), view(control))
  assert.deepEqual(effectKeys(shadowed), [
    'synth.noise', 'filter.blur', 'filter.blur', null, 'synth.solid', null,
  ])
  assert.equal(shadowed.passes[1].uniforms.radiusX, 3)
  assert.equal(shadowed.passes[4].uniforms.alpha, 0.25)
})

// A numeric let is still readable inside the matching effect's own argument
// list: `blur(radiusX: blur)` binds 3, it does not recurse into the effect.
test('numeric let named after a catalog effect is readable in its argument list', async () => {
  const graph = await compile('let blur = 3\nnoise().blur(radiusX: blur).write(o0)')
  assert.deepEqual(effectKeys(graph), ['synth.noise', 'filter.blur', 'filter.blur', null])
  assert.equal(graph.passes[1].uniforms.radiusX, 3)
  assert.equal(graph.passes[2].uniforms.radiusX, 3)
})

// A color let named `noise` must not shadow synth.noise at the head, and must
// still resolve to its color where a color is wanted.
test('color let named after a catalog effect does not shadow the head call', async () => {
  const graph = await compile(
    'let noise = #336699\nnoise(octaves: 4).write(o0)\nsolid(color: noise).write(o1)',
  )
  assert.deepEqual(effectKeys(graph), ['synth.noise', null, 'synth.solid', null])
  assert.equal(graph.passes[0].uniforms.octaves, 4)
  assert.deepEqual(graph.passes[2].uniforms.color, [0.2, 0.4, 0.6, 1])
})

// An array let named `blur` must not shadow the dot call, and must still carry
// its elements into a color slot. S002 is a warning here, not a refusal.
test('array let named after a catalog effect does not shadow the dot call', async () => {
  const graph = await compile(
    'let blur = [0.2, 0.4, 0.6]\nnoise().blur(radiusX: 3).write(o0)\nsolid(color: blur).write(o1)',
  )
  assert.deepEqual(effectKeys(graph), [
    'synth.noise', 'filter.blur', 'filter.blur', null, 'synth.solid', null,
  ])
  assert.equal(graph.passes[1].uniforms.radiusX, 3)
  assert.deepEqual(graph.passes[4].uniforms.color, [0.2, 0.4, 0.6])
})

// An osc let named `noise` must not shadow synth.noise at the head, and must
// still resolve to its oscillator where a number is wanted.
test('osc let named after a catalog effect does not shadow the head call', async () => {
  const graph = await compile(
    'let noise = osc(type: oscKind.sine, speed: 4)\nnoise(octaves: 4).write(o0)\nsolid(color: #203040, alpha: noise).write(o1)',
  )
  assert.deepEqual(effectKeys(graph), ['synth.noise', null, 'synth.solid', null])
  assert.equal(graph.passes[0].uniforms.octaves, 4)
  assert.equal(graph.passes[2].uniforms.alpha.type, 'Oscillator')
  assert.equal(graph.passes[2].uniforms.alpha.speed, 4)
})

// --- Effect-bound lets must resolve and expand the bound effect ------------

// Bound effect invoked at the chain head.
test('effect-bound let expands the bound effect at the chain head', async () => {
  const bound = await compile('let t = noise(octaves: 6)\nt().write(o0)')
  const control = await compile('noise(octaves: 6).write(o0)')
  assert.deepEqual(view(bound), view(control))
  assert.deepEqual(effectKeys(bound), ['synth.noise', null])
  assert.equal(bound.passes[0].uniforms.octaves, 6)
})

// Bound effect invoked after a dot, with its declared uniform preserved.
test('effect-bound let expands the bound effect when chained after a dot', async () => {
  const bound = await compile('let t = blur(radiusX: 9)\nnoise().t().write(o0)')
  const control = await compile('noise().blur(radiusX: 9).write(o0)')
  assert.deepEqual(view(bound), view(control))
  assert.deepEqual(effectKeys(bound), [
    'synth.noise', 'filter.blur', 'filter.blur', null,
  ])
  assert.equal(bound.passes[1].uniforms.radiusX, 9)
})

// Bound effect that is itself chained, then invoked at the head.
test('effect-bound let expands a bound chain at the head and after a dot', async () => {
  const head = await compile('let t = noise(octaves: 6)\nt().blur(radiusX: 4).write(o0)')
  assert.deepEqual(effectKeys(head), [
    'synth.noise', 'filter.blur', 'filter.blur', null,
  ])
  assert.equal(head.passes[0].uniforms.octaves, 6)
  assert.equal(head.passes[1].uniforms.radiusX, 4)

  const chained = await compile(
    'let t = noise(octaves: 6)\nsolid(color: #000000).t().write(o0)',
  )
  assert.deepEqual(effectKeys(chained), ['synth.solid', 'synth.noise', null])
  assert.equal(chained.passes[1].uniforms.octaves, 6)
})

// --- Non-vacuity guards: the effect resolution above is really happening ---

// A head call to a name the catalog does not know is refused, so the passing
// cases above are not passing because head calls are never resolved at all.
test('a head call to an unknown name is still refused as S001', async () => {
  const errors = await diagnosticsOf(compile('let zz = 0.5\nzz().write(o0)'))
  // S001 is the refusal that matters; an empty chain also trips S005 afterwards.
  const unknown = errors.filter((d) => d.code === 'S001')
  assert.equal(unknown.length, 1)
  assert.match(unknown[0].message, /Unknown effect: 'zz'/)
})

// A filter effect is not a starter, so head-position blur is refused whether
// or not it is spelled through a let. The starter head case above uses noise,
// which is the only form the grammar admits.
test('head-position filter calls are refused through a let exactly like a direct call', async () => {
  const direct = await diagnosticsOf(compile('blur(radiusX: 2).write(o0)'))
  const bound = await diagnosticsOf(compile('let t = blur(radiusX: 2)\nt().write(o0)'))
  assert.deepEqual(bound.map((d) => d.code), direct.map((d) => d.code))
  assert.ok(direct.every((d) => d.code === 'S005'))
})
