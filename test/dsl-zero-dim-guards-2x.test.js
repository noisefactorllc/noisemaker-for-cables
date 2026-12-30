import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createProgramController } from '../src/controller/program-controller.js'

function capabilityReport(maxTextureSize) {
  return {
    cglCacheCompatible: true,
    extensions: { colorBufferFloat: true, floatBlend: true, floatTextureLinear: true },
    failures: [],
    issues: [],
    limits: {
      maxColorAttachments: 4,
      maxDrawBuffers: 4,
      maxTextureSize,
      maxTextureUnits: 9,
      maxUniformBlockSize: 16_384,
      maxUniformBufferBindings: 8,
    },
    supported: true,
    webgl2: true,
  }
}

function assertUsableSize(size, label) {
  assert.ok(size, `${label}: a size must be reported`)
  for (const key of ['width', 'height']) {
    assert.ok(Number.isInteger(size[key]), `${label}: ${key} must be an integer, got ${size[key]}`)
    assert.ok(size[key] > 0, `${label}: ${key} must be positive, got ${size[key]}`)
  }
}

function createHarness({ maxTextureSize = 4096 } = {}) {
  const resizes = []
  const sizes = []
  const gl = {}
  const canvas = { height: 64, width: 64 }
  const cgl = { CGL: {}, canvas, canvasHeight: 64, canvasWidth: 64, currentProgram: {}, gl }
  const engine = {
    Pipeline: class {
      constructor(_graph, backend) {
        this.backend = backend
      }
      resolveProgramSpec() {
        return { source: 'pass' }
      }
      resize(width, height) {
        resizes.push({ height, width })
        this.backend.width = width
        this.backend.height = height
      }
      setAudioState() {}
      setMidiState() {}
      dispose() {
        this.backend.destroy()
      }
      render() {
        this.backend.presentedTextureId = 'surface'
      }
    },
    async compileProgram(dsl) {
      return {
        dsl,
        passes: [{ id: 'pass_0', program: 'pass' }],
        programs: new Map([['pass', { source: 'pass' }]]),
        renderSurface: 'o0',
      }
    },
  }
  const controller = createProgramController({
    CGL: {},
    backendFactory: () => ({
      capabilities: { maxTextureSize },
      compileProgram: async () => {},
      destroy() {},
      getPresentedTextureInfo() {
        return { format: 'rgba16f', handle: 'h', height: this.height, id: 'surface', width: this.width }
      },
      async init() {},
      maxTextureUnits: 4,
      async updateTextureFromSource() {},
    }),
    bindInputTexture: () => {},
    cgl,
    capabilityInspector: () => capabilityReport(maxTextureSize),
    canvas,
    createOutputTexture: ({ height, width }) => {
      // Stands in for the CGL/atlas allocator: 0x0 or fractional dims are a RangeError there.
      if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
        throw new RangeError(`texture size must be positive integers, got ${width}x${height}`)
      }
      sizes.push({ height, width })
      return { delete() {}, height, tex: { id: 'out' }, width }
    },
    destroyOutputTexture: () => {},
    engineLoader: async () => engine,
    outputCopierFactory: ({ createTexture }) => {
      let texture = null
      return {
        copy: () => texture,
        dispose() {},
        getTexture: () => texture,
        resize(width, height) {
          if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
            throw new RangeError(`output size must be positive integers, got ${width}x${height}`)
          }
          texture = createTexture({ height, width })
          return texture
        },
      }
    },
    prepareGLState: () => {},
    stateGuard: (_gl, _cgl, callback) => callback(),
  })
  return { controller, resizes, sizes }
}

test('zero, negative and non-finite manual sizes resolve to usable dimensions instead of throwing', async () => {
  const requests = [
    [0, 0],
    [-8, -4],
    [Number.NaN, Number.NaN],
    [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY],
    [0, 32],
    [16, Number.NaN],
  ]
  for (const [width, height] of requests) {
    const harness = createHarness()
    const state = await harness.controller.configure({
      dsl: 'a',
      size: { height, mode: 'manual', width },
    })
    const label = `${width}x${height}`
    assert.equal(state.error, null, `${label}: unexpected error ${state.error?.message}`)
    assert.equal(state.ready, true, `${label}: controller must stay ready`)
    assertUsableSize(state.activeSize, label)
    for (const resize of harness.resizes) assertUsableSize(resize, `${label} pipeline.resize`)
    for (const size of harness.sizes) assertUsableSize(size, `${label} allocation`)
    assert.ok(harness.resizes.length > 0, `${label}: pipeline must be sized`)
  }
})

test('a sub-pixel device maxTextureSize is not treated as a real limit', async () => {
  for (const maxTextureSize of [0.01, 0.5, 0.99]) {
    const harness = createHarness({ maxTextureSize })
    const state = await harness.controller.configure({
      dsl: 'a',
      size: { height: 64, mode: 'manual', width: 64 },
    })
    const label = `maxTextureSize=${maxTextureSize}`
    assert.equal(state.error, null, `${label}: unexpected error ${state.error?.message}`)
    assert.equal(state.ready, true, `${label}: controller must stay ready`)
    assert.deepEqual(state.activeSize, { height: 64, width: 64 }, `${label}: request must survive`)
    assert.deepEqual(harness.resizes.at(-1), { height: 64, width: 64 }, `${label}: pipeline must keep the request`)
    assert.deepEqual(harness.sizes.at(-1), { height: 64, width: 64 }, `${label}: allocation must keep the request`)
  }
})

test('a 0x0 resize attempt keeps the previous active size, texture and readiness', async () => {
  const harness = createHarness()
  const first = await harness.controller.configure({
    dsl: 'a',
    size: { height: 64, mode: 'manual', width: 64 },
  })
  assert.deepEqual(first.activeSize, { height: 64, width: 64 })
  const previousTexture = harness.controller.getState().texture

  const resized = await harness.controller.setSize({ height: 0, mode: 'manual', width: 0 })
  assert.deepEqual(resized.activeSize, { height: 64, width: 64 })
  assert.equal(resized.ready, true)
  assert.equal(harness.controller.getState().texture, previousTexture)
  for (const resize of harness.resizes) assertUsableSize(resize, 'resize')
  for (const size of harness.sizes) assertUsableSize(size, 'allocation')
})

test('a single degenerate axis is repaired without discarding the other axis', async () => {
  const requests = [
    [{ height: 48, mode: 'manual', width: 0 }, { height: 48, width: 1 }],
    [{ height: 0, mode: 'manual', width: 48 }, { height: 1, width: 48 }],
    [{ height: 48, mode: 'manual', width: Number.NaN }, { height: 48, width: 1 }],
    [{ mode: 'manual', width: 48 }, { height: 64, width: 48 }],
  ]
  for (const [size, expected] of requests) {
    const harness = createHarness()
    const state = await harness.controller.configure({ dsl: 'a', size })
    const label = `${size.width}x${size.height}`
    assert.equal(state.error, null, `${label}: unexpected error ${state.error?.message}`)
    assert.deepEqual(state.activeSize, expected, `${label}: surviving axis must be preserved`)
    for (const resize of harness.resizes) assertUsableSize(resize, `${label} pipeline.resize`)
    for (const allocation of harness.sizes) assertUsableSize(allocation, `${label} allocation`)
  }
})

test('fractional and string dimensions floor to whole pixels and never reach 0', async () => {
  const requests = [
    [{ height: 32.8, mode: 'manual', width: 16.7 }, { height: 32, width: 16 }],
    [{ height: 0.9, mode: 'manual', width: 0.9 }, { height: 1, width: 1 }],
    [{ height: '32', mode: 'manual', width: '48' }, { height: 32, width: 48 }],
  ]
  for (const [size, expected] of requests) {
    const harness = createHarness()
    const state = await harness.controller.configure({ dsl: 'a', size })
    const label = `${String(size.width)}x${String(size.height)}`
    assert.deepEqual(state.activeSize, expected, `${label}: floored size must stay usable`)
    assert.deepEqual(harness.resizes.at(-1), expected, `${label}: pipeline must be sized once`)
    assert.deepEqual(harness.sizes.at(-1), expected, `${label}: allocation must match`)
  }
})

test('unusable device maxima leave the requested size alone instead of forcing 1x1', async () => {
  for (const maxTextureSize of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    const harness = createHarness({ maxTextureSize })
    const state = await harness.controller.configure({
      dsl: 'a',
      size: { height: 96, mode: 'manual', width: 128 },
    })
    const label = `maxTextureSize=${String(maxTextureSize)}`
    assert.equal(state.error, null, `${label}: unexpected error ${state.error?.message}`)
    assert.deepEqual(state.activeSize, { height: 96, width: 128 }, label)
  }
})

test('a device maximum floors before clamping so it never reports a size above the limit', async () => {
  const cases = [
    [100.9, { height: 100, width: 100 }],
    [1.9, { height: 1, width: 1 }],
    [4, { height: 4, width: 4 }],
  ]
  for (const [maxTextureSize, expected] of cases) {
    const harness = createHarness({ maxTextureSize })
    const state = await harness.controller.configure({
      dsl: 'a',
      size: { height: 500, mode: 'manual', width: 500 },
    })
    const label = `maxTextureSize=${maxTextureSize}`
    assert.deepEqual(state.activeSize, expected, label)
    assert.deepEqual(state.requestedSize, { height: 500, mode: 'manual', width: 500 }, `${label}: request is kept`)
    assert.deepEqual(harness.resizes.at(-1), expected, `${label}: pipeline must match the clamp`)
  }
})

test('repeated degenerate resizes neither reallocate nor lose the last usable size', async () => {
  const harness = createHarness()
  await harness.controller.configure({ dsl: 'a', size: { height: 40, mode: 'manual', width: 40 } })
  const texture = harness.controller.getState().texture
  for (const [width, height] of [[0, 0], [Number.NaN, Number.NaN], [-4, -4], [0.5, 0.5]]) {
    const state = await harness.controller.setSize({ height, mode: 'manual', width })
    assert.deepEqual(state.activeSize, { height: 40, width: 40 }, `${width}x${height} must be ignored`)
    assert.equal(state.texture, texture, `${width}x${height} must not swap the texture`)
  }
  assert.equal(harness.resizes.length, 1, 'only the initial usable size may resize the pipeline')
  assert.equal(harness.sizes.length, 1, 'only the initial usable size may allocate')

  const recovered = await harness.controller.setSize({ height: 20, mode: 'manual', width: 30 })
  assert.deepEqual(recovered.activeSize, { height: 20, width: 30 }, 'a usable resize must still apply')
})

test('a degenerate size is rejected by validation before it can alter state', async () => {
  const harness = createHarness()
  await harness.controller.configure({ dsl: 'a', size: { height: 40, mode: 'manual', width: 40 } })
  assert.throws(() => harness.controller.setSize({ height: 0, mode: 'stretch', width: 0 }), {
    message: "size.mode must be 'canvas' or 'manual'",
    name: 'TypeError',
  })
  assert.deepEqual(harness.controller.getState().activeSize, { height: 40, width: 40 })
  assert.equal(harness.controller.getState().ready, true)
})

test('an empty canvas keeps every allocation usable', async () => {
  const harness = createHarness()
  harness.controller.dispose()
  const disposed = await harness.controller.setSize({ height: 0, mode: 'manual', width: 0 })
  assert.equal(disposed.activeSize, null, 'a disposed controller reports no size')
  for (const resize of harness.resizes) assertUsableSize(resize, 'disposed resize')
  for (const size of harness.sizes) assertUsableSize(size, 'disposed allocation')
})

test('a zero written as a string, -0 or a boolean is still a degenerate size', async () => {
  const requests = [
    [{ height: '0', mode: 'manual', width: '0' }, { height: 1, width: 1 }],
    [{ height: -0, mode: 'manual', width: -0 }, { height: 1, width: 1 }],
    [{ height: true, mode: 'manual', width: true }, { height: 1, width: 1 }],
    [{ height: Number.MIN_VALUE, mode: 'manual', width: Number.MIN_VALUE }, { height: 1, width: 1 }],
  ]
  for (const [size, expected] of requests) {
    const harness = createHarness()
    const state = await harness.controller.configure({ dsl: 'a', size })
    const label = `${String(size.width)}x${String(size.height)}`
    assert.equal(state.error, null, `${label}: unexpected error ${state.error?.message}`)
    assert.deepEqual(state.activeSize, expected, `${label}: must resolve to one pixel`)
    assert.deepEqual(harness.sizes.at(-1), expected, `${label}: allocation must match`)
  }
})

test('numeric strings that name a size are honoured, whitespace and radix included', async () => {
  const requests = [
    [{ height: ' 12 ', mode: 'manual', width: '0x10' }, { height: 12, width: 16 }],
    [{ height: '1e2', mode: 'manual', width: '8' }, { height: 100, width: 8 }],
  ]
  for (const [size, expected] of requests) {
    const harness = createHarness()
    const state = await harness.controller.configure({ dsl: 'a', size })
    const label = `${size.width}x${size.height}`
    assert.deepEqual(state.activeSize, expected, `${label}: parsed size must be used`)
    assert.deepEqual(harness.resizes.at(-1), expected, `${label}: pipeline must match`)
    assert.deepEqual(harness.sizes.at(-1), expected, `${label}: allocation must match`)
  }
})

test('a device maximum clamps only the axis above it and keeps the other axis', async () => {
  const harness = createHarness({ maxTextureSize: 100 })
  const state = await harness.controller.configure({
    dsl: 'a',
    size: { height: 50, mode: 'manual', width: 500 },
  })
  assert.deepEqual(state.activeSize, { height: 50, width: 100 }, 'only the oversized axis is clamped')
  assert.deepEqual(harness.resizes.at(-1), { height: 50, width: 100 }, 'pipeline must match')
  assert.deepEqual(harness.sizes.at(-1), { height: 50, width: 100 }, 'allocation must match')
})

test('an exact device maximum is not reduced and a request above it is clamped', async () => {
  const cases = [
    [4096, { height: 4096, width: 4096 }],
    [4095, { height: 4095, width: 4095 }],
    [4096.7, { height: 4096, width: 4096 }],
  ]
  for (const [maxTextureSize, expected] of cases) {
    const harness = createHarness({ maxTextureSize })
    const state = await harness.controller.configure({
      dsl: 'a',
      size: { height: 4096, mode: 'manual', width: 4096 },
    })
    const label = `maxTextureSize=${maxTextureSize}`
    assert.deepEqual(state.activeSize, expected, label)
    assert.deepEqual(harness.sizes.at(-1), expected, `${label}: allocation must not exceed the limit`)
  }
})

test('an absurdly large request is bounded by the device maximum, never by the atlas', async () => {
  const harness = createHarness({ maxTextureSize: 256 })
  const state = await harness.controller.configure({
    dsl: 'a',
    size: { height: 1e21, mode: 'manual', width: Number.MAX_SAFE_INTEGER },
  })
  assert.equal(state.error, null, `unexpected error ${state.error?.message}`)
  assert.deepEqual(state.activeSize, { height: 256, width: 256 }, 'both axes clamp to the device limit')
  assert.deepEqual(harness.sizes.at(-1), { height: 256, width: 256 }, 'allocation must stay within the limit')
})

test('a degenerate size arriving with a new dsl still applies the dsl build', async () => {
  const harness = createHarness()
  const first = await harness.controller.configure({ dsl: 'a', size: { height: 40, mode: 'manual', width: 40 } })
  const state = await harness.controller.configure({ dsl: 'b', size: { height: 0, mode: 'manual', width: 0 } })
  assert.equal(state.error, null, `unexpected error ${state.error?.message}`)
  assert.equal(state.ready, true, 'controller must stay ready')
  assert.deepEqual(state.activeSize, { height: 40, width: 40 }, 'the usable size must be kept')
  assert.equal(state.desiredDsl, 'b', 'the new dsl must still take effect')
  assert.notEqual(state.texture, first.texture, 'a rebuild may install a fresh output texture')
  for (const resize of harness.resizes) assertUsableSize(resize, 'rebuild resize')
  for (const size of harness.sizes) assertUsableSize(size, 'rebuild allocation')
})

test('a first configure with a degenerate size is repaired, and later resizes keep it', async () => {
  const harness = createHarness()
  const first = await harness.controller.configure({ dsl: 'a', size: { height: 0, mode: 'manual', width: 0 } })
  assert.equal(first.error, null, `unexpected error ${first.error?.message}`)
  assert.deepEqual(first.activeSize, { height: 1, width: 1 }, 'the first build still yields one pixel')
  const next = await harness.controller.setSize({ height: -5, mode: 'manual', width: -5 })
  assert.equal(next.ready, true, 'controller must stay ready')
  assert.deepEqual(next.activeSize, { height: 1, width: 1 }, 'the repaired size is the new baseline')
  for (const size of harness.sizes) assertUsableSize(size, 'first configure allocation')
})
