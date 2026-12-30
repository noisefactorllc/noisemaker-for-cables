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

// --- Repetition: a binding is read the same way every time ------------------

// The same numeric let read by two dot calls in one chain must yield the same
// uniform twice; a first-call-only resolution would leave the second read
// unexpanded or would leak the let name into the chain.
test('one numeric let named like an effect feeds every call in the same chain', async () => {
  const shadowed = await compile(
    'let blur = 3\nnoise().blur(radiusX: blur).blur(radiusX: blur).write(o0)',
  )
  const control = await compile('noise().blur(radiusX: 3).blur(radiusX: 3).write(o0)')
  assert.deepEqual(view(shadowed), view(control))
  assert.deepEqual(effectKeys(shadowed), [
    'synth.noise', 'filter.blur', 'filter.blur', 'filter.blur', 'filter.blur', null,
  ])
  assert.deepEqual(
    shadowed.passes.filter((p) => p.effectKey === 'filter.blur').map((p) => p.uniforms.radiusX),
    [3, 3, 3, 3],
  )
})

// Two invocations of one bound effect in a single chain expand twice and keep
// distinct pass outputs, so the expansion does not alias one temp surface.
test('a bound effect invoked twice in one chain expands into independent passes', async () => {
  const bound = await compile('let t = blur(radiusX: 9)\nnoise().t().t().write(o0)')
  const control = await compile('noise().blur(radiusX: 9).blur(radiusX: 9).write(o0)')
  assert.deepEqual(view(bound), view(control))
  assert.equal(bound.passes.length, 6)
  const outputs = bound.passes
    .filter((p) => p.effectKey === 'filter.blur')
    .map((p) => Object.values(p.outputs ?? {}).join(','))
  assert.equal(new Set(outputs).size, outputs.length, `outputs repeat: ${outputs.join(' | ')}`)
  assert.ok(outputs.some((name) => name.includes('__blurTemp')), 'expected blur temp surfaces')
})

// Reusing a bound effect across statements draws a fresh occurrence each time:
// the explicit `_seed` offsets land exactly where two direct calls put them, and
// the two passes get separate outputs rather than sharing one.
test('a bound effect reused across statements keeps per-call seed sequencing', async () => {
  const bound = await compile(
    'let t = noise(octaves: 6)\nt(_seed: 3).write(o0)\nt(_seed: 9).write(o1)',
  )
  const control = await compile(
    'noise(_seed: 3, octaves: 6).write(o0)\nnoise(_seed: 9, octaves: 6).write(o1)',
  )
  const seedsOf = (graph) => graph.passes
    .filter((p) => p.effectKey === 'synth.noise')
    .map((p) => p.uniforms.seed)
  assert.deepEqual(seedsOf(bound), seedsOf(control))
  assert.equal(seedsOf(bound).length, 2)
  assert.notEqual(seedsOf(bound)[0], seedsOf(bound)[1], 'expected two distinct occurrences')
  assert.deepEqual(
    bound.passes.map((p) => Object.values(p.outputs ?? {})[0] ?? null),
    ['node_0_out', 'global_o0', 'node_2_out', 'global_o1'],
  )
})

// --- Boundaries of the binding: redeclaration, order, scope, literal kind ---

// Re-declaring the name as a number makes the later binding the value; the
// earlier effect binding must not survive and silently expand at the call.
test('redeclaring an effect binding as a number leaves the call unresolved', async () => {
  const errors = await diagnosticsOf(
    compile('let t = blur(radiusX: 9)\nlet t = 0.5\nnoise().t(radiusX: 2).write(o0)'),
  )
  assert.deepEqual(errors.map((d) => d.code), ['S001'])
  assert.match(errors[0].message, /Unknown effect: 't'/)
})

// One program, two directions: a head call above the `let` still reaches the
// catalog effect, while a value read above the `let` is a forward reference.
test('effect resolution ignores a later let, but value reads do not', async () => {
  const call = await compile('noise(octaves: 4).write(o0)\nlet noise = 0.5')
  assert.deepEqual(effectKeys(call), ['synth.noise', null])
  assert.equal(call.passes[0].uniforms.octaves, 4)

  const read = await diagnosticsOf(
    compile('solid(color: #203040, alpha: noise).write(o0)\nlet noise = 0.5'),
  )
  assert.deepEqual(read.map((d) => d.code), ['S003'])
  assert.match(read[0].message, /Variable used before assignment: 'noise'/)
})

// Part-local lets are the same rule in a nested scope: a numeric let named like
// a filter, and a part-local effect binding, both resolve without shadowing.
test('part-local lets follow the same shadowing rule as top-level lets', async () => {
  const numeric = await compile(
    'part p { let blur = 0.25\nnoise().blur(radiusX: 3) }\nuse(p).write(o0)',
  )
  assert.deepEqual(effectKeys(numeric), ['synth.noise', 'filter.blur', 'filter.blur', null])
  assert.equal(numeric.passes[1].uniforms.radiusX, 3)

  const bound = await compile('part p { let t = blur(radiusX: 3)\nnoise().t() }\nuse(p).write(o0)')
  assert.deepEqual(view(bound), view(numeric))
})

// Non-numeric literals are values too; the effect keeps its own default and the
// literal never reaches a uniform slot it does not fit.
test('string and boolean lets named after a catalog effect do not shadow it', async () => {
  for (const literal of ['"wide"', 'true']) {
    const graph = await compile(`let blur = ${literal}\nnoise().blur(radiusX: 3).write(o0)`)
    assert.deepEqual(
      effectKeys(graph),
      ['synth.noise', 'filter.blur', 'filter.blur', null],
      `${literal}: unexpected chain`,
    )
    assert.equal(graph.passes[1].uniforms.radiusX, 3, `${literal}: expected the call-site value`)
  }
})

// Binding lookup is case-sensitive: `Noise` is an ordinary value, so the
// lowercase call still resolves to the effect and the value stays readable.
test('a let whose name differs only in case does not shadow the effect', async () => {
  const graph = await compile(
    'let Noise = 0.5\nnoise(octaves: 4).write(o0)\nsolid(color: #203040, alpha: Noise).write(o1)',
  )
  assert.deepEqual(effectKeys(graph), ['synth.noise', null, 'synth.solid', null])
  assert.equal(graph.passes[0].uniforms.octaves, 4)
  assert.equal(graph.passes[2].uniforms.alpha, 0.5)
})

// A call-site argument overrides the bound value; omitting it keeps the bound
// value, which for `blur()` is the effect default rather than nothing at all.
test('a call-site argument overrides a bound effect uniform and omission keeps it', async () => {
  const override = await compile('let t = blur(radiusX: 9)\nnoise().t(radiusX: 2).write(o0)')
  assert.deepEqual(view(override), view(await compile('noise().blur(radiusX: 2).write(o0)')))
  assert.equal(override.passes[1].uniforms.radiusX, 2)

  const kept = await compile('let t = blur()\nnoise().t().write(o0)')
  assert.equal(kept.passes[1].uniforms.radiusX, 5, 'expected the effect default to survive the let')
})

// A dot-invoked name with no catalog effect is refused even when a value of
// that name is in scope, so resolution never falls back to the let.
test('a dot call to an unknown name is refused even when a let of that name exists', async () => {
  const errors = await diagnosticsOf(compile('let zz = 0.5\nnoise().zz(radiusX: 2).write(o0)'))
  assert.deepEqual(errors.map((d) => d.code), ['S001'])
  assert.match(errors[0].message, /Unknown effect: 'zz'/)
})

// --- Boundaries of the binding, continued -----------------------------------

// The initializer runs before the binding exists, so `let noise = noise(...)`
// names the effect and not itself. A self-binding that resolved to the let
// would either recurse or leave the head call unresolved.
test('a let whose own initializer calls its name binds the effect, not itself', async () => {
  const selfBound = await compile('let noise = noise(octaves: 4)\nnoise().write(o0)')
  const control = await compile('noise(octaves: 4).write(o0)')
  assert.deepEqual(view(selfBound), view(control))
  assert.deepEqual(effectKeys(selfBound), ['synth.noise', null])
  assert.equal(selfBound.passes[0].uniforms.octaves, 4)
})

// The same name is a value inside that call's own argument list: the head call
// still reaches synth.noise, and `octaves: noise` reads 0.5 and clamps to the
// integer boundary rather than recursing into the effect.
test('a let named like a head call is readable inside that call argument list', async () => {
  const shadowed = await compile(
    'let noise = 0.5\nnoise(octaves: noise).write(o0)\nsolid(color: #203040, alpha: noise).write(o1)',
  )
  const control = await compile(
    'let v = 0.5\nnoise(octaves: v).write(o0)\nsolid(color: #203040, alpha: v).write(o1)',
  )
  assert.deepEqual(view(shadowed), view(control))
  assert.equal(shadowed.passes[0].uniforms.octaves, 1)
  assert.equal(shadowed.passes[2].uniforms.alpha, 0.5)
})

// An out-of-range argument declared on the bound effect is clamped by the same
// rule as a direct call: the expansion carries the clamped value, not 999.
test('a bound effect clamps an out-of-range declared argument like a direct call', async () => {
  const bound = await compile('let t = blur(radiusX: 999)\nnoise().t().write(o0)')
  const control = await compile('noise().blur(radiusX: 999).write(o0)')
  assert.deepEqual(view(bound), view(control))
  assert.equal(bound.passes[1].uniforms.radiusX, 50)
  assert.equal(bound.passes[2].uniforms.radiusX, 50)
})

// An unknown argument is still refused when it is declared on the let, so the
// expansion validates the bound call rather than replaying it blindly.
test('an unknown argument declared on a bound effect is still refused as S001', async () => {
  const errors = await diagnosticsOf(compile('let t = blur(bogus: 1)\nnoise().t().write(o0)'))
  assert.deepEqual(errors.map((d) => d.code), ['S001'])
  assert.match(errors[0].message, /Unknown argument 'bogus' for blur\(\)/)
})

// Redeclaration in the other direction: a value first, then an effect binding.
// The later effect binding is the live one and expands at the call site.
test('redeclaring a number binding as an effect lets the call expand', async () => {
  const graph = await compile('let t = 0.5\nlet t = blur(radiusX: 9)\nnoise().t().write(o0)')
  assert.deepEqual(view(graph), view(await compile('noise().blur(radiusX: 9).write(o0)')))
  assert.equal(graph.passes[1].uniforms.radiusX, 9)
})

// Only a binding whose whole value is one call expands. A binding of a chain
// stays a value, so invoking it is refused instead of silently replaying part
// of the chain or aliasing a temp surface.
test('a let bound to a chain is not invocable at the head or after a dot', async () => {
  const head = await diagnosticsOf(
    compile('let t = noise(octaves: 4).blur(radiusX: 2)\nt().write(o0)'),
  )
  assert.deepEqual(head.map((d) => d.code), ['S001', 'S005'])
  assert.match(head[0].message, /Unknown effect: 't'/)

  const dot = await diagnosticsOf(
    compile('let t = noise(octaves: 4).blur(radiusX: 2)\nsolid(color: #000000).t().write(o0)'),
  )
  assert.deepEqual(dot.map((d) => d.code), ['S001'])
  assert.match(dot[0].message, /Unknown effect: 't'/)
})

// A part-local effect binding is scoped to the part: the part body expands it,
// and the same name outside the part is unresolved rather than leaking out.
test('a part-local effect binding does not leak to the enclosing scope', async () => {
  const inside = await compile('part p { let t = blur(radiusX: 2)\nnoise().t() }\nuse(p).write(o0)')
  assert.equal(inside.passes[1].uniforms.radiusX, 2)

  const outside = await diagnosticsOf(
    compile('part p { let t = blur(radiusX: 2)\nnoise().t() }\nuse(p).write(o0)\nnoise().t().write(o1)'),
  )
  assert.deepEqual(outside.map((d) => d.code), ['S001'])
  assert.match(outside[0].message, /Unknown effect: 't'/)
})

// A part-local let shadows the top-level numeric let of the same name in both
// directions: the inner call sees the inner value, the outer call the outer.
test('a part-local numeric let shadows the top-level let of the same name', async () => {
  const graph = await compile(
    'let blur = 3\npart p { let blur = 7\nnoise().blur(radiusX: blur) }\nuse(p).write(o0)\nnoise().blur(radiusX: blur).write(o1)',
  )
  assert.deepEqual(effectKeys(graph), [
    'synth.noise', 'filter.blur', 'filter.blur', null,
    'synth.noise', 'filter.blur', 'filter.blur', null,
  ])
  assert.deepEqual(
    graph.passes.filter((p) => p.effectKey === 'filter.blur').map((p) => p.uniforms.radiusX),
    [7, 7, 3, 3],
  )
})
