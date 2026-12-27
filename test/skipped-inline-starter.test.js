import assert from 'node:assert/strict'
import { test } from 'node:test'

globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis

const { compileProgram } = await import('../src/runtime/engine.js')

async function compiled(body) {
  return compileProgram(['search synth, synth3d, render', body, 'render(o0)'].join('\n'))
}

const normalizeIds = (obj) => (obj === undefined
  ? undefined
  : Object.fromEntries(Object.entries(obj).map(([slot, value]) => [
    slot,
    String(value).replace(/^node_\d+_/, 'node_N_'),
  ])))

// Pass ids and node indices shift with the omitted step, so the shape drops them.
const graphShape = (graph) => ({
  renderSurface: graph.renderSurface,
  passes: graph.passes.map((pass) => ({
    effectKey: pass.effectKey || pass.type,
    inputs: normalizeIds(pass.inputs),
    inlineInputs: normalizeIds(pass.inlineInputs),
    inline3d: normalizeIds(pass.inline3d),
    outputs: normalizeIds(pass.outputs),
    uniforms: pass.uniforms,
    viewport: pass.viewport,
  })),
})

const effectKeys = (graph) => graph.passes.map((pass) => pass.effectKey || pass.type)
const passOf = (graph, effectKey) => graph.passes.find((pass) => pass.effectKey === effectKey)
const blitOf = (graph) => graph.passes.find((pass) => pass.outputs?.color === 'global_o0')
const hasVolumeSurface = (graph) => graph.passes.some(
  (pass) => Object.values(pass.outputs || {}).some((value) => /volumeCache|geoBuffer/.test(String(value))),
)
const volumeUniformKeys = (pass) => Object.keys(pass.uniforms || {}).filter((key) => /volume|3d/i.test(key))

const SKIPPED_3D = 'seed 7\nnoise().noise3d(volumeSize: x16, _skip: true).write(o0)'
const OMITTED_3D = 'seed 7\nnoise().write(o0)'
const LIVE_3D = 'seed 7\nnoise().noise3d(volumeSize: x16, _skip: false).write(o0)'

test('a skipped inline 3D starter compiles like the omitted starter and leaks no volume', async () => {
  const skipped = await compiled(SKIPPED_3D)
  const omitted = await compiled(OMITTED_3D)

  assert.deepEqual(effectKeys(skipped), ['synth.noise', 'render'])
  assert.equal(passOf(skipped, 'synth3d.noise3d'), undefined)

  const source = skipped.passes[0]
  const blit = blitOf(skipped)
  assert.equal(source.effectKey, 'synth.noise')
  assert.ok(blit, 'the o0 blit must survive the skipped step')
  assert.equal(blit.inputs.src, source.outputs.fragColor)
  assert.equal(skipped.renderSurface, 'o0')

  // Nothing of the skipped starter survives: no volume pass, viewport, uniform or input.
  assert.equal(hasVolumeSurface(skipped), false)
  for (const pass of skipped.passes) {
    assert.deepEqual(volumeUniformKeys(pass), [], `${pass.id} must not carry a volume uniform`)
    assert.equal(pass.viewport, undefined, `${pass.id} must not size from a volume`)
    assert.equal(
      Object.values(pass.inputs || {}).some((value) => /volume|3d|inputTex3d/i.test(String(value))),
      false,
      `${pass.id} must not read a leaked volume input`,
    )
  }

  // Byte-for-byte the pipeline of a program that never named the starter.
  assert.deepEqual(graphShape(skipped), graphShape(omitted))
  assert.equal(omitted.passes[0].uniforms.seed, source.uniforms.seed)
})

test('the same inline 3D starter with _skip: false still emits its volume pass', async () => {
  const skipped = await compiled(SKIPPED_3D)
  const live = await compiled(LIVE_3D)

  assert.deepEqual(effectKeys(live), ['synth.noise', 'synth3d.noise3d'])
  assert.deepEqual(effectKeys(skipped), ['synth.noise', 'render'])

  const volumePass = passOf(live, 'synth3d.noise3d')
  assert.ok(volumePass, '_skip: false must execute the starter')
  assert.equal(volumePass.uniforms.volumeSize, 16)
  assert.equal(volumePass.uniforms.volumeSize_chain_0, 16)
  assert.equal(volumePass.viewport.width.param, 'volumeSize')
  assert.equal(hasVolumeSurface(live), true)
  assert.match(volumePass.outputs.color, /volumeCache$/)
  assert.match(volumePass.outputs.geoOut, /geoBuffer$/)

  // An executed 3D starter replaces the image, so the o0 write has nothing 2D to blit.
  assert.equal(blitOf(live), undefined)
  assert.notDeepEqual(graphShape(live), graphShape(skipped))
})

const SKIPPED_SOLID = 'noise3d(volumeSize: x16).solid(_skip: true).render3d().write(o0)'
const OMITTED_SOLID = 'noise3d(volumeSize: x16).render3d().write(o0)'
const LIVE_SOLID = 'noise3d(volumeSize: x16).solid(_skip: false).render3d().write(o0)'

test('a skipped inline solid compiles like the omitted solid and keeps the volume binding', async () => {
  const skipped = await compiled(SKIPPED_SOLID)
  const omitted = await compiled(OMITTED_SOLID)

  assert.deepEqual(effectKeys(skipped), ['synth3d.noise3d', 'render.render3d', 'render'])
  assert.equal(passOf(skipped, 'synth.solid'), undefined)

  const renderPass = passOf(skipped, 'render.render3d')
  const volumePass = passOf(skipped, 'synth3d.noise3d')
  assert.ok(renderPass && volumePass, 'the volume and its render3d must both be emitted')
  assert.ok(blitOf(skipped), 'the o0 blit must survive the skipped solid')
  assert.equal(blitOf(skipped).inputs.src, renderPass.outputs.color)
  assert.equal(skipped.renderSurface, 'o0')

  // The skipped solid must not detach the volume the way an executing solid does.
  assert.deepEqual(renderPass.inputs, { volumeCache: volumePass.outputs.color })
  assert.notEqual(renderPass.inputs.volumeCache, 'inputTex3d')
  assert.equal(renderPass.uniforms.volumeSize, 16)
  assert.equal(renderPass.uniforms.volumeSize_chain_0, 16)
  assert.equal(renderPass.viewport, undefined)

  // No solid state leaks into the passes that remain.
  for (const pass of skipped.passes) {
    assert.equal(
      Object.hasOwn(pass.uniforms || {}, 'color'),
      false,
      `${pass.id} must not inherit solid colour`,
    )
    assert.equal(
      Object.hasOwn(pass.uniforms || {}, 'alpha'),
      false,
      `${pass.id} must not inherit solid alpha`,
    )
  }

  // Identical pipeline to the program that never named the solid.
  assert.deepEqual(graphShape(skipped), graphShape(omitted))
  assert.deepEqual(renderPass.uniforms, passOf(omitted, 'render.render3d').uniforms)
})

test('the same inline solid with _skip: false executes and detaches render3d to inputTex3d', async () => {
  const skipped = await compiled(SKIPPED_SOLID)
  const live = await compiled(LIVE_SOLID)

  assert.deepEqual(effectKeys(live), ['synth3d.noise3d', 'synth.solid', 'render.render3d', 'render'])
  assert.equal(passOf(live, 'synth.solid').uniforms.alpha, 1)
  assert.deepEqual(volumeUniformKeys(passOf(live, 'synth.solid')), [
    'volumeSize',
    'volumeSize_chain_0',
  ])

  const renderPass = passOf(live, 'render.render3d')
  const skippedRender = passOf(skipped, 'render.render3d')
  assert.deepEqual(renderPass.inputs, { volumeCache: 'inputTex3d' })
  assert.equal(renderPass.uniforms.volumeSize, 64)
  assert.notEqual(renderPass.uniforms.volumeSize, skippedRender.uniforms.volumeSize)
  assert.notDeepEqual(renderPass.inputs, skippedRender.inputs)
  assert.deepEqual(effectKeys(skipped), effectKeys(live).filter((key) => key !== 'synth.solid'))
  assert.notDeepEqual(graphShape(live), graphShape(skipped))
})
