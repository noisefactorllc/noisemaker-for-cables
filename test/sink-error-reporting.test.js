// Ported from upstream noisemaker's shaders/tests/test_pipeline.js
// ("FIX: pass a sink's isolated errors to its optional onError", vendored at
// Build db2173e3): the pipeline reports each error that a sink's configure(),
// deferRender() or submit() throws to that sink's optional onError(error)
// method, while rendering and the other sinks continue unchanged. Sinks
// without onError keep the previous counted-and-isolated behavior, and an
// onError that throws stays isolated from rendering.
import assert from 'node:assert/strict'
import { test } from 'node:test'

function installTestDomShim(target = globalThis) {
  target.HTMLElement ||= class {}
  target.customElements ||= {
    define() {},
    get() {},
    whenDefined() {
      return Promise.resolve()
    },
  }
  target.window ||= target
  target.document ||= {
    createElement() {
      return {
        appendChild() {},
        getContext() {
          return null
        },
        setAttribute() {},
        style: {},
      }
    },
    createElementNS() {
      return { style: {} }
    },
    head: { appendChild() {} },
    body: { appendChild() {} },
  }
}

installTestDomShim(globalThis)

const { Backend, Pipeline } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

class MockBackend extends Backend {
  constructor() {
    super(null)
  }

  async init() {}

  createTexture(id, spec) {
    this.textures.set(id, {
      id,
      handle: `mock_texture_${id}`,
      width: spec.width,
      height: spec.height,
      format: spec.format,
    })
    return this.textures.get(id)
  }

  destroyTexture(id) {
    this.textures.delete(id)
  }

  async compileProgram(id, spec) {
    this.programs.set(id, {
      handle: `mock_program_${id}`,
      type: spec.type || 'render',
    })
    return this.programs.get(id)
  }

  executePass() {}

  beginFrame() {}

  endFrame() {}

  resize() {}

  async readPixels(textureId) {
    const texture = this.textures.get(textureId)
    return {
      width: texture?.width ?? 1,
      height: texture?.height ?? 1,
      data: new Uint8Array(4),
    }
  }

  getName() {
    return 'Mock'
  }

  static isAvailable() {
    return true
  }
}

test('pinned core Pipeline reports a sink isolated errors to its optional onError', async () => {
  installTestDomShim()
  const backend = new MockBackend()
  const pipeline = new Pipeline({ passes: [], textures: new Map(), renderSurface: 'o0' }, backend)
  await pipeline.init(320, 240)

  const configureError = new Error('configure failed')
  const deferError = new Error('defer probe failed')
  const submitError = new Error('submit failed')
  const reported = []
  let failing = false
  const failed = {
    configure() { if (failing) throw configureError },
    deferRender() { if (failing) throw deferError; return false },
    submit() { if (failing) throw submitError; return true },
    close() {},
    onError(error) { reported.push(['failed', error]) },
  }
  // A sink without onError fails exactly as before: counted and isolated.
  const silent = {
    configure() { if (failing) throw new Error('silent configure failed') },
    submit() { if (failing) throw new Error('silent submit failed'); return true },
    close() {},
  }
  // A sink whose reporter throws does not stop the resize or the frame.
  let reporterCalls = 0
  const throwingReporter = {
    configure() { if (failing) throw new Error('configure failed again') },
    submit() { return true },
    close() {},
    onError() {
      reporterCalls++
      throw new Error('reporter failed')
    },
  }
  // A sink that does not fail sees the same calls as before and no report.
  const healthyCalls = []
  const healthy = {
    configure(descriptor) { healthyCalls.push(['configure', descriptor.width, descriptor.height]) },
    deferRender() { healthyCalls.push(['deferRender']); return false },
    submit(textureId, timestamp) { healthyCalls.push(['submit', timestamp]); return true },
    close() {},
    onError(error) { reported.push(['healthy', error]) },
  }
  pipeline.addSink(failed)
  pipeline.addSink(silent)
  pipeline.addSink(throwingReporter)
  pipeline.addSink(healthy)
  healthyCalls.length = 0
  failing = true

  pipeline.resize(640, 480)
  const deferred = pipeline.shouldDeferRender()
  pipeline.render(0, 7)

  assert.equal(deferred, false, 'A throwing deferRender must not defer the frame')
  assert.deepEqual(
    reported.map(([sink, error]) => [sink, error]),
    [
      ['failed', configureError],
      ['failed', deferError],
      ['failed', submitError],
    ],
    'Each error must reach only the sink that threw it',
  )
  assert.equal(reporterCalls, 1, 'The throwing reporter must receive its configure error once')
  assert.deepEqual(
    healthyCalls,
    [['configure', 640, 480], ['deferRender'], ['submit', 7]],
    'A sink that does not fail must see the same calls',
  )
  const stats = pipeline.sinkManager.stats
  const expected = [
    [failed, { accepted: 0, dropped: 0, failed: 3 }],
    [silent, { accepted: 0, dropped: 0, failed: 2 }],
    [throwingReporter, { accepted: 1, dropped: 0, failed: 1 }],
    [healthy, { accepted: 1, dropped: 0, failed: 0 }],
  ]
  for (const [sink, counts] of expected) {
    assert.deepEqual(stats.get(sink), counts, 'Unexpected sink counters')
  }
  const resizedTexture = backend.textures.get('global_o0_read')
  assert.ok(resizedTexture, 'Resize did not produce the presented global surface')
  assert.equal(resizedTexture.width, 640)
  assert.equal(resizedTexture.height, 480)
})

test('a sink remover is idempotent and drops the sink counters on first call', async () => {
  const backend = new MockBackend()
  const pipeline = new Pipeline({ passes: [], textures: new Map(), renderSurface: 'o0' }, backend)
  await pipeline.init(64, 64)

  const closed = []
  let failing = false
  const sink = {
    configure() { if (failing) throw new Error('configure failed') },
    submit() { return true },
    close() { closed.push('close') },
  }
  const remove = pipeline.addSink(sink)
  failing = true
  pipeline.resize(128, 128)
  assert.deepEqual(pipeline.sinkManager.stats.get(sink), { accepted: 0, dropped: 0, failed: 1 })

  // Adding to an already-configured manager configures at once; a throw there
  // escapes addSink as-is and must not leave a half-registered sink behind.
  const late = {
    configure() { throw new Error('late configure failed') },
    submit() { return true },
    close() {},
  }
  assert.throws(() => pipeline.addSink(late), /late configure failed/)
  assert.equal(pipeline.sinkManager.stats.has(late), false, 'A rejected sink must keep no counters')
  assert.deepEqual(pipeline.sinkManager.stats.get(sink), { accepted: 0, dropped: 0, failed: 1 })

  remove()
  remove()
  assert.deepEqual(closed, ['close'], 'Removal must close the sink exactly once')
  assert.equal(pipeline.sinkManager.stats.has(sink), false, 'A removed sink must not keep counters')
  assert.equal(pipeline.sinkManager.stats.size, 0, 'No counters may outlive their sink')

  // The frame keeps rendering after the failing sink is gone.
  pipeline.render(0, 0)
})

test('only a literal true defers the frame and a non-Error throw is still counted', async () => {
  const backend = new MockBackend()
  const pipeline = new Pipeline({ passes: [], textures: new Map(), renderSurface: 'o0' }, backend)
  await pipeline.init(64, 64)

  const reported = []
  const truthyDefer = {
    configure() {},
    deferRender() { return 1 },
    submit() { return true },
    close() {},
    onError(error) { reported.push(error) },
  }
  const throwNull = {
    configure() {},
    deferRender() { throw null },
    submit() { return true },
    close() {},
    onError(error) { reported.push(error) },
  }
  pipeline.addSink(truthyDefer)
  pipeline.addSink(throwNull)

  assert.equal(pipeline.shouldDeferRender(), false, 'A non-boolean return must not defer the frame')
  pipeline.render(0, 0)

  assert.equal(reported.length, 1, 'A throw of null must still reach onError once')
  assert.equal(reported[0], null, 'The reported value must be the thrown value, not a wrapper')
  assert.deepEqual(pipeline.sinkManager.stats.get(truthyDefer), { accepted: 1, dropped: 0, failed: 0 })
  assert.deepEqual(pipeline.sinkManager.stats.get(throwNull), { accepted: 1, dropped: 0, failed: 1 })
})
