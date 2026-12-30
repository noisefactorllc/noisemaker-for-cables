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

// Returns a detached snapshot. executePass appends into the same
// `backend.executed` array every frame, so handing that array back would make
// a baseline and a later frame the identical object and every
// assert.deepEqual(baseline, later) would pass no matter what changed.
const frame = (pipeline, backend) => {
  backend.executed.length = 0
  backend.cleared.length = 0
  pipeline.render(0)
  return backend.executed.map((pass) => ({
    id: pass.id,
    outputs: { ...pass.outputs },
    inputs: { ...pass.inputs },
  }))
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

test('each clear() statement raises its own S001, and the method form is an unknown effect', async () => {
  let error = null
  try {
    await compileProgram([
      'search synth',
      'noise(seed: 1).write(o0)',
      'clear(o0)',
      'clear(o1)',
      'render(o0)',
    ].join('\n'))
  } catch (err) {
    error = err
  }
  assert.ok(error, 'the program must not compile')
  assert.equal(error.code, 'ERR_COMPILATION_FAILED')
  assert.equal(error.diagnostics.length, 2, 'two clear() statements give two diagnostics')
  assert.deepEqual(error.diagnostics.map((d) => d.code), ['S001', 'S001'])
  assert.deepEqual(error.diagnostics.map((d) => d.severity), ['error', 'error'])
  assert.deepEqual(error.diagnostics.map((d) => d.identifier), ['clear', 'clear'])
  assert.deepEqual(error.diagnostics.map((d) => d.location), [
    { line: 3, column: 1 },
    { line: 4, column: 1 },
  ], 'each diagnostic points at its own statement')
  for (const diagnostic of error.diagnostics) {
    assert.match(diagnostic.message, /explicit write\(\) or write3d\(\) target: 'clear'/)
  }

  // `noise().clear(o0)` is neither a chain nor a statement: it fails as an
  // effect lookup, so no oN surface is ever rebound by name `clear`.
  let methodError = null
  try {
    await compileProgram('search synth\nnoise(seed: 1).clear(o0).write(o0)\nrender(o0)')
  } catch (err) {
    methodError = err
  }
  assert.ok(methodError, 'the method form must not compile')
  assert.equal(methodError.code, 'ERR_COMPILATION_FAILED')
  assert.equal(methodError.diagnostics[0].identifier, 'clear')
  assert.match(methodError.diagnostics[0].message, /Unknown effect: 'clear'/)
})

test('clearSurface ignores names that are not live surfaces, including texture ids', async () => {
  const { backend, pipeline } = await boot([
    'search synth',
    'noise(seed: 1).write(o1)',
    'noise(seed: 2).write(o3)',
    'render(o3)',
  ])
  const baseline = frame(pipeline, backend)
  const textureCount = backend.textures.size
  const surfaceCount = pipeline.surfaces.size

  backend.cleared.length = 0
  // `global_o1` is the backing texture id, not a surface name: the runtime API
  // only resolves keys of the surface map.
  for (const name of ['o8', 'o9', 'bogus', 'global_o1', '', undefined, null, 0]) {
    pipeline.clearSurface(name)
  }

  assert.deepEqual(backend.cleared, [], 'a non-surface name clears no texture')
  assert.equal(backend.textures.size, textureCount, 'no texture is created')
  assert.equal(pipeline.surfaces.size, surfaceCount, 'no surface is registered')
  assert.equal(pipeline.getOutput('o8'), null, 'o8 has no output texture')
  assert.deepEqual(frame(pipeline, backend), baseline, 'the executed path is untouched')
})

test('clearSurface clears the bound pair read-then-write, repeats without churn, and is not a frame', async () => {
  const { backend, pipeline } = await boot([
    'search synth',
    'noise(seed: 1).write(o1)',
    'noise(seed: 2).write(o3)',
    'render(o3)',
  ])
  const baseline = frame(pipeline, backend)
  const textureCount = backend.textures.size
  // Ping-pong swaps the pair at each frame boundary, so the pair a clear must
  // hit is whatever is bound at call time, in read/write order.
  const pair = { ...pipeline.surfaces.get('o1') }

  backend.cleared.length = 0
  pipeline.clearSurface('o1')
  assert.deepEqual(backend.cleared, [pair.read, pair.write], 'read buffer first, then write buffer')

  pipeline.clearSurface('o1')
  assert.deepEqual(backend.cleared, [pair.read, pair.write, pair.read, pair.write],
    'a repeated clear hits the same pair again and does not swap it')
  assert.deepEqual({ ...pipeline.surfaces.get('o1') }, pair, 'clearing leaves the bindings as they were')
  assert.equal(backend.textures.size, textureCount, 'clearing reuses the existing pair')

  const clearsBeforeFrames = backend.cleared.length
  backend.executed.length = 0
  pipeline.render(1)
  assert.equal(backend.cleared.length, clearsBeforeFrames, 'a frame does not clear any surface on its own')
  assert.deepEqual(backend.executed, baseline, 'the frame after two clears is unchanged')

  backend.executed.length = 0
  pipeline.render(2)
  assert.deepEqual(backend.executed, baseline, 'the path stays stable across further frames')
  const output = pipeline.getOutput('o1')
  assert.ok(output, 'the cleared surface still has an output texture')
  assert.ok([pair.read, pair.write].includes(output.id), 'getOutput returns one of the cleared pair')
})

test('an output no chain writes is still a real clearable surface', async () => {
  const readOnly = await boot([
    'search synth',
    'noise(seed: 1).write(o1)',
    'read(o4).write(o2)',
    'render(o2)',
  ])
  const baseline = frame(readOnly.pipeline, readOnly.backend)
  assert.deepEqual(blitTargets(baseline), ['global_o1', 'global_o2'])

  readOnly.backend.cleared.length = 0
  const pair = { ...readOnly.pipeline.surfaces.get('o4') }
  readOnly.pipeline.clearSurface('o4')
  assert.deepEqual(readOnly.backend.cleared, [pair.read, pair.write],
    'o4 has a writer nowhere but is cleared like any surface')
  const after = frame(readOnly.pipeline, readOnly.backend)
  assert.deepEqual(after, baseline, 'clearing an unwritten output moves no pass')
  assert.equal(after[2].inputs.src, 'global_o4', 'the read-back blit still names o4')

  // A render target that no chain writes is materialized but never produced.
  const { graph, backend, pipeline } = await boot([
    'search synth',
    'noise(seed: 1).write(o1)',
    'render(o7)',
  ])
  assert.equal(graph.renderSurface, 'o7')
  const rendered = frame(pipeline, backend)
  assert.deepEqual(blitTargets(rendered), ['global_o1'], 'nothing is blitted to the render target')
  assert.equal(pipeline.getOutput().id, pipeline.getOutput('o7').id,
    'getOutput() resolves the render surface even with no writer')

  backend.cleared.length = 0
  const renderPair = { ...pipeline.surfaces.get('o7') }
  pipeline.clearSurface('o7')
  assert.deepEqual(backend.cleared, [renderPair.read, renderPair.write])
  assert.deepEqual(frame(pipeline, backend), rendered, 'the unwritten render target contributes nothing')
})

test('`none` is clearable exactly when a write(none) chain materialized it', async () => {
  const absent = await boot([
    'search synth',
    'noise(seed: 1).write(o1)',
    'render(o1)',
  ])
  absent.backend.cleared.length = 0
  absent.pipeline.clearSurface('none')
  assert.deepEqual(absent.backend.cleared, [], 'no write(none) chain means no none surface')
  assert.equal(absent.pipeline.surfaces.has('none'), false)

  const { backend, pipeline } = await boot([
    'search synth',
    'noise(seed: 11).write(none)',
    'noise(seed: 12).write(none)',
    'noise(seed: 13).write(o1)',
    'render(o1)',
  ])
  const baseline = frame(pipeline, backend)
  assert.equal(blitTargets(baseline).filter((t) => t === 'global_none').length, 2)

  backend.cleared.length = 0
  const pair = { ...pipeline.surfaces.get('none') }
  pipeline.clearSurface('none')
  assert.deepEqual(backend.cleared, [pair.read, pair.write],
    'the drop surface is addressed like any other surface')

  const after = frame(pipeline, backend)
  assert.deepEqual(after, baseline, 'the dropped chains keep both blits on the next frame')
  assert.equal(blitTargets(after).filter((t) => t === 'global_none').length, 2)
  assert.equal(new Set(after.filter((p) => p.outputs.color === 'global_none').map((p) => p.inputs.src)).size, 2)
})

test('clearSurface before the first frame clears the pair createSurfaces bound', async () => {
  const { backend, pipeline } = await boot([
    'search synth',
    'noise(seed: 1).write(o1)',
    'noise(seed: 2).write(o3)',
    'render(o3)',
  ])
  assert.equal(pipeline.frameIndex, 0, 'no frame has run yet')
  const textureCount = backend.textures.size
  const pair = { ...pipeline.surfaces.get('o1') }
  assert.equal(pipeline.getOutput('o1').id, pair.read, 'before any frame the read buffer is the output')

  backend.cleared.length = 0
  pipeline.clearSurface('o1')
  assert.deepEqual(backend.cleared, [pair.read, pair.write],
    'a pre-frame clear hits the initial pair in read-then-write order')
  pipeline.clearSurface('o1')
  assert.equal(backend.cleared.length, 4, 'repeating it before the first frame clears again')
  assert.equal(backend.textures.size, textureCount, 'a pre-frame clear allocates no texture')
  assert.deepEqual({ ...pipeline.surfaces.get('o1') }, pair, 'a pre-frame clear does not rebind')
  assert.equal(pipeline.frameIndex, 0, 'a pre-frame clear is not a frame')

  const executed = frame(pipeline, backend)
  assert.deepEqual(blitTargets(executed), ['global_o1', 'global_o3'],
    'both chains still run after a pre-frame clear')
  assert.equal(pipeline.frameIndex, 1)
  // The frame wrote o1, so the pair swapped and the output follows the write.
  assert.equal(pipeline.getOutput('o1').id, pair.write,
    'after one frame the output is the buffer just written')
})

test('a surface two chains write swaps its pair each frame, and a clear follows the live binding', async () => {
  const { backend, pipeline } = await boot([
    'search synth',
    'noise(seed: 1).write(o1)',
    'noise(seed: 2).write(o1)',
    'render(o1)',
  ])
  const initial = { ...pipeline.surfaces.get('o1') }

  const first = frame(pipeline, backend)
  const writes = first.filter((p) => p.outputs.color === 'global_o1')
  assert.equal(writes.length, 2, 'both chains blit to the one surface')
  assert.equal(new Set(writes.map((p) => p.inputs.src)).size, 2, 'each blit reads a distinct synth')
  assert.deepEqual({ ...pipeline.surfaces.get('o1') }, { ...initial, read: initial.write, write: initial.read },
    'one frame swaps the pair')

  backend.cleared.length = 0
  pipeline.clearSurface('o1')
  assert.deepEqual(backend.cleared, [initial.write, initial.read],
    'after a frame the clear order follows the swapped binding, not the initial one')

  const second = frame(pipeline, backend)
  assert.deepEqual(second, first, 'the two-writer path is stable across frames')
  const swappedBack = pipeline.surfaces.get('o1')
  assert.deepEqual({ read: swappedBack.read, write: swappedBack.write },
    { read: initial.read, write: initial.write }, 'the pair swaps back on the next frame')
})

test('a backend without clearTexture makes clearSurface a silent no-op', async () => {
  const { backend, pipeline } = await boot([
    'search synth',
    'noise(seed: 1).write(o1)',
    'noise(seed: 2).write(o3)',
    'render(o3)',
  ])
  // Some backends expose no clear hook (and the runtime must not assume one).
  backend.clearTexture = undefined
  const pair = { ...pipeline.surfaces.get('o1') }
  const frameIndexBefore = pipeline.frameIndex
  const textureCount = backend.textures.size

  assert.doesNotThrow(() => pipeline.clearSurface('o1'), 'a missing hook is not an error')
  assert.equal(backend.cleared.length, 0, 'nothing was recorded')
  assert.deepEqual({ ...pipeline.surfaces.get('o1') }, pair, 'the pair is left as it was')
  assert.equal(pipeline.frameIndex, frameIndexBefore, 'a no-op clear is still not a frame')
  assert.equal(backend.textures.size, textureCount, 'a no-op clear allocates nothing')

  const executed = frame(pipeline, backend)
  assert.deepEqual(blitTargets(executed), ['global_o1', 'global_o3'],
    'the graph still renders normally without a clear hook')
})

test('an indented clear() reports the column of its own identifier, and clear(none) is S001 too', async () => {
  let error = null
  try {
    await compileProgram([
      'search synth',
      'noise(seed: 1).write(o0)',
      '  clear(o0)',
      '\tclear(o1)',
      'clear()',
      'render(o0)',
    ].join('\n'))
  } catch (err) {
    error = err
  }
  assert.ok(error, 'the indented program must not compile')
  assert.equal(error.code, 'ERR_COMPILATION_FAILED')
  assert.deepEqual(error.diagnostics.map((d) => d.location), [
    { line: 3, column: 3 },
    { line: 4, column: 2 },
    { line: 5, column: 1 },
  ], 'each diagnostic points at its own effect, whatever the indentation')
  assert.deepEqual(error.diagnostics.map((d) => d.identifier), ['clear', 'clear', 'clear'],
    'a bare clear() with no surface is still the clear effect')
  for (const diagnostic of error.diagnostics) {
    assert.equal(diagnostic.code, 'S001')
    assert.equal(diagnostic.severity, 'error')
    assert.match(diagnostic.message, /explicit write\(\) or write3d\(\) target: 'clear'/)
  }

  let noneError = null
  try {
    await compileProgram('search synth\nnoise(seed: 1).write(o0)\nclear(none)\nrender(o0)')
  } catch (err) {
    noneError = err
  }
  assert.ok(noneError, 'clear(none) must not compile either')
  assert.equal(noneError.code, 'ERR_COMPILATION_FAILED')
  assert.deepEqual(noneError.diagnostics.map((d) => d.code), ['S001'],
    'naming the drop surface does not make clear() a statement')
  assert.equal(noneError.diagnostics[0].identifier, 'clear')
})
