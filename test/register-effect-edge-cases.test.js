import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  assertSupportedPortableDefinition,
  registerEffectInstance,
} from '../src/runtime/register-effect.js'

const FORMAT = 'noisemaker-portable-effect'
const prototypeNames = () => Object.getOwnPropertyNames(Object.prototype).sort().join(',')
const withFormat = (extra) => ({ format: FORMAT, version: 2, ...extra })

function createFakeCore() {
  const calls = { effects: [], ops: [] }
  return {
    calls,
    stdEnums: {},
    registerEffect(name, instance) {
      calls.effects.push([name, instance])
    },
    registerOp(name, spec) {
      calls.ops.push([name, spec])
    },
    registerStarterOps() {},
  }
}

// A malformed definition must always surface as the documented Error about the
// offending field, never as a formatter TypeError.
function expectDiagnostic(definition, pattern, label) {
  try {
    assertSupportedPortableDefinition(definition, 'user/probe')
  } catch (error) {
    assert.ok(error instanceof Error, `${label}: expected Error`)
    assert.notEqual(error.constructor, TypeError, `${label}: formatter must not throw TypeError`)
    assert.match(error.message, pattern, `${label}: message must name the field`)
    return error.message
  }
  assert.fail(`${label}: expected the definition to be rejected`)
}

test('non-finite and unserializable diagnostic values are reported, not thrown from the formatter', () => {
  for (const [value, expected] of [
    [NaN, 'NaN'],
    [Infinity, 'Infinity'],
    [-Infinity, '-Infinity'],
    [10n, '10n'],
    [Symbol('bad'), 'Symbol(bad)'],
  ]) {
    const message = expectDiagnostic(withFormat({ tiling: value }), /invalid tiling/, `tiling ${expected}`)
    assert.ok(message.includes(expected), `tiling ${expected}: got ${message}`)
  }

  for (const [value, expected] of [
    [NaN, 'NaN'],
    [10n, '10n'],
  ]) {
    const message = expectDiagnostic(withFormat({ loopLevel: value }), /invalid loopLevel/, `loopLevel ${expected}`)
    assert.ok(message.includes(expected), `loopLevel ${expected}: got ${message}`)
  }

  for (const value of [10n, Symbol('fmt'), Object.assign({}, { self: null })]) {
    if (typeof value === 'object') value.self = value
    expectDiagnostic(withFormat({ format: value }), /unsupported portable format/, 'format value')
  }
})

test('portable version diagnostics survive BigInt, symbol, and circular inputs', () => {
  const circular = {}
  circular.self = circular

  for (const version of [3n, Symbol('v'), circular, '2', NaN]) {
    const message = expectDiagnostic(
      { format: FORMAT, version },
      /unsupported portable format version/,
      'version value',
    )
    assert.match(message, /supported: 2/)
  }

  // The documented boundary still holds: 2 as a non-integer number is rejected,
  // 2.0 is the integer 2 and stays accepted.
  assert.doesNotThrow(() => assertSupportedPortableDefinition(withFormat({ version: 2.0 })))
  assert.doesNotThrow(() => assertSupportedPortableDefinition({ version: 1 }, 'user/legacy'))
})

test('samplingRadius nesting accepts depth 8, rejects depth 9, and never overflows the stack', () => {
  const nest = (depth) => {
    let radius = { px: 1 }
    for (let i = 0; i < depth; i++) radius = { max: [radius] }
    return radius
  }

  assert.doesNotThrow(() => assertSupportedPortableDefinition({ tiling: 'overlap', samplingRadius: nest(8) }))
  assert.throws(
    () => assertSupportedPortableDefinition({ tiling: 'overlap', samplingRadius: nest(9) }),
    /exceeds maximum nesting depth/,
  )

  let deep = { px: 1 }
  for (let i = 0; i < 5000; i++) deep = { sum: [deep] }
  assert.throws(
    () => assertSupportedPortableDefinition({ tiling: 'overlap', samplingRadius: deep }),
    /exceeds maximum nesting depth/,
  )
})

test('own __proto__ keys in a radius spec or globals stay own keys and never reach Object.prototype', () => {
  const before = prototypeNames()

  const spec = { px: 1 }
  Object.defineProperty(spec, '__proto__', { value: 5, enumerable: true, writable: true, configurable: true })
  assert.throws(
    () => assertSupportedPortableDefinition({ tiling: 'overlap', samplingRadius: spec }),
    /not a recognized pixel-radius field/,
  )

  const combine = {}
  Object.defineProperty(combine, '__proto__', { value: [{ px: 1 }], enumerable: true, writable: true, configurable: true })
  assert.throws(
    () => assertSupportedPortableDefinition({ tiling: 'overlap', samplingRadius: combine }),
    /must specify exactly one of px, param, max, sum, or prod/,
  )

  // A JSON-parsed globals object owns "__proto__"; naming it must be treated as a
  // declaration rather than an inherited lookup.
  const globals = JSON.parse('{"__proto__":{"type":"float","default":1}}')
  assert.ok(Object.hasOwn(globals, '__proto__'))
  assert.doesNotThrow(() =>
    assertSupportedPortableDefinition({ tiling: 'overlap', globals, samplingRadius: { param: '__proto__' } }),
  )

  assert.equal(prototypeNames(), before, 'Object.prototype own names must not change')
  assert.equal(Object.getPrototypeOf(globals), Object.prototype, 'globals must keep a plain prototype')
})

test('radius numeric fields reject non-finite values and keep signed zero valid', () => {
  for (const radius of [
    { px: NaN },
    { px: Infinity },
    { px: -1 },
    { param: 'r', scale: NaN },
    { param: 'r', add: Infinity },
    { param: 'r', min: -1 },
    { param: 'r', max: -2 },
  ]) {
    assert.throws(
      () => assertSupportedPortableDefinition({
        tiling: 'overlap',
        globals: { r: { type: 'float', default: 1 } },
        samplingRadius: radius,
      }),
      Error,
      `expected ${JSON.stringify(radius)} to be rejected`,
    )
  }

  const globals = { r: { type: 'float', default: 1 } }
  assert.doesNotThrow(() =>
    assertSupportedPortableDefinition({ tiling: 'overlap', globals, samplingRadius: { px: -0 } }))
  assert.doesNotThrow(() =>
    assertSupportedPortableDefinition({ tiling: 'overlap', globals, samplingRadius: { param: 'r', min: 0, max: 0 } }))
  assert.throws(
    () => assertSupportedPortableDefinition({ tiling: 'overlap', globals, samplingRadius: { param: 'r', min: 2, max: 1 } }),
    /must not exceed max/,
  )
})

test('a rejected registration releases its effect id so a corrected definition registers once', async () => {
  const core = createFakeCore()
  await assert.rejects(
    registerEffectInstance(core, 'synth', 'retry', { format: FORMAT, version: 9, globals: {}, passes: {} }),
    /unsupported portable format version/,
  )
  assert.equal(core.calls.ops.length, 0)
  assert.equal(core.calls.effects.length, 0)

  const corrected = { globals: {}, passes: {} }
  assert.equal(await registerEffectInstance(core, 'synth', 'retry', corrected), true)
  assert.equal(await registerEffectInstance(core, 'synth', 'retry', corrected), false)
  assert.equal(core.calls.ops.length, 1)
  assert.equal(core.calls.effects.length, 4)
})
