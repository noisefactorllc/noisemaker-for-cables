import { bindExternalTexture } from '../backend/external-texture.js'
import { createOutputCopier } from '../backend/output-copy.js'
import { capabilityCodeFor, inspectCapabilities } from '../runtime/capabilities.js'
import { prepareNoisemakerGLState, withGLState } from '../runtime/gl-state.js'
import { ControllerError, isControllerError, toControllerError } from './errors.js'

const SKIPPED = Object.freeze({ executed: false })
const CAPABILITY_CAUSE_CODES = new Set([
  'ERR_ACTIVE_HOST_TRANSFORM_FEEDBACK',
  'ERR_UNIFORM_BLOCK_TOO_LARGE',
  'ERR_UNSUPPORTED_CGL_CACHE_SHAPE',
])

function isPromiseLike(value) {
  return value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof value.then === 'function'
}

function destroyCGLTexture(texture) {
  if (!texture) return
  if (typeof texture.delete === 'function') texture.delete()
  else if (typeof texture.dispose === 'function') texture.dispose()
  else if (typeof texture.destroy === 'function') texture.destroy()
}

function copySize(size) {
  return size ? { ...size } : null
}

function isUsableDimension(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1
}

function clampDimension(value, maximum) {
  const numeric = Number(value)
  const integer = Number.isFinite(numeric) ? Math.floor(numeric) : 1
  // A sub-pixel device maximum floors to 0, which would hand the atlas
  // allocators a 0x0 request and throw. Never clamp below one pixel.
  return Math.min(Math.max(1, maximum), Math.max(1, integer))
}

function isDegenerateResize(size) {
  if (!size || typeof size !== 'object') return false
  const provided = [size.width, size.height].filter((value) => value !== undefined)
  return provided.length === 2 && provided.every((value) => !isUsableDimension(value))
}

function normalizeRequestedSize(size, fallback) {
  if (size === undefined) return copySize(fallback)
  if (!size || typeof size !== 'object') throw new TypeError('size must be an object')
  const mode = size.mode ?? 'canvas'
  if (mode !== 'canvas' && mode !== 'manual') {
    throw new TypeError("size.mode must be 'canvas' or 'manual'")
  }
  return {
    height: size.height,
    mode,
    width: size.width,
  }
}

function assertDsl(dsl) {
  if (typeof dsl !== 'string') throw new TypeError('dsl must be a string')
}

function capabilityError(capability, message, details = {}) {
  const cause = new Error(message)
  cause.code = details.capabilityCode ??
    capabilityCodeFor(capability) ??
    `ERR_CAPABILITY_${capability.toUpperCase()}`
  cause.capability = capability
  return new ControllerError('ERR_CAPABILITY', 'capability', message, {
    ...details,
    capability,
    capabilityCode: cause.code,
    cause,
  })
}

// `error.code` is a foreign value: a symbol, an object whose `toString`
// throws, or a revoked proxy. Interpolating or stringifying it here would
// raise from inside the error path and reject the build promise instead of
// publishing a state, so the code is only consulted when it can be read as a
// string. Anything else simply is not a capability identity.
function capabilityCodeOf(error) {
  try {
    const code = error?.code
    if (typeof code === 'string') return code
    if (code === null || code === undefined || typeof code === 'symbol') return undefined
    return String(code)
  } catch {
    return undefined
  }
}

function safeProperty(source, key) {
  try {
    return source?.[key]
  } catch {
    return undefined
  }
}

function controllerError(phase, error, details = {}) {
  if (isControllerError(error)) return error
  const code = capabilityCodeOf(error)
  if (CAPABILITY_CAUSE_CODES.has(code) || code?.startsWith('ERR_CAPABILITY_')) {
    return toControllerError('capability', error, {
      ...details,
      capability: safeProperty(error, 'capability'),
      capabilityCode: code,
    })
  }
  return toControllerError(phase, error, details)
}

const DEFAULT_CAMERA_FIELD_RANGES = Object.freeze({
  far: [1e-4, 1e4],
  fov: [1, 179],
  height: [0.01, 100],
  near: [1e-4, 1e4],
  pos: [-100, 100],
  target: [-100, 100],
  up: [-1, 1],
})

function packedUniformLayoutSize(layout) {
  if (layout && !Array.isArray(layout) && layout.type === 'byte' && Array.isArray(layout.layout)) {
    let totalSize = 0
    if (Number.isFinite(layout.layout.structSize) && layout.layout.structSize > 0) {
      totalSize = Math.max(totalSize, layout.layout.structSize)
    }
    if (Number.isFinite(layout.structSize) && layout.structSize > 0) {
      totalSize = Math.max(totalSize, layout.structSize)
    }
    for (const entry of layout.layout) {
      if (!entry || typeof entry !== 'object') continue
      const offset = Number(entry.offset)
      const size = Number(entry.size)
      if (!Number.isFinite(offset) || !Number.isFinite(size) || offset < 0 || size < 0) continue
      totalSize = Math.max(totalSize, offset + size)
    }
    return totalSize > 0 ? Math.ceil(totalSize / 16) * 16 : 0
  }
  const entries = Array.isArray(layout) ? layout : Object.values(layout ?? {})
  if (entries.length === 0) return 0
  let maximumSlot = -1
  for (const entry of entries) {
    const slot = Number(entry?.slot)
    if (Number.isFinite(slot)) maximumSlot = Math.max(maximumSlot, Math.floor(slot))
  }
  return maximumSlot < 0 ? 0 : (maximumSlot + 1) * 16
}

function evaluateProgramCameraForCandidate(candidate, normalizedTime) {
  const programCamera = candidate.graph?.camera
  const pipeline = candidate.pipeline
  const camera = pipeline?.viewContext?.camera
  if (!programCamera || !camera || typeof camera.set !== 'function') return null
  const bound = Array.isArray(programCamera.bound) ? programCamera.bound : []
  const pending = candidate.cameraLiteralPending
  if (bound.length === 0 && !pending) return null

  const fieldSpecs = candidate.engine?.CAMERA_FIELDS
  const updates = {}
  for (const [name, value] of Object.entries(pending ?? {})) {
    updates[name] = value
  }
  for (const name of bound) {
    const range = fieldSpecs?.[name]?.range ?? DEFAULT_CAMERA_FIELD_RANGES[name]
    const paramSpec = Array.isArray(range) ? { max: range[1], min: range[0] } : undefined
    const raw = programCamera.fields?.[name]
    updates[name] = typeof pipeline.resolveUniformValue === 'function'
      ? pipeline.resolveUniformValue(raw, normalizedTime, paramSpec)
      : raw
  }

  try {
    camera.set(updates)
  } catch (error) {
    const refusal = new RangeError(
      `The program camera at time ${normalizedTime} is refused: ${error.message}`,
    )
    refusal.code = 'ERR_CAMERA_REFUSED'
    refusal.time = normalizedTime
    return refusal
  }
  candidate.cameraLiteralPending = null
  return null
}

function commitProgramCameraForCandidate(candidate, normalizedTime) {
  const programCamera = candidate.graph?.camera
  const camera = candidate.pipeline?.viewContext?.camera
  candidate.cameraLiteralPending = null
  if (!programCamera || !camera || typeof camera.set !== 'function') return null
  const bound = Array.isArray(programCamera.bound) ? programCamera.bound : []
  const literal = {}
  for (const [name, value] of Object.entries(programCamera.fields ?? {})) {
    if (!bound.includes(name)) literal[name] = value
  }
  candidate.cameraLiteralPending = literal
  return evaluateProgramCameraForCandidate(candidate, normalizedTime)
}

// WebGL2 blends into 8-bit and 16-bit float color attachments without an
// extension; only a 32-bit float attachment needs EXT_float_blend.
const FLOAT32_FORMAT = /^(?:r|rg|rgb|rgba)32f(?:loat)?$/i

function textureFormat(graph, textureId) {
  const textures = graph?.textures
  const spec = textures instanceof Map ? textures.get(textureId) : textures?.[textureId]
  return typeof spec?.format === 'string' ? spec.format : undefined
}

// A blended pass needs float blending when one of its outputs is a 32-bit float
// texture, or when the graph does not record an output's format.
function passNeedsFloatBlend(graph, pass) {
  if (!pass?.blend) return false
  const outputs = Object.values(pass.outputs ?? {})
  if (outputs.length === 0) return true
  return outputs.some((textureId) => {
    const format = textureFormat(graph, textureId)
    return format === undefined || FLOAT32_FORMAT.test(format)
  })
}

function graphCapabilityRequirements(graph) {
  let maxDrawBuffers = 1
  let maxTextureUnits = 1
  let maxUniformBlockBytes = 0
  let needsFloatBlend = false
  for (const authored of graph?.passes ?? []) {
    // WebGL2 renders storage textures as color outputs alongside explicit outputs.
    const pass = authored?.storageTextures
      ? { ...authored, outputs: { ...authored.storageTextures, ...authored.outputs } }
      : authored
    const outputCount = Object.keys(pass?.outputs ?? {}).length
    const declaredDrawBuffers = Number(pass?.drawBuffers)
    maxDrawBuffers = Math.max(
      maxDrawBuffers,
      outputCount,
      Number.isFinite(declaredDrawBuffers) ? declaredDrawBuffers : 0,
    )
    maxTextureUnits = Math.max(maxTextureUnits, Object.keys(pass?.inputs ?? {}).length)
    needsFloatBlend ||= passNeedsFloatBlend(graph, pass)
  }

  const programs = graph?.programs instanceof Map
    ? graph.programs.values()
    : Object.values(graph?.programs ?? {})
  for (const spec of programs) {
    maxUniformBlockBytes = Math.max(
      maxUniformBlockBytes,
      packedUniformLayoutSize(spec?.uniformLayout),
    )
  }
  // The core's createMRTFBO attaches one texture per simultaneous output at
  // COLOR_ATTACHMENT0..N-1, so a pass needing N draw buffers also needs N
  // attachable color attachments. MAX_DRAW_BUFFERS and MAX_COLOR_ATTACHMENTS
  // are independent limits in WebGL2 (each with a spec minimum of 4), and an
  // attachment shortfall fails open there: the incomplete MRT framebuffer is
  // only reported on the console while every draw into it is dropped.
  return {
    maxColorAttachments: maxDrawBuffers,
    maxDrawBuffers,
    maxTextureUnits,
    maxUniformBlockBytes,
    needsFloatBlend,
  }
}

function finiteMinimum(...values) {
  const finite = values.filter((value) => Number.isFinite(value))
  return finite.length > 0 ? Math.min(...finite) : undefined
}

function assertCandidateCapabilities(candidate) {
  const backendCapabilities = candidate.backend.capabilities ?? {}
  const publicCapabilities = candidate.capabilityReport
  const extensions = publicCapabilities.extensions ?? {}
  const limits = publicCapabilities.limits ?? {}
  const required = graphCapabilityRequirements(candidate.graph)
  const fail = (capability, actual, needed, message) => {
    throw capabilityError(capability, message, {
      actual,
      generation: candidate.generation,
      required: needed,
    })
  }

  const maxDrawBuffers = finiteMinimum(
    limits.maxDrawBuffers,
    backendCapabilities.maxDrawBuffers,
  )
  if (
    !Number.isFinite(maxDrawBuffers) ||
    maxDrawBuffers < required.maxDrawBuffers
  ) {
    fail(
      'maxDrawBuffers',
      maxDrawBuffers,
      required.maxDrawBuffers,
      `Program requires ${required.maxDrawBuffers} simultaneous draw buffers`,
    )
  }
  const maxColorAttachments = finiteMinimum(
    limits.maxColorAttachments,
    backendCapabilities.maxColorAttachments,
  )
  if (
    !Number.isFinite(maxColorAttachments) ||
    maxColorAttachments < required.maxColorAttachments
  ) {
    fail(
      'maxColorAttachments',
      maxColorAttachments,
      required.maxColorAttachments,
      `Program requires ${required.maxColorAttachments} simultaneous color attachments`,
    )
  }
  const maxTextureUnits = finiteMinimum(
    limits.maxTextureUnits,
    candidate.backend.maxTextureUnits,
  )
  if (
    !Number.isFinite(maxTextureUnits) ||
    maxTextureUnits < required.maxTextureUnits
  ) {
    fail(
      'maxTextureUnits',
      maxTextureUnits,
      required.maxTextureUnits,
      `Program requires ${required.maxTextureUnits} texture units`,
    )
  }
  const floatBlend = extensions.floatBlend === true && backendCapabilities.floatBlend === true
  if (required.needsFloatBlend && !floatBlend) {
    fail('floatBlend', floatBlend, true, 'Program requires float render-target blending')
  }
  if (
    required.maxUniformBlockBytes > 0 &&
    (!Number.isFinite(limits.maxUniformBlockSize) ||
      limits.maxUniformBlockSize < required.maxUniformBlockBytes)
  ) {
    fail(
      'maxUniformBlockSize',
      limits.maxUniformBlockSize,
      required.maxUniformBlockBytes,
      `Program requires a ${required.maxUniformBlockBytes}-byte uniform block`,
    )
  }
  if (
    required.maxUniformBlockBytes > 0 &&
    (!Number.isFinite(limits.maxUniformBufferBindings) ||
      limits.maxUniformBufferBindings < 1)
  ) {
    fail(
      'maxUniformBufferBindings',
      limits.maxUniformBufferBindings,
      1,
      'Program requires at least one uniform-buffer binding',
    )
  }
}

function assertCompleteCatalogCapabilities(report) {
  if (!report || typeof report !== 'object') {
    throw new TypeError('capabilityInspector must return a capability report')
  }
  if (report.supported === true) return report

  const failure = report.failures?.[0]
  if (failure) {
    throw capabilityError(failure.capability, failure.message, {
      actual: failure.actual,
      capabilityCode: failure.capabilityCode,
      required: failure.required,
    })
  }

  throw capabilityError(
    'unknown',
    report.issues?.[0] ?? 'Complete-catalog capabilities are unavailable',
    { actual: report.supported, required: true },
  )
}

function cancelPipelineAsyncWork(pipeline) {
  const timers = pipeline?._asyncDebounceTimers
  if (!timers || typeof timers.values !== 'function') return
  for (const timer of timers.values()) clearTimeout(timer)
  if (typeof timers.clear === 'function') timers.clear()
}

function collectGraphStateKeys(graph) {
  const keys = new Set()
  for (const step of Object.values(graph?.stepStateKeys ?? {})) {
    for (const key of Object.values(step?.state ?? {})) {
      if (typeof key === 'string') keys.add(key)
    }
  }
  for (const element of Object.values(graph?.elementKeys ?? {})) {
    for (const key of Object.values(element?.state ?? {})) {
      if (typeof key === 'string') keys.add(key)
    }
  }
  for (const step of graph?.mediaSteps ?? []) {
    if (typeof step?.textureId === 'string') keys.add(step.textureId)
  }
  return keys
}

function resolveGlobalSurfaceName(pipeline, key) {
  return typeof pipeline?.parseGlobalName === 'function'
    ? pipeline.parseGlobalName(key)
    : key.slice('global_'.length)
}

function isOwnedOrUnmarkedTexture(backend, texId) {
  const ownership = backend?.textureOwnership?.get?.(texId)
  return ownership !== 'external' && ownership !== 'default'
}

function copyTextureAcrossBackends(fromBackend, srcId, toBackend, dstId) {
  if (typeof toBackend?.copyTexture !== 'function') return false
  if (!isOwnedOrUnmarkedTexture(fromBackend, srcId) || !isOwnedOrUnmarkedTexture(toBackend, dstId)) {
    return false
  }
  const srcRecord = fromBackend.textures?.get?.(srcId)
  const dstRecord = toBackend.textures?.get?.(dstId)
  if (!srcRecord || !dstRecord) return false
  if (
    srcRecord.format !== dstRecord.format ||
    srcRecord.depth > 1 ||
    dstRecord.depth > 1 ||
    srcRecord.is3D ||
    dstRecord.is3D
  ) {
    return false
  }
  if (srcRecord.handle !== undefined && srcRecord.handle === dstRecord.handle) return true
  let tempId = `__cables_state_src_${srcId}`
  while (toBackend.textures.has(tempId)) tempId += '_'
  toBackend.textures.set(tempId, srcRecord)
  try {
    toBackend.copyTexture(tempId, dstId)
    return true
  } finally {
    toBackend.textures.delete(tempId)
  }
}

function detachBackendTextureHandle(backend, texId, handle) {
  backend.textures.delete(texId)
  backend.textureOwnership?.delete?.(texId)
  backend.textureKinds?.delete?.(texId)
  backend._pendingTextureCleanup?.delete?.(texId)
  if (backend.presentedTextureId === texId) backend.presentedTextureId = undefined
  if (handle === undefined || handle === null) return
  for (const [otherId, otherRecord] of [...backend.textures.entries()]) {
    if (otherRecord?.handle !== handle) continue
    backend.textures.delete(otherId)
    backend.textureOwnership?.delete?.(otherId)
    backend.textureKinds?.delete?.(otherId)
    backend._pendingTextureCleanup?.delete?.(otherId)
    if (backend.presentedTextureId === otherId) backend.presentedTextureId = undefined
  }
}

function transferBackendTexture(fromBackend, toBackend, texId) {
  if (!(fromBackend?.textures instanceof Map) || !(toBackend?.textures instanceof Map)) return false
  if (toBackend.textures.has(texId)) return false
  const record = fromBackend.textures.get(texId)
  if (!record) return false
  const ownership = fromBackend.textureOwnership?.get?.(texId)
  const kind = fromBackend.textureKinds?.get?.(texId)
  const pendingCleanup = fromBackend._pendingTextureCleanup?.has?.(texId) ?? false
  detachBackendTextureHandle(fromBackend, texId, record.handle)
  toBackend.textures.set(texId, record)
  if (toBackend.textureOwnership instanceof Map) {
    toBackend.textureOwnership.set(texId, ownership ?? 'owned')
  }
  if (kind !== undefined && toBackend.textureKinds instanceof Map) {
    toBackend.textureKinds.set(texId, kind)
  }
  if (pendingCleanup && toBackend._pendingTextureCleanup instanceof Set) {
    toBackend._pendingTextureCleanup.add(texId)
  }
  return true
}

function copySameKeyLiveState(previous, candidate) {
  if (!candidate.preserveState || !previous) return
  const prevPipeline = previous.pipeline
  const nextPipeline = candidate.pipeline
  const prevBackend = previous.backend
  const nextBackend = candidate.backend
  if (!(prevBackend?.textures instanceof Map) || !(nextBackend?.textures instanceof Map)) return

  const previousStateKeys = collectGraphStateKeys(previous.graph)
  for (const key of previousStateKeys) {
    if (key.startsWith('global_')) {
      const surfaceName = resolveGlobalSurfaceName(nextPipeline, key)
      const prevSurface = prevPipeline?.surfaces?.get?.(surfaceName)
      const nextSurface = nextPipeline?.surfaces?.get?.(surfaceName)
      if (!prevSurface?.read || !prevSurface?.write || !nextSurface?.read || !nextSurface?.write) {
        continue
      }
      copyTextureAcrossBackends(prevBackend, prevSurface.read, nextBackend, nextSurface.read)
      copyTextureAcrossBackends(prevBackend, prevSurface.write, nextBackend, nextSurface.write)
      continue
    }
    if (prevBackend.textures.has(key) && nextBackend.textures.has(key)) {
      copyTextureAcrossBackends(prevBackend, key, nextBackend, key)
    }
  }
}

function transferRenameLiveState(previous, candidate) {
  if (!candidate.preserveState || !previous) return
  const prevPipeline = previous.pipeline
  const nextPipeline = candidate.pipeline
  const prevBackend = previous.backend
  const nextBackend = candidate.backend
  if (!prevPipeline || !nextPipeline) return

  if ('previousStepStateKeys' in nextPipeline || previous.graph?.stepStateKeys) {
    nextPipeline.previousStepStateKeys = previous.graph?.stepStateKeys ?? null
  }
  if (!(prevBackend?.textures instanceof Map) || !(nextBackend?.textures instanceof Map)) return
  if (typeof nextPipeline.isRenameOf !== 'function') return

  const currentKeys = Object.values(candidate.graph?.elementKeys ?? {})
    .flatMap((element) => Object.values(element?.state ?? {}))
  if (currentKeys.length === 0) return

  const previousStateKeys = collectGraphStateKeys(previous.graph)
  for (const key of previousStateKeys) {
    if (!currentKeys.some((target) => nextPipeline.isRenameOf(key, target))) continue

    if (key.startsWith('global_')) {
      const surfaceName = resolveGlobalSurfaceName(nextPipeline, key)
      if (!surfaceName || nextPipeline.surfaces?.has?.(surfaceName)) continue
      const prevSurface = prevPipeline.surfaces?.get?.(surfaceName)
      if (!prevSurface?.read || !prevSurface?.write) continue
      if (
        nextBackend.textures.has(prevSurface.read) ||
        nextBackend.textures.has(prevSurface.write) ||
        !prevBackend.textures.has(prevSurface.read) ||
        !prevBackend.textures.has(prevSurface.write)
      ) {
        continue
      }
      transferBackendTexture(prevBackend, nextBackend, prevSurface.read)
      transferBackendTexture(prevBackend, nextBackend, prevSurface.write)
      nextPipeline.surfaces?.set?.(surfaceName, { ...prevSurface })
      continue
    }

    if (nextBackend.textures.has(key) || !prevBackend.textures.has(key)) continue
    if (transferBackendTexture(prevBackend, nextBackend, key)) {
      if (!(nextPipeline._renameStateTextureIds instanceof Set)) {
        nextPipeline._renameStateTextureIds = new Set()
      }
      nextPipeline._renameStateTextureIds.add(key)
    }
  }
}

async function defaultEngineLoader() {
  const engine = await import('../runtime/engine.js')
  return engine.loadEngine()
}

async function defaultBackendFactory(options) {
  const backend = await import('../backend/cables-webgl2-backend.js')
  return new backend.CablesWebGL2Backend(options.cgl, options.canvas)
}

export function createProgramController({
  CGL = globalThis.CGL,
  audioState = null,
  backendFactory,
  bindInputTexture = bindExternalTexture,
  capabilityInspector = inspectCapabilities,
  canvas,
  cgl,
  createOutputTexture,
  destroyOutputTexture = destroyCGLTexture,
  engineLoader = defaultEngineLoader,
  midiState = null,
  onStateChange,
  outputCopierFactory = createOutputCopier,
  prepareGLState = prepareNoisemakerGLState,
  stateGuard = withGLState,
} = {}) {
  if (cgl === null || typeof cgl !== 'object' || !cgl.gl) {
    throw new TypeError('cgl.gl is required')
  }
  if (typeof createOutputTexture !== 'function') {
    throw new TypeError('createOutputTexture must be a function')
  }
  if (typeof destroyOutputTexture !== 'function') {
    throw new TypeError('destroyOutputTexture must be a function')
  }
  if (typeof engineLoader !== 'function') throw new TypeError('engineLoader must be a function')
  if (typeof bindInputTexture !== 'function') {
    throw new TypeError('bindInputTexture must be a function')
  }
  if (typeof capabilityInspector !== 'function') {
    throw new TypeError('capabilityInspector must be a function')
  }
  if (typeof outputCopierFactory !== 'function') {
    throw new TypeError('outputCopierFactory must be a function')
  }
  if (typeof prepareGLState !== 'function') {
    throw new TypeError('prepareGLState must be a function')
  }
  if (typeof stateGuard !== 'function') throw new TypeError('stateGuard must be a function')
  if (audioState !== null && typeof audioState !== 'object') {
    throw new TypeError('audioState must be an object or null')
  }
  if (midiState !== null && typeof midiState !== 'object') {
    throw new TypeError('midiState must be an object or null')
  }

  const gl = cgl.gl
  const targetCanvas = canvas ?? cgl.canvas ?? gl.canvas
  const createBackend = backendFactory ?? defaultBackendFactory
  const initialSize = {
    height: cgl.canvasHeight ?? targetCanvas?.height,
    mode: 'canvas',
    width: cgl.canvasWidth ?? targetCanvas?.width,
  }
  const state = {
    activeDsl: null,
    activeGeneration: null,
    activeSize: null,
    build: 'idle',
    contextEpoch: 0,
    desiredDsl: null,
    error: null,
    generation: 0,
    lifecycle: 'active',
    ready: false,
    requestedSize: initialSize,
    texture: null,
  }

  let activeCandidate = null
  let currentAudioState = audioState
  let currentInputTexture = null
  let currentMidiState = midiState
  let desiredChangedWhileContextLost = false
  let disposalPromise = null
  let gpuTail = Promise.resolve()
  let lastGoodDsl = null
  let lastNormalizedTime = null
  let outputCopier = null
  let recoveryRequired = false
  let renderTail = Promise.resolve()
  const inFlightCandidates = new Set()
  const pendingCleanupCandidates = new Set()
  let pendingCleanupCopier = null
  let pendingCleanupCopierBackend = null

  function snapshot() {
    return {
      ...state,
      activeSize: copySize(state.activeSize),
      requestedSize: copySize(state.requestedSize),
    }
  }

  function notifyObserver(value) {
    if (typeof onStateChange !== 'function') return
    try {
      const result = onStateChange(value)
      if (isPromiseLike(result)) result.catch(() => {})
    } catch {
      // Observer failures do not affect the controller transaction.
    }
  }

  function publish(patch = {}) {
    Object.assign(state, patch)
    const value = snapshot()
    notifyObserver(value)
    return value
  }

  function enqueue(operation) {
    const job = gpuTail.then(operation, operation)
    gpuTail = job.catch(() => {})
    return job
  }

  function guardedNow(backend, operation) {
    const maxTextureUnits = backend?.maxTextureUnits
    const options = { CGL, maxTextureUnits }
    return stateGuard(gl, cgl, () => {
      prepareGLState(gl, { maxTextureUnits })
      const result = operation()
      if (isPromiseLike(result)) {
        throw new TypeError('GL guard callbacks must be synchronous')
      }
      return result
    }, options)
  }

  function enqueueGuarded(epoch, backend, operation, isValid = () => (
    state.lifecycle === 'active' && state.contextEpoch === epoch
  )) {
    return enqueue(() => {
      if (!isValid()) return SKIPPED
      return { executed: true, value: guardedNow(backend, operation) }
    })
  }

  function isCurrent(generation, epoch) {
    return state.lifecycle === 'active' &&
      state.generation === generation &&
      state.contextEpoch === epoch
  }

  function isCurrentCandidate(candidate) {
    return !candidate.disposed &&
      isCurrent(candidate.generation, candidate.epoch)
  }

  function attachInputStates(pipeline) {
    pipeline.setMidiState(currentMidiState)
    pipeline.setAudioState(currentAudioState)
  }

  function setExternalInputState(kind, value) {
    if (state.lifecycle === 'disposed') return snapshot()
    const normalized = value ?? null
    if (normalized !== null && typeof normalized !== 'object') {
      throw new TypeError(`${kind}State must be an object or null`)
    }
    if (kind === 'midi') currentMidiState = normalized
    else currentAudioState = normalized

    const candidates = new Set(inFlightCandidates)
    if (activeCandidate) candidates.add(activeCandidate)
    for (const candidate of candidates) {
      if (candidate.disposed) continue
      if (kind === 'midi') candidate.pipeline.setMidiState(normalized)
      else candidate.pipeline.setAudioState(normalized)
    }
    return snapshot()
  }

  function ensureOutputCopier() {
    outputCopier ||= outputCopierFactory({
      createTexture: createOutputTexture,
      destroyTexture: destroyOutputTexture,
      gl,
    })
    return outputCopier
  }

  function resolveSize(requested, backend, capabilityReport) {
    const canvasWidth = cgl.canvasWidth ?? targetCanvas?.width ?? gl.drawingBufferWidth
    const canvasHeight = cgl.canvasHeight ?? targetCanvas?.height ?? gl.drawingBufferHeight
    const rawWidth = requested?.width ?? canvasWidth
    const rawHeight = requested?.height ?? canvasHeight
    const capabilityMaximum = finiteMinimum(
      capabilityReport?.limits?.maxTextureSize,
      backend?.capabilities?.maxTextureSize,
    )
    const flooredMaximum = Math.floor(Number(capabilityMaximum))
    // Floor before the positivity check: a sub-pixel maximum floors to 0, and
    // treating it as a real limit would clamp the canvas to 1x1 instead of
    // leaving the requested size alone the way 0/-1/NaN maximums do.
    const maximum = Number.isFinite(flooredMaximum) && flooredMaximum > 0
      ? flooredMaximum
      : Number.MAX_SAFE_INTEGER
    return {
      height: clampDimension(rawHeight, maximum),
      width: clampDimension(rawWidth, maximum),
    }
  }

  function disposeCandidateResources(candidate) {
    if (candidate.pipeline && !candidate.pipelineDisposeAttempted) {
      candidate.pipelineDisposeAttempted = true
      candidate.pipeline.dispose()
      return
    }
    candidate.backend.destroy()
  }

  async function disposeCandidate(candidate) {
    if (!candidate || candidate.cleanupComplete) return null
    candidate.disposed = true
    inFlightCandidates.delete(candidate)
    cancelPipelineAsyncWork(candidate.pipeline)
    if (state.contextEpoch !== candidate.epoch || state.lifecycle === 'context-lost') {
      candidate.cleanupComplete = true
      pendingCleanupCandidates.delete(candidate)
      return null
    }
    try {
      const result = await enqueueGuarded(
        candidate.epoch,
        candidate.backend,
        () => disposeCandidateResources(candidate),
        () => state.contextEpoch === candidate.epoch &&
          state.lifecycle !== 'context-lost' &&
          !candidate.cleanupComplete,
      )
      if (result.executed) {
        candidate.cleanupComplete = true
        pendingCleanupCandidates.delete(candidate)
      }
      return null
    } catch (error) {
      pendingCleanupCandidates.add(candidate)
      return toControllerError('dispose', error, { generation: candidate.generation })
    }
  }

  function publishCandidateCleanupFailure(candidate, error) {
    if (
      !error ||
      state.contextEpoch !== candidate.epoch ||
      state.lifecycle === 'context-lost'
    ) return
    publish({
      error,
      ready: state.lifecycle === 'active' && Boolean(activeCandidate) && !recoveryRequired,
    })
  }

  function handleDelayedMutationFailure(candidate, error) {
    if (activeCandidate !== candidate || candidate.disposed) return
    recoveryRequired = true
    publish({
      error: toControllerError('initialize', error, { generation: candidate.generation }),
      ready: false,
    })
  }

  function routeDelayedTextureUploads(candidate) {
    const backend = candidate.backend
    if (typeof backend.updateTextureFromSource !== 'function') return
    const updateTextureFromSource = backend.updateTextureFromSource.bind(backend)
    const canMutate = () => state.lifecycle === 'active' &&
      state.contextEpoch === candidate.epoch &&
      !candidate.disposed &&
      (
        state.generation === candidate.generation ||
        (activeCandidate === candidate && !recoveryRequired)
      )
    backend.updateTextureFromSource = (...args) => {
      if (!canMutate()) return Promise.resolve(undefined)
      const job = enqueueGuarded(
        candidate.epoch,
        backend,
        () => updateTextureFromSource(...args),
        canMutate,
      )
      return job.then((result) => result.value).catch((error) => {
        handleDelayedMutationFailure(candidate, error)
        return undefined
      })
    }
  }

  async function captureGpuPromise(candidate, operation) {
    let pending
    const guarded = await enqueueGuarded(
      candidate.epoch,
      candidate.backend,
      () => { pending = operation() },
      () => isCurrentCandidate(candidate),
    )
    if (!guarded.executed) return false
    await Promise.resolve(pending)
    return isCurrentCandidate(candidate)
  }

  async function initializeCandidate(candidate, requestedSize) {
    routeDelayedTextureUploads(candidate)

    if (!await captureGpuPromise(candidate, () => candidate.backend.init())) return false

    assertCandidateCapabilities(candidate)

    candidate.pipeline.isCompiling = true
    try {
      const compiled = new Set()
      for (const pass of candidate.graph.passes ?? []) {
        if (compiled.has(pass.program)) continue
        const spec = candidate.pipeline.resolveProgramSpec(pass)
        if (!spec) {
          const error = new Error(`Program spec '${pass.program}' is unavailable`)
          error.code = 'ERR_PROGRAM_SPEC_MISSING'
          throw error
        }
        const current = await captureGpuPromise(
          candidate,
          () => candidate.backend.compileProgram(pass.program, spec),
        )
        if (!current) return false
        compiled.add(pass.program)
      }
    } finally {
      candidate.pipeline.isCompiling = false
    }

    if (!isCurrentCandidate(candidate)) return false
    candidate.size = resolveSize(
      requestedSize,
      candidate.backend,
      candidate.capabilityReport,
    )
    const prepared = await enqueueGuarded(
      candidate.epoch,
      candidate.backend,
      () => {
        candidate.pipeline.resize(candidate.size.width, candidate.size.height)
        bindInputTexture({
          backend: candidate.backend,
          graph: candidate.graph,
          pipeline: candidate.pipeline,
          texture: currentInputTexture,
        })
        const cameraRefusal = commitProgramCameraForCandidate(candidate, lastNormalizedTime ?? 0)
        if (!cameraRefusal && candidate.pipeline.viewContext && !candidate.pipeline.viewContext.held) {
          candidate.pipeline.viewContext.latch?.(
            candidate.size.width,
            candidate.size.height,
            candidate.pipeline._tileRegion,
          )
          candidate.pipeline.writeViewGlobals?.()
        }
        if (lastNormalizedTime !== null) candidate.pipeline.syncTime(lastNormalizedTime)
      },
      () => isCurrentCandidate(candidate),
    )
    return prepared.executed && isCurrentCandidate(candidate)
  }

  async function promoteCandidate(candidate) {
    let promoted = false
    let cleanupError = null
    const result = await enqueueGuarded(
      candidate.epoch,
      candidate.backend,
      () => {
        bindInputTexture({
          backend: candidate.backend,
          graph: candidate.graph,
          pipeline: candidate.pipeline,
          texture: currentInputTexture,
        })
        const copier = ensureOutputCopier()
        const texture = copier.resize(candidate.size.width, candidate.size.height)
        const previous = activeCandidate

        if (previous) copySameKeyLiveState(previous, candidate)

        activeCandidate = candidate
        candidate.promoted = true
        inFlightCandidates.delete(candidate)
        recoveryRequired = false
        Object.assign(state, {
          activeDsl: candidate.dsl,
          activeGeneration: candidate.generation,
          activeSize: candidate.size,
          build: 'idle',
          error: null,
          ready: true,
          texture,
        })
        lastGoodDsl = candidate.dsl
        promoted = true

        if (previous) {
          transferRenameLiveState(previous, candidate)
          previous.disposed = true
          cancelPipelineAsyncWork(previous.pipeline)
          try {
            disposeCandidateResources(previous)
            previous.cleanupComplete = true
            pendingCleanupCandidates.delete(previous)
          } catch (error) {
            pendingCleanupCandidates.add(previous)
            cleanupError = toControllerError('dispose', error, {
              generation: previous.generation,
            })
          }
        }
      },
      () => isCurrentCandidate(candidate),
    )

    if (!result.executed || !promoted) return false
    publish({ error: cleanupError })
    return true
  }

  async function buildGeneration(dsl, requestedSize, generation, epoch, { preserveState = false } = {}) {
    let candidate = null
    let phase = 'load'
    try {
      const engine = await engineLoader()
      if (!isCurrent(generation, epoch)) return snapshot()

      phase = 'compile'
      publish({ build: 'compiling' })
      const graph = await engine.compileProgram(dsl)
      if (!isCurrent(generation, epoch)) return snapshot()
      if (graph?._isScene) {
        const error = new Error(
          'Scene graphs (scene(...)) are not supported by the Cables program controller',
        )
        error.code = 'ERR_UNSUPPORTED_SCENE'
        throw error
      }

      phase = 'capability'
      const capabilityReport = assertCompleteCatalogCapabilities(
        capabilityInspector(cgl, { CGL }),
      )
      if (!isCurrent(generation, epoch)) return snapshot()

      phase = 'initialize'
      publish({ build: 'initializing' })
      const backend = await createBackend({ canvas: targetCanvas, cgl, engine, gl })
      candidate = {
        backend,
        cameraLiteralPending: null,
        capabilityReport,
        cleanupComplete: false,
        disposed: false,
        dsl,
        engine,
        epoch,
        generation,
        graph,
        pipeline: null,
        pipelineDisposeAttempted: false,
        preserveState,
        promoted: false,
        size: null,
      }
      inFlightCandidates.add(candidate)
      if (!isCurrent(generation, epoch)) {
        publishCandidateCleanupFailure(candidate, await disposeCandidate(candidate))
        return snapshot()
      }
      candidate.pipeline = new engine.Pipeline(graph, backend)
      attachInputStates(candidate.pipeline)

      if (!await initializeCandidate(candidate, requestedSize)) {
        publishCandidateCleanupFailure(candidate, await disposeCandidate(candidate))
        return snapshot()
      }
      if (!isCurrentCandidate(candidate)) {
        publishCandidateCleanupFailure(candidate, await disposeCandidate(candidate))
        return snapshot()
      }

      phase = 'allocation'
      if (!await promoteCandidate(candidate)) {
        publishCandidateCleanupFailure(candidate, await disposeCandidate(candidate))
      }
      return snapshot()
    } catch (error) {
      const cleanupError = candidate && !candidate.promoted
        ? await disposeCandidate(candidate)
        : null
      if (!isCurrent(generation, epoch)) {
        publishCandidateCleanupFailure(candidate, cleanupError)
        return snapshot()
      }
      const categorized = controllerError(phase, error, { generation })
      if (cleanupError) categorized.cleanupError = cleanupError
      return publish({
        build: 'idle',
        error: categorized,
        ready: Boolean(activeCandidate) && !recoveryRequired,
        texture: outputCopier?.getTexture?.() ?? state.texture,
      })
    }
  }

  function startBuild(dsl, requestedSize, generation = state.generation, options = {}) {
    const epoch = state.contextEpoch
    publish({ build: 'loading' })
    return buildGeneration(dsl, copySize(requestedSize), generation, epoch, options)
  }

  function configure({ dsl, size } = {}) {
    if (state.lifecycle === 'disposed') return Promise.resolve(snapshot())
    if (dsl !== undefined) assertDsl(dsl)
    let requestedSize = normalizeRequestedSize(size, state.requestedSize)
    // A 0x0/negative/non-finite resize is not a usable size request: keep the
    // last valid requested size, active texture and error state instead of
    // rebuilding at 1x1 or letting the atlas allocator throw RangeError.
    if (state.activeSize && isDegenerateResize(requestedSize)) {
      const previous = isUsableDimension(state.requestedSize?.width) &&
        isUsableDimension(state.requestedSize?.height)
        ? copySize(state.requestedSize)
        : copySize(state.activeSize)
      requestedSize = previous ?? requestedSize
      if (dsl === undefined) return Promise.resolve(snapshot())
    }
    state.generation += 1
    if (dsl !== undefined) {
      state.desiredDsl = dsl
      if (state.lifecycle === 'context-lost') desiredChangedWhileContextLost = true
    }
    state.requestedSize = requestedSize

    if (state.lifecycle !== 'active') return Promise.resolve(publish())
    const targetDsl = dsl ?? state.activeDsl ?? state.desiredDsl
    if (targetDsl === null) return Promise.resolve(publish({ build: 'idle' }))
    return startBuild(targetDsl, requestedSize, state.generation, { preserveState: true })
  }

  function rebuildActiveProgram() {
    if (state.lifecycle !== 'active') return Promise.resolve(snapshot())
    const dsl = state.activeDsl ?? lastGoodDsl
    if (dsl === null) return Promise.resolve(snapshot())
    state.generation += 1
    return startBuild(dsl, state.requestedSize, state.generation, { preserveState: false })
  }

  async function performRender(normalizedTime) {
    if (state.lifecycle === 'disposed') {
      return { reason: 'disposed', rendered: false, state: snapshot(), texture: null }
    }
    if (state.lifecycle !== 'active') {
      return { reason: 'context-lost', rendered: false, state: snapshot(), texture: null }
    }
    if (
      recoveryRequired &&
      state.build !== 'idle' &&
      state.generation !== activeCandidate?.generation
    ) {
      return {
        error: state.error,
        reason: 'not-ready',
        rendered: false,
        state: snapshot(),
        texture: state.texture,
      }
    }
    if (recoveryRequired) await rebuildActiveProgram()
    const candidate = activeCandidate
    const copier = outputCopier
    if (!candidate || !copier || !state.ready) {
      return {
        error: state.error,
        reason: 'not-ready',
        rendered: false,
        state: snapshot(),
        texture: state.texture,
      }
    }

    try {
      const pipeline = candidate.pipeline
      const cameraRefusal = evaluateProgramCameraForCandidate(candidate, normalizedTime)
      if (cameraRefusal) {
        const categorized = toControllerError('render', cameraRefusal, {
          generation: candidate.generation,
        })
        const nextState = activeCandidate === candidate && state.lifecycle === 'active'
          ? publish({ error: categorized })
          : snapshot()
        return {
          error: categorized,
          reason: 'render-error',
          rendered: false,
          state: nextState,
          texture: state.texture,
        }
      }
      const pacedFrame = Boolean(pipeline.usesPacedWebGPUSteps?.())
      if (pacedFrame) {
        candidate.backend.presentedTextureId = undefined
        const pending = pipeline.renderPaced(normalizedTime)
        if (pending) await pending
      }
      const rendered = await enqueueGuarded(
        candidate.epoch,
        candidate.backend,
        () => {
          if (!pacedFrame) {
            candidate.backend.presentedTextureId = undefined
            pipeline.render(normalizedTime)
          }
          const source = candidate.backend.getPresentedTextureInfo()
          return copier.copy(source)
        },
        () => state.lifecycle === 'active' &&
          state.contextEpoch === candidate.epoch &&
          activeCandidate === candidate &&
          !candidate.disposed &&
          !recoveryRequired,
      )
      if (!rendered.executed) {
        return {
          error: state.error,
          reason: state.lifecycle === 'disposed' ? 'disposed' : 'not-ready',
          rendered: false,
          state: snapshot(),
          texture: state.texture,
        }
      }
      lastNormalizedTime = normalizedTime
      const error = state.error?.phase === 'render' ? null : state.error
      const nextState = publish({ error, texture: rendered.value })
      return { error, rendered: true, state: nextState, texture: rendered.value }
    } catch (error) {
      const categorized = toControllerError('render', error, {
        generation: candidate.generation,
      })
      if (activeCandidate === candidate && state.lifecycle === 'active') {
        recoveryRequired = true
        publish({ error: categorized, ready: false })
      }
      return {
        error: categorized,
        reason: 'render-error',
        rendered: false,
        state: snapshot(),
        texture: state.texture,
      }
    }
  }

  function render(time) {
    const numericTime = Number(time)
    const normalizedTime = Number.isFinite(numericTime) ? numericTime : 0
    const job = renderTail.then(
      () => performRender(normalizedTime),
      () => performRender(normalizedTime),
    )
    renderTail = job.catch(() => {})
    return job
  }

  function setInputTexture(texture) {
    if (state.lifecycle === 'disposed') return Promise.resolve(snapshot())
    currentInputTexture = texture ?? null
    const candidate = activeCandidate
    if (state.lifecycle !== 'active' || !candidate || candidate.disposed) {
      return Promise.resolve(snapshot())
    }
    return enqueueGuarded(
      candidate.epoch,
      candidate.backend,
      () => bindInputTexture({
        backend: candidate.backend,
        graph: candidate.graph,
        pipeline: candidate.pipeline,
        texture: currentInputTexture,
      }),
      () => state.lifecycle === 'active' &&
        activeCandidate === candidate &&
        !candidate.disposed &&
        state.contextEpoch === candidate.epoch,
    ).then(() => snapshot())
  }

  function handleContextLost() {
    if (state.lifecycle !== 'active') return snapshot()
    state.generation += 1
    state.contextEpoch += 1
    state.lifecycle = 'context-lost'
    desiredChangedWhileContextLost = false
    recoveryRequired = false
    const abandonedCandidates = new Set(pendingCleanupCandidates)
    if (activeCandidate) abandonedCandidates.add(activeCandidate)
    for (const candidate of inFlightCandidates) abandonedCandidates.add(candidate)
    for (const candidate of abandonedCandidates) {
      cancelPipelineAsyncWork(candidate.pipeline)
      candidate.disposed = true
      candidate.cleanupComplete = true
    }
    inFlightCandidates.clear()
    pendingCleanupCandidates.clear()
    pendingCleanupCopier = null
    pendingCleanupCopierBackend = null
    activeCandidate = null
    outputCopier = null
    return publish({
      build: 'idle',
      error: new ControllerError(
        'ERR_CONTEXT_LOST',
        'context',
        'WebGL context was lost',
        { generation: state.generation },
      ),
      ready: false,
      texture: null,
    })
  }

  function handleContextRestored() {
    if (state.lifecycle === 'disposed' || state.lifecycle === 'active') {
      return Promise.resolve(snapshot())
    }
    state.lifecycle = 'active'
    state.generation += 1
    state.error = null
    const restoreGeneration = state.generation
    const restoreEpoch = state.contextEpoch
    const replayDsl = desiredChangedWhileContextLost ? state.desiredDsl : null
    desiredChangedWhileContextLost = false
    const restoreDsl = lastGoodDsl ?? state.desiredDsl
    if (restoreDsl === null) return Promise.resolve(publish({ build: 'idle' }))
    const restored = startBuild(restoreDsl, state.requestedSize)
    if (replayDsl === null || replayDsl === restoreDsl) return restored
    return restored.then((restoredState) => {
      if (
        state.lifecycle !== 'active' ||
        state.contextEpoch !== restoreEpoch ||
        state.generation !== restoreGeneration
      ) return restoredState
      state.generation += 1
      return startBuild(replayDsl, state.requestedSize)
    })
  }

  function dispose() {
    if (disposalPromise) return disposalPromise
    if (state.lifecycle !== 'disposed') {
      const canDeleteResources = state.lifecycle === 'active'
      const candidates = new Set(pendingCleanupCandidates)
      if (activeCandidate) candidates.add(activeCandidate)
      for (const candidate of inFlightCandidates) candidates.add(candidate)

      state.generation += 1
      state.lifecycle = 'disposed'
      recoveryRequired = false
      for (const candidate of candidates) {
        cancelPipelineAsyncWork(candidate.pipeline)
        candidate.disposed = true
        if (canDeleteResources && !candidate.cleanupComplete) {
          pendingCleanupCandidates.add(candidate)
        } else if (!canDeleteResources) {
          candidate.cleanupComplete = true
        }
      }
      if (canDeleteResources && outputCopier) {
        pendingCleanupCopier = outputCopier
        pendingCleanupCopierBackend = activeCandidate?.backend ?? candidates.values().next().value?.backend
      }
      if (!canDeleteResources) {
        pendingCleanupCandidates.clear()
        pendingCleanupCopier = null
        pendingCleanupCopierBackend = null
      }
      inFlightCandidates.clear()
      activeCandidate = null
      outputCopier = null
      publish({
        activeDsl: null,
        activeGeneration: null,
        activeSize: null,
        build: 'idle',
        ready: false,
        texture: null,
      })
    }

    if (pendingCleanupCandidates.size === 0 && !pendingCleanupCopier) {
      return Promise.resolve(snapshot())
    }

    const attempt = enqueue(() => {
      const failures = []
      for (const candidate of [...pendingCleanupCandidates]) {
        try {
          guardedNow(candidate.backend, () => {
            cancelPipelineAsyncWork(candidate.pipeline)
            disposeCandidateResources(candidate)
          })
          candidate.cleanupComplete = true
          pendingCleanupCandidates.delete(candidate)
        } catch (error) {
          failures.push(error)
        }
      }
      if (pendingCleanupCopier) {
        try {
          guardedNow(pendingCleanupCopierBackend, () => {
            pendingCleanupCopier.dispose()
          })
          pendingCleanupCopier = null
          pendingCleanupCopierBackend = null
        } catch (error) {
          failures.push(error)
        }
      }
      if (failures.length > 0) {
        publish({
          error: toControllerError(
            'dispose',
            new AggregateError(failures, 'Controller resource disposal failed'),
            { generation: state.generation },
          ),
        })
      } else if (state.error?.phase === 'dispose') {
        publish({ error: null })
      }
      return snapshot()
    }).catch((error) => publish({
      error: toControllerError('dispose', error, { generation: state.generation }),
    }))
    disposalPromise = attempt.then((value) => {
      disposalPromise = null
      return value
    })
    return disposalPromise
  }

  function moveState(fromKey, toKey) {
    const candidate = activeCandidate
    if (
      state.lifecycle !== 'active' ||
      !candidate ||
      candidate.disposed ||
      recoveryRequired ||
      typeof fromKey !== 'string' ||
      typeof toKey !== 'string' ||
      fromKey === toKey ||
      typeof candidate.pipeline?.moveState !== 'function'
    ) {
      return false
    }
    if (
      typeof candidate.pipeline.isRenameOf === 'function' &&
      !candidate.pipeline.isRenameOf(fromKey, toKey)
    ) {
      return false
    }
    return Boolean(
      guardedNow(candidate.backend, () => candidate.pipeline.moveState(fromKey, toKey)),
    )
  }

  return {
    configure,
    dispose,
    getState: snapshot,
    handleContextLost,
    handleContextRestored,
    keyOf: (elementId, name) => {
      const keys = activeCandidate?.graph?.elementKeys
      if (!keys || !Object.hasOwn(keys, elementId)) return null
      const elementState = keys[elementId]?.state
      return elementState && Object.hasOwn(elementState, name) ? elementState[name] : null
    },
    moveState,
    render,
    reset: rebuildActiveProgram,
    setAudioState: (value) => setExternalInputState('audio', value),
    setInputTexture,
    setMidiState: (value) => setExternalInputState('midi', value),
    setProgram: (dsl) => configure({ dsl }),
    setSize: (size) => configure({ size }),
    stateKeysOf: (stepIndex) => {
      const keys = activeCandidate?.graph?.stepStateKeys
      if (!keys || !Object.hasOwn(keys, stepIndex)) return null
      const elementState = keys[stepIndex]?.state
      return elementState ? { ...elementState } : null
    },
  }
}

export { ControllerError } from './errors.js'
