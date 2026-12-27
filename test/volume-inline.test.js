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
