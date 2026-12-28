import assert from 'node:assert/strict'
import { test } from 'node:test'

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

// GAP-064: a saved partial call (`let c = a()`) draws at the let and binds that
// draw. Passing it as `blendTex: c` must bind the saved node's output rather
// than draw again, so the graph matches the `let t = c` control: one noise
// pass, seeded 32, feeding mixer.blendMode along with solid().
const program = (line) => [
  'search synth, mixer',
  'seed 7',
  'let a = noise().noise()',
  'let c = a()',
  'let a = noise',
  line,
  'solid().d().write(o0)',
  'render(o0)',
].join('\n')

const partial = program('let d = blendMode(blendTex: c)')
const direct = program('let t = c\nlet d = blendMode(blendTex: t)')
const inline = program('let d = blendMode(blendTex: a())')

const noiseSeeds = (compiled) => compiled.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.uniforms.seed)
const blended = (compiled) => compiled.passes.find((pass) => pass.effectKey === 'mixer.blendMode')
const noisePass = (compiled) => compiled.passes.find((pass) => pass.effectKey === 'synth.noise')
const solidPass = (compiled) => compiled.passes.find((pass) => pass.effectKey === 'synth.solid')

test('a saved partial call binds its one draw as blendTex instead of redrawing', async () => {
  const compiled = await compileProgram(partial)
  assert.deepEqual(noiseSeeds(compiled), [32])
  assert.equal(compiled.passes.length, 4)

  const blend = blended(compiled)
  const tex = blend.inputs.tex
  assert.equal(tex, noisePass(compiled).outputs.fragColor)
  assert.equal(blend.inputs.inputTex, solidPass(compiled).outputs.color)
  assert.notEqual(tex, blend.inputs.inputTex)
})

test('the saved partial call blends the same as the direct let t = c control', async () => {
  const partialGraph = await compileProgram(partial)
  const directGraph = await compileProgram(direct)
  assert.deepEqual(
    partialGraph.passes.map((pass) => [pass.effectKey, pass.uniforms.seed]),
    directGraph.passes.map((pass) => [pass.effectKey, pass.uniforms.seed]),
  )
  assert.deepEqual(blended(partialGraph).inputs, blended(directGraph).inputs)
  assert.deepEqual(partialGraph.passes.map((pass) => pass.inputs), directGraph.passes.map((pass) => pass.inputs))
})

test('an inline a() at the blendTex site draws there, unlike the saved binding', async () => {
  const saved = await compileProgram(partial)
  const redrawn = await compileProgram(inline)
  assert.deepEqual(noiseSeeds(redrawn), [1])
  assert.deepEqual(
    redrawn.passes.map((pass) => pass.effectKey),
    saved.passes.map((pass) => pass.effectKey),
  )
  assert.notDeepEqual(noiseSeeds(redrawn), noiseSeeds(saved))
  assert.deepEqual(blended(redrawn).inputs, blended(saved).inputs)
})

test('write and render passes forward the blend output', async () => {
  const compiled = await compileProgram(partial)
  const blendOut = blended(compiled).outputs.fragColor
  const writer = compiled.passes.find((pass) => pass.inputs?.src === blendOut)
  assert.ok(writer, `expected a pass reading ${blendOut}`)
  assert.equal(writer.effectKey, undefined)
  assert.equal(writer.inputs.src, blendOut)
})
