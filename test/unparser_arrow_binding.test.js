import assert from 'node:assert/strict'
import { test } from 'node:test'

// The vendored Cables GL bundle touches DOM globals while it is imported.
globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: async () => {} }
globalThis.window ||= globalThis
globalThis.document ||= { createElement: () => ({ style: {}, appendChild() {}, setAttribute() {} }) }

const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js')
const { loadEngine } = await import('../src/runtime/engine.js')
await loadEngine()

// 2.x unparser API present in this port: `compile(source)` -> { plans,
// diagnostics, render, vars, searchNamespaces } and `parse(source)` plus
// `unparse(compiled, overrides?, options?)` -> DSL text. The parser keeps
// `() => expr` as a { type: 'Func', src } node; the compiler stores it on
// `step.args[key]._ast` (and `step.rawKwargs`), and `unparse` reads that `_ast`
// back through `formatValue3`/`formatLetExpr`. If that path is skipped the
// generic object fallback runs and the text degenerates to '[object Object]',
// which is what these tests pin down.
const HEAD = 'search synth, filter\n\n'
const source = (body) => `${HEAD}${body}\n\nrender(o0)`

// Every fixture below compiles without error and keeps its arrow binding.
const arrowPrograms = [
  'solid(alpha: () => 0.5).write(o0)',
  'solid(alpha: () => state.time).write(o0)',
  'solid(alpha: () => state.time > 0.5 ? 1 : 0).write(o0)',
  'solid(alpha: () => Math.sin(state.time) * 0.5 + 0.5).write(o0)',
  'solid(alpha: () => "a,b").write(o0)',
  'solid(alpha: () => (state.time + 0.1)).write(o0)',
  'solid(alpha: () => (1 + 2) * 3).write(o0)',
  'solid(alpha: () => vec2(0.1, 0.2).x).write(o0)',
  'solid(alpha: () => -0.5).write(o0)',
  'solid(alpha: () => state.frame % 2).write(o0)',
  'solid(alpha: () => 0.5, color: #ff0000).write(o0)',
  'solid(alpha: osc(min: () => 0.1, max: () => 0.9)).write(o0)',
  'solid(alpha: osc(speed: () => 0.25, type: tri)).write(o0)',
  'let f = () => 0.5; solid(alpha: f).write(o0)',
  'let f = () => state.time * 2; solid(alpha: f).write(o0)',
  'let t = state.time; let f = () => t; solid(alpha: f).write(o0)',
  'let g = () => 0.5\nsolid(alpha: g).write(o0)',
  'let f = () => 0.25; solid(alpha: osc(speed: f)).write(o0)',
  'noise(seed: () => 1).write(o0)',
  'solid(alpha: () => 0.5).write(o0)\nsolid(alpha: () => 0.7).write(o1)',
  'noise()\n  .adjust(brightness: () => 0.5, contrast: () => 1.2)\n  .write(o0)',
]

// A non-scalar arrow argument is coerced to a number by validation (S002
// warning), so for these only "nothing leaks, text re-parses" is guaranteed.
const coercedPrograms = [
  'solid(alpha: vec2(() => 0.5, 1)).write(o0)',
  'solid(alpha: [() => 0.5]).write(o0)',
]

const errorCodes = (compiled) => compiled.diagnostics.filter((d) => d.severity === 'error').map((d) => d.code)
const LEAKS = /\[object Object\]|undefined|NaN|Infinity/

// `loc` shifts when the emitter reformats, `rawKwargs` echoes source form (it
// drops an authored default), and `fn` is the compiled closure; none of them is
// part of the serialized AST. Everything else, including `args._ast`, is kept.
const shape = (compiled) =>
  JSON.stringify(
    {
      diagnostics: compiled.diagnostics.map((d) => ({ code: d.code, severity: d.severity })),
      plans: compiled.plans,
      render: compiled.render,
    },
    (key, value) => (key === 'loc' || key === 'rawKwargs' || key === 'fn' ? undefined : value)
  )

// Source text of every arrow-function node reachable in the compiled plans.
const funcSources = (value, found = []) => {
  if (!value || typeof value !== 'object') return found
  if (Array.isArray(value)) {
    for (const item of value) funcSources(item, found)
    return found
  }
  if (value.type === 'Func' && typeof value.src === 'string') found.push(value.src)
  for (const key of Object.keys(value)) {
    if (key === 'fn' || key === 'loc') continue
    funcSources(value[key], found)
  }
  return found
}

const parensBalanced = (text) => {
  let depth = 0
  for (const char of text) {
    if (char === '(') depth += 1
    else if (char === ')') depth -= 1
    if (depth < 0) return false
  }
  return depth === 0
}

test('port exposes compile/parse/unparse so the serializer path can be exercised', () => {
  assert.equal(typeof core.compile, 'function')
  assert.equal(typeof core.parse, 'function')
  assert.equal(typeof core.unparse, 'function')
})

test('effect-binding arrow functions keep their Func AST through compile', () => {
  for (const program of arrowPrograms) {
    const compiled = core.compile(source(program))
    assert.deepEqual(errorCodes(compiled), [], `fixture must compile cleanly: ${program}`)
    const plans = JSON.stringify(compiled.plans)
    assert.ok(!plans.includes('[object Object]'), `compiled plan leaked an object: ${program}`)
    const sources = funcSources(compiled.plans)
    assert.ok(sources.length > 0, `no Func node in the compiled plan: ${program}`)
    assert.ok(
      sources.every((src) => src.trim().length > 0),
      `Func node lost its source text: ${program}`
    )
  }
})

test('unparse emits valid DSL with no [object Object] for arrow effect bindings', () => {
  for (const program of arrowPrograms) {
    const compiled = core.compile(source(program))
    const out = core.unparse(compiled)
    assert.equal(typeof out, 'string')
    assert.ok(!LEAKS.test(out), `unparsed a leaked value for: ${program}\n${out}`)
    // Non-vacuity: every arrow the compiler saw must appear verbatim in the
    // text, so skipping the `_ast` path (generic object formatting) fails here.
    for (const src of funcSources(compiled.plans)) {
      assert.ok(out.includes(`() => ${src}`), `arrow ${JSON.stringify(src)} not serialized for: ${program}\n${out}`)
    }
    assert.match(out, /^search synth(?:, filter)?\n/, `missing search directive for: ${program}\n${out}`)
    assert.match(out, /\bwrite\(o\d\)/, `missing write target for: ${program}\n${out}`)
    assert.match(out, /\nrender\(o\d\)\n?$/, `missing render for: ${program}\n${out}`)
    assert.ok(parensBalanced(out), `unbalanced parens for: ${program}\n${out}`)
  }
})

test('reparsing unparsed DSL reproduces the same diagnostics and AST', () => {
  for (const program of arrowPrograms) {
    const first = core.compile(source(program))
    const text = core.unparse(first)
    const second = core.compile(text)
    assert.deepEqual(errorCodes(second), [], `round-trip introduced diagnostics for: ${program}\n${text}`)
    assert.equal(shape(second), shape(first), `round-trip mismatch for: ${program}\n${text}`)
    assert.deepEqual(funcSources(second.plans), funcSources(first.plans), `arrow binding lost on reparse: ${program}\n${text}`)
    assert.equal(core.unparse(second), text, `unparse is not idempotent for: ${program}\n${text}`)
  }
})

test('coerced arrow arguments still never serialize as [object Object]', () => {
  for (const program of coercedPrograms) {
    const first = core.compile(source(program))
    assert.ok(first.diagnostics.some((d) => d.code === 'S002'), `fixture must be coerced: ${program}`)
    const out = core.unparse(first)
    assert.ok(!LEAKS.test(out), `${program}\n${out}`)
    assert.deepEqual(errorCodes(core.compile(out)), [], `coerced round-trip must stay clean: ${program}\n${out}`)
  }
})
