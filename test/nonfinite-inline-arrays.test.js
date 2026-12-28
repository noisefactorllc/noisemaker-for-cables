import assert from 'node:assert/strict'
import { test } from 'node:test'

// Same shipped-browser-globals shim the other 2.x compiler tests install before
// pulling in the engine, so registerAllEffects() runs against the real catalog.
globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis
globalThis.document ||= {
  body: { appendChild() {} },
  createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
  createElementNS: () => ({ style: {} }),
  head: { appendChild() {} },
}

const { compileProgram } = await import('../src/runtime/engine.js')

// A mat3 slot reached through the volume chain and a color slot on a plain
// 2D chain: the two inline-array shapes the compiler validates element-wise.
const cubemap3d = (args) => `search synth3d, render
seed 3
noise3d(volumeSize: x16).write3d(vol0, geo0)
read3d(vol0, geo0).renderCubemap3d(${args}).write(o0)
render(o0)`

const solid = (args) => `search synth
seed 3
solid(${args}).write(o0)
render(o0)`

// `0 / 0`, `1 / 0` and `-1 / 0` are folded to non-finite Number nodes before the
// array is validated, so each one exercises the guard rather than the parser.
const NONFINITE = [
  { expr: '0 / 0', shown: 'NaN' },
  { expr: '1 / 0', shown: 'Infinity' },
  { expr: '-1 / 0', shown: '-Infinity' },
]

const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1]

// compileProgram only reports warnings through console.warn; errors throw.
const compileCapturingWarnings = async (source) => {
  const seen = []
  const previous = console.warn
  console.warn = (...args) => seen.push(args.join(' '))
  try {
    const graph = await compileProgram(source)
    return { graph, warnings: seen }
  } finally {
    console.warn = previous
  }
}

const uniformsOf = (graph, effectKey) => {
  const pass = graph.passes.find((candidate) => candidate.effectKey === effectKey)
  assert.ok(pass, `expected a ${effectKey} pass`)
  return pass.uniforms
}

const outOfRange = (param, effect, shown) =>
  new RegExp(
    `S002: Argument out of range for '${param}' in ${effect}\\(\\) `
    + `\\(got ${shown}, requires a finite number\\)`,
  )

// The value a slot holds when the argument is not authored at all: the declared
// default, which is what a refused array must fall back to.
const defaultCubemap3d = async () => uniformsOf(await compileProgram(cubemap3d('threshold: 0.5')), 'render.renderCubemap3d').cubeBasis
const defaultSolidColor = async () => uniformsOf(await compileProgram(solid('alpha: 1')), 'synth.solid').color

test('cubeBasis defaults to the identity basis when the argument is omitted', async () => {
  assert.deepEqual(await defaultCubemap3d(), IDENTITY)
})

test('solid color defaults to mid grey when the argument is omitted', async () => {
  assert.deepEqual(await defaultSolidColor(), [0.5, 0.5, 0.5])
})

// --- renderCubemap3d().cubeBasis (mat3) ------------------------------------

// A finite basis is carried through untouched and stays silent: the control that
// makes the fallback below meaningful.
test('a finite cubeBasis mat3 array is kept verbatim with no diagnostic', async () => {
  const authored = [0, 1, 0, -1, 0, 0, 0, 0, 1]
  const { graph, warnings } = await compileCapturingWarnings(
    cubemap3d(`cubeBasis: [${authored.join(', ')}]`),
  )
  const uniforms = uniformsOf(graph, 'render.renderCubemap3d')
  assert.deepEqual(uniforms.cubeBasis, authored)
  assert.notDeepEqual(uniforms.cubeBasis, IDENTITY)
  assert.deepEqual(warnings, [])
  assert.deepEqual(
    graph.passes.map((pass) => pass.effectKey ?? null),
    ['synth3d.noise3d', null, null, 'render.renderCubemap3d', null],
  )
})

for (const { expr, shown } of NONFINITE) {
  test(`cubeBasis mat3 with ${expr} warns S002 and falls back to the identity basis`, async () => {
    const { graph, warnings } = await compileCapturingWarnings(
      cubemap3d(`cubeBasis: [${expr}, 0, 0, 0, 1, 0, 0, 0, 1]`),
    )
    // The compile still resolves; the element is reported, not thrown.
    const uniforms = uniformsOf(graph, 'render.renderCubemap3d')
    assert.deepEqual(uniforms.cubeBasis, IDENTITY)
    assert.equal(warnings.length, 1, `expected one warning, saw ${JSON.stringify(warnings)}`)
    assert.match(warnings[0], outOfRange('cubeBasis', 'renderCubemap3d', shown))
  })

  test(`cubeBasis mat3 with ${expr} in a non-leading slot falls back the same way`, async () => {
    const { graph, warnings } = await compileCapturingWarnings(
      cubemap3d(`cubeBasis: [0, 1, 0, -1, 0, 0, ${expr}, 0, 1]`),
    )
    assert.deepEqual(uniformsOf(graph, 'render.renderCubemap3d').cubeBasis, IDENTITY)
    assert.equal(warnings.length, 1)
    assert.match(warnings[0], outOfRange('cubeBasis', 'renderCubemap3d', shown))
  })
}

// Every bad element is reported on its own, and the array is replaced whole:
// no partially finite basis is handed to the uniform.
test('a cubeBasis mat3 with three non-finite elements reports each one', async () => {
  const { graph, warnings } = await compileCapturingWarnings(
    cubemap3d('cubeBasis: [0 / 0, 1 / 0, -1 / 0, 0, 1, 0, 0, 0, 1]'),
  )
  assert.deepEqual(uniformsOf(graph, 'render.renderCubemap3d').cubeBasis, IDENTITY)
  assert.equal(warnings.length, 3, `expected three warnings, saw ${JSON.stringify(warnings)}`)
  assert.match(warnings[0], outOfRange('cubeBasis', 'renderCubemap3d', 'NaN'))
  assert.match(warnings[1], outOfRange('cubeBasis', 'renderCubemap3d', 'Infinity'))
  assert.match(warnings[2], outOfRange('cubeBasis', 'renderCubemap3d', '-Infinity'))
})

// --- solid().color (vec3) --------------------------------------------------

test('a finite solid color array is kept verbatim with no diagnostic', async () => {
  const { graph, warnings } = await compileCapturingWarnings(solid('color: [0.2, 0.4, 0.6]'))
  assert.deepEqual(uniformsOf(graph, 'synth.solid').color, [0.2, 0.4, 0.6])
  assert.deepEqual(warnings, [])
  assert.deepEqual(
    graph.passes.map((pass) => pass.effectKey ?? null),
    ['synth.solid', null],
  )
})

for (const { expr, shown } of NONFINITE) {
  test(`solid color with ${expr} warns S002 and falls back to the default color`, async () => {
    const expected = await defaultSolidColor()
    const { graph, warnings } = await compileCapturingWarnings(solid(`color: [${expr}, 0.4, 0.6]`))
    assert.deepEqual(uniformsOf(graph, 'synth.solid').color, expected)
    assert.deepEqual(uniformsOf(graph, 'synth.solid').color, [0.5, 0.5, 0.5])
    assert.equal(warnings.length, 1, `expected one warning, saw ${JSON.stringify(warnings)}`)
    assert.match(warnings[0], outOfRange('color', 'solid', shown))
  })
}

// A non-finite element behind the array survives the whole compile as a warning
// only: the program is not refused and the sibling alpha argument is untouched.
test('a non-finite solid color does not disturb the other arguments', async () => {
  const { graph, warnings } = await compileCapturingWarnings(
    solid('color: [1 / 0, 0.4, 0.6], alpha: 0.25'),
  )
  const uniforms = uniformsOf(graph, 'synth.solid')
  assert.deepEqual(uniforms.color, [0.5, 0.5, 0.5])
  assert.equal(uniforms.alpha, 0.25)
  assert.equal(warnings.length, 1)
})
