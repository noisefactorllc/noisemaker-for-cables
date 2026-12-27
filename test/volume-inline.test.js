import assert from 'node:assert/strict'
import { test } from 'node:test'

globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis

const { compileProgram } = await import('../src/runtime/engine.js')

const VOLUME_STARTER = 'noise3d(volumeSize: x16).solid(color: #00ff00).write(o0)'

test('volume to solid transition compiles the solid without volume inputs and blits it to global_o0', async () => {
  const graph = await compileProgram(
    ['search synth, synth3d', VOLUME_STARTER, 'render(o0)'].join('\n'),
  )

  const [volumePass, solidPass, blitPass] = graph.passes
  assert.equal(graph.passes.length, 3)
  assert.equal(volumePass.effectKey, 'synth3d.noise3d')
  assert.equal(solidPass.effectKey, 'synth.solid')

  // The volume is still produced upstream, so the transition is exercised rather than absent.
  assert.equal(volumePass.outputs.color, 'node_0_volumeCache')
  assert.equal(solidPass.outputs.color, 'node_1_out')

  // Nothing may consume the volume: no pass, inline or otherwise, reads the 3D output.
  const volumeKeys = [volumePass.outputs.color, volumePass.outputs.geoOut].filter(Boolean)
  assert.ok(volumeKeys.length >= 1)
  for (const pass of graph.passes) {
    const reads = [
      ...Object.values(pass.inputs || {}),
      ...Object.values(pass.inlineInputs || {}),
      ...Object.values(pass.inline3d || {}),
      ...Object.values(pass.outputs || {}).filter((id) => pass !== volumePass),
    ].map(String)
    for (const key of volumeKeys) {
      assert.equal(
        reads.includes(key),
        false,
        `${pass.id} (${pass.effectKey}) must not read the volume output ${key}`,
      )
    }
    assert.equal(
      Object.keys(pass.inputs || {}).some((slot) => /volume|geoBuffer|3d/i.test(slot)),
      false,
      `${pass.id} (${pass.effectKey}) must not declare a volume/3D input slot`,
    )
  }
  assert.deepEqual(solidPass.inputs, {})

  // The solid resolves its own green colour and alpha instead of inheriting volume state.
  assert.deepEqual(solidPass.uniforms.color, [0, 1, 0, 1])
  assert.equal(solidPass.uniforms.alpha, 1)

  // The output blit reads the solid result and presents it as the global surface.
  assert.equal(blitPass.inputs.src, solidPass.outputs.color)
  assert.equal(blitPass.outputs.color, 'global_o0')
  assert.equal(graph.renderSurface, 'o0')
  assert.equal(
    graph.passes.some((pass) => Object.values(pass.outputs || {}).includes('global_o0')),
    true,
  )
})

const VOLUME_INLINE = 'noise3d(volumeSize: x16).solid(color: #00ff00).render3d().write(o0)'
const SOLID_CONTROL = 'solid(color: #ff0000).render3d().write(o0)'

async function compiled(body) {
  return compileProgram(['search synth, synth3d, render', body, 'render(o0)'].join('\n'))
}

const render3dOf = (graph) => {
  const pass = graph.passes.find((entry) => entry.effectKey === 'render.render3d')
  assert.ok(pass, 'render3d pass must be emitted')
  return pass
}

test('inline solid after a 3D noise discards the volume, so render3d falls back to inputTex3d', async () => {
  const graph = await compiled(VOLUME_INLINE)
  const volumePass = graph.passes[0]
  const solidPass = graph.passes[1]
  const renderPass = render3dOf(graph)

  assert.deepEqual(
    graph.passes.map((pass) => pass.effectKey || pass.type),
    ['synth3d.noise3d', 'synth.solid', 'render.render3d', 'render'],
  )
  assert.equal(volumePass.outputs.color, 'node_0_volumeCache')
  assert.equal(solidPass.outputs.color, 'node_1_out')

  // Live emitted inputs: render3d must read the pinned engine fallback, not the volume texture.
  assert.deepEqual(renderPass.inputs, { volumeCache: 'inputTex3d' })
  assert.notEqual(renderPass.inputs.volumeCache, volumePass.outputs.color)
  assert.equal(renderPass.uniforms.volumeSize, 64)
  assert.notEqual(renderPass.uniforms.volumeSize, 16)

  // The solid starts a new image: render3d resolves 64, not the volume's scoped 16, and no
  // inherited volume key reaches a live viewport.
  assert.equal(volumePass.uniforms.volumeSize_chain_0, 16)
  assert.equal(volumePass.viewport.width.param, 'volumeSize')
  assert.equal(renderPass.uniforms.volumeSize, 64)
  for (const pass of [solidPass, renderPass]) {
    assert.equal(pass.viewport, undefined, `${pass.id} must not size from the volume`)
  }

  // Only the solid feeds the output; the volume is reachable from no consumer.
  const blit = graph.passes.find((pass) => pass.outputs?.color === 'global_o0')
  assert.equal(blit.inputs.src, 'node_2_out')
  for (const pass of graph.passes) {
    if (pass === volumePass) continue
    assert.equal(
      Object.values(pass.inputs || {}).includes('node_0_volumeCache'),
      false,
      `${pass.effectKey || pass.type} must not read the stale volume`,
    )
  }

  // Identical render3d inputs to a program that never had a volume.
  const control = await compiled(SOLID_CONTROL)
  assert.deepEqual(renderPass.inputs, render3dOf(control).inputs)
  assert.equal(render3dOf(control).uniforms.volumeSize, 64)
})

const SKIPPED_VOLUME = 'seed 7\nnoise().noise3d(volumeSize: x16, _skip: true).write(o0)'
const SKIPPED_CONTROL = 'seed 7\nnoise().write(o0)'

// A `_skip: true` volume generator emits no pass at all, so it must pass the
// live source image straight through instead of pinning the engine fallback.
const pipelineShape = (graph) => graph.passes.map((pass) => ({
  effectKey: pass.effectKey || pass.type,
  inputs: Object.fromEntries(Object.entries(pass.inputs || {}).map(([slot, value]) => [
    slot,
    String(value).replace(/^node_\d+_/, 'node_N_'),
  ])),
  outputs: Object.fromEntries(Object.entries(pass.outputs || {}).map(([slot, value]) => [
    slot,
    String(value).replace(/^node_\d+_/, 'node_N_'),
  ])),
  uniforms: pass.uniforms,
  viewport: pass.viewport,
}))

test('a skipped volume generator leaves the source image live for the output blit', async () => {
  const graph = await compiled(SKIPPED_VOLUME)
  const control = await compiled(SKIPPED_CONTROL)

  // The skipped generator contributes no pass of its own.
  assert.deepEqual(
    graph.passes.map((pass) => pass.effectKey || pass.type),
    ['synth.noise', 'render'],
  )
  assert.equal(
    graph.passes.some((pass) => pass.effectKey === 'synth3d.noise3d'),
    false,
    'the skipped volume generator must not emit a pass',
  )

  const source = graph.passes[0]
  const blit = graph.passes.find((pass) => pass.outputs?.color === 'global_o0')
  assert.equal(source.effectKey, 'synth.noise')
  assert.ok(blit, 'the output blit must still be emitted')

  // The original noise seed survives the skipped step and is the blit producer.
  assert.equal(source.uniforms.seed, 8)
  assert.notEqual(source.uniforms.seed, 7)
  assert.equal(blit.inputs.src, source.outputs.fragColor)
  assert.equal(blit.outputs.color, 'global_o0')
  assert.equal(graph.renderSurface, 'o0')

  // No volume pass, no volume-sized viewport, no x16 anywhere in the graph.
  for (const pass of graph.passes) {
    assert.equal(
      Object.keys(pass.uniforms || {}).some((key) => /volume|3d/i.test(key)),
      false,
      `${pass.id} must not carry a volume uniform`,
    )
    assert.equal(pass.viewport, undefined, `${pass.id} must not size from a volume`)
    assert.equal(
      Object.values(pass.inputs || {}).some((value) => /volume|3d|inputTex3d/i.test(String(value))),
      false,
      `${pass.id} must not read a leaked volume input`,
    )
  }

  // Byte-identical pipeline to the program that never mentioned a volume.
  assert.deepEqual(pipelineShape(graph), pipelineShape(control))
  assert.deepEqual(control.passes.map((pass) => pass.effectKey || pass.type), ['synth.noise', 'render'])
  assert.equal(control.passes[0].uniforms.seed, 8)
})

const VOLUME_SKIPPED_SOLID = 'noise3d(volumeSize: x16).solid(_skip: true).render3d().write(o0)'
const VOLUME_DIRECT = 'noise3d(volumeSize: x16).render3d().write(o0)'

// A skipped inline solid emits no pass, so it must not detach the volume: render3d
// still reads the same 16-voxel noise3d volume as when the solid is absent.
test('a skipped solid before render3d keeps the bound 16-voxel volume', async () => {
  const graph = await compiled(VOLUME_SKIPPED_SOLID)
  const control = await compiled(VOLUME_DIRECT)

  assert.deepEqual(
    graph.passes.map((pass) => pass.effectKey || pass.type),
    ['synth3d.noise3d', 'render.render3d', 'render'],
  )
  assert.equal(
    graph.passes.some((pass) => pass.effectKey === 'synth.solid'),
    false,
    'the skipped solid must not be executed',
  )

  const volumePass = graph.passes[0]
  const renderPass = render3dOf(graph)

  assert.equal(volumePass.outputs.color, 'node_0_volumeCache')
  assert.deepEqual(renderPass.inputs, { volumeCache: 'node_0_volumeCache' })
  assert.equal(renderPass.uniforms.volumeSize, 16)
  assert.equal(renderPass.uniforms.volumeSize_chain_0, 16)
  assert.notEqual(renderPass.inputs.volumeCache, 'inputTex3d')
  assert.equal(renderPass.viewport, undefined)

  const blit = graph.passes.find((pass) => pass.outputs?.color === 'global_o0')
  assert.equal(blit.inputs.src, renderPass.outputs.color)
  assert.equal(graph.renderSurface, 'o0')

  const controlRender = render3dOf(control)
  assert.deepEqual(renderPass.inputs, controlRender.inputs)
  assert.equal(controlRender.uniforms.volumeSize, 16)
  assert.deepEqual(pipelineShape(graph), pipelineShape(control))
})

test('noise3d rendered directly still consumes its volume', async () => {
  const graph = await compiled('noise3d(volumeSize: x16).render3d().write(o0)')
  const renderPass = render3dOf(graph)
  const volumePass = graph.passes[0]

  assert.equal(volumePass.outputs.color, 'node_0_volumeCache')
  assert.deepEqual(renderPass.inputs, { volumeCache: 'node_0_volumeCache' })
  assert.equal(renderPass.uniforms.volumeSize, 16)
})
