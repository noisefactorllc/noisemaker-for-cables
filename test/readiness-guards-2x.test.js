// Edge-case guards for src/runtime/readiness.js: a bootstrap that returns a
// suspended generator, values that merely look like one, hostile results, and
// boundary readiness values. Pure CPU, no browser or GPU.
import assert from 'node:assert/strict'
import { setImmediate as waitForImmediate } from 'node:timers/promises'
import { test } from 'node:test'

import { createLazyReadiness } from '../src/runtime/readiness.js'

const SUSPENDED = {
  name: 'TypeError',
  message: /^bootstrap must settle with a readiness value, not a suspended generator$/,
}

test('a generator bootstrap cannot settle the gate as ready', async () => {
  // The body never runs for a generator call, so a cached "ready" would let
  // callers proceed with nothing registered.
  let bodyRuns = 0
  const ensureReady = createLazyReadiness(function* boot() {
    bodyRuns += 1
    yield 'registered'
  })

  const readiness = ensureReady()
  assert.ok(readiness instanceof Promise)
  await assert.rejects(readiness, SUSPENDED)
  assert.equal(bodyRuns, 0, 'the guard must reject without driving the body')
  assert.notEqual(ensureReady(), readiness, 'the rejection must not stay cached')
})

test('an async generator result is guarded the same way, and a retry can succeed', async () => {
  let attempts = 0
  const ensureReady = createLazyReadiness(async () => {
    attempts += 1
    if (attempts === 1) return (async function* suspended() {})()
    return 'registered'
  })
  await assert.rejects(ensureReady(), SUSPENDED)
  assert.equal(await ensureReady(), 'registered')
  assert.equal(attempts, 2)
})

test('a promise-wrapped generator is guarded after it settles', async () => {
  const ensureReady = createLazyReadiness(() => Promise.resolve((function* suspended() {})()))
  await assert.rejects(ensureReady(), SUSPENDED)
})

test('generator and class bootstraps are rejected on the promise, never at construction', async () => {
  // Construction keeps its contract: only a non-function throws.
  for (const bootstrap of [function* boot() {}, async function* asyncBoot() {}, class Boot {}]) {
    let ensureReady
    assert.doesNotThrow(() => {
      ensureReady = createLazyReadiness(bootstrap)
    })
    await assert.rejects(ensureReady(), TypeError)
  }
})

test('a guarded rejection with no awaiting caller reports no unhandled rejection', async () => {
  let unhandled = 0
  const trackUnhandled = () => {
    unhandled += 1
  }
  process.on('unhandledRejection', trackUnhandled)
  try {
    createLazyReadiness(function* boot() {})()
    await waitForImmediate()
    await waitForImmediate()
    assert.equal(unhandled, 0)
  } finally {
    process.off('unhandledRejection', trackUnhandled)
  }
})

test('plain objects that carry a Generator tag plus next and return stay ready', async () => {
  const tagged = { next() {}, return() {}, [Symbol.toStringTag]: 'Generator' }
  const inherited = Object.setPrototypeOf({ next() {}, return() {} }, { next() {}, return() {} })
  const typed = Object.assign(function callable() {}, {
    next() {},
    return() {},
    [Symbol.toStringTag]: 'Generator',
  })
  for (const value of [tagged, inherited, typed]) {
    let attempts = 0
    const ensureReady = createLazyReadiness(() => {
      attempts += 1
      return value
    })
    const readiness = ensureReady()
    assert.equal(await readiness, value, 'a look-alike must pass through unchanged')
    assert.equal(ensureReady(), readiness, 'a look-alike must stay cached, not retried')
    assert.equal(attempts, 1)
  }
})

test('a polluted Object.prototype does not misclassify an ordinary readiness object', async () => {
  const names = ['next', 'return']
  const saved = names.map((name) => Object.getOwnPropertyDescriptor(Object.prototype, name))
  const savedTag = Object.getOwnPropertyDescriptor(Object.prototype, Symbol.toStringTag)
  for (const name of names) Object.prototype[name] = function polluted() {}
  Object.prototype[Symbol.toStringTag] = 'Generator'
  try {
    const value = { registered: true }
    const ensureReady = createLazyReadiness(() => value)
    const readiness = ensureReady()
    assert.equal(await readiness, value)
    assert.equal(ensureReady(), readiness)
  } finally {
    names.forEach((name, index) => {
      if (saved[index]) Object.defineProperty(Object.prototype, name, saved[index])
      else delete Object.prototype[name]
    })
    if (savedTag) Object.defineProperty(Object.prototype, Symbol.toStringTag, savedTag)
    else delete Object.prototype[Symbol.toStringTag]
  }
})

test('the guard reads no property a hostile result could trap', async () => {
  const trapped = {}
  for (const name of ['next', 'return']) {
    Object.defineProperty(trapped, name, {
      get() {
        throw new Error(`${name} must not be read after the result settled`)
      },
    })
  }
  const ensureReady = createLazyReadiness(() => trapped)
  const readiness = ensureReady()
  assert.equal(await readiness, trapped)
  assert.equal(ensureReady(), readiness)

  const hostile = new Proxy({}, {
    getPrototypeOf() {
      throw new TypeError('prototype trap')
    },
  })
  const trappedPrototype = createLazyReadiness(() => hostile)
  assert.equal(await trappedPrototype(), hostile, 'an unreadable prototype is an ordinary value')
})

test('every real callable shape still constructs, runs once, and caches', async () => {
  const bootstraps = [
    function boot() { return 'registered' },
    async function boot() { return 'registered' },
    () => 'registered',
    async () => 'registered',
    { boot() { return 'registered' } }.boot,
    { async boot() { return 'registered' } }.boot,
  ]
  for (const bootstrap of bootstraps) {
    let calls = 0
    const counted = (...args) => {
      calls += 1
      return bootstrap(...args)
    }
    const ensureReady = createLazyReadiness(counted)
    const readiness = ensureReady()
    assert.equal(await readiness, 'registered')
    assert.equal(ensureReady(), readiness)
    assert.equal(calls, 1)
  }
})

test('every falsy and non-finite readiness value stays cached', async () => {
  for (const value of [undefined, null, false, 0, 0n, '', Number.NaN, Infinity, -Infinity]) {
    let attempts = 0
    const ensureReady = createLazyReadiness(() => {
      attempts += 1
      return value
    })
    const readiness = ensureReady()
    assert.ok(Object.is(await readiness, value), `expected ${String(value)} to pass through`)
    assert.equal(ensureReady(), readiness)
    assert.equal(attempts, 1, `a settled ${String(value)} result must not restart the bootstrap`)
  }
})

test('a revoked proxy bootstrap fails honestly instead of reporting ready', async () => {
  const revocable = Proxy.revocable(function boot() { return 'registered' }, {})
  revocable.revoke()
  const ensureReady = createLazyReadiness(revocable.proxy)
  const readiness = ensureReady()
  await assert.rejects(readiness, TypeError)
  assert.notEqual(ensureReady(), readiness)
})

test('a throwing thenable rejects the gate and a retry restarts', async () => {
  let attempts = 0
  const ensureReady = createLazyReadiness(() => {
    attempts += 1
    if (attempts === 1) return { then() { throw new Error('broken thenable') } }
    return 'registered'
  })
  await assert.rejects(ensureReady(), /broken thenable/)
  assert.equal(await ensureReady(), 'registered')
  assert.equal(attempts, 2)
})

test('call arguments never reach the bootstrap or start a second attempt', async () => {
  let received = null
  let attempts = 0
  const ensureReady = createLazyReadiness(function boot(...args) {
    attempts += 1
    received = args
    return 'registered'
  })
  const first = ensureReady('compile')
  const second = ensureReady('load')
  assert.equal(second, first)
  assert.equal(await first, 'registered')
  // `.then(bootstrap)` calls it with no value of its own, so the only entry is a
  // `null` or `undefined`; no call argument and no engine detail reaches it.
  assert.equal(received.filter((arg) => arg != null).length, 0)
  assert.equal(attempts, 1)
})

test('a shared rejection keeps its identity for every caller, then clears the cache', async () => {
  const reason = Object.freeze({ code: 'ERR_REGISTRATION' })
  let attempts = 0
  const ensureReady = createLazyReadiness(() => {
    attempts += 1
    if (attempts === 1) return Promise.reject(reason)
    return 'registered'
  })
  const first = ensureReady()
  const second = ensureReady()
  assert.equal(second, first)
  assert.equal(await first.catch((error) => error), reason)
  assert.equal(await second.catch((error) => error), reason)
  assert.equal(await ensureReady(), 'registered')
  assert.equal(attempts, 2)
})

test('generator results are recognised without inspecting or mutating any property', async () => {
  for (const make of [function* generator() {}, async function* asyncGenerator() {}]) {
    const shared = Object.getPrototypeOf(Object.getPrototypeOf(make()))
    const before = Object.getOwnPropertyDescriptor(shared, 'next')
    await assert.rejects(createLazyReadiness(make)(), SUSPENDED)
    assert.deepEqual(Object.getOwnPropertyDescriptor(shared, 'next'), before)
  }
})
