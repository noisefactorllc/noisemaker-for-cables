import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  captureGLState,
  restoreGLState,
  withGLState,
} from '../src/runtime/gl-state.js'
import * as glStateModule from '../src/runtime/gl-state.js'
import { UnsupportedCGLCacheShapeError } from '../src/runtime/cgl-cache.js'
import { createFakeWebGL2 } from './support/fake-webgl2.js'

const ENABLES = [
  'BLEND',
  'DEPTH_TEST',
  'CULL_FACE',
  'STENCIL_TEST',
  'SCISSOR_TEST',
  'RASTERIZER_DISCARD',
  'POLYGON_OFFSET_FILL',
  'SAMPLE_ALPHA_TO_COVERAGE',
  'SAMPLE_COVERAGE',
]

function establishState(gl, prefix, textureUnitCount = 3) {
  gl.useProgram(`${prefix}-program`)
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, `${prefix}-draw-fbo`)
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, `${prefix}-read-fbo`)
  gl.bindRenderbuffer(gl.RENDERBUFFER, `${prefix}-renderbuffer`)
  gl.bindVertexArray(`${prefix}-vao`)
  gl.bindBuffer(gl.ARRAY_BUFFER, `${prefix}-array-buffer`)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, `${prefix}-element-buffer`)
  gl.bindBuffer(gl.UNIFORM_BUFFER, `${prefix}-uniform-buffer`)
  gl.bindBuffer(gl.COPY_READ_BUFFER, `${prefix}-copy-read-buffer`)
  gl.bindBuffer(gl.COPY_WRITE_BUFFER, `${prefix}-copy-write-buffer`)
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, `${prefix}-pack-buffer`)
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, `${prefix}-unpack-buffer`)
  gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, `${prefix}-transform-feedback`)
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, `${prefix}-tf-buffer`)
  gl.bindBufferRange(gl.UNIFORM_BUFFER, 0, `${prefix}-ubo-0`, 16, 64)
  gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, `${prefix}-ubo-1`)
  gl.bindBufferRange(gl.TRANSFORM_FEEDBACK_BUFFER, 0, `${prefix}-tfb-0`, 32, 96)
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, `${prefix}-tfb-1`)
  gl.viewport(1, 2, 301, 202)
  gl.scissor(3, 4, 103, 104)

  const targets = [gl.TEXTURE_2D, gl.TEXTURE_CUBE_MAP]
  if (gl.TEXTURE_3D !== undefined) targets.push(gl.TEXTURE_3D, gl.TEXTURE_2D_ARRAY)
  for (let unit = 0; unit < textureUnitCount; unit += 1) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    for (const target of targets) gl.bindTexture(target, `${prefix}-texture-${unit}-${target}`)
    gl.bindSampler(unit, `${prefix}-sampler-${unit}`)
  }
  gl.activeTexture(gl.TEXTURE0 + 1)

  for (const name of ENABLES) gl.enable(gl[name])
  gl.disable(gl.DITHER)
  gl.blendEquationSeparate(gl.FUNC_SUBTRACT, gl.FUNC_ADD)
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ZERO)
  gl.blendColor(0.1, 0.2, 0.3, 0.4)
  gl.depthFunc(gl.GREATER)
  gl.depthRange(0.2, 0.8)
  gl.depthMask(false)
  gl.clearDepth(0.75)
  gl.cullFace(gl.FRONT)
  gl.frontFace(gl.CW)
  gl.stencilFuncSeparate(gl.FRONT, gl.NEVER, 3, 0x0f)
  gl.stencilFuncSeparate(gl.BACK, gl.GREATER, 4, 0xf0)
  gl.stencilOpSeparate(gl.FRONT, gl.REPLACE, gl.INCR, gl.DECR)
  gl.stencilOpSeparate(gl.BACK, gl.DECR, gl.REPLACE, gl.INCR)
  gl.stencilMaskSeparate(gl.FRONT, 0x33)
  gl.stencilMaskSeparate(gl.BACK, 0xcc)
  gl.clearStencil(5)
  gl.colorMask(true, false, true, false)
  gl.clearColor(0.4, 0.3, 0.2, 0.1)
  gl.pixelStorei(gl.PACK_ALIGNMENT, 1)
  gl.pixelStorei(gl.PACK_ROW_LENGTH, 11)
  gl.pixelStorei(gl.PACK_SKIP_PIXELS, 12)
  gl.pixelStorei(gl.PACK_SKIP_ROWS, 13)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2)
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 21)
  gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, 22)
  gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 23)
  gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 24)
  gl.pixelStorei(gl.UNPACK_SKIP_IMAGES, 25)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, 0x9243)
  gl.polygonOffset(1.5, 2.5)
  gl.sampleCoverage(0.5, true)
  gl.lineWidth(2)
  gl.readBuffer(gl.COLOR_ATTACHMENT1)
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
}

function createKnownCGL(gl) {
  const cgl = {
    _currentShader: { id: 'logical-shader' },
    currentProgram: { id: 'cached-program' },
    lastMesh: { id: 'compat-mesh' },
  }
  const CGL = { MESH: { lastMesh: { id: 'cached-mesh' } } }
  let sawRestoredProgram = false
  let currentProgram = cgl.currentProgram
  Object.defineProperty(cgl, 'currentProgram', {
    configurable: true,
    get: () => currentProgram,
    set(value) {
      sawRestoredProgram = gl.getParameter(gl.CURRENT_PROGRAM) === 'host-program'
      currentProgram = value
    },
  })
  return { CGL, cgl, sawRestoredProgram: () => sawRestoredProgram }
}

test('captureGLState and restoreGLState preserve complete shared WebGL2 state', () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 3 })
  establishState(gl, 'host')
  const original = gl.inspect()

  const snapshot = captureGLState(gl, { maxTextureUnits: 99 })
  assert.equal(gl.getParameter(gl.ACTIVE_TEXTURE), gl.TEXTURE0 + 1)
  assert.equal(snapshot.textureUnits.length, 3, 'backend limit is clamped to MAX_COMBINED')

  establishState(gl, 'guest')
  for (const name of ENABLES) gl.disable(gl[name])
  gl.enable(gl.DITHER)
  restoreGLState(gl, snapshot)

  assert.deepEqual(gl.inspect(), original)
  assert.equal(gl.getParameter(gl.ACTIVE_TEXTURE), gl.TEXTURE0 + 1)
})

test('default framebuffer restores only its first draw buffer even with stale extra slots', () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 2 })
  for (const buffer of [gl.BACK, gl.NONE]) {
    gl.drawBuffers([buffer, gl.COLOR_ATTACHMENT1])
    const snapshot = captureGLState(gl)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, 'guest')
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    restoreGLState(gl, snapshot)
    assert.deepEqual(gl.inspect().drawBuffers, [buffer])
  }
})

test('draw-buffer capture trims trailing NONE slots and restore replays the authored list', () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 2 })

  // The fake must carry WebGL2's real enum values so the assertions below
  // compare against what getParameter returns in a browser.
  assert.equal(gl.NONE, 0)
  assert.equal(gl.BACK, 0x0405)

  // A fresh context's default framebuffer draws from BACK and every other
  // DRAW_BUFFERi slot is NONE; capture keeps only the authored slot.
  const neutral = captureGLState(gl, {})
  assert.deepEqual(neutral.drawBuffers, [gl.BACK])

  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, 'host')
  // A single-attachment host framebuffer: the trailing NONE slot is trimmed
  // from the snapshot instead of being replayed as an authored draw buffer.
  gl.drawBuffers([gl.COLOR_ATTACHMENT0])
  const snapshot = captureGLState(gl, {})
  assert.deepEqual(snapshot.drawBuffers, [gl.COLOR_ATTACHMENT0])

  // A guest that authors both slots is restored to the captured state:
  // the host attachment returns and the trimmed slot returns to NONE.
  gl.drawBuffers([gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT0])
  restoreGLState(gl, snapshot)
  assert.equal(gl.getParameter(gl.DRAW_BUFFER0), gl.COLOR_ATTACHMENT0)
  assert.equal(gl.getParameter(gl.DRAW_BUFFER0 + 1), gl.NONE)

  // A fully authored multi-slot state round-trips without any trimming.
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
  const authored = captureGLState(gl, {})
  assert.deepEqual(authored.drawBuffers, [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
  gl.drawBuffers([gl.COLOR_ATTACHMENT1])
  restoreGLState(gl, authored)
  assert.equal(gl.getParameter(gl.DRAW_BUFFER0), gl.COLOR_ATTACHMENT0)
  assert.equal(gl.getParameter(gl.DRAW_BUFFER0 + 1), gl.COLOR_ATTACHMENT1)
})

test('prepareNoisemakerGLState establishes a canonical guest baseline inside an exact host guard', () => {
  assert.equal(typeof glStateModule.prepareNoisemakerGLState, 'function')

  const gl = createFakeWebGL2({ maxTextureUnits: 3 })
  establishState(gl, 'host', 3)
  const original = gl.inspect()
  const cache = createKnownCGL(gl)
  let guest

  withGLState(gl, cache.cgl, () => {
    glStateModule.prepareNoisemakerGLState(gl, { maxTextureUnits: 2 })
    guest = gl.inspect()
  }, { CGL: cache.CGL, maxTextureUnits: 3 })

  const disabled = [
    gl.BLEND,
    gl.DEPTH_TEST,
    gl.CULL_FACE,
    gl.STENCIL_TEST,
    gl.SCISSOR_TEST,
    gl.RASTERIZER_DISCARD,
    gl.POLYGON_OFFSET_FILL,
    gl.SAMPLE_ALPHA_TO_COVERAGE,
    gl.SAMPLE_COVERAGE,
  ]
  for (const capability of disabled) {
    assert.equal(guest.enabled.includes(capability), false, `capability ${capability} is disabled`)
  }
  assert.equal(guest.enabled.includes(gl.DITHER), true)

  const parameter = (name) => new Map(guest.state).get(gl[name])
  assert.equal(parameter('BLEND_EQUATION_RGB'), gl.FUNC_ADD)
  assert.equal(parameter('BLEND_EQUATION_ALPHA'), gl.FUNC_ADD)
  assert.equal(parameter('BLEND_SRC_RGB'), gl.ONE)
  assert.equal(parameter('BLEND_DST_RGB'), gl.ZERO)
  assert.equal(parameter('BLEND_SRC_ALPHA'), gl.ONE)
  assert.equal(parameter('BLEND_DST_ALPHA'), gl.ZERO)
  assert.deepEqual(parameter('BLEND_COLOR'), [0, 0, 0, 0])
  assert.equal(parameter('DEPTH_FUNC'), gl.LESS)
  assert.deepEqual(parameter('DEPTH_RANGE'), [0, 1])
  assert.equal(parameter('DEPTH_WRITEMASK'), true)
  assert.equal(parameter('DEPTH_CLEAR_VALUE'), 1)
  assert.equal(parameter('CULL_FACE_MODE'), gl.BACK)
  assert.equal(parameter('FRONT_FACE'), gl.CCW)
  assert.equal(parameter('STENCIL_FUNC'), gl.ALWAYS)
  assert.equal(parameter('STENCIL_BACK_FUNC'), gl.ALWAYS)
  assert.equal(parameter('STENCIL_WRITEMASK'), 0xffffffff)
  assert.equal(parameter('STENCIL_BACK_WRITEMASK'), 0xffffffff)
  assert.equal(parameter('STENCIL_CLEAR_VALUE'), 0)
  assert.deepEqual(parameter('COLOR_WRITEMASK'), [true, true, true, true])
  assert.deepEqual(parameter('COLOR_CLEAR_VALUE'), [0, 0, 0, 0])
  assert.equal(parameter('PACK_ALIGNMENT'), 4)
  assert.equal(parameter('PACK_ROW_LENGTH'), 0)
  assert.equal(parameter('PACK_SKIP_PIXELS'), 0)
  assert.equal(parameter('PACK_SKIP_ROWS'), 0)
  assert.equal(parameter('UNPACK_ALIGNMENT'), 4)
  assert.equal(parameter('UNPACK_ROW_LENGTH'), 0)
  assert.equal(parameter('UNPACK_IMAGE_HEIGHT'), 0)
  assert.equal(parameter('UNPACK_SKIP_PIXELS'), 0)
  assert.equal(parameter('UNPACK_SKIP_ROWS'), 0)
  assert.equal(parameter('UNPACK_SKIP_IMAGES'), 0)
  assert.equal(parameter('UNPACK_FLIP_Y_WEBGL'), false)
  assert.equal(parameter('UNPACK_PREMULTIPLY_ALPHA_WEBGL'), false)
  assert.equal(parameter('UNPACK_COLORSPACE_CONVERSION_WEBGL'), gl.BROWSER_DEFAULT_WEBGL)
  assert.equal(parameter('POLYGON_OFFSET_FACTOR'), 0)
  assert.equal(parameter('POLYGON_OFFSET_UNITS'), 0)
  assert.equal(parameter('SAMPLE_COVERAGE_VALUE'), 1)
  assert.equal(parameter('SAMPLE_COVERAGE_INVERT'), false)
  assert.equal(parameter('PIXEL_PACK_BUFFER_BINDING'), null)
  assert.equal(parameter('PIXEL_UNPACK_BUFFER_BINDING'), null)
  assert.equal(parameter('TRANSFORM_FEEDBACK_BINDING'), null)
  assert.equal(parameter('TRANSFORM_FEEDBACK_BUFFER_BINDING'), null)
  assert.equal(guest.activeTexture, gl.TEXTURE0)
  assert.equal(guest.samplers[0], null)
  assert.equal(guest.samplers[1], null)
  assert.equal(guest.samplers[2], 'host-sampler-2', 'units beyond the backend limit are untouched')

  assert.deepEqual(gl.inspect(), original, 'host state is restored exactly')
  assert.equal(cache.cgl.currentProgram, null)
  assert.equal(cache.CGL.MESH.lastMesh, null)
})

test('captureGLState feature-detects optional texture targets', () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 2, optionalTextureTargets: false })
  establishState(gl, 'host', 2)
  const original = gl.inspect()

  const snapshot = captureGLState(gl, { maxTextureUnits: 1 })
  establishState(gl, 'guest', 2)
  restoreGLState(gl, snapshot)

  const restored = gl.inspect()
  assert.deepEqual(restored.textureUnits[0], original.textureUnits[0])
  assert.notDeepEqual(restored.textureUnits[1], original.textureUnits[1])
  assert.equal(gl.getParameter(gl.ACTIVE_TEXTURE), gl.TEXTURE0 + 1)
})

test('withGLState preserves a synchronous return value and invalidates pinned CGL caches last', () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 2 })
  establishState(gl, 'host', 2)
  const original = gl.inspect()
  const cache = createKnownCGL(gl)
  const logicalShader = cache.cgl._currentShader
  const returnValue = { ok: true }

  const result = withGLState(gl, cache.cgl, () => {
    establishState(gl, 'guest', 2)
    return returnValue
  }, { CGL: cache.CGL, maxTextureUnits: 2 })

  assert.equal(result, returnValue)
  assert.equal(typeof result?.then, 'undefined')
  assert.deepEqual(gl.inspect(), original)
  assert.equal(cache.sawRestoredProgram(), true, 'raw GL state is restored before cache invalidation')
  assert.equal(cache.cgl.currentProgram, null)
  assert.equal(cache.CGL.MESH.lastMesh, null)
  assert.equal(cache.cgl.lastMesh, null)
  assert.equal(cache.cgl._currentShader, logicalShader)
})

test('withGLState restores after synchronous throws', () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 2 })
  establishState(gl, 'host', 2)
  const original = gl.inspect()
  const cache = createKnownCGL(gl)
  const failure = new Error('sync failure')

  assert.throws(
    () => withGLState(gl, cache.cgl, () => {
      establishState(gl, 'guest', 2)
      throw failure
    }, { CGL: cache.CGL, maxTextureUnits: 2 }),
    (error) => error === failure,
  )
  assert.deepEqual(gl.inspect(), original)
  assert.equal(cache.cgl.currentProgram, null)
  assert.equal(cache.CGL.MESH.lastMesh, null)
})

test('withGLState preserves a synchronous callback failure and collects every cleanup failure', () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 2 })
  establishState(gl, 'host', 2)
  const cache = createKnownCGL(gl)
  const callbackFailure = new Error('callback failed')
  const programFailure = new Error('program restore failed')
  const framebufferFailure = new Error('framebuffer restore failed')
  const cacheFailure = new Error('cache invalidation failed')

  assert.throws(
    () => withGLState(gl, cache.cgl, () => {
      establishState(gl, 'guest', 2)
      gl.failNext('useProgram', programFailure)
      gl.failNext('bindFramebuffer', framebufferFailure)
      throw callbackFailure
    }, {
      CGL: cache.CGL,
      cacheInvalidator: () => { throw cacheFailure },
      maxTextureUnits: 2,
    }),
    (error) => {
      assert.equal(error, callbackFailure, 'the callback failure remains primary')
      assert.deepEqual(error.cleanupErrors, [programFailure, framebufferFailure, cacheFailure])
      return true
    },
  )

  assert.equal(gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), 'host-read-fbo')
  assert.equal(gl.getParameter(gl.RENDERBUFFER_BINDING), 'host-renderbuffer')
  assert.deepEqual(gl.getParameter(gl.VIEWPORT), [1, 2, 301, 202])
  assert.equal(gl.getParameter(gl.ACTIVE_TEXTURE), gl.TEXTURE0 + 1)
  assert.equal(cache.cgl.currentProgram, null, 'known cache invalidation still ran')
  assert.equal(cache.CGL.MESH.lastMesh, null)
})

test('withGLState reports all cleanup failures after successful sync and async callbacks', async () => {
  const syncGL = createFakeWebGL2({ maxTextureUnits: 1 })
  establishState(syncGL, 'host', 1)
  const syncCache = createKnownCGL(syncGL)
  const syncRawFailure = new Error('sync raw cleanup failed')
  const syncCacheFailure = new Error('sync cache cleanup failed')

  assert.throws(
    () => withGLState(syncGL, syncCache.cgl, () => {
      establishState(syncGL, 'guest', 1)
      syncGL.failNext('useProgram', syncRawFailure)
      return 'unreachable value'
    }, {
      CGL: syncCache.CGL,
      cacheInvalidator: () => { throw syncCacheFailure },
      maxTextureUnits: 1,
    }),
    (error) => {
      assert.ok(error instanceof AggregateError)
      assert.deepEqual(error.errors, [syncRawFailure, syncCacheFailure])
      return true
    },
  )

  const asyncGL = createFakeWebGL2({ maxTextureUnits: 1 })
  establishState(asyncGL, 'host', 1)
  const asyncCache = createKnownCGL(asyncGL)
  const asyncRawFailure = new Error('async raw cleanup failed')
  const asyncCacheFailure = new Error('async cache cleanup failed')
  const result = withGLState(asyncGL, asyncCache.cgl, async () => {
    establishState(asyncGL, 'guest', 1)
    asyncGL.failNext('useProgram', asyncRawFailure)
    return 'unreachable value'
  }, {
    CGL: asyncCache.CGL,
    cacheInvalidator: () => { throw asyncCacheFailure },
    maxTextureUnits: 1,
  })

  await assert.rejects(result, (error) => {
    assert.ok(error instanceof AggregateError)
    assert.deepEqual(error.errors, [asyncRawFailure, asyncCacheFailure])
    return true
  })
})

test('withGLState preserves asynchronous values and restores on fulfillment or rejection', async () => {
  const fulfilledGL = createFakeWebGL2({ maxTextureUnits: 2 })
  establishState(fulfilledGL, 'host', 2)
  const fulfilledOriginal = fulfilledGL.inspect()
  const fulfilledCache = createKnownCGL(fulfilledGL)
  let resolveCallback

  const pending = withGLState(fulfilledGL, fulfilledCache.cgl, () => {
    establishState(fulfilledGL, 'guest', 2)
    return new Promise((resolve) => { resolveCallback = resolve })
  }, { CGL: fulfilledCache.CGL, maxTextureUnits: 2 })
  assert.notDeepEqual(fulfilledGL.inspect(), fulfilledOriginal)
  resolveCallback('async value')
  assert.equal(await pending, 'async value')
  assert.deepEqual(fulfilledGL.inspect(), fulfilledOriginal)

  const rejectedGL = createFakeWebGL2({ maxTextureUnits: 2 })
  establishState(rejectedGL, 'host', 2)
  const rejectedOriginal = rejectedGL.inspect()
  const rejectedCache = createKnownCGL(rejectedGL)
  const failure = new Error('async failure')
  const rejected = withGLState(rejectedGL, rejectedCache.cgl, async () => {
    establishState(rejectedGL, 'guest', 2)
    throw failure
  }, { CGL: rejectedCache.CGL, maxTextureUnits: 2 })

  await assert.rejects(rejected, (error) => error === failure)
  assert.deepEqual(rejectedGL.inspect(), rejectedOriginal)
  assert.equal(rejectedCache.cgl.currentProgram, null)
  assert.equal(rejectedCache.CGL.MESH.lastMesh, null)
})

test('withGLState preserves an asynchronous rejection as primary when cleanup also fails', async () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 1 })
  establishState(gl, 'host', 1)
  const cache = createKnownCGL(gl)
  const callbackFailure = new Error('async callback failed')
  const rawFailure = new Error('async rejection raw cleanup failed')
  const cacheFailure = new Error('async rejection cache cleanup failed')

  const result = withGLState(gl, cache.cgl, async () => {
    establishState(gl, 'guest', 1)
    gl.failNext('useProgram', rawFailure)
    throw callbackFailure
  }, {
    CGL: cache.CGL,
    cacheInvalidator: () => { throw cacheFailure },
    maxTextureUnits: 1,
  })

  await assert.rejects(result, (error) => {
    assert.equal(error, callbackFailure)
    assert.deepEqual(error.cleanupErrors, [rawFailure, cacheFailure])
    return true
  })
})

test('withGLState ends active guest transform feedback before restoring host state', () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 2 })
  establishState(gl, 'host', 2)
  gl.disable(gl.RASTERIZER_DISCARD)
  const original = gl.inspect()
  const cache = createKnownCGL(gl)
  const callbackFailure = new Error('guest transform feedback failure')

  assert.throws(
    () => withGLState(gl, cache.cgl, () => {
      establishState(gl, 'guest', 2)
      gl.enable(gl.RASTERIZER_DISCARD)
      gl.beginTransformFeedback(gl.POINTS)
      throw callbackFailure
    }, { CGL: cache.CGL, maxTextureUnits: 2 }),
    (error) => error === callbackFailure,
  )

  assert.deepEqual(gl.inspect(), original)
  assert.ok(gl.calls.some(([name]) => name === 'endTransformFeedback'))
  assert.equal(cache.cgl.currentProgram, null)
  assert.equal(cache.CGL.MESH.lastMesh, null)
})

test('withGLState fails closed before the callback when host transform feedback is active', () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 1 })
  establishState(gl, 'host', 1)
  gl.beginTransformFeedback(gl.POINTS)
  const cache = createKnownCGL(gl)
  let callbackCalled = false

  assert.throws(
    () => withGLState(gl, cache.cgl, () => { callbackCalled = true }, {
      CGL: cache.CGL,
      maxTextureUnits: 1,
    }),
    /active host transform feedback/i,
  )
  assert.equal(callbackCalled, false)
  assert.equal(gl.getParameter(gl.TRANSFORM_FEEDBACK_ACTIVE), true)
})

test('withGLState fails closed for unknown CGL cache shapes despite predicate or custom hooks', () => {
  const gl = createFakeWebGL2({ maxTextureUnits: 1 })
  const unknownCGL = {}
  let callbackCalled = false

  assert.throws(
    () => withGLState(gl, unknownCGL, () => { callbackCalled = true }, {
      CGL: { MESH: {} },
      maxTextureUnits: 1,
    }),
    UnsupportedCGLCacheShapeError,
  )
  assert.equal(callbackCalled, false)

  assert.throws(
    () => withGLState(gl, unknownCGL, () => { callbackCalled = true }, {
      CGL: { MESH: {} },
      cacheProbe: () => true,
      maxTextureUnits: 1,
    }),
    UnsupportedCGLCacheShapeError,
  )
  assert.throws(
    () => withGLState(gl, unknownCGL, () => { callbackCalled = true }, {
      CGL: { MESH: {} },
      cacheInvalidator: () => {},
      maxTextureUnits: 1,
    }),
    UnsupportedCGLCacheShapeError,
  )
  assert.equal(callbackCalled, false)
})

test('a randomized host/guest interleave restores every observable slot for each seed', () => {
  // A single hand-authored host/guest pair can hide an asymmetric restore path:
  // a slot the guest happens to leave equal is never proven restored. Driving
  // both host and guest from a seeded PRNG means every slot the pair writes via
  // write() differs between the phases and is read back by observe(), so each
  // observe() field is a real assertion. A slot that is written but not
  // observed, or written with one constant on both sides, would let a deleted
  // restore pass unseen; that covers all 31 restore call sites in
  // src/runtime/gl-state.js (18 direct/binding calls plus the 13 pixel-store
  // entries replayed by the loop at the end of restoreGLState).
  // The generator must be an integer mixer (mulberry32 below): a naive
  // `state * 1103515245 + 12345` LCG overflows the double mantissa, its low
  // bits are all zero, and next(2) then never varies.
  const PARAMETERS = [
    'CURRENT_PROGRAM', 'DRAW_FRAMEBUFFER_BINDING', 'READ_FRAMEBUFFER_BINDING',
    'RENDERBUFFER_BINDING', 'VERTEX_ARRAY_BINDING', 'ARRAY_BUFFER_BINDING',
    'ELEMENT_ARRAY_BUFFER_BINDING', 'UNIFORM_BUFFER_BINDING',
    'COPY_READ_BUFFER_BINDING', 'COPY_WRITE_BUFFER_BINDING',
    'TRANSFORM_FEEDBACK_BINDING',
    'PIXEL_PACK_BUFFER_BINDING', 'PIXEL_UNPACK_BUFFER_BINDING',
    'VIEWPORT', 'SCISSOR_BOX', 'BLEND_EQUATION_RGB', 'BLEND_EQUATION_ALPHA',
    'BLEND_SRC_RGB', 'BLEND_SRC_ALPHA', 'BLEND_DST_RGB', 'BLEND_DST_ALPHA',
    'BLEND_COLOR', 'DEPTH_FUNC', 'DEPTH_RANGE', 'DEPTH_WRITEMASK',
    'DEPTH_CLEAR_VALUE', 'CULL_FACE_MODE', 'FRONT_FACE',
    'STENCIL_FUNC', 'STENCIL_REF', 'STENCIL_VALUE_MASK', 'STENCIL_FAIL',
    'STENCIL_PASS_DEPTH_FAIL', 'STENCIL_PASS_DEPTH_PASS', 'STENCIL_WRITEMASK',
    'STENCIL_BACK_FUNC', 'STENCIL_BACK_REF', 'STENCIL_BACK_VALUE_MASK',
    'STENCIL_BACK_FAIL', 'STENCIL_BACK_PASS_DEPTH_FAIL',
    'STENCIL_BACK_PASS_DEPTH_PASS', 'STENCIL_BACK_WRITEMASK',
    'STENCIL_CLEAR_VALUE', 'COLOR_WRITEMASK', 'COLOR_CLEAR_VALUE',
    'PACK_ALIGNMENT', 'PACK_ROW_LENGTH', 'PACK_SKIP_PIXELS', 'PACK_SKIP_ROWS',
    'UNPACK_ALIGNMENT', 'UNPACK_ROW_LENGTH', 'UNPACK_IMAGE_HEIGHT',
    'UNPACK_SKIP_PIXELS', 'UNPACK_SKIP_ROWS', 'UNPACK_SKIP_IMAGES',
    'UNPACK_FLIP_Y_WEBGL', 'UNPACK_PREMULTIPLY_ALPHA_WEBGL',
    'UNPACK_COLORSPACE_CONVERSION_WEBGL',
    'POLYGON_OFFSET_FACTOR', 'POLYGON_OFFSET_UNITS',
    'SAMPLE_COVERAGE_VALUE', 'SAMPLE_COVERAGE_INVERT', 'LINE_WIDTH',
    'READ_BUFFER', 'ACTIVE_TEXTURE',
  ]
  const TARGETS = [
    ['TEXTURE_2D', 'TEXTURE_BINDING_2D'],
    ['TEXTURE_CUBE_MAP', 'TEXTURE_BINDING_CUBE_MAP'],
    ['TEXTURE_3D', 'TEXTURE_BINDING_3D'],
    ['TEXTURE_2D_ARRAY', 'TEXTURE_BINDING_2D_ARRAY'],
  ]
  const INDEXED = [
    ['uniform', 'UNIFORM_BUFFER_BINDING', 'UNIFORM_BUFFER_START', 'UNIFORM_BUFFER_SIZE'],
    ['transformFeedback', 'TRANSFORM_FEEDBACK_BUFFER_BINDING',
      'TRANSFORM_FEEDBACK_BUFFER_START', 'TRANSFORM_FEEDBACK_BUFFER_SIZE'],
  ]
  // ENABLES already contains DITHER; de-duplicate so the enable loop and
  // observe() both cover each capability exactly once.
  const CAPABILITIES = [...new Set([...ENABLES, 'DITHER'])]
  const SEEDS = [1, 7, 4242]

  const observe = (gl) => {
    const params = {}
    for (const name of PARAMETERS) {
      if (gl[name] !== undefined) params[name] = gl.getParameter(gl[name])
    }
    // One draw buffer is captured for the default framebuffer and every slot for
    // a bound one, so both DRAW_BUFFERi slots are observed here.
    for (let index = 0; index < 2; index += 1) {
      params[`DRAW_BUFFER${index}`] = gl.getParameter(gl.DRAW_BUFFER0 + index)
    }
    const indexed = {}
    for (const [label, binding, start, size] of INDEXED) {
      for (let index = 0; index < 2; index += 1) {
        indexed[`${label}${index}`] = [
          gl.getIndexedParameter(gl[binding], index),
          gl.getIndexedParameter(gl[start], index),
          gl.getIndexedParameter(gl[size], index),
        ]
      }
    }
    const enables = {}
    for (const name of CAPABILITIES) enables[name] = gl.isEnabled(gl[name])
    const previous = gl.getParameter(gl.ACTIVE_TEXTURE)
    const units = []
    for (let unit = 0; unit < 4; unit += 1) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      const bindings = TARGETS.map(([target, binding]) => (
        gl[target] === undefined ? 'unsupported' : gl.getParameter(gl[binding])
      ))
      bindings.push(gl.getParameter(gl.SAMPLER_BINDING))
      units.push(bindings)
    }
    gl.activeTexture(previous)
    return { enables, indexed, params, units }
  }

  const write = (gl, prefix, next) => {
    // Every slot this writes must differ between the host and guest phases and
    // must be read back by observe(): a call given an identical constant in both
    // phases leaves host == guest, so deleting its restore would still pass.
    // Two-choice slots pick by phase (never `next`, which lets both phases
    // agree); every numeric slot gets a disjoint per-phase range, and `next`
    // only adds variety inside a range already disjoint from the other phase.
    const phase = prefix === 'host' ? 1 : 2
    // Host takes `a`, guest takes `b`, so the pair never coincides.
    const either = (a, b) => (phase === 1 ? a : b)
    // The `${prefix}-` handle already differs per phase, so a non-null author
    // is distinct; `either` keeps the null/bound branch split fixed per phase.
    gl.useProgram(`${prefix}-program`)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, either(`${prefix}-dfbo`, null))
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, either(`${prefix}-rfbo`, null))
    gl.bindRenderbuffer(gl.RENDERBUFFER, either(`${prefix}-rb`, null))
    gl.bindVertexArray(either(`${prefix}-vao`, null))
    gl.bindBuffer(gl.ARRAY_BUFFER, either(`${prefix}-array`, null))
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, either(`${prefix}-element`, null))
    gl.bindBuffer(gl.UNIFORM_BUFFER, either(`${prefix}-uniform`, null))
    gl.bindBuffer(gl.COPY_READ_BUFFER, either(`${prefix}-copy-read`, null))
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, either(`${prefix}-copy-write`, null))
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, either(`${prefix}-pack`, null))
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, either(`${prefix}-unpack`, null))
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, either(`${prefix}-tf`, null))
    // Indexed bindings: one range and one base per target so both restore
    // branches (bindBufferRange with size > 0 / bindBufferBase) are replayed.
    gl.bindBufferRange(gl.UNIFORM_BUFFER, 0, `${prefix}-ubo-0`, 16 * phase, 64)
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, `${prefix}-ubo-1`)
    gl.bindBufferRange(gl.TRANSFORM_FEEDBACK_BUFFER, 0, `${prefix}-tfb-0`, 32 * phase, 96)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, `${prefix}-tfb-1`)
    for (const name of CAPABILITIES) {
      if (next(2)) gl.enable(gl[name])
      else gl.disable(gl[name])
    }
    // x/y origins live in disjoint per-phase bands so the tuple never matches
    // even though width/height are drawn from the same range on both sides.
    gl.viewport(either(0, 128) + next(64), either(0, 128) + next(64), 1 + next(64), 1 + next(64))
    gl.scissor(either(0, 32) + next(13), either(0, 32) + next(11), 5, 6)
    // With one draw buffer authored the trailing slot stays NONE; the other
    // phase authors two, so both truncation branches get exercised.
    if (phase === 1) gl.drawBuffers([gl.COLOR_ATTACHMENT0])
    else gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    for (let unit = 0; unit < 4; unit += 1) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      for (const [target] of TARGETS) {
        if (gl[target] === undefined) continue
        gl.bindTexture(gl[target], next(2) ? `${prefix}-${target}-${unit}` : null)
      }
      gl.bindSampler(unit, next(2) ? `${prefix}-sampler-${unit}` : null)
    }
    gl.activeTexture(gl.TEXTURE0 + either(0, 3))
    gl.blendEquationSeparate(
      either(gl.FUNC_SUBTRACT, gl.FUNC_ADD),
      either(gl.FUNC_ADD, gl.FUNC_SUBTRACT),
    )
    gl.blendFuncSeparate(
      either(gl.ONE, gl.SRC_ALPHA),
      either(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA),
      either(gl.SRC_ALPHA, gl.ONE),
      either(gl.ONE_MINUS_SRC_ALPHA, gl.ZERO),
    )
    // Blend colour is a float vector; scale by phase so it is never identical.
    gl.blendColor(0.5 * phase, 0.25, 0.125, 0.0625)
    // Every enum below is a member of test/support/fake-webgl2.js; an omitted
    // one would make the fake store `undefined` and getParameter would then
    // return undefined, silently weakening the comparison.
    gl.depthFunc(either(gl.GREATER, gl.LESS))
    gl.depthRange(0.25 * phase, 0.75)
    gl.depthMask(either(true, false))
    gl.clearDepth(0.5 + phase / 8)
    gl.cullFace(either(gl.FRONT, gl.BACK))
    gl.frontFace(either(gl.CW, gl.CCW))
    gl.stencilFuncSeparate(gl.FRONT, either(gl.NEVER, gl.GREATER), 3 + phase, 0x0f)
    gl.stencilFuncSeparate(gl.BACK, either(gl.GREATER, gl.NEVER), 4 + phase, 0xf0)
    gl.stencilOpSeparate(gl.FRONT, either(gl.REPLACE, gl.INCR),
      either(gl.INCR, gl.DECR), either(gl.DECR, gl.REPLACE))
    gl.stencilOpSeparate(gl.BACK, either(gl.DECR, gl.REPLACE),
      either(gl.REPLACE, gl.INCR), either(gl.INCR, gl.DECR))
    gl.stencilMaskSeparate(gl.FRONT, 0x30 | phase)
    gl.stencilMaskSeparate(gl.BACK, 0xc0 | phase)
    gl.colorMask(true, either(false, true), true, false)
    gl.clearColor(0.25 * phase, 0.2, 0.1, 0.05)
    gl.clearStencil(5 + phase)
    // Every pixel-store slot restoreGLState() replays is authored here; a slot
    // left out keeps its capture-time value through the guest phase, so
    // deleting its restore would still pass.
    gl.pixelStorei(gl.PACK_ALIGNMENT, either(1, 8))
    gl.pixelStorei(gl.PACK_ROW_LENGTH, either(0, 16) + next(4))
    gl.pixelStorei(gl.PACK_SKIP_PIXELS, either(0, 8) + next(3))
    gl.pixelStorei(gl.PACK_SKIP_ROWS, either(0, 64) + next(3))
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1 + either(0, 4) + next(4))
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, either(0, 8) + next(3))
    gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT, either(0, 32) + next(4))
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, either(0, 128) + next(3))
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, either(0, 4) + next(2))
    gl.pixelStorei(gl.UNPACK_SKIP_IMAGES, either(0, 256) + next(3))
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, either(false, true))
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, either(false, true))
    gl.pixelStorei(
      gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,
      either(gl.BROWSER_DEFAULT_WEBGL, 0x9243),
    )
    gl.polygonOffset(either(-1, 1) + next(2) / 4, either(-0.5, 0.5) + next(2) / 8)
    gl.sampleCoverage(either(0.25, 0.75) + next(2) / 8, either(false, true))
    gl.lineWidth(either(1, 8) + next(2))
    gl.readBuffer(either(gl.COLOR_ATTACHMENT0, gl.BACK))
  }

  for (const seed of SEEDS) {
    // mulberry32: all state stays inside 32-bit integer math (Math.imul and
    // >>> 0), so the sequence is non-degenerate for every seed.
    let state = seed >>> 0
    const random = () => {
      state = (state + 0x6d2b79f5) >>> 0
      let value = Math.imul(state ^ (state >>> 15), state | 1)
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296
    }
    const next = (bound) => Math.floor(random() * bound)
    const gl = createFakeWebGL2({ maxTextureUnits: 4 })
    write(gl, 'host', next)
    const expected = observe(gl)
    // Anti-vacuity: the host pass must have produced non-default slots and a
    // mix of booleans, otherwise the comparison below could pass by accident.
    assert.notDeepEqual(expected.params, observe(createFakeWebGL2({ maxTextureUnits: 4 })))
    assert.notDeepEqual(expected.indexed, observe(createFakeWebGL2({ maxTextureUnits: 4 })).indexed)
    const enabledCount = Object.values(expected.enables).filter(Boolean).length
    assert.ok(enabledCount > 0 && enabledCount < Object.keys(expected.enables).length,
      `seed ${seed} exercises both enable and disable paths`)
    const snapshot = captureGLState(gl, { maxTextureUnits: 4 })
    write(gl, 'guest', next)
    const guest = observe(gl)
    assert.notDeepEqual(guest, expected, `seed ${seed} guest state differs before restore`)
    restoreGLState(gl, snapshot)
    assert.deepEqual(observe(gl), expected, `seed ${seed} restores the host state exactly`)
  }
})
