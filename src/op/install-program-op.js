export const DEFAULT_PROGRAM_DSL = [
  'search synth',
  'noise(seed: 1, scaleX: 50, scaleY: 50).write(o0)',
  'render(o0)',
].join('\n')

const DEFAULT_MANUAL_WIDTH = 1280
const DEFAULT_MANUAL_HEIGHT = 720

// Only own properties are diagnostics: a polluted prototype (a patched
// Object.prototype.message, an inherited `code`) must never reach the Error
// port, and must never mask a real value.
function ownString(value, key) {
  if (value === null || typeof value !== 'object') return ''
  if (!Object.hasOwn(value, key)) return ''
  const field = value[key]
  return typeof field === 'string' ? field : ''
}

// Publication reads own fields only, for the same reason diagnostics do. A
// polluted prototype — a patched Object.prototype.texture or .ready — would
// otherwise be published as this program's output texture and readiness, and
// an inherited field would also mask a real null on a partial state record.
// A throwing accessor is treated as absent so it can never fail the callback.
function ownField(value, key) {
  if (value === null || typeof value !== 'object') return undefined
  try {
    return Object.hasOwn(value, key) ? value[key] : undefined
  } catch {
    return undefined
  }
}

function errorMessage(error) {
  if (error === undefined || error === null || error === '') return ''
  if (typeof error === 'string') return error
  // Reading fields or coercing an arbitrary value can throw: a null-prototype
  // record makes String() throw, and a throwing accessor makes the field reads
  // throw. Publishing diagnostics must never be able to fail the callback.
  try {
    const message = ownString(error, 'message')
    if (message.length > 0) return message
    const detail = ownString(error, 'detail')
    if (detail.length > 0) return detail
    const code = ownString(error, 'code')
    if (code.length > 0) return code
    return String(error)
  } catch {
    return 'Unknown program error'
  }
}

function createCGLTextureFactory(CGL, cgl) {
  return ({ height, pixelFormat, width }) => {
    if (!CGL?.Texture) throw new TypeError('CGL.Texture is required')
    const resolvedPixelFormat = pixelFormat === 'PFORMATSTR_RGBA16F'
      ? CGL.Texture.PFORMATSTR_RGBA16F
      : (pixelFormat ?? CGL.Texture.PFORMATSTR_RGBA16F)
    return new CGL.Texture(cgl, {
      filter: CGL.Texture.FILTER_NEAREST,
      height,
      name: 'Noisemaker Program Output',
      pixelFormat: resolvedPixelFormat,
      width,
      wrap: CGL.Texture.WRAP_CLAMP_TO_EDGE,
    })
  }
}

function own(result, key) {
  return result !== null && typeof result === 'object' && Object.hasOwn(result, key)
}

// A controller that has already torn down its record — a host-backed one after
// a failed build, or one whose record lives behind a disposed handle — can
// throw from getState(). Every read feeds a Cables callback or a port
// publication, so a throw escaped installProgramOp (leaving the context
// listeners attached and op.onDelete unassigned) and escaped Render both
// synchronously and as an unhandled rejection, with the Error port empty. An
// unreadable state now reads as an empty record so the caller stays neutral.
function readState(controller) {
  try {
    return controller?.getState?.() ?? {}
  } catch {
    return {}
  }
}

// Own keys only. An inherited `state`, `error`, or `rendered` — from a polluted
// Object.prototype, or from a foreign object that chains to one — must never be
// published as this program's state or counted as a completed render.
function stateFromResult(result, controller) {
  if (own(result, 'state') && result.state) return result.state
  if (own(result, 'error') || own(result, 'ready') || own(result, 'texture')) return result
  return readState(controller)
}

export function installProgramOp(op, env = {}) {
  if (!op || typeof op !== 'object') throw new TypeError('op is required')

  const cgl = env.cgl ?? op.patch?.cgl
  const CGL = env.CGL ?? globalThis.CGL
  const facade = env.facade ?? globalThis.NoisemakerCablesGL ?? {}
  const capabilityInspector = env.capabilityInspector ?? facade.inspectCapabilities
  const createProgramController = env.createProgramController ?? facade.createProgramController
  const engineLoader = env.engineLoader ?? facade.loadEngine
  const scheduleMicrotask = env.scheduleMicrotask ?? queueMicrotask

  const renderIn = op.inTrigger('Render', { display: 'button' })
  const dslIn = op.inStringEditor('DSL', DEFAULT_PROGRAM_DSL, 'javascript')
  const inputTextureIn = op.inTexture('Input Texture', null)
  const midiStateIn = op.inObject('MIDI State', null, 'noisemaker-midi-state')
  const audioStateIn = op.inObject('Audio State', null, 'noisemaker-audio-state')
  const sizeIn = op.inSwitch('Size', ['Canvas', 'Manual'], 'Canvas', true)
  const widthIn = op.inValueInt('Width', DEFAULT_MANUAL_WIDTH)
  const heightIn = op.inValueInt('Height', DEFAULT_MANUAL_HEIGHT)
  const timeIn = op.inFloat('Time', 0)
  const resetIn = op.inTrigger('Reset', { display: 'button' })

  const textureOut = op.outTexture('Texture')
  const nextOut = op.outTrigger('Next')
  const readyOut = op.outBool('Ready', false)
  const errorOut = op.outString('Error', '')

  dslIn.setUiAttribs({ editorSyntax: 'javascript' })
  op.toWorkPortsNeedToBeLinked?.(renderIn)

  let controller = null
  let canvasResize = null
  let canvasResizeRenderId = 0
  let configurationScheduled = false
  let disposed = false

  const publishState = (state = {}) => {
    if (disposed) return state
    textureOut.setRef(ownField(state, 'texture') ?? null)
    if (disposed) return state
    readyOut.set(Boolean(ownField(state, 'ready')))
    if (disposed) return state
    const message = errorMessage(ownField(state, 'error'))
    errorOut.set(message)
    if (disposed) return state
    op.setUiError?.('noisemaker', message || null)
    return state
  }

  const reportError = (error) => {
    if (disposed) return
    // The error text itself must survive a read failure: with an unreadable
    // state the optimistic patch is dropped instead of the diagnostic.
    let current = {}
    try {
      current = readState(controller)
    } catch {
      current = {}
    }
    try {
      publishState({ ...current, error })
    } catch {
      // Cables callbacks must not leak renderer or UI failures.
    }
  }

  const handlePromise = (operation, onFulfilled = (result) => {
    publishState(stateFromResult(result, controller))
  }) => {
    let result
    try {
      result = operation()
    } catch (error) {
      reportError(error)
      return
    }
    Promise.resolve(result).then((resolved) => {
      if (disposed) return undefined
      return onFulfilled(resolved)
    }).catch(reportError)
  }

  const canvasSize = () => ({
    height: cgl?.canvasHeight ?? cgl?.canvas?.height ?? cgl?.gl?.drawingBufferHeight,
    mode: 'canvas',
    width: cgl?.canvasWidth ?? cgl?.canvas?.width ?? cgl?.gl?.drawingBufferWidth,
  })

  // A detached or not-yet-laid-out canvas reports missing, zero, or non-finite
  // dimensions. Normalizing those to null keeps comparisons stable: NaN never
  // equals NaN, so a raw numeric compare reported a mismatch on every frame and
  // re-requested a resize forever. Number() throws on a Symbol, and an abort
  // there would take the whole Render callback down, so the coercion is guarded.
  const measurableDimension = (value) => {
    let numeric
    try {
      numeric = Number(value)
    } catch {
      return null
    }
    return Number.isFinite(numeric) && numeric > 0 ? numeric : null
  }

  // The controller floors whatever it is handed and then clamps it to at least
  // one pixel, so both halves of that rounding have to be mirrored here: raw
  // floats made every frame re-request the resize, and a sub-pixel canvas
  // floors to zero while the controller reports one, so the promotion check
  // never matched either. Integer pixels are what actually gets allocated.
  const pixelDimension = (value) => {
    const numeric = measurableDimension(value)
    return numeric === null ? null : Math.max(1, Math.floor(numeric))
  }

  const sameDimensions = (left, right) =>
    pixelDimension(left?.width) === pixelDimension(right?.width) &&
    pixelDimension(left?.height) === pixelDimension(right?.height)

  const measurableSize = (size) =>
    measurableDimension(size?.width) !== null && measurableDimension(size?.height) !== null

  const canvasStateMatches = (state, size) =>
    state?.requestedSize?.mode === 'canvas' &&
    sameDimensions(state.requestedSize, size) &&
    sameDimensions(state.activeSize, size)

  const ensureCanvasSize = () => {
    if (disposed || !controller || sizeIn.get() === 'Manual') return null

    const size = canvasSize()
    const state = readState(controller)
    if (
      state.requestedSize?.mode !== 'canvas' ||
      !state.activeSize ||
      !measurableSize(size) ||
      canvasStateMatches(state, size)
    ) return null

    if (canvasResize && sameDimensions(canvasResize.size, size)) {
      return canvasResize
    }

    const request = controller.setSize(size)
    const pending = {
      promise: null,
      size,
    }
    pending.promise = Promise.resolve(request).then(
      (result) => {
        if (canvasResize === pending) canvasResize = null
        return result
      },
      (error) => {
        if (canvasResize === pending) canvasResize = null
        throw error
      },
    )
    canvasResize = pending
    return pending
  }

  const skippedRender = (reason) => {
    const state = readState(controller)
    return {
      reason,
      rendered: false,
      state,
      texture: state.texture ?? null,
    }
  }

  const renderAfterCanvasResize = async (time, initialResize, renderId) => {
    let resize = initialResize

    while (resize) {
      try {
        await resize.promise
      } catch (error) {
        if (disposed || !controller) return skippedRender('disposed')

        const supersedingResize = canvasResize && canvasResize !== resize
          ? canvasResize
          : null
        if (supersedingResize) {
          resize = supersedingResize
          continue
        }

        if (sizeIn.get() !== 'Manual') {
          const size = canvasSize()
          if (!sameDimensions(size, resize.size)) {
            const newerResize = ensureCanvasSize()
            if (newerResize && newerResize !== resize) {
              resize = newerResize
              continue
            }
          }
        }
        throw error
      }

      if (disposed || !controller) return skippedRender('disposed')

      const supersedingResize = canvasResize && canvasResize !== resize
        ? canvasResize
        : null
      if (supersedingResize) {
        resize = supersedingResize
        continue
      }

      if (sizeIn.get() === 'Manual') {
        if (renderId !== canvasResizeRenderId) return skippedRender('superseded')
        return controller.render(time)
      }

      const size = canvasSize()
      if (!sameDimensions(size, resize.size)) {
        const newerResize = ensureCanvasSize()
        if (newerResize && newerResize !== resize) {
          resize = newerResize
          continue
        }
        return skippedRender('not-ready')
      }

      if (!canvasStateMatches(readState(controller), size)) {
        return skippedRender('resize-not-promoted')
      }
      if (renderId !== canvasResizeRenderId) return skippedRender('superseded')
      return controller.render(time)
    }

    return skippedRender('not-ready')
  }

  const requestedSize = () => sizeIn.get() === 'Manual'
    ? { height: heightIn.get(), mode: 'manual', width: widthIn.get() }
    : canvasSize()

  const updateManualPortUi = () => {
    const greyout = sizeIn.get() !== 'Manual'
    widthIn.setUiAttribs({ greyout })
    heightIn.setUiAttribs({ greyout })
  }

  const scheduleConfiguration = () => {
    if (disposed || configurationScheduled) return
    configurationScheduled = true
    scheduleMicrotask(() => {
      configurationScheduled = false
      if (disposed || !controller) return
      handlePromise(() => {
        const inputUpdate = controller.setInputTexture(inputTextureIn.get() ?? null)
        return Promise.resolve(inputUpdate).then(() => {
          if (disposed || !controller) return readState(controller)
          return controller.configure({
            dsl: dslIn.get(),
            size: requestedSize(),
          })
        })
      })
    })
  }

  dslIn.onChange = scheduleConfiguration
  sizeIn.onChange = () => {
    updateManualPortUi()
    scheduleConfiguration()
  }
  widthIn.onChange = scheduleConfiguration
  heightIn.onChange = scheduleConfiguration
  inputTextureIn.onChange = () => {
    if (disposed || !controller) return
    handlePromise(() => controller.setInputTexture(inputTextureIn.get() ?? null))
  }
  midiStateIn.onChange = () => {
    if (disposed || !controller) return
    handlePromise(() => controller.setMidiState(midiStateIn.get() ?? null))
  }
  audioStateIn.onChange = () => {
    if (disposed || !controller) return
    handlePromise(() => controller.setAudioState(audioStateIn.get() ?? null))
  }

  renderIn.onTriggered = () => {
    if (disposed || !controller) return
    handlePromise(
      () => {
        const time = timeIn.get()
        const resize = ensureCanvasSize()
        if (!resize) return controller.render(time)
        canvasResizeRenderId += 1
        return renderAfterCanvasResize(time, resize, canvasResizeRenderId)
      },
      (result) => {
        publishState(stateFromResult(result, controller))
        // Own `rendered` only: an inherited one from a polluted prototype must
        // not count as a completed render.
        if (!disposed && own(result, 'rendered') && result.rendered === true) nextOut.trigger()
      },
    )
  }

  resetIn.onTriggered = () => {
    if (disposed || !controller) return
    handlePromise(() => controller.reset())
  }

  const onContextLost = (event) => {
    event?.preventDefault?.()
    if (disposed || !controller) return
    try {
      publishState(controller.handleContextLost())
    } catch (error) {
      reportError(error)
    }
  }

  const onContextRestored = () => {
    if (disposed || !controller) return
    handlePromise(() => controller.handleContextRestored())
  }

  const canvas = cgl?.canvas ?? cgl?.gl?.canvas
  canvas?.addEventListener?.('webglcontextlost', onContextLost)
  canvas?.addEventListener?.('webglcontextrestored', onContextRestored)

  updateManualPortUi()

  try {
    if (typeof createProgramController !== 'function') {
      throw new TypeError('createProgramController is required')
    }
    controller = createProgramController({
      CGL,
      audioState: audioStateIn.get() ?? null,
      capabilityInspector,
      cgl,
      createOutputTexture: env.createOutputTexture ?? createCGLTextureFactory(CGL, cgl),
      engineLoader,
      midiState: midiStateIn.get() ?? null,
      onStateChange: publishState,
    })
    publishState(readState(controller))
    scheduleConfiguration()
  } catch (error) {
    reportError(error)
  }

  op.onDelete = () => {
    if (disposed) return
    disposed = true
    canvas?.removeEventListener?.('webglcontextlost', onContextLost)
    canvas?.removeEventListener?.('webglcontextrestored', onContextRestored)
    if (controller) handlePromise(() => controller.dispose(), () => {})
  }

  return {
    controller,
    ports: {
      audioStateIn,
      dslIn,
      errorOut,
      heightIn,
      inputTextureIn,
      midiStateIn,
      nextOut,
      readyOut,
      renderIn,
      resetIn,
      sizeIn,
      textureOut,
      timeIn,
      widthIn,
    },
  }
}
