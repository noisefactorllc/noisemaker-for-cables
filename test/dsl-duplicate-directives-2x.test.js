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

// --- Duplicate gamut / migration / shaders ---------------------------------

test('duplicate gamut, migration and shaders are refused with their own codes', () => {
  const cases = [
    ['search synth;gamut p3;gamut p3', 'P012', 'gamut', 1, 23],
    ['search synth\n  gamut p3\n  gamut p3', 'P012', 'gamut', 3, 3],
    ['search synth;migration 2;migration 3', 'P013', 'migration', 1, 26],
    ['search synth\n  migration 2\n  migration 3', 'P013', 'migration', 3, 3],
    ['search synth;shaders 1.0;shaders 1.0', 'P014', 'shaders', 1, 26],
    ['search synth\nshaders 1.0\n  shaders 1.0.1', 'P014', 'shaders', 3, 3],
  ]
  for (const [source, code, keyword, line, column] of cases) {
    for (const entryPoint of entryPoints) {
      const error = rejection(source, entryPoint)
      assert.equal(error.diagnostic.code, code)
      assert.equal(error.message, `Only one ${keyword} directive is allowed per program at line ${line} col ${column}`)
      assert.deepEqual(error.diagnostic.location, { line, column })
      assert.equal(source.slice(error.diagnostic.span.start, error.diagnostic.span.end), keyword)
    }
  }
})

test('the single gamut, migration and shaders directive keeps its value', () => {
  const program = compile('search synth\ngamut p3\nmigration 3\nshaders 1.0.353\nnoise().write(o0)\nrender(o0)')
  assert.equal(program.gamut, 'p3')
  assert.equal(program.migration, 3)
  assert.equal(program.shaders, '1.0.353')
})

// The duplicate check runs on the repeated keyword, before the repeated
// directive's own value is validated: an out-of-range seed or a value-less
// gamut/migration/shaders behind a duplicate is reported as the duplicate,
// not as a range or syntax error.
test('duplicate detection outranks the second directive value validation', () => {
  const cases = [
    ['search synth\nseed 1\nseed 99999999999', 'P011', 'Only one seed directive is allowed per program at line 3 col 1'],
    ['search synth\ngamut p3\ngamut', 'P012', 'Only one gamut directive is allowed per program at line 3 col 1'],
    ['search synth\nmigration 2\nmigration', 'P013', 'Only one migration directive is allowed per program at line 3 col 1'],
    ['search synth\nshaders 1.0\nshaders', 'P014', 'Only one shaders directive is allowed per program at line 3 col 1'],
  ]
  for (const [source, code, message] of cases) {
    for (const entryPoint of entryPoints) {
      const error = rejection(source, entryPoint)
      assert.equal(error.diagnostic.code, code)
      assert.equal(error.message, message)
    }
  }
})

test('a third duplicate still reports the first repetition', () => {
  for (const entryPoint of entryPoints) {
    const error = rejection('search synth\nseed 1\nseed 2\nseed 3', entryPoint)
    assert.equal(error.diagnostic.code, 'P011')
    assert.deepEqual(error.diagnostic.location, { line: 3, column: 1 })
  }
})

// Directive keywords inside comments and string literals are not directives,
// so a program that mentions them again still compiles with one of each.
test('directive keywords in comments and strings are not duplicate directives', () => {
  const cases = [
    'search synth\n/* search filter\ngamut p3\n*/\nnoise().write(o0)\nrender(o0)',
    'search synth\n// seed 9 shaders 1.0\nseed 1\nnoise().write(o0)\nrender(o0)',
    'search synth\nnoise("seed 1").write(o0)\nrender(o0)',
  ]
  for (const source of cases) {
    for (const entryPoint of entryPoints) {
      assert.doesNotThrow(() => entryPoint(source))
    }
  }
  assert.equal(compile(cases[1]).seed, 1)
})

test('duplicate detection ignores indentation, blank lines and separators', () => {
  const cases = [
    ['search synth;\n;;\nseed 1\n\n\nseed 2', 6, 1],
    ['search synth\n\tseed 1\n\tseed 2', 3, 2],
    ['search synth\n    seed 1\n\tseed 2', 3, 2],
    ['search synth\nseed 1\n/* a\nb */\nseed 2', 5, 1],
    ['search synth\n' + '\n'.repeat(200) + 'seed 1\n' + '\n'.repeat(50) + 'seed 2', 253, 1],
  ]
  for (const [source, line, column] of cases) {
    for (const entryPoint of entryPoints) {
      const error = rejection(source, entryPoint)
      assert.equal(error.diagnostic.code, 'P011')
      assert.deepEqual(error.diagnostic.location, { line, column })
    }
  }
})

// CRLF must reproduce the LF diagnostics exactly. Byte spans legitimately
// shift with any inserted byte, so the projection keeps code, message and
// line/column: divergence can then only come from line-break handling. A lone
// CR is not a line break in this lexer, so a CR-only duplicate collapses onto
// the columns of the same source written flat on one line.
test('duplicate diagnostics are invariant across LF and CRLF', () => {
  const projection = (entryPoint, source) => {
    try {
      entryPoint(source)
      return { accepted: true }
    } catch (error) {
      const { code, message, location } = error.diagnostic
      return { accepted: false, code, message, location }
    }
  }
  const sources = [
    'search synth\nsearch filter',
    'search synth\nseed 7\nseed 9',
    'search synth\ngamut p3\ngamut p3',
    'search synth\n\tgamut p3\n\tgamut p3',
    'search synth\nmigration 2\nmigration 3',
    'search synth\nshaders 1.0\nshaders 1.0',
    'search synth\ngamut p3\nmigration 2\nseed 5\nshaders 1.0',
  ]
  for (const source of sources) {
    const crlf = source.replaceAll('\n', '\r\n')
    for (const entryPoint of entryPoints) {
      assert.deepEqual(projection(entryPoint, crlf), projection(entryPoint, source))
    }
  }
  for (const entryPoint of entryPoints) {
    assert.deepEqual(
      projection(entryPoint, 'search synth\rseed 7\rseed 9'),
      projection(entryPoint, 'search synth seed 7 seed 9'),
    )
    assert.deepEqual(
      projection(entryPoint, 'search synth\rsearch filter'),
      projection(entryPoint, 'search synth search filter'),
    )
  }
})

test('engine refuses duplicate gamut, migration and shaders with parser parity', async () => {
  const cases = [
    ['search synth\ngamut p3\ngamut p3', 'P012', 3, 1],
    ['search synth\n  gamut p3\n  gamut p3', 'P012', 3, 3],
    ['search synth\nmigration 2\nmigration 3', 'P013', 3, 1],
    ['search synth\nshaders 1.0\nshaders 1.0', 'P014', 3, 1],
  ]
  for (const [source, code, line, column] of cases) {
    const parsed = rejection(source, (src) => compile(src)).diagnostic
    await assert.rejects(compileProgram(source), (error) => {
      assert.equal(error.name, 'SyntaxError')
      assert.equal(error.diagnostic.code, code)
      assert.deepEqual(error.diagnostic.location, { line, column })
      assert.deepEqual(error.diagnostic, parsed)
      return true
    })
  }
})
