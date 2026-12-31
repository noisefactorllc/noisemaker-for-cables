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

test('CablesWebGL2Backend.compileProgram keeps ERR_SHADER_LINK a real Error when the driver returns no info log', async () => {
  // A lost context or a driver stub can hand back null/undefined instead of the
  // spec'd string. The old bare-object throw carried no message at all; a naive
  // `new Error(log)` would instead surface the literal text "null"/"undefined"
  // through src/controller/errors.js toControllerError, which prefers
  // error.message. Neither is acceptable.
  for (const log of [null, undefined, '', 4711]) {
    const { gl, hooks } = createFaultyBackendGL()
    const backend = new CablesWebGL2Backend({ gl })
    await backend.init()
    hooks.getProgramParameter = (_p, pname) => (pname === gl.LINK_STATUS ? false : 0)
    gl.getProgramInfoLog = () => log

    let caught
    try {
      await backend.compileProgram('no-log', { source: 'void main() {}' })
    } catch (error) {
      caught = error
    }

    assert.ok(caught instanceof Error, `log ${String(log)} must still produce a real Error`)
    assert.equal(caught.code, 'ERR_SHADER_LINK')
    assert.equal(caught.program, 'no-log', 'the program id stays available for diagnostics')
    assert.equal(typeof caught.detail, 'string',
      'detail must stay a string so it never renders as null/undefined')
    if (log === null || log === undefined || log === '') {
      assert.equal(caught.detail, '', 'an absent log yields an empty detail, not the word "null"')
    } else {
      assert.equal(caught.detail, String(log), 'a non-string log is stringified, not dropped')
    }
    assert.equal(caught.message, caught.detail, 'message mirrors detail for the normalizer')
    assert.equal(backend.programs.has('no-log'), false, 'a failed link is never registered')
  }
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

test('CablesWebGL2Backend.compileProgram keeps a non-extensible primary error as AggregateError.cause', async () => {
  const { gl, createdShaders, deletedShaders, deletedPrograms, hooks } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()
  // init() allocates its own shaders for the default programs; only the handles
  // created by this compileProgram call are under test.
  const baseline = { created: createdShaders.length, deleted: deletedShaders.length }

  const primary = Object.freeze(new Error('attachShader boom'))
  hooks.attachShader = () => { throw primary }
  hooks.deleteShader = (shader) => {
    if (shader.kind === 'vs') throw new Error('deleteShader(vs) failed')
  }

  let caught
  try {
    await backend.compileProgram('frozen-primary', { source: 'void main() {}' })
  } catch (error) {
    caught = error
  }

  assert.ok(caught, 'compileProgram must throw')
  assert.ok(caught instanceof AggregateError, 'unstampable primary error must surface as AggregateError')
  assert.equal(caught.message, 'Uniform block cleanup failed after program compilation failure')
  assert.equal(caught.cause, primary, 'frozen primary error must survive as the cause')
  assert.deepEqual(caught.errors.map((e) => e.message), ['deleteShader(vs) failed'])
  assert.equal(deletedPrograms.length, 1, 'linked program must still be deleted')
  assert.equal(backend.programs.has('frozen-primary'), false)
  // deleteShader(vs) throws inside the fixture, so the vertex handle is the one
  // attempted-but-failed deletion; the fragment handle must still be released.
  const createdHere = createdShaders.slice(baseline.created)
  const deletedHere = deletedShaders.slice(baseline.deleted)
  const vs = createdHere.find((shader) => shader.kind === 'vs')
  const fs = createdHere.find((shader) => shader.kind === 'fs')
  assert.deepEqual(createdHere.map((shader) => shader.kind).sort(), ['fs', 'vs'],
    'a failed compile still compiles both stages exactly once')
  assert.equal(deletedHere.filter((shader) => shader !== vs).length, 1)
  assert.equal(deletedHere.filter((shader) => shader !== vs)[0], fs,
    'fragment shader must be released even though deleteShader(vs) threw')
})

test('CablesWebGL2Backend.compileProgram rejects empty, null, and undefined sources without allocating shaders', async () => {
  for (const source of ['', null, undefined]) {
    const { gl, createdShaders, deletedShaders } = createFaultyBackendGL()
    const backend = new CablesWebGL2Backend({ gl })
    await backend.init()
    const shadersAfterInit = createdShaders.length
    const deletionsAfterInit = deletedShaders.length

    await assert.rejects(
      () => backend.compileProgram('missing-source', { source }),
      (error) => error.message ===
        "Shader source missing for program 'missing-source'. You may need to regenerate the shader manifest.",
      `source ${String(source)} must be rejected`,
    )
    assert.equal(createdShaders.length, shadersAfterInit,
      'no shader handle may be allocated for a missing source')
    assert.equal(deletedShaders.length, deletionsAfterInit)
    assert.equal(backend.programs.has('missing-source'), false)
  }

  const { gl } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()
  await assert.rejects(
    () => backend.compileProgram('no-spec', {}),
    /Shader source missing/,
    'a spec without any source field must be rejected',
  )
})

test('CablesWebGL2Backend.destroyTexture leaves non-owned and unknown records out of GL deletion', async () => {
  const { gl, deletedTextures } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()

  backend.destroyTexture('never-registered')
  assert.equal(backend.textures.has('never-registered'), false)
  assert.equal(backend.textureOwnership.size, 0)

  backend.registerExternalTexture('ext', { handle: { id: 'h-ext' }, width: 2, height: 2 })
  backend.registerExternalTexture('dflt', { handle: { id: 'h-dflt' }, width: 2, height: 2 },
    { ownership: 'default' })
  const baseline = deletedTextures.length

  backend.destroyTexture('ext')
  backend.destroyTexture('ext')
  backend.destroyTexture('dflt')
  assert.equal(deletedTextures.length, baseline,
    'external and default textures are borrowed; their handles must never be deleted')
  assert.equal(backend.textures.has('ext'), false)
  assert.equal(backend.textures.has('dflt'), false)
  assert.equal(backend.textureOwnership.size, 0)

  const owned = backend.createTexture('owned', { width: 2, height: 2, format: 'rgba8' })
  backend.destroyTexture('owned')
  backend.destroyTexture('owned')
  assert.equal(deletedTextures.length - baseline, 1,
    'an owned texture is released exactly once even when destroyTexture is called twice')
  assert.ok(deletedTextures.includes(owned.handle ?? owned))
})

test('CablesWebGL2Backend.moveTexture carries pending cleanup, ownership, and presented id to the new key', async () => {
  const { gl, hooks } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()
  backend.createTexture('src', { width: 2, height: 2, format: 'rgba8' })
  backend.present('src')

  hooks.deleteTexture = () => { throw new Error('texture delete boom') }
  assert.throws(() => backend.destroyTexture('src'), /texture delete boom/)
  assert.deepEqual([...backend._pendingTextureCleanup], ['src'],
    'a failed release must be remembered for a later retry')

  assert.equal(backend.moveTexture('src', 'dst'), true)
  assert.deepEqual([...backend._pendingTextureCleanup], ['dst'],
    'the retry marker must follow the record or the texture leaks under the stale key')
  assert.equal(backend.getTextureOwnership('dst'), 'owned')
  assert.equal(backend.presentedTextureId, 'dst')
  assert.equal(backend.textures.has('src'), false)

  hooks.deleteTexture = () => {}
  backend.destroy()
  assert.equal(backend._pendingTextureCleanup.size, 0)
  assert.equal(backend._destroyed, true)
  assert.equal(backend._retryGl, null)
  assert.equal(backend.gl, null)
})

test('CablesWebGL2Backend.registerExternalTexture rejects malformed records before touching the registry', async () => {
  const { gl } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()

  const cases = [
    ['', { handle: { id: 'h' }, width: 1, height: 1 }, {}, TypeError],
    [null, { handle: { id: 'h' }, width: 1, height: 1 }, {}, TypeError],
    ['no-handle', { width: 1, height: 1 }, {}, TypeError],
    ['nan-size', { handle: { id: 'h' }, width: Number.NaN, height: 1 }, {}, RangeError],
    ['zero-size', { handle: { id: 'h' }, width: 0, height: 1 }, {}, RangeError],
    ['bad-ownership', { handle: { id: 'h' }, width: 1, height: 1 }, { ownership: 'borrowed' }, TypeError],
  ]
  for (const [id, record, options, expected] of cases) {
    assert.throws(
      () => backend.registerExternalTexture(id, record, options),
      (error) => error instanceof expected,
      `registerExternalTexture(${String(id)}) must reject with ${expected.name}`,
    )
  }
  assert.equal(backend.textures.size, 0, 'rejected registrations must not leave records behind')
  assert.equal(backend.textureOwnership.size, 0)
})

test('CablesWebGL2Backend.registerExternalTexture releases an owned record it replaces exactly once', async () => {
  const { gl, deletedTextures } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()
  const owned = backend.createTexture('shared', { width: 2, height: 2, format: 'rgba8' })
  const baseline = deletedTextures.length

  const borrowed = { id: 'ext' }
  const handle = backend.registerExternalTexture('shared', { handle: borrowed, width: 2, height: 2 })
  assert.deepEqual(handle, { id: 'ext' })
  assert.equal(deletedTextures.length - baseline, 1,
    'the replaced owned handle must be released, otherwise re-registration leaks it')
  assert.ok(deletedTextures.includes(owned.handle ?? owned))
  assert.equal(backend.getTextureOwnership('shared'), 'external')

  const afterReplace = deletedTextures.length
  backend.destroy()
  assert.equal(deletedTextures.includes(borrowed), false,
    'destroying an external record must not delete the borrowed handle')
  assert.equal(deletedTextures.length - afterReplace, 1,
    'destroy still releases the backend-owned default texture and nothing else')
})

test('CablesWebGL2Backend.registerExternalTexture keeps a retry marker when replacing an owned record fails to release', async () => {
  const { gl, hooks, deletedTextures } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()
  const owned = backend.createTexture('shared', { width: 2, height: 2, format: 'rgba8' })
  const ownedHandle = owned.handle ?? owned

  hooks.deleteTexture = (handle) => {
    if (handle === ownedHandle) throw new Error('replace release boom')
  }

  assert.throws(
    () => backend.registerExternalTexture('shared', { handle: { id: 'ext' }, width: 2, height: 2 }),
    /replace release boom/,
    'a failed release must surface instead of being swallowed',
  )
  assert.deepEqual([...backend._pendingTextureCleanup], ['shared'],
    'the record whose release failed must be remembered for destroy() to retry; otherwise the handle leaks')
  assert.equal(backend.textures.has('shared'), true)
  assert.equal(backend.getTextureOwnership('shared'), 'owned',
    'the borrowed record must not be registered while the old owned handle is still live')
  assert.equal(deletedTextures.includes(ownedHandle), false,
    'the failed delete never reached the driver')

  hooks.deleteTexture = () => {}
  backend.destroy()
  assert.equal(backend._pendingTextureCleanup.size, 0,
    'destroy() must retry the pending release and clear the marker once it succeeds')
  assert.equal(deletedTextures.includes(ownedHandle), true,
    'the owned handle is finally released by the retry')
})

test('CablesWebGL2Backend.compileProgram surfaces uniform block allocation failures without leaking state', async () => {
  const { gl, hooks } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()

  hooks.getProgramParameter = (_p, pname) => (pname === gl.ACTIVE_UNIFORM_BLOCKS ? 1 : pname === gl.LINK_STATUS)
  hooks.bufferData = (target) => {
    if (target === gl.UNIFORM_BUFFER) throw new Error('uniform block bufferData boom')
  }
  hooks.deleteBuffer = () => { throw new Error('block delete boom') }
  hooks.deleteShader = (shader) => {
    if (shader.kind === 'vs') throw new Error('deleteShader(vs) boom')
  }

  let caught
  try {
    await backend.compileProgram('block-fail', {
      source: 'void main() {}',
      uniformLayout: [{ name: 'a', size: 16 }],
    })
  } catch (error) {
    caught = error
  }

  assert.ok(caught, 'compileProgram must throw when the uniform block buffer cannot be allocated')
  assert.equal(caught.message, 'uniform block bufferData boom')
  assert.deepEqual(caught.cleanupErrors?.map((e) => e.message),
    ['block delete boom', 'deleteShader(vs) boom'],
    'buffer-cleanup and shader-cleanup failures must both be reported on the primary error')
  assert.equal(backend.programs.has('block-fail'), false)
  assert.equal(backend.programs.size, 0, 'no partially compiled program may be registered')

  hooks.deleteBuffer = () => {}
  backend.destroy()
  assert.equal(backend._uniformBlockBuffers.size, 0,
    'the tracking set must be empty once destroy() retries the failed block release')
})

test('CablesWebGL2Backend.createFullscreenVAO reports every failed cleanup delete on the primary error', async () => {
  const { gl, hooks } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()

  const primary = new Error('vertexAttribPointer boom')
  hooks.vertexAttribPointer = () => { throw primary }
  hooks.deleteVertexArray = () => { throw new Error('vao delete boom') }
  hooks.deleteBuffer = () => { throw new Error('buffer delete boom') }

  let caught
  try {
    backend.createFullscreenVAO()
  } catch (error) {
    caught = error
  }
  assert.equal(caught, primary, 'the original failure must be rethrown unchanged')
  assert.deepEqual(caught.cleanupErrors?.map((e) => e.message),
    ['vao delete boom', 'buffer delete boom'])
  assert.equal(backend._fullscreenBuffer, null,
    'a failed attempt must not be recorded as the live fullscreen buffer')
})

test('CablesWebGL2Backend.compileProgram raises ERR_UNIFORM_BLOCK_TOO_LARGE as an Error at the exact device limit boundary', async () => {
  const { gl, hooks, deletedBuffers } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()

  hooks.getProgramParameter = (_p, pname) => (pname === gl.ACTIVE_UNIFORM_BLOCKS ? 1 : pname === gl.LINK_STATUS)
  const limit = gl.getParameter(gl.MAX_UNIFORM_BLOCK_SIZE)

  // Exactly at the limit must allocate; one byte over must be refused.
  gl.getActiveUniformBlockParameter = () => limit
  await backend.compileProgram('at-limit', {
    source: 'void main() {}',
    uniformLayout: [{ name: 'a', size: 16 }],
  })
  assert.equal(backend.programs.has('at-limit'), true, 'a block exactly at the device limit is legal')
  const allocated = [...backend._uniformBlockBuffers]
  assert.equal(allocated.length, 1)

  gl.getActiveUniformBlockParameter = () => limit + 1
  let caught
  try {
    await backend.compileProgram('over-limit', {
      source: 'void main() {}',
      uniformLayout: [{ name: 'a', size: 16 }],
    })
  } catch (error) {
    caught = error
  }

  assert.ok(caught instanceof Error,
    'the refusal must be a real Error so it carries a message and stack into normalization')
  assert.equal(caught.name, 'Error')
  assert.equal(caught.code, 'ERR_UNIFORM_BLOCK_TOO_LARGE')
  assert.match(caught.detail, new RegExp(`requires ${limit + 1} bytes; device limit is ${limit}`))
  assert.equal(caught.message, caught.detail)
  assert.ok(caught.program, 'the refused block keeps its program handle for diagnostics')
  assert.equal(backend.programs.has('over-limit'), false, 'a refused program is never registered')
  assert.equal(backend._uniformBlockBuffers.size, 1,
    'the refusal must release nothing but its own blocks, leaving the earlier program intact')
  assert.deepEqual([...backend._uniformBlockBuffers], allocated)
  assert.equal(deletedBuffers.includes(allocated[0]), false,
    'refusing a later program must not delete the earlier program\'s block buffer')
})

test('CablesWebGL2Backend.moveTexture onto an occupied key leaves the destination untouched when the source is untracked', async () => {
  const { gl } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()

  backend.createTexture('dest', { width: 2, height: 2, format: 'rgba8' })
  backend.present('dest')
  const destHandle = backend.textures.get('dest').handle

  // Guard paths: no source record, identical keys, and non-string/empty keys.
  assert.equal(backend.moveTexture('missing', 'dest'), false)
  assert.equal(backend.moveTexture('dest', 'dest'), false)
  assert.equal(backend.moveTexture('', 'dest'), false)
  assert.equal(backend.moveTexture(null, 'dest'), false)
  assert.equal(backend.moveTexture('dest', undefined), false)

  assert.equal(backend.textures.get('dest').handle, destHandle,
    'a refused move must not disturb the destination record')
  assert.equal(backend.presentedTextureId, 'dest',
    'a refused move must not clear the presented texture id')
  assert.equal(backend.getTextureOwnership('dest'), 'owned')
  assert.equal(backend.getTextureOwnership('missing'), undefined)
})

test('CablesWebGL2Backend.moveTexture onto an occupied key drops the dead destination bookkeeping', async () => {
  const { gl, hooks, deletedTextures } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()

  backend.createTexture('src', { width: 2, height: 2, format: 'rgba8' })
  const srcHandle = backend.textures.get('src').handle
  backend.createTexture('dest', { width: 2, height: 2, format: 'rgba8' })
  backend.registerExternalTexture('dest', {
    format: 'rgba8', handle: { kind: 'external', id: 0 }, height: 2, width: 2,
  }, { kind: 'external' })
  assert.equal(backend.getTextureKind('dest'), 'external')

  // A failed release of `dest` leaves a retry marker under that key, exactly as
  // a failed destroyTexture does.
  hooks.deleteTexture = () => { throw new Error('texture delete boom') }
  backend.createTexture('doomed', { width: 2, height: 2, format: 'rgba8' })
  assert.throws(() => backend.destroyTexture('doomed'), /texture delete boom/)
  backend.moveTexture('doomed', 'dest')
  assert.deepEqual([...backend._pendingTextureCleanup], ['dest'])
  hooks.deleteTexture = () => {}

  // The base move destroys the record already parked on `dest`, so its handles
  // and its kind are gone; only `src` survives, re-keyed to `dest`.
  assert.equal(backend.moveTexture('src', 'dest'), true)
  assert.deepEqual([...backend.textures.keys()], ['dest'])
  assert.equal(backend.textures.get('dest').handle, srcHandle)
  assert.equal(backend.getTextureOwnership('dest'), 'owned')
  assert.equal(backend.getTextureKind('dest'), undefined,
    'an owned texture must not keep the vanished destination record kind')
  assert.deepEqual([...backend._pendingTextureCleanup], [],
    'the moved record must not inherit a retry marker for a handle that is already gone')

  backend.destroy()
  assert.equal(backend._destroyed, true)
  assert.equal(backend._retryGl, null)
  assert.equal(
    deletedTextures.filter((handle) => handle === srcHandle).length,
    1,
    'the texture the move preserved must be released exactly once, not once by a stale retry marker and again by destroy()',
  )
  assert.equal(backend.gl, null)
})

test('output-copy dispose is idempotent and keeps reporting the first retirement failure', () => {
  const { gl } = createFaultyBackendGL()
  let retireCalls = 0
  const copier = createOutputCopier({
    createTexture: () => ({ tex: { id: 'dst' } }),
    destroyTexture: () => { retireCalls += 1; throw new Error('retire boom') },
    gl,
  })

  copier.resize(4, 4)
  assert.throws(() => copier.dispose(),
    (error) => error instanceof AggregateError &&
      error.errors.some((e) => e.message === 'retire boom'),
    'a failed retirement must be reported, not swallowed')
  assert.equal(retireCalls, 1)
  assert.deepEqual(copier.getTexture(), { tex: { id: 'dst' } },
    'a failed retirement keeps the record so the caller can still reach the hardware it must free')
  assert.throws(() => copier.dispose(),
    (error) => error instanceof AggregateError &&
      error.errors.some((e) => e.message === 'retire boom'),
    'a second dispose must retry the still-tracked resource, not silently drop it')
  assert.equal(retireCalls, 2, 'the retry must reach destroyTexture again')

  // Once the retirement succeeds the record is cleared, so further disposes
  // are true no-ops and never touch the released handle again.
  const copier2 = createOutputCopier({
    createTexture: () => ({ tex: { id: 'dst2' } }),
    destroyTexture: () => { retireCalls += 1 },
    gl,
  })
  copier2.resize(2, 2)
  copier2.dispose()
  const afterFirst = retireCalls
  assert.equal(copier2.dispose(), undefined)
  assert.equal(retireCalls, afterFirst, 'a release that succeeded is never repeated')
  assert.throws(() => copier.resize(4, 4),
    (error) => error.code === 'ERR_OUTPUT_COPY_DISPOSED')
  assert.throws(() => copier.copy({ handle: { id: 'src' }, width: 4, height: 4 }),
    (error) => error.code === 'ERR_OUTPUT_COPY_DISPOSED')
})

test('output-copy rejects unallocated, handled-less, and mismatched copies with distinct errors', () => {
  const { gl } = createFaultyBackendGL()
  const copier = createOutputCopier({
    createTexture: () => ({ tex: { id: 'dst' } }),
    destroyTexture: () => {},
    gl,
  })

  assert.throws(() => copier.copy({ handle: {}, width: 4, height: 4 }),
    (error) => error.code === 'ERR_OUTPUT_TEXTURE_UNALLOCATED')
  copier.resize(4, 4)
  assert.throws(() => copier.copy(null),
    (error) => error.code === 'ERR_OUTPUT_SOURCE_TEXTURE')
  assert.throws(() => copier.copy({ handle: { id: 'src' }, width: 4, height: 2 }),
    (error) => error.code === 'ERR_OUTPUT_SIZE_MISMATCH' &&
      error.sourceHeight === 2 && error.destinationHeight === 4 &&
      error.sourceWidth === 4 && error.destinationWidth === 4)
  assert.equal(copier.copy({ handle: { id: 'src' }, width: 4, height: 4 }), copier.getTexture(),
    'a matching copy draws into the allocated output and returns it')
  assert.equal(copier.getTexture().tex.id, 'dst')

  copier.dispose()
  assert.throws(() => copier.copy({ handle: { id: 'src' }, width: 4, height: 4 }),
    (error) => error.code === 'ERR_OUTPUT_COPY_DISPOSED',
    'a disposed copier must not perform work')
})

test('CablesWebGL2Backend.destroy that fails only in the adapter phase still retires the registry and retries once', async () => {
  const { gl, hooks, deletedTextures } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()
  backend.createFullscreenVAO()
  backend.createTexture('kept', { width: 2, height: 2, format: 'rgba8' })
  const keptHandle = backend.textures.get('kept').handle
  backend.present('kept')
  const fsBuffer = backend._fullscreenBuffer
  assert.ok(fsBuffer)
  const baseline = deletedTextures.length

  // The superclass destroy succeeds; only the adapter's own framebuffer cleanup
  // fails. That branch must still retire every piece of adapter framing state,
  // because nothing else will run it a second time.
  hooks.deleteBuffer = (buffer) => {
    if (buffer === fsBuffer) throw new Error('fs buffer boom')
  }
  assert.throws(
    () => backend.destroy(),
    (error) => error instanceof AggregateError &&
      error.message === 'Cables backend cleanup failed' &&
      error.errors.length === 1 &&
      error.errors[0].message === 'fs buffer boom',
  )

  assert.equal(backend._destroyed, true,
    'a partially failed destroy must be recorded so it is not re-run from scratch')
  assert.equal(backend._retryGl, gl,
    'the gl reference may only be kept as the retry handle for the failed cleanup')
  assert.equal(backend.gl, null, 'no usable gl may outlive destroy')
  assert.equal(backend.presentedTextureId, undefined,
    'a failed destroy must not leave a presented id naming a released texture')
  assert.equal(backend.textures.size, 0)
  assert.equal(backend.textureOwnership.size, 0)
  assert.equal(backend.textureKinds.size, 0)
  assert.equal(deletedTextures.includes(keptHandle), true,
    'the owned texture is released even though the adapter phase threw')
  assert.equal(backend._fullscreenBuffer, fsBuffer,
    'the buffer whose delete failed is still owed by the backend')

  // The retry releases exactly the resource the first pass could not, and only
  // then drops the retry handle.
  hooks.deleteBuffer = () => {}
  const beforeRetry = deletedTextures.length
  backend.destroy()
  assert.equal(backend._fullscreenBuffer, null, 'the retry must release the framing buffer')
  assert.equal(backend._retryGl, null, 'a clean retry must clear the retry handle')
  assert.equal(deletedTextures.length, beforeRetry,
    'the retry must not release any texture a second time')

  // A third call is a no-op rather than another cleanup pass.
  backend.destroy()
  assert.equal(backend._retryGl, null)
  assert.equal(deletedTextures.length, beforeRetry,
    'once the retry succeeds destroy() must stay idempotent')
  assert.ok(deletedTextures.length - baseline >= 1)
})

test('CablesWebGL2Backend destroy releases base framebuffer metadata even when the adapter phase leaves it partially retired', async () => {
  const { gl, deletedPrograms, deletedTextures, hooks } = createFaultyBackendGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.init()
  backend.createFullscreenVAO()
  // The faulty harness omits drawBuffers; MRT creation needs it and this test is
  // not about that call.
  gl.drawBuffers = () => {}
  const owned = backend.createTexture('ownedTex', { width: 4, height: 4, format: 'rgba8' })
  const ownedHandle = owned.handle ?? owned
  const prog = await backend.compileProgram('prog0', { source: 'void main() {}' })
  const progHandle = prog.handle

  // Record exact MRT metadata and the adapter's tracked handle set, then fail the
  // one delete the superclass destroy cannot account for on its own.
  const mrtId = 'mrt_pass0_ownedTex'
  assert.ok(backend.createMRTFBO(mrtId, [ownedHandle], ['ownedTex']))
  assert.equal(backend.mrtAttachesTexture(mrtId, 'ownedTex'), true)
  assert.equal(backend._mrtAttachments.has(mrtId), true)

  const fsBuffer = backend._fullscreenBuffer
  hooks.deleteBuffer = (buf) => {
    if (buf === fsBuffer) throw new Error('fullscreen buffer delete failed')
  }

  assert.throws(
    () => backend.destroy(),
    (error) => error instanceof AggregateError &&
      error.errors.some((e) => e.message === 'fullscreen buffer delete failed'),
  )

  // Nothing may keep describing a framebuffer destroy has already released.
  assert.equal(backend._destroyed, true)
  assert.equal(backend.fbos.size, 0)
  assert.equal(backend.mrtAttachments.size, 0,
    'exact attachment metadata must not outlive destroy')
  assert.equal(backend._mrtAttachments.size, 0,
    'tracked handles must not outlive destroy')
  assert.equal(backend.getTextureOwnership('ownedTex'), undefined)
  assert.equal(backend.getTextureKind('ownedTex'), undefined)
  assert.ok(deletedTextures.includes(ownedHandle))
  assert.ok(deletedPrograms.includes(progHandle))
  assert.equal(backend.gl, null)
})
