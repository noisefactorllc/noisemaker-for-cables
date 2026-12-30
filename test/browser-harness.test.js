import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  compareReadbacks,
  concatenateReadbacks,
  diffSnapshots,
  exactReadbacks,
  readFloatTexture,
} from './browser/harness/webgl.js'

function createReadbackGL(values) {
  return {
    COLOR_ATTACHMENT0: 0x8ce0,
    FLOAT: 0x1406,
    FRAMEBUFFER_COMPLETE: 0x8cd5,
    NO_ERROR: 0,
    PACK_ALIGNMENT: 0x0d05,
    PACK_ROW_LENGTH: 0x0d02,
    PACK_SKIP_PIXELS: 0x0d04,
    PACK_SKIP_ROWS: 0x0d03,
    PIXEL_PACK_BUFFER: 0x88eb,
    READ_FRAMEBUFFER: 0x8ca8,
    RGBA: 0x1908,
    TEXTURE_2D: 0x0de1,
    bindBuffer() {},
    bindFramebuffer() {},
    checkFramebufferStatus() { return this.FRAMEBUFFER_COMPLETE },
    createFramebuffer() { return {} },
    deleteFramebuffer() {},
    framebufferTexture2D() {},
    getError() { return this.NO_ERROR },
    isContextLost() { return false },
    pixelStorei() {},
    readBuffer() {},
    readPixels(_x, _y, _width, _height, _format, _type, destination) {
      destination.set(values)
    },
  }
}

function readbackFor(value) {
  return readFloatTexture(createReadbackGL([value, 0, 0, 1]), {
    handle: {},
    height: 1,
    width: 1,
  })
}

function legacyRgba8(value) {
  return Math.max(0, Math.min(255, Math.round(value * 255)))
}

const MUTATIONS = Object.freeze([
  {
    adapter: Math.fround(0.25 + 1 / 1024),
    id: 'sub-RGBA8 fractional',
    reference: 0.25,
  },
  {
    adapter: -0.5,
    id: 'negative',
    reference: 0,
  },
  {
    adapter: 2,
    id: 'HDR',
    reference: 1,
  },
])

test('FLOAT readback stays top-down Float32 without clamping negative or HDR channels', () => {
  assert.equal(globalThis.document, undefined, 'the Node harness has no DOM shim')
  const bottomPixel = [-0.5, 2, 0.25, 1]
  const topPixel = [3, -2, 4, 1]

  const readback = readFloatTexture(
    createReadbackGL([...bottomPixel, ...topPixel]),
    { handle: {}, height: 2, width: 1 },
  )

  assert.equal(readback.data instanceof Float32Array, true)
  assert.deepEqual(readback, {
    data: new Float32Array([...topPixel, ...bottomPixel]),
    finite: true,
    height: 2,
    width: 1,
  })
})

test('FLOAT readback rejects non-finite channels', () => {
  assert.throws(
    () => readbackFor(Number.NaN),
    /non-finite float readback at channel 0/,
  )
})

for (const mutation of MUTATIONS) {
  test(`${mutation.id} differences invisible in RGBA8 fail native parity and exact copy`, () => {
    assert.equal(
      legacyRgba8(mutation.reference),
      legacyRgba8(mutation.adapter),
      'the regression mutation must be hidden by the legacy RGBA8 conversion',
    )
    const reference = readbackFor(mutation.reference)
    const adapter = readbackFor(mutation.adapter)

    const comparison = compareReadbacks(mutation.id, reference, adapter, 0)

    assert.equal(comparison.accepted, false)
    assert.equal(comparison.channelCeiling, 0)
    assert.equal(comparison.comparedChannels, 4)
    assert.equal(comparison.mismatchedChannels, 1)
    assert.equal(comparison.firstDivergences.length, 1)
    assert.equal(exactReadbacks(reference, adapter), false)
  })
}

test('concatenation preserves native negative and HDR float channels', () => {
  const concatenated = concatenateReadbacks([
    {
      data: new Float32Array([-0.5, 2, 0.25, 1]),
      finite: true,
      height: 1,
      width: 1,
    },
    {
      data: new Float32Array([4, -3, 0.5, 1]),
      finite: true,
      height: 1,
      width: 1,
    },
  ])

  assert.equal(concatenated.data instanceof Float32Array, true)
  assert.deepEqual(
    concatenated.data,
    new Float32Array([-0.5, 2, 0.25, 1, 4, -3, 0.5, 1]),
  )
})

test('exact readback comparison uses raw Float32 bits for signed zero and NaN payloads', () => {
  const fromBits = (bits) => ({
    data: new Float32Array(new Uint32Array(bits).buffer),
    finite: false,
    height: 1,
    width: 1,
  })
  const positiveZero = fromBits([0x00000000, 0, 0, 0x3f800000])
  const negativeZero = fromBits([0x80000000, 0, 0, 0x3f800000])
  const nanPayloadA = fromBits([0x7fc00001, 0, 0, 0x3f800000])
  const sameNanPayload = fromBits([0x7fc00001, 0, 0, 0x3f800000])
  const nanPayloadB = fromBits([0x7fc00002, 0, 0, 0x3f800000])

  assert.equal(exactReadbacks(positiveZero, negativeZero), false)
  assert.equal(exactReadbacks(nanPayloadA, sameNanPayload), true)
  assert.equal(exactReadbacks(nanPayloadA, nanPayloadB), false)
})

test('readback comparison rejects mismatched channel counts and non-float payloads', () => {
  const readback = (data, width, height) => ({ data, finite: true, height, width })

  assert.throws(
    () => compareReadbacks('short', readback(new Float32Array(8), 1, 2), readback(new Float32Array(4), 1, 2)),
    /adapter readback channel count 4 != 8/,
  )
  assert.throws(
    () => compareReadbacks('bad-data', readback([0, 0, 0, 1], 1, 1), readback(new Float32Array(4), 1, 1)),
    /reference readback data must be a Float32Array/,
  )
  assert.throws(
    () => compareReadbacks('fractional', readback(new Float32Array(4), 0.5, 1), readback(new Float32Array(4), 0.5, 1)),
    /reference readback dimensions must be integers/,
  )
})

test('readback comparison reports per-channel statistics and the divergence cap', () => {
  const pixels = (values) => ({
    data: new Float32Array(values.flatMap((value) => [value, 0, 0, 1])),
    finite: true,
    height: 1,
    width: values.length,
  })

  const single = compareReadbacks('single', pixels([0.5]), pixels([0.75]), 0)
  assert.equal(single.comparedChannels, 4)
  assert.equal(single.mismatchedChannels, 1)
  assert.equal(single.maxChannelError, 0.25)
  assert.equal(single.meanChannelError, 0.0625)
  assert.equal(single.mismatchPercentage, 25)
  assert.deepEqual(single.firstDivergences, [{
    adapter: [0.75, 0, 0, 1],
    channelErrors: [0.25, 0, 0, 0],
    reference: [0.5, 0, 0, 1],
    x: 0,
    y: 0,
  }])

  const ceiling = compareReadbacks('ceiling', pixels([0.5]), pixels([0.75]), 1)
  assert.equal(ceiling.accepted, true)
  assert.equal(ceiling.channelCeiling, 1)

  const wide = compareReadbacks('wide', pixels(Array(20).fill(0)), pixels(Array(20).fill(1)), 0)
  assert.equal(wide.comparedChannels, 80)
  assert.equal(wide.mismatchedChannels, 20)
  assert.equal(wide.mismatchPercentage, 25)
  assert.equal(wide.maxChannelError, 1)
  assert.equal(wide.firstDivergences.length, 16)
  assert.deepEqual(
    wide.firstDivergences.map(({ x }) => x),
    Array.from({ length: 16 }, (_, index) => index),
  )
})

test('readback comparison marks any NaN channel as a mismatch', () => {
  const readback = (value) => ({
    data: new Float32Array([value, 0, 0, 1]),
    finite: true,
    height: 1,
    width: 1,
  })

  const comparison = compareReadbacks('nan', readback(Number.NaN), readback(Number.NaN), 0)
  assert.equal(comparison.mismatchedChannels, 1)
  assert.equal(comparison.accepted, false)
  assert.equal(Number.isNaN(comparison.meanChannelError), true)
})

test('concatenation rejects width mismatches and malformed members, and carries the finite flag', () => {
  const readback = (data, width, height, finite = true) => ({ data, finite, height, width })

  assert.throws(() => concatenateReadbacks([]), /cannot concatenate zero readbacks/)
  assert.throws(
    () => concatenateReadbacks([
      readback(new Float32Array(4), 1, 1),
      readback(new Float32Array(8), 2, 1),
    ]),
    /concatenated readback widths differ/,
  )
  assert.throws(
    () => concatenateReadbacks([readback(new Float32Array(4), 1, 2)]),
    /concatenated readback channel count 4 != 8/,
  )

  const mixed = concatenateReadbacks([
    readback(new Float32Array([0, 0, 0, 1]), 1, 1, false),
    readback(new Float32Array([0, 0, 0, 1]), 1, 1),
  ])
  assert.equal(mixed.finite, false)
  assert.equal(mixed.width, 1)
  assert.equal(mixed.height, 2)
})

test('snapshot diffing is value-sensitive, key-order independent, and shape-aware', () => {
  assert.deepEqual(diffSnapshots({ a: 1, b: 2 }, { b: 2, a: 1 }), [])
  assert.deepEqual(diffSnapshots({ a: 1 }, { a: 1, b: 2 }), ['state.b: value differs'])
  assert.deepEqual(
    diffSnapshots({ list: [1, 2] }, { list: [1, 2, 3] }),
    ['state.list: array shape differs'],
  )
  assert.deepEqual(
    diffSnapshots({ tex: new Float32Array([0, 1]) }, { tex: new Float32Array([0, 2]) }),
    ['state.tex[1]: value differs'],
  )
  assert.deepEqual(diffSnapshots({ nested: { deep: null } }, { nested: { deep: 0 } }), [
    'state.nested.deep: value differs',
  ])
})
