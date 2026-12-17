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

const { CablesWebGL2Backend } = await import('../src/backend/cables-webgl2-backend.js')
const { createOutputCopier } = await import('../src/backend/output-copy.js')

function createFaultyBackendGL() {
  let nextId = 0
  const calls = []
  const createdShaders = []
  const deletedShaders = []
  const deletedPrograms = []
  const deletedTextures = []
  const deletedBuffers = []
  const hooks = {}

  const obj = (kind) => ({ kind, id: ++nextId })
  const hook = (name, ...args) => {
    calls.push([name, ...args])
    if (hooks[name]) return hooks[name](...args)
    return undefined
  }

  const gl = {
    ARRAY_BUFFER: 0x8892,
    ACTIVE_UNIFORMS: 0x8b86,
    ACTIVE_UNIFORM_BLOCKS: 0x8a36,
    COLOR_ATTACHMENT0: 0x8ce0,
    COLOR_BUFFER_BIT: 0x4000,
    COMPILE_STATUS: 0x8b81,
    DRAW_FRAMEBUFFER: 0x8ca9,
    DYNAMIC_DRAW: 0x88e8,
    FLOAT: 0x1406,
    FRAGMENT_SHADER: 0x8b30,
    FRAMEBUFFER: 0x8d40,
    FRAMEBUFFER_COMPLETE: 0x8cd5,
    HALF_FLOAT: 0x140b,
    INVALID_OPERATION: 0x0502,
    LINEAR: 0x2601,
    LINK_STATUS: 0x8b82,
    MAX_UNIFORM_BLOCK_SIZE: 0x8a30,
    NEAREST: 0x2600,
    NO_ERROR: 0,
    READ_FRAMEBUFFER: 0x8ca8,
    RGBA: 0x1908,
    RGBA8: 0x8058,
    RGBA16F: 0x881a,
    RGBA32F: 0x8814,
    STATIC_DRAW: 0x88e4,
    TEXTURE0: 0x84c0,
    TEXTURE_2D: 0x0de1,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    TRIANGLES: 0x0004,
    UNIFORM_BLOCK_DATA_SIZE: 0x8a40,
    UNIFORM_BUFFER: 0x8a11,
    UNSIGNED_BYTE: 0x1401,
    VERTEX_SHADER: 0x8b31,
    activeTexture(...args) { hook('activeTexture', ...args) },
    attachShader(...args) { hook('attachShader', ...args) },
    bindAttribLocation(...args) { hook('bindAttribLocation', ...args) },
    bindBuffer(...args) { hook('bindBuffer', ...args) },
    bindFramebuffer(...args) { hook('bindFramebuffer', ...args) },
    bindTexture(...args) { hook('bindTexture', ...args) },
    bindVertexArray(...args) { hook('bindVertexArray', ...args) },
    blitFramebuffer(...args) { hook('blitFramebuffer', ...args) },
    bufferData(...args) { hook('bufferData', ...args) },
    checkFramebufferStatus() { return gl.FRAMEBUFFER_COMPLETE },
    clear(...args) { hook('clear', ...args) },
    clearColor(...args) { hook('clearColor', ...args) },
    compileShader(shader) { hook('compileShader', shader) },
    createBuffer() { const b = obj('buffer'); hook('createBuffer', b); return b },
    createFramebuffer() { const f = obj('fbo'); hook('createFramebuffer', f); return f },
    createProgram() { const p = obj('program'); hook('createProgram', p); return p },
    createShader(type) {
      const s = obj(type === gl.VERTEX_SHADER ? 'vs' : 'fs')
      createdShaders.push(s)
      hook('createShader', s)
      return s
    },
    createTexture() { const t = obj('texture'); hook('createTexture', t); return t },
    createVertexArray() { const v = obj('vao'); hook('createVertexArray', v); return v },
    deleteBuffer(b) { hook('deleteBuffer', b); deletedBuffers.push(b) },
    deleteFramebuffer(f) { hook('deleteFramebuffer', f) },
    deleteProgram(p) { hook('deleteProgram', p); deletedPrograms.push(p) },
    deleteRenderbuffer(r) { hook('deleteRenderbuffer', r) },
    deleteShader(s) { hook('deleteShader', s); deletedShaders.push(s) },
    deleteTexture(t) { hook('deleteTexture', t); deletedTextures.push(t) },
    deleteVertexArray(v) { hook('deleteVertexArray', v) },
    disable(...args) { hook('disable', ...args) },
    drawArrays(...args) { hook('drawArrays', ...args) },
    enableVertexAttribArray(...args) { hook('enableVertexAttribArray', ...args) },
    framebufferTexture2D(...args) { hook('framebufferTexture2D', ...args) },
    getActiveUniform() { return null },
    getActiveUniformBlockName() { return 'Params' },
    getActiveUniformBlockParameter() { return 16 },
    getAttribLocation() { return 0 },
    getError() { return 0 },
    getExtension() { return null },
    getParameter(p) { return p === gl.MAX_UNIFORM_BLOCK_SIZE ? 65536 : 0 },
    getProgramInfoLog() { return 'mock link error' },
    getProgramParameter(p, pname) {
      const hooked = hook('getProgramParameter', p, pname)
      if (hooked !== undefined) return hooked
      if (pname === gl.LINK_STATUS) return true
      return 0
    },
    getShaderInfoLog() { return 'mock shader log' },
    getShaderParameter(s, pname) {
      const hooked = hook('getShaderParameter', s, pname)
      if (hooked !== undefined) return hooked
      return pname === gl.COMPILE_STATUS
    },
    getUniformLocation() { return { loc: 1 } },
    linkProgram(p) { hook('linkProgram', p) },
    shaderSource(s, src) { hook('shaderSource', s, src) },
    texImage2D(...args) { hook('texImage2D', ...args) },
    texParameteri(...args) { hook('texParameteri', ...args) },
    uniform1i(...args) { hook('uniform1i', ...args) },
    uniformBlockBinding(...args) { hook('uniformBlockBinding', ...args) },
    useProgram(...args) { hook('useProgram', ...args) },
    vertexAttribPointer(...args) { hook('vertexAttribPointer', ...args) },
    viewport(...args) { hook('viewport', ...args) },
  }

  return { gl, calls, createdShaders, deletedShaders, deletedPrograms, deletedTextures, deletedBuffers, hooks }
}

test('CablesWebGL2Backend.destroy runs super.destroy and clears state even when adapter cleanup throws', async () => {
  const { gl, deletedPrograms, deletedTextures, hooks } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()
  backend.createFullscreenVAO()
  const owned = backend.createTexture('ownedTex', { width: 4, height: 4, format: 'rgba8' })
  const ownedHandle = owned.handle ?? owned
  const prog = await backend.compileProgram('prog0', { source: 'void main() {}' })
  const progHandle = prog.handle

  const fsBuffer = backend._fullscreenBuffer
  hooks.deleteBuffer = (buf) => {
    if (buf === fsBuffer) throw new Error('fullscreen buffer delete failed')
  }

  assert.throws(
    () => backend.destroy(),
    (error) => error instanceof AggregateError &&
      error.message === 'Cables backend cleanup failed' &&
      error.errors.some((e) => e.message === 'fullscreen buffer delete failed'),
  )

  assert.equal(backend._destroyed, true)
  assert.equal(backend.textures.size, 0)
  assert.equal(backend.programs.size, 0)
  assert.equal(backend.textureOwnership.size, 0)
  assert.equal(backend.gl, null)
  assert.ok(deletedTextures.includes(ownedHandle), 'owned base texture must be deleted')
  assert.ok(deletedPrograms.includes(progHandle), 'base program must be deleted')
})

test('CablesWebGL2Backend.compileProgram deletes fragmentShader and preserves ERR_SHADER_LINK when deleteShader(vs) throws', async () => {
  const { gl, createdShaders, deletedShaders, deletedPrograms, hooks } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()

  hooks.getProgramParameter = (_p, pname) => (pname === gl.LINK_STATUS ? false : 0)
  hooks.deleteShader = (shader) => {
    if (shader.kind === 'vs') throw new Error('deleteShader(vs) failed')
  }

  let caught
  try {
    await backend.compileProgram('broken-link', { source: 'void main() {}' })
  } catch (error) {
    caught = error
  }

  assert.ok(caught, 'compileProgram must throw')
  assert.equal(caught.code, 'ERR_SHADER_LINK')
  assert.ok(caught.cleanupErrors?.some((e) => e.message === 'deleteShader(vs) failed'))
  assert.equal(deletedPrograms.length, 1)
  const fs = createdShaders.find((s) => s.kind === 'fs')
  assert.ok(fs && deletedShaders.includes(fs), 'fragmentShader must still be deleted when deleteShader(vs) throws')
})

test('output-copy compileShader deletes created shader handle when shaderSource or compileShader throws', () => {
  const { gl, createdShaders, deletedShaders, hooks } = createFaultyBackendGL()
  // Force texel-fetch fallback by failing blitFramebuffer
  hooks.blitFramebuffer = () => { throw new Error('blit unsupported') }
  hooks.shaderSource = (shader) => {
    if (shader.kind === 'fs') throw new Error('shaderSource threw on fragment')
  }

  const copier = createOutputCopier({
    createTexture: () => ({ tex: { id: 'dst' } }),
    destroyTexture: () => {},
    gl,
  })
  copier.resize(4, 4)

  assert.throws(
    () => copier.copy({ handle: { id: 'src' }, width: 4, height: 4 }),
    /shaderSource threw on fragment/,
  )

  const fs = createdShaders.find((s) => s.kind === 'fs')
  assert.ok(fs, 'fragment shader should have been created')
  assert.ok(deletedShaders.includes(fs), 'fragment shader must be deleted when shaderSource throws')
  assert.equal(deletedShaders.length, createdShaders.length)
})

test('CablesWebGL2Backend.destroy combines adapter and superclass cleanup errors into one AggregateError', async () => {
  const { gl, hooks } = createFaultyBackendGL()
  const { createCablesWebGL2BackendClass } = await import('../src/backend/cables-webgl2-backend.js')
  const { WebGL2Backend } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')
  class FailingSuperDestroyBackend extends WebGL2Backend {
    destroy() { throw new Error('super destroy boom') }
  }
  const Backend = createCablesWebGL2BackendClass(FailingSuperDestroyBackend)
  const backend = new Backend({ gl })
  await backend.init()
  backend.createFullscreenVAO()

  const fsBuffer = backend._fullscreenBuffer
  hooks.deleteBuffer = (buf) => {
    if (buf === fsBuffer) throw new Error('adapter buffer boom')
  }

  let caught
  try {
    backend.destroy()
  } catch (error) {
    caught = error
  }
  assert.ok(caught instanceof AggregateError)
  assert.equal(caught.message, 'Cables backend cleanup failed')
  assert.equal(caught.errors.length, 2)
  assert.equal(caught.errors[0].message, 'adapter buffer boom')
  assert.equal(caught.errors[1].message, 'super destroy boom')
})

test('CablesWebGL2Backend.compileProgram deletes fragmentShader and newly linked program if deleteShader(vs) throws after link success', async () => {
  const { gl, createdShaders, deletedShaders, deletedPrograms, hooks } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()

  hooks.deleteShader = (shader) => {
    if (shader.kind === 'vs') throw new Error('vs delete boom')
  }

  await assert.rejects(
    () => backend.compileProgram('ok-link-bad-shader-delete', { source: 'void main() {}' }),
    (error) => error instanceof AggregateError && error.errors.some((e) => e.message === 'vs delete boom'),
  )
  const fs = createdShaders.find((s) => s.kind === 'fs')
  assert.ok(fs && deletedShaders.includes(fs), 'fragmentShader must still be deleted')
  assert.equal(deletedPrograms.length, 1, 'newly linked program must be deleted so it does not leak')
  assert.equal(backend.programs.has('ok-link-bad-shader-delete'), false)
})
