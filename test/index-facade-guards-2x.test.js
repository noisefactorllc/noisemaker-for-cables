import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createProgramController } from '../src/controller/program-controller.js'
import { captureGLState, restoreGLState, withGLState } from '../src/runtime/gl-state.js'
import { createFakeWebGL2 } from './support/fake-webgl2.js'

// The vendor bundle reads HTMLElement while it evaluates, so the facade can
// only be imported once a DOM surface exists (same convention as the other
// facade-level suites).
globalThis.HTMLElement ||= class {}
globalThis.customElements ||= {
  define() {},
  get() {},
  whenDefined() {
    return Promise.resolve()
  },
}
globalThis.window ||= globalThis
globalThis.document ||= {
  createElement() {
    return { appendChild() {}, getContext() { return null }, setAttribute() {}, style: {} }
  },
  head: { appendChild() {} },
  body: { appendChild() {} },
}

const facade = await import('../src/index.js')

function controllerOptions() {
  return {
    bindInputTexture() {},
    cgl: { gl: {} },
    capabilityInspector: () => ({}),
    createOutputTexture() {},
    destroyOutputTexture() {},
    engineLoader: async () => ({}),
    outputCopierFactory() {},
    prepareGLState() {},
    stateGuard() {},
  }
}

function countingGl() {
  const gl = createFakeWebGL2()
  const reads = []
  return {
    gl: new Proxy(gl, {
      get(target, key) {
        reads.push(key)
        return target[key]
      },
    }),
    reads,
  }
}

test('facade exposes exactly the five bridge APIs it re-exports', () => {
  assert.deepEqual(
    Object.keys(facade).sort(),
    ['CablesWebGL2Backend', 'captureGLState', 'createProgramController',
      'restoreGLState', 'withGLState'],
  )
  assert.equal('default' in facade, false)
})

test('facade bindings are the identical objects from their source modules', () => {
  assert.equal(facade.createProgramController, createProgramController)
  assert.equal(facade.captureGLState, captureGLState)
  assert.equal(facade.restoreGLState, restoreGLState)
  assert.equal(facade.withGLState, withGLState)
})

test('withGLState rejects a non-callable callback before reading GL state', () => {
  for (const callback of [null, undefined, 0, 'draw', {}, []]) {
    const { gl, reads } = countingGl()
    assert.throws(() => withGLState(gl, {}, callback), {
      name: 'TypeError',
      message: 'callback must be a function',
    })
    assert.deepEqual(reads, [])
  }
})

test('captureGLState rejects a missing context instead of probing it', () => {
  for (const gl of [null, undefined, 0, 'gl']) {
    assert.throws(() => captureGLState(gl), { name: 'TypeError' })
  }
})

test('restoreGLState names a missing context or snapshot', () => {
  const gl = createFakeWebGL2()
  for (const snapshot of [null, undefined]) {
    assert.throws(() => restoreGLState(gl, snapshot), {
      name: 'TypeError',
      message: 'snapshot must be an object',
    })
  }
  assert.throws(() => restoreGLState(null, { bindings: {}, parameters: {} }), {
    name: 'TypeError',
    message: 'gl must be a WebGL2 context object',
  })
  assert.throws(() => restoreGLState(gl, { bindings: {}, parameters: null }), {
    name: 'TypeError',
    message: 'snapshot.parameters must be an object',
  })
  assert.throws(() => restoreGLState(gl, { bindings: null, parameters: {} }), {
    name: 'TypeError',
    message: 'snapshot.bindings must be an object',
  })
})

test('restoreGLState round-trips a capture without reporting failures', () => {
  const gl = createFakeWebGL2()
  gl.drawBuffers([gl.COLOR_ATTACHMENT1])
  const snapshot = captureGLState(gl)
  assert.equal(restoreGLState(gl, snapshot), undefined)
  assert.equal(gl.getParameter(gl.DRAW_BUFFER0), gl.COLOR_ATTACHMENT1)
})

function writeCountingGl() {
  const gl = createFakeWebGL2()
  const writes = []
  for (const name of ['activeTexture', 'bindFramebuffer', 'bindTexture', 'disable',
    'enable', 'useProgram', 'viewport']) {
    const original = gl[name]
    gl[name] = (...args) => {
      writes.push(name)
      return original.apply(gl, args)
    }
  }
  return { gl, writes }
}

test('options guards name a non-object options argument', () => {
  const gl = createFakeWebGL2()
  for (const options of [null, 0, 'options', false]) {
    assert.throws(() => captureGLState(gl, options), {
      name: 'TypeError',
      message: 'options must be an object',
    })
    assert.throws(() => withGLState(gl, {}, () => 1, options), {
      name: 'TypeError',
      message: 'options must be an object',
    })
  }
  assert.doesNotThrow(() => captureGLState(gl, undefined))
  assert.doesNotThrow(() => captureGLState(gl, {}))
})

test('withGLState validates options before touching GL state', () => {
  const { gl, reads } = countingGl()
  assert.throws(() => withGLState(gl, {}, () => 1, null), {
    name: 'TypeError',
    message: 'options must be an object',
  })
  assert.deepEqual(reads, [])
})

test('restoreGLState rejects a malformed snapshot before mutating the context', () => {
  const captured = captureGLState(createFakeWebGL2())
  const withoutUnits = { ...captured }
  delete withoutUnits.textureUnits

  for (const snapshot of [
    withoutUnits,
    { ...captured, textureUnits: 'units' },
    { ...captured, textureUnits: null },
  ]) {
    const { gl, writes } = writeCountingGl()
    assert.throws(() => restoreGLState(gl, snapshot), {
      name: 'TypeError',
      message: 'snapshot.textureUnits must be an array',
    })
    assert.deepEqual(writes, [], 'a rejected snapshot must not leave a partial restore')
  }

  for (const enables of [null, 'enables']) {
    const { gl, writes } = writeCountingGl()
    assert.throws(() => restoreGLState(gl, { ...captured, enables }), {
      name: 'TypeError',
      message: 'snapshot.enables must be an object',
    })
    assert.deepEqual(writes, [])
  }

  for (const pixelStore of [null, 'pixelStore']) {
    const { gl, writes } = writeCountingGl()
    assert.throws(() => restoreGLState(gl, { ...captured, pixelStore }), {
      name: 'TypeError',
      message: 'snapshot.pixelStore must be an object',
    })
    assert.deepEqual(writes, [])
  }

  const { gl } = writeCountingGl()
  assert.equal(restoreGLState(gl, captured), undefined, 'a captured snapshot still restores')
})

test('createProgramController rejects null and non-object options', () => {
  for (const options of [0, 'controller', true]) {
    assert.throws(() => createProgramController(options), {
      name: 'TypeError',
      message: 'cgl.gl is required',
    })
  }
  for (const cgl of [null, undefined, {}, 0, 'cgl']) {
    assert.throws(() => createProgramController({ ...controllerOptions(), cgl }), {
      name: 'TypeError',
      message: 'cgl.gl is required',
    })
  }
  assert.throws(() => createProgramController({ ...controllerOptions(), cgl: { gl: null } }), {
    name: 'TypeError',
    message: 'cgl.gl is required',
  })
  assert.doesNotThrow(() => createProgramController(controllerOptions()))
})
