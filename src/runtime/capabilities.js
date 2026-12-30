import { createCGLCacheInvalidator } from './cgl-cache.js'

const MINIMUMS = Object.freeze({
  maxColorAttachments: 4,
  maxDrawBuffers: 4,
  maxTextureSize: 4096,
  maxTextureUnits: 9,
  maxUniformBlockSize: 16_384,
  maxUniformBufferBindings: 8,
})

const CAPABILITY_CODES = Object.freeze({
  cglCacheCompatible: 'ERR_CAPABILITY_CGL_CACHE',
  colorBufferFloat: 'ERR_CAPABILITY_COLOR_BUFFER_FLOAT',
  floatBlend: 'ERR_CAPABILITY_FLOAT_BLEND',
  floatLinear: 'ERR_CAPABILITY_FLOAT_LINEAR',
  maxColorAttachments: 'ERR_CAPABILITY_MAX_COLOR_ATTACHMENTS',
  maxDrawBuffers: 'ERR_CAPABILITY_MAX_DRAW_BUFFERS',
  maxTextureSize: 'ERR_CAPABILITY_MAX_TEXTURE_SIZE',
  maxTextureUnits: 'ERR_CAPABILITY_MAX_TEXTURE_UNITS',
  maxUniformBlockSize: 'ERR_CAPABILITY_MAX_UNIFORM_BLOCK_SIZE',
  maxUniformBufferBindings: 'ERR_CAPABILITY_MAX_UNIFORM_BUFFER_BINDINGS',
  webgl2: 'ERR_CAPABILITY_WEBGL2',
})

// Own string keys only: a bare index read also answers for Object.prototype
// members, so capabilityCodeFor('toString') would hand back a function where
// every caller expects a diagnostic code string (or undefined).
export function capabilityCodeFor(capability) {
  if (typeof capability !== 'string') return undefined
  return Object.hasOwn(CAPABILITY_CODES, capability) ? CAPABILITY_CODES[capability] : undefined
}

function capabilityFailure(capability, actual, required, message, capabilityCode) {
  return Object.freeze({
    actual,
    capability,
    capabilityCode: capabilityCode ?? capabilityCodeFor(capability),
    message,
    required,
  })
}

// Object.prototype and Function.prototype are not part of a context's contract:
// reading them turns a polluted global into a fabricated device limit.
const NON_CONTEXT_PROTOTYPES = new Set([Object.prototype, Function.prototype])

// A real WebGL2RenderingContext keeps its enum constants on the prototype, not
// on the instance, so a limit has to be resolved along the prototype chain.
// Walking instead of reading gl[name] once also survives a wrapper that shadows
// an enum name with undefined: the undefined own slot no longer masks the real
// inherited constant and MAX_TEXTURE_SIZE does not get reported as absent.
function glConstant(gl, name) {
  let current = gl
  const seen = new Set()
  while (current !== null && current !== undefined && !seen.has(current)) {
    if (NON_CONTEXT_PROTOTYPES.has(current)) return undefined
    seen.add(current)
    try {
      // hasOwn, not a plain read: `current[name]` would itself walk on to
      // Object.prototype and resurrect the polluted value one level up.
      if (Object.hasOwn(current, name)) {
        const value = current[name]
        if (typeof value === 'number') return value
      }
      current = Object.getPrototypeOf(current)
    } catch {
      return undefined
    }
  }
  return undefined
}

function queryLimit(gl, name) {
  // Revoked proxies and throwing accessors make even reading a method throw, so
  // the whole probe stays inside the try: a broken context reports an absent
  // limit instead of failing the inspection outright.
  try {
    if (typeof gl?.getParameter !== 'function') return undefined
    const token = glConstant(gl, name)
    if (typeof token !== 'number') return undefined
    const value = gl.getParameter(token)
    return Number.isFinite(value) ? Number(value) : undefined
  } catch {
    return undefined
  }
}

function queryExtension(gl, name) {
  try {
    if (typeof gl?.getExtension !== 'function') return false
    return Boolean(gl.getExtension(name))
  } catch {
    return false
  }
}

// A revoked proxy or a torn-down context throws on any read, so the WebGL2 probe
// is guarded too; otherwise inspection itself throws instead of reporting.
function supportsWebgl2(gl) {
  try {
    return Boolean(
      gl && typeof gl.createVertexArray === 'function' && typeof gl.texImage3D === 'function'
    )
  } catch {
    return false
  }
}

export function inspectCapabilities(cgl, options = {}) {
  const gl = cgl?.gl
  // An explicit null/non-object options argument is a caller's "no options",
  // not a broken CGL shape: without this, createCGLCacheInvalidator throws
  // "Cannot read properties of null (reading 'CGL')" and the report claims
  // cglCacheCompatible is false under an unrelated TypeError instead of
  // ERR_UNSUPPORTED_CGL_CACHE_SHAPE.
  const settings = options !== null && typeof options === 'object' ? options : {}
  const failures = []
  const issues = []
  const fail = (capability, actual, required, message, capabilityCode) => {
    failures.push(capabilityFailure(
      capability,
      actual,
      required,
      message,
      capabilityCode,
    ))
    issues.push(message)
  }
  const webgl2 = supportsWebgl2(gl)
  const extensions = Object.freeze({
    colorBufferFloat: queryExtension(gl, 'EXT_color_buffer_float'),
    floatBlend: queryExtension(gl, 'EXT_float_blend'),
    floatTextureLinear: queryExtension(gl, 'OES_texture_float_linear'),
  })
  const limits = Object.freeze({
    maxColorAttachments: queryLimit(gl, 'MAX_COLOR_ATTACHMENTS'),
    maxDrawBuffers: queryLimit(gl, 'MAX_DRAW_BUFFERS'),
    maxTextureSize: queryLimit(gl, 'MAX_TEXTURE_SIZE'),
    maxTextureUnits: queryLimit(gl, 'MAX_TEXTURE_IMAGE_UNITS'),
    maxUniformBlockSize: queryLimit(gl, 'MAX_UNIFORM_BLOCK_SIZE'),
    maxUniformBufferBindings: queryLimit(gl, 'MAX_UNIFORM_BUFFER_BINDINGS'),
  })

  if (!webgl2) fail('webgl2', webgl2, true, 'WebGL2 is required')
  if (!extensions.colorBufferFloat) {
    fail(
      'colorBufferFloat',
      extensions.colorBufferFloat,
      true,
      'EXT_color_buffer_float is required',
    )
  }
  // OES_texture_float_linear and EXT_float_blend are reported, not required. The
  // engine samples its float textures with NEAREST filtering, so no float texture
  // needs linear filtering, and only blending into a 32-bit float target needs
  // EXT_float_blend: the program controller refuses a program that does that when
  // the extension is missing (graphCapabilityRequirements). iOS Safari offers
  // neither extension.
  for (const [name, required] of Object.entries(MINIMUMS)) {
    const actual = limits[name]
    if (!Number.isFinite(actual) || actual < required) {
      fail(
        name,
        actual,
        required,
        `${name} must be at least ${required} (reported ${actual ?? 'unknown'})`,
      )
    }
  }

  let cglCacheCompatible = false
  try {
    createCGLCacheInvalidator(cgl, { CGL: settings.CGL })
    cglCacheCompatible = true
  } catch (error) {
    fail(
      'cglCacheCompatible',
      false,
      true,
      error?.message || 'CGL cache compatibility check failed',
      error?.code,
    )
  }

  return Object.freeze({
    cglCacheCompatible,
    extensions,
    failures: Object.freeze(failures),
    issues: Object.freeze(issues),
    limits,
    supported: issues.length === 0,
    webgl2,
  })
}
