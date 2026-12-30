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

// A write compiles to a blit pass whose target is the output surface. Each of
// o0..o7 is a distinct surface, so a program that writes all eight must emit one
// blit per surface, in order, with no pass shared between them.
const writesAll = (count) => {
  const lines = ['search synth']
  for (let i = 0; i < count; i++) lines.push(`noise(seed: ${i + 1}).write(o${i})`)
  lines.push(`render(o${count - 1})`)
  return lines.join('\n')
}

const writeTargets = (compiled) => compiled.passes
  .filter((pass) => pass.outputs?.color)
  .map((pass) => ({ id: pass.id, target: pass.outputs.color, src: pass.inputs?.src }))
const noiseSeeds = (compiled) => compiled.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.uniforms.seed)
const noiseTexIds = (compiled) => compiled.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.outputs.fragColor)

test('writing o0..o7 emits one blit per surface with no cross-surface sharing', async () => {
  const compiled = await compileProgram(writesAll(8))
  const writes = writeTargets(compiled)
  assert.deepEqual(writes.map((w) => w.target), [
    'global_o0', 'global_o1', 'global_o2', 'global_o3',
    'global_o4', 'global_o5', 'global_o6', 'global_o7',
  ])
  // Every blit reads its own synth pass, so no output is fed another's pixels.
  assert.equal(writes.length, 8)
  assert.equal(new Set(writes.map((w) => w.src)).size, 8)
  assert.equal(new Set(writes.map((w) => w.id)).size, 8)
  // Passes alternate synth -> blit, so surface N only ever sees seed N + 1.
  assert.equal(compiled.passes.length, 16)
  assert.deepEqual(noiseSeeds(compiled), [1, 2, 3, 4, 5, 6, 7, 8])
  for (let i = 0; i < 8; i++) {
    assert.equal(compiled.passes[i * 2].id, `node_${i * 2}_pass_0`)
    assert.equal(compiled.passes[i * 2 + 1].id, `node_${i * 2 + 1}_write_blit`)
    assert.equal(compiled.passes[i * 2 + 1].inputs.src, compiled.passes[i * 2].outputs.fragColor)
  }
  assert.equal(compiled.renderSurface, 'o7')
})

test('a single output written alone touches no other surface', async () => {
  const compiled = await compileProgram(writesAll(1))
  assert.deepEqual(writeTargets(compiled).map((w) => w.target), ['global_o0'])
  assert.deepEqual(compiled.passes.map((p) => p.outputs?.color ?? p.effectKey), [
    'synth.noise', 'global_o0',
  ])
  assert.equal(compiled.renderSurface, 'o0')
})

// A saved chain binding that is never written is dead code: it must not emit
// synth/blur passes, and it must not redirect the writes around it.
const leakBodies = {
  'unused chain binding before a write': [
    'let a = noise(seed: 5).blur(radiusX: 3).blur(radiusY: 3)',
    'noise(seed: 9).write(o0)',
    'render(o0)',
  ],
  'unused alias binding before a write': [
    'let a = noise(seed: 5)',
    'noise(seed: 9).write(o0)',
    'render(o0)',
  ],
  'unused saved call before a write': [
    'let a = noise(seed: 5)',
    'let b = a()',
    'noise(seed: 9).write(o0)',
    'render(o0)',
  ],
  'unused chain binding between two writes': [
    'noise(seed: 1).write(o0)',
    'let a = noise(seed: 5).blur(radiusX: 3).blur(radiusY: 3)',
    'noise(seed: 2).write(o1)',
    'render(o1)',
  ],
  'unused chain binding after a write': [
    'noise(seed: 1).write(o0)',
    'let a = noise(seed: 5).blur(radiusX: 3)',
    'render(o0)',
  ],
}

test('an unused saved chain binding neither leaks passes nor clobbers outputs', async () => {
  for (const [label, body] of Object.entries(leakBodies)) {
    const compiled = await compileProgram(`search synth\n${body.join('\n')}`)
    const sources = body.filter((line) => line.includes('.write('))
    const expectedSeeds = sources.map((line) => Number(/seed: (\d+)/.exec(line)[1]))
    const expectedTargets = sources.map((line) => `global_o${/write\(o(\d)\)/.exec(line)[1]}`)
    // Dead binding: no blur pass at all, and only the written chains synthesize.
    assert.deepEqual(
      compiled.passes.map((p) => p.effectKey).filter(Boolean),
      Array(expectedSeeds.length).fill('synth.noise'),
      label,
    )
    assert.deepEqual(noiseSeeds(compiled), expectedSeeds, label)
    assert.deepEqual(writeTargets(compiled).map((w) => w.target), expectedTargets, label)
    assert.equal(compiled.passes.length, expectedSeeds.length * 2, label)
    // Each blit still reads the synth pass of its own write, not the dead chain.
    for (const write of writeTargets(compiled)) {
      assert.ok(noiseTexIds(compiled).includes(write.src), `${label}: ${write.target} src ${write.src}`)
    }
    assert.equal(compiled.renderSurface, body.find((l) => l.startsWith('render(')).slice(7, 9), label)
  }
})

// Pass ids are derived from the statement index, not from the surface number,
// so the pairing must hold for any write order — including the o7/o0 boundary
// walked backwards.
test('writes in descending surface order still pair blit N with synth N', async () => {
  const lines = ['search synth']
  for (let i = 7; i >= 0; i--) lines.push(`noise(seed: ${i + 1}).write(o${i})`)
  lines.push('render(o7)')
  const compiled = await compileProgram(lines.join('\n'))

  assert.deepEqual(writeTargets(compiled).map((w) => w.target).slice().sort(), [
    'global_o0', 'global_o1', 'global_o2', 'global_o3',
    'global_o4', 'global_o5', 'global_o6', 'global_o7',
  ])
  assert.equal(compiled.passes.length, 16)
  // Statement i owns passes 2i (synth) and 2i+1 (blit), so the first statement
  // writes o7 and still reads its own synth.
  for (let i = 0; i < 8; i++) {
    assert.equal(compiled.passes[i * 2].id, `node_${i * 2}_pass_0`)
    assert.equal(compiled.passes[i * 2 + 1].id, `node_${i * 2 + 1}_write_blit`)
    assert.equal(compiled.passes[i * 2 + 1].inputs.src, compiled.passes[i * 2].outputs.fragColor)
    assert.equal(compiled.passes[i * 2 + 1].outputs.color, `global_o${7 - i}`)
  }
})

// Two writes to one surface are two independent blits: the later one must not
// reuse the earlier chain's texture, and neither may drop the other's synth.
test('writing the same surface twice keeps both chains and both blits distinct', async () => {
  const compiled = await compileProgram([
    'search synth',
    'noise(seed: 3).write(o0)',
    'noise(seed: 4).write(o0)',
    'render(o0)',
  ].join('\n'))
  const writes = writeTargets(compiled)

  assert.deepEqual(writes.map((w) => w.target), ['global_o0', 'global_o0'])
  assert.deepEqual(noiseSeeds(compiled), [3, 4])
  assert.equal(new Set(writes.map((w) => w.src)).size, 2)
  assert.equal(new Set(writes.map((w) => w.id)).size, 2)
  assert.deepEqual(writes.map((w) => w.src), noiseTexIds(compiled))
  assert.equal(compiled.passes.length, 4)
})

// Eight surfaces can be written more often than they can be named: every extra
// write must still allocate its own synth, never aliasing an earlier source.
test('sixteen writes across eight surfaces alias no blit source', async () => {
  const lines = ['search synth']
  for (let i = 0; i < 16; i++) lines.push(`noise(seed: ${i + 1}).write(o${i % 8})`)
  lines.push('render(o7)')
  const compiled = await compileProgram(lines.join('\n'))
  const writes = writeTargets(compiled)

  assert.equal(writes.length, 16)
  assert.equal(compiled.passes.length, 32)
  assert.deepEqual(noiseSeeds(compiled), Array.from({ length: 16 }, (_, i) => i + 1))
  assert.equal(new Set(writes.map((w) => w.src)).size, 16)
  assert.equal(new Set(writes.map((w) => w.id)).size, 16)
  assert.deepEqual(writes.map((w) => w.target), Array.from({ length: 16 }, (_, i) => `global_o${i % 8}`))
})

// A chain that reads the surface it is about to write must not emit a blit onto
// itself: the compiler skips the copy, so the frame holds no texture feedback.
test('reading then writing the same surface emits no self-blit', async () => {
  const compiled = await compileProgram([
    'search synth',
    'noise(seed: 1).write(o0)',
    'read(o0).write(o0)',
    'render(o0)',
  ].join('\n'))
  const writes = writeTargets(compiled)

  assert.equal(writes.length, 1)
  assert.equal(compiled.passes.length, 2)
  assert.equal(writes[0].src, noiseTexIds(compiled)[0])
  // Compare only real surface-to-surface pairs; a synth pass has neither slot.
  const pairs = compiled.passes.filter((p) => p.inputs?.src && p.outputs?.color)
  assert.equal(pairs.length, 1)
  assert.notEqual(pairs[0].inputs.src, pairs[0].outputs.color,
    'no blit reads the surface it writes')
})

// read() of a surface nothing produced is accepted, and the compiled blit reads
// that surface directly rather than inventing a producer for it.
test('reading an unwritten surface yields a blit with no synth behind it', async () => {
  const compiled = await compileProgram([
    'search synth',
    'read(o3).write(o1)',
    'render(o1)',
  ].join('\n'))

  assert.equal(compiled.passes.length, 1)
  assert.equal(compiled.passes[0].program, 'blit')
  assert.equal(compiled.passes[0].outputs.color, 'global_o1')
  assert.equal(compiled.passes[0].inputs.src, 'global_o3')
  assert.deepEqual(noiseTexIds(compiled), [])
  assert.equal(compiled.renderSurface, 'o1')
})

// The `none` sink is shared: every dropped chain gets the same blit id, so the
// ids alone cannot distinguish the drops. Their sources must still be distinct.
test('write(none) drops share one blit id but never one source', async () => {
  const lines = ['search synth']
  for (let i = 0; i < 8; i++) lines.push(`noise(seed: ${i + 1}).write(none)`)
  lines.push('render(o0)')
  const compiled = await compileProgram(lines.join('\n'))
  const writes = writeTargets(compiled)

  assert.equal(writes.length, 8)
  assert.deepEqual(writes.map((w) => w.target), Array(8).fill('global_none'))
  assert.deepEqual(writes.map((w) => w.id), Array(8).fill('final_blit_none'))
  assert.equal(new Set(writes.map((w) => w.src)).size, 8)
  assert.deepEqual(writes.map((w) => w.src), noiseTexIds(compiled))
  assert.ok(!writes.some((w) => /^global_o\d$/.test(w.target)), 'no dropped chain reaches an oN surface')
})

// The o0-o7 range is enforced by the lexer, so o8 is a boundary rejection, not a
// clamp, and it surfaces as a located error with no structured diagnostics.
test('o8 is rejected at the range boundary in write, read and render', async () => {
  const prefix = 'search synth\nnoise(seed: 1).write(o0)\n'
  const cases = [
    { body: 'noise(seed: 2).write(o8)', line: 3, col: 22 },
    { body: 'read(o8).write(o1)', line: 3, col: 6 },
    { body: 'render(o8)', line: 3, col: 8 },
  ]
  for (const { body, line, col } of cases) {
    let error = null
    try {
      await compileProgram(prefix + body)
    } catch (err) {
      error = err
    }
    assert.ok(error, `${body} must not compile`)
    assert.match(error.message, /out of range; expected o0-o7/, body)
    assert.match(error.message, new RegExp(`at line ${line} col ${col}`), body)
    assert.equal(error.diagnostics, undefined, `${body} carries no structured diagnostics`)
  }
})

// Targets outside o0-o7/none are rejected before codegen instead of emitting a
// blit onto a surface that does not exist.
test('non-surface write targets and render(none) are rejected before codegen', async () => {
  for (const body of ['noise(seed: 1).write(vol0)', 'noise(seed: 1).write(o-1)']) {
    let error = null
    try {
      await compileProgram(`search synth\n${body}\nrender(o0)`)
    } catch (err) {
      error = err
    }
    assert.ok(error, `${body} must not compile`)
    assert.match(error.message, /write\(\) requires an explicit surface reference/, body)
  }
  let renderError = null
  try {
    await compileProgram('search synth\nnoise(seed: 1).write(o0)\nrender(none)')
  } catch (err) {
    renderError = err
  }
  assert.ok(renderError, 'render(none) must not compile')
  assert.match(renderError.message, /Expected output reference in render\(\)/)
})

test('a saved chain binding reused after a dead one keeps both outputs isolated', async () => {
  const compiled = await compileProgram([
    'search synth',
    'let dead = noise(seed: 42).blur(radiusX: 1)',
    'let live = noise(seed: 4)',
    'live().write(o2)',
    'noise(seed: 7).write(o5)',
    'render(o5)',
  ].join('\n'))
  assert.deepEqual(noiseSeeds(compiled), [4, 7])
  assert.deepEqual(writeTargets(compiled).map((w) => w.target), ['global_o2', 'global_o5'])
  assert.deepEqual(writeTargets(compiled).map((w) => w.src), noiseTexIds(compiled))
  assert.equal(compiled.passes.length, 4)
  assert.equal(compiled.renderSurface, 'o5')
})
