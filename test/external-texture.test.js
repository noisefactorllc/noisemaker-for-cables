import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  bindExternalTexture,
  findExternalTextureIds,
} from '../src/backend/external-texture.js'

function createBackend() {
  const registrations = []
  return {
    defaultTexture: 'transparent-default',
    registrations,
    registerExternalTexture(id, record, options) {
      registrations.push([id, record, options])
    },
  }
}

test('findExternalTextureIds detects every unique graph input ending in _step_N', () => {
  const graph = {
    passes: [
      {
        inputs: {
          first: 'imageTex_step_2',
          ignoredOutput: 'surface_chain_0',
          second: 'cameraTexture_step_9',
        },
      },
      {
        inputs: {
          duplicate: 'imageTex_step_2',
          nestedLookingButNotAnInput: { id: 'hidden_step_4' },
          suffixMustBeNumeric: 'bad_step_x',
          suffixMustEnd: 'bad_step_3_more',
          third: 'anything_step_11',
        },
      },
      { name: 'no-inputs' },
    ],
    unrelated: { input: 'not-a-pass_step_99' },
  }

  assert.deepEqual(findExternalTextureIds(graph), [
    'imageTex_step_2',
    'cameraTexture_step_9',
    'anything_step_11',
  ])
})

test('findExternalTextureIds takes keyed external IDs from mediaSteps only and excludes keyed element-local textures', () => {
  const graph = {
    mediaSteps: [
      { textureId: 'id_photo@synth.media_imageTex', uniform: 'imageTex', stepIndex: 0, effect: 'synth/media' },
    ],
    passes: [
      {
        inputs: {
          imageTex: 'id_photo@synth.media_imageTex',
          selfTex: 'id_loop@filter.feedback__selfTex',
          blurTemp: 'id_b@filter.blur__blurTemp',
          state: 'global_feedback_id_a@filter.feedback',
          legacy: 'imageTex_step_3',
        },
      },
    ],
  }

  assert.deepEqual(findExternalTextureIds(graph), [
    'id_photo@synth.media_imageTex',
    'imageTex_step_3',
  ])
})

test('one CGL texture binds its .tex handle and dimensions to every external input', () => {
  const backend = createBackend()
  const uniformCalls = []
  const pipeline = {
    setUniform(...args) {
      uniformCalls.push(args)
    },
  }
  const graph = {
    passes: [
      { inputs: { image: 'imageTex_step_1' } },
      { inputs: { image: 'imageTex_step_8' } },
    ],
  }
  const hostCalls = []
  const texture = {
    delete() { hostCalls.push('delete') },
    dispose() { hostCalls.push('dispose') },
    getHeight: () => 45,
    getWidth: () => 80,
    readPixels() { hostCalls.push('readPixels') },
    tex: 'host-webgl-texture',
  }

  const result = bindExternalTexture({ backend, graph, pipeline, texture })

  assert.deepEqual(result, {
    height: 45,
    ids: ['imageTex_step_1', 'imageTex_step_8'],
    texture,
    width: 80,
  })
  assert.deepEqual(backend.registrations, [
    [
      'imageTex_step_1',
      {
        format: 'external',
        glFormat: null,
        handle: 'host-webgl-texture',
        height: 45,
        width: 80,
      },
      { kind: 'media', ownership: 'external' },
    ],
    [
      'imageTex_step_8',
      {
        format: 'external',
        glFormat: null,
        handle: 'host-webgl-texture',
        height: 45,
        width: 80,
      },
      { kind: 'media', ownership: 'external' },
    ],
  ])
  assert.deepEqual(uniformCalls, [['imageSize', [80, 45]]])
  assert.deepEqual(hostCalls, [])
})

test('disconnect binds transparent default records without deleting the prior host texture', () => {
  const backend = createBackend()
  const uniformCalls = []
  const pipeline = {
    setUniform(...args) {
      uniformCalls.push(args)
    },
  }
  const graph = { passes: [{ inputs: { image: 'imageTex_step_0' } }] }

  const result = bindExternalTexture({ backend, graph, pipeline, texture: null })

  assert.deepEqual(result, {
    height: 1,
    ids: ['imageTex_step_0'],
    texture: null,
    width: 1,
  })
  assert.deepEqual(backend.registrations, [[
    'imageTex_step_0',
    {
      format: 'rgba8',
      glFormat: null,
      handle: 'transparent-default',
      height: 1,
      width: 1,
    },
    { kind: 'media', ownership: 'default' },
  ]])
  assert.deepEqual(uniformCalls, [['imageSize', [1, 1]]])
})

test('rebinding after graph texture recreation replaces every detected record again', () => {
  const backend = createBackend()
  const pipeline = { setUniform() {} }
  const graph = {
    passes: [
      { inputs: { image: 'imageTex_step_1' } },
      { inputs: { image: 'cameraTexture_step_4' } },
    ],
  }
  const texture = { height: 36, tex: 'host-rebound', width: 64 }

  bindExternalTexture({ backend, graph, pipeline, texture })
  bindExternalTexture({ backend, graph, pipeline, texture })

  assert.deepEqual(
    backend.registrations.map(([id, record]) => [id, record.handle]),
    [
      ['imageTex_step_1', 'host-rebound'],
      ['cameraTexture_step_4', 'host-rebound'],
      ['imageTex_step_1', 'host-rebound'],
      ['cameraTexture_step_4', 'host-rebound'],
    ],
  )
})

test('an invalid dimension rejects before any record or uniform is written', () => {
  const backend = createBackend()
  const uniformCalls = []
  const pipeline = { setUniform: (...args) => uniformCalls.push(args) }
  const graph = { passes: [{ inputs: { image: 'imageTex_step_1' } }] }

  for (const texture of [
    { height: 10, tex: 'host', width: 0 },
    { height: -2, tex: 'host', width: 8 },
    { height: 10, tex: 'host', width: Number.NaN },
    { height: 10, tex: 'host', width: Number.POSITIVE_INFINITY },
  ]) {
    assert.throws(
      () => bindExternalTexture({ backend, graph, pipeline, texture }),
      { name: 'RangeError' },
    )
  }

  assert.deepEqual(backend.registrations, [], 'no partial registration survives a refusal')
  assert.deepEqual(uniformCalls, [], 'imageSize is only written for a bound input')

  const bounds = { getHeight: () => 10, getWidth: () => 8, tex: 'host' }
  assert.throws(
    () => bindExternalTexture({
      backend,
      graph,
      pipeline,
      texture: { ...bounds, getWidth: () => 0 },
    }),
    { name: 'RangeError' },
  )
  assert.deepEqual(backend.registrations, [])
})

test('a mediaSteps id also named by a pass input binds exactly once', () => {
  const backend = createBackend()
  const uniformCalls = []
  const pipeline = { setUniform: (...args) => uniformCalls.push(args) }
  const id = 'id_photo@synth.media_imageTex'
  const graph = {
    mediaSteps: [{ effect: 'synth/media', stepIndex: 0, textureId: id, uniform: 'imageTex' }],
    passes: [{ inputs: { imageTex: id } }, { inputs: { again: id } }],
  }

  const result = bindExternalTexture({
    backend,
    graph,
    pipeline,
    texture: { height: 4, tex: 'host', width: 4 },
  })

  assert.deepEqual(result.ids, [id])
  assert.deepEqual(backend.registrations.map(([registered]) => registered), [id])
  assert.deepEqual(uniformCalls, [['imageSize', [4, 4]]])
})

test('duplicate mediaSteps textureIds collapse to a single registration', () => {
  const backend = createBackend()
  const uniformCalls = []
  const pipeline = { setUniform: (...args) => uniformCalls.push(args) }
  const id = 'id_shared@synth.media_imageTex'
  const graph = {
    mediaSteps: [
      { effect: 'synth/media', stepIndex: 0, textureId: id, uniform: 'imageTex' },
      { effect: 'synth/media', stepIndex: 1, textureId: id, uniform: 'maskTex' },
    ],
    passes: [],
  }

  const result = bindExternalTexture({
    backend,
    graph,
    pipeline,
    texture: { height: 3, tex: 'host', width: 5 },
  })

  // Two media steps sharing one texture must not register or report the id twice.
  assert.deepEqual(result.ids, [id])
  assert.deepEqual(backend.registrations.map(([registered]) => registered), [id])
  assert.deepEqual(uniformCalls, [['imageSize', [5, 3]]])
})

test('an empty graph binds nothing and leaves the input size uniform untouched', () => {
  const backend = createBackend()
  const uniformCalls = []
  const pipeline = { setUniform: (...args) => uniformCalls.push(args) }
  const texture = { height: 4, tex: 'host', width: 4 }

  const result = bindExternalTexture({
    backend,
    graph: { passes: [] },
    pipeline,
    texture,
  })

  // Compare against the caller's texture object, never against result.texture:
  // `texture: result.texture` would assert a field equals itself and would pass
  // even if the implementation returned a wrong or substituted texture.
  assert.equal(result.texture, texture, 'the caller texture object is returned unchanged')
  assert.deepEqual({ ...result, texture: undefined }, {
    height: 4,
    ids: [],
    texture: undefined,
    width: 4,
  })
  assert.deepEqual(backend.registrations, [])
  assert.deepEqual(uniformCalls, [])
})
