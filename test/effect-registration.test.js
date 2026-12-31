import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  bootCore,
  finalizeEnums,
  registerEffectInstance,
} from '../src/runtime/register-effect.js'

function createFakeCore() {
  const calls = {
    effects: [],
    enumMerges: [],
    ops: [],
    starters: [],
  }

  return {
    calls,
    stdEnums: { standard: { alpha: { type: 'Number', value: 1 } } },
    async mergeIntoEnums(enums) {
      calls.enumMerges.push(enums)
    },
    registerEffect(name, instance) {
      calls.effects.push([name, instance])
    },
    registerOp(name, spec) {
      calls.ops.push([name, spec])
    },
    registerStarterOps(names) {
      calls.starters.push(names)
    },
    sanitizeEnumName(name) {
      return name.replace(/\s+(.)/g, (_match, character) => character.toUpperCase())
    },
  }
}

test('bootCore registers standard enums and starter ops once per core instance', async () => {
  const firstCore = createFakeCore()
  const secondCore = createFakeCore()

  await bootCore(firstCore)
  await bootCore(firstCore)
  await bootCore(secondCore)

  assert.deepEqual(firstCore.calls.enumMerges, [firstCore.stdEnums])
  assert.deepEqual(firstCore.calls.starters, [undefined])
  assert.deepEqual(secondCore.calls.enumMerges, [secondCore.stdEnums])
  assert.deepEqual(secondCore.calls.starters, [undefined])
})

test('registerEffectInstance registers aliases, op metadata, starters, enums, and aliases once', async () => {
  const firstCore = createFakeCore()
  const secondCore = createFakeCore()
  const instance = {
    enums: { local: { enabled: { type: 'Number', value: 1 } } },
    func: 'spark',
    globals: {
      tint: {
        default: [1, 0.5, 0.25, 1],
        max: 1,
        min: 0,
        type: 'vec4',
        uniform: 'tint',
      },
      mode: {
        choices: { 'Modes:': 0, soft: 1, 'hard edge': 2 },
        default: 1,
        type: 'int',
      },
    },
    passes: [{ inputs: {}, name: 'render' }],
  }
  const choices = {}

  assert.equal(
    await registerEffectInstance(firstCore, 'synth', 'sparkle', instance, choices),
    true,
  )
  assert.equal(
    await registerEffectInstance(firstCore, 'synth', 'sparkle', { ...instance }, choices),
    false,
  )
  assert.equal(
    await registerEffectInstance(secondCore, 'synth', 'sparkle', { ...instance }, {}),
    true,
  )

  assert.deepEqual(
    firstCore.calls.effects.map(([name]) => name),
    ['spark', 'synth.spark', 'synth/sparkle', 'synth.sparkle'],
  )
  assert.ok(firstCore.calls.effects.every(([, registered]) => registered === instance))
  assert.deepEqual(firstCore.calls.ops, [
    [
      'synth.spark',
      {
        name: 'spark',
        args: [
          {
            choices: undefined,
            default: [1, 0.5, 0.25, 1],
            enum: undefined,
            enumPath: undefined,
            max: 1,
            min: 0,
            name: 'tint',
            type: 'color',
            uniform: 'tint',
          },
          {
            choices: { 'Modes:': 0, soft: 1, 'hard edge': 2 },
            default: 1,
            enum: 'synth.spark.mode',
            enumPath: 'synth.spark.mode',
            max: undefined,
            min: undefined,
            name: 'mode',
            type: 'int',
            uniform: undefined,
          },
        ],
      },
    ],
  ])
  assert.deepEqual(firstCore.calls.starters, [['spark', 'synth.spark']])
  assert.deepEqual(firstCore.calls.enumMerges, [instance.enums])
  assert.deepEqual(choices, {
    synth: {
      spark: {
        mode: {
          soft: { type: 'Number', value: 1 },
          'hard edge': { type: 'Number', value: 2 },
          hardEdge: { type: 'Number', value: 2 },
        },
      },
    },
  })
})

test('registerEffectInstance forwards built-in parameter-alias metadata to the core', async () => {
  const core = createFakeCore()
  const instance = {
    func: 'spark',
    globals: { tint: { default: [1, 0.5, 0.25, 1], type: 'vec4' } },
    paramAliases: { oldTint: 'tint' },
    passes: [{ inputs: {}, name: 'render' }],
  }

  await registerEffectInstance(core, 'synth', 'sparkle', instance, {})
  assert.deepEqual(core.calls.effects.map(([name]) => name), [
    'spark',
    'synth.spark',
    'synth/sparkle',
    'synth.sparkle',
  ])
  assert.ok(core.calls.ops.some(([name]) => name === 'synth.spark'))
})

test('registerEffectInstance instantiates class exports and attaches static shaders', async () => {
  const core = createFakeCore()
  let constructions = 0

  class ClassEffect {
    static shaders = { render: { glsl: 'void main() {}' } }

    constructor() {
      constructions += 1
      this.func = 'classEffect'
      this.globals = {}
      this.passes = [{ inputs: { source: 'inputTex' }, name: 'render' }]
    }
  }

  const choices = {}
  assert.equal(
    await registerEffectInstance(core, 'filter', 'classEffect', ClassEffect, choices),
    true,
  )
  assert.equal(
    await registerEffectInstance(core, 'filter', 'classEffect', ClassEffect, choices),
    false,
  )

  const registered = core.calls.effects[0][1]
  assert.ok(registered instanceof ClassEffect)
  assert.equal(registered.shaders, ClassEffect.shaders)
  assert.equal(constructions, 1)
  assert.deepEqual(core.calls.starters, [])
})

test('bootCore hands a concurrent caller the in-flight boot instead of reporting already-booted', async () => {
  // Regression: bootCore reported `false` to a caller that arrived while the
  // first boot was still awaiting mergeIntoEnums. A batch registration that
  // hits the same core then registers effects against standard enums that have
  // not been merged yet.
  const core = createFakeCore()
  let settled = false
  core.mergeIntoEnums = (enums) => {
    core.calls.enumMerges.push(enums)
    return new Promise((resolve) => {
      setTimeout(() => {
        settled = true
        resolve()
      }, 5)
    })
  }

  const first = bootCore(core)
  const concurrent = bootCore(core)
  assert.equal(concurrent, first)
  // The shared boot must not claim to be finished while the merge is pending.
  assert.equal(settled, false)
  assert.equal(await concurrent, true)
  assert.equal(await first, true)

  assert.deepEqual(core.calls.enumMerges, [core.stdEnums])
  assert.deepEqual(core.calls.starters, [undefined])
  assert.equal(await bootCore(core), false)
})

test('bootCore keeps starter ops off a boot that has not merged standard enums', async () => {
  const core = createFakeCore()
  let mergeResolve
  core.mergeIntoEnums = (enums) => {
    core.calls.enumMerges.push(enums)
    return new Promise((resolve) => {
      mergeResolve = resolve
    })
  }

  const first = bootCore(core)
  const concurrent = bootCore(core)
  assert.equal(concurrent, first)

  // Nothing may run before the merge settles, in either caller.
  assert.deepEqual(core.calls.starters, [])
  mergeResolve()
  await Promise.all([first, concurrent])
  assert.deepEqual(core.calls.enumMerges, [core.stdEnums])
  assert.deepEqual(core.calls.starters, [undefined])
})

test('bootCore shares one rejection and a retry boots the core once', async () => {
  const core = createFakeCore()
  let failMerge = true
  core.mergeIntoEnums = async (enums) => {
    if (failMerge) throw new Error('enum merge failed')
    core.calls.enumMerges.push(enums)
  }

  const first = bootCore(core)
  const concurrent = bootCore(core)
  assert.equal(concurrent, first)
  await assert.rejects(first, /enum merge failed/)
  await assert.rejects(concurrent, /enum merge failed/)
  assert.deepEqual(core.calls.starters, [])

  failMerge = false
  assert.equal(await bootCore(core), true)
  assert.deepEqual(core.calls.enumMerges, [core.stdEnums])
  assert.deepEqual(core.calls.starters, [undefined])
  assert.equal(await bootCore(core), false)
})

test('bootCore settles without yielding for bare and starter-only cores', async () => {
  // Regression: a cleanup that referenced the boot promise from inside the
  // async body threw a TDZ ReferenceError whenever the body settled in the same
  // turn, and left the core permanently un-bootable.
  const bare = {}
  assert.equal(await bootCore(bare), true)
  assert.equal(await bootCore(bare), false)

  let starterRuns = 0
  const starterOnly = { registerStarterOps () { starterRuns += 1 } }
  assert.equal(await bootCore(starterOnly), true)
  assert.equal(starterRuns, 1)
  assert.equal(await bootCore(starterOnly), false)

  // A synchronous mergeIntoEnums throw surfaces its own message and the retry
  // still boots.
  const throwing = createFakeCore()
  throwing.mergeIntoEnums = () => {
    throw new Error('sync enum merge failed')
  }
  await assert.rejects(bootCore(throwing), (error) => {
    assert.ok(!(error instanceof ReferenceError), `expected the real error, saw ${error}`)
    assert.match(error.message, /sync enum merge failed/)
    return true
  })
  assert.deepEqual(throwing.calls.starters, [])

  throwing.mergeIntoEnums = (enums) => {
    throwing.calls.enumMerges.push(enums)
  }
  assert.equal(await bootCore(throwing), true)
  assert.deepEqual(throwing.calls.enumMerges, [throwing.stdEnums])
  assert.deepEqual(throwing.calls.starters, [undefined])
  assert.equal(await bootCore(throwing), false)
})

test('finalizeEnums retries the same choices object after a failed merge', async () => {
  const core = createFakeCore()
  let failMerge = true
  core.mergeIntoEnums = async (enums) => {
    if (failMerge) throw new Error('finalize merge failed')
    core.calls.enumMerges.push(enums)
  }
  const choices = { synth: { spark: { mode: { soft: { type: 'Number', value: 1 } } } } }

  await assert.rejects(finalizeEnums(core, choices), /finalize merge failed/)
  failMerge = false
  assert.equal(await finalizeEnums(core, choices), true)
  assert.deepEqual(core.calls.enumMerges, [choices])
  // Only the successful merge counts; the retry is not merged twice.
  assert.equal(await finalizeEnums(core, choices), false)
  assert.deepEqual(core.calls.enumMerges, [choices])
})

test('finalizeEnums merges accumulated choices once per core and choice object', async () => {
  const core = createFakeCore()
  const choices = { synth: { spark: { mode: { soft: { type: 'Number', value: 1 } } } } }

  await finalizeEnums(core, choices)
  await finalizeEnums(core, choices)
  await finalizeEnums(core, {})

  assert.deepEqual(core.calls.enumMerges, [choices])
})

test('finalizeEnums resolves an async re-entry of its own choices without recursing', async () => {
  // Boundary: the re-entrant call arrives after the merge hook has already
  // suspended, not on its synchronous stack. It must not re-run the merge and
  // must not wait forever for the merge it is itself inside.
  const core = createFakeCore()
  const choices = { synth: { spark: { mode: { soft: { type: 'Number', value: 1 } } } } }
  let reentry
  core.mergeIntoEnums = async (enums) => {
    core.calls.enumMerges.push(enums)
    await Promise.resolve()
    reentry = finalizeEnums(core, enums)
    await reentry
  }

  assert.equal(await finalizeEnums(core, choices), true)
  assert.equal(await reentry, false)
  // Exactly one merge ran for the choices; the re-entry did not start another.
  assert.deepEqual(core.calls.enumMerges, [choices])
  assert.equal(await finalizeEnums(core, choices), false)
  assert.deepEqual(core.calls.enumMerges, [choices])
})

test('finalizeEnums keeps a failed merge retryable after the hook has suspended', async () => {
  // Boundary: the failure arrives after an await inside the merge hook, so the
  // rejection has to clear the finalized marker from the resumed frame.
  const core = createFakeCore()
  const choices = { synth: { spark: { mode: { soft: { type: 'Number', value: 1 } } } } }
  let failMerge = true
  core.mergeIntoEnums = async (enums) => {
    await Promise.resolve()
    if (failMerge) throw new Error('deferred finalize failure')
    core.calls.enumMerges.push(enums)
  }

  await assert.rejects(finalizeEnums(core, choices), /deferred finalize failure/)
  assert.deepEqual(core.calls.enumMerges, [])
  failMerge = false
  assert.equal(await finalizeEnums(core, choices), true)
  assert.deepEqual(core.calls.enumMerges, [choices])
  assert.equal(await finalizeEnums(core, choices), false)
})

test('bootCore lets a hook that re-enters bootCore join the running boot instead of nesting it', async () => {
  // Regression: the in-flight entry used to be published only after the async
  // body started, so a hook that boots its own core synchronously restarted the
  // boot from inside itself and re-ran the hooks until the stack overflowed.
  const starterOnly = {}
  let starterRuns = 0
  let starterReentry
  starterOnly.registerStarterOps = () => {
    starterRuns += 1
    starterReentry = bootCore(starterOnly)
  }

  const boot = bootCore(starterOnly)
  assert.equal(await boot, true)
  // One run only, and the re-entrant caller joined the boot already in effect.
  assert.equal(starterRuns, 1)
  assert.equal(starterReentry, boot)
  assert.equal(await bootCore(starterOnly), false)

  const merging = createFakeCore()
  let mergeReentry
  merging.mergeIntoEnums = (enums) => {
    merging.calls.enumMerges.push(enums)
    mergeReentry = bootCore(merging)
  }

  const mergeBoot = bootCore(merging)
  assert.equal(await mergeBoot, true)
  assert.equal(mergeReentry, mergeBoot)
  assert.deepEqual(merging.calls.enumMerges, [merging.stdEnums])
  assert.deepEqual(merging.calls.starters, [undefined])
  assert.equal(await bootCore(merging), false)
})

test('bootCore keeps a throwing synchronous re-entrant hook retryable', async () => {
  const core = createFakeCore()
  let attempts = 0
  core.mergeIntoEnums = (enums) => {
    attempts += 1
    core.calls.enumMerges.push(enums)
    bootCore(core)
    if (attempts === 1) throw new Error('re-entrant merge failed')
  }

  await assert.rejects(bootCore(core), /re-entrant merge failed/)
  // The failed boot left no in-flight entry and nothing booted behind it.
  assert.equal(await bootCore(core), true)
  assert.equal(attempts, 2)
  assert.deepEqual(core.calls.enumMerges, [core.stdEnums, core.stdEnums])
  assert.deepEqual(core.calls.starters, [undefined])
  assert.equal(await bootCore(core), false)
})
