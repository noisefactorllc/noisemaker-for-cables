import assert from 'node:assert/strict'
import { test } from 'node:test'

function installTestDomShim(target = globalThis) {
  target.HTMLElement ||= class {}
  target.HTMLVideoElement ||= class {}
  target.HTMLImageElement ||= class {}
  target.HTMLCanvasElement ||= class {}
  target.ImageBitmap ||= class {}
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

installTestDomShim()

const {
  BackendTextureError,
  CablesWebGL2Backend,
  createCablesWebGL2BackendClass,
} = await import('../src/backend/cables-webgl2-backend.js')
const {
  OutputCopyError,
  TEXEL_FETCH_FRAGMENT_SHADER,
  createOutputCopier,
} = await import('../src/backend/output-copy.js')
const { WebGL2Backend } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

function createTrackingGL({
  blitError = 0,
  blitFailure = null,
  createFramebufferResults = [],
  framebufferStatuses = [],
} = {}) {
  let nextFramebuffer = 0
  let nextBuffer = 0
  let nextTexture = 0
  const calls = []
  const deletedBuffers = []
  const deletedFramebuffers = []
  const deletedTextures = []
  const boundTextures = new Map()

  const gl = {
    ARRAY_BUFFER: 0x8892,
    COLOR_ATTACHMENT0: 0x8ce0,
    COLOR_BUFFER_BIT: 0x4000,
    DRAW_FRAMEBUFFER: 0x8ca9,
    FLOAT: 0x1406,
    FRAMEBUFFER: 0x8d40,
    FRAMEBUFFER_COMPLETE: 0x8cd5,
    FRAMEBUFFER_INCOMPLETE_ATTACHMENT: 0x8cd6,
    HALF_FLOAT: 0x140b,
    INVALID_OPERATION: 0x0502,
    LINEAR: 0x2601,
    NEAREST: 0x2600,
    NO_ERROR: 0,
    READ_FRAMEBUFFER: 0x8ca8,
    RGBA: 0x1908,
    RGBA8: 0x8058,
    RGBA16F: 0x881a,
    RGBA32F: 0x8814,
    STATIC_DRAW: 0x88e4,
    TEXTURE_2D: 0x0de1,
    TEXTURE_CUBE_MAP: 0x8513,
    TEXTURE_CUBE_MAP_POSITIVE_X: 0x8515,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    UNPACK_FLIP_Y_WEBGL: 0x9240,
    UNSIGNED_BYTE: 0x1401,
    bindBuffer(...args) {
      calls.push(['bindBuffer', ...args])
    },
    bindFramebuffer(...args) {
      calls.push(['bindFramebuffer', ...args])
    },
    bindTexture(target, texture) {
      calls.push(['bindTexture', target, texture])
      boundTextures.set(target, texture)
    },
    bindVertexArray(...args) {
      calls.push(['bindVertexArray', ...args])
    },
    blitFramebuffer(...args) {
      calls.push(['blitFramebuffer', ...args])
      if (blitFailure) throw blitFailure
    },
    bufferData(...args) {
      calls.push(['bufferData', ...args])
    },
    checkFramebufferStatus(target) {
      const status = framebufferStatuses.length > 0
        ? framebufferStatuses.shift()
        : gl.FRAMEBUFFER_COMPLETE
      calls.push(['checkFramebufferStatus', target, status])
      return status
    },
    createBuffer() {
      const buffer = `buffer-${nextBuffer += 1}`
      calls.push(['createBuffer', buffer])
      return buffer
    },
    createFramebuffer() {
      const framebuffer = createFramebufferResults.length > 0
        ? createFramebufferResults.shift()
        : `fbo-${nextFramebuffer += 1}`
      calls.push(['createFramebuffer', framebuffer])
      return framebuffer
    },
    createTexture() {
      const texture = `owned-texture-${nextTexture += 1}`
      calls.push(['createTexture', texture])
      return texture
    },
    createVertexArray() {
      const vao = 'fullscreen-vao'
      calls.push(['createVertexArray', vao])
      return vao
    },
    deleteBuffer(buffer) {
      calls.push(['deleteBuffer', buffer])
      deletedBuffers.push(buffer)
    },
    deleteFramebuffer(framebuffer) {
      calls.push(['deleteFramebuffer', framebuffer])
      deletedFramebuffers.push(framebuffer)
    },
    deleteTexture(texture) {
      calls.push(['deleteTexture', texture])
      deletedTextures.push(texture)
    },
    framebufferTexture2D(...args) {
      calls.push(['framebufferTexture2D', ...args])
    },
    getError() {
      calls.push(['getError', blitError])
      const error = blitError
      blitError = 0
      return error
    },
    pixelStorei(...args) {
      calls.push(['pixelStorei', ...args])
    },
    texImage2D(...args) {
      const target = args[0]
      const bindingTarget = target >= gl.TEXTURE_CUBE_MAP_POSITIVE_X &&
        target < gl.TEXTURE_CUBE_MAP_POSITIVE_X + 6
        ? gl.TEXTURE_CUBE_MAP
        : target
      calls.push(['texImage2D', boundTextures.get(bindingTarget) ?? null, ...args])
    },
    texParameteri(...args) {
      calls.push(['texParameteri', boundTextures.get(args[0]) ?? null, ...args])
    },
    texSubImage2D(...args) {
      calls.push(['texSubImage2D', boundTextures.get(args[0]) ?? null, ...args])
    },
    enableVertexAttribArray(...args) {
      calls.push(['enableVertexAttribArray', ...args])
    },
    vertexAttribPointer(...args) {
      calls.push(['vertexAttribPointer', ...args])
    },
  }

  return { calls, deletedBuffers, deletedFramebuffers, deletedTextures, gl }
}

function createFallbackGL({ deleteProgramFailures = 0, fragmentCompiles = true } = {}) {
  const tracked = createTrackingGL()
  const { calls, gl } = tracked
  let nextShader = 0

  Object.assign(gl, {
    COMPILE_STATUS: 0x8b81,
    FRAGMENT_SHADER: 0x8b30,
    LINK_STATUS: 0x8b82,
    TEXTURE0: 0x84c0,
    TRIANGLES: 0x0004,
    VERTEX_SHADER: 0x8b31,
    activeTexture(...args) { calls.push(['activeTexture', ...args]) },
    attachShader(...args) { calls.push(['attachShader', ...args]) },
    bindTexture(...args) { calls.push(['bindTexture', ...args]) },
    bindVertexArray(...args) { calls.push(['bindVertexArray', ...args]) },
    compileShader(...args) { calls.push(['compileShader', ...args]) },
    createProgram() {
      calls.push(['createProgram', 'copy-program'])
      return 'copy-program'
    },
    createShader(type) {
      const shader = { id: nextShader += 1, type }
      calls.push(['createShader', type, shader])
      return shader
    },
    createVertexArray() {
      calls.push(['createVertexArray', 'copy-vao'])
      return 'copy-vao'
    },
    deleteProgram(...args) {
      calls.push(['deleteProgram', ...args])
      if (deleteProgramFailures > 0) {
        deleteProgramFailures -= 1
        throw new Error('deleteProgram failed')
      }
    },
    deleteShader(...args) { calls.push(['deleteShader', ...args]) },
    deleteVertexArray(...args) { calls.push(['deleteVertexArray', ...args]) },
    drawArrays(...args) { calls.push(['drawArrays', ...args]) },
    getProgramInfoLog() { return '' },
    getProgramParameter() { return true },
    getShaderInfoLog() { return '' },
    getShaderParameter(shader) {
      return shader.type !== gl.FRAGMENT_SHADER || fragmentCompiles
    },
    getUniformLocation(...args) {
      calls.push(['getUniformLocation', ...args])
      return 'source-location'
    },
    linkProgram(...args) { calls.push(['linkProgram', ...args]) },
    shaderSource(...args) { calls.push(['shaderSource', ...args]) },
    uniform1i(...args) { calls.push(['uniform1i', ...args]) },
    useProgram(...args) { calls.push(['useProgram', ...args]) },
    viewport(...args) { calls.push(['viewport', ...args]) },
  })

  return tracked
}

class FakeWebGL2Backend {
  constructor(context, canvas) {
    this.constructorArguments = [context, canvas]
    this.context = context
    this.gl = context
    this.canvas = canvas
    this.textures = new Map()
    this.fbos = new Map()
    this.defaultTexture = null
    this.baseDestroyedTextureIds = []
  }

  async init() {
    this.defaultTexture = 'reference-default'
  }

  createFullscreenVAO() {
    const buffer = this.gl.createBuffer()
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer)
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), this.gl.STATIC_DRAW)
    const vao = this.gl.createVertexArray()
    this.gl.bindVertexArray(vao)
    this.gl.enableVertexAttribArray(0)
    this.gl.vertexAttribPointer(0, 2, this.gl.FLOAT, false, 0, 0)
    this.gl.bindVertexArray(null)
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, null)
    return vao
  }

  createTexture(id, spec) {
    const handle = `owned-${id}`
    this.textures.set(id, {
      format: spec.format,
      glFormat: spec.glFormat,
      handle,
      height: spec.height,
      width: spec.width,
    })
    this.fbos.set(id, `fbo-${id}`)
    return handle
  }

  createTexture3D(id, spec) {
    return this.createTexture(id, spec)
  }

  createCubeTexture(id, spec) {
    return this.createTexture(id, {
      format: 'rgba16f',
      height: spec.size,
      width: spec.size,
    })
  }

  destroyTexture(id) {
    this.baseDestroyedTextureIds.push(id)
    const texture = this.textures.get(id)
    if (texture) this.gl.deleteTexture(texture.handle)
    this.textures.delete(id)

    const fbo = this.fbos.get(id)
    if (fbo) this.gl.deleteFramebuffer(fbo)
    this.fbos.delete(id)
  }

  destroy() {
    if (!this.gl) return
    for (const id of [...this.textures.keys()]) this.destroyTexture(id)
    this.gl = null
    this.context = null
  }
}

class FailOnceDestroyBackend extends FakeWebGL2Backend {
  destroy(...args) {
    this.baseDestroyCalls = (this.baseDestroyCalls ?? 0) + 1
    if (this.baseDestroyCalls === 1) throw new Error('base destroy failed')
    return super.destroy(...args)
  }
}

function createCompilerGL({
  attributeFailure = null,
  fragmentCompiles = true,
  linkSucceeds = true,
  uniformBlockBindingFailure = null,
  uniformBlockBindingFailureAt = -1,
  uniformBlockCount = 0,
} = {}) {
  const tracked = createTrackingGL()
  const { calls, gl } = tracked
  let nextShader = 0

  Object.assign(gl, {
    ACTIVE_UNIFORM_BLOCKS: 0x8a36,
    ACTIVE_UNIFORMS: 0x8b86,
    COMPILE_STATUS: 0x8b81,
    FRAGMENT_SHADER: 0x8b30,
    LINK_STATUS: 0x8b82,
    DYNAMIC_DRAW: 0x88e8,
    MAX_UNIFORM_BLOCK_SIZE: 0x8a30,
    UNIFORM_BLOCK_DATA_SIZE: 0x8a40,
    UNIFORM_BUFFER: 0x8a11,
    VERTEX_SHADER: 0x8b31,
    attachShader(...args) { calls.push(['attachShader', ...args]) },
    bindAttribLocation(...args) { calls.push(['bindAttribLocation', ...args]) },
    compileShader(...args) { calls.push(['compileShader', ...args]) },
    createProgram() {
      calls.push(['createProgram', 'compiled-program'])
      return 'compiled-program'
    },
    createShader(type) {
      const shader = { id: nextShader += 1, type }
      calls.push(['createShader', type, shader])
      return shader
    },
    deleteProgram(...args) { calls.push(['deleteProgram', ...args]) },
    deleteShader(...args) { calls.push(['deleteShader', ...args]) },
    getActiveUniformBlockName(_program, index) { return `Block${index}` },
    getActiveUniformBlockParameter() { return 16 },
    getAttribLocation(_program, name) {
      if (attributeFailure) throw attributeFailure
      return `attribute-${name}`
    },
    getParameter(parameter) {
      if (parameter === gl.MAX_UNIFORM_BLOCK_SIZE) return 65_536
      throw new Error(`unexpected parameter ${parameter}`)
    },
    getProgramInfoLog() { return 'link failed' },
    getProgramParameter(_program, parameter) {
      if (parameter === gl.LINK_STATUS) return linkSucceeds
      if (parameter === gl.ACTIVE_UNIFORMS) return 0
      if (parameter === gl.ACTIVE_UNIFORM_BLOCKS) return uniformBlockCount
      throw new Error(`unexpected program parameter ${parameter}`)
    },
    getShaderInfoLog() { return 'fragment failed' },
    getShaderParameter(shader) {
      return shader.type !== gl.FRAGMENT_SHADER || fragmentCompiles
    },
    linkProgram(...args) { calls.push(['linkProgram', ...args]) },
    shaderSource(...args) { calls.push(['shaderSource', ...args]) },
    uniformBlockBinding(...args) {
      calls.push(['uniformBlockBinding', ...args])
      if (args[1] === uniformBlockBindingFailureAt) {
        throw uniformBlockBindingFailure ?? new Error(`uniform block ${args[1]} binding failed`)
      }
    },
  })

  return tracked
}

function createBitmap(width, height) {
  const source = new ImageBitmap()
  source.width = width
  source.height = height
  return source
}

function registerHostTexture(backend, id, ownership, width = 4, height = 3) {
  backend.registerExternalTexture(id, {
    format: ownership === 'default' ? 'rgba8' : 'external',
    glFormat: null,
    handle: `cgl-${ownership}-${id}`,
    height,
    width,
  }, { kind: 'media', ownership })
  return `cgl-${ownership}-${id}`
}

test('real backend is a pinned WebGL2Backend subclass and present only records the ID', () => {
  const calls = []
  const gl = {
    bindFramebuffer(...args) { calls.push(['bindFramebuffer', ...args]) },
    clear(...args) { calls.push(['clear', ...args]) },
    drawArrays(...args) { calls.push(['drawArrays', ...args]) },
  }
  const cgl = { gl }
  const canvas = { id: 'shared-canvas' }

  const backend = new CablesWebGL2Backend(cgl, canvas)

  assert.ok(backend instanceof WebGL2Backend)
  assert.equal(backend.gl, gl)
  assert.equal(backend.context, gl)
  assert.equal(backend.canvas, canvas)
  backend.present('final-step')
  assert.equal(backend.presentedTextureId, 'final-step')
  assert.deepEqual(calls, [])
})

test('presented texture info includes the reference texture and FBO without mutating it', () => {
  const { gl } = createTrackingGL()
  const Backend = createCablesWebGL2BackendClass(FakeWebGL2Backend)
  const backend = new Backend({ gl }, { id: 'canvas' })
  const record = {
    format: 'rgba16f',
    glFormat: { internalFormat: gl.RGBA16F },
    handle: 'final-handle',
    height: 45,
    width: 80,
  }
  backend.textures.set('final-step', record)
  backend.fbos.set('final-step', 'final-fbo')
  backend.present('final-step')

  const info = backend.getPresentedTextureInfo()

  assert.notEqual(info, record)
  assert.deepEqual(info, {
    ...record,
    fbo: 'final-fbo',
    id: 'final-step',
    ownership: 'owned',
  })
  assert.deepEqual(record, {
    format: 'rgba16f',
    glFormat: { internalFormat: gl.RGBA16F },
    handle: 'final-handle',
    height: 45,
    width: 80,
  })
})

test('missing presentation and missing presented textures are categorized separately', () => {
  const { gl } = createTrackingGL()
  const Backend = createCablesWebGL2BackendClass(FakeWebGL2Backend)
  const backend = new Backend({ gl })

  assert.throws(
    () => backend.getPresentedTextureInfo(),
    (error) => error instanceof BackendTextureError &&
      error.code === 'ERR_MISSING_PRESENTED_TEXTURE_ID',
  )

  backend.present('gone')
  assert.throws(
    () => backend.getPresentedTextureInfo(),
    (error) => error instanceof BackendTextureError &&
      error.code === 'ERR_MISSING_PRESENTED_TEXTURE',
  )
})

test('ownership is explicit and replacing owned records uses the superclass destroy path', async () => {
  const { deletedTextures, gl } = createTrackingGL()
  const Backend = createCablesWebGL2BackendClass(FakeWebGL2Backend)
  const backend = new Backend({ gl })
  await backend.init()

  backend.createTexture('media_step_0', {
    format: 'rgba16f',
    height: 24,
    width: 32,
  })
  assert.equal(backend.getTextureOwnership('media_step_0'), 'owned')
  assert.equal(backend.getDefaultTextureInfo().ownership, 'default')

  backend.registerExternalTexture('media_step_0', {
    format: 'rgba8',
    glFormat: { internalFormat: 0x8058 },
    handle: 'cgl-media',
    height: 48,
    width: 64,
  }, { kind: 'media' })
  backend.registerExternalTexture('stable-output', {
    format: 'rgba16f',
    glFormat: { internalFormat: gl.RGBA16F },
    handle: 'cgl-output',
    height: 48,
    width: 64,
  }, { kind: 'output' })

  assert.deepEqual(backend.baseDestroyedTextureIds, ['media_step_0'])
  assert.deepEqual(deletedTextures, ['owned-media_step_0'])
  assert.equal(backend.getTextureOwnership('media_step_0'), 'external')
  assert.equal(backend.getTextureOwnership('stable-output'), 'external')
  assert.equal(backend.getTextureKind('media_step_0'), 'media')
  assert.equal(backend.getTextureKind('stable-output'), 'output')
})

test('destroy is idempotent, releases owned/default textures once, and preserves CGL handles', async () => {
  const { deletedTextures, gl } = createTrackingGL()
  const Backend = createCablesWebGL2BackendClass(FakeWebGL2Backend)
  const backend = new Backend({ gl })
  await backend.init()
  backend.createTexture('owned', { format: 'rgba16f', height: 8, width: 8 })
  backend.registerExternalTexture('media_step_0', {
    format: 'rgba8',
    handle: 'cgl-media',
    height: 8,
    width: 8,
  }, { kind: 'media' })
  backend.registerExternalTexture('stable-output', {
    format: 'rgba16f',
    handle: 'cgl-output',
    height: 8,
    width: 8,
  }, { kind: 'output' })

  backend.destroy()
  backend.destroy()

  assert.deepEqual(deletedTextures.sort(), ['owned-owned', 'reference-default'].sort())
  assert.ok(!deletedTextures.includes('cgl-media'))
  assert.ok(!deletedTextures.includes('cgl-output'))
  assert.equal(backend.gl, null)
})

function assertDirectUploadDetaches(method) {
  const scenarios = [
    { height: 3, ownership: 'external', width: 4 },
    { height: 6, ownership: 'default', width: 8 },
  ]

  for (const [index, scenario] of scenarios.entries()) {
    const { calls, deletedTextures, gl } = createTrackingGL()
    const backend = new CablesWebGL2Backend({ gl })
    const id = `direct-upload-${index}`
    const hostHandle = registerHostTexture(backend, id, scenario.ownership, 4, 3)

    method({ backend, gl, id, ...scenario })

    assert.ok(!deletedTextures.includes(hostHandle), `${method.name} deleted ${scenario.ownership}`)
    assert.equal(backend.getTextureOwnership(id), 'owned')
    assert.notEqual(backend.textures.get(id).handle, hostHandle)
    const uploads = calls.filter((call) =>
      call[0] === 'texImage2D' || call[0] === 'texSubImage2D')
    assert.ok(uploads.length > 0)
    assert.ok(uploads.every((call) => call[1] !== hostHandle),
      `${method.name} uploaded CPU data into ${scenario.ownership}`)
  }
}

test('updateTextureFromSource detaches external/default records before any CPU upload', () => {
  assertDirectUploadDetaches(function updateFromSource({ backend, height, id, width }) {
    backend.updateTextureFromSource(id, createBitmap(width, height))
  })
})

test('updateTextureFromSource supports borrowed VideoFrame and validates dimensions', () => {
  const { gl } = createTrackingGL()
  const backend = new CablesWebGL2Backend({ gl })
  const id = 'vf-test'

  class MockVideoFrame {
    constructor({ displayWidth, displayHeight, visibleRect, rotation = 0 }) {
      this.displayWidth = displayWidth
      this.displayHeight = displayHeight
      this.visibleRect = visibleRect || { width: displayWidth, height: displayHeight }
      this.rotation = rotation
    }
  }
  const previousVideoFrame = globalThis.VideoFrame
  globalThis.VideoFrame = MockVideoFrame

  try {
    const frame = new MockVideoFrame({ displayWidth: 4, displayHeight: 2 })
    const dims = backend.updateTextureFromSource(id, frame)
    assert.deepEqual(dims, { width: 4, height: 2 })
    assert.ok(backend.textures.has(id))

    const anamorphic = new MockVideoFrame({
      displayWidth: 8,
      displayHeight: 2,
      visibleRect: { width: 4, height: 2 },
    })
    const rejected = backend.updateTextureFromSource('vf-bad', anamorphic)
    assert.deepEqual(rejected, { width: 0, height: 0 })

    const rotated = new MockVideoFrame({
      displayWidth: 2,
      displayHeight: 4,
      visibleRect: { width: 4, height: 2 },
      rotation: 90,
    })
    const rotDims = backend.updateTextureFromSource('vf-rot', rotated)
    assert.deepEqual(rotDims, { width: 2, height: 4 })
  } finally {
    if (previousVideoFrame === undefined) {
      delete globalThis.VideoFrame
    } else {
      globalThis.VideoFrame = previousVideoFrame
    }
  }
})

test('_uploadMeshTexture detaches external/default records before any CPU upload', () => {
  assertDirectUploadDetaches(function uploadMeshTexture({ backend, gl, height, id, width }) {
    backend._uploadMeshTexture(
      id,
      new Float32Array(width * height * 4),
      width,
      height,
      gl.RGBA32F,
      'rgba32f',
    )
  })
})

test('uploadDataTexture detaches external/default records before any CPU upload', () => {
  assertDirectUploadDetaches(function uploadDataTexture({ backend, height, id, width }) {
    backend.uploadDataTexture(id, new Float32Array(width * height * 4), width, height)
  })
})

test('all reference allocation paths detach non-owning records and their adapter FBOs first', () => {
  const { deletedFramebuffers, deletedTextures, gl } = createTrackingGL()
  const Backend = createCablesWebGL2BackendClass(FakeWebGL2Backend)
  const backend = new Backend({ gl })
  const cases = [
    ['texture-2d', 'external', () => backend.createTexture('texture-2d', {
      format: 'rgba16f', height: 4, width: 5,
    })],
    ['texture-3d', 'default', () => backend.createTexture3D('texture-3d', {
      depth: 2, format: 'rgba16f', height: 4, width: 5,
    })],
    ['texture-cube', 'external', () => backend.createCubeTexture('texture-cube', { size: 5 })],
  ]

  for (const [id, ownership, allocate] of cases) {
    const hostHandle = registerHostTexture(backend, id, ownership)
    backend.fbos.set(id, `adapter-fbo-${id}`)
    allocate()
    assert.ok(!deletedTextures.includes(hostHandle))
    assert.ok(deletedFramebuffers.includes(`adapter-fbo-${id}`))
    assert.equal(backend.getTextureOwnership(id), 'owned')
  }
})

test('backend destruction retries superclass failure without repeating successful adapter cleanup', async () => {
  const { deletedBuffers, deletedTextures, gl } = createTrackingGL()
  const Backend = createCablesWebGL2BackendClass(FailOnceDestroyBackend)
  const backend = new Backend({ gl })
  await backend.init()
  backend.createFullscreenVAO()
  registerHostTexture(backend, 'media_step_0', 'external')

  assert.throws(() => backend.destroy(), /base destroy failed/)
  assert.equal(backend.getTextureOwnership('media_step_0'), 'external')

  backend.destroy()
  backend.destroy()

  assert.equal(backend.baseDestroyCalls, 2)
  assert.deepEqual(deletedBuffers, ['buffer-1'])
  assert.equal(deletedTextures.filter((handle) => handle === 'reference-default').length, 1)
  assert.ok(!deletedTextures.includes('cgl-external-media_step_0'))
  assert.equal(backend.gl, null)
})

test('compileProgram preserves fragment compile errors and releases the compiled vertex shader', async () => {
  const { calls, gl } = createCompilerGL({ fragmentCompiles: false })
  const backend = new CablesWebGL2Backend({ gl })
  const originalConsoleError = console.error
  console.error = () => {}
  let failure
  try {
    await backend.compileProgram('broken-fragment', { source: 'void main() {}' })
  } catch (error) {
    failure = error
  } finally {
    console.error = originalConsoleError
  }

  assert.equal(failure.code, 'ERR_SHADER_COMPILE')
  assert.equal(failure.detail, 'fragment failed')
  assert.equal(calls.filter((call) => call[0] === 'deleteShader').length, 2)
  assert.equal(calls.filter((call) => call[0] === 'createProgram').length, 0)
})

test('compileProgram preserves link errors and releases both shaders and the failed program', async () => {
  const { calls, gl } = createCompilerGL({ linkSucceeds: false })
  const backend = new CablesWebGL2Backend({ gl })
  let failure
  try {
    await backend.compileProgram('broken-link', { source: 'void main() {}' })
  } catch (error) {
    failure = error
  }

  assert.equal(failure.code, 'ERR_SHADER_LINK')
  assert.equal(failure.detail, 'link failed')
  assert.equal(failure.program, 'broken-link')
  assert.ok(failure instanceof Error, 'a link failure is an Error, not a bare object literal')
  assert.equal(failure.message, 'link failed')
  assert.equal(calls.filter((call) => call[0] === 'deleteShader').length, 2)
  assert.deepEqual(
    calls.filter((call) => call[0] === 'deleteProgram'),
    [['deleteProgram', 'compiled-program']],
  )
})

test('compileProgram keeps a successful reference-shaped program and releases only its shaders', async () => {
  const { calls, gl } = createCompilerGL()
  const backend = new CablesWebGL2Backend({ gl })

  const compiled = await backend.compileProgram('working', { source: 'void main() {}' })

  assert.equal(compiled.handle, 'compiled-program')
  assert.deepEqual({ ...compiled.uniforms }, {})
  assert.deepEqual(compiled.uniformBlocks, [])
  assert.deepEqual(compiled.attributes, {
    aPosition: 'attribute-aPosition',
    a_position: 'attribute-a_position',
  })
  assert.equal(backend.programs.get('working'), compiled)
  assert.equal(calls.filter((call) => call[0] === 'deleteShader').length, 2)
  assert.equal(calls.filter((call) => call[0] === 'deleteProgram').length, 0)
})

test('compileProgram releases the previous program and uniform blocks when replacing an ID', async () => {
  const { calls, gl } = createCompilerGL({ uniformBlockCount: 2 })
  let nextProgram = 0
  gl.createProgram = () => `compiled-program-${++nextProgram}`
  const backend = new CablesWebGL2Backend({ gl })
  const spec = {
    source: 'void main() {}',
    uniformLayout: { time: { components: 'x', slot: 0 } },
  }

  const first = await backend.compileProgram('working-ubo', spec)
  const firstHandle = first.handle
  const firstBuffers = first.uniformBlocks.map((block) => block.buffer)
  const second = await backend.compileProgram('working-ubo', spec)

  assert.notEqual(first, second)
  assert.equal(backend.programs.get('working-ubo'), second)
  assert.deepEqual(calls.filter((call) => call[0] === 'deleteProgram'), [
    ['deleteProgram', firstHandle],
  ])
  assert.deepEqual(
    calls.filter((call) => call[0] === 'deleteBuffer').map((call) => call[1]).sort(),
    firstBuffers.sort(),
  )
  assert.equal(first.handle, null)
  assert.deepEqual(
    [...backend._uniformBlockBuffers].sort(),
    second.uniformBlocks.map((block) => block.buffer).sort(),
  )
})

test('compileProgram keeps a previous program that the pipeline retains', async () => {
  const { calls, gl } = createCompilerGL({ uniformBlockCount: 2 })
  let nextProgram = 0
  gl.createProgram = () => `compiled-program-${++nextProgram}`
  const backend = new CablesWebGL2Backend({ gl })
  const spec = {
    source: 'void main() {}',
    uniformLayout: { time: { components: 'x', slot: 0 } },
  }

  const first = await backend.compileProgram('retained-ubo', spec)
  backend._retainedPrograms = new Set([first])
  const second = await backend.compileProgram('retained-ubo', spec)
  backend._retainedPrograms = null

  assert.equal(backend.programs.get('retained-ubo'), second)
  assert.equal(first.handle, 'compiled-program-1')
  assert.equal(calls.filter((call) => call[0] === 'deleteProgram').length, 0)
  assert.equal(calls.filter((call) => call[0] === 'deleteBuffer').length, 0)

  backend.releaseProgram(first)
  assert.deepEqual(calls.filter((call) => call[0] === 'deleteProgram'), [
    ['deleteProgram', 'compiled-program-1'],
  ])
  assert.deepEqual(
    [...backend._uniformBlockBuffers].sort(),
    second.uniformBlocks.map((block) => block.buffer).sort(),
  )
})

test('releaseProgram deletes the program and untracks all its uniform-block buffers', async () => {
  const { calls, gl } = createCompilerGL({ uniformBlockCount: 2 })
  const backend = new CablesWebGL2Backend({ gl })
  const program = await backend.compileProgram('working-ubo', {
    source: 'void main() {}',
    uniformLayout: { time: { components: 'x', slot: 0 } },
  })

  const handle = program.handle
  const buffers = program.uniformBlocks.map((block) => block.buffer)
  backend.releaseProgram(program)

  assert.deepEqual(calls.filter((call) => call[0] === 'deleteProgram'), [
    ['deleteProgram', handle],
  ])
  assert.deepEqual(
    calls.filter((call) => call[0] === 'deleteBuffer').map((call) => call[1]).sort(),
    buffers.sort(),
  )
  assert.equal(backend._uniformBlockBuffers.size, 0)
  assert.equal(program.handle, null)
})

test('replacement retains the new program when old uniform-block cleanup fails', async () => {
  const { calls, gl } = createCompilerGL({ uniformBlockCount: 2 })
  let nextProgram = 0
  gl.createProgram = () => `compiled-program-${++nextProgram}`
  const backend = new CablesWebGL2Backend({ gl })
  const spec = {
    source: 'void main() {}',
    uniformLayout: { time: { components: 'x', slot: 0 } },
  }
  const first = await backend.compileProgram('working-ubo', spec)
  const firstHandle = first.handle
  const failedBuffer = first.uniformBlocks[0].buffer
  const originalDeleteBuffer = gl.deleteBuffer
  gl.deleteBuffer = (buffer) => {
    if (buffer === failedBuffer) throw new Error('old uniform block deletion failed')
    originalDeleteBuffer(buffer)
  }

  await assert.rejects(
    backend.compileProgram('working-ubo', spec),
    (error) => error instanceof AggregateError &&
      error.errors.some((failure) => failure.message === 'old uniform block deletion failed'),
  )

  const current = backend.programs.get('working-ubo')
  assert.equal(current.handle, 'compiled-program-2')
  assert.deepEqual(calls.filter((call) => call[0] === 'deleteProgram'), [
    ['deleteProgram', firstHandle],
  ])
  assert.deepEqual(
    [...backend._uniformBlockBuffers].sort(),
    [failedBuffer, ...current.uniformBlocks.map((block) => block.buffer)].sort(),
  )
})

test('compileProgram releases every partial uniform-block buffer when later compilation fails', async () => {
  for (const options of [
    { attributeFailure: new Error('attribute lookup failed'), uniformBlockCount: 2 },
    { uniformBlockBindingFailureAt: 1, uniformBlockCount: 2 },
  ]) {
    const { calls, gl } = createCompilerGL(options)
    const backend = new CablesWebGL2Backend({ gl })

    await assert.rejects(
      backend.compileProgram('broken-ubo', {
        source: 'void main() {}',
        uniformLayout: { time: { components: 'x', slot: 0 } },
      }),
    )

    const created = calls.filter((call) => call[0] === 'createBuffer').map((call) => call[1])
    const deleted = calls.filter((call) => call[0] === 'deleteBuffer').map((call) => call[1])
    assert.deepEqual(deleted.sort(), created.sort())
  }
})

test('compileProgram still releases uniform-block buffers when failed-program deletion also throws', async () => {
  const primary = new Error('attribute lookup failed')
  const { calls, gl } = createCompilerGL({
    attributeFailure: primary,
    uniformBlockCount: 2,
  })
  const originalDeleteProgram = gl.deleteProgram
  gl.deleteProgram = (program) => {
    originalDeleteProgram(program)
    throw new Error('program deletion failed')
  }
  const backend = new CablesWebGL2Backend({ gl })

  await assert.rejects(
    backend.compileProgram('broken-cleanup', {
      source: 'void main() {}',
      uniformLayout: { time: { components: 'x', slot: 0 } },
    }),
    (error) => error === primary &&
      error.cleanupErrors?.some((failure) => failure.message === 'program deletion failed'),
  )

  const created = calls.filter((call) => call[0] === 'createBuffer').map((call) => call[1])
  const deleted = calls.filter((call) => call[0] === 'deleteBuffer').map((call) => call[1])
  assert.deepEqual(deleted.sort(), created.sort())
})

test('compileProgram merges inner uniform-buffer and outer program cleanup failures in order', async () => {
  const primary = new Error('uniform block binding failed')
  const innerCleanup = new Error('uniform buffer deletion failed')
  const outerCleanup = new Error('program deletion failed')
  const { calls, gl } = createCompilerGL({
    uniformBlockBindingFailure: primary,
    uniformBlockBindingFailureAt: 1,
    uniformBlockCount: 2,
  })
  const originalDeleteBuffer = gl.deleteBuffer
  gl.deleteBuffer = (buffer) => {
    if (buffer === 'buffer-1') {
      calls.push(['deleteBuffer', buffer])
      throw innerCleanup
    }
    originalDeleteBuffer(buffer)
  }
  const originalDeleteProgram = gl.deleteProgram
  gl.deleteProgram = (program) => {
    originalDeleteProgram(program)
    throw outerCleanup
  }
  const backend = new CablesWebGL2Backend({ gl })

  await assert.rejects(
    backend.compileProgram('broken-nested-cleanup', {
      source: 'void main() {}',
      uniformLayout: { time: { components: 'x', slot: 0 } },
    }),
    (error) => error === primary &&
      error.cleanupErrors?.length === 2 &&
      error.cleanupErrors[0] === innerCleanup &&
      error.cleanupErrors[1] === outerCleanup,
  )
})

test('backend destroy releases successful uniform-block buffers exactly once', async () => {
  const { calls, gl } = createCompilerGL({ uniformBlockCount: 2 })
  const backend = new CablesWebGL2Backend({ gl })
  await backend.compileProgram('working-ubo', {
    source: 'void main() {}',
    uniformLayout: { time: { components: 'x', slot: 0 } },
  })

  backend.destroy()
  backend.destroy()

  const created = calls.filter((call) => call[0] === 'createBuffer').map((call) => call[1])
  const deleted = calls.filter((call) => call[0] === 'deleteBuffer').map((call) => call[1])
  assert.deepEqual(deleted.sort(), created.sort())
})

test('backend destroy retries only uniform-block buffers whose deletion failed', async () => {
  const { calls, gl } = createCompilerGL({ uniformBlockCount: 2 })
  const originalDeleteBuffer = gl.deleteBuffer
  let failures = 1
  gl.deleteBuffer = (buffer) => {
    if (buffer === 'buffer-1' && failures > 0) {
      failures -= 1
      calls.push(['deleteBuffer', buffer])
      throw new Error('uniform buffer delete failed')
    }
    originalDeleteBuffer(buffer)
  }
  const backend = new CablesWebGL2Backend({ gl })
  await backend.compileProgram('retry-ubo', {
    source: 'void main() {}',
    uniformLayout: { time: { components: 'x', slot: 0 } },
  })

  assert.throws(
    () => backend.destroy(),
    (error) => error instanceof AggregateError && error.errors.length === 1,
  )
  backend.destroy()
  backend.destroy()

  const deletes = calls.filter((call) => call[0] === 'deleteBuffer')
  assert.equal(deletes.filter((call) => call[1] === 'buffer-1').length, 2)
  assert.equal(deletes.filter((call) => call[1] === 'buffer-2').length, 1)
})

test('output copier keeps one RGBA16F nearest/clamp CGL texture per size', () => {
  const { gl } = createTrackingGL()
  const allocations = []
  const destroyed = []
  const createTexture = (spec) => {
    allocations.push(spec)
    return { tex: `output-${allocations.length}` }
  }
  const copier = createOutputCopier({
    createTexture,
    destroyTexture: (texture) => destroyed.push(texture),
    gl,
  })

  const first = copier.resize(160, 90)
  const same = copier.resize(160, 90)
  const second = copier.resize(320, 180)

  assert.equal(first, same)
  assert.notEqual(first, second)
  assert.deepEqual(allocations, [
    {
      height: 90,
      magFilter: 'nearest',
      minFilter: 'nearest',
      pixelFormat: 'PFORMATSTR_RGBA16F',
      width: 160,
      wrapS: 'clamp-to-edge',
      wrapT: 'clamp-to-edge',
    },
    {
      height: 180,
      magFilter: 'nearest',
      minFilter: 'nearest',
      pixelFormat: 'PFORMATSTR_RGBA16F',
      width: 320,
      wrapS: 'clamp-to-edge',
      wrapT: 'clamp-to-edge',
    },
  ])
  assert.deepEqual(destroyed, [first])

  copier.dispose()
  copier.dispose()
  assert.deepEqual(destroyed, [first, second])
})

test('output resize preserves the last-good texture and retries failed retirement without leaks', () => {
  const { gl } = createTrackingGL()
  const allocations = []
  const destroyCalls = []
  let firstDestroyFailures = 1
  const copier = createOutputCopier({
    createTexture(spec) {
      const texture = { spec, tex: `output-${allocations.length + 1}` }
      allocations.push(texture)
      return texture
    },
    destroyTexture(texture) {
      destroyCalls.push(texture)
      if (texture === allocations[0] && firstDestroyFailures > 0) {
        firstDestroyFailures -= 1
        throw new Error('prior output destroy failed')
      }
    },
    gl,
  })

  const first = copier.resize(16, 9)
  assert.throws(() => copier.resize(32, 18), /prior output destroy failed/)
  assert.equal(copier.getTexture(), first)
  assert.deepEqual(destroyCalls, [first, allocations[1]])

  const replacement = copier.resize(32, 18)
  assert.equal(copier.getTexture(), replacement)
  assert.notEqual(replacement, allocations[1])
  assert.deepEqual(destroyCalls, [first, allocations[1], first])

  copier.dispose()
  assert.deepEqual(destroyCalls, [first, allocations[1], first, replacement])
})

test('output resize retains a failed replacement cleanup for a later successful resize retry', () => {
  const { gl } = createTrackingGL()
  const allocations = []
  const attempts = new Map()
  const copier = createOutputCopier({
    createTexture() {
      const texture = { tex: `output-${allocations.length + 1}` }
      allocations.push(texture)
      return texture
    },
    destroyTexture(texture) {
      const count = (attempts.get(texture) ?? 0) + 1
      attempts.set(texture, count)
      if ((texture === allocations[0] || texture === allocations[1]) && count === 1) {
        throw new Error(`delete ${texture.tex} failed`)
      }
    },
    gl,
  })

  const first = copier.resize(16, 9)
  assert.throws(
    () => copier.resize(32, 18),
    (error) => error instanceof AggregateError && error.errors.length === 2,
  )
  assert.equal(copier.getTexture(), first)

  const replacement = copier.resize(32, 18)
  assert.equal(copier.getTexture(), replacement)
  copier.dispose()
  assert.equal(attempts.get(first), 2)
  assert.equal(attempts.get(allocations[1]), 2)
  assert.equal(attempts.get(replacement), 1)
})

test('output copier reuses checked attachments until a handle changes and retries incomplete attachments', () => {
  const { calls, gl } = createTrackingGL({ framebufferStatuses: [0x8cd6] })
  const copier = createOutputCopier({
    createTexture: ({ width }) => ({ tex: 'destination-' + width }),
    destroyTexture() {},
    gl,
  })
  const source = { format: 'rgba16f', handle: 'first', height: 9, width: 17 }
  copier.resize(17, 9)
  assert.throws(() => copier.copy(source), { code: 'ERR_OUTPUT_DESTINATION_FRAMEBUFFER_INCOMPLETE' })
  copier.copy(source)
  copier.copy(source)
  source.handle = 'second'
  copier.copy(source)
  copier.resize(18, 9)
  copier.copy({ ...source, width: 18, handle: 'resized' })
  const attachments = calls.filter(([op]) => op === 'framebufferTexture2D')
  assert.deepEqual(attachments.map(call => call[4]), [
    'destination-17', 'destination-17', 'first', 'second', 'destination-18', 'resized',
  ])
  assert.equal(calls.filter(([op]) => op === 'checkFramebufferStatus').length, attachments.length)
  assert.equal(calls.filter(([op]) => op === 'blitFramebuffer').length, 4)
  copier.dispose()
})

test('output copier blits exact matching RGBA16F texels between private FBOs', () => {
  const { calls, gl } = createTrackingGL()
  const output = { tex: 'cgl-output' }
  const copier = createOutputCopier({
    createTexture: () => output,
    destroyTexture() {},
    gl,
  })
  copier.resize(17, 9)

  assert.equal(copier.copy({
    format: 'rgba16f',
    glFormat: { internalFormat: gl.RGBA16F },
    handle: 'noisemaker-source',
    height: 9,
    width: 17,
  }), output)

  assert.ok(calls.some((call) => call[0] === 'framebufferTexture2D' &&
    call[1] === gl.READ_FRAMEBUFFER && call[4] === 'noisemaker-source'))
  assert.ok(calls.some((call) => call[0] === 'framebufferTexture2D' &&
    call[1] === gl.DRAW_FRAMEBUFFER && call[4] === 'cgl-output'))
  assert.deepEqual(calls.find((call) => call[0] === 'blitFramebuffer'), [
    'blitFramebuffer',
    0, 0, 17, 9,
    0, 0, 17, 9,
    gl.COLOR_BUFFER_BIT,
    gl.NEAREST,
  ])
})

test('output copier categorizes a null destination FBO without binding the default framebuffer', () => {
  const { calls, gl } = createTrackingGL({ createFramebufferResults: [null] })
  const copier = createOutputCopier({
    createTexture: () => ({ tex: 'cgl-output' }),
    destroyTexture() {},
    gl,
  })
  copier.resize(17, 9)

  assert.throws(
    () => copier.copy({ format: 'rgba16f', handle: 'source', height: 9, width: 17 }),
    (error) => error instanceof OutputCopyError &&
      error.code === 'ERR_OUTPUT_FRAMEBUFFER_CREATE' &&
      error.role === 'destination',
  )
  assert.ok(!calls.some((call) => call[0] === 'bindFramebuffer' && call[2] === null))
  assert.equal(calls.filter((call) => call[0] === 'blitFramebuffer').length, 0)
})

test('output copier rejects an incomplete destination before blit or fallback drawing', () => {
  const fallbackCalls = []
  const { calls, gl } = createTrackingGL({ framebufferStatuses: [0x8cd6] })
  const copier = createOutputCopier({
    createFallback: () => ({
      copy(...args) { fallbackCalls.push(args) },
      dispose() {},
    }),
    createTexture: () => ({ tex: 'cgl-output' }),
    destroyTexture() {},
    gl,
  })
  copier.resize(17, 9)

  assert.throws(
    () => copier.copy({ format: 'rgba16f', handle: 'source', height: 9, width: 17 }),
    (error) => error instanceof OutputCopyError &&
      error.code === 'ERR_OUTPUT_DESTINATION_FRAMEBUFFER_INCOMPLETE' &&
      error.status === gl.FRAMEBUFFER_INCOMPLETE_ATTACHMENT,
  )
  assert.equal(calls.filter((call) => call[0] === 'blitFramebuffer').length, 0)
  assert.deepEqual(fallbackCalls, [])
  assert.ok(!calls.some((call) => call[0] === 'bindFramebuffer' && call[2] === null))
})

test('output copier uses texelFetch fallback when the exact-copy read FBO is incomplete', () => {
  const fallbackCalls = []
  const { calls, gl } = createTrackingGL({
    framebufferStatuses: [0x8cd5, 0x8cd6],
  })
  const output = { tex: 'cgl-output' }
  const source = { format: 'rgba16f', handle: 'source', height: 9, width: 17 }
  const copier = createOutputCopier({
    createFallback: () => ({
      copy(...args) { fallbackCalls.push(args) },
      dispose() {},
    }),
    createTexture: () => output,
    destroyTexture() {},
    gl,
  })
  copier.resize(17, 9)

  assert.equal(copier.copy(source), output)
  assert.equal(calls.filter((call) => call[0] === 'blitFramebuffer').length, 0)
  assert.deepEqual(fallbackCalls, [[source, output, 17, 9]])
})

test('output copier falls back when native blit throws or reports a GL error', () => {
  for (const options of [
    { blitFailure: new Error('native blit failed') },
    { blitError: 0x0502 },
  ]) {
    const fallbackCalls = []
    const { gl } = createTrackingGL(options)
    const output = { tex: 'cgl-output' }
    const source = { format: 'rgba16f', handle: 'source', height: 9, width: 17 }
    const copier = createOutputCopier({
      createFallback: () => ({
        copy(...args) { fallbackCalls.push(args) },
        dispose() {},
      }),
      createTexture: () => output,
      destroyTexture() {},
      gl,
    })
    copier.resize(17, 9)

    assert.equal(copier.copy(source), output)
    assert.deepEqual(fallbackCalls, [[source, output, 17, 9]])
  }
})

test('output copier propagates fallback failure instead of reporting stale success', () => {
  const fallbackFailure = new Error('fallback failed')
  const { gl } = createTrackingGL({ blitFailure: new Error('native blit failed') })
  const copier = createOutputCopier({
    createFallback: () => ({
      copy() { throw fallbackFailure },
      dispose() {},
    }),
    createTexture: () => ({ tex: 'cgl-output' }),
    destroyTexture() {},
    gl,
  })
  copier.resize(17, 9)

  assert.throws(
    () => copier.copy({ format: 'rgba16f', handle: 'source', height: 9, width: 17 }),
    (error) => error === fallbackFailure,
  )
})

test('output copier categorizes a native GL error after fallback drawing', () => {
  const { gl } = createTrackingGL({ blitError: 0x0502 })
  const copier = createOutputCopier({
    createFallback: () => ({ copy() {}, dispose() {} }),
    createTexture: () => ({ tex: 'cgl-output' }),
    destroyTexture() {},
    gl,
  })
  copier.resize(17, 9)

  assert.throws(
    () => copier.copy({ format: 'rgba8', handle: 'source', height: 9, width: 17 }),
    (error) => error instanceof OutputCopyError &&
      error.code === 'ERR_OUTPUT_FALLBACK_GL_ERROR' &&
      error.glError === gl.INVALID_OPERATION,
  )
})

test('output copier rejects scaling and falls back to integer texelFetch', () => {
  const { gl } = createTrackingGL()
  const fallbackCalls = []
  const fallback = {
    copy(source, destination, width, height) {
      fallbackCalls.push([source, destination, width, height])
    },
    dispose() {},
  }
  const output = { tex: 'cgl-output' }
  const copier = createOutputCopier({
    createFallback: () => fallback,
    createTexture: () => output,
    destroyTexture() {},
    gl,
  })
  copier.resize(12, 7)

  assert.throws(
    () => copier.copy({ format: 'rgba16f', handle: 'wrong-size', height: 6, width: 12 }),
    (error) => error instanceof OutputCopyError && error.code === 'ERR_OUTPUT_SIZE_MISMATCH',
  )

  const source = { format: 'rgba8', handle: 'rgba8-source', height: 7, width: 12 }
  assert.equal(copier.copy(source), output)
  assert.deepEqual(fallbackCalls, [[source, output, 12, 7]])
  assert.match(TEXEL_FETCH_FRAGMENT_SHADER, /texelFetch\s*\(/)
  assert.match(TEXEL_FETCH_FRAGMENT_SHADER, /ivec2\s*\(\s*gl_FragCoord\.xy\s*\)/)
  assert.doesNotMatch(TEXEL_FETCH_FRAGMENT_SHADER, /\btexture\s*\(/)
})

test('default output fallback compiles the dedicated texelFetch program and disposes it once', () => {
  const { calls, gl } = createFallbackGL()
  const copier = createOutputCopier({
    createTexture: () => ({ tex: 'cgl-output' }),
    destroyTexture() {},
    gl,
  })
  copier.resize(12, 7)

  copier.copy({ format: 'rgba8', handle: 'rgba8-source', height: 7, width: 12 })

  const fragmentSource = calls.find((call) =>
    call[0] === 'shaderSource' && call[1].type === gl.FRAGMENT_SHADER)
  assert.equal(fragmentSource[2], TEXEL_FETCH_FRAGMENT_SHADER)
  assert.deepEqual(calls.find((call) => call[0] === 'drawArrays'), [
    'drawArrays', gl.TRIANGLES, 0, 3,
  ])

  copier.dispose()
  copier.dispose()
  assert.equal(calls.filter((call) => call[0] === 'deleteProgram').length, 1)
  assert.equal(calls.filter((call) => call[0] === 'deleteVertexArray').length, 1)
})

test('default output fallback cleans a compiled vertex shader when fragment compilation fails', () => {
  const { calls, gl } = createFallbackGL({ fragmentCompiles: false })
  const copier = createOutputCopier({
    createTexture: () => ({ tex: 'cgl-output' }),
    destroyTexture() {},
    gl,
  })
  copier.resize(12, 7)

  assert.throws(
    () => copier.copy({ format: 'rgba8', handle: 'rgba8-source', height: 7, width: 12 }),
    (error) => error instanceof OutputCopyError &&
      error.code === 'ERR_OUTPUT_COPY_SHADER_COMPILE',
  )
  assert.equal(calls.filter((call) => call[0] === 'deleteShader').length, 2)
})

test('output copier disposal retries only failed resources and rejects work after disposal starts', () => {
  const { calls, gl } = createTrackingGL({ blitFailure: new Error('native blit failed') })
  const originalDeleteFramebuffer = gl.deleteFramebuffer
  let drawFramebufferFailures = 1
  gl.deleteFramebuffer = (framebuffer) => {
    if (framebuffer === 'fbo-1' && drawFramebufferFailures > 0) {
      drawFramebufferFailures -= 1
      calls.push(['deleteFramebuffer', framebuffer])
      throw new Error('draw framebuffer delete failed')
    }
    originalDeleteFramebuffer(framebuffer)
  }
  const fallbackDisposeCalls = []
  const outputDestroyCalls = []
  let outputDestroyFailures = 1
  const copier = createOutputCopier({
    createFallback: () => ({
      copy() {},
      dispose() { fallbackDisposeCalls.push('dispose') },
    }),
    createTexture: () => ({ tex: 'cgl-output' }),
    destroyTexture(texture) {
      outputDestroyCalls.push(texture)
      if (outputDestroyFailures > 0) {
        outputDestroyFailures -= 1
        throw new Error('output texture delete failed')
      }
    },
    gl,
  })
  copier.resize(17, 9)
  copier.copy({ format: 'rgba16f', handle: 'source', height: 9, width: 17 })

  assert.throws(
    () => copier.dispose(),
    (error) => error instanceof AggregateError && error.errors.length === 2,
  )
  assert.throws(
    () => copier.copy({ format: 'rgba16f', handle: 'source', height: 9, width: 17 }),
    (error) => error instanceof OutputCopyError && error.code === 'ERR_OUTPUT_COPY_DISPOSED',
  )
  assert.throws(
    () => copier.resize(18, 10),
    (error) => error instanceof OutputCopyError && error.code === 'ERR_OUTPUT_COPY_DISPOSED',
  )

  copier.dispose()
  copier.dispose()

  assert.equal(fallbackDisposeCalls.length, 1)
  assert.deepEqual(
    calls.filter((call) => call[0] === 'deleteFramebuffer'),
    [
      ['deleteFramebuffer', 'fbo-2'],
      ['deleteFramebuffer', 'fbo-1'],
      ['deleteFramebuffer', 'fbo-1'],
    ],
  )
  assert.equal(outputDestroyCalls.length, 2)
})

test('production fallback disposal retries a failed program delete without repeating successes', () => {
  const { calls, gl } = createFallbackGL({ deleteProgramFailures: 1 })
  const outputDestroyCalls = []
  const copier = createOutputCopier({
    createTexture: () => ({ tex: 'cgl-output' }),
    destroyTexture: (texture) => outputDestroyCalls.push(texture),
    gl,
  })
  copier.resize(12, 7)
  copier.copy({ format: 'rgba8', handle: 'rgba8-source', height: 7, width: 12 })

  assert.throws(
    () => copier.dispose(),
    (error) => error instanceof AggregateError && error.errors.length === 1,
  )
  copier.dispose()
  copier.dispose()

  assert.equal(calls.filter((call) => call[0] === 'deleteVertexArray').length, 1)
  assert.equal(calls.filter((call) => call[0] === 'deleteProgram').length, 2)
  assert.equal(outputDestroyCalls.length, 1)
})

for (const method of ['createShader', 'createProgram', 'getUniformLocation', 'createVertexArray']) {
  test(`output fallback refuses null ${method} and retries without a partial program`, () => {
    const { calls, gl } = createFallbackGL()
    const copier = createOutputCopier({
      createTexture: () => ({ tex: 'cgl-output' }),
      destroyTexture() {},
      gl,
    })
    copier.resize(12, 7)
    const source = { format: 'rgba8', handle: 'source', height: 7, width: 12 }
    const original = gl[method]
    gl[method] = () => null
    assert.throws(() => copier.copy(source), OutputCopyError)
    assert.ok(!calls.some(([op]) => op === 'drawArrays'))
    assert.equal(calls.filter(([op]) => op === 'deleteProgram').length,
      method === 'getUniformLocation' || method === 'createVertexArray' ? 1 : 0)
    gl[method] = original
    copier.copy(source)
    assert.equal(calls.filter(([op]) => op === 'drawArrays').length, 1)
    copier.dispose()
  })
}

for (const method of ['createBuffer', 'createVertexArray']) {
  test(`fullscreen VAO refuses null ${method} before binding an invalid handle`, () => {
    const { calls, deletedBuffers, gl } = createTrackingGL()
    const backend = new CablesWebGL2Backend({ gl }, {})
    gl[method] = () => null
    assert.throws(() => backend.createFullscreenVAO(), /fullscreen/i)
    assert.equal(deletedBuffers.length, method === 'createVertexArray' ? 1 : 0)
    assert.ok(!calls.some(([op]) => op === 'bindVertexArray'))
  })
}

test('production fallback deletes partial program when createVertexArray throws and retries cleanly', () => {
  const { calls, gl } = createFallbackGL()
  let nextProgramId = 0
  let failVaoOnce = true
  gl.createProgram = () => {
    const prog = `copy-program-${++nextProgramId}`
    calls.push(['createProgram', prog])
    return prog
  }
  const origCreateVao = gl.createVertexArray
  gl.createVertexArray = () => {
    if (failVaoOnce) {
      failVaoOnce = false
      throw new Error('createVertexArray failed')
    }
    return origCreateVao()
  }

  const copier = createOutputCopier({
    createTexture: () => ({ tex: 'cgl-output' }),
    destroyTexture: () => {},
    gl,
  })
  copier.resize(12, 7)

  assert.throws(
    () => copier.copy({ format: 'rgba8', handle: 'rgba8-source', height: 7, width: 12 }),
    /createVertexArray failed/,
  )
  assert.deepEqual(
    calls.filter((call) => call[0] === 'deleteProgram'),
    [['deleteProgram', 'copy-program-1']],
    'failed fallback initialization must delete the partial program',
  )
  assert.equal(
    calls.filter((call) => call[0] === 'drawArrays').length,
    0,
  )

  copier.copy({ format: 'rgba8', handle: 'rgba8-source', height: 7, width: 12 })
  assert.deepEqual(
    calls.filter((call) => call[0] === 'createProgram'),
    [
      ['createProgram', 'copy-program-1'],
      ['createProgram', 'copy-program-2'],
    ],
    'retry must re-initialize the fallback program',
  )
  assert.deepEqual(
    calls.filter((call) => call[0] === 'bindVertexArray'),
    [['bindVertexArray', 'copy-vao']],
    'retry must bind the newly created non-null VAO before drawing',
  )
  assert.equal(calls.filter((call) => call[0] === 'drawArrays').length, 1)

  copier.dispose()
  assert.deepEqual(
    calls.filter((call) => call[0] === 'deleteProgram'),
    [
      ['deleteProgram', 'copy-program-1'],
      ['deleteProgram', 'copy-program-2'],
    ],
  )
  assert.equal(calls.filter((call) => call[0] === 'deleteVertexArray').length, 1)
})

test('CablesWebGL2Backend createFullscreenVAO deletes replaced buffers and cleans up on VAO failure', () => {
  const { deletedBuffers, gl } = createTrackingGL()
  let nextVao = 0
  let failNextVao = false
  gl.bindBuffer = () => {}
  gl.bufferData = () => {}
  gl.bindVertexArray = () => {}
  gl.enableVertexAttribArray = () => {}
  gl.vertexAttribPointer = () => {}
  gl.deleteVertexArray = () => {}
  gl.createVertexArray = () => {
    if (failNextVao) {
      failNextVao = false
      throw new Error('createVertexArray failed')
    }
    return `vao-${++nextVao}`
  }

  const backend = new CablesWebGL2Backend({ gl }, {})
  backend.createFullscreenVAO()
  const firstBuf = backend._fullscreenBuffer
  assert.equal(firstBuf, 'buffer-1')
  assert.deepEqual(deletedBuffers, [])

  backend.createFullscreenVAO()
  assert.equal(backend._fullscreenBuffer, 'buffer-2')
  assert.deepEqual(deletedBuffers, ['buffer-1'], 'repeat createFullscreenVAO must delete replaced buffer')

  failNextVao = true
  assert.throws(() => backend.createFullscreenVAO(), /createVertexArray failed/)
  assert.equal(backend._fullscreenBuffer, 'buffer-2', 'failed createFullscreenVAO must keep previous buffer intact')
  assert.deepEqual(deletedBuffers, ['buffer-1', 'buffer-3'], 'failed createFullscreenVAO must delete newly allocated buffer')

  backend.destroy()
  assert.deepEqual(deletedBuffers, ['buffer-1', 'buffer-3', 'buffer-2'])
})

test('CablesWebGL2Backend createFullscreenVAO keeps previous buffer owned and deletes replacement VAO/buffer when retirement throws', () => {
  const { deletedBuffers, gl } = createTrackingGL()
  const deletedVaos = []
  let nextVao = 0
  let failDeleteTarget = null
  const origDeleteBuffer = gl.deleteBuffer
  gl.bindBuffer = () => {}
  gl.bufferData = () => {}
  gl.bindVertexArray = () => {}
  gl.enableVertexAttribArray = () => {}
  gl.vertexAttribPointer = () => {}
  gl.createVertexArray = () => `vao-${++nextVao}`
  gl.deleteVertexArray = (vao) => {
    deletedVaos.push(vao)
  }
  gl.deleteBuffer = (buf) => {
    if (buf === failDeleteTarget) {
      throw new Error(`deleteBuffer failed for ${buf}`)
    }
    return origDeleteBuffer(buf)
  }

  const backend = new CablesWebGL2Backend({ gl }, {})
  assert.equal(backend.createFullscreenVAO(), 'vao-1')
  assert.equal(backend._fullscreenBuffer, 'buffer-1')

  failDeleteTarget = 'buffer-1'
  assert.throws(() => backend.createFullscreenVAO(), /deleteBuffer failed for buffer-1/)
  assert.equal(backend._fullscreenBuffer, 'buffer-1', 'previous buffer must remain owned when its retirement throws')
  assert.deepEqual(deletedVaos, ['vao-2'], 'unreturned replacement VAO must be deleted on retirement failure')
  assert.deepEqual(deletedBuffers, ['buffer-2'], 'replacement buffer must be deleted on retirement failure')

  failDeleteTarget = null
  backend.destroy()
  assert.deepEqual(deletedBuffers, ['buffer-2', 'buffer-1'], 'subsequent destroy must delete the preserved previous buffer')
})

test('CablesWebGL2Backend _removeNonOwningRecord matches exact MRT attachment ids and releases depth buffers', () => {
  const { calls, deletedFramebuffers, gl } = createTrackingGL()
  const backend = new CablesWebGL2Backend({ gl }, {})
  const releasedDepthFbos = []
  backend.releaseDepthBuffer = (fbo) => {
    calls.push(['releaseDepthBuffer', fbo])
    releasedDepthFbos.push(fbo)
  }

  backend.registerExternalTexture('img_step_1', { handle: 'ext-1', width: 16, height: 16 })
  backend.registerExternalTexture('img_step_10', { handle: 'ext-10', width: 16, height: 16 })

  backend.fbos.set('img_step_1', 'fbo-direct-1')
  backend.fbos.set('mrt_pass0_img_step_1_out', 'fbo-mrt-exact')
  backend.fbos.set('mrt_pass0_img_step_10_out', 'fbo-mrt-unrelated')

  backend.destroyTexture('img_step_1')

  assert.equal(backend.fbos.has('img_step_1'), false)
  assert.equal(backend.fbos.has('mrt_pass0_img_step_1_out'), false)
  assert.equal(backend.fbos.has('mrt_pass0_img_step_10_out'), true, 'prefix-colliding MRT FBO must remain intact')
  assert.deepEqual(deletedFramebuffers, ['fbo-direct-1', 'fbo-mrt-exact'])
  assert.deepEqual(releasedDepthFbos, ['fbo-direct-1', 'fbo-mrt-exact'])

  const directReleaseIdx = calls.findIndex((c) => c[0] === 'releaseDepthBuffer' && c[1] === 'fbo-direct-1')
  const directDeleteIdx = calls.findIndex((c) => c[0] === 'deleteFramebuffer' && c[1] === 'fbo-direct-1')
  const mrtReleaseIdx = calls.findIndex((c) => c[0] === 'releaseDepthBuffer' && c[1] === 'fbo-mrt-exact')
  const mrtDeleteIdx = calls.findIndex((c) => c[0] === 'deleteFramebuffer' && c[1] === 'fbo-mrt-exact')
  assert.ok(directReleaseIdx >= 0 && directReleaseIdx < directDeleteIdx, 'releaseDepthBuffer must precede deleteFramebuffer for direct FBO')
  assert.ok(mrtReleaseIdx >= 0 && mrtReleaseIdx < mrtDeleteIdx, 'releaseDepthBuffer must precede deleteFramebuffer for MRT FBO')
})

test('CablesWebGL2Backend moveTexture prunes the tracked MRT handles of the invalidated FBO', () => {
  const { deletedFramebuffers, gl } = createTrackingGL()
  gl.drawBuffers = () => {}
  const backend = new CablesWebGL2Backend({ gl }, {})

  // A non-owned texture can be moved: the base moveTexture deletes the MRT FBO
  // through _invalidateMRTFBOs and drops its exact metadata, but it never
  // touches the adapter's tracked handle set. A surviving entry would make
  // createMRTFBO skip recording the rebuilt FBO, so mrtAttachesTexture would
  // fall back to the '_'-segment heuristic and delete it for a lookalike id.
  const outputs = ['img_step_1', 'img_step_10']
  const handles = outputs.map(
    (id) => backend.registerExternalTexture(id, { handle: `${id}-handle`, height: 8, width: 8 }),
  )
  const mrtId = `mrt_pass0_${outputs.join('_')}`
  const mrtFbo = backend.createMRTFBO(mrtId, handles, outputs)
  assert.ok(mrtFbo)
  assert.equal(backend._mrtAttachments.has(mrtId), true, 'the adapter must track the created MRT FBO')

  assert.equal(backend.moveTexture('img_step_1', 'img_step_1_moved'), true)
  assert.equal(backend.fbos.has(mrtId), false, 'the base moveTexture must invalidate the MRT FBO')
  assert.equal(deletedFramebuffers.includes(mrtFbo), true)
  assert.equal(backend._mrtAttachments.has(mrtId), false, 'the adapter must prune the invalidated tracked set')

  // The id comes back with a fresh handle, so the same MRT key is rebuilt.
  // A surviving tracked set would make createMRTFBO skip recording and the
  // adapter would keep comparing against the handle of the invalidated FBO.
  const rebuiltHandles = [
    backend.registerExternalTexture('img_step_1', { handle: 'img_step_1-rebound', height: 8, width: 8 }),
    handles[1],
  ]
  const rebuilt = backend.createMRTFBO(mrtId, rebuiltHandles, outputs)
  assert.ok(rebuilt)
  assert.notEqual(rebuilt, mrtFbo, 'the rebuilt MRT key must get a new framebuffer')
  assert.deepEqual(
    [...backend._mrtAttachments.get(mrtId)].sort(),
    [...rebuiltHandles].sort(),
    'the rebuilt MRT FBO must record its handles instead of inheriting a stale set',
  )

  // With fresh tracking, a lookalike id must not invalidate the rebuilt FBO.
  backend.registerExternalTexture('step_1', { handle: 'step_1-handle', height: 8, width: 8 })
  backend.destroyTexture('step_1')
  assert.equal(backend.fbos.has(mrtId), true, 'a lookalike id must not delete the rebuilt MRT FBO')

  backend.destroyTexture('img_step_1')
  assert.equal(backend.fbos.has(mrtId), false, 'a genuine attachment must still delete the rebuilt MRT FBO')
  assert.equal(backend._mrtAttachments.has(mrtId), false)
})

test('CablesWebGL2Backend createMRTFBO forwards exact attachment ids so a segment-colliding id keeps the MRT FBO', () => {
  const { deletedFramebuffers, gl } = createTrackingGL()
  gl.drawBuffers = () => {}
  const backend = new CablesWebGL2Backend({ gl }, {})

  const outputs = ['img_step_1', 'img_step_10']
  const handles = outputs.map(
    (id) => backend.createTexture(id, { format: 'rgba16f', height: 8, width: 8 }),
  )
  const mrtId = `mrt_pass0_${outputs.join('_')}`
  const mrtFbo = backend.createMRTFBO(mrtId, handles, outputs)
  assert.ok(mrtFbo)

  // The '_'-segment heuristic alone would match `step_1` inside
  // `mrt_pass0_img_step_1_img_step_10`, so exact ids must be recorded.
  assert.deepEqual(
    [...backend.mrtAttachments.get(mrtId)],
    outputs,
    'base metadata must record the exact attachment ids, not the key segments',
  )
  assert.equal(backend.mrtAttachesTexture(mrtId, 'step_1'), false, 'sub-sequence id must not match a tracked MRT FBO')
  assert.equal(backend.mrtAttachesTexture(mrtId, 'img_step_1'), true)
  assert.equal(backend.mrtAttachesTexture(mrtId, 'img_step_10'), true)

  backend.createTexture('step_1', { format: 'rgba16f', height: 8, width: 8 })
  backend.destroyTexture('step_1')
  assert.equal(backend.fbos.has(mrtId), true, 'destroying a segment-colliding texture must keep the MRT FBO')
  assert.equal(deletedFramebuffers.includes(mrtFbo), false)

  backend.destroyTexture('img_step_1')
  assert.equal(backend.fbos.has(mrtId), false, 'destroying a genuine attachment must delete the MRT FBO')
  assert.equal(backend.mrtAttachments.has(mrtId), false)
  assert.equal(backend._mrtAttachments.has(mrtId), false)
  assert.deepEqual(deletedFramebuffers, [mrtFbo])
})

test('CablesWebGL2Backend createMRTFBO keeps tracked handles when the cached FBO is re-entered with no textures', () => {
  const { deletedFramebuffers, gl } = createTrackingGL()
  gl.drawBuffers = () => {}
  const backend = new CablesWebGL2Backend({ gl }, {})

  const outputs = ['img_step_1', 'img_step_10']
  const handles = outputs.map(
    (id) => backend.createTexture(id, { format: 'rgba16f', height: 8, width: 8 }),
  )
  const mrtId = `mrt_pass0_${outputs.join('_')}`
  const mrtFbo = backend.createMRTFBO(mrtId, handles, outputs)
  assert.ok(mrtFbo)

  // executePass re-resolves the same key when the pass output is unchanged, and
  // skips attachment ids for a pass whose textures are already cached. The base
  // class returns the existing FBO untouched; the adapter must not let that
  // empty call replace the recorded handle set with an empty one.
  assert.equal(backend.createMRTFBO(mrtId, [], null), mrtFbo)
  assert.deepEqual(
    [...backend._mrtAttachments.get(mrtId)].sort(),
    [...handles].sort(),
    'a cached re-entry without textures must preserve the tracked handles',
  )

  // A cached re-entry that names a different subset must also leave the tracked
  // set alone: the base class returns the cached FBO without re-attaching.
  assert.equal(backend.createMRTFBO(mrtId, [handles[1]], ['img_step_10']), mrtFbo)
  assert.deepEqual(
    [...backend._mrtAttachments.get(mrtId)].sort(),
    [...handles].sort(),
    'a cached re-entry must not narrow the tracked handles',
  )

  backend.destroyTexture('step_1')
  assert.equal(backend.fbos.has(mrtId), true, 'a non-attached id must not delete the MRT FBO')

  backend.destroyTexture('img_step_1')
  assert.equal(backend.fbos.has(mrtId), false, 'a genuine attachment must still delete the MRT FBO')
  assert.equal(backend._mrtAttachments.has(mrtId), false)
  assert.deepEqual(deletedFramebuffers, [mrtFbo])
})

test('CablesWebGL2Backend _removeNonOwningRecord retains texture record until tracked MRT FBO deletion succeeds on retry', () => {
  const { deletedFramebuffers, gl } = createTrackingGL()
  let failDeleteOnce = true
  const origDeleteFbo = gl.deleteFramebuffer
  gl.bindFramebuffer = () => {}
  gl.framebufferTexture2D = () => {}
  gl.drawBuffers = () => {}
  gl.checkFramebufferStatus = () => gl.FRAMEBUFFER_COMPLETE
  gl.deleteFramebuffer = (fbo) => {
    if (failDeleteOnce) {
      failDeleteOnce = false
      throw new Error('deleteFramebuffer transient failure')
    }
    return origDeleteFbo(fbo)
  }

  const backend = new CablesWebGL2Backend({ gl }, {})
  const handle = backend.registerExternalTexture('img_step_1', { handle: 'ext-retry-1', width: 16, height: 16 })
  const mrtFbo = backend.createMRTFBO('mrt_pass_img_step_1_out', [handle])
  assert.ok(mrtFbo)

  assert.throws(() => backend.destroyTexture('img_step_1'), /deleteFramebuffer transient failure/)
  assert.equal(backend.textures.has('img_step_1'), true, 'texture record must remain until MRT FBO cleanup succeeds')
  assert.equal(backend.fbos.has('mrt_pass_img_step_1_out'), true)
  assert.equal(backend._pendingTextureCleanup.has('img_step_1'), true)

  backend.destroyTexture('img_step_1')
  assert.equal(backend.textures.has('img_step_1'), false, 'retry must remove texture record after MRT FBO cleanup succeeds')
  assert.equal(backend.fbos.has('mrt_pass_img_step_1_out'), false, 'retry must delete tracked MRT FBO')
  assert.equal(backend._mrtAttachments.has('mrt_pass_img_step_1_out'), false)
  assert.equal(backend._pendingTextureCleanup.has('img_step_1'), false)
  assert.deepEqual(deletedFramebuffers, [mrtFbo])
})

function expectCodedError(run, ErrorType, code) {
  assert.throws(run, (error) => {
    assert.ok(error instanceof ErrorType, `expected ${ErrorType.name}, got ${error?.constructor?.name}`)
    if (code !== undefined) assert.equal(error.code, code)
    return true
  })
}

test('output copier rejects non-positive and non-integer dimensions before any allocation or GL work', () => {
  const { calls, gl } = createTrackingGL()
  const allocations = []
  const destroyed = []
  const copier = createOutputCopier({
    createTexture: (spec) => {
      allocations.push(spec)
      return { tex: `output-${allocations.length}` }
    },
    destroyTexture: (texture) => destroyed.push(texture),
    gl,
  })

  for (const [width, height] of [[0, 4], [4, 0], [-1, 4], [4, -1], [4.5, 4], [4, 4.5], [NaN, 4], [4, Infinity]]) {
    expectCodedError(() => copier.resize(width, height), RangeError)
    assert.throws(() => copier.resize(width, height), /positive integers/)
  }
  assert.equal(copier.getTexture(), null, 'a rejected resize must not install a texture')
  assert.deepEqual(allocations, [], 'a rejected resize must not allocate')
  assert.deepEqual(destroyed, [])
  assert.deepEqual(calls, [], 'a rejected resize must not touch GL')

  const installed = copier.resize(4, 4)
  assert.equal(copier.getTexture(), installed)
  expectCodedError(() => copier.resize(0, 4), RangeError)
  assert.equal(copier.getTexture(), installed, 'a rejected resize must keep the last-good texture')
  assert.equal(allocations.length, 1, 'a rejected resize must not replace the installed texture')
  assert.deepEqual(destroyed, [])
})

test('output copier validates its dependencies and reports the missing one by name', () => {
  const { gl } = createTrackingGL()
  const createTexture = () => ({ tex: 'output' })
  const destroyTexture = () => {}

  expectCodedError(() => createOutputCopier({ createTexture, destroyTexture }), TypeError)
  assert.throws(() => createOutputCopier({ createTexture, destroyTexture }), /gl is required/)
  expectCodedError(() => createOutputCopier({ destroyTexture, gl }), TypeError)
  assert.throws(() => createOutputCopier({ destroyTexture, gl }), /createTexture must be a function/)
  expectCodedError(() => createOutputCopier({ createTexture, gl }), TypeError)
  assert.throws(() => createOutputCopier({ createTexture, gl }), /destroyTexture must be a function/)
  expectCodedError(() => createOutputCopier({ createFallback: 'fallback', createTexture, destroyTexture, gl }), TypeError)
  assert.throws(() => createOutputCopier({ createFallback: 'fallback', createTexture, destroyTexture, gl }),
    /createFallback must be a function/)
  expectCodedError(() => createOutputCopier({ canBlit: {}, createTexture, destroyTexture, gl }), TypeError)
  assert.throws(() => createOutputCopier({ canBlit: {}, createTexture, destroyTexture, gl }),
    /canBlit must be a function/)

  const copier = createOutputCopier({ createTexture, destroyTexture, gl })
  for (const name of ['resize', 'copy', 'dispose', 'getTexture']) {
    assert.equal(typeof copier[name], 'function', `a valid copier must expose ${name}`)
  }
})

test('output copier categorizes unallocated, handle-less, and mismatched copies before GL work', () => {
  const { calls, gl } = createTrackingGL()
  const fallbackCalls = []
  const copier = createOutputCopier({
    canBlit: () => false,
    createFallback: () => ({
      copy(...args) {
        fallbackCalls.push(args)
      },
      dispose() {},
    }),
    createTexture: () => ({ tex: 'output-8x8' }),
    destroyTexture() {},
    gl,
  })

  expectCodedError(() => copier.copy({ handle: 'h', height: 4, width: 4 }),
    OutputCopyError, 'ERR_OUTPUT_TEXTURE_UNALLOCATED')
  assert.equal(copier.getTexture(), null)

  const output = copier.resize(8, 8)
  for (const source of [null, undefined, {}, { handle: null, height: 8, width: 8 },
    { handle: undefined, height: 8, width: 8 }]) {
    expectCodedError(() => copier.copy(source), OutputCopyError, 'ERR_OUTPUT_SOURCE_TEXTURE')
  }

  assert.throws(() => copier.copy({ handle: 'h', height: 9, width: 8 }), (error) => {
    assert.ok(error instanceof OutputCopyError)
    assert.equal(error.code, 'ERR_OUTPUT_SIZE_MISMATCH')
    assert.equal(error.destinationWidth, 8)
    assert.equal(error.destinationHeight, 8)
    assert.equal(error.sourceWidth, 8)
    assert.equal(error.sourceHeight, 9)
    assert.match(error.message, /8x8/)
    assert.match(error.message, /8x9/)
    return true
  })

  assert.deepEqual(calls, [], 'rejected copies must not create, bind, or blit a framebuffer')
  assert.deepEqual(fallbackCalls, [], 'rejected copies must not reach the fallback')

  copier.copy({ format: 'rgba8', handle: 'source-8x8', height: 8, width: 8 })
  assert.equal(fallbackCalls.length, 1, 'a well-formed copy must still reach the fallback')
  assert.equal(fallbackCalls[0][0].handle, 'source-8x8')
  assert.equal(fallbackCalls[0][1], output)
  assert.deepEqual(fallbackCalls[0].slice(2), [8, 8])
})

test('output copier rejects a handle-less factory result and stops accepting work after disposal', () => {
  const { gl } = createTrackingGL()
  const destroyed = []

  expectCodedError(() => createOutputCopier({
    createTexture: () => null,
    destroyTexture: (texture) => destroyed.push(texture),
    gl,
  }).resize(4, 4), OutputCopyError, 'ERR_OUTPUT_TEXTURE_HANDLE')

  for (const handleLess of [{}, { tex: undefined }, { tex: null }]) {
    const copier = createOutputCopier({
      createTexture: () => handleLess,
      destroyTexture: (texture) => destroyed.push(texture),
      gl,
    })
    expectCodedError(() => copier.resize(4, 4), OutputCopyError, 'ERR_OUTPUT_TEXTURE_HANDLE')
    assert.deepEqual(destroyed, [handleLess], 'a handle-less replacement must be released')
    assert.equal(copier.getTexture(), null, 'a handle-less replacement must never be installed')
    destroyed.length = 0
  }

  const allocations = []
  const copier = createOutputCopier({
    createTexture: () => {
      allocations.push('output')
      return { tex: 'output-disposed' }
    },
    destroyTexture: (texture) => destroyed.push(texture),
    gl,
  })
  copier.resize(4, 4)
  copier.dispose()

  expectCodedError(() => copier.resize(8, 8), OutputCopyError, 'ERR_OUTPUT_COPY_DISPOSED')
  expectCodedError(() => copier.resize(0, 0), OutputCopyError, 'ERR_OUTPUT_COPY_DISPOSED')
  expectCodedError(() => copier.copy({ handle: 'h', height: 4, width: 4 }),
    OutputCopyError, 'ERR_OUTPUT_COPY_DISPOSED')
  assert.equal(allocations.length, 1, 'disposed copiers must not allocate')
  assert.deepEqual(destroyed, [{ tex: 'output-disposed' }], 'disposed copiers must not release twice')

  const retrying = createOutputCopier({
    createTexture: () => ({ tex: 'doomed' }),
    destroyTexture() {
      throw new Error('retirement failed')
    },
    gl,
  })
  retrying.resize(4, 4)
  assert.throws(() => retrying.dispose(), AggregateError)
  assert.throws(() => retrying.copy({ handle: 'h', height: 4, width: 4 }),
    (error) => error.code === 'ERR_OUTPUT_COPY_DISPOSED',
    'a failed disposal must still refuse further copies')
})

test('registerExternalTexture rejects malformed ids, records, and ownership without mutating the registry', () => {
  const { gl } = createTrackingGL()
  const backend = new CablesWebGL2Backend({ gl }, {})
  const valid = { format: 'rgba8', handle: 'host-handle', height: 3, width: 2 }

  for (const id of ['', 7, null, undefined]) {
    expectCodedError(() => backend.registerExternalTexture(id, valid), TypeError)
    assert.throws(() => backend.registerExternalTexture(id, valid), /non-empty string/)
  }
  for (const record of [null, undefined, {}, { height: 3, width: 2 }, { handle: null, height: 3, width: 2 }]) {
    expectCodedError(() => backend.registerExternalTexture('id', record), TypeError)
    assert.throws(() => backend.registerExternalTexture('id', record), /record\.handle is required/)
  }
  for (const [width, height] of [[0, 3], [2, 0], [-2, 3], [2, -3], [NaN, 3], [2, Infinity], ['2', 3], [2, '3']]) {
    expectCodedError(() => backend.registerExternalTexture('id', { handle: 'h', height, width }), RangeError)
    assert.throws(() => backend.registerExternalTexture('id', { handle: 'h', height, width }),
      /positive finite numbers/)
  }
  for (const ownership of ['bogus', 'OWNED', '', 0, false]) {
    expectCodedError(() => backend.registerExternalTexture('id', valid, { ownership }), TypeError)
    assert.throws(() => backend.registerExternalTexture('id', valid, { ownership }),
      /ownership must be external or default/)
  }

  // `options.ownership ?? EXTERNAL` only defaults null/undefined; the explicit
  // falsy values 0 and false above must still be rejected rather than coerced.
  for (const options of [undefined, {}, { ownership: undefined }, { ownership: null }]) {
    assert.equal(backend.registerExternalTexture('nulled', valid, options), 'host-handle')
    assert.equal(backend.getTextureOwnership('nulled'), 'external')
    backend.destroyTexture('nulled')
  }
  assert.throws(() => backend.registerExternalTexture('bad', valid, { ownership: 0 }),
    /ownership must be external or default/)

  assert.equal(backend.textures.size, 0, 'rejected registrations must not insert a record')
  assert.equal(backend.fbos.size, 0, 'rejected registrations must not insert a framebuffer')
  assert.equal(backend.textureOwnership.size, 0, 'rejected registrations must not insert ownership')
  assert.equal(backend.textureKinds.size, 0, 'rejected registrations must not insert a kind')

  assert.equal(backend.registerExternalTexture('kept', valid, { kind: 'media' }), 'host-handle')
  const kept = { ...backend.textures.get('kept') }
  assert.equal(backend.getTextureOwnership('kept'), 'external')
  assert.equal(backend.getTextureKind('kept'), 'media')

  assert.throws(() => backend.registerExternalTexture('kept', { handle: 'next', height: 4, width: 4 },
    { ownership: 'bogus' }), /ownership must be external or default/)
  assert.throws(() => backend.registerExternalTexture('kept', { handle: 'next', height: 0, width: 4 }),
    /positive finite numbers/)
  assert.deepEqual(backend.textures.get('kept'), kept, 'a rejected replacement must keep the existing record')
  assert.equal(backend.getTextureOwnership('kept'), 'external')
  assert.equal(backend.getTextureKind('kept'), 'media')

  backend.destroyTexture('missing-texture')
  assert.equal(backend.getTextureOwnership('missing-texture'), undefined)
  assert.equal(backend.getTextureKind('missing-texture'), undefined)
  assert.equal(backend.textures.size, 1)
})

test('presented and default texture info report coded errors instead of stale records', () => {
  const { gl } = createTrackingGL()
  const backend = new CablesWebGL2Backend({ gl }, {})

  assert.throws(() => backend.getPresentedTextureInfo(), (error) => {
    assert.ok(error instanceof BackendTextureError)
    assert.equal(error.code, 'ERR_MISSING_PRESENTED_TEXTURE_ID')
    assert.equal(error.textureId, undefined)
    return true
  })

  backend.present('')
  expectCodedError(() => backend.getPresentedTextureInfo(),
    BackendTextureError, 'ERR_MISSING_PRESENTED_TEXTURE')

  backend.present('ghost')
  assert.throws(() => backend.getPresentedTextureInfo(), (error) => {
    assert.ok(error instanceof BackendTextureError)
    assert.equal(error.code, 'ERR_MISSING_PRESENTED_TEXTURE')
    assert.equal(error.textureId, 'ghost')
    assert.match(error.message, /ghost/)
    return true
  })

  assert.throws(() => backend.getDefaultTextureInfo(), (error) => {
    assert.ok(error instanceof BackendTextureError)
    assert.equal(error.code, 'ERR_MISSING_DEFAULT_TEXTURE')
    return true
  })

  const handle = backend.registerExternalTexture('live', { handle: 'live-handle', height: 3, width: 2 })
  backend.present('live')
  const info = backend.getPresentedTextureInfo()
  assert.equal(info.id, 'live')
  assert.equal(info.handle, handle)
  assert.equal(info.ownership, 'external')
  assert.equal(info.fbo, undefined, 'a texture without an adapter framebuffer must report none')

  backend.defaultTexture = 'transparent-default'
  const fallbackInfo = backend.getDefaultTextureInfo()
  assert.deepEqual(fallbackInfo, {
    format: 'rgba8',
    glFormat: null,
    handle: 'transparent-default',
    height: 1,
    ownership: 'default',
    width: 1,
  })
})

test('CablesWebGL2Backend createMRTFBO records only the ids that resolved to an attached texture', () => {
  const { deletedFramebuffers, gl } = createTrackingGL()
  gl.drawBuffers = () => {}
  const backend = new CablesWebGL2Backend({ gl }, {})

  // executePass lists every resolved output id but only pushes a handle for the
  // ids that resolve to a live texture record, so the trailing id here was never
  // attached to the framebuffer. It carries no ownership of its own, which is
  // what routes its release through the adapter's non-owning branch.
  const handle = backend.registerExternalTexture('img_live', {
    handle: 'ext-live', height: 8, width: 8,
  })
  const mrtId = 'mrt_pass0_img_live_img_late'
  const mrtFbo = backend.createMRTFBO(mrtId, [handle], ['img_live', 'img_late'])
  assert.ok(mrtFbo)
  assert.equal(backend.mrtAttachesTexture(mrtId, 'img_live'), true)
  assert.equal(backend.mrtAttachesTexture(mrtId, 'img_late'), false,
    'an id that never resolved to a texture must not be reported as attached')
  assert.deepEqual([...backend.mrtAttachments.get(mrtId)], ['img_live'])

  // Re-entry with the same caller list returns the cached framebuffer; it must
  // not reinstall the unresolvable id behind the adapter's back.
  assert.equal(backend.createMRTFBO(mrtId, [handle], ['img_live', 'img_late']), mrtFbo)
  assert.deepEqual([...backend.mrtAttachments.get(mrtId)], ['img_live'],
    'a re-entry must not restore an id that was never attached')

  // The unreferenced id appears later on its own. Releasing it must not be read
  // as an attachment change on a framebuffer it was never attached to.
  backend.registerExternalTexture('img_late', { handle: 'ext-late', height: 8, width: 8 })
  assert.equal(backend.getTextureOwnership('img_late'), 'external')
  backend.destroyTexture('img_late')
  assert.equal(backend.fbos.has(mrtId), true,
    'releasing an id that was never attached must keep the live MRT framebuffer')
  assert.equal(deletedFramebuffers.includes(mrtFbo), false)

  backend.destroyTexture('img_live')
  assert.equal(backend.fbos.has(mrtId), false,
    'releasing a real attachment must still delete the MRT framebuffer')
  assert.deepEqual(deletedFramebuffers, [mrtFbo])

  // A caller passing raw handles keeps its own list when no id resolves: the
  // filter must not erase metadata it cannot verify.
  const rawFbo = backend.createMRTFBO('mrt_pass1_raw', ['raw-handle'], ['raw_a', 'raw_b'])
  assert.ok(rawFbo)
  assert.deepEqual([...backend.mrtAttachments.get('mrt_pass1_raw')], ['raw_a', 'raw_b'])
})

test('CablesWebGL2Backend createMRTFBO keeps the raw-handle attachment record across repeated re-entry', () => {
  const { deletedFramebuffers, gl } = createTrackingGL()
  gl.drawBuffers = () => {}
  const backend = new CablesWebGL2Backend({ gl }, {})

  // Callers that pass raw handles and ids the adapter cannot resolve are the
  // one case where the recorded set is the framebuffer's only attachment
  // record. Re-entering the cached framebuffer with the same arguments must
  // leave it intact: an emptied set answers false for every id, so the base
  // _invalidateMRTFBOs would never retire the framebuffer.
  const mrtId = 'mrt_pass1_raw'
  const rawFbo = backend.createMRTFBO(mrtId, ['raw-handle'], ['raw_a', 'raw_b'])
  assert.ok(rawFbo)
  assert.equal(backend.createMRTFBO(mrtId, ['raw-handle'], ['raw_a', 'raw_b']), rawFbo)
  assert.deepEqual([...backend.mrtAttachments.get(mrtId)], ['raw_a', 'raw_b'],
    'a repeated raw-handle create must not erase the attachment record')
  assert.equal(backend.mrtAttachesTexture(mrtId, 'raw_a'), true,
    'the raw id must stay readable as attached after re-entry')
  assert.equal(backend.createMRTFBO(mrtId, ['raw-handle'], ['raw_a', 'raw_b']), rawFbo)
  assert.deepEqual([...backend.mrtAttachments.get(mrtId)], ['raw_a', 'raw_b'])

  // A caller that re-lists only part of the raw ids prunes just those: the
  // unresolvable id it mentions drops out, the rest survives. The record must
  // never be pruned below zero, or the framebuffer becomes invisible.
  assert.equal(backend.createMRTFBO(mrtId, ['raw-handle'], ['raw_a']), rawFbo)
  assert.deepEqual([...backend.mrtAttachments.get(mrtId)], ['raw_b'],
    'a partial re-entry prunes the named unresolvable id only')
  assert.equal(backend.mrtAttachesTexture(mrtId, 'raw_a'), false)
  assert.equal(backend.mrtAttachesTexture(mrtId, 'raw_b'), true)

  // Re-entry with no ids at all must not touch the record either.
  assert.equal(backend.createMRTFBO(mrtId, ['raw-handle'], null), rawFbo)
  assert.deepEqual([...backend.mrtAttachments.get(mrtId)], ['raw_b'])
  assert.equal(deletedFramebuffers.includes(rawFbo), false,
    're-entering the cached framebuffer must not release it')

  // A re-entry that names an id the record does not hold prunes nothing: the
  // caller has no authority over ids it did not list.
  const liveHandle = backend.registerExternalTexture('raw_live', {
    handle: 'ext-raw', height: 8, width: 8,
  })
  assert.equal(backend.createMRTFBO(mrtId, [liveHandle], ['raw_live']), rawFbo)
  assert.equal(backend.mrtAttachesTexture(mrtId, 'raw_b'), true,
    'an id the caller never listed must survive a re-entry')
  assert.equal(backend.fbos.has(mrtId), true)
  assert.equal(deletedFramebuffers.includes(rawFbo), false)
})

test('CablesWebGL2Backend _removeNonOwningRecord retires the exact MRT metadata of the framebuffer it released', () => {
  const { deletedFramebuffers, gl } = createTrackingGL()
  gl.drawBuffers = () => {}
  const backend = new CablesWebGL2Backend({ gl }, {})

  // A non-owned record is released by the adapter itself, so the core
  // destroyTexture that normally drops `mrtAttachments` for a deleted
  // framebuffer never runs on this path.
  const mrtId = 'mrt_pass0_img_step_1'
  const firstHandle = backend.registerExternalTexture('img_step_1', {
    handle: 'ext-first', height: 8, width: 8,
  })
  const firstFbo = backend.createMRTFBO(mrtId, [firstHandle], ['img_step_1'])
  assert.equal(backend.mrtAttachesTexture(mrtId, 'img_step_1'), true)

  backend.destroyTexture('img_step_1')
  assert.equal(backend.fbos.has(mrtId), false)
  assert.deepEqual(deletedFramebuffers, [firstFbo])
  assert.equal(backend.mrtAttachments.has(mrtId), false,
    'exact metadata must not outlive the framebuffer it describes')

  // A later pass under the same key rebuilt from raw handles carries no exact
  // ids, so only the adapter's tracked handles may decide its fate.
  const secondHandle = backend.registerExternalTexture('img_step_2', {
    handle: 'ext-second', height: 8, width: 8,
  })
  const secondFbo = backend.createMRTFBO(mrtId, [secondHandle])
  assert.ok(secondFbo)
  assert.notEqual(secondFbo, firstFbo)

  backend.registerExternalTexture('img_step_1', { handle: 'ext-third', height: 8, width: 8 })
  backend.destroyTexture('img_step_1')
  assert.equal(backend.fbos.has(mrtId), true,
    'a stale attachment list must not delete a live MRT framebuffer holding another texture')
  assert.equal(deletedFramebuffers.includes(secondFbo), false)
})
