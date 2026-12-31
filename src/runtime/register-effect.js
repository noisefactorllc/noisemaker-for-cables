// The published core keeps its deprecated-effect diagnostics internal. Generic adapters retain a copy here,
// while runtimes with validator-hook support receive equivalent effect compatibility below.
const bootedCores = new WeakSet()
const bootInFlightByCore = new WeakMap()
const finalizedChoicesByCore = new WeakMap()
const registeredEffectsByCore = new WeakMap()
const validatorCompatibilityByCore = new WeakMap()

export const SUPPORTED_PORTABLE_FORMAT = 'noisemaker-portable-effect'
export const SUPPORTED_PORTABLE_VERSIONS = Object.freeze([2])
const TILING_MODES = new Set(['exact', 'overlap', 'none'])
const LOOP_LEVELS = new Set(['noise', 'exact'])
const RADIUS_PX_KEYS = new Set(['px', 'renderScale'])
const RADIUS_PARAM_KEYS = new Set(['param', 'scale', 'add', 'min', 'max', 'abs', 'renderScale'])
const RADIUS_COMBINE_KEYS = ['max', 'sum', 'prod']

// Diagnostics quote offending values, but a definition can carry values JSON
// cannot serialize (BigInt, circular references) or cannot represent (symbols).
// Reporting must stay an Error about the field, never a TypeError from the
// formatter.
function formatDiagnosticValue(value) {
  // JSON.stringify turns non-finite numbers into `null`, which would report a
  // value the definition never carried.
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value)
  if (typeof value === 'bigint') return `${value}n`
  try {
    const serialized = JSON.stringify(value)
    if (typeof serialized === 'string') return serialized
  } catch {
    // Not serializable; fall back to a stable textual form.
  }
  try {
    return String(value)
  } catch {
    return Object.prototype.toString.call(value)
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validateSamplingRadius(spec, globals, basePath, depth, errors) {
  if (depth > 8) {
    errors.push(`${basePath} exceeds maximum nesting depth`)
    return
  }
  if (typeof spec === 'number') {
    if (!Number.isFinite(spec) || spec < 0) {
      errors.push(`${basePath} must be a non-negative finite number`)
    }
    return
  }
  if (!isPlainObject(spec)) {
    errors.push(`${basePath} must be a non-negative number or a radius expression object`)
    return
  }
  const keys = Object.keys(spec)
  if (keys.length === 0) {
    errors.push(`${basePath} must not be empty`)
    return
  }
  const hasPx = Object.prototype.hasOwnProperty.call(spec, 'px')
  const hasParam = Object.prototype.hasOwnProperty.call(spec, 'param')
  const combineKey = !hasPx && !hasParam
    ? RADIUS_COMBINE_KEYS.find((k) => Object.prototype.hasOwnProperty.call(spec, k))
    : undefined
  const formCount = (hasPx ? 1 : 0) + (hasParam ? 1 : 0) + (combineKey ? 1 : 0)
  if (formCount !== 1) {
    errors.push(`${basePath} must specify exactly one of px, param, max, sum, or prod`)
    return
  }
  if (hasPx) {
    for (const k of keys) {
      if (!RADIUS_PX_KEYS.has(k)) {
        errors.push(`${basePath}.${k} is not a recognized pixel-radius field`)
      }
    }
    if (typeof spec.px !== 'number' || !Number.isFinite(spec.px) || spec.px < 0) {
      errors.push(`${basePath}.px must be a non-negative finite number`)
    }
    if (spec.renderScale !== undefined && typeof spec.renderScale !== 'boolean') {
      errors.push(`${basePath}.renderScale must be a boolean`)
    }
    return
  }
  if (hasParam) {
    for (const k of keys) {
      if (!RADIUS_PARAM_KEYS.has(k)) {
        errors.push(`${basePath}.${k} is not a recognized parameter-radius field`)
      }
    }
    if (typeof spec.param !== 'string' || spec.param.length === 0) {
      errors.push(`${basePath}.param must be a non-empty parameter name`)
    } else if (isPlainObject(globals) && !Object.prototype.hasOwnProperty.call(globals, spec.param)) {
      errors.push(`${basePath}.param names '${spec.param}', which is not declared in globals`)
    }
    for (const numKey of ['scale', 'add', 'min', 'max']) {
      if (spec[numKey] !== undefined && (typeof spec[numKey] !== 'number' || !Number.isFinite(spec[numKey]))) {
        errors.push(`${basePath}.${numKey} must be a finite number`)
      }
    }
    if (typeof spec.min === 'number' && Number.isFinite(spec.min) && spec.min < 0) {
      errors.push(`${basePath}.min must be non-negative`)
    }
    if (typeof spec.max === 'number' && Number.isFinite(spec.max) && spec.max < 0) {
      errors.push(`${basePath}.max must be non-negative`)
    }
    if (typeof spec.min === 'number' && typeof spec.max === 'number' && Number.isFinite(spec.min) && Number.isFinite(spec.max) && spec.min > spec.max) {
      errors.push(`${basePath}.min (${spec.min}) must not exceed max (${spec.max})`)
    }
    for (const boolKey of ['abs', 'renderScale']) {
      if (spec[boolKey] !== undefined && typeof spec[boolKey] !== 'boolean') {
        errors.push(`${basePath}.${boolKey} must be a boolean`)
      }
    }
    return
  }
  for (const k of keys) {
    if (k !== combineKey) {
      errors.push(`${basePath}.${k} is not allowed alongside '${combineKey}'`)
    }
  }
  const items = spec[combineKey]
  if (!Array.isArray(items) || items.length === 0) {
    errors.push(`${basePath}.${combineKey} must be a non-empty array of radius expressions`)
    return
  }
  for (let i = 0; i < items.length; i++) {
    validateSamplingRadius(items[i], globals, `${basePath}.${combineKey}.${i}`, depth + 1, errors)
  }
}

function validateTilingAndLoop(definition, effectId) {
  const errors = []
  const { tiling, tilingReason, samplingRadius, loopLevel } = definition
  if (tiling === undefined) {
    if (tilingReason !== undefined) errors.push('tilingReason requires tiling: "none"')
    if (samplingRadius !== undefined) errors.push('samplingRadius requires a tiling declaration')
  } else if (typeof tiling !== 'string' || !TILING_MODES.has(tiling)) {
    errors.push(`invalid tiling ${formatDiagnosticValue(tiling)} (expected 'exact', 'overlap', or 'none')`)
  } else if (tiling === 'exact') {
    if (tilingReason !== undefined) errors.push('tilingReason is only allowed when tiling is "none"')
    if (samplingRadius !== undefined && (typeof samplingRadius !== 'number' || !Number.isFinite(samplingRadius) || samplingRadius !== 0)) {
      errors.push('samplingRadius must be 0 or omitted when tiling is "exact"')
    }
  } else if (tiling === 'overlap') {
    if (tilingReason !== undefined) errors.push('tilingReason is only allowed when tiling is "none"')
    if (samplingRadius === undefined) {
      errors.push('samplingRadius is required when tiling is "overlap"')
    } else {
      validateSamplingRadius(samplingRadius, definition.globals, 'samplingRadius', 0, errors)
    }
  } else if (tiling === 'none') {
    if (typeof tilingReason !== 'string' || tilingReason.trim().length === 0) {
      errors.push('tilingReason must be a non-empty string when tiling is "none"')
    }
    if (samplingRadius !== undefined) {
      errors.push('samplingRadius must be omitted when tiling is "none"')
    }
  }
  if (loopLevel !== undefined && (typeof loopLevel !== 'string' || !LOOP_LEVELS.has(loopLevel))) {
    errors.push(`invalid loopLevel ${formatDiagnosticValue(loopLevel)} (expected 'noise' or 'exact')`)
  }
  if (errors.length > 0) {
    throw new Error(`${effectId}: ${errors.join('; ')}`)
  }
}

export function assertSupportedPortableDefinition(definition, effectId = '<effect>') {
  if (!definition || typeof definition !== 'object') {
    throw new TypeError(`${effectId}: effect definition must be an object`)
  }
  validateTilingAndLoop(definition, effectId)
  if (definition.format === undefined) {
    return definition
  }
  if (definition.format !== SUPPORTED_PORTABLE_FORMAT) {
    throw new Error(`${effectId}: unsupported portable format ${formatDiagnosticValue(definition.format)}`)
  }
  if (!Number.isInteger(definition.version) || !SUPPORTED_PORTABLE_VERSIONS.includes(definition.version)) {
    throw new Error(
      `${effectId}: unsupported portable format version ${formatDiagnosticValue(definition.version)} ` +
      `(supported: ${SUPPORTED_PORTABLE_VERSIONS.join(', ')})`,
    )
  }
  return definition
}

const PIPELINE_INPUTS = new Set([
  'inputTex',
  'inputTex3d',
  'inputVol',
  'inputGeo',
  'inputXyz',
  'inputVel',
  'inputRgba',
  'src',
  'xyzTex',
  'velTex',
  'rgbaTex',
  'global_xyz',
  'global_vel',
  'global_rgba',
  'o0',
  'o1',
  'o2',
  'o3',
  'o4',
  'o5',
  'o6',
  'o7',
])

function requireCore(core) {
  if ((typeof core !== 'object' && typeof core !== 'function') || core === null) {
    throw new TypeError('core must be an object')
  }
}

function effectSetFor(core) {
  let registered = registeredEffectsByCore.get(core)
  if (!registered) {
    registered = new Set()
    registeredEffectsByCore.set(core, registered)
  }
  return registered
}

function choiceSetFor(core) {
  let finalized = finalizedChoicesByCore.get(core)
  if (!finalized) {
    finalized = new WeakSet()
    finalizedChoicesByCore.set(core, finalized)
  }
  return finalized
}

function validatorDispatchFor(core, func) {
  let byFunction = validatorCompatibilityByCore.get(core)
  if (!byFunction) {
    byFunction = new Map()
    validatorCompatibilityByCore.set(core, byFunction)
  }

  let dispatch = byFunction.get(func)
  if (!dispatch) {
    dispatch = { installed: false, operations: new Map() }
    byFunction.set(func, dispatch)
  }
  return dispatch
}

function resolveValidatorOperation(dispatch, func, call, resolvedArgs) {
  const callNamespace = call?.namespace
  if (typeof callNamespace?.resolved === 'string') {
    return dispatch.operations.get(`${callNamespace.resolved}.${func}`) || null
  }

  if (Array.isArray(callNamespace?.searchOrder)) {
    for (const namespace of callNamespace.searchOrder) {
      const compatibility = dispatch.operations.get(`${namespace}.${func}`)
      if (compatibility) return compatibility
    }
  }

  for (const compatibility of dispatch.operations.values()) {
    if (
      compatibility.markerName &&
      Object.prototype.hasOwnProperty.call(resolvedArgs, compatibility.markerName)
    ) {
      return compatibility
    }
  }
  return null
}

function registerValidatorCompatibility(core, namespace, func, instance) {
  if (typeof core.registerValidatorHook !== 'function') return []

  const deprecatedBy = instance.hidden && instance.deprecatedBy ? instance.deprecatedBy : null
  const dispatch = validatorDispatchFor(core, func)
  const opName = `${namespace}.${func}`
  const markerName = deprecatedBy
    ? `__noisemakerCompatibility_${namespace}_${func}`.replace(/[^A-Za-z0-9_]/g, '_')
    : null
  const compatibility = {
    deprecatedBy: deprecatedBy || null,
    markerName,
    opName,
  }
  dispatch.operations.set(opName, compatibility)

  if (deprecatedBy && !dispatch.installed) {
    core.registerValidatorHook(func, ({ args: resolvedArgs, call, pushDiagnostic }) => {
      const selected = resolveValidatorOperation(dispatch, func, call, resolvedArgs)
      if (!selected) return
      if (selected.markerName) delete resolvedArgs[selected.markerName]

      if (selected.deprecatedBy) {
        pushDiagnostic(
          'S008',
          call,
          `effect '${func}' is deprecated, use '${selected.deprecatedBy}' instead.`,
        )
      }
    })
    dispatch.installed = true
  }

  if (!markerName) return []
  return [{ name: markerName, type: 'boolean', default: true, min: false, max: true }]
}

function normalizePasses(passes) {
  if (Array.isArray(passes)) return passes
  if (passes && typeof passes === 'object') return Object.values(passes)
  return []
}

function isStarter(instance) {
  if (typeof instance.starter === 'boolean') return instance.starter
  const passes = normalizePasses(instance.passes)
  if (passes.length === 0) return true
  const declaredTextures = instance.textures && typeof instance.textures === 'object' ? instance.textures : null

  return !passes.some(
    (pass) =>
      pass?.inputs && Object.values(pass.inputs).some((input) => {
        if (!PIPELINE_INPUTS.has(input)) return false
        if ((input === 'global_xyz' || input === 'global_vel' || input === 'global_rgba')
          && declaredTextures && Object.prototype.hasOwnProperty.call(declaredTextures, input)) {
          return false
        }
        return true
      }),
  )
}

// Enum buckets are plain objects for JSON parity, so writes go through
// defineProperty: assigning `__proto__` through the setter would reach
// Object.prototype, and reading it would return the inherited prototype
// instead of the bucket this module created.
function ownValue(target, key, value) {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  })
  return value
}

function ownBucket(parent, key) {
  if (Object.hasOwn(parent, key) && parent[key] && typeof parent[key] === 'object') {
    return parent[key]
  }
  return ownValue(parent, key, {})
}

function addChoiceEnums(core, allChoices, namespace, func, parameter, choices) {
  const choiceEnums = ownBucket(allChoices, namespace)
  const effectEnums = ownBucket(choiceEnums, func)
  const parameterEnums = ownBucket(effectEnums, parameter)

  for (const [name, value] of Object.entries(choices)) {
    if (name.endsWith(':')) continue
    ownValue(parameterEnums, name, { type: 'Number', value })
    const sanitized = core.sanitizeEnumName ? core.sanitizeEnumName(name) : name
    if (sanitized && sanitized !== name) {
      ownValue(parameterEnums, sanitized, { type: 'Number', value })
    }
  }
}

// Not `async`: an async wrapper adopts the shared boot but hands each caller a
// distinct promise, so two concurrent callers could not observe one boot.
export function bootCore(core) {
  requireCore(core)
  if (bootedCores.has(core)) return Promise.resolve(false)

  // A caller that asks while the first boot is still awaiting mergeIntoEnums
  // must await that same boot. Reporting `false` ("already booted") would let
  // it register effects against standard enums that are not merged yet.
  const inFlight = bootInFlightByCore.get(core)
  if (inFlight) return inFlight

  // The promise handed to callers is created and published *before* the core's
  // hooks run. A hook that re-enters bootCore for its own core synchronously
  // (a starter-op registrar that boots the core it is being registered on) then
  // joins this boot instead of starting a nested one, which would re-run the
  // hooks forever. A boot that settles without ever yielding still publishes
  // its promise first, so no caller can observe a poisoned entry.
  let settle
  const shared = new Promise((resolve, reject) => {
    settle = { reject, resolve }
  })
  // Callers may await the shared boot much later; an ignored rejection must not
  // surface as an unhandled rejection in the meantime.
  shared.catch(() => {})
  bootInFlightByCore.set(core, shared)

  const finish = (settleBoot) => {
    bootInFlightByCore.delete(core)
    settleBoot()
  }

  ;(async () => {
    try {
      if (core.mergeIntoEnums && core.stdEnums) await core.mergeIntoEnums(core.stdEnums)
      if (core.registerStarterOps) core.registerStarterOps()
      bootedCores.add(core)
      finish(() => settle.resolve(true))
    } catch (error) {
      finish(() => settle.reject(error))
    }
  })()

  return shared
}

export async function registerEffectInstance(
  core,
  namespace,
  effectName,
  exported,
  allChoices = {},
) {
  requireCore(core)
  const effectId = `${namespace}/${effectName}`
  const registered = effectSetFor(core)
  if (registered.has(effectId)) return false
  if (!exported) return false

  registered.add(effectId)
  try {
    let instance = exported
    if (typeof exported === 'function') {
      instance = new exported()
      if (!instance.shaders && exported.shaders) instance.shaders = exported.shaders
    }
    assertSupportedPortableDefinition(instance, effectId)

    if (!instance.namespace) instance.namespace = namespace
    const func = instance.func || effectName
    const aliases = [
      func,
      `${namespace}.${func}`,
      effectId,
      `${namespace}.${effectName}`,
    ]

    for (const alias of aliases) core.registerEffect(alias, instance)

    const args = Object.entries(instance.globals || {}).map(([name, spec]) => {
      let enumPath = spec.enum || spec.enumPath
      if (spec.choices && !enumPath) {
        enumPath = `${namespace}.${func}.${name}`
        addChoiceEnums(core, allChoices, namespace, func, name, spec.choices)
      }

      const arg = {
        name,
        type: spec.type === 'vec4' ? 'color' : spec.type,
        default: spec.default,
        enum: enumPath,
        enumPath,
        min: spec.min,
        max: spec.max,
        uniform: spec.uniform,
        choices: spec.choices,
      }
      if (spec.inheritsSeed !== undefined) arg.inheritsSeed = spec.inheritsSeed
      if (spec.unset !== undefined) arg.unset = spec.unset
      if (spec.displayOrder !== undefined) arg.displayOrder = spec.displayOrder
      if (spec.ui !== undefined) arg.ui = spec.ui
      if (spec.define !== undefined) arg.define = spec.define
      if (spec.step !== undefined) arg.step = spec.step
      return arg
    })

    const compatArgs = registerValidatorCompatibility(core, namespace, func, instance)
    if (core.registerOp) {
      core.registerOp(`${namespace}.${func}`, { name: func, args: [...args, ...compatArgs] })
    }
    if (
      instance.paramAliases &&
      typeof core.registerParamAliases === 'function'
    ) {
      core.registerParamAliases(
        `${namespace}.${func}`,
        { ...instance.paramAliases },
        { name: func, args: [...args, ...compatArgs] },
        [func, `${namespace}.${func}`, effectId, `${namespace}.${effectName}`],
      )
    }
    if (isStarter(instance) && core.registerStarterOps) {
      core.registerStarterOps([func, `${namespace}.${func}`])
    }
    if (instance.enums && core.mergeIntoEnums) await core.mergeIntoEnums(instance.enums)

    return true
  } catch (error) {
    registered.delete(effectId)
    throw error
  }
}

export async function finalizeEnums(core, allChoices) {
  requireCore(core)
  if (!allChoices || typeof allChoices !== 'object' || Object.keys(allChoices).length === 0) {
    return false
  }

  const finalized = choiceSetFor(core)
  if (finalized.has(allChoices)) return false
  finalized.add(allChoices)

  try {
    if (core.mergeIntoEnums) await core.mergeIntoEnums(allChoices)
    return true
  } catch (error) {
    finalized.delete(allChoices)
    throw error
  }
}

