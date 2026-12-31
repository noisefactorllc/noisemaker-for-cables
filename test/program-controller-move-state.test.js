import assert from 'node:assert/strict'
import { test } from 'node:test'

globalThis.HTMLElement ||= class {}
globalThis.HTMLVideoElement ||= class {}
globalThis.HTMLImageElement ||= class {}
globalThis.HTMLCanvasElement ||= class {}
globalThis.ImageBitmap ||= class {}
globalThis.customElements ||= {
  define() {},
  get() {},
  whenDefined() { return Promise.resolve() },
}
globalThis.window ||= globalThis
globalThis.document ||= {
  createElement() {
    return {
      appendChild() {},
      getContext() { return null },
      setAttribute() {},
      style: {},
    }
  },
  createElementNS() { return { style: {} } },
  head: { appendChild() {} },
  body: { appendChild() {} },
}

const { createProgramController } = await import('../src/controller/program-controller.js')
const { CablesWebGL2Backend } = await import('../src/backend/cables-webgl2-backend.js')
const { loadEngine } = await import('../src/runtime/engine.js')
const { prepareNoisemakerGLState, withGLState } = await import('../src/runtime/gl-state.js')
const { createFakeWebGL2 } = await import('./support/fake-webgl2.js')

function createStatefulTestGL() {
  const gl = createFakeWebGL2({
    maxDrawBuffers: 8,
    maxTextureUnits: 16,
    maxUniformBindings: 8,
  })
  const canvas = { height: 64, width: 64 }
  gl.canvas = canvas
  gl.drawingBufferWidth = 64
  gl.drawingBufferHeight = 64
  // The vendored pipeline ends a frame with gl.flush(); the fake has no such
  // method, so every render would fail with a TypeError instead of drawing.
  gl.flush ??= () => {}

  // Extra WebGL2 constants used by WebGL2Backend and inspectCapabilities.
  const extras = {
    ACTIVE_UNIFORMS: 0x8b86,
    ACTIVE_UNIFORM_BLOCKS: 0x8a36,
    CLAMP_TO_EDGE: 0x812f,
    COLOR_ATTACHMENT0: 0x8ce0,
    COLOR_BUFFER_BIT: 0x4000,
    COMPILE_STATUS: 0x8b81,
    DEPTH_ATTACHMENT: 0x8d00,
    DEPTH_COMPONENT16: 0x81a5,
    DYNAMIC_DRAW: 0x88e8,
    FLOAT: 0x1406,
    FRAGMENT_SHADER: 0x8b30,
    FRAMEBUFFER_COMPLETE: 0x8cd5,
    HALF_FLOAT: 0x140b,
    LINEAR: 0x2601,
    LINEAR_MIPMAP_LINEAR: 0x2703,
    LINK_STATUS: 0x8b82,
    MAX_COLOR_ATTACHMENTS: 0x8cdf,
    MAX_TEXTURE_IMAGE_UNITS: 0x8872,
    MAX_TEXTURE_SIZE: 0x0d33,
    MAX_UNIFORM_BLOCK_SIZE: 0x8a30,
    NEAREST: 0x2600,
    NO_ERROR: 0,
    R16F: 0x822d,
    R32F: 0x822e,
    R8: 0x8229,
    RED: 0x1903,
    RG: 0x8227,
    RG16F: 0x822f,
    RG32F: 0x8230,
    RG8: 0x822b,
    RGBA: 0x1908,
    RGBA16F: 0x881a,
    RGBA32F: 0x8814,
    RGBA8: 0x8058,
    STATIC_DRAW: 0x88e4,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    TRIANGLES: 0x0004,
    UNIFORM_BLOCK_DATA_SIZE: 0x8a40,
    UNSIGNED_BYTE: 0x1401,
    VERTEX_SHADER: 0x8b31,
  }
  for (const [name, value] of Object.entries(extras)) {
    if (gl[name] === undefined) gl[name] = value
  }

  let serial = 0
  const makeObj = (kind) => ({ id: ++serial, kind })
  const fboColor0 = new Map()
  const deletedTextures = new Set()
  const blits = []

  const origGetParameter = gl.getParameter.bind(gl)
  gl.getParameter = (pname) => {
    if (pname === gl.MAX_COLOR_ATTACHMENTS) return 8
    if (pname === gl.MAX_TEXTURE_IMAGE_UNITS) return 16
    if (pname === gl.MAX_TEXTURE_SIZE) return 4096
    if (pname === gl.MAX_UNIFORM_BLOCK_SIZE) return 65536
    return origGetParameter(pname)
  }

  gl.getExtension = (name) => ({ name })
  gl.getError = () => gl.NO_ERROR
  gl.createBuffer = () => makeObj('buffer')
  gl.deleteBuffer = () => {}
  gl.bufferData = () => {}
  gl.bufferSubData = () => {}
  gl.createVertexArray = () => makeObj('vao')
  gl.deleteVertexArray = () => {}
  gl.enableVertexAttribArray = () => {}
  gl.vertexAttribPointer = () => {}
  gl.createShader = (type) => makeObj(type === gl.VERTEX_SHADER ? 'vs' : 'fs')
  gl.shaderSource = () => {}
  gl.compileShader = () => {}
  gl.getShaderParameter = () => true
  gl.getShaderInfoLog = () => ''
  gl.deleteShader = () => {}
  gl.createProgram = () => makeObj('program')
  gl.attachShader = () => {}
  gl.bindAttribLocation = () => {}
  gl.linkProgram = () => {}
  gl.getProgramParameter = (_p, pname) => {
    if (pname === gl.LINK_STATUS) return true
    if (pname === gl.ACTIVE_UNIFORMS || pname === gl.ACTIVE_UNIFORM_BLOCKS) return 0
    return 0
  }
  gl.getProgramInfoLog = () => ''
  gl.deleteProgram = () => {}
  gl.getAttribLocation = () => 0
  gl.getActiveUniform = () => null
  gl.getActiveUniformBlockName = () => null
  gl.getActiveUniformBlockParameter = () => 0
  gl.uniformBlockBinding = () => {}
  gl.getUniformLocation = () => null
  gl.createTexture = () => makeObj('texture')
  gl.deleteTexture = (texture) => {
    if (texture) deletedTextures.add(texture)
  }
  gl.texImage2D = () => {}
  gl.texImage3D = () => {}
  gl.texParameteri = () => {}
  gl.createFramebuffer = () => makeObj('fbo')
  gl.deleteFramebuffer = (fbo) => {
    fboColor0.delete(fbo)
  }
  gl.framebufferTexture2D = (target, attachment, _textarget, texture) => {
    if (attachment !== gl.COLOR_ATTACHMENT0) return
    const fbo = target === gl.READ_FRAMEBUFFER
      ? gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
      : gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
    if (fbo) fboColor0.set(fbo, texture)
  }
  gl.checkFramebufferStatus = () => gl.FRAMEBUFFER_COMPLETE
  gl.createRenderbuffer = () => makeObj('rbo')
  gl.deleteRenderbuffer = () => {}
  gl.renderbufferStorage = () => {}
  gl.framebufferRenderbuffer = () => {}
  gl.clear = () => {}
  gl.drawArrays = () => {}
  gl.blitFramebuffer = () => {
    const readFbo = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
    const drawFbo = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
    blits.push({
      dstTex: fboColor0.get(drawFbo) ?? null,
      scissorEnabled: gl.isEnabled(gl.SCISSOR_TEST),
      srcTex: fboColor0.get(readFbo) ?? null,
    })
  }

  return { blits, canvas, deletedTextures, gl }
}

function createRealHarness() {
  const { blits, canvas, deletedTextures, gl } = createStatefulTestGL()
  const CGL = { MESH: { lastMesh: { id: 'initial-mesh' } } }
  const cgl = {
    CGL,
    canvas,
    canvasHeight: 64,
    canvasWidth: 64,
    currentProgram: { id: 'initial-program' },
    gl,
  }
  const backends = []
  let guardCalls = 0
  let prepCalls = 0

  const stateGuard = (g, c, callback, options) => {
    guardCalls += 1
    return withGLState(g, c, callback, options)
  }
  const prepareGLState = (g, options) => {
    prepCalls += 1
    return prepareNoisemakerGLState(g, options)
  }

  const controller = createProgramController({
    CGL,
    backendFactory: ({ canvas: targetCanvas, cgl: targetCgl }) => {
      const backend = new CablesWebGL2Backend(targetCgl, targetCanvas)
      backends.push(backend)
      return backend
    },
    canvas,
    cgl,
    createOutputTexture: ({ height, width }) => ({ delete() {}, height, tex: { id: 'out' }, width }),
    engineLoader: loadEngine,
    prepareGLState,
    stateGuard,
  })

  return {
    CGL,
    backends,
    blits,
    cgl,
    controller,
    deletedTextures,
    gl,
    guardCalls: () => guardCalls,
    prepCalls: () => prepCalls,
  }
}

test('moveState copies live stateful textures across _id: rename with the real vendored Pipeline', async () => {
  const h = createRealHarness()
  const s1 = await h.controller.configure({
    dsl: 'search synth\nreactionDiffusion(_id: "a", zoom: x4).write(o0)\nrender(o0)',
    size: { height: 64, mode: 'manual', width: 64 },
  })
  assert.equal(s1.error, null, s1.error?.message)
  assert.equal(s1.ready, true)

  const keyA = h.controller.keyOf('a', 'global_rd_state')
  assert.equal(keyA, 'global_rd_state_id_a@synth.reactionDiffusion')
  const backend1 = h.backends[0]
  const srcRead = backend1.textures.get(`${keyA}_read`)?.handle
  const srcWrite = backend1.textures.get(`${keyA}_write`)?.handle
  assert.ok(srcRead && srcWrite, 'initial stateful ping-pong textures must be allocated')

  const s2 = await h.controller.setProgram(
    'search synth\nreactionDiffusion(_id: "b", zoom: x4).write(o0)\nrender(o0)',
  )
  assert.equal(s2.error, null, s2.error?.message)
  assert.equal(s2.ready, true)
  assert.equal(h.deletedTextures.has(srcRead), false, 'source read texture must survive rename reconfiguration')
  assert.equal(h.deletedTextures.has(srcWrite), false, 'source write texture must survive rename reconfiguration')

  const keyB = h.controller.keyOf('b', 'global_rd_state')
  assert.equal(keyB, 'global_rd_state_id_b@synth.reactionDiffusion')
  const backend2 = h.backends[1]
  const dstRead = backend2.textures.get(`${keyB}_read`)?.handle
  const dstWrite = backend2.textures.get(`${keyB}_write`)?.handle
  assert.ok(dstRead && dstWrite)

  const blitsBefore = h.blits.length
  const moved = h.controller.moveState(keyA, keyB)
  assert.equal(moved, true)

  const moveBlits = h.blits.slice(blitsBefore)
  assert.equal(moveBlits.length, 2)
  assert.deepEqual(
    moveBlits.map((b) => [b.srcTex, b.dstTex]),
    [[srcRead, dstRead], [srcWrite, dstWrite]],
  )

  await h.controller.dispose()
  assert.equal(h.deletedTextures.has(srcRead), true, 'transferred read texture must be freed on dispose')
  assert.equal(h.deletedTextures.has(srcWrite), true, 'transferred write texture must be freed on dispose')
  assert.equal(h.deletedTextures.has(dstRead), true)
  assert.equal(h.deletedTextures.has(dstWrite), true)
})

test('moveState copies live stateful textures when an unnamed step adopts an _id: across setProgram', async () => {
  const h = createRealHarness()
  const s1 = await h.controller.configure({
    dsl: 'search synth\nreactionDiffusion(zoom: x4).write(o0)\nrender(o0)',
    size: { height: 64, mode: 'manual', width: 64 },
  })
  assert.equal(s1.error, null, s1.error?.message)

  const posKey = h.controller.stateKeysOf(0)?.global_rd_state
  assert.equal(posKey, 'global_rd_state_chain_0')
  const srcRead = h.backends[0].textures.get(`${posKey}_read`)?.handle
  const srcWrite = h.backends[0].textures.get(`${posKey}_write`)?.handle
  assert.ok(srcRead && srcWrite)

  const s2 = await h.controller.setProgram(
    'search synth\nreactionDiffusion(_id: "a", zoom: x4).write(o0)\nrender(o0)',
  )
  assert.equal(s2.error, null, s2.error?.message)

  const namedKey = h.controller.keyOf('a', 'global_rd_state')
  assert.equal(namedKey, 'global_rd_state_id_a@synth.reactionDiffusion')
  const dstRead = h.backends[1].textures.get(`${namedKey}_read`)?.handle
  const dstWrite = h.backends[1].textures.get(`${namedKey}_write`)?.handle
  assert.ok(dstRead && dstWrite)

  const blitsBefore = h.blits.length
  const moved = h.controller.moveState(posKey, namedKey)
  assert.equal(moved, true)

  const moveBlits = h.blits.slice(blitsBefore)
  assert.equal(moveBlits.length, 2)
  assert.deepEqual(
    moveBlits.map((b) => [b.srcTex, b.dstTex]),
    [[srcRead, dstRead], [srcWrite, dstWrite]],
  )

  await h.controller.dispose()
})

test('moveState guards WebGL2 mutations with withGLState and prepareGLState, restores host FBOs, and invalidates CGL caches', async () => {
  const h = createRealHarness()
  const s1 = await h.controller.configure({
    dsl: 'search synth, mixer\nreactionDiffusion(_id: "a", zoom: x4).blendMode(blendTex: reactionDiffusion(_id: "b", zoom: x4)).write(o0)\nrender(o0)',
    size: { height: 64, mode: 'manual', width: 64 },
  })
  assert.equal(s1.error, null, s1.error?.message)
  const keyA = h.controller.keyOf('a', 'global_rd_state')
  const keyB = h.controller.keyOf('b', 'global_rd_state')
  assert.ok(keyA && keyB)

  const hostDrawFbo = { id: 'host-draw-fbo' }
  const hostReadFbo = { id: 'host-read-fbo' }
  const hostProgram = { id: 'host-program' }
  const hostMesh = { id: 'host-mesh' }
  h.gl.enable(h.gl.SCISSOR_TEST)
  h.gl.bindFramebuffer(h.gl.DRAW_FRAMEBUFFER, hostDrawFbo)
  h.gl.bindFramebuffer(h.gl.READ_FRAMEBUFFER, hostReadFbo)
  h.cgl.currentProgram = hostProgram
  h.CGL.MESH.lastMesh = hostMesh

  const guardBefore = h.guardCalls()
  const prepBefore = h.prepCalls()
  const blitsBefore = h.blits.length

  const moved = h.controller.moveState(keyA, keyB)

  assert.equal(moved, true)
  assert.equal(h.guardCalls() - guardBefore, 1, 'moveState must execute inside stateGuard (withGLState)')
  assert.equal(h.prepCalls() - prepBefore, 1, 'moveState must run prepareGLState before blitting')

  const moveBlits = h.blits.slice(blitsBefore)
  assert.equal(moveBlits.length, 2)
  assert.deepEqual(
    moveBlits.map((b) => b.scissorEnabled),
    [false, false],
    'SCISSOR_TEST must be disabled during moveState blits',
  )
  assert.equal(h.gl.isEnabled(h.gl.SCISSOR_TEST), true, 'host SCISSOR_TEST must be restored after moveState')
  assert.equal(h.gl.getParameter(h.gl.DRAW_FRAMEBUFFER_BINDING), hostDrawFbo, 'host DRAW_FRAMEBUFFER_BINDING must be restored')
  assert.equal(h.gl.getParameter(h.gl.READ_FRAMEBUFFER_BINDING), hostReadFbo, 'host READ_FRAMEBUFFER_BINDING must be restored')
  assert.equal(h.cgl.currentProgram, null, 'cgl.currentProgram cache must be invalidated')
  assert.equal(h.CGL.MESH.lastMesh, null, 'CGL.MESH.lastMesh cache must be invalidated')

  await h.controller.dispose()
})

test('same-key stateful elements preserve live textures alongside renamed siblings, while reset clears state', async () => {
  const h = createRealHarness()
  const s1 = await h.controller.configure({
    dsl: 'search synth, mixer\nreactionDiffusion(_id: "keep", zoom: x4).blendMode(blendTex: reactionDiffusion(_id: "a", zoom: x16)).write(o0)\nrender(o0)',
    size: { height: 64, mode: 'manual', width: 64 },
  })
  assert.equal(s1.error, null, s1.error?.message)
  const keepKey = h.controller.keyOf('keep', 'global_rd_state')
  const keyA = h.controller.keyOf('a', 'global_rd_state')
  const keepSrcRead = h.backends[0].textures.get(`${keepKey}_read`)?.handle
  const keepSrcWrite = h.backends[0].textures.get(`${keepKey}_write`)?.handle
  assert.ok(keepSrcRead && keepSrcWrite)

  const blitsBeforeProgram2 = h.blits.length
  const s2 = await h.controller.setProgram(
    'search synth, mixer\nreactionDiffusion(_id: "keep", zoom: x4).blendMode(blendTex: reactionDiffusion(_id: "b", zoom: x16)).write(o0)\nrender(o0)',
  )
  assert.equal(s2.error, null, s2.error?.message)
  const keyB = h.controller.keyOf('b', 'global_rd_state')
  const keepDstRead = h.backends[1].textures.get(`${keepKey}_read`)?.handle
  const keepDstWrite = h.backends[1].textures.get(`${keepKey}_write`)?.handle
  assert.ok(keepDstRead && keepDstWrite)

  const promotionBlits = h.blits.slice(blitsBeforeProgram2)
  assert.deepEqual(
    promotionBlits.map((b) => [b.srcTex, b.dstTex]),
    [[keepSrcRead, keepDstRead], [keepSrcWrite, keepDstWrite]],
    'unchanged stateful element must copy its live ping-pong textures across setProgram',
  )
  assert.equal(h.controller.moveState(keyA, keyB), true)

  // reset() intentionally discards live state and previous-step rename history.
  await h.controller.reset()
  assert.equal(h.controller.moveState(keyA, keyB), false)

  // Context loss and disposal must never enter stateGuard during moveState.
  const guardBeforeLost = h.guardCalls()
  h.controller.handleContextLost()
  assert.equal(h.controller.moveState(keyA, keyB), false)
  assert.equal(h.guardCalls(), guardBeforeLost)

  await h.controller.dispose()
  assert.equal(h.controller.moveState(keyA, keyB), false)
  assert.equal(h.guardCalls(), guardBeforeLost)
})

test('moveState is a copy: shape refusals stay unguarded, a refused rename still restores host FBOs, and a failed copy leaves the controller usable', async () => {
  const h = createRealHarness()
  await h.controller.configure({
    dsl: 'search synth\nreactionDiffusion(_id: "a", zoom: x4).write(o0)\nrender(o0)',
    size: { height: 64, mode: 'manual', width: 64 },
  })
  const keyA = h.controller.keyOf('a', 'global_rd_state')
  await h.controller.setProgram(
    'search synth\nreactionDiffusion(_id: "b", zoom: x4).write(o0)\nrender(o0)',
  )
  const keyB = h.controller.keyOf('b', 'global_rd_state')

  // A copy keeps the source populated: the destination records survive a
  // repeated move unchanged, which a destructive move could not do.
  const destination = h.backends[1]
  const before = h.blits.length
  assert.equal(h.controller.moveState(keyA, keyB), true)
  assert.equal(h.blits.length - before, 2, 'both halves of a global_ state are copied')
  const dstRead = destination.textures.get(`${keyB}_read`)?.handle
  const dstWrite = destination.textures.get(`${keyB}_write`)?.handle
  assert.ok(dstRead && dstWrite, 'the destination key must hold live state')

  const repeatBefore = h.blits.length
  assert.equal(h.controller.moveState(keyA, keyB), true, 'a copy leaves the source readable')
  assert.equal(h.blits.length - repeatBefore, 2)
  assert.equal(destination.textures.get(`${keyB}_read`)?.handle, dstRead, 'a copy reuses the record')
  assert.equal(destination.textures.get(`${keyB}_write`)?.handle, dstWrite)

  // Refusals decided on shape alone never reach GL: the cheap checks come
  // first, so a host cannot be made to pay for a guard with bad arguments.
  const guarded = h.guardCalls()
  assert.equal(h.controller.moveState(keyB, keyB), false)
  assert.equal(h.controller.moveState(null, keyB), false)
  assert.equal(h.controller.moveState(keyB, 42), false)
  assert.equal(h.guardCalls(), guarded, 'a shape refusal must not touch GL state')

  // A source that is rename-shaped but holds no state still enters the guard
  // (`isRenameOf` matches on shape, and it runs outside it), so the invariant
  // there is not "no guard": it is "no bytes copied" plus host state restored.
  const hostDrawBefore = h.gl.getParameter(h.gl.DRAW_FRAMEBUFFER_BINDING)
  const hostReadBefore = h.gl.getParameter(h.gl.READ_FRAMEBUFFER_BINDING)
  const refusedBlits = h.blits.length
  assert.equal(h.controller.moveState('global_rd_state_id_zz@synth.reactionDiffusion', keyB), false)
  assert.equal(h.blits.length, refusedBlits, 'a refused rename must copy nothing')
  assert.equal(destination.textures.get(`${keyB}_read`)?.handle, dstRead, 'a refused rename keeps the destination record')
  assert.equal(destination.textures.get(`${keyB}_write`)?.handle, dstWrite)
  assert.equal(h.gl.getParameter(h.gl.DRAW_FRAMEBUFFER_BINDING), hostDrawBefore)
  assert.equal(h.gl.getParameter(h.gl.READ_FRAMEBUFFER_BINDING), hostReadBefore)

  // A throwing copy propagates, but the guard tears down and restores the
  // host's FBO bindings, so a failed move leaves no half-bound GL state.
  const hostDraw = { id: 'host-draw' }
  const hostRead = { id: 'host-read' }
  h.gl.bindFramebuffer(h.gl.DRAW_FRAMEBUFFER, hostDraw)
  h.gl.bindFramebuffer(h.gl.READ_FRAMEBUFFER, hostRead)
  const originalCopy = destination.copyTexture
  const copyFailure = new Error('copy-failed')
  destination.copyTexture = () => { throw copyFailure }
  try {
    assert.throws(() => h.controller.moveState(keyA, keyB), (error) => error === copyFailure)
    assert.equal(h.gl.getParameter(h.gl.DRAW_FRAMEBUFFER_BINDING), hostDraw)
    assert.equal(h.gl.getParameter(h.gl.READ_FRAMEBUFFER_BINDING), hostRead)
    assert.equal(h.controller.getState().lifecycle, 'active')
  } finally {
    destination.copyTexture = originalCopy
  }
  const rendered = await h.controller.render(1)
  assert.equal(typeof rendered, 'object')
  assert.equal(rendered.rendered, true, 'the controller still renders after a failed move')
  assert.equal(rendered.error, null)
  await h.controller.dispose()
})
