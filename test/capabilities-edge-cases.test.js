import assert from 'node:assert/strict'
import { test } from 'node:test'

import { capabilityCodeFor, inspectCapabilities } from '../src/runtime/capabilities.js'

// Enum tokens as a real WebGL2 context reports them, so a fixture cannot pass by
// colliding with the inherited numeric property behind Object.prototype.
const ENUMS = Object.freeze({
  MAX_COLOR_ATTACHMENTS: 0x8cdf,
  MAX_DRAW_BUFFERS: 0x8824,
  MAX_TEXTURE_IMAGE_UNITS: 0x8872,
  MAX_TEXTURE_SIZE: 0x0d33,
  MAX_UNIFORM_BLOCK_SIZE: 0x8a30,
  MAX_UNIFORM_BUFFER_BINDINGS: 0x8a2f,
})

const DEVICE_LIMITS = Object.freeze({
  maxColorAttachments: 4,
  maxDrawBuffers: 4,
  maxTextureSize: 4096,
  maxTextureUnits: 9,
  maxUniformBlockSize: 16_384,
  maxUniformBufferBindings: 8,
})

function valueByToken({ maxTextureSize } = {}) {
  // Explicit names: MAX_TEXTURE_IMAGE_UNITS backs the `maxTextureUnits` limit.
  const byName = {
    MAX_COLOR_ATTACHMENTS: DEVICE_LIMITS.maxColorAttachments,
    MAX_DRAW_BUFFERS: DEVICE_LIMITS.maxDrawBuffers,
    MAX_TEXTURE_IMAGE_UNITS: DEVICE_LIMITS.maxTextureUnits,
    MAX_TEXTURE_SIZE: maxTextureSize ?? DEVICE_LIMITS.maxTextureSize,
    MAX_UNIFORM_BLOCK_SIZE: DEVICE_LIMITS.maxUniformBlockSize,
    MAX_UNIFORM_BUFFER_BINDINGS: DEVICE_LIMITS.maxUniformBufferBindings,
  }
  const byToken = new Map()
  for (const [name, token] of Object.entries(ENUMS)) byToken.set(token, byName[name])
  return byToken
}

// A prototype that carries the enum constants and the WebGL2 methods, i.e. the
// shape of a real WebGL2RenderingContext: zero own properties on the instance.
function createPrototypeContext(options = {}) {
  const byToken = valueByToken(options)
  const proto = {
    createVertexArray: () => ({}),
    getExtension: (name) => (options.missingExtension === name ? null : {}),
    getParameter: (parameter) => byToken.get(parameter),
    texImage3D: () => {},
  }
  Object.assign(proto, ENUMS)
  const gl = Object.create(proto)
  return { gl, proto }
}

function inspect(gl, options) {
  const CGL = { MESH: { lastMesh: null } }
  return inspectCapabilities({ CGL, currentProgram: null, gl }, options ?? { CGL })
}

test('capabilityCodeFor answers only for its own string keys', () => {
  assert.equal(capabilityCodeFor('maxTextureSize'), 'ERR_CAPABILITY_MAX_TEXTURE_SIZE')
  assert.equal(capabilityCodeFor('toString'), undefined)
  assert.equal(capabilityCodeFor('constructor'), undefined)
  assert.equal(capabilityCodeFor('hasOwnProperty'), undefined)
  assert.equal(capabilityCodeFor(undefined), undefined)
  assert.equal(capabilityCodeFor(null), undefined)
  assert.equal(capabilityCodeFor({}), undefined)
  assert.equal(capabilityCodeFor(0), undefined)
  assert.equal(capabilityCodeFor('notACapability'), undefined)
})

test('an inherited toString is never reported as a capability code', () => {
  const report = inspect(createPrototypeContext().gl)
  for (const failure of report.failures) {
    assert.equal(typeof failure.capabilityCode, 'string', failure.capability)
    assert.equal(typeof failure.capabilityCode, 'string')
    assert.notEqual(typeof failure.capabilityCode, 'function')
  }
  // Every diagnostic code a failure can carry still comes from the frozen table.
  const codes = new Set([
    'ERR_CAPABILITY_CGL_CACHE',
    'ERR_CAPABILITY_COLOR_BUFFER_FLOAT',
    'ERR_CAPABILITY_FLOAT_BLEND',
    'ERR_CAPABILITY_FLOAT_LINEAR',
    'ERR_CAPABILITY_MAX_COLOR_ATTACHMENTS',
    'ERR_CAPABILITY_MAX_DRAW_BUFFERS',
    'ERR_CAPABILITY_MAX_TEXTURE_SIZE',
    'ERR_CAPABILITY_MAX_TEXTURE_UNITS',
    'ERR_CAPABILITY_MAX_UNIFORM_BLOCK_SIZE',
    'ERR_CAPABILITY_MAX_UNIFORM_BUFFER_BINDINGS',
    'ERR_CAPABILITY_WEBGL2',
  ])
  for (const failure of report.failures) assert.ok(codes.has(failure.capabilityCode))
})

test('limits inherited from a real WebGL context prototype are supported', () => {
  const report = inspect(createPrototypeContext().gl)
  assert.deepEqual({ ...report.limits }, DEVICE_LIMITS)
  assert.equal(report.supported, true)
  assert.deepEqual([...report.issues], [])
  assert.deepEqual([...report.failures], [])
  assert.equal(report.webgl2, true)
  assert.equal(report.cglCacheCompatible, true)
})

test('an own undefined enum slot does not mask the inherited MAX_TEXTURE_SIZE', () => {
  const { gl } = createPrototypeContext()
  // Cables wrappers re-declare enum names as own properties before the real
  // values arrive; an undefined own slot must not be read as "no such constant".
  for (const name of Object.keys(ENUMS)) gl[name] = undefined
  const report = inspect(gl)
  assert.equal(report.limits.maxTextureSize, 4096)
  assert.deepEqual({ ...report.limits }, DEVICE_LIMITS)
  assert.equal(report.supported, true)
  assert.deepEqual([...report.issues], [])
})

test('a genuinely absent MAX_TEXTURE_SIZE is still reported as unknown', () => {
  const { gl, proto } = createPrototypeContext()
  delete proto.MAX_TEXTURE_SIZE
  const report = inspect(gl)
  assert.equal(report.limits.maxTextureSize, undefined)
  assert.equal(report.supported, false)
  const failure = report.failures.find((entry) => entry.capability === 'maxTextureSize')
  assert.ok(failure)
  assert.equal(failure.capabilityCode, 'ERR_CAPABILITY_MAX_TEXTURE_SIZE')
  assert.equal(failure.required, 4096)
  assert.equal(failure.actual, undefined)
  assert.equal(failure.message, 'maxTextureSize must be at least 4096 (reported unknown)')
})

test('a numeric Object.prototype enum is not accepted as a device limit', () => {
  const { gl, proto } = createPrototypeContext()
  delete proto.MAX_TEXTURE_SIZE
  Object.prototype.MAX_TEXTURE_SIZE = ENUMS.MAX_TEXTURE_SIZE
  try {
    const report = inspect(gl)
    assert.equal(report.limits.maxTextureSize, undefined)
    assert.equal(report.supported, false)
  } finally {
    delete Object.prototype.MAX_TEXTURE_SIZE
  }
})

test('null and non-object options keep the CGL cache diagnostic instead of a TypeError', () => {
  const { gl } = createPrototypeContext()
  // The cache shape is genuinely unsupported here, so the diagnostic must be the
  // pinned code, not "Cannot read properties of null (reading 'CGL')".
  const unsupported = { gl, currentProgram: null }
  for (const options of [null, undefined, 0, 'options', true]) {
    const report = inspectCapabilities(unsupported, options)
    const failure = report.failures.find((entry) => entry.capability === 'cglCacheCompatible')
    assert.ok(failure, `options=${String(options)}`)
    assert.equal(failure.capabilityCode, 'ERR_UNSUPPORTED_CGL_CACHE_SHAPE')
    assert.equal(report.cglCacheCompatible, false)
    assert.doesNotMatch(failure.message, /reading 'CGL'/)
    // An unrelated TypeError would leave the message unprefixed by the cache check.
    assert.match(failure.message, /Unsupported Cables CGL cache shape/)
  }
  // A null options argument must not disturb a compatible cache either.
  const report = inspectCapabilities({ gl, CGL: { MESH: { lastMesh: null } }, currentProgram: null }, null)
  assert.equal(report.cglCacheCompatible, true)
  assert.deepEqual([...report.failures], [])
})

test('a revoked or throwing context reports absent limits without throwing', () => {
  const { gl } = createPrototypeContext()
  const revocable = Proxy.revocable(gl, {})
  revocable.revoke()
  const report = inspect(revocable.proxy)
  assert.equal(report.limits.maxTextureSize, undefined)
  assert.equal(report.webgl2, false)
  assert.equal(report.supported, false)
  assert.ok(report.failures.some((entry) => entry.capability === 'webgl2'))

  const throwing = new Proxy({}, {
    get() { throw new Error('context torn down') },
  })
  const torn = inspect(throwing)
  assert.equal(torn.limits.maxTextureSize, undefined)
  assert.deepEqual({ ...torn.extensions }, {
    colorBufferFloat: false,
    floatBlend: false,
    floatTextureLinear: false,
  })
  assert.equal(torn.failures[0].capability, 'webgl2')
})

test('a getParameter that throws or lies is not trusted as a limit', () => {
  const { gl, proto } = createPrototypeContext()
  proto.getParameter = () => { throw new Error('GL_INVALID_ENUM') }
  assert.equal(inspect(gl).limits.maxTextureSize, undefined)

  proto.getParameter = () => Number.NaN
  assert.equal(inspect(gl).limits.maxTextureSize, undefined)

  proto.getParameter = () => '4096'
  assert.equal(inspect(gl).limits.maxTextureSize, undefined)

  // Below the minimum is still reported, with the real value, not as absent.
  proto.getParameter = (parameter) => valueByToken({ maxTextureSize: 4095 }).get(parameter)
  const low = inspect(gl)
  assert.equal(low.limits.maxTextureSize, 4095)
  const failure = low.failures.find((entry) => entry.capability === 'maxTextureSize')
  assert.equal(failure.actual, 4095)
  assert.equal(failure.message, 'maxTextureSize must be at least 4096 (reported 4095)')
})

test('every documented non-maxTextureSize failure keeps its pinned code', () => {
  const cases = [
    ['colorBufferFloat', { missingExtension: 'EXT_color_buffer_float' }, 'ERR_CAPABILITY_COLOR_BUFFER_FLOAT'],
  ]
  for (const [capability, options, code] of cases) {
    const report = inspect(createPrototypeContext(options).gl)
    const failure = report.failures.find((entry) => entry.capability === capability)
    assert.ok(failure, capability)
    assert.equal(failure.capabilityCode, code)
  }

  const { gl, proto } = createPrototypeContext()
  delete proto.createVertexArray
  const noWebgl2 = inspect(gl)
  assert.equal(noWebgl2.webgl2, false)
  assert.equal(
    noWebgl2.failures.find((entry) => entry.capability === 'webgl2').capabilityCode,
    'ERR_CAPABILITY_WEBGL2',
  )
})
