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

const GLOBAL_RE = /^global_[a-z]+\d*$/
const isGlobal = (id) => typeof id === 'string' && GLOBAL_RE.test(id)

// Every pass that blits into a global surface, in emission order.
const blits = (compiled) => compiled.passes
  .filter((pass) => isGlobal(pass.outputs?.color))
  .map((pass) => ({ id: pass.id, src: pass.inputs?.src, target: pass.outputs.color }))

// Inputs each effect pass binds to a global surface.
const readsOf = (compiled) => compiled.passes
  .filter((pass) => pass.type !== 'render')
  .flatMap((pass) => Object.values(pass.inputs || {}).filter(isGlobal))

const program = (lines) => `search synth, filter\n${lines.join('\n')}`

test('a feedback self-read of o0 re-binds o0 and never touches o1', async () => {
  const compiled = await compileProgram(program([
    'noise(seed: 1).write(o0)',
    'read(o0).blur(radiusX: 2).write(o0)',
    'render(o0)',
  ]))
  const all = blits(compiled)
  // Non-vacuous: two real blits, both into o0, and the chain genuinely re-reads it.
  assert.deepEqual(all.map((b) => b.target), ['global_o0', 'global_o0'])
  assert.equal(all.length, 2)
  assert.deepEqual(readsOf(compiled), ['global_o0'])
  const blur = compiled.passes.filter((pass) => pass.effectKey === 'filter.blur')
  assert.equal(blur.length, 2, 'blur must emit its temp pass plus its output pass')
  assert.equal(blur[0].inputs.inputTex, 'global_o0', 'the chain must read the surface it rewrites')
  // The self-write is fed from the effect chain, not from the surface again.
  assert.equal(all[1].src, blur[1].outputs.fragColor)
  assert.notEqual(all[1].src, 'global_o0', 'a blit must not read its own target')
  assert.equal(compiled.renderSurface, 'o0')
})

test('reading o0 on a separate chain writes o1 without clobbering o0', async () => {
  const compiled = await compileProgram(program([
    'noise(seed: 1).write(o0)',
    'read(o0).blur(radiusX: 2).write(o1)',
    'render(o1)',
  ]))
  const all = blits(compiled)
  assert.deepEqual(all.map((b) => b.target), ['global_o0', 'global_o1'],
    `each chain must blit to its own surface, saw ${all.map((b) => b.target).join(', ')}`)
  assert.deepEqual(readsOf(compiled), ['global_o0'], 'the second chain reads o0 and nothing else')
  const blur = compiled.passes.filter((pass) => pass.effectKey === 'filter.blur')
  assert.equal(blur[0].inputs.inputTex, 'global_o0')
  assert.equal(all[1].src, blur[1].outputs.fragColor)
  assert.equal(compiled.renderSurface, 'o1')
})

test('self-read o0 and a cross-surface chain keep distinct write targets', async () => {
  const compiled = await compileProgram(program([
    'noise(seed: 1).write(o0)',
    'read(o0).blur(radiusX: 1).write(o0)',
    'noise(seed: 2).write(o1)',
    'read(o1).blur(radiusX: 3).write(o2)',
    'render(o2)',
  ]))
  assert.deepEqual(blits(compiled).map((b) => b.target),
    ['global_o0', 'global_o0', 'global_o1', 'global_o2'])
  assert.deepEqual(readsOf(compiled), ['global_o0', 'global_o1'])
  assert.deepEqual(compiled.passes
    .filter((pass) => pass.effectKey === 'synth.noise')
    .map((pass) => pass.uniforms.seed), [1, 2])
  assert.equal(compiled.renderSurface, 'o2')
  // No single pass may read and write the same surface: that aliases within a draw.
  for (const pass of compiled.passes) {
    const outs = Object.values(pass.outputs || {}).filter(isGlobal)
    const ins = Object.values(pass.inputs || {})
    for (const id of outs) {
      assert.ok(!ins.includes(id), `pass ${pass.id} reads and writes ${id} in one pass`)
    }
  }
  // Every blit id is unique, so no pass is silently emitted twice.
  const ids = compiled.passes.map((pass) => pass.id)
  assert.equal(new Set(ids).size, ids.length, `duplicate pass ids: ${ids.join(', ')}`)
})

test('named intermediate surfaces bind their own read() texture, not a sentinel', async () => {
  const surfaces = ['xyz0', 'vel0', 'rgba0']
  for (const surface of surfaces) {
    const compiled = await compileProgram(program([
      `noise(seed: 7).write(${surface})`,
      `read(${surface}).blur(radiusX: 1).write(o1)`,
      'render(o1)',
    ]))
    const all = blits(compiled)
    assert.deepEqual(all.map((b) => b.target), [`global_${surface}`, 'global_o1'],
      `${surface}: unexpected blit targets ${all.map((b) => b.target).join(', ')}`)
    const blur = compiled.passes.filter((pass) => pass.effectKey === 'filter.blur')
    assert.equal(blur[0].inputs.inputTex, `global_${surface}`,
      `${surface}: read() must bind global_${surface}, saw ${blur[0].inputs.inputTex}`)
    assert.ok(!compiled.passes.some((pass) => Object.values(pass.inputs || {}).includes('inputTex')),
      `${surface}: the unresolved 'inputTex' sentinel must not survive expansion`)
    // write(name) must emit exactly one blit, not a duplicate final_blit.
    assert.equal(all.filter((b) => b.target === `global_${surface}`).length, 1,
      `${surface}: write() emitted a duplicate blit`)
    const ids = compiled.passes.map((pass) => pass.id)
    assert.equal(new Set(ids).size, ids.length, `${surface}: duplicate pass ids: ${ids.join(', ')}`)
    assert.equal(compiled.renderSurface, 'o1')
  }
})

test('read(o3) stays distinct from named read(xyz0) and never aliases o0/o1', async () => {
  const compiled = await compileProgram(program([
    'noise(seed: 1).write(o0)',
    'noise(seed: 2).write(o3)',
    'noise(seed: 3).write(xyz0)',
    'read(o3).blur(radiusX: 1).write(o1)',
    'read(xyz0).blur(radiusX: 2).write(o2)',
    'render(o1)',
  ]))
  const all = blits(compiled)
  assert.deepEqual(all.map((b) => b.target),
    ['global_o0', 'global_o3', 'global_xyz0', 'global_o1', 'global_o2'])
  const blurTexInputs = compiled.passes
    .filter((pass) => pass.effectKey === 'filter.blur' && pass.inputs.inputTex?.startsWith('global_'))
    .map((pass) => pass.inputs.inputTex)
  assert.deepEqual(blurTexInputs, ['global_o3', 'global_xyz0'],
    `o3 and xyz0 reads must stay distinct, saw ${blurTexInputs.join(', ')}`)
  const o1Blit = all.find((b) => b.target === 'global_o1')
  const o2Blit = all.find((b) => b.target === 'global_o2')
  assert.notEqual(o1Blit.src, o2Blit.src, 'o1 and o2 must not share one source texture')
  assert.notEqual(o1Blit.src, 'global_xyz0')
  assert.notEqual(o2Blit.src, 'global_o3')
  const ids = compiled.passes.map((pass) => pass.id)
  assert.equal(new Set(ids).size, ids.length, `duplicate pass ids: ${ids.join(', ')}`)
  assert.equal(compiled.renderSurface, 'o1')
})

test('writing o0 and o1 in one program keeps their blits and sources separate', async () => {
  const compiled = await compileProgram(program([
    'noise(seed: 1).write(o0)',
    'read(o0).blur(radiusX: 1).write(o1)',
    'read(o1).blur(radiusX: 2).write(o7)',
    'render(o7)',
  ]))
  const all = blits(compiled)
  assert.deepEqual(all.map((b) => b.target), ['global_o0', 'global_o1', 'global_o7'])
  assert.deepEqual(readsOf(compiled), ['global_o0', 'global_o1'])
  // Three chained surfaces, three distinct source textures.
  assert.equal(new Set(all.map((b) => b.src)).size, 3, `sources: ${all.map((b) => b.src).join(', ')}`)
  for (const blit of all) assert.notEqual(blit.src, blit.target)
  assert.equal(compiled.renderSurface, 'o7')
})
