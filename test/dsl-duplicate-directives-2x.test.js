import assert from 'node:assert/strict'
import { test } from 'node:test'

globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis
globalThis.document ||= {
  body: { appendChild() {} },
  createElement: () => ({ appendChild() {}, getContext: () => null, setAttribute() {}, style: {} }),
  createElementNS: () => ({ style: {} }),
  head: { appendChild() {} },
}

const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js?duplicate-directives')
const { compileProgram } = await import('../src/runtime/engine.js')

const { compile, lex, parse } = core

// Parser rejections must be a plain SyntaxError carrying a diagnostic whose
// code/severity/stage/location the caller can act on -- never a crash.
function rejection(source, entryPoint) {
  try {
    entryPoint(source)
  } catch (error) {
    assert.equal(error.name, 'SyntaxError')
    assert.equal(error.diagnostic.severity, 'error')
    assert.equal(error.diagnostic.stage, 'parser')
    return error
  }
  assert.fail(`expected ${JSON.stringify(source)} to be refused`)
}

const entryPoints = [(src) => compile(src), (src) => parse(lex(src))]

// --- Duplicate top-level search directives ---------------------------------

test('duplicate search directive is refused with P004 at the second directive', () => {
  const source = 'search synth\nsearch filter\nnoise().write(o0)\nrender(o0)'
  for (const entryPoint of entryPoints) {
    const error = rejection(source, entryPoint)
    assert.equal(error.diagnostic.code, 'P004')
    assert.equal(error.message, 'Only one search directive is allowed per program at line 2 col 1')
    assert.deepEqual(error.diagnostic.location, { line: 2, column: 1 })
  }
})

test('duplicate search is refused even when the namespace repeats and a comment intervenes', () => {
  const cases = [
    ['search synth\nsearch synth\nnoise().write(o0)\nrender(o0)', 'Only one search directive is allowed per program at line 2 col 1', 2],
    ['search synth\n// why a second one\nsearch filter', 'Only one search directive is allowed per program at line 3 col 1', 3],
    ['search synth, filter\nsearch synth, filter', 'Only one search directive is allowed per program at line 2 col 1', 2],
  ]
  for (const [source, message, line] of cases) {
    for (const entryPoint of entryPoints) {
      const error = rejection(source, entryPoint)
      assert.equal(error.diagnostic.code, 'P004')
      assert.equal(error.message, message)
      assert.equal(error.diagnostic.location.line, line)
    }
  }
})

// The first search directive keeps its own scope: no second search can widen
// or replace it, because the program never gets past the parse.
test('a rejected duplicate search leaves namespace search order untouched', () => {
  assert.throws(() => parse(lex('search synth\nsearch filter')), /Only one search directive/)
  const accepted = parse(lex('search synth\nnoise().write(o0)\nrender(o0)'))
  assert.deepEqual(accepted.namespace.searchOrder, ['synth'])
})

// --- Duplicate top-level seed directives -----------------------------------

test('duplicate seed directive is refused with P011 at the second directive', () => {
  const cases = [
    ['search synth\nseed 7\nseed 9\nnoise().write(o0)\nrender(o0)', 'Only one seed directive is allowed per program at line 3 col 1', 3],
    ['search synth\nseed 7\nseed 7\nnoise().write(o0)\nrender(o0)', 'Only one seed directive is allowed per program at line 3 col 1', 3],
    ['search synth\nseed 1\n// second\nseed 2', 'Only one seed directive is allowed per program at line 4 col 1', 4],
    ['search synth\nseed 7 seed 9', 'Only one seed directive is allowed per program at line 2 col 8', 2],
  ]
  for (const [source, message, line] of cases) {
    for (const entryPoint of entryPoints) {
      const error = rejection(source, entryPoint)
      assert.equal(error.diagnostic.code, 'P011')
      assert.equal(error.message, message)
      assert.equal(error.diagnostic.location.line, line)
    }
  }
})

test('a single seed directive keeps its value deterministically', () => {
  const first = parse(lex('search synth\nseed 4294967295\nnoise().write(o0)\nrender(o0)'))
  const second = parse(lex('search synth\nseed 4294967295\nnoise().write(o0)\nrender(o0)'))
  assert.equal(first.seed.value, 4294967295)
  assert.deepEqual(first.seed.loc, second.seed.loc)
  assert.deepEqual(first.namespace.searchOrder, second.namespace.searchOrder)
})

// --- Duplicate render() calls ---------------------------------------------

// parseProgram consumes the first render() then requires end of input, so a
// second render() surfaces as P001 at its own line/column rather than the
// P005 'Duplicate render() directive' code. The behaviour is deterministic
// and never silently retargets the surface; this test pins the diagnostic.
test('duplicate render() is refused at the second call site, never silently retargeted', () => {
  const cases = [
    ['search synth\nnoise().write(o0)\nrender(o0)\nrender(o1)', 'Expected end of input at line 4 col 1', 4, 1],
    ['search synth\nnoise().write(o0)\nrender(o0) render(o1)', 'Expected end of input at line 3 col 12', 3, 12],
    ['search synth\nrender(o0)\nrender(o0)', 'Expected end of input at line 3 col 1', 3, 1],
  ]
  for (const [source, message, line, column] of cases) {
    for (const entryPoint of entryPoints) {
      const error = rejection(source, entryPoint)
      assert.equal(error.diagnostic.code, 'P001')
      assert.equal(error.message, message)
      assert.deepEqual(error.diagnostic.location, { line, column })
    }
  }
})

test('render() after chain statements sets the requested target', async () => {
  const graph = await compileProgram('search synth\nnoise().write(o0)\nnoise().write(o1)\nrender(o1)')
  assert.equal(graph.renderSurface, 'o1')
  assert.equal(parse(lex('search synth\nnoise().write(o0)\nrender(o1)')).render.name, 'o1')
})

// parseProgram breaks out of its main loop as soon as the first render() is
// consumed, then requires EOF. So the 'Duplicate render()' P005 branch inside
// consumeRender() is unreachable from source: a second render() always
// surfaces as P001 at its own token. Pin that (deterministic, no silent
// retarget) and keep the diagnostic shape uniform with the other directives.
test('a second render() reports P001 end-of-input, not an unreachable P005', () => {
  for (const entryPoint of entryPoints) {
    const error = rejection('search synth\nrender(o0)\nrender(o0)', entryPoint)
    assert.equal(error.diagnostic.code, 'P001')
    assert.notEqual(error.diagnostic.code, 'P005')
    assert.equal(error.message, 'Expected end of input at line 3 col 1')
  }
})

test('directives after chain statements are refused with their own codes', () => {
  const cases = [
    ['search synth\nnoise().write(o0)\nsearch filter\nrender(o0)', 'P004', "'search' directive must appear before other statements at line 3 col 1", 3],
    ['search synth\nnoise().write(o0)\nseed 7\nrender(o0)', 'P011', "'seed' directive must appear before other statements at line 3 col 1", 3],
    ['search synth\nnoise().write(o0)\ngamut p3', 'P012', "'gamut' directive must appear before other statements at line 3 col 1", 3],
    ['search synth\nnoise().write(o0)\nmigration 2', 'P013', "'migration' directive must appear before other statements at line 3 col 1", 3],
    ['search synth\nnoise().write(o0)\nshaders 1.0', 'P014', "'shaders' directive must appear before other statements at line 3 col 1", 3],
  ]
  for (const [source, code, message, line] of cases) {
    for (const entryPoint of entryPoints) {
      const error = rejection(source, entryPoint)
      assert.equal(error.diagnostic.code, code)
      assert.equal(error.message, message)
      assert.equal(error.diagnostic.location.line, line)
    }
  }
})

test('seed placed before the search directive is refused with P011', () => {
  for (const entryPoint of entryPoints) {
    const error = rejection('seed 7\nsearch synth\nnoise().write(o0)\nrender(o0)', entryPoint)
    assert.equal(error.diagnostic.code, 'P011')
    assert.equal(error.message, "'seed' directive must follow the search directive at line 1 col 1")
  }
})

test('statements after render() are refused rather than dropped', () => {
  for (const entryPoint of entryPoints) {
    const error = rejection('search synth\nnoise().write(o0)\nrender(o0)\nnoise().write(o1)', entryPoint)
    assert.equal(error.diagnostic.code, 'P001')
    assert.equal(error.message, 'Expected end of input at line 4 col 1')
  }
})

// --- Engine parity ---------------------------------------------------------

test('engine surfaces the same diagnostics as the parser for every duplicate case', async () => {
  const cases = [
    ['search synth\nsearch filter', 'P004', 'Only one search directive is allowed per program at line 2 col 1'],
    ['search synth\nseed 7\nseed 9', 'P011', 'Only one seed directive is allowed per program at line 3 col 1'],
    ['search synth\nrender(o0)\nrender(o1)', 'P001', 'Expected end of input at line 3 col 1'],
  ]
  for (const [source, code, message] of cases) {
    await assert.rejects(compileProgram(source), (error) => {
      assert.equal(error.name, 'SyntaxError')
      assert.equal(error.message, message)
      assert.equal(error.diagnostic.code, code)
      return true
    })
  }
})
