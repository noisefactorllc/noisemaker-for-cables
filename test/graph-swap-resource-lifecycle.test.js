// Focused unit tests for the 1.5.46 stable-core resource lifecycle ports:
// - asyncInit overlay uploads coalesce per frame and flush once (_pendingAsyncUploads)
// - a refused graph swap hands accepted texture records back intact (swapGraph parking)
// - WebGPU releaseProgram destroys program resources once and spares the shared module
import assert from 'node:assert/strict'
import { test } from 'node:test'

function installTestDomShim(target = globalThis) {
  target.HTMLElement ||= class {}
  target.customElements ||= { define() {}, get() {}, whenDefined() { return Promise.resolve() } }
  target.window ||= target
  target.document ||= {
    createElement() {
      return { appendChild() {}, getContext() { return null }, setAttribute() {}, style: {} }
    },
    createElementNS() { return { style: {} } },
    head: { appendChild() {} },
    body: { appendChild() {} },
  }
}
installTestDomShim(globalThis)

const {
  compileGraph,
  recompile,
  Pipeline,
  Backend,
  Effect,
  registerEffect,
  registerOp,
  registerStarterOps,
  WebGPUBackend,
} = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

class RecordingBackend extends Backend {
  constructor() {
    super(null)
    this.executed = []
    this.uploads = []
    this.destroyLog = []
  }
  async init() {}
  createTexture(id, spec) {
    if (this.failCreate) throw new Error('createTexture failed for test')
    this.textures.set(id, { id, width: spec.width, height: spec.height, format: spec.format })
    return this.textures.get(id)
  }
  createTexture3D(id, spec) {
    this.textures.set(id, { id, width: spec.width, height: spec.height, depth: spec.depth, format: spec.format, is3D: true })
    return this.textures.get(id)
  }
  destroyTexture(id) {
    this.destroyLog.push(id ?? null)
    this.textures.delete(id)
  }
  updateTextureFromSource(texId, source) { this.uploads.push({ texId, source }) }
  async compileProgram(id, spec) { return { handle: id, type: spec.type } }
  executePass(pass) { this.executed.push(pass) }
  beginFrame() {}
  endFrame() {}
  resize() {}
  async readPixels() { return { width: 1, height: 1, data: new Uint8Array(4) } }
  getName() { return 'Recording' }
  static isAvailable() { return true }
}

function probeDef(name, func, asyncInit, texWidth) {
  return {
    name,
    namespace: 'synth',
    func,
    description: `${func} probe used by tests`,
    tags: ['util'],
    globals: {},
    textures: { acc: { width: texWidth || 32, height: texWidth || 32, format: 'rgba16f' } },
    shaders: {
      probe: {
        fragment: `#version 300 es\nprecision highp float;\nout vec4 fragColor;\nvoid main() { fragColor = vec4(0.0); }`,
        wgsl: `@fragment\nfn main() -> @location(0) vec4<f32> {\n    return vec4f(0.0);\n}`,
        fragmentEntryPoint: 'main',
      },
    },
    passes: [{ name: 'probePass', program: 'probe', inputs: {}, outputs: { color: 'acc' } }],
    asyncInit,
  }
}

function registerProbe(def) {
  const probe = new Effect(def)
  probe.shaders = def.shaders
  registerEffect(def.func, probe)
  registerEffect(`synth.${def.func}`, probe)
  registerOp(`synth.${def.func}`, { name: def.func, args: [] })
  registerStarterOps([`synth.${def.func}`])
}

function pipelineFor(dsl) {
  const graph = compileGraph(dsl)
  graph.renderSurface = null
  const backend = new RecordingBackend()
  const pipeline = new Pipeline(graph, backend)
  return { pipeline, backend, graph }
}

// --- 1. frame coalescing (_pendingAsyncUploads) ---
let releaseUploadProbe = null
registerProbe(probeDef('Async Upload Probe', 'asyncUploadProbe', (context) => {
  return new Promise((resolve) => {
    releaseUploadProbe = () => {
      context.updateTexture('acc', { __canvas: 1 })
      context.updateTexture('acc', { __canvas: 2 })
      resolve()
    }
  })
}, 64))
// A starter effect without asyncInit, for the graph-swap test's initial graph.
registerProbe(probeDef('Async Swap Plain', 'asyncSwapPlain'))
// A second texture name, so a swap away from it produces a replaced texture id.
registerProbe({
  ...probeDef('Async Swap Bare', 'asyncSwapBare'),
  textures: { out2: { width: 32, height: 32, format: 'rgba16f' } },
  passes: [{ name: 'probePass', program: 'probe', inputs: {}, outputs: { color: 'out2' } }],
})

const tick = () => new Promise((resolve) => setTimeout(resolve, 10))

test('asyncInit overlay uploads coalesce into one backend upload per flush', async () => {
  const dsl = `search synth\nasyncUploadProbe().write(o0)\nrender(o0)`
  const { pipeline, backend } = pipelineFor(dsl)
  const nodeId = 'n0'
  await pipeline.init(64, 64)
  // asyncInit is pending: the two updateTexture calls must be parked, not uploaded
  await tick()
  assert.equal(backend.uploads.length, 0, 'pending uploads must not reach the backend before a flush')
  // a second node cancels its own pending uploads
  pipeline._startAsyncInit('n1', {
    asyncInit: (ctx) => { ctx.updateTexture('acc', { __canvas: 3 }); return new Promise(() => {}) },
    globals: {},
  })
  await tick()
  assert.equal(backend.uploads.length, 0, 'an incomplete asyncInit must not upload either')
  pipeline._asyncRenders.get('n1')()
  pipeline._flushPendingAsyncUploads('n1')
  assert.equal(backend.uploads.length, 0, 'a cancelled node must never upload')
  // release the first node: two updates for one texture coalesce into one upload
  releaseUploadProbe()
  await pipeline._asyncInitPromises.get(nodeId)
  assert.equal(backend.uploads.length, 1, 'two updates for one texture must coalesce into one backend upload')
  const accId = Array.from(pipeline.collectGraphTextureIds()).find((id) => id.endsWith('_acc'))
  assert.equal(backend.uploads[0].texId, accId, 'the effect-local name maps to the graph-scoped id')
  assert.equal(backend.uploads[0].source.__canvas, 2, 'the last update wins')
  // the completion cleanup must not double-flush
  await tick()
  assert.equal(backend.uploads.length, 1, 'completion must not re-upload flushed textures')
})

// --- 2. refused swap hands accepted texture records back ---
test('a refused graph swap keeps the accepted graph and does not destroy its textures', async () => {
  const dslA = `search synth\nasyncSwapPlain().write(o0)\nrender(o0)`
  const { pipeline, backend } = pipelineFor(dslA)
  await pipeline.init(64, 64)
  const acceptedGraph = pipeline.graph
  const acceptedTexIds = pipeline.collectGraphTextureIds()
  const accId = Array.from(acceptedTexIds).find((id) => id.endsWith('_acc'))
  assert.ok(accId, 'the accepted graph owns an effect-local texture')
  const acceptedRecord = backend.textures.get(accId)
  assert.ok(acceptedRecord, 'the accepted texture record is live before the swap')

  const destroysBefore = backend.destroyLog.length
  backend.failCreate = true
  const swapped = recompile(pipeline, `search synth\nasyncUploadProbe().write(o0)\nrender(o0)`)
  assert.equal(swapped, null, 'the candidate swap must be refused')
  assert.equal(pipeline.graph, acceptedGraph, 'a refused swap keeps the accepted graph')
  // accepted textures were parked during the candidate phase and handed back
  assert.equal(backend.textures.get(accId), acceptedRecord, 'the accepted record survives the refused swap intact')
  const parkedKeys = Array.from(backend.textures.keys()).filter((k) => k.startsWith('__swapped_out'))
  assert.equal(parkedKeys.length, 0, 'no parked keys may remain after the rollback')
  // the real destroy of accepted textures never ran: only the candidate texture was reclaimed
  const destroyed = backend.destroyLog.slice(destroysBefore)
  assert.ok(destroyed.every((id) => id === null || !acceptedTexIds.has(id)),
    'a refused swap must not really destroy accepted textures')
  // a healthy recompile still succeeds once the backend recovers
  backend.failCreate = false
  const ok = recompile(pipeline, `search synth\nasyncUploadProbe().write(o0)\nrender(o0)`)
  assert.ok(ok, 'the same swap succeeds once the backend recovers')
  assert.notEqual(pipeline.graph, acceptedGraph, 'the healthy swap installs the candidate graph')
})

// --- 4. a successful swap destroys the replaced texture outside in-flight work ---
test('a successful graph swap destroys the replaced texture outside in-flight work', async () => {
  const dslA = `search synth\nasyncSwapPlain().write(o0)\nrender(o0)`
  const { pipeline, backend } = pipelineFor(dslA)
  await pipeline.init(64, 64)
  const replacedId = 'node_0_acc'
  const replacedRecord = backend.textures.get(replacedId)
  assert.ok(replacedRecord, 'the replaced texture record is live before the swap')
  const destroysBefore = backend.destroyLog.filter((id) => id === replacedId).length
  const swapped = recompile(pipeline, `search synth\nasyncSwapBare().write(o0)\nrender(o0)`)
  assert.ok(swapped, 'the swap succeeds')
  assert.ok(!pipeline.collectGraphTextureIds().has(replacedId), 'the replaced id leaves the active set')
  assert.equal(backend.destroyLog.filter((id) => id === replacedId).length, destroysBefore, 'the swap must not destroy the replaced GL texture in flight')
  assert.equal(backend.textures.get(replacedId), replacedRecord, 'the record stays reachable for dispose until the frame-boundary drain runs')
  await pipeline.render(0)
  assert.equal(backend.destroyLog.filter((id) => id === replacedId).length, destroysBefore + 1, 'the frame-boundary drain reclaims the GL texture exactly once after in-flight work ends')
  assert.ok(!backend.textures.has(replacedId), 'the reclaimed GL texture record leaves the backend map')
  await pipeline.render(0)
  await pipeline.dispose()
  assert.equal(backend.destroyLog.filter((id) => id === replacedId).length, destroysBefore + 1, 'later frames and dispose must not double-destroy the reclaimed GL texture')
})

// --- 3. WebGPU releaseProgram ---
test('WebGPU releaseProgram destroys program resources once and spares the default module', () => {
  const destroyed = []
  const track = (name) => ({ destroy() { destroyed.push(name) } })
  const defaultVertexModule = { destroy() { destroyed.push('default') } }
  const program = {
    pipelineCache: new Map([['a', track('pipelineCache.a')]]),
    pipelines: new Map([['b', track('pipelines.b')]]),
    pipeline: track('pipeline'),
    module: track('module'),
    fragmentModule: track('fragmentModule'),
    vertexModule: track('vertexModule'),
  }
  const fake = { defaultVertexModule }
  WebGPUBackend.prototype.releaseProgram.call(fake, program)
  assert.deepEqual(destroyed.sort(),
    ['fragmentModule', 'module', 'pipeline', 'pipelineCache.a', 'pipelines.b', 'vertexModule'].sort())
  assert.equal(program.pipelineCache.size, 0, 'the pipeline cache is cleared')
  assert.equal(program.pipelines.size, 0, 'the pipeline map is cleared')
  assert.equal(program.pipeline, null, 'the live pipeline reference is dropped')
  assert.ok(!destroyed.includes('default'), 'the shared default vertex module is never destroyed')
})
