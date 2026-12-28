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

test('a sub-pixel device maxTextureSize does not clamp the canvas to 0x0', async () => {
  for (const maxTextureSize of [0.5, 0.99]) {
    const harness = createHarness({ maxTextureSize })
    const state = await harness.controller.configure({
      dsl: 'a',
      size: { height: 64, mode: 'manual', width: 64 },
    })
    const label = `maxTextureSize=${maxTextureSize}`
    assert.equal(state.error, null, `${label}: unexpected error ${state.error?.message}`)
    assert.equal(state.ready, true, `${label}: controller must stay ready`)
    assertUsableSize(state.activeSize, label)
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
