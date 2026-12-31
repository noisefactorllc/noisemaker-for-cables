import { WebGL2Backend } from '../../vendor-cache/noisemaker-shaders-core.esm.js'

const FULLSCREEN_TRIANGLE_POSITIONS = new Float32Array([
  -1, -1,
  3, -1,
  -1, 3,
])

const DEFAULT_VERTEX_SHADER = `#version 300 es
precision highp float;
in vec2 a_position;
out vec2 v_texCoord;

void main() {
    v_texCoord = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
}
`

export const TEXTURE_OWNERSHIP = Object.freeze({
  DEFAULT: 'default',
  EXTERNAL: 'external',
  OWNED: 'owned',
})

export class BackendTextureError extends Error {
  constructor(code, message, textureId) {
    super(message)
    this.name = 'BackendTextureError'
    this.code = code
    if (textureId !== undefined) this.textureId = textureId
  }
}

function assertBackendBase(BaseBackend) {
  if (typeof BaseBackend !== 'function') {
    throw new TypeError('BaseBackend must be a WebGL2 backend constructor')
  }
}

function assertCGL(cgl) {
  if (!cgl || !cgl.gl) throw new TypeError('cgl.gl is required')
}

function assertExternalRecord(record) {
  if (!record || record.handle === undefined || record.handle === null) {
    throw new TypeError('external texture record.handle is required')
  }
  if (!Number.isFinite(record.width) || record.width <= 0 ||
      !Number.isFinite(record.height) || record.height <= 0) {
    throw new RangeError('external texture dimensions must be positive finite numbers')
  }
}

function normalizeExternalOwnership(ownership) {
  if (ownership === TEXTURE_OWNERSHIP.EXTERNAL || ownership === TEXTURE_OWNERSHIP.DEFAULT) {
    return ownership
  }
  throw new TypeError('external texture ownership must be external or default')
}

function throwWithCleanupFailures(primaryError, cleanupErrors, message) {
  if (cleanupErrors.length === 0) throw primaryError
  if (
    (typeof primaryError === 'object' && primaryError !== null) ||
    typeof primaryError === 'function'
  ) {
    try {
      const existingCleanupErrors = Array.isArray(primaryError.cleanupErrors)
        ? primaryError.cleanupErrors
        : []
      Object.defineProperty(primaryError, 'cleanupErrors', {
        configurable: true,
        value: Object.freeze([...existingCleanupErrors, ...cleanupErrors]),
      })
      throw primaryError
    } catch (error) {
      if (error === primaryError) throw error
    }
  }
  throw new AggregateError(cleanupErrors, message, { cause: primaryError })
}

// GLSL and WGSL both read CR, CRLF and LF as line terminators, so a CR-only
// source means exactly what its LF spelling means. The locked vendored core
// scans comments, directives and the prelude for LF only, so a CR-only source
// reaches it with its first line unseparated: prepending the prelude then leaves
// the original `#version` and its comment on the prelude's last line. Normalizing
// the line endings the host hands to the core is equivalent, stays inside this
// adapter, and leaves the pinned derivation untouched.
function normalizeShaderLineEndings(source) {
  if (typeof source !== 'string' || !source.includes('\r')) return source
  return source.replace(/\r\n?/g, '\n')
}

function mrtKeyReferencesTextureId(fboId, textureId) {
  if (typeof fboId !== 'string' || !fboId.startsWith('mrt_') || !textureId) return false
  const body = fboId.slice(4)
  let fromIndex = 0
  while (fromIndex <= body.length) {
    const idx = body.indexOf(textureId, fromIndex)
    if (idx === -1) return false
    const startOk = idx === 0 || body[idx - 1] === '_'
    const endIdx = idx + textureId.length
    const endOk = endIdx === body.length || body[endIdx] === '_'
    if (startOk && endOk) return true
    fromIndex = idx + 1
  }
  return false
}

export function createCablesWebGL2BackendClass(BaseBackend) {
  assertBackendBase(BaseBackend)

  return class CablesWebGL2BackendAdapter extends BaseBackend {
    constructor(cgl, canvas) {
      assertCGL(cgl)
      super(cgl.gl, canvas)
      this.cgl = cgl
      this.presentedTextureId = undefined
      this.textureOwnership = new Map()
      this.textureKinds = new Map()
      this._fullscreenBuffer = null
      this._uniformBlockBuffers = new Set()
      this._mrtAttachments = new Map()
      this._pendingTextureCleanup = new Set()
      this._defaultTextureReleased = false
      this._destroyed = false
    }

    async init(...args) {
      await super.init(...args)
      if (this.defaultTexture !== undefined && this.defaultTexture !== null) {
        this.defaultTextureOwnership = TEXTURE_OWNERSHIP.DEFAULT
      }
    }

    createTexture(id, spec) {
      this._detachNonOwningForMutation(id)
      const handle = super.createTexture(id, spec)
      this._markTextureOwned(id)
      return handle
    }

    createTexture3D(id, spec) {
      this._detachNonOwningForMutation(id)
      const handle = super.createTexture3D(id, spec)
      this._markTextureOwned(id)
      return handle
    }

    createCubeTexture(id, spec) {
      this._detachNonOwningForMutation(id)
      const handle = super.createCubeTexture(id, spec)
      this._markTextureOwned(id)
      return handle
    }

    createFullscreenVAO() {
      const gl = this.gl
      const buffer = gl.createBuffer()
      if (!buffer) throw new Error('Unable to allocate fullscreen vertex buffer')
      let vao = null
      const previousBuffer = this._fullscreenBuffer
      try {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, FULLSCREEN_TRIANGLE_POSITIONS, gl.STATIC_DRAW)
        vao = gl.createVertexArray()
        if (!vao) throw new Error('Unable to allocate fullscreen vertex array')
        gl.bindVertexArray(vao)
        gl.enableVertexAttribArray(0)
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
        gl.bindVertexArray(null)
        gl.bindBuffer(gl.ARRAY_BUFFER, null)
        if (previousBuffer && previousBuffer !== buffer) {
          gl.deleteBuffer(previousBuffer)
        }
        this._fullscreenBuffer = buffer
      } catch (error) {
        const cleanupErrors = []
        if (vao) {
          try {
            gl.deleteVertexArray(vao)
          } catch (cleanupError) {
            cleanupErrors.push(cleanupError)
          }
        }
        if (buffer) {
          try {
            gl.deleteBuffer(buffer)
          } catch (cleanupError) {
            cleanupErrors.push(cleanupError)
          }
        }
        throwWithCleanupFailures(
          error,
          cleanupErrors,
          'Fullscreen VAO cleanup failed after initialization failure',
        )
      }
      return vao
    }

    updateTextureFromSource(id, source, options = {}) {
      this._detachNonOwningForMutation(id)
      const dimensions = super.updateTextureFromSource(id, source, options)
      if (this.textures.has(id)) this._markTextureOwned(id)
      return dimensions
    }

    _uploadMeshTexture(id, ...args) {
      this._detachNonOwningForMutation(id)
      const result = super._uploadMeshTexture(id, ...args)
      if (this.textures.has(id)) this._markTextureOwned(id)
      return result
    }

    uploadDataTexture(id, ...args) {
      this._detachNonOwningForMutation(id)
      const result = super.uploadDataTexture(id, ...args)
      if (this.textures.has(id)) this._markTextureOwned(id)
      return result
    }

    _releaseUniformBlockBuffers(buffers, gl = this.gl) {
      const failures = []
      if (!gl) return failures
      for (const buffer of new Set(buffers)) {
        if (!this._uniformBlockBuffers.has(buffer)) continue
        try {
          gl.deleteBuffer(buffer)
          this._uniformBlockBuffers.delete(buffer)
        } catch (error) {
          failures.push(error)
        }
      }
      return failures
    }

    extractUniformBlocks(program, spec) {
      const gl = this.gl
      const blocks = []
      const created = []
      try {
        const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORM_BLOCKS)
        if (!count || !spec.uniformLayout) return blocks
        const maxBlockSize = gl.getParameter(gl.MAX_UNIFORM_BLOCK_SIZE)
        for (let index = 0; index < count; index += 1) {
          const name = gl.getActiveUniformBlockName(program, index)
          if (!name) continue
          const declaredSize = gl.getActiveUniformBlockParameter(
            program,
            index,
            gl.UNIFORM_BLOCK_DATA_SIZE,
          )
          const layoutSize = this.getPackedUniformLayoutSize(spec.uniformLayout)
          const size = Math.max(declaredSize, layoutSize)
          if (size > maxBlockSize) {
            // Controller error normalization renders a message from
            // `error.message` and installs the thrown value as `cause`
            // (src/controller/errors.js toControllerError), and the capability
            // path keys on `error.code` alone. A bare object literal satisfies
            // neither the message renderer nor a throw/stack trace, so raise a
            // real Error that still carries the diagnostic fields.
            const detail = `Uniform block ${name} requires ${size} bytes; device limit is ${maxBlockSize}`
            const error = new Error(detail)
            error.code = 'ERR_UNIFORM_BLOCK_TOO_LARGE'
            error.detail = detail
            error.program = program
            throw error
          }
          const bindingPoint = blocks.length
          const buffer = gl.createBuffer()
          if (!buffer) throw new Error(`Unable to allocate uniform block ${name}`)
          created.push(buffer)
          this._uniformBlockBuffers.add(buffer)
          gl.bindBuffer(gl.UNIFORM_BUFFER, buffer)
          gl.bufferData(gl.UNIFORM_BUFFER, size, gl.DYNAMIC_DRAW)
          gl.bindBuffer(gl.UNIFORM_BUFFER, null)
          gl.uniformBlockBinding(program, index, bindingPoint)
          blocks.push({
            bindingPoint,
            buffer,
            index,
            layout: spec.uniformLayout,
            name,
            size,
          })
        }
        return blocks
      } catch (error) {
        throwWithCleanupFailures(
          error,
          this._releaseUniformBlockBuffers(created),
          'Uniform block cleanup failed after extraction failure',
        )
      }
    }

    releaseProgram(program) {
      // This backend deletes the program's uniform-block buffers itself: it
      // tries each one, and a buffer whose deletion fails stays tracked for
      // destroy() to retry. The core release then deletes only the program.
      const blocks = Array.isArray(program?.uniformBlocks) ? program.uniformBlocks : []
      const cleanupErrors = this._inDestroy
        ? []
        : this._releaseUniformBlockBuffers(blocks.map((block) => block?.buffer))
      for (const block of blocks) {
        if (block) block.buffer = null
      }
      try {
        super.releaseProgram(program)
      } catch (error) {
        cleanupErrors.push(error)
      }
      if (cleanupErrors.length > 0) {
        throw new AggregateError(cleanupErrors, 'Program cleanup failed')
      }
    }

    async compileProgram(id, spec) {
      const gl = this.gl
      const rawSource = spec.source || spec.glsl || spec.fragment
      if (!rawSource) {
        throw new Error(
          `Shader source missing for program '${id}'. You may need to regenerate the shader manifest.`,
        )
      }
      const source = this.injectDefines(normalizeShaderLineEndings(rawSource), spec.defines || {})
      const usingDefaultVertex = !spec.vertex
      // A custom vertex shader (points/billboard deposit draws) needs the same compile-time
      // defines as the fragment when they share a program's defines (e.g. pointsRender /
      // pointsBillboardRender's per-viewMode deposit variants, reference 0ed489ec: both stages
      // declare `const int viewMode = VIEW_MODE;`-style constants). Only inject when there's a
      // custom vertex source to inject into — the shared DEFAULT_VERTEX_SHADER never references
      // an effect's defines and injectDefines() would otherwise double-prepend a #version line.
      const vertexSource = spec.vertex
        ? this.injectDefines(normalizeShaderLineEndings(spec.vertex), spec.defines || {})
        : DEFAULT_VERTEX_SHADER
      let vertexShader = null
      let fragmentShader = null
      let program = null
      let uniformBlocks = []
      let compiledProgram

      let primaryError
      let hasPrimaryError = false
      const cleanupErrors = []

      try {
        vertexShader = this.compileShader(gl.VERTEX_SHADER, vertexSource)
        fragmentShader = this.compileShader(gl.FRAGMENT_SHADER, source)
        program = gl.createProgram()
        gl.attachShader(program, vertexShader)
        gl.attachShader(program, fragmentShader)
        if (usingDefaultVertex) gl.bindAttribLocation(program, 0, 'a_position')
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          // getProgramInfoLog is spec'd to return a string, but a lost context
          // or a driver stub can hand back null/undefined. Coerce so the value
          // never renders as "null"/"undefined" in normalized messages
          // (src/controller/errors.js toControllerError prefers error.message).
          const rawLog = gl.getProgramInfoLog(program)
          const detail = rawLog === null || rawLog === undefined ? '' : String(rawLog)
          const error = new Error(detail)
          error.code = 'ERR_SHADER_LINK'
          error.detail = detail
          error.program = id
          throw error
        }

        uniformBlocks = this.extractUniformBlocks(program, spec)
        compiledProgram = {
          handle: program,
          uniforms: this.extractUniforms(program),
          uniformBlocks,
          attributes: {
            a_position: gl.getAttribLocation(program, 'a_position'),
            aPosition: gl.getAttribLocation(program, 'aPosition'),
          },
        }
      } catch (error) {
        hasPrimaryError = true
        primaryError = error
        if (program) {
          try {
            gl.deleteProgram(program)
          } catch (cleanupError) {
            cleanupErrors.push(cleanupError)
          }
        }
        cleanupErrors.push(...this._releaseUniformBlockBuffers(
          uniformBlocks.map((block) => block.buffer),
        ))
      } finally {
        if (vertexShader) {
          try {
            gl.deleteShader(vertexShader)
          } catch (cleanupError) {
            cleanupErrors.push(cleanupError)
          }
        }
        if (fragmentShader) {
          try {
            gl.deleteShader(fragmentShader)
          } catch (cleanupError) {
            cleanupErrors.push(cleanupError)
          }
        }
      }

      if (hasPrimaryError) {
        throwWithCleanupFailures(
          primaryError,
          cleanupErrors,
          'Uniform block cleanup failed after program compilation failure',
        )
      }
      if (cleanupErrors.length > 0) {
        if (program) {
          try {
            gl.deleteProgram(program)
          } catch (cleanupError) {
            cleanupErrors.push(cleanupError)
          }
        }
        cleanupErrors.push(...this._releaseUniformBlockBuffers(
          uniformBlocks.map((block) => block.buffer),
        ))
        throw new AggregateError(cleanupErrors, 'Shader cleanup failed after program compilation')
      }

      const previousProgram = this.programs.get(id)
      this.programs.set(id, compiledProgram)
      // The pipeline retains the programs of the graph it renders with while
      // it compiles a candidate, and releases a replaced one only when the
      // candidate compiles.
      if (
        previousProgram &&
        previousProgram !== compiledProgram &&
        !this._retainedPrograms?.has(previousProgram)
      ) {
        this.releaseProgram(previousProgram)
      }
      return compiledProgram
    }

    present(textureId) {
      this.presentedTextureId = textureId
    }

    getPresentedTextureInfo() {
      const id = this.presentedTextureId
      if (id === undefined || id === null) {
        throw new BackendTextureError(
          'ERR_MISSING_PRESENTED_TEXTURE_ID',
          'No texture has been presented',
        )
      }

      const record = this.textures.get(id)
      if (!record) {
        throw new BackendTextureError(
          'ERR_MISSING_PRESENTED_TEXTURE',
          `Presented texture ${id} is missing from the backend registry`,
          id,
        )
      }

      return {
        ...record,
        fbo: this.fbos.get(id),
        id,
        ownership: this.getTextureOwnership(id),
      }
    }

    getDefaultTextureInfo() {
      if (this.defaultTexture === undefined || this.defaultTexture === null) {
        throw new BackendTextureError(
          'ERR_MISSING_DEFAULT_TEXTURE',
          'The backend transparent default texture is unavailable',
        )
      }

      return {
        format: 'rgba8',
        glFormat: null,
        handle: this.defaultTexture,
        height: 1,
        ownership: TEXTURE_OWNERSHIP.DEFAULT,
        width: 1,
      }
    }

    getTextureOwnership(id) {
      if (this.textureOwnership.has(id)) return this.textureOwnership.get(id)
      if (this.textures.has(id)) return TEXTURE_OWNERSHIP.OWNED
      return undefined
    }

    getTextureKind(id) {
      return this.textureKinds.get(id)
    }

    _markTextureOwned(id) {
      this.textureOwnership.set(id, TEXTURE_OWNERSHIP.OWNED)
      this.textureKinds.delete(id)
    }

    _detachNonOwningForMutation(id) {
      const ownership = this.getTextureOwnership(id)
      if (ownership !== TEXTURE_OWNERSHIP.EXTERNAL &&
          ownership !== TEXTURE_OWNERSHIP.DEFAULT) return
      this._removeNonOwningRecord(id)
      this.textureOwnership.delete(id)
      this.textureKinds.delete(id)
    }

    registerExternalTexture(id, record, options = {}) {
      if (typeof id !== 'string' || id.length === 0) {
        throw new TypeError('external texture id must be a non-empty string')
      }
      assertExternalRecord(record)
      const ownership = normalizeExternalOwnership(
        options.ownership ?? TEXTURE_OWNERSHIP.EXTERNAL,
      )

      if (this.textures.has(id) || this.fbos.has(id)) {
        if (this.getTextureOwnership(id) === TEXTURE_OWNERSHIP.OWNED) {
          // Route through the adapter's destroyTexture so a failed release is
          // remembered in _pendingTextureCleanup for destroy() to retry; calling
          // the core method directly dropped the marker and leaked the handle.
          this.destroyTexture(id)
        } else {
          this._removeNonOwningRecord(id)
        }
      }

      this.textures.set(id, {
        format: record.format,
        glFormat: record.glFormat ?? null,
        handle: record.handle,
        height: record.height,
        width: record.width,
      })
      this.textureOwnership.set(id, ownership)
      if (options.kind === undefined) this.textureKinds.delete(id)
      else this.textureKinds.set(id, options.kind)
      return record.handle
    }

    destroyTexture(id) {
      try {
        const ownership = this.getTextureOwnership(id)
        if (ownership === TEXTURE_OWNERSHIP.EXTERNAL || ownership === TEXTURE_OWNERSHIP.DEFAULT) {
          this._removeNonOwningRecord(id)
        } else {
          super.destroyTexture(id)
        }
      } catch (error) {
        this._pendingTextureCleanup.add(id)
        throw error
      }
      // The base destroyTexture deletes the MRT framebuffers it tracked, so
      // mirror its bookkeeping here: a tracked set whose framebuffer is gone
      // would otherwise shadow the key heuristic for a later reuse of the id.
      this._pruneInvalidatedMRTTracking()
      this._pendingTextureCleanup.delete(id)
      this.textureOwnership.delete(id)
      this.textureKinds.delete(id)
    }

    _pruneInvalidatedMRTTracking() {
      if (!this._mrtAttachments || this._mrtAttachments.size === 0) return
      for (const fboId of [...this._mrtAttachments.keys()]) {
        if (!this.fbos.has(fboId)) this._mrtAttachments.delete(fboId)
      }
    }

    moveTexture(oldId, newId) {
      if (!oldId || !newId || oldId === newId) return false
      if (!this.textures.has(oldId)) return false
      const moved = typeof super.moveTexture === 'function'
        ? super.moveTexture(oldId, newId)
        : (() => {
            const record = this.textures.get(oldId)
            if (!record) return false
            // Mirror the base contract: release the record under the
            // destination id first. Overwriting it in place would orphan its
            // framebuffer and leave its ownership and kind attached to this id.
            if (this.textures.has(newId) || this.fbos?.has(newId)) {
              this.destroyTexture(newId)
            }
            this.textures.delete(oldId)
            this.textures.set(newId, record)
            if (this.fbos?.has(oldId)) {
              const fbo = this.fbos.get(oldId)
              this.fbos.delete(oldId)
              this.fbos.set(newId, fbo)
            }
            return true
          })()
      if (moved === false) return false
      // The base moveTexture deletes the MRT framebuffers of the old id through
      // _invalidateMRTFBOs and drops their exact metadata, so prune the adapter's
      // tracked handle sets too. A survivor would shadow createMRTFBO's recording
      // of the rebuilt FBO and let the '_'-segment heuristic delete it.
      this._pruneInvalidatedMRTTracking()
      if (this.textureOwnership.has(oldId)) {
        const ownership = this.textureOwnership.get(oldId)
        this.textureOwnership.delete(oldId)
        this.textureOwnership.set(newId, ownership)
      }
      if (this.textureKinds.has(oldId)) {
        const kind = this.textureKinds.get(oldId)
        this.textureKinds.delete(oldId)
        this.textureKinds.set(newId, kind)
      }
      if (this._pendingTextureCleanup.has(oldId)) {
        this._pendingTextureCleanup.delete(oldId)
        this._pendingTextureCleanup.add(newId)
      }
      if (this.presentedTextureId === oldId) {
        this.presentedTextureId = newId
      }
      return true
    }

    createMRTFBO(id, textures, attachmentIds = null) {
      // Forward the exact attachment IDs to the base class. Dropping them
      // leaves `mrtAttachesTexture` with only its '_'-delimited key heuristic,
      // so a pass named `img_step_1` collides with an unrelated texture id
      // `step_1` and the base class deletes the wrong MRT framebuffer.
      //
      // The caller's list is not the attached list: `executePass` pushes every
      // resolved output id into `resolvedOutputIds` but only attaches the ones
      // that resolve to a live texture record. Recording an id that was never
      // attached makes `_invalidateMRTFBOs` read the later release of that
      // unrelated texture as an attachment change and delete a live framebuffer.
      let exactIds = attachmentIds
      if (Array.isArray(attachmentIds) && attachmentIds.length > 0) {
        const attachedIds = attachmentIds.filter((texId) => this.textures.has(texId))
        // Keep the caller's list when nothing resolves, so a caller passing raw
        // handles still gets the metadata it asked for.
        if (attachedIds.length > 0) exactIds = attachedIds
      }
      // Snapshot before delegating: the base class records the ids only when the
      // key has no metadata yet, so a pre-existing set means this call returns a
      // cached framebuffer instead of a new one.
      const recorded = this.mrtAttachments?.get(id) ?? null
      const fbo = super.createMRTFBO(id, textures, exactIds)
      if (fbo) {
        // A cached re-entry returns the framebuffer without re-attaching, so the
        // caller's list is not the attachment list. Drop only the ids it names
        // that no longer resolve to a texture record, those being provably
        // absent, and never shrink the record to nothing: an emptied set answers
        // false for every id, which is how a framebuffer built from raw handles
        // would escape `_invalidateMRTFBOs`.
        if (recorded && Array.isArray(attachmentIds)) {
          const narrowed = new Set(recorded)
          for (const texId of attachmentIds) {
            if (!this.textures.has(texId)) narrowed.delete(texId)
          }
          if (narrowed.size > 0 && narrowed.size < recorded.size) {
            this.mrtAttachments.set(id, narrowed)
          }
        }
        // Re-entry returns the cached framebuffer without touching its
        // attachments, so memorize only when absent: an empty re-entry list
        // must not replace the recorded handle set. Prefer the exact IDs,
        // resolving them to handles, so the tracked set matches what the base
        // metadata says is attached rather than the raw handle array.
        const tracked = Array.isArray(exactIds) && exactIds.length > 0
          ? exactIds.map((texId) => this.textures.get(texId)?.handle)
          : Array.isArray(textures) ? textures : null
        if (!this._mrtAttachments.has(id) && tracked && tracked.length > 0 &&
            tracked.every((handle) => handle !== undefined)) {
          this._mrtAttachments.set(id, new Set(tracked))
        }
      }
      return fbo
    }

    _removeNonOwningRecord(id) {
      const record = this.textures.get(id)
      const texHandle = record?.handle
      const directFbo = this.fbos.get(id)
      if (directFbo && this.gl) {
        this.releaseDepthBuffer?.(directFbo)
        this.gl.deleteFramebuffer(directFbo)
      }
      this.fbos.delete(id)
      // The adapter releases these framebuffers itself instead of going through
      // the core destroyTexture, which is what normally drops the core's exact
      // attachment metadata. A survivor would outlive its framebuffer and take
      // precedence over the `mrt_` key heuristic, so a rebuilt FBO under the
      // same key would still report the old ids as attached.
      this.mrtAttachments?.delete(id)

      for (const fboId of [...this.fbos.keys()]) {
        if (typeof fboId !== 'string' || !fboId.startsWith('mrt_')) continue
        const tracked = this._mrtAttachments.get(fboId)
        const matches = tracked
          ? (texHandle !== undefined && tracked.has(texHandle))
          : mrtKeyReferencesTextureId(fboId, id)
        if (!matches) continue
        const fbo = this.fbos.get(fboId)
        if (fbo && this.gl) {
          this.releaseDepthBuffer?.(fbo)
          this.gl.deleteFramebuffer(fbo)
        }
        this.fbos.delete(fboId)
        this._mrtAttachments.delete(fboId)
        this.mrtAttachments?.delete(fboId)
      }
      this.textures.delete(id)
    }

    _runAdapterCleanup(gl) {
      const failures = []
      const restoreGl = this.gl === null
      if (restoreGl) this.gl = gl
      try {
        for (const id of [...this._pendingTextureCleanup]) {
          try {
            this.destroyTexture(id)
          } catch (error) {
            failures.push(error)
          }
        }

        if (this._fullscreenBuffer) {
          try {
            gl.deleteBuffer(this._fullscreenBuffer)
            this._fullscreenBuffer = null
          } catch (error) {
            failures.push(error)
          }
        }

        if (!this._defaultTextureReleased && this.defaultTexture) {
          try {
            gl.deleteTexture(this.defaultTexture)
            this._defaultTextureReleased = true
            this.defaultTexture = null
          } catch (error) {
            failures.push(error)
          }
        }

        failures.push(...this._releaseUniformBlockBuffers(this._uniformBlockBuffers, gl))
      } finally {
        if (restoreGl) this.gl = null
      }
      return failures
    }

    destroy(options = {}) {
      if (this._destroyed) {
        if (!this._retryGl) return
        const retryFailures = this._runAdapterCleanup(this._retryGl)
        if (retryFailures.length === 0) {
          this._retryGl = null
          return
        }
        throw new AggregateError(retryFailures, 'Cables backend cleanup failed')
      }
      if (!this.gl) return
      const gl = this.gl

      const adapterCleanupFailures = this._runAdapterCleanup(gl)

      let superError
      let superFailed = false
      this._inDestroy = true
      try {
        super.destroy(options)
      } catch (error) {
        superFailed = true
        superError = error
      } finally {
        this._inDestroy = false
      }

      if (!superFailed) {
        this._mrtAttachments.clear()
        for (const id of [...this.textureOwnership.keys()]) {
          if (!this._pendingTextureCleanup.has(id)) this.textureOwnership.delete(id)
        }
        for (const id of [...this.textureKinds.keys()]) {
          if (!this._pendingTextureCleanup.has(id)) this.textureKinds.delete(id)
        }
        this.presentedTextureId = undefined
        this._destroyed = true
        this._retryGl = adapterCleanupFailures.length > 0 ? gl : null
      }

      if (adapterCleanupFailures.length > 0 || superFailed) {
        if (adapterCleanupFailures.length === 0) throw superError
        const failures = superFailed
          ? [...adapterCleanupFailures, superError]
          : adapterCleanupFailures
        throw new AggregateError(failures, 'Cables backend cleanup failed')
      }
    }
  }
}

export const CablesWebGL2Backend = createCablesWebGL2BackendClass(WebGL2Backend)
