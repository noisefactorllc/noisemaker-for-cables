import assert from 'node:assert/strict'
import { test } from 'node:test'

// Color arguments authored as vec3(...)/vec4(...) must reach the shader as
// floats. The legacy hex path is an 8-bit pipeline: 0xFF -> 1, 0x19 -> 25/255,
// so 0.1 through hex comes back as 26/255 == 0.10196078431372549. The 2.x
// contract (noisemaker 2.x 29a16c15 / b1972b6f) is that a vector literal keeps
// the authored double exactly, and that HDR components above 1.0 are neither
// clamped nor wrapped. These assertions pin bit identity, not a tolerance.
const globals = () => {
  globalThis.HTMLElement ||= class {}
  globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
  globalThis.window ||= globalThis
  globalThis.document ||= {
    body: { appendChild() {} },
    createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
    createElementNS: () => ({ style: {} }),
    head: { appendChild() {} },
  }
}
globals()

const { compileProgram } = await import('../src/runtime/engine.js')

const quantize8 = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255) / 255

// The shipped 2.x compiler: engine.compileProgram -> vendor core compileGraph
// with the full effect catalog registered.
async function colorOf(body) {
  const source = `search synth\n${body}.write(o0)\nrender(o0)`
  const graph = await compileProgram(source)
  assert.ok(Array.isArray(graph.passes) && graph.passes.length > 0, `${body}: no passes compiled`)
  const pass = graph.passes[0]
  assert.equal(typeof pass.program, 'string', `${body}: no program id`)
  return { color: pass.uniforms.color, glsl: graph.programs[pass.program].glsl }
}

function assertExact(actual, authored, label) {
  assert.ok(Array.isArray(actual), `${label}: color must compile to an array, got ${typeof actual}`)
  assert.equal(actual.length, authored.length, `${label}: component count preserved`)
  for (let i = 0; i < authored.length; i += 1) {
    assert.ok(
      Object.is(actual[i], authored[i]),
      `${label}[${i}]: expected ${authored[i]}, got ${actual[i]} (8-bit step would be ${quantize8(authored[i])})`,
    )
  }
}

test('vec3(0.1, 0.25, 0.75) compiles to exact floats', async () => {
  const { color, glsl } = await colorOf('solid(color: vec3(0.1, 0.25, 0.75))')
  assertExact(color, [0.1, 0.25, 0.75], 'vec3')
  // The uniform the value feeds is a float vec3, not a packed 8-bit texture.
  assert.match(glsl, /uniform vec3 color;/)
})

test('vec4(0.1, 0.25, 0.75, 0.5) compiles to exact floats including alpha', async () => {
  const { color, glsl } = await colorOf('solid(color: vec4(0.1, 0.25, 0.75, 0.5))')
  assertExact(color, [0.1, 0.25, 0.75, 0.5], 'vec4')
  // Alpha rides its own float uniform; 0.5 must not land on 128/255.
  assert.equal(color[3], 0.5)
  assert.notEqual(color[3], 128 / 255)
  assert.match(glsl, /uniform float alpha;/)
  assert.match(glsl, /vec4\(color \* alpha, alpha\)/)
})

test('0.1 is not rounded to the 8-bit step 26/255', async () => {
  const { color } = await colorOf('solid(color: vec3(0.1, 0.3, 0.75))')
  assert.equal(color[0], 0.1)
  assert.notEqual(color[0], 26 / 255)
  assert.notEqual(color[0], quantize8(0.1))
  assert.ok(Math.abs(color[0] - 26 / 255) > 1e-12, `0.1 collapsed to 26/255 (0.10196078...): ${color[0]}`)
  assert.equal(color[1], 0.3)
  assert.notEqual(color[1], 77 / 255)
})

test('sub-8-bit precision (0.1001, 0.3333, 0.7777) survives compilation', async () => {
  const { color } = await colorOf('solid(color: vec3(0.1001, 0.3333, 0.7777))')
  assertExact(color, [0.1001, 0.3333, 0.7777], 'fine')
})

test('long-mantissa doubles survive compilation unchanged', async () => {
  const values = [0.1234567890123, 0.9876543210987, 0.5000000000001]
  const { color } = await colorOf(`solid(color: vec3(${values.join(', ')}))`)
  assertExact(color, values, 'mantissa')
})

test('HDR components above 1.0 are preserved, not clamped or wrapped', async () => {
  assertExact(
    (await colorOf('solid(color: vec3(1.5, 2.25, 3.75))')).color,
    [1.5, 2.25, 3.75],
    'hdr-vec3',
  )
  assertExact(
    (await colorOf('solid(color: vec4(1.5, 2.25, 3.75, 2.5))')).color,
    [1.5, 2.25, 3.75, 2.5],
    'hdr-vec4',
  )
})

test('non-vacuity: the same predicate does catch 8-bit quantization on the hex path', async () => {
  // A hex literal is the 8-bit path. It must round-trip through exact 8-bit
  // steps, which proves assertExact can fail on quantized input rather than
  // accepting anything the compiler emits.
  const hex = (await colorOf('solid(color: #1A4080)')).color
  assertExact(hex, [26 / 255, 64 / 255, 128 / 255, 1], 'hex')
  assert.notEqual(hex[0], 0.1)
  assert.throws(
    () => assertExact(hex, [0.1, 0.25, 0.5, 1], 'hex-as-float'),
    /hex-as-float\[0\]: expected 0\.1/,
  )

  // The vec literal must not be silently rewritten to the hex value either:
  // 0.1 and 26/255 must stay distinct in the compiled graph.
  const vec = (await colorOf('solid(color: vec3(0.1, 0.25, 0.5))')).color
  assert.notDeepEqual(vec.slice(0, 3), hex.slice(0, 3))
  assert.throws(
    () => assertExact(vec, [quantize8(0.1), quantize8(0.25), quantize8(0.5)], 'vec-quantized'),
    /vec-quantized\[0\]/,
  )
})
