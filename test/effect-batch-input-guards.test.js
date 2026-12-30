import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createEffectBatchRegistrar } from '../src/runtime/register-batch.js'
import {
  bootCore,
  finalizeEnums,
  registerEffectInstance,
} from '../src/runtime/register-effect.js'

const dependencies = { bootCore, finalizeEnums, registerEffectInstance }

function effect(globals = {}) {
  return { func: 'sample', globals, passes: [] }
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

test('malformed entry positions are reported by index before any core mutation', async () => {
  const cases = [
    { effects: [null], label: 'null' },
    { effects: ['synth/sample'], label: 'string entry' },
    { effects: [[42, effect()]], label: 'numeric id' },
    { effects: [['/sample', effect()]], label: 'empty namespace' },
    { effects: [['synth/', effect()]], label: 'empty name' },
    { effects: [['synth', effect()]], label: 'missing separator' },
  ]

  for (const { effects, label } of cases) {
    const core = createCore()
    const registerBatch = createEffectBatchRegistrar(effects, dependencies)
    await assert.rejects(registerBatch(core), /index 0/, label)
    assert.equal(core.calls.effects.length, 0, `${label}: no effect registered`)
    assert.deepEqual(core.calls.enumMerges, [core.stdEnums], `${label}: only the boot merge ran`)
  }
})

test('a sparse catalog reports the hole instead of failing to iterate', async () => {
  const sparse = []
  sparse[0] = ['synth/sample', effect()]
  sparse[2] = ['synth/other', effect()]
  const core = createCore()
  const registerBatch = createEffectBatchRegistrar(sparse, dependencies)

  await assert.rejects(registerBatch(core), /index 1/)
  assert.equal(core.calls.effects.length, 4)
})

test('a second malformed id after valid work retries with the same allChoices bucket', async () => {
  const core = createCore()
  const effects = [
    ['synth/sample', effect({ mode: { choices: { one: 1 }, type: 'int' } })],
    [null, effect()],
  ]
  const registerBatch = createEffectBatchRegistrar(effects, dependencies)

  const failed = registerBatch(core)
  await assert.rejects(failed, /index 1/)
  assert.deepEqual(core.calls.effects, ['sample', 'synth.sample', 'synth/sample', 'synth.sample'])

  const retry = registerBatch(core)
  assert.notEqual(retry, failed)
  await assert.rejects(retry, /index 1/)
  assert.deepEqual(core.calls.effects, ['sample', 'synth.sample', 'synth/sample', 'synth.sample'])
})

test('duplicate catalog ids fast-forward through aliases and still merge each choice enum', async () => {
  const core = createCore()
  const effects = [
    ['synth/sample', effect({ mode: { choices: { one: 1 }, type: 'int' } })],
    ['synth/sample', effect({ mode: { choices: { one: 1 }, type: 'int' } })],
    ['other/sample', effect({ mode: { choices: { two: 2 }, type: 'int' } })],
  ]
  const registerBatch = createEffectBatchRegistrar(effects, dependencies)

  assert.equal(await registerBatch(core), 3)
  assert.deepEqual(core.calls.effects, [
    'sample',
    'synth.sample',
    'synth/sample',
    'synth.sample',
    'sample',
    'other.sample',
    'other/sample',
    'other.sample',
  ])
  assert.deepEqual(core.calls.enumMerges.at(-1), {
    synth: { sample: { mode: { one: { type: 'Number', value: 1 } } } },
    other: { sample: { mode: { two: { type: 'Number', value: 2 } } } },
  })
})

test('prototype-shaped namespaces become own enum buckets without touching prototypes', async () => {
  const core = createCore()
  const effects = [['__proto__/polluted', effect({ m: { choices: { a: 1 }, type: 'int' } })]]
  const registrationCore = core

  try {
    assert.equal(
      await createEffectBatchRegistrar(effects, dependencies)(registrationCore),
      1,
    )
    const merged = registrationCore.calls.enumMerges.at(-1)
    assert.equal(Object.getPrototypeOf(merged), Object.prototype)
    assert.ok(Object.hasOwn(merged, '__proto__'))
    assert.deepEqual(Object.keys(merged), ['__proto__'])
    assert.equal({}.m, undefined)
    assert.equal({}.a, undefined)
  } finally {
    delete Object.prototype.m
    delete Object.prototype.polluted
  }
})

test('an empty catalog resolves to 0 and a repeated call reuses the resolved promise', async () => {
  const core = createCore()
  const registerBatch = createEffectBatchRegistrar([], dependencies)
  const first = registerBatch(core)

  assert.equal(await first, 0)
  assert.equal(registerBatch(core), first)
  assert.equal(core.calls.effects.length, 0)
})
