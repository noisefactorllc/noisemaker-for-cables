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

const lightingPass = (graph) => {
  const passes = graph.passes.filter((pass) => pass.effectKey === 'filter.lighting')
  assert.equal(passes.length, 1, 'compiled graph has exactly one filter.lighting pass')
  return passes[0]
}

// `heightTex` feeds the pass's heightMap slot, a separate binding from the
// chain-fed inputTex. An explicit surface there must not disturb inputTex, and
// each height surface must reach heightMap on its own.
test('lighting binds heightMap to the surface named by heightTex', async () => {
  const graph = await compileProgram(
    'search synth, filter\n' +
    'noise().write(o1)\n' +
    'noise().lighting(heightTex: read(o1)).write(o0)\n' +
    'render(o0)',
  )

  assert.deepEqual(
    graph.passes.map((pass) => pass.effectKey).filter(Boolean),
    ['synth.noise', 'synth.noise', 'filter.lighting'],
  )
  const pass = lightingPass(graph)
  assert.equal(pass.inputs.heightMap, 'global_o1')
  assert.notEqual(pass.inputs.inputTex, 'global_o1')
  assert.equal(Object.hasOwn(pass.uniforms, 'heightMap'), false)
  assert.equal(Object.hasOwn(pass.uniforms, 'heightTex'), false)
})

const heightProgram = (args) => `search synth, filter
let body = noise(_id: "body")
let h1 = noise(_id: "h1")
let h2 = noise(_id: "h2")
h1().write(o1)
h2().write(o2)
body().lighting(${args}).write(o0)
render(o0)`

test('heightTex switches the height surface independently of inputTex', async () => {
  // Omitted: heightTex defaults to the chained input, the same texture as inputTex.
  const omitted = lightingPass(await compileProgram(heightProgram('')))
  assert.equal(omitted.inputs.heightMap, omitted.inputs.inputTex)

  const fromO1 = lightingPass(await compileProgram(heightProgram('heightTex: read(o1)')))
  const fromO2 = lightingPass(await compileProgram(heightProgram('heightTex: read(o2)')))

  assert.equal(fromO1.inputs.heightMap, 'global_o1')
  assert.equal(fromO2.inputs.heightMap, 'global_o2')
  // The body chain stays put while the height surface moves.
  assert.equal(fromO1.inputs.inputTex, omitted.inputs.inputTex)
  assert.equal(fromO2.inputs.inputTex, omitted.inputs.inputTex)
  assert.notEqual(fromO1.inputs.heightMap, fromO2.inputs.heightMap)
})
