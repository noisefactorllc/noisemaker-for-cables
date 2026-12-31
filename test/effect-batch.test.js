import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createEffectBatchRegistrar } from '../src/runtime/register-batch.js'
import {
  bootCore,
  finalizeEnums,
  registerEffectInstance,
} from '../src/runtime/register-effect.js'

function createCore() {
  const calls = {
    effects: [],
    enumMerges: [],
    ops: [],
    starters: [],
  }

  return {
    calls,
    stdEnums: { standard: {} },
    async mergeIntoEnums(enums) {
      calls.enumMerges.push(enums)
    },
    registerEffect(name) {
      calls.effects.push(name)
    },
    registerOp(name) {
      calls.ops.push(name)
    },
    registerStarterOps(names) {
      calls.starters.push(names)
    },
    sanitizeEnumName(name) {
      return name
    },
  }
}

const dependencies = { bootCore, finalizeEnums, registerEffectInstance }

test('concurrent whole-catalog registration calls share one batch promise', async () => {
  const core = createCore()
  let releaseBoot
  const bootGate = new Promise((resolve) => {
    releaseBoot = resolve
  })
  core.mergeIntoEnums = async (enums) => {
    core.calls.enumMerges.push(enums)
    if (enums === core.stdEnums) await bootGate
  }
  const effects = [
    ['synth/first', { func: 'first', globals: {}, passes: [] }],
  ]
  const registerBatch = createEffectBatchRegistrar(effects, dependencies)

  const first = registerBatch(core)
  const concurrent = registerBatch(core)
  assert.equal(first, concurrent)

  releaseBoot()
  assert.equal(await first, 1)
  assert.equal(core.calls.effects.length, 4)
  assert.equal(core.calls.ops.length, 1)
  assert.equal(registerBatch(core), first)
})

test('failed mid-batch registration retries with persistent choices and no repeated successful aliases', async () => {
  const core = createCore()
  let failSecondOp = true
  core.registerOp = (name) => {
    if (name === 'synth.second' && failSecondOp) {
      failSecondOp = false
      throw new Error('second effect failed')
    }
    core.calls.ops.push(name)
  }
  const effects = [
    [
      'synth/first',
      {
        func: 'first',
        globals: { mode: { choices: { one: 1 }, default: 1, type: 'int' } },
        passes: [],
      },
    ],
    [
      'synth/second',
      {
        func: 'second',
        globals: { mode: { choices: { two: 2 }, default: 2, type: 'int' } },
        passes: [],
      },
    ],
  ]
  const registerBatch = createEffectBatchRegistrar(effects, dependencies)

  const failed = registerBatch(core)
  await assert.rejects(failed, /second effect failed/)
  assert.equal(core.calls.effects.filter((name) => name === 'first').length, 1)
  assert.equal(core.calls.effects.filter((name) => name === 'synth.first').length, 2)

  const retry = registerBatch(core)
  assert.notEqual(retry, failed)
  assert.equal(await retry, 2)

  assert.equal(core.calls.effects.filter((name) => name === 'first').length, 1)
  assert.equal(core.calls.effects.filter((name) => name === 'synth.first').length, 2)
  assert.equal(core.calls.effects.filter((name) => name === 'second').length, 2)
  assert.equal(core.calls.effects.filter((name) => name === 'synth.second').length, 4)
  assert.deepEqual(core.calls.enumMerges.at(-1), {
    synth: {
      first: { mode: { one: { type: 'Number', value: 1 } } },
      second: { mode: { two: { type: 'Number', value: 2 } } },
    },
  })

  const effectCallCount = core.calls.effects.length
  assert.equal(registerBatch(core), retry)
  assert.equal(core.calls.effects.length, effectCallCount)
})

test('a boot failure rejects the batch and a retry registers the whole catalog once', async () => {
  const core = createCore()
  let failMerge = true
  core.mergeIntoEnums = async (enums) => {
    if (failMerge && enums === core.stdEnums) throw new Error('boot merge failed')
    core.calls.enumMerges.push(enums)
  }
  const effects = [['synth/first', { func: 'first', globals: {}, passes: [] }]]
  const registerBatch = createEffectBatchRegistrar(effects, dependencies)

  const failed = registerBatch(core)
  await assert.rejects(failed, /boot merge failed/)
  assert.deepEqual(core.calls.effects, [])

  failMerge = false
  const retry = registerBatch(core)
  assert.notEqual(retry, failed)
  assert.equal(await retry, 1)
  // The standard-enum merge is retried once, not repeated, and the effect is
  // registered exactly once by the successful attempt.
  assert.deepEqual(core.calls.enumMerges, [core.stdEnums])
  assert.equal(core.calls.effects.length, 4)
  assert.equal(await registerBatch(core), 1)
  assert.equal(core.calls.effects.length, 4)
})

test('a rejected finalize releases the batch so a retry merges the choices once', async () => {
  // Boundary: the failure lands in finalizeEnums, after every effect was
  // registered. The shared promise has to be dropped, or the retry would
  // replay a rejected batch forever; and the retried finalize must not be told
  // `false` (already merged) by the core.
  const core = createCore()
  let failFinalize = true
  core.mergeIntoEnums = async (enums) => {
    if (enums === core.stdEnums) {
      core.calls.enumMerges.push(enums)
      return
    }
    if (failFinalize) throw new Error('finalize merge failed')
    core.calls.enumMerges.push(enums)
  }
  const choices = {
    synth: { first: { mode: { one: { type: 'Number', value: 1 } } } },
  }
  const effects = [
    [
      'synth/first',
      {
        func: 'first',
        globals: { mode: { choices: { one: 1 }, default: 1, type: 'int' } },
        passes: [],
      },
    ],
  ]
  const registerBatch = createEffectBatchRegistrar(effects, dependencies)

  const failed = registerBatch(core)
  await assert.rejects(failed, /finalize merge failed/)
  const effectCallCount = core.calls.effects.length
  assert.ok(effectCallCount > 0)

  failFinalize = false
  const retry = registerBatch(core)
  assert.notEqual(retry, failed)
  assert.equal(await retry, 1)
  // The retry did not re-register the aliases of the effect that succeeded.
  assert.equal(core.calls.effects.length, effectCallCount)
  assert.equal(await registerBatch(core), 1)
  assert.equal(core.calls.effects.length, effectCallCount)
  assert.deepEqual(core.calls.enumMerges, [core.stdEnums, choices])
})

test('an invalid generated effect ID rejects the batch before any effect is registered', async () => {
  const core = createCore()
  const registerBatch = createEffectBatchRegistrar(
    [['synth', { func: 'synth', globals: {}, passes: [] }]],
    dependencies,
  )

  await assert.rejects(registerBatch(core), /Invalid generated effect ID at index 0/)
  assert.deepEqual(core.calls.effects, [])
  assert.deepEqual(core.calls.ops, [])
  assert.equal(core.calls.enumMerges.length, 1)
})
