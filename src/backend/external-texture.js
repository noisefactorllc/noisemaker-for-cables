const EXTERNAL_INPUT_SUFFIX = /_step_\d+$/

function isExternalInputId(id) {
  return typeof id === 'string' && EXTERNAL_INPUT_SUFFIX.test(id)
}

// Functions are excluded on purpose: no host value handled here is callable, and
// admitting them would make Function.prototype the fallback lookup target.
function isObjectLike(value) {
  return typeof value === 'object' && value !== null
}

function assertGraph(graph) {
  const passes = readProperty(graph, 'passes').value
  if (!Array.isArray(passes)) {
    throw new TypeError('compiled graph.passes must be an array')
  }
  return passes
}

// Reads one property of a host-supplied value. Own properties win; fields and
// accessors declared on the host object's own prototype chain are honoured
// (CGL textures expose getWidth()/getHeight() there), while anything inherited
// from the built-in Object/Array prototypes is invisible, so prototype
// pollution can never inject a handle, a texture id or a texture size.
function readProperty(owner, key) {
  if (!isObjectLike(owner)) return { found: false, value: undefined }
  if (Object.hasOwn(owner, key)) return { found: true, value: owner[key] }
  let proto = Object.getPrototypeOf(owner)
  while (proto !== null && proto !== Object.prototype && proto !== Array.prototype) {
    if (Object.hasOwn(proto, key)) return { found: true, value: owner[key] }
    proto = Object.getPrototypeOf(proto)
  }
  return { found: false, value: undefined }
}

function textureDimension(texture, property, getter) {
  const accessor = readProperty(texture, getter)
  const value = accessor.found && typeof accessor.value === 'function'
    ? accessor.value.call(texture)
    : readProperty(texture, property).value
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`CGL texture ${property} must be a positive finite number`)
  }
  return value
}

function defaultTextureDimension(info, property) {
  const value = readProperty(info, property).value
  if (value === undefined || value === null) return 1
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`backend default texture ${property} must be a positive finite number`)
  }
  return value
}

function defaultTextureRecord(backend) {
  // Both backend fields go through readProperty for the same reason as the host
  // texture: a polluted Object.prototype must not be able to supply the
  // transparent default texture that gets registered for every media input.
  const defaultInfo = readProperty(backend, 'getDefaultTextureInfo').value
  if (typeof defaultInfo === 'function') {
    const info = defaultInfo.call(backend)
    if (!isObjectLike(info)) {
      throw new TypeError('backend default texture info must be an object')
    }
    const handle = readProperty(info, 'handle')
    if (handle.value === undefined || handle.value === null) {
      throw new TypeError('backend default texture info must expose a .handle')
    }
    return {
      format: readProperty(info, 'format').value ?? 'rgba8',
      glFormat: readProperty(info, 'glFormat').value ?? null,
      handle: handle.value,
      height: defaultTextureDimension(info, 'height'),
      width: defaultTextureDimension(info, 'width'),
    }
  }
  const defaultHandle = readProperty(backend, 'defaultTexture')
  if (defaultHandle.value === undefined || defaultHandle.value === null) {
    throw new TypeError('backend transparent default texture is unavailable')
  }
  return {
    format: 'rgba8',
    glFormat: null,
    handle: defaultHandle.value,
    height: 1,
    width: 1,
  }
}

export function findExternalTextureIds(graph) {
  // One read of graph.passes: the validated array is the array that is scanned,
  // so a getter cannot pass validation and then hand back a different list.
  const passes = assertGraph(graph)
  const ids = []
  const seen = new Set()

  // Indexed scans, not iteration: a polluted (or own) Symbol.iterator must never
  // run while a graph is being audited.
  const mediaSteps = readProperty(graph, 'mediaSteps').value
  if (Array.isArray(mediaSteps)) {
    for (let index = 0; index < mediaSteps.length; index += 1) {
      const id = readProperty(mediaSteps[index], 'textureId').value
      if (typeof id === 'string' && id && !seen.has(id)) {
        seen.add(id)
        ids.push(id)
      }
    }
  }

  for (let index = 0; index < passes.length; index += 1) {
    const inputs = readProperty(passes[index], 'inputs').value
    if (!isObjectLike(inputs)) continue
    const values = Object.values(inputs)
    for (let valueIndex = 0; valueIndex < values.length; valueIndex += 1) {
      const id = values[valueIndex]
      if (!isExternalInputId(id) || seen.has(id)) {
        continue
      }
      seen.add(id)
      ids.push(id)
    }
  }

  return ids
}

export function bindExternalTexture({ backend, graph, pipeline, texture }) {
  const register = readProperty(backend, 'registerExternalTexture').value
  if (typeof register !== 'function') {
    throw new TypeError('backend.registerExternalTexture is required')
  }
  const setUniform = readProperty(pipeline, 'setUniform').value
  if (typeof setUniform !== 'function') {
    throw new TypeError('pipeline.setUniform is required')
  }

  const ids = findExternalTextureIds(graph)
  let record
  let ownership

  if (texture === undefined || texture === null) {
    record = defaultTextureRecord(backend)
    ownership = 'default'
  } else {
    const handle = readProperty(texture, 'tex')
    if (handle.value === undefined || handle.value === null) {
      throw new TypeError('CGL input texture must expose its WebGL handle as .tex')
    }
    record = {
      format: 'external',
      glFormat: null,
      handle: handle.value,
      height: textureDimension(texture, 'height', 'getHeight'),
      width: textureDimension(texture, 'width', 'getWidth'),
    }
    ownership = 'external'
  }

  // Indexed registration over the freshly built array: a polluted (or own)
  // Symbol.iterator would otherwise silently register no id at all while the
  // caller still sees them in `result.ids`.
  for (let index = 0; index < ids.length; index += 1) {
    register.call(backend, ids[index], record, { kind: 'media', ownership })
  }
  if (ids.length > 0) {
    setUniform.call(pipeline, 'imageSize', [record.width, record.height])
  }

  return {
    height: record.height,
    ids,
    texture: texture ?? null,
    width: record.width,
  }
}
