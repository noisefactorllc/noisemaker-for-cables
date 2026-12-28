// Multi-output clear isolation — Cables 2.x (pinned noisemaker 2.x core).
//
// Contract pinned here, as observed from the compiler and runtime:
//  * `clear(oN)` is not a 2.x statement: it is rejected at compile time with
//    ERR_COMPILATION_FAILED, so it can never drop a pass from a graph.
//  * The runtime form is Pipeline.clearSurface(name), which forwards
//    clearTexture(surface.read) and clearTexture(surface.write) to the backend
//    for that surface only. It does not touch graph.passes, does not rebind
//    surfaces and does not advance a frame.
//  * `write(none)` is the compile-time drop: the chain still compiles and runs
//    its synth, and its blit targets global_none, never an oN surface.
//
// Every isolation claim below is checked by driving real frames
// (pipeline.render -> backend.executePass) and comparing the executed pass
// list, not by inspecting stub call arguments alone. Zero skips.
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

const { Backend } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')
const { Pipeline, compileProgram } = await import('../src/runtime/engine.js')

class StubBackend extends Backend {
  constructor() {
    super(null)
    this.executed = []
    this.cleared = []
  }
  async init() {}
  createTexture(id, spec) { this.textures.set(id, { id, handle: `h_${id}`, ...spec }); return this.textures.get(id) }
  destroyTexture(id) { this.textures.delete(id) }
  clearTexture(id) { this.cleared.push(id) }
  async compileProgram(id, spec) { this.programs.set(id, { id, handle: `p_${id}`, ...spec }); return this.programs.get(id) }
  executePass(pass) {
    this.executed.push({
      id: pass.id,
      outputs: { ...(pass.outputs || {}) },
      inputs: { ...(pass.inputs || {}) },
    })
  }
  beginFrame() {}
  endFrame() {}
  abortFrame() {}
  resize() {}
  async readPixels() { return { width: 1, height: 1, data: new Uint8Array(4) } }
  getName() { return 'Stub' }
  static isAvailable() { return true }
}

async function boot(lines) {
  const graph = await compileProgram(lines.join('\n'))
  const backend = new StubBackend()
  const pipeline = new Pipeline(graph, backend)
  await pipeline.init(32, 32)
  pipeline.createSurfaces()
  return { graph, backend, pipeline }
}

const frame = (pipeline, backend) => {
  backend.executed.length = 0
  backend.cleared.length = 0
  pipeline.render(0)
  return backend.executed
}
const blitTargets = (executed) => executed.filter((p) => p.outputs.color).map((p) => p.outputs.color)
const synthIds = (executed) => executed.filter((p) => p.outputs.fragColor).map((p) => p.id)
// Ping-pong swaps read/write during a frame, so bindings are captured at the
// same point in the frame cycle. Order is kept (not sorted): clearSurface must
// not even swap the pair of a surface it does not own.
const bindings = (pipeline, names) => Object.fromEntries(names.map((name) => {
  const s = pipeline.surfaces.get(name)
  return [name, `${s.read}|${s.write}`]
}))

const SURFACES = ['o0', 'o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7']
const allOutputs = (renderSurface) => {
  const lines = ['search synth']
  for (const [i, name] of SURFACES.entries()) lines.push(`noise(seed: ${i + 1}).write(${name})`)
  lines.push(`render(${renderSurface})`)
  return lines
}

test('clear(o0) and clear(o1) are rejected at compile time, before any pass exists', async () => {
  for (const body of ['clear(o0)', 'clear(o1)', 'clear(o7)']) {
    let error = null
    try {
      await compileProgram(`search synth\nnoise(seed: 1).write(o0)\n${body}\nrender(o0)`)
    } catch (err) {
      error = err
    }
    assert.ok(error, `${body} must not compile`)
    assert.equal(error.code, 'ERR_COMPILATION_FAILED', `${body} is a compile error`)
  }
})

test('one frame runs all eight o0..o7 chains, each blit reading its own synth', async () => {
  const { backend, pipeline } = await boot(allOutputs('o7'))
  const first = frame(pipeline, backend)

  assert.deepEqual(blitTargets(first), SURFACES.map((name) => `global_${name}`))
  assert.equal(first.length, 16, 'eight synth passes plus eight write blits')
  assert.deepEqual(synthIds(first), SURFACES.map((_, i) => `node_${i * 2}_pass_0`))
  for (const [i, target] of SURFACES.entries()) {
    const blit = first.find((p) => p.outputs.color === `global_${target}`)
    assert.equal(blit.inputs.src, first[i * 2].outputs.fragColor,
      `${target} blit reads only its own chain output`)
  }
  assert.deepEqual(frame(pipeline, backend), first, 'an untouched frame reproduces the path')
})

test('clearSurface(oN) clears only that pair and leaves the executed path unchanged', async () => {
  const { backend, pipeline } = await boot(allOutputs('o7'))
  const baseline = frame(pipeline, backend)

  for (const name of SURFACES) {
    const before = bindings(pipeline, SURFACES)
    const frameIndexBefore = pipeline.frameIndex
    backend.cleared.length = 0

    pipeline.clearSurface(name)

    assert.deepEqual(backend.cleared.slice().sort(),
      [`global_${name}_read`, `global_${name}_write`].sort(),
      `clearSurface(${name}) clears exactly its read/write pair`)
    assert.deepEqual(bindings(pipeline, SURFACES), before, `clearSurface(${name}) rebinds nothing`)
    assert.equal(pipeline.frameIndex, frameIndexBefore, `clearSurface(${name}) is not a frame`)

    const after = frame(pipeline, backend)
    assert.deepEqual(after, baseline, `the frame after clearSurface(${name}) is unchanged`)
    for (const other of SURFACES) {
      assert.ok(pipeline.getOutput(other), `${other} still has an output texture`)
    }
    // The cleared surface is rewritten by this frame, so it holds fresh pixels.
    assert.ok(after.some((p) => p.outputs.color === `global_${name}`),
      `${name} is still written on the next frame`)
  }
})

test('clearing o0 then o1 back to back does not perturb the o2..o4 chains', async () => {
  const { backend, pipeline } = await boot([
    'search synth',
    'noise(seed: 1).write(o0)',
    'noise(seed: 2).write(o1)',
    'noise(seed: 3).write(o2)',
    'noise(seed: 4).write(o3)',
    'noise(seed: 5).write(o4)',
    'render(o4)',
  ])
  const baseline = frame(pipeline, backend)
  assert.deepEqual(blitTargets(baseline),
    ['global_o0', 'global_o1', 'global_o2', 'global_o3', 'global_o4'])

  pipeline.clearSurface('o0')
  pipeline.clearSurface('o1')
  assert.deepEqual(backend.cleared.slice().sort(),
    ['global_o0_read', 'global_o0_write', 'global_o1_read', 'global_o1_write'].sort(),
    'both clears target only o0 and o1')

  const after = frame(pipeline, backend)
  assert.deepEqual(after, baseline, 'cleared outputs do not perturb unrelated chains')
  // o2/o3/o4 were never cleared: each blit still reads the synth emitted for it
  // in this same frame.
  for (const [target, index] of [['o2', 4], ['o3', 6], ['o4', 8]]) {
    const blit = after.find((p) => p.outputs.color === `global_${target}`)
    assert.equal(blit.inputs.src, after[index].outputs.fragColor, `${target} keeps its own chain`)
    assert.ok(after.some((p) => p.outputs.fragColor === blit.inputs.src),
      `${target} source is produced this frame`)
  }
  assert.equal(new Set(after.map((p) => p.inputs.src).filter(Boolean)).size, 5)
})

test('write(none) chains run into global_none only and are untouched by clearing o1', async () => {
  const { backend, pipeline } = await boot([
    'search synth',
    'noise(seed: 11).write(none)',
    'noise(seed: 12).write(none)',
    'noise(seed: 13).write(o1)',
    'noise(seed: 14).write(o5)',
    'render(o5)',
  ])
  const executed = frame(pipeline, backend)

  assert.deepEqual(blitTargets(executed),
    ['global_none', 'global_none', 'global_o1', 'global_o5'],
    'dropped chains never write an oN surface')
  assert.equal(executed.length, 8, 'four synth passes plus four blits')
  const dropped = executed.filter((p) => p.outputs.color === 'global_none')
  assert.equal(dropped.length, 2)
  // Observed compiler shape for write(none): each dropped chain gets its own
  // synth, then a blit whose id is the shared `final_blit_none`, with distinct
  // sources. Pin that: the blits must not collapse onto one source.
  assert.deepEqual(dropped.map((p) => p.id), ['final_blit_none', 'final_blit_none'])
  assert.equal(new Set(dropped.map((p) => p.inputs.src)).size, 2,
    'each dropped chain blits its own synth output')
  for (const blit of dropped) {
    assert.ok(executed.some((p) => p.outputs.fragColor === blit.inputs.src),
      `dropped source ${blit.inputs.src} is produced this frame`)
    assert.ok(!/^global_o\d$/.test(blit.outputs.color))
  }
  const live = executed.filter((p) => /^global_o[15]$/.test(p.outputs.color))
  assert.equal(new Set(live.map((p) => p.inputs.src)).size, 2, 'live blits read distinct chains')

  const baseline = frame(pipeline, backend)
  pipeline.clearSurface('o1')
  assert.deepEqual(backend.cleared.slice().sort(), ['global_o1_read', 'global_o1_write'].sort())
  assert.deepEqual(frame(pipeline, backend), baseline, 'clearing o1 does not disturb the dropped chains')
  assert.ok(pipeline.getOutput('o5'), 'the render surface survives clearing o1')
  assert.ok(pipeline.getOutput('none'), 'the drop surface still exists')
})

test('removing a chain that fed a cleared output drops just that chain on recompile', async () => {
  const { pipeline: before } = await boot([
    'search synth',
    'noise(seed: 1).write(o1)',
    'noise(seed: 2).write(o3)',
    'render(o3)',
  ])
  before.clearSurface('o1')
  assert.deepEqual(before.backend.cleared.slice().sort(), ['global_o1_read', 'global_o1_write'].sort())

  // The delete path recompiles without the o1 chain; the o3 chain must survive
  // intact and nothing may still target global_o1.
  const { backend, pipeline } = await boot([
    'search synth',
    'noise(seed: 2).write(o3)',
    'render(o3)',
  ])
  const executed = frame(pipeline, backend)
  assert.deepEqual(blitTargets(executed), ['global_o3'])
  assert.equal(executed.length, 2, 'only the surviving chain contributes passes')
  assert.ok(!executed.some((p) => p.outputs.color === 'global_o1'))
  assert.equal(executed[1].inputs.src, executed[0].outputs.fragColor)
  assert.ok(pipeline.getOutput('o3'))
  assert.equal(pipeline.graph.renderSurface, 'o3')
})

test('an unwritten `let` chain contributes no pass, and clearing an output keeps it absent', async () => {
  const { graph, backend, pipeline } = await boot([
    'search synth',
    'let dead = noise(seed: 42).blur(radiusX: 1)',
    'noise(seed: 5).write(o1)',
    'noise(seed: 6).write(o3)',
    'render(o3)',
  ])
  assert.equal(graph.passes.length, 4, 'the unwritten let chain contributes no pass')
  const executed = frame(pipeline, backend)
  assert.equal(executed.length, 4)
  assert.deepEqual(blitTargets(executed), ['global_o1', 'global_o3'])

  pipeline.clearSurface('o3')
  assert.deepEqual(backend.cleared.slice().sort(), ['global_o3_read', 'global_o3_write'].sort())
  assert.deepEqual(frame(pipeline, backend), executed, 'the dead let chain stays out of the frame')
  assert.ok(pipeline.getOutput('o1'))
})
