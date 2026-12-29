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

// Same module instance engine.js loads: a distinct query string would give this
// import its own empty effect registry and every effect would read as unknown.
const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js')
const { compileProgram } = await import('../src/runtime/engine.js')
// engine.js registers the effect catalog lazily on its first compile. Populate
// the catalog up front so compileGraph can be called in any order below.
const { registerAllEffects } = await import('../src/generated/register-all-effects.js')
await registerAllEffects(core)

// Pinned noisemaker 2.0.0-pre.27 has no "undefined surface write" or
// "duplicate output write" diagnostic: the code table stops at S016 and the
// validator accepts both shapes. These tests record that contract so a future
// core bump that starts rejecting them shows up as a deliberate failure here
// rather than silently changing what a 2.x program compiles to.

const compileBoth = async (source) => ({
  reference: core.compileGraph(source),
  fork: await compileProgram(source),
})

const shape = (graph) => ({
  renderSurface: graph.renderSurface,
  passes: graph.passes.map((pass) => ({ id: pass.id, inputs: pass.inputs ?? {}, outputs: pass.outputs ?? {} })),
})

const diagnosticsOf = (graph) => (graph.diagnostics ?? []).map((d) => ({ code: d.code, severity: d.severity }))

// --- read(x) of a surface no chain writes ----------------------------------
// read(xyz0) names a surface-shaped target that nothing in the program writes.
// 2.x does not diagnose it and does not add a writer for it, but the read
// still becomes a chain input, so the read's own write(o0) blits from a
// dangling global_xyz0 exactly as read(o3) does: one extra pass, unchanged
// writer for the surface.

test('read(xyz0) with no writer is accepted by the 2.x compiler and adds no writer', async () => {
  const source = 'search synth, render\nnoise(seed: 1).write(o0)\nread(xyz0).write(o0)\nrender(o0)'
  const { reference, fork } = await compileBoth(source)

  assert.deepEqual(diagnosticsOf(reference), [])
  assert.deepEqual(shape(fork), shape(reference))
  // synth, the writing chain's blit, then the read's blit from global_xyz0.
  assert.equal(fork.passes.length, 3)
  assert.deepEqual(
    fork.passes.map((pass) => pass.outputs),
    [{ fragColor: 'node_0_out' }, { color: 'global_o0' }, { color: 'global_o0' }],
  )
  // Nothing writes the surface the read names, so the extra blit dangles.
  const reads = fork.passes.filter((pass) => pass.program === 'blit').map((pass) => pass.inputs.src)
  assert.deepEqual(reads, ['node_0_out', 'global_xyz0'])
})

// The same holds for an output surface: o3 is a legal surface reference that no
// chain writes, and it stays unwritten instead of raising S017.
test('read(o3) with no writer is accepted and leaves the read unbacked', async () => {
  const source = 'search synth\nread(o3).write(o0)\nrender(o0)'
  const { reference, fork } = await compileBoth(source)

  assert.deepEqual(diagnosticsOf(reference), [])
  assert.deepEqual(shape(fork), shape(reference))
  assert.equal(fork.renderSurface, 'o0')
  // The blit still exists: an in-range surface name always compiles to a write,
  // even when nothing backs the surface, so src dangles on global_o3.
  assert.deepEqual(
    fork.passes.map((pass) => ({ inputs: pass.inputs, outputs: pass.outputs })),
    [{ inputs: { src: 'global_o3' }, outputs: { color: 'global_o0' } }],
  )
})

// --- undefined vs defined read --------------------------------------------
// The value of the two cases above is the contrast, so pin it: a read of a
// surface that *is* written feeds the blit from that surface, and a read of a
// surface-shaped name nothing writes still emits one blit, from a dangling
// global_<name>. A name that is not a surface form at all never reaches the
// graph: the validator refuses it with S001/S005, so there is nothing to blit.

test('undefined reads differ from a defined read only in what backs the blit', async () => {
  const defined = 'search synth\nnoise(seed: 1).write(o0)\nread(o0).write(o1)\nrender(o1)'
  const undefinedSurface = 'search synth\nread(o3).write(o0)\nrender(o0)'
  const nonSurface = 'search synth\nread(toString).write(o0)\nrender(o0)'

  for (const source of [defined, undefinedSurface]) {
    const { reference, fork } = await compileBoth(source)
    assert.deepEqual(diagnosticsOf(reference), [])
    assert.deepEqual(shape(fork), shape(reference))
  }

  const definedFork = await compileProgram(defined)
  assert.deepEqual(
    definedFork.passes.map((pass) => pass.inputs?.src ?? null),
    [null, 'node_0_out', 'global_o0'],
  )

  // Same pass count as a defined named read, but the blit's src dangles.
  const undefinedFork = await compileProgram(undefinedSurface)
  assert.equal(undefinedFork.passes.length, 1)
  assert.equal(undefinedFork.passes[0].inputs.src, 'global_o3')

  // A non-surface name is a validator error, not an empty graph.
  await assert.rejects(compileProgram(nonSurface), (error) => {
    assert.equal(error.code, 'ERR_COMPILATION_FAILED')
    assert.deepEqual(error.diagnostics.map((d) => d.code), ['S001', 'S005'])
    return true
  })
})

// The lexer still bounds the surface range, so the nearest real rejection is
// L004 at the read() call, not a semantic undefined-surface code.
test('read(o8) is still refused by the lexer as an out-of-range surface', () => {
  assert.throws(
    () => core.compile('search synth\nread(o8).write(o0)\nrender(o0)'),
    (error) => {
      assert.equal(error.name, 'SyntaxError')
      assert.equal(error.diagnostic.code, 'L004')
      assert.deepEqual(error.diagnostic.location, { line: 2, column: 6 })
      return true
    },
  )
})

// A non-surface argument keeps the existing S001/S005 pair rather than gaining a
// new code, so read(123) remains an illegal chain, not an undefined surface.
test('read(123) still reports S001 then S005 and no surface-usage code', async () => {
  const source = 'search synth\nread(123).write(o0)\nrender(o0)'
  const reference = core.compile(source)
  assert.deepEqual(
    reference.diagnostics.map((d) => d.code),
    ['S001', 'S005'],
  )
  await assert.rejects(compileProgram(source), (error) => {
    assert.equal(error.code, 'ERR_COMPILATION_FAILED')
    assert.deepEqual(error.diagnostics.map((d) => d.code), ['S001', 'S005'])
    return true
  })
})

// --- write(oN) to the same output twice ------------------------------------
// Two chains writing o0 both survive into the graph: 2.x emits one blit per
// write and the later one is the frame's final writer, with no S018.

test('two chains writing o0 are both kept and the later write wins', async () => {
  const source = 'search synth\nnoise(seed: 1).write(o0)\nnoise(seed: 3).write(o0)\nrender(o0)'
  const { reference, fork } = await compileBoth(source)

  assert.deepEqual(diagnosticsOf(reference), [])
  assert.deepEqual(shape(fork), shape(reference))
  assert.deepEqual(
    fork.passes.map((pass) => pass.outputs),
    [
      { fragColor: 'node_0_out' },
      { color: 'global_o0' },
      { fragColor: 'node_2_out' },
      { color: 'global_o0' },
    ],
  )
  assert.deepEqual(
    fork.passes.slice(1, 2).concat(fork.passes.slice(3)).map((pass) => pass.inputs),
    [{ src: 'node_0_out' }, { src: 'node_2_out' }],
  )
  // The distinct noise seeds prove neither write was folded away.
  assert.deepEqual(
    fork.passes.filter((pass) => pass.effectKey === 'synth.noise').map((pass) => pass.uniforms.seed),
    [1, 3],
  )
})

// Repeating the same target inside one chain stays legal too: the plan records
// both _write steps and the chain's final target is the surface.
test('writing o0 twice inside one chain keeps both _write steps', async () => {
  const source = 'search synth\nnoise(seed: 1).write(o0).write(o0)\nrender(o0)'
  const { reference, fork } = await compileBoth(source)

  assert.deepEqual(diagnosticsOf(reference), [])
  assert.deepEqual(shape(fork), shape(reference))
  const writeSteps = fork.passes.filter((pass) => pass.id.endsWith('_write_blit'))
  assert.deepEqual(writeSteps.map((pass) => pass.outputs.color), ['global_o0', 'global_o0'])
})

// A chain may still write two different surfaces; that is not a duplicate.
test('a chain writing o0 then o1 emits one blit per surface', async () => {
  const source = 'search synth\nnoise(seed: 1).write(o0).write(o1)\nrender(o1)'
  const { reference, fork } = await compileBoth(source)
  assert.deepEqual(shape(fork), shape(reference))
  assert.deepEqual(
    fork.passes.map((pass) => pass.outputs),
    [{ fragColor: 'node_0_out' }, { color: 'global_o0' }, { color: 'global_o1' }],
  )
  assert.equal(fork.renderSurface, 'o1')
})
