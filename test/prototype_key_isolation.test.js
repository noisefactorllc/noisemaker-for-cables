import assert from 'node:assert/strict'
import { test } from 'node:test'

// Shipped-browser-globals shim, as the other 2.x compiler tests install before
// importing the engine, so registerAllEffects() runs against the real catalog.
globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis
globalThis.document ||= {
  body: { appendChild() {} },
  createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
  createElementNS: () => ({ style: {} }),
  head: { appendChild() {} },
}

const { registerEffectInstance, finalizeEnums } = await import('../src/runtime/register-effect.js')
const { compileProgram, loadEngine } = await import('../src/runtime/engine.js')

const PROTOTYPE_KEYS = ['__proto__', 'constructor', 'toString', 'valueOf', 'hasOwnProperty']
const compile = (body) => compileProgram(`search synth, filter\n${body}\nrender(o0)`)
const snapshot = () => Object.getOwnPropertyNames(Object.prototype).sort().join(',')

function createFakeCore() {
  const calls = { effects: [], ops: [], merges: [] }
  return {
    calls,
    stdEnums: {},
    mergeIntoEnums(enums) {
      calls.merges.push(enums)
    },
    registerEffect(name, instance) {
      calls.effects.push([name, instance])
    },
    registerOp(name, spec) {
      calls.ops.push([name, spec])
    },
    registerStarterOps() {},
    sanitizeEnumName(name) {
      return name.replace(/\s+(.)/g, (_match, character) => character.toUpperCase())
    },
  }
}

test('enum choices under a prototype-key parameter name never touch Object.prototype', async () => {
  const before = snapshot()
  const core = createFakeCore()
  const choices = {}
  for (const key of PROTOTYPE_KEYS) {
    const instance = {
      func: 'polluter',
      globals: { [key]: { type: 'enum', default: 0, choices: { markerV: 5 } } },
      passes: [{ inputs: {}, name: 'render' }],
    }
    await registerEffectInstance(core, 'synth', `polluter${key}`, instance, choices)
    // The parameter bucket must exist as an own key (isolated storage), never as
    // an inherited prototype slot.
    assert.ok(Object.hasOwn(choices.synth.polluter, key), `${key} must be stored as an own key`)
  }
  await finalizeEnums(core, choices)
  assert.equal(snapshot(), before, 'Object.prototype own names must not change')
  assert.equal(({}).markerV, undefined, 'enum values must not leak onto Object.prototype')
  assert.equal(Object.prototype.polluter, undefined)
})

test('prototype keys as effect aliases and enum names stay own, isolated keys', async () => {
  const before = snapshot()
  for (const key of PROTOTYPE_KEYS) {
    const core = createFakeCore()
    const instance = {
      func: key,
      globals: { mode: { type: 'enum', default: 0, choices: { [key]: 1 } } },
      passes: [{ inputs: {}, name: 'render' }],
    }
    const choices = {}
    await registerEffectInstance(core, key, `alias${key}`, instance, choices)
    assert.ok(
      core.calls.effects.some(([name]) => name === key),
      `${key} must be registered as its own alias string`,
    )
    assert.ok(core.calls.ops.some(([name]) => name === `${key}.${key}`))
    assert.ok(Object.hasOwn(choices[key][key].mode, key))
  }
  assert.equal(snapshot(), before, 'Object.prototype own names must not change')
})

test('prototype keys as let bindings carry their own value', async () => {
  for (const key of PROTOTYPE_KEYS) {
    const graph = await compile(`let ${key} = 0.5\nnoise(octaves: 2).write(o0)\nsolid(alpha: ${key}).write(o1)`)
    assert.equal(
      graph.passes.find((pass) => pass.effectKey === 'synth.solid').uniforms.alpha,
      0.5,
      `let ${key} must not read Object.prototype`,
    )
    assert.equal(graph.passes[0].effectKey, 'synth.noise')
  }
})

test('prototype keys used as effects, surfaces or unassigned names are refused cleanly', async () => {
  const refusal = async (body) => {
    try {
      await compile(body)
    } catch (error) {
      assert.ok(!(error instanceof TypeError), `must not throw a TypeError: ${error?.stack}`)
      const records = error?.diagnostics ?? error?.errors ?? []
      if (error?.diagnostic) return error.diagnostic.code
      assert.ok(records.length > 0, `refusal must carry diagnostics, saw ${JSON.stringify(error)}`)
      return records.map((record) => record.code)
    }
    assert.fail(`expected ${JSON.stringify(body)} to be refused`)
  }
  for (const key of PROTOTYPE_KEYS) {
    assert.ok((await refusal(`noise().write(o0)\n${key}(octaves: 4).write(o1)`)).includes('S001'))
    assert.ok((await refusal(`noise().${key}(octaves: 2).write(o0)`)).includes('S001'))
    assert.ok((await refusal(`noise(octaves: ${key}).write(o0)`)).includes('S003'))
    assert.ok((await refusal(`noise(octaves: v).write(o0)`)).includes('S003'))
    assert.ok((await refusal(`noise().write(${key})`)).includes('P005'))
    assert.ok((await refusal(`noise().write(o1)\nrender(${key})`)).includes('P005'))
  }
})

test('the effect registry is a Map with no inherited prototype entry', async () => {
  await loadEngine()
  const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js')
  const before = snapshot()
  const effects = core.getAllEffects()
  assert.ok(effects instanceof Map, 'the effect registry must not be a plain object')
  for (const key of PROTOTYPE_KEYS) {
    assert.equal(effects.has(key), false, `${key} must not be a catalog entry`)
    assert.equal(core.getEffect(key), undefined, `getEffect(${key}) must be undefined`)
  }
  assert.equal(snapshot(), before, 'catalog registration must not change Object.prototype')
})
