import assert from 'node:assert/strict'
import { setImmediate as waitForImmediate } from 'node:timers/promises'
import { test } from 'node:test'

import { createLazyReadiness } from '../src/runtime/readiness.js'

test('concurrent compile and load paths share one lazy bootstrap', async () => {
  let bootstrapCalls = 0
  let releaseBootstrap
  const bootstrapGate = new Promise((resolve) => {
    releaseBootstrap = resolve
  })
  const ensureRegistered = createLazyReadiness(async () => {
    bootstrapCalls += 1
    await bootstrapGate
  })
  const compileProgram = async () => {
    await ensureRegistered()
    return 'compiled'
  }
  const loadEngine = async () => {
    await ensureRegistered()
    return 'loaded'
  }

  const firstReadiness = ensureRegistered()
  const secondReadiness = ensureRegistered()
  const compile = compileProgram()
  const load = loadEngine()

  assert.equal(firstReadiness, secondReadiness)
  await Promise.resolve()
  assert.equal(bootstrapCalls, 1)
  releaseBootstrap()
  assert.deepEqual(await Promise.all([compile, load]), ['compiled', 'loaded'])
  assert.equal(ensureRegistered(), firstReadiness)
})

test('a non-function bootstrap is rejected at construction', () => {
  for (const invalid of [undefined, null, 0, 'register', {}, []]) {
    assert.throws(() => createLazyReadiness(invalid), {
      name: 'TypeError',
      message: 'bootstrap must be a function',
    })
  }
})

test('a synchronously throwing bootstrap rejects rather than escaping the caller', async () => {
  let bootstrapCalls = 0
  const ensureRegistered = createLazyReadiness(() => {
    bootstrapCalls += 1
    if (bootstrapCalls === 1) throw new Error('sync registration failed')
    return 'registered'
  })

  let firstReadiness
  assert.doesNotThrow(() => {
    firstReadiness = ensureRegistered()
  })
  assert.ok(firstReadiness instanceof Promise)
  await assert.rejects(firstReadiness, /sync registration failed/)
  assert.equal(bootstrapCalls, 1)

  const retry = ensureRegistered()
  assert.notEqual(retry, firstReadiness)
  assert.equal(await retry, 'registered')
  assert.equal(bootstrapCalls, 2)
})

test('a non-Error rejection value reaches every caller unchanged and still retries', async () => {
  const reason = { code: 'ERR_REGISTRATION' }
  let bootstrapCalls = 0
  const ensureRegistered = createLazyReadiness(() => {
    bootstrapCalls += 1
    if (bootstrapCalls === 1) return Promise.reject(reason)
    return 'registered'
  })

  const firstReadiness = ensureRegistered()
  const secondReadiness = ensureRegistered()
  assert.equal(secondReadiness, firstReadiness)
  await assert.rejects(firstReadiness, (error) => error === reason)

  const retry = ensureRegistered()
  assert.notEqual(retry, firstReadiness, 'a rejected attempt must not stay cached')
  assert.equal(await retry, 'registered')
})

test('a rejected bootstrap with no awaiting caller reports no unhandled rejection', async () => {
  let unhandled = 0
  const trackUnhandled = () => {
    unhandled += 1
  }
  process.on('unhandledRejection', trackUnhandled)
  try {
    const ensureRegistered = createLazyReadiness(async () => {
      throw new Error('nobody awaits this attempt')
    })
    ensureRegistered()
    await waitForImmediate()
    await waitForImmediate()
    assert.equal(unhandled, 0, 'the lazy attempt must be marked handled immediately')
  } finally {
    process.off('unhandledRejection', trackUnhandled)
  }
})

test('concurrent callers share one rejected attempt, and the next call retries again', async () => {
  const reason = new Error('first registration failed')
  let bootstrapCalls = 0
  const ensureRegistered = createLazyReadiness(() => {
    bootstrapCalls += 1
    if (bootstrapCalls === 1) return Promise.reject(reason)
    return bootstrapCalls
  })

  const first = ensureRegistered()
  const second = ensureRegistered()
  assert.equal(second, first, 'a pending attempt is shared, not restarted')
  await assert.rejects(first, (error) => error === reason)
  await assert.rejects(second, (error) => error === reason)
  assert.equal(bootstrapCalls, 1, 'the shared attempt ran once for both callers')

  assert.equal(await ensureRegistered(), 2)
  assert.equal(await ensureRegistered(), 2, 'a success stays cached')
  assert.equal(bootstrapCalls, 2)
})

test('a non-promise bootstrap result is awaited and cached unchanged', async () => {
  const result = { registered: true }
  let bootstrapCalls = 0
  const ensureRegistered = createLazyReadiness(() => {
    bootstrapCalls += 1
    return result
  })

  const readiness = ensureRegistered()
  assert.ok(readiness instanceof Promise)
  assert.equal(await readiness, result)
  assert.equal(await ensureRegistered(), result)
  assert.equal(ensureRegistered(), readiness)
  assert.equal(bootstrapCalls, 1)
})

test('a bootstrap that re-enters ensureReady joins its own pending attempt', async () => {
  let bootstrapCalls = 0
  let reentrant
  let ensureRegistered
  ensureRegistered = createLazyReadiness(async () => {
    bootstrapCalls += 1
    reentrant = ensureRegistered()
    return 'registered'
  })

  const outer = ensureRegistered()
  assert.equal(bootstrapCalls, 0, 'the bootstrap runs off the microtask queue, not synchronously')
  assert.equal(await outer, 'registered')
  assert.equal(bootstrapCalls, 1, 're-entering must not start a second bootstrap')
  assert.equal(reentrant, outer, 'a re-entrant call joins the attempt already in flight')
  assert.equal(ensureRegistered(), outer)
})

test('failed lazy bootstrap is handled immediately and a later call retries', async () => {
  let bootstrapCalls = 0
  const ensureRegistered = createLazyReadiness(async () => {
    bootstrapCalls += 1
    if (bootstrapCalls === 1) throw new Error('registration failed')
    return 'registered'
  })

  const failed = ensureRegistered()
  await waitForImmediate()
  await assert.rejects(failed, /registration failed/)

  const retry = ensureRegistered()
  assert.notEqual(retry, failed)
  assert.equal(await retry, 'registered')
  assert.equal(bootstrapCalls, 2)
  assert.equal(ensureRegistered(), retry)
})
