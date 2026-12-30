const PINNED_CABLES_CORE_COMMIT = 'd9c551c8b0d167ff7d8f00695636905214763711'

// A hostile or exotic object graph (for example a proxy whose getPrototypeOf
// returns itself) would otherwise make the shape probe loop forever.
const MAX_PROTOTYPE_DEPTH = 128

export class UnsupportedCGLCacheShapeError extends Error {
  constructor(missing, unusable = {}) {
    const problems = []
    if (missing.length > 0) problems.push(`missing ${missing.join(', ')}`)
    const unassignable = Object.entries(unusable)
      .map(([slot, reason]) => `${slot} is ${reason}`)
    if (unassignable.length > 0) problems.push(unassignable.join(', '))
    super(
      `Unsupported Cables CGL cache shape; ${problems.join('; ')} ` +
      `(expected core ${PINNED_CABLES_CORE_COMMIT})`,
    )
    this.name = 'UnsupportedCGLCacheShapeError'
    this.code = 'ERR_UNSUPPORTED_CGL_CACHE_SHAPE'
    this.missing = [...missing]
    this.unusable = { ...unusable }
    this.pinnedCoreCommit = PINNED_CABLES_CORE_COMMIT
  }
}

function isObject(value) {
  return (typeof value === 'object' && value !== null) || typeof value === 'function'
}

// `holder` may be undefined when the slot is looked up through a namespace
// object that cannot be resolved; the slot is then reported as missing.
function describeSlot(holder, name) {
  if (!isObject(holder)) return { status: 'missing' }
  try {
    if (!(name in holder)) return { status: 'missing' }
    let depth = 0
    let current = holder
    while (isObject(current) && depth < MAX_PROTOTYPE_DEPTH) {
      const descriptor = Object.getOwnPropertyDescriptor(current, name)
      if (descriptor !== undefined) {
        if (descriptor.get !== undefined || descriptor.set !== undefined) {
          // Clearing assigns `null`; an accessor without a setter would throw
          // during invalidation, after WebGL state has already been restored.
          if (typeof descriptor.set !== 'function') {
            return { status: 'unusable', reason: 'read-only' }
          }
          return { status: 'assignable', descriptor }
        }
        // A frozen or non-writable data slot throws on `null` assignment in
        // module (strict) code, so only a writable descriptor is assignable.
        if (descriptor.writable !== true) return { status: 'unusable', reason: 'read-only' }
        // Clearing an inherited data slot writes a shadowing own property on the
        // receiver, so a sealed or non-extensible receiver throws at that point,
        // i.e. after WebGL state has already been restored.
        if (current !== holder && Object.isExtensible(holder) !== true) {
          return { status: 'unusable', reason: 'unassignable' }
        }
        return { status: 'assignable', descriptor }
      }
      current = Object.getPrototypeOf(current)
      depth += 1
    }
    // A chain deeper than the bound (or a cyclic one) cannot be proven safe.
    return { status: 'unusable', reason: 'unreadable' }
  } catch {
    // Fail closed: an unreadable descriptor or prototype chain cannot be
    // proven assignable, so clearing it must not be attempted after restore.
    return { status: 'unusable', reason: 'unreadable' }
  }
}

// Reading `message` may itself throw (a hostile accessor) and the value is not
// guaranteed to be a string (a symbol, or an object whose conversion throws).
// Both the read and the conversion happen inside this guard: the result is
// interpolated into the diagnostics template outside it, so returning a
// non-string here would throw there and replace the collected failures with
// that raw secondary error, losing the slot name. Normal errors keep their
// exact wording.
function describeError(error) {
  try {
    const message = error?.message
    return typeof message === 'string' ? message : String(message ?? error)
  } catch {
    return 'unreadable error'
  }
}

function safeGet(holder, name) {
  if (!isObject(holder)) return undefined
  try {
    return holder[name]
  } catch {
    return undefined
  }
}

function resolveNamespace(cgl, options) {
  for (const candidate of [safeGet(options, 'CGL'), safeGet(cgl, 'CGL'), safeGet(globalThis, 'CGL')]) {
    if (isObject(candidate)) return candidate
  }
  return undefined
}

export function createCGLCacheInvalidator(cgl, options = {}) {
  // Same guard and wording as `withGLState`, so a bad options argument is
  // reported before any slot is probed and never as a raw property-read error.
  if (options === null || typeof options !== 'object') {
    throw new TypeError('options must be an object')
  }
  const CGL = resolveNamespace(cgl, options)
  const meshNamespace = safeGet(CGL, 'MESH')
  const meshCache = isObject(meshNamespace) ? meshNamespace : undefined
  const targets = []
  const missing = []
  const unusable = {}

  const track = (slot, holder, name, clear) => {
    const { status, reason } = describeSlot(holder, name)
    if (status === 'missing') {
      missing.push(slot)
    } else if (status === 'unusable') {
      unusable[slot] = reason
    } else {
      targets.push({ slot, clear })
    }
  }

  track('currentProgram', cgl, 'currentProgram', () => { cgl.currentProgram = null })
  track('CGL.MESH.lastMesh', meshCache, 'lastMesh', () => { meshCache.lastMesh = null })

  const customInvalidator = options.cacheInvalidator
  if (customInvalidator !== undefined && typeof customInvalidator !== 'function') {
    throw new TypeError('cacheInvalidator must be a function')
  }

  if (missing.length > 0 || Object.keys(unusable).length > 0) {
    throw new UnsupportedCGLCacheShapeError([...missing], unusable)
  }

  const hasCompatAlias = (() => {
    try {
      return isObject(cgl) && 'lastMesh' in cgl
    } catch {
      return false
    }
  })()

  return function invalidateCGLCaches() {
    const failures = []
    const diagnostics = []
    const attempt = (slot, operation) => {
      try {
        operation()
      } catch (error) {
        // Keep the failing slot name in the diagnostics without replacing the
        // error: callers compare failure identity (for example the
        // `cleanupErrors` collected by withGLState). The label is attached as
        // a non-enumerable property so snapshotting an error is unchanged.
        if (isObject(error)) {
          try {
            Object.defineProperty(error, 'cacheSlot', {
              configurable: true,
              enumerable: false,
              value: slot,
            })
          } catch {
            // A frozen error still reaches the caller unchanged.
          }
        }
        diagnostics.push(`${slot} (${describeError(error)})`)
        failures.push(error)
      }
    }

    for (const target of targets) attempt(target.slot, target.clear)
    // The optional compatibility alias is cleared only when it is assignable;
    // an unusable alias is not part of the pinned shape and must not fail the
    // invalidation that runs after GL state was restored.
    if (hasCompatAlias && describeSlot(cgl, 'lastMesh').status === 'assignable') {
      attempt('lastMesh', () => { cgl.lastMesh = null })
    }
    if (customInvalidator) {
      attempt('cacheInvalidator', () => {
        // `missing` is always present and empty: the preflight above refuses to
        // return an invalidator for a shape with missing slots. Custom hooks
        // written against the original context must keep seeing the key.
        customInvalidator({ CGL, cgl, missing: [] })
      })
    }
    if (failures.length > 0) {
      throw new AggregateError(
        failures,
        `CGL cache invalidation failed: ${diagnostics.join(', ')}`,
      )
    }
  }
}

export function invalidateCGLCaches(cgl, options = {}) {
  createCGLCacheInvalidator(cgl, options)()
}

export const cablesCoreCompatibility = Object.freeze({
  commit: PINNED_CABLES_CORE_COMMIT,
  meshCache: 'CGL.MESH.lastMesh',
  programCache: 'cgl.currentProgram',
})
