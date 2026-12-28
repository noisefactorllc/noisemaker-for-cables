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
