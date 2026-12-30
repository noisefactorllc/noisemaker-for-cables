import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createEffectBatchRegistrar } from '../src/runtime/register-batch.js'
import { effectCount, effectIds, registerAllEffects } from '../src/generated/register-all-effects.js'

function effect() {
  return { func: 'sample', globals: {}, passes: [] }
}

function createCore() {
  const calls = { effects: [], enumMerges: [] }
  return {
    calls,
    stdEnums: { standard: {} },
    async mergeIntoEnums(enums) {
      calls.enumMerges.push(enums)
    },
    registerEffect(name) {
      calls.effects.push(name)
    },
    registerOp() {},
    registerStarterOps() {},
    sanitizeEnumName(name) {
      return name
    },
  }
}

test('a non-object core is rejected before any dependency runs', async () => {
  const calls = { boot: 0, finalize: 0, instance: 0 }
  const dependencies = {
    bootCore: async () => {
      calls.boot += 1
    },
    finalizeEnums: async () => {
      calls.finalize += 1
    },
    registerEffectInstance: async () => {
      calls.instance += 1
    },
  }
  const registerBatch = createEffectBatchRegistrar([['synth/sample', effect()]], dependencies)

  for (const value of [undefined, null, 0, '', false, Symbol('core')]) {
    await assert.rejects(registerBatch(value), (error) => {
      assert.ok(error instanceof TypeError, String(value))
      assert.equal(error.message, 'core must be an object', String(value))
      return true
    }, String(value))
  }
  assert.deepEqual(calls, { boot: 0, finalize: 0, instance: 0 })
})

test('a function core is accepted as a registration target', async () => {
  const core = createCore()
  function CoreTarget() {}
  Object.assign(CoreTarget, core)

  assert.equal(await createEffectBatchRegistrar([['synth/sample', effect()]], {
    bootCore: async (target) => target.mergeIntoEnums(target.stdEnums),
    finalizeEnums: async () => {},
    registerEffectInstance: async () => {},
  })(CoreTarget), 1)
})

test('a rejected core does not poison a later call with a real core', async () => {
  const registerBatch = createEffectBatchRegistrar([['synth/sample', effect()]], {
    bootCore: async () => {},
    finalizeEnums: async () => {},
    registerEffectInstance: async () => {},
  })
  await assert.rejects(registerBatch(null), /core must be an object/)

  const core = createCore()
  assert.equal(await registerBatch(core), 1)
})

test('incomplete entries are rejected up front instead of being skipped silently', async () => {
  for (const entry of [['synth/sample'], []]) {
    const core = createCore()
    assert.throws(
      () =>
        createEffectBatchRegistrar([entry], {
          bootCore: async () => {},
          finalizeEnums: async () => {},
          registerEffectInstance: async (registrationCore) => {
            registrationCore.registerEffect('leaked')
          },
        }),
      /index 0/,
      JSON.stringify(entry),
    )
    assert.deepEqual(core.calls.effects, [], JSON.stringify(entry))
  }
})

test('whitespace-only id segments are rejected like empty ones', async () => {
  for (const effectId of ['synth/ ', ' /name', 'synth/\t', '\n/name']) {
    const core = createCore()
    const registerBatch = createEffectBatchRegistrar([[effectId, effect()]], {
      bootCore: async () => {},
      finalizeEnums: async () => {},
      registerEffectInstance: async (registrationCore) => {
        registrationCore.registerEffect('leaked')
      },
    })

    await assert.rejects(registerBatch(core), /index 0/, JSON.stringify(effectId))
    assert.deepEqual(core.calls.effects, [], JSON.stringify(effectId))
  }
})

test('the generated catalog exposes a frozen, unique id list matching its count', async () => {
  assert.equal(effectIds.length, effectCount)
  assert.equal(new Set(effectIds).size, effectCount)
  assert.ok(Object.isFrozen(effectIds))
  assert.throws(() => effectIds.push('synth/extra'), TypeError)
  assert.ok(effectIds.every((effectId) => /^[^/\s]+\/[^/\s]+$/.test(effectId)))
})

test('registerAllEffects rejects a missing core with a typed error, not an engine message', async () => {
  await assert.rejects(registerAllEffects(null), (error) => {
    assert.ok(error instanceof TypeError)
    assert.equal(error.message, 'core must be an object')
    return true
  })
  await assert.rejects(registerAllEffects(undefined), /core must be an object/)
})
