import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  cablesCoreCompatibility,
  createCGLCacheInvalidator,
  invalidateCGLCaches,
  UnsupportedCGLCacheShapeError,
} from '../src/runtime/cgl-cache.js'

const PIN = 'd9c551c8b0d167ff7d8f00695636905214763711'

function meshNamespace(lastMesh = { id: 'cached-mesh' }) {
  return { MESH: { lastMesh } }
}

function assertUnsupported(error, { missing = [], unusable = {} } = {}) {
  assert.ok(error instanceof UnsupportedCGLCacheShapeError)
  assert.ok(error instanceof Error)
  assert.equal(error.name, 'UnsupportedCGLCacheShapeError')
  assert.equal(error.code, 'ERR_UNSUPPORTED_CGL_CACHE_SHAPE')
  assert.equal(error.pinnedCoreCommit, PIN)
  assert.deepEqual(error.missing, missing)
  assert.deepEqual(error.unusable, unusable)
  assert.match(error.message, /^Unsupported Cables CGL cache shape;/)
  assert.ok(error.message.endsWith(`(expected core ${PIN})`))
  for (const [slot, reason] of Object.entries(unusable)) {
    assert.ok(error.message.includes(`${slot} is ${reason}`), `${slot} named in ${error.message}`)
  }
  return true
}

test('a frozen cgl is rejected before any mutation instead of failing after restore', () => {
  const cgl = Object.freeze({ currentProgram: { id: 'program' } })
  const CGL = meshNamespace()

  assert.throws(
    () => createCGLCacheInvalidator(cgl, { CGL }),
    (error) => assertUnsupported(error, { unusable: { currentProgram: 'read-only' } }),
  )
  assert.throws(() => invalidateCGLCaches(cgl, { CGL }), UnsupportedCGLCacheShapeError)
  assert.deepEqual(cgl.currentProgram, { id: 'program' }, 'the frozen slot is untouched')
  assert.deepEqual(CGL.MESH.lastMesh, { id: 'cached-mesh' }, 'no mesh slot was cleared either')
})

test('a frozen CGL.MESH names the mesh slot in the diagnostic', () => {
  const meshCache = Object.freeze({ lastMesh: { id: 'mesh' } })
  const cgl = { currentProgram: { id: 'program' } }

  assert.throws(
    () => createCGLCacheInvalidator(cgl, { CGL: { MESH: meshCache } }),
    (error) => assertUnsupported(error, { unusable: { 'CGL.MESH.lastMesh': 'read-only' } }),
  )
  assert.deepEqual(cgl.currentProgram, { id: 'program' })
})

test('getter-only slots without a setter are unassignable and clear nothing', () => {
  const getterOnly = {}
  Object.defineProperty(getterOnly, 'currentProgram', {
    configurable: true,
    get: () => ({ id: 'program' }),
  })
  assert.throws(
    () => createCGLCacheInvalidator(getterOnly, { CGL: meshNamespace() }),
    (error) => assertUnsupported(error, { unusable: { currentProgram: 'read-only' } }),
  )

  const meshCache = {}
  Object.defineProperty(meshCache, 'lastMesh', {
    configurable: true,
    get: () => ({ id: 'mesh' }),
  })
  assert.throws(
    () => createCGLCacheInvalidator({ currentProgram: null }, { CGL: { MESH: meshCache } }),
    (error) => assertUnsupported(error, { unusable: { 'CGL.MESH.lastMesh': 'read-only' } }),
  )
})

test('a setter-only accessor slot is accepted and cleared through its setter', () => {
  const writes = []
  const cgl = { currentProgram: { id: 'program' } }
  Object.defineProperty(cgl, 'currentProgram', {
    configurable: true,
    get: () => ({ id: 'program' }),
    set: (value) => { writes.push(value) },
  })
  const meshCache = { lastMesh: { id: 'mesh' } }
  const meshWrites = []
  Object.defineProperty(meshCache, 'lastMesh', {
    configurable: true,
    get: () => ({ id: 'mesh' }),
    set: (value) => { meshWrites.push(value) },
  })

  invalidateCGLCaches(cgl, { CGL: { MESH: meshCache } })
  assert.deepEqual(writes, [null])
  assert.deepEqual(meshWrites, [null])
})

test('an unreadable descriptor fails closed instead of throwing during invalidation', () => {
  const cgl = new Proxy({ currentProgram: { id: 'program' } }, {
    getOwnPropertyDescriptor() {
      throw new Error('descriptor trap exploded')
    },
  })
  assert.throws(
    () => createCGLCacheInvalidator(cgl, { CGL: meshNamespace() }),
    (error) => assertUnsupported(error, { unusable: { currentProgram: 'unreadable' } }),
  )
  // A throwing namespace read is treated as an absent namespace, not a crash.
  const hostileNamespace = new Proxy({}, { get: () => { throw new Error('CGL get trap') } })
  assert.throws(
    () => createCGLCacheInvalidator({ currentProgram: null }, { CGL: hostileNamespace }),
    (error) => assertUnsupported(error, { missing: ['CGL.MESH.lastMesh'] }),
  )
})

test('a cyclic prototype chain terminates and fails closed', () => {
  const loop = new Proxy({}, {
    getPrototypeOf: () => loop,
    has: () => true,
  })
  const cgl = { currentProgram: { id: 'program' } }
  Object.setPrototypeOf(cgl, loop)
  cgl.currentProgram = undefined
  delete cgl.currentProgram

  assert.throws(
    () => createCGLCacheInvalidator(cgl, { CGL: meshNamespace() }),
    (error) => assertUnsupported(error, { unusable: { currentProgram: 'unreadable' } }),
  )
})

test('missing slots keep the original message, missing list, and code', () => {
  assert.throws(
    () => createCGLCacheInvalidator({}, { CGL: { MESH: {} } }),
    (error) => {
      assert.equal(
        error.message,
        `Unsupported Cables CGL cache shape; missing currentProgram, CGL.MESH.lastMesh ` +
        `(expected core ${PIN})`,
      )
      return assertUnsupported(error, { missing: ['currentProgram', 'CGL.MESH.lastMesh'] })
    },
  )
  assert.throws(
    () => createCGLCacheInvalidator(undefined, {}),
    (error) => assertUnsupported(error, { missing: ['currentProgram', 'CGL.MESH.lastMesh'] }),
  )
})

test('missing and unassignable slots are reported together', () => {
  const cgl = Object.freeze({ currentProgram: { id: 'program' } })
  assert.throws(
    () => createCGLCacheInvalidator(cgl, { CGL: { MESH: {} } }),
    (error) => {
      assertUnsupported(error, {
        missing: ['CGL.MESH.lastMesh'],
        unusable: { currentProgram: 'read-only' },
      })
      assert.match(error.message, /missing CGL\.MESH\.lastMesh; currentProgram is read-only/)
      return true
    },
  )
  // A frozen object that never had the slot is missing, not read-only.
  assert.throws(
    () => createCGLCacheInvalidator(Object.freeze({}), { CGL: meshNamespace() }),
    (error) => assertUnsupported(error, { missing: ['currentProgram'] }),
  )
})

test('supported inherited slots stay valid and are cleared to null', () => {
  const programOwner = { currentProgram: { id: 'program' } }
  const cgl = Object.create(programOwner)
  const meshOwner = { lastMesh: { id: 'mesh' } }
  const CGL = { MESH: Object.create(meshOwner) }

  invalidateCGLCaches(cgl, { CGL })
  assert.equal(cgl.currentProgram, null, 'the inherited slot now reads null on the receiver')
  assert.equal(
    Object.hasOwn(cgl, 'currentProgram'),
    true,
    'clearing shadows the inherited slot instead of writing to the prototype',
  )
  assert.deepEqual(programOwner.currentProgram, { id: 'program' }, 'the prototype is untouched')
  assert.equal(CGL.MESH.lastMesh, null, 'clearing shadows the inherited slot on the receiver')
  assert.deepEqual(meshOwner.lastMesh, { id: 'mesh' }, 'the prototype object itself is untouched')

  // An inherited accessor with a setter remains supported as well.
  const stored = { id: 'accessor-program' }
  const accessorOwner = {
    get currentProgram() { return stored },
    set currentProgram(value) { this.written = value },
  }
  const inheritedAccessor = Object.create(accessorOwner)
  invalidateCGLCaches(inheritedAccessor, { CGL: meshNamespace(null) })
  assert.equal(inheritedAccessor.written, null, 'the inherited setter ran with the receiver as this')
  assert.deepEqual(inheritedAccessor.currentProgram, { id: 'accessor-program' }, 'getter unchanged')
})

test('boundary slot values are cleared to null', () => {
  for (const value of [0, -0, Number.NaN, Number.POSITIVE_INFINITY, undefined, 0n, '']) {
    const cgl = { currentProgram: value, lastMesh: value }
    const CGL = meshNamespace(value)
    invalidateCGLCaches(cgl, { CGL })
    assert.equal(cgl.currentProgram, null, `cgl.currentProgram cleared from ${String(value)}`)
    assert.equal(CGL.MESH.lastMesh, null)
    assert.equal(cgl.lastMesh, null)
  }
})

test('the optional cgl.lastMesh alias is cleared only when it is assignable', () => {
  const cgl = { currentProgram: { id: 'program' }, lastMesh: { id: 'alias' } }
  const CGL = meshNamespace()
  invalidateCGLCaches(cgl, { CGL })
  assert.equal(cgl.currentProgram, null)
  assert.equal(CGL.MESH.lastMesh, null)
  assert.equal(cgl.lastMesh, null, 'the assignable compat alias is cleared')

  const getterOnlyAlias = { currentProgram: { id: 'p' } }
  Object.defineProperty(getterOnlyAlias, 'lastMesh', { configurable: true, get: () => 'kept' })
  invalidateCGLCaches(getterOnlyAlias, { CGL: meshNamespace() })
  assert.equal(getterOnlyAlias.lastMesh, 'kept', 'an unassignable alias is left alone')
  assert.equal(getterOnlyAlias.currentProgram, null)

  const frozenAlias = Object.freeze({ currentProgram: null, lastMesh: { id: 'frozen' } })
  assert.throws(
    () => invalidateCGLCaches(frozenAlias, { CGL: meshNamespace() }),
    UnsupportedCGLCacheShapeError,
    'a frozen cgl is still fail-closed through currentProgram',
  )
  assert.deepEqual(frozenAlias.lastMesh, { id: 'frozen' })
})

test('an invalidation failure names its slot and keeps the original error identity', () => {
  const failure = new TypeError('setter refused to clear')
  const cgl = { currentProgram: { id: 'program' } }
  Object.defineProperty(cgl, 'currentProgram', {
    configurable: true,
    get: () => ({ id: 'program' }),
    set: () => { throw failure },
  })
  const CGL = meshNamespace()

  const invalidate = createCGLCacheInvalidator(cgl, { CGL })
  assert.throws(
    () => invalidate(),
    (error) => {
      assert.ok(error instanceof AggregateError)
      assert.match(error.message, /^CGL cache invalidation failed: .*currentProgram/)
      assert.equal(error.errors.length, 1)
      assert.equal(error.errors[0], failure, 'the thrown error is not wrapped')
      assert.equal(error.errors[0].cacheSlot, 'currentProgram')
      return true
    },
  )
  assert.equal(CGL.MESH.lastMesh, null, 'the remaining slots were still attempted')
})

test('a thrown error whose message accessor throws is still labelled with its slot', () => {
  // Reading `.message` for the diagnostic must not replace the collected
  // failures with a raw secondary error after GL state was already restored.
  const hostile = { get message() { throw new Error('message getter exploded') } }
  const cgl = { currentProgram: { id: 'program' } }
  Object.defineProperty(cgl, 'currentProgram', {
    configurable: true,
    get: () => ({ id: 'program' }),
    set: () => { throw hostile },
  })
  const CGL = meshNamespace()

  assert.throws(
    () => invalidateCGLCaches(cgl, { CGL }),
    (error) => {
      assert.ok(error instanceof AggregateError, 'the primary failure is still aggregated')
      assert.equal(error.errors.length, 1)
      assert.equal(error.errors[0], hostile)
      assert.equal(error.errors[0].cacheSlot, 'currentProgram')
      assert.match(error.message, /currentProgram \(unreadable error\)/)
      return true
    },
  )
  assert.equal(CGL.MESH.lastMesh, null)
})

test('a thrown value that is not a string cannot escape the diagnostics path', () => {
  // `describeError`'s result is interpolated into the AggregateError message
  // outside its own guard, so a non-string message (a symbol, or an object
  // whose conversion throws) must be converted inside that guard. Otherwise
  // the conversion error escapes `attempt()` and the aggregate, the slot name
  // and the original failure identity are all lost after GL state was restored.
  const throwingToString = { message: { toString() { throw new Error('tostring boom') } } }
  for (const [thrown, detail] of [
    [{ message: Symbol('sm') }, /currentProgram \(Symbol\(sm\)\)$/],
    [throwingToString, /currentProgram \(unreadable error\)$/],
    [{ message: 42 }, /currentProgram \(42\)$/],
    [{ message: null }, /currentProgram \(\[object Object\]\)$/],
    ['plain string reason', /currentProgram \(plain string reason\)$/],
    [Object.create(null), /currentProgram \(unreadable error\)$/],
  ]) {
    const cgl = { currentProgram: { id: 'program' } }
    Object.defineProperty(cgl, 'currentProgram', {
      configurable: true,
      get: () => ({ id: 'program' }),
      set: () => { throw thrown },
    })
    const CGL = meshNamespace()

    assert.throws(
      () => invalidateCGLCaches(cgl, { CGL }),
      (error) => {
        assert.ok(error instanceof AggregateError, 'the primary failure is still aggregated')
        assert.equal(error.errors.length, 1, `${String(detail)} keeps every failure`)
        assert.equal(error.errors[0], thrown, 'failure identity is preserved')
        assert.match(error.message, /^CGL cache invalidation failed: currentProgram \(/)
        assert.match(error.message, detail)
        return true
      },
      `thrown value: ${String(detail)}`,
    )
    assert.equal(CGL.MESH.lastMesh, null, 'the remaining slots were still cleared')
  }
})

test('the custom invalidator runs last, sees the resolved namespace, and honours failures', () => {
  const order = []
  const cgl = { currentProgram: { id: 'program' } }
  const CGL = meshNamespace()
  const seen = []
  invalidateCGLCaches(cgl, {
    CGL,
    cacheInvalidator: (context) => {
      order.push(['custom', cgl.currentProgram, CGL.MESH.lastMesh])
      seen.push(context)
    },
  })
  assert.deepEqual(order, [['custom', null, null]])
  assert.equal(seen[0].CGL, CGL)
  assert.equal(seen[0].cgl, cgl)
  assert.deepEqual(seen[0].missing, [], 'the always-present missing list is restored')
  assert.equal(Object.hasOwn(seen[0], 'missing'), true)

  const customFailure = new Error('custom invalidator failed')
  const failing = { currentProgram: { id: 'program' } }
  assert.throws(
    () => invalidateCGLCaches(failing, {
      CGL: meshNamespace(),
      cacheInvalidator: () => { throw customFailure },
    }),
    (error) => {
      assert.ok(error instanceof AggregateError)
      assert.match(error.message, /cacheInvalidator/)
      assert.equal(error.errors[0], customFailure)
      return true
    },
  )
  assert.equal(failing.currentProgram, null, 'slots are cleared before the hook runs')
})

test('options are preflighted with the withGLState wording before any slot is probed', () => {
  for (const options of [null, 0, 'options', false]) {
    assert.throws(
      () => createCGLCacheInvalidator({ currentProgram: null }, options),
      { name: 'TypeError', message: 'options must be an object' },
    )
    assert.throws(
      () => invalidateCGLCaches({ currentProgram: null }, options),
      { name: 'TypeError', message: 'options must be an object' },
    )
  }
  assert.throws(
    () => createCGLCacheInvalidator({ currentProgram: null }, { cacheInvalidator: 'nope' }),
    (error) => error instanceof TypeError && /cacheInvalidator must be a function/.test(error.message),
  )
  assert.equal(
    typeof createCGLCacheInvalidator({ CGL: meshNamespace(), currentProgram: null }, undefined),
    'function',
    'options stay optional',
  )

  const cgl = { CGL: meshNamespace(), currentProgram: { id: 'program' } }
  invalidateCGLCaches(cgl)
  assert.equal(cgl.currentProgram, null)
  assert.equal(cgl.CGL.MESH.lastMesh, null)
})

test('a sealed receiver with only inherited slots fails closed before mutation', () => {
  const programOwner = { currentProgram: { id: 'program' } }
  const cgl = Object.create(programOwner)
  Object.preventExtensions(cgl)
  const meshCache = { lastMesh: { id: 'mesh' } }

  assert.throws(
    () => createCGLCacheInvalidator(cgl, { CGL: { MESH: meshCache } }),
    (error) => assertUnsupported(error, { unusable: { currentProgram: 'unassignable' } }),
  )
  assert.deepEqual(meshCache.lastMesh, { id: 'mesh' }, 'no other slot is cleared either')
  assert.equal(Object.hasOwn(cgl, 'currentProgram'), false)
  assert.deepEqual(programOwner.currentProgram, { id: 'program' })

  // An own writable slot on a sealed receiver is still cleared in place.
  const sealed = Object.preventExtensions({ currentProgram: { id: 'own' } })
  invalidateCGLCaches(sealed, { CGL: meshNamespace() })
  assert.equal(sealed.currentProgram, null)

  // A sealed receiver whose inherited slot is an accessor with a setter works:
  // the setter runs on the receiver and needs no new own property.
  const writes = []
  const accessorOwner = {
    get currentProgram() { return 'kept' },
    set currentProgram(value) { writes.push(value) },
  }
  const sealedAccessor = Object.preventExtensions(Object.create(accessorOwner))
  invalidateCGLCaches(sealedAccessor, { CGL: meshNamespace() })
  assert.deepEqual(writes, [null])
})

test('no mutation happens when the shape is unsupported, and the pin stays exported', () => {
  const cgl = Object.freeze({ currentProgram: { id: 'program' } })
  const CGL = meshNamespace()
  let customCalled = false
  assert.throws(
    () => invalidateCGLCaches(cgl, {
      CGL,
      cacheInvalidator: () => { customCalled = true },
    }),
    UnsupportedCGLCacheShapeError,
  )
  assert.equal(customCalled, false, 'the preflight runs before any hook')
  assert.deepEqual(CGL.MESH.lastMesh, { id: 'cached-mesh' })

  assert.deepEqual(cablesCoreCompatibility, {
    commit: PIN,
    meshCache: 'CGL.MESH.lastMesh',
    programCache: 'cgl.currentProgram',
  })
  assert.equal(Object.isFrozen(cablesCoreCompatibility), true)
})
