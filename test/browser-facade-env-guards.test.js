import assert from 'node:assert/strict'
import { test } from 'node:test'

globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis
globalThis.document ||= {
  body: { appendChild() {} },
  createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
  createElementNS: () => ({ style: {} }),
  head: { appendChild() {} },
}

const { installProgramOp } = await import('../src/browser.js')
const { createFakeCablesOp, createFakeCGLNamespace } = await import(
  './support/fake-cables-op.js'
)

function fakeController() {
  const calls = []
  return {
    calls,
    configure: (configuration) => {
      calls.push(['configure', configuration])
      return Promise.resolve({})
    },
    dispose: () => Promise.resolve({}),
    getState: () => ({}),
    render: () => Promise.resolve({ rendered: true, state: {} }),
    reset: () => Promise.resolve({}),
    setAudioState: () => ({}),
    setInputTexture: () => Promise.resolve({}),
    setMidiState: () => ({}),
  }
}

function harness(env) {
  const { cgl, op } = createFakeCablesOp()
  const CGL = createFakeCGLNamespace()
  const options = { env, installation: undefined, op }
  options.installation = installProgramOp(op, { CGL, cgl, ...env })
  return options
}

test('browser facade treats a missing env as an empty env', () => {
  const missing = harness(undefined)
  assert.equal(typeof missing.installation.controller, 'object')
  assert.equal(missing.op.uiErrors.get('noisemaker'), null)

  const { cgl, op } = createFakeCablesOp()
  const CGL = createFakeCGLNamespace()
  const spy = fakeController()
  const narrow = installProgramOp(op, { CGL, cgl, createProgramController: () => spy })
  assert.equal(narrow.controller, spy)
})

test('browser facade rejects a non-object env instead of failing obscurely', () => {
  for (const env of [null, 'facade', 7, true]) {
    const { op } = createFakeCablesOp()
    assert.throws(
      () => installProgramOp(op, env),
      (error) => {
        assert.ok(error instanceof TypeError)
        assert.equal(error.message, 'env must be an object')
        return true
      },
      `env ${JSON.stringify(env)} must be rejected`,
    )
    assert.equal(op.inputs.length, 0, 'rejection happens before any port is created')
  }
})

test('browser facade ignores non-callable overrides so defaults stay usable', () => {
  const { installation, op } = harness({
    facade: { createProgramController: 'not-a-function', loadEngine: 42 },
  })
  assert.equal(typeof installation.controller, 'object')
  assert.notEqual(installation.controller, null)
  assert.equal(op.uiErrors.get('noisemaker'), null)
})

test('browser facade prefers callable env overrides over facade members', () => {
  const envController = fakeController()
  const facadeController = fakeController()
  const { cgl, op } = createFakeCablesOp()
  const CGL = createFakeCGLNamespace()

  const fromEnv = installProgramOp(op, {
    CGL,
    cgl,
    createProgramController: () => envController,
    facade: { createProgramController: () => facadeController },
  })
  assert.equal(fromEnv.controller, envController)

  const facadeOnly = installProgramOp(createFakeCablesOp().op, {
    CGL,
    cgl,
    facade: { createProgramController: () => facadeController },
  })
  assert.equal(facadeOnly.controller, facadeController)
})

test('browser facade tolerates a non-object facade member holder', () => {
  const controller = fakeController()
  const { op } = createFakeCablesOp()
  const installation = installProgramOp(op, {
    CGL: createFakeCGLNamespace(),
    createProgramController: () => controller,
    facade: 7,
  })
  assert.equal(installation.controller, controller)
  assert.equal(op.uiErrors.get('noisemaker'), null)
})
