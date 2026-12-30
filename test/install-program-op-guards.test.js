import assert from 'node:assert/strict'
import { test } from 'node:test'

import { installProgramOp } from '../src/op/install-program-op.js'
import {
  createFakeCablesOp,
  createFakeCGLNamespace,
  createManualScheduler,
  flushPromises,
} from './support/fake-cables-op.js'

// Minimal controller double: only the surface install-program-op.js touches.
function createController({ activeSize, requestedSize = activeSize, mode = 'canvas' }) {
  const calls = []
  let state = {
    activeSize: { ...activeSize },
    error: null,
    ready: true,
    requestedSize: { ...requestedSize, mode },
    texture: null,
  }
  const clamp = (value) => {
    const numeric = Number(value)
    return Number.isFinite(numeric) && numeric >= 1 ? Math.floor(numeric) : 1
  }
  return {
    calls,
    configure() {
      calls.push(['configure'])
      return Promise.resolve(state)
    },
    dispose() {
      calls.push(['dispose'])
      return Promise.resolve(state)
    },
    getState: () => state,
    render(time) {
      calls.push(['render', time])
      return Promise.resolve({ rendered: true, state })
    },
    setInputTexture() {
      return Promise.resolve(state)
    },
    setSize(size) {
      calls.push(['setSize', { ...size }])
      state = {
        ...state,
        activeSize: { height: clamp(size.height), mode: size.mode, width: clamp(size.width) },
        requestedSize: { ...size },
      }
      return Promise.resolve(state)
    },
  }
}

// Drives one Render trigger until it settles, bounded so an unconverged
// resize/verify loop fails the assertion instead of hanging the suite.
async function fireRender(op, controller, limit = 24) {
  op.input('Render').fire()
  for (let index = 0; index < limit; index += 1) {
    await flushPromises()
    await new Promise((resolve) => setImmediate(resolve))
    if (controller.calls.some(([kind]) => kind === 'render')) return
  }
}

test('Error port renders hostile error values as text instead of throwing', async () => {
  const { op } = createFakeCablesOp()
  const scheduler = createManualScheduler()
  let options = null
  installProgramOp(op, {
    CGL: createFakeCGLNamespace(),
    createProgramController: (received) => {
      options = received
      return createController({ activeSize: { height: 360, width: 640 } })
    },
    facade: {},
    scheduleMicrotask: scheduler.schedule,
  })
  scheduler.flush()
  await flushPromises()

  const publish = (error) => {
    options.onStateChange({ error, ready: true, texture: null })
    return op.output('Error').get()
  }

  assert.equal(publish(null), '')
  assert.equal(publish(42), '42')
  assert.equal(publish({ message: 'compile failed' }), 'compile failed')
  // No prototype: String() throws "Cannot convert object to primitive value".
  assert.equal(publish(Object.create(null)), 'Unknown program error')
  // A throwing accessor must not escape through the state callback either.
  const hostile = { get message() { throw new Error('boom') } }
  assert.equal(publish(hostile), 'Unknown program error')

  // Prototype pollution must never be presented as this program's diagnostic.
  Object.prototype.message = 'polluted'
  Object.prototype.code = 'POLLUTED_CODE'
  try {
    assert.equal(publish({}), '[object Object]')
    assert.equal(publish({ message: 'own wins' }), 'own wins')
  } finally {
    delete Object.prototype.message
    delete Object.prototype.code
  }

  op.onDelete()
})

test('an unmeasurable canvas never triggers a resize and still renders once', async () => {
  const { cgl, controller, op, scheduler } = await (async () => {
    const harness = createFakeCablesOp()
    const controller = createController({ activeSize: { height: 360, width: 640 } })
    const scheduler = createManualScheduler()
    installProgramOp(harness.op, {
      CGL: createFakeCGLNamespace(),
      createProgramController: () => controller,
      facade: {},
      scheduleMicrotask: scheduler.schedule,
    })
    scheduler.flush()
    await flushPromises()
    // Detached canvas: no canvasWidth/Height, no canvas.width/height, no
    // drawingBufferWidth/Height. Every probe resolves to undefined.
    delete harness.cgl.canvasWidth
    delete harness.cgl.canvasHeight
    return { ...harness, controller, scheduler }
  })()

  await fireRender(op, controller)

  assert.equal(
    controller.calls.filter(([kind]) => kind === 'setSize').length,
    0,
    'undefined canvas dimensions must not be requested as a size',
  )
  assert.equal(controller.calls.filter(([kind]) => kind === 'render').length, 1)
  assert.equal(cgl.canvasWidth, undefined)
  op.onDelete()
})

test('a string-valued canvas size that equals the active size is not a resize', async () => {
  const harness = createFakeCablesOp()
  const controller = createController({ activeSize: { height: 360, width: 640 } })
  const scheduler = createManualScheduler()
  installProgramOp(harness.op, {
    CGL: createFakeCGLNamespace(),
    createProgramController: () => controller,
    facade: {},
    scheduleMicrotask: scheduler.schedule,
  })
  scheduler.flush()
  await flushPromises()
  // Cables can report CSS pixel strings; numerically identical is identical.
  harness.cgl.canvasWidth = '640'
  harness.cgl.canvasHeight = '360'

  await fireRender(harness.op, controller)

  assert.equal(controller.calls.filter(([kind]) => kind === 'setSize').length, 0)
  assert.equal(controller.calls.filter(([kind]) => kind === 'render').length, 1)
  harness.op.onDelete()
})

test('a real canvas resize is requested once, then rendered', async () => {
  const harness = createFakeCablesOp()
  const controller = createController({ activeSize: { height: 360, width: 640 } })
  const scheduler = createManualScheduler()
  installProgramOp(harness.op, {
    CGL: createFakeCGLNamespace(),
    createProgramController: () => controller,
    facade: {},
    scheduleMicrotask: scheduler.schedule,
  })
  scheduler.flush()
  await flushPromises()
  harness.cgl.canvasWidth = 800
  harness.cgl.canvasHeight = 600

  await fireRender(harness.op, controller)

  const resizes = controller.calls.filter(([kind]) => kind === 'setSize').map(([, size]) => size)
  assert.deepEqual(resizes, [{ height: 600, mode: 'canvas', width: 800 }])
  assert.equal(controller.calls.filter(([kind]) => kind === 'render').length, 1)
  harness.op.onDelete()
})

async function settle(controller, frames) {
  for (let frame = 0; frame < frames; frame += 1) {
    await flushPromises()
    await new Promise((resolve) => setImmediate(resolve))
  }
  return controller.calls
}

test('a fractional canvas size is promoted instead of re-requested every frame', async () => {
  const harness = createFakeCablesOp()
  const controller = createController({ activeSize: { height: 360, width: 640 } })
  const scheduler = createManualScheduler()
  installProgramOp(harness.op, {
    CGL: createFakeCGLNamespace(),
    createProgramController: () => controller,
    facade: {},
    scheduleMicrotask: scheduler.schedule,
  })
  scheduler.flush()
  await flushPromises()
  // CSS pixels are fractional; the controller floors what it allocates, so this
  // request differs from the initial 640x360 once both sides are floored.
  harness.cgl.canvasWidth = 800.5
  harness.cgl.canvasHeight = 600.5

  for (let frame = 0; frame < 4; frame += 1) {
    harness.op.input('Render').fire()
    await settle(controller, 6)
  }

  const resizes = controller.calls.filter(([kind]) => kind === 'setSize')
  // One resize for the first frame; later frames must not request it again.
  assert.equal(resizes.length, 1)
  assert.deepEqual(resizes[0][1], { height: 600.5, mode: 'canvas', width: 800.5 })
  assert.equal(controller.calls.filter(([kind]) => kind === 'render').length, 4)
  harness.op.onDelete()
})

test('a fractional canvas size matching the allocated pixels requests no resize', async () => {
  const harness = createFakeCablesOp()
  const controller = createController({ activeSize: { height: 360, width: 640 } })
  const scheduler = createManualScheduler()
  installProgramOp(harness.op, {
    CGL: createFakeCGLNamespace(),
    createProgramController: () => controller,
    facade: {},
    scheduleMicrotask: scheduler.schedule,
  })
  scheduler.flush()
  await flushPromises()
  harness.cgl.canvasWidth = 640.5
  harness.cgl.canvasHeight = 360.5

  await fireRender(harness.op, controller)

  assert.equal(controller.calls.filter(([kind]) => kind === 'setSize').length, 0)
  assert.equal(controller.calls.filter(([kind]) => kind === 'render').length, 1)
  harness.op.onDelete()
})

test('a symbol-valued canvas dimension cannot abort the render callback', async () => {
  const harness = createFakeCablesOp()
  const controller = createController({ activeSize: { height: 360, width: 640 } })
  const scheduler = createManualScheduler()
  installProgramOp(harness.op, {
    CGL: createFakeCGLNamespace(),
    createProgramController: () => controller,
    facade: {},
    scheduleMicrotask: scheduler.schedule,
  })
  scheduler.flush()
  await flushPromises()
  // Number(symbol) throws; unguarded it escapes the Render trigger entirely.
  harness.cgl.canvasWidth = Symbol('width')
  harness.cgl.canvasHeight = Symbol('height')

  assert.doesNotThrow(() => harness.op.input('Render').fire())
  await settle(controller, 6)

  assert.equal(controller.calls.filter(([kind]) => kind === 'setSize').length, 0)
  assert.equal(controller.calls.filter(([kind]) => kind === 'render').length, 1)
  assert.equal(harness.op.output('Error').get(), '')
  harness.op.onDelete()
})

test('prototype pollution cannot supply a render state or a finished render', async () => {
  const harness = createFakeCablesOp()
  const controller = createController({ activeSize: { height: 360, width: 640 } })
  const texture = { tex: 'published' }
  controller.render = (time) => {
    controller.calls.push(['render', time])
    // No own state keys at all: the state must come from the controller.
    return Promise.resolve({ rendered: false, reason: 'skipped' })
  }
  const scheduler = createManualScheduler()
  installProgramOp(harness.op, {
    CGL: createFakeCGLNamespace(),
    createProgramController: () => controller,
    facade: {},
    scheduleMicrotask: scheduler.schedule,
  })
  scheduler.flush()
  await flushPromises()
  controller.getState().texture = texture

  Object.prototype.error = 'polluted'
  Object.prototype.state = { error: 'polluted-state', ready: false, texture: null }
  Object.prototype.texture = null
  try {
    harness.op.input('Render').fire()
    await settle(controller, 6)

    assert.equal(harness.op.output('Error').get(), '')
    assert.equal(harness.op.output('Texture').get(), texture)
  } finally {
    delete Object.prototype.error
    delete Object.prototype.state
    delete Object.prototype.texture
  }
  harness.op.onDelete()
})

test('an inherited `rendered` cannot trigger Next', async () => {
  const harness = createFakeCablesOp()
  const controller = createController({ activeSize: { height: 360, width: 640 } })
  // The controller reports no own `rendered` key at all, so only the polluted
  // prototype could supply one.
  controller.render = (time) => {
    controller.calls.push(['render', time])
    return Promise.resolve({ reason: 'skipped' })
  }
  const scheduler = createManualScheduler()
  installProgramOp(harness.op, {
    CGL: createFakeCGLNamespace(),
    createProgramController: () => controller,
    facade: {},
    scheduleMicrotask: scheduler.schedule,
  })
  scheduler.flush()
  await flushPromises()

  const nextTriggers = () =>
    harness.op.events.filter((event) => event.direction === 'output' &&
      event.name === 'Next' && event.type === 'trigger').length

  Object.prototype.rendered = true
  try {
    harness.op.input('Render').fire()
    await settle(controller, 6)
    assert.equal(controller.calls.filter(([kind]) => kind === 'render').length, 1)
    assert.equal(nextTriggers(), 0, 'an inherited `rendered` must not complete a render')
  } finally {
    delete Object.prototype.rendered
  }

  // An own `rendered: true` still advances the chain, even with a polluted
  // prototype trying to say otherwise.
  controller.render = (time) => {
    controller.calls.push(['render', time])
    return Promise.resolve({ rendered: true })
  }
  Object.prototype.rendered = false
  try {
    harness.op.input('Render').fire()
    await settle(controller, 6)
  } finally {
    delete Object.prototype.rendered
  }
  assert.equal(nextTriggers(), 1, 'an own `rendered: true` must complete the render')
  harness.op.onDelete()
})

test('a sub-pixel canvas resolves to one pixel and renders instead of resizing forever', async () => {
  const harness = createFakeCablesOp()
  const controller = createController({ activeSize: { height: 360, width: 640 } })
  const scheduler = createManualScheduler()
  installProgramOp(harness.op, {
    CGL: createFakeCGLNamespace(),
    createProgramController: () => controller,
    facade: {},
    scheduleMicrotask: scheduler.schedule,
  })
  scheduler.flush()
  await flushPromises()
  // The controller clamps a sub-pixel request up to 1x1; comparing the raw
  // floor of 0 could never match its reported active size.
  harness.cgl.canvasWidth = 0.5
  harness.cgl.canvasHeight = 0.5

  harness.op.input('Render').fire()
  await settle(controller, 6)

  const resizes = controller.calls.filter(([kind]) => kind === 'setSize').map(([, size]) => size)
  assert.deepEqual(resizes, [{ height: 0.5, mode: 'canvas', width: 0.5 }])
  assert.deepEqual(controller.getState().activeSize, { height: 1, mode: 'canvas', width: 1 })
  assert.equal(controller.calls.filter(([kind]) => kind === 'render').length, 1)
  harness.op.onDelete()
})
