import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  bindExternalTexture,
  findExternalTextureIds,
} from '../src/backend/external-texture.js'

function createBackend(overrides = {}) {
  const registrations = []
  return {
    defaultTexture: 'transparent-default',
    registrations,
    registerExternalTexture(id, record, options) {
      registrations.push([id, record, options])
    },
    ...overrides,
  }
}

function createPipeline() {
  const uniformCalls = []
  return {
    setUniform(...args) {
      uniformCalls.push(args)
    },
    uniformCalls,
  }
}

function pollute(target, properties, run) {
  const keys = Reflect.ownKeys(properties)
  const previous = keys.map((key) => Object.getOwnPropertyDescriptor(target, key))
  for (const key of keys) {
    Object.defineProperty(target, key, {
      configurable: true,
      value: properties[key],
      writable: true,
    })
  }
  try {
    return run()
  } finally {
    keys.forEach((key, index) => {
      const descriptor = previous[index]
      if (descriptor) Object.defineProperty(target, key, descriptor)
      else delete target[key]
    })
  }
}

const ONE_STEP_GRAPH = { passes: [{ inputs: { image: 'imageTex_step_1' } }] }

test('a prototype-polluted textureId never becomes an external texture id', () => {
  pollute(Object.prototype, { textureId: 'attacker_step_7' }, () => {
    assert.deepEqual(findExternalTextureIds({ mediaSteps: [{}], passes: [] }), [])
    assert.deepEqual(
      findExternalTextureIds({ mediaSteps: [{ mediaType: 'image' }], passes: [] }),
      [],
    )
  })
})

test('a prototype-polluted graph.mediaSteps list contributes no ids', () => {
  pollute(Object.prototype, { mediaSteps: [{ textureId: 'evil_step_2' }] }, () => {
    assert.deepEqual(findExternalTextureIds({ passes: [] }), [])
  })
})

test('a prototype-polluted pass.inputs map contributes no texture ids', () => {
  pollute(Object.prototype, { inputs: { injected: 'evil_step_1' } }, () => {
    assert.deepEqual(findExternalTextureIds({ passes: [{}] }), [])

    const backend = createBackend()
    bindExternalTexture({
      backend,
      graph: { passes: [{}] },
      pipeline: createPipeline(),
      texture: { height: 8, tex: 'handle', width: 8 },
    })
    assert.deepEqual(backend.registrations, [])
  })
})

test('a prototype-polluted graph.passes is not accepted as the pass list', () => {
  pollute(Object.prototype, { passes: [{ inputs: { image: 'evil_step_1' } }] }, () => {
    assert.throws(
      () => findExternalTextureIds({}),
      { name: 'TypeError', message: 'compiled graph.passes must be an array' },
    )
    assert.throws(
      () => findExternalTextureIds(undefined),
      { name: 'TypeError', message: 'compiled graph.passes must be an array' },
    )

    const backend = createBackend()
    assert.throws(
      () => bindExternalTexture({
        backend,
        graph: {},
        pipeline: createPipeline(),
        texture: { height: 4, tex: 'handle', width: 4 },
      }),
      { name: 'TypeError', message: 'compiled graph.passes must be an array' },
    )
    assert.deepEqual(backend.registrations, [])
  })
})

test('graph.passes is read once so a getter cannot swap the validated array', () => {
  let reads = 0
  const graph = {
    get passes() {
      reads += 1
      return reads === 1 ? [] : [{ inputs: { image: 'late_step_1' } }]
    },
  }

  assert.deepEqual(findExternalTextureIds(graph), [])
  assert.equal(reads, 1)
})

test('non-object pass entries are skipped instead of aborting the scan', () => {
  assert.deepEqual(
    findExternalTextureIds({
      passes: [null, undefined, 7, 'pass', { inputs: { image: 'ok_step_1' } }],
    }),
    ['ok_step_1'],
  )
})

test('a pass inheriting inputs from a local class prototype is honoured', () => {
  class Pass {
    constructor(name) {
      this.name = name
      this.inputs = {}
    }
  }
  class InputsPass {
    constructor() {
      this.name = 'inherited'
    }
    get inputs() {
      return { image: 'inherited_step_1' }
    }
  }

  assert.deepEqual(
    findExternalTextureIds({ passes: [new Pass('own'), new InputsPass()] }),
    ['inherited_step_1'],
  )
})

test('the id scan indexes arrays instead of iterating them', () => {
  let hits = 0
  const original = Array.prototype[Symbol.iterator]
  pollute(Array.prototype, {
    [Symbol.iterator]: function iterator() {
      hits += 1
      return original.call(this)
    },
  }, () => {
    assert.deepEqual(
      findExternalTextureIds({
        mediaSteps: [{ textureId: 'real_step_1' }, { mediaType: 'image' }],
        passes: [{ inputs: { image: 'pass_step_2' } }],
      }),
      ['real_step_1', 'pass_step_2'],
    )

    const steps = [{ textureId: 'own_step_3' }]
    Object.defineProperty(steps, Symbol.iterator, {
      configurable: true,
      value() {
        hits += 1
        return [][Symbol.iterator]()
      },
    })
    assert.deepEqual(findExternalTextureIds({ mediaSteps: steps, passes: [] }), ['own_step_3'])
  })

  assert.equal(hits, 0, 'the scan must not run any iterator')
})

test('a textureId exposed by a class getter is discovered, an inherited one is not', () => {
  class MediaStep {
    constructor(textureId, mediaType) {
      Object.assign(this, { mediaType, textureId })
    }
  }
  class GetterStep {
    constructor(textureId) {
      this.own = textureId
    }
    get textureId() {
      return this.own
    }
  }

  assert.deepEqual(
    findExternalTextureIds({
      mediaSteps: [new MediaStep('plain_step_1'), new GetterStep('getter_step_2')],
      passes: [],
    }),
    ['plain_step_1', 'getter_step_2'],
  )

  pollute(Object.prototype, { textureId: 'ghost_step_3' }, () => {
    assert.deepEqual(findExternalTextureIds({ mediaSteps: [{}], passes: [] }), [])
  })
})

test('a prototype-polluted .tex handle and dimensions are never bound', () => {
  let invoked = 0
  pollute(Object.prototype, {
    tex: 'polluted-handle',
    height: 4096,
    width: 4096,
    getWidth() {
      invoked += 1
      return 4096
    },
    getHeight() {
      invoked += 1
      return 4096
    },
  }, () => {
    const backend = createBackend()
    const pipeline = createPipeline()

    assert.throws(
      () => bindExternalTexture({
        backend,
        graph: ONE_STEP_GRAPH,
        pipeline,
        texture: { getHeight: () => 8 },
      }),
      { name: 'TypeError', message: 'CGL input texture must expose its WebGL handle as .tex' },
    )
    assert.throws(
      () => bindExternalTexture({
        backend,
        graph: ONE_STEP_GRAPH,
        pipeline,
        texture: { tex: 'handle' },
      }),
      { name: 'RangeError', message: 'CGL texture height must be a positive finite number' },
    )
    assert.deepEqual(backend.registrations, [])
    assert.deepEqual(pipeline.uniformCalls, [])
    assert.equal(invoked, 0, 'inherited polluted getters must not run')
  })
})

test('a CGL-style class texture binds through prototype accessors and methods', () => {
  class HostTexture {
    constructor() {
      this.tex = 'class-handle'
    }
    getHeight() {
      return 4
    }
    get width() {
      return 8
    }
  }

  const backend = createBackend()
  const pipeline = createPipeline()
  const texture = new HostTexture()
  const result = bindExternalTexture({ backend, graph: ONE_STEP_GRAPH, pipeline, texture })

  assert.deepEqual(result, { height: 4, ids: ['imageTex_step_1'], texture, width: 8 })
  assert.deepEqual(backend.registrations, [[
    'imageTex_step_1',
    { format: 'external', glFormat: null, handle: 'class-handle', height: 4, width: 8 },
    { kind: 'media', ownership: 'external' },
  ]])
  assert.deepEqual(pipeline.uniformCalls, [['imageSize', [8, 4]]])
})

test('boundary dimensions are rejected and named in the diagnostic', () => {
  for (const [label, value] of [['zero', 0], ['negative', -4], ['NaN', Number.NaN], ['Infinity', Number.POSITIVE_INFINITY]]) {
    const backend = createBackend()
    assert.throws(
      () => bindExternalTexture({
        backend,
        graph: ONE_STEP_GRAPH,
        pipeline: createPipeline(),
        texture: { height: 8, tex: 'handle', width: value },
      }),
      {
        name: 'RangeError',
        message: 'CGL texture width must be a positive finite number',
      },
      `${label} width must be rejected`,
    )
    assert.deepEqual(backend.registrations, [], `${label} width must register nothing`)
  }

  const backend = createBackend()
  assert.throws(
    () => bindExternalTexture({
      backend,
      graph: ONE_STEP_GRAPH,
      pipeline: createPipeline(),
      texture: { getWidth: () => 8, tex: 'handle', getHeight: () => Number.NaN },
    }),
    { name: 'RangeError', message: 'CGL texture height must be a positive finite number' },
  )
  assert.deepEqual(backend.registrations, [])
})

test('default texture info must be an object exposing its own .handle', () => {
  const backend = createBackend({
    getDefaultTextureInfo: () => ({ handle: 'default-handle' }),
  })
  const pipeline = createPipeline()
  const result = bindExternalTexture({
    backend,
    graph: ONE_STEP_GRAPH,
    pipeline,
    texture: null,
  })

  assert.deepEqual(result, { height: 1, ids: ['imageTex_step_1'], texture: null, width: 1 })
  assert.deepEqual(backend.registrations, [[
    'imageTex_step_1',
    { format: 'rgba8', glFormat: null, handle: 'default-handle', height: 1, width: 1 },
    { kind: 'media', ownership: 'default' },
  ]])
  assert.deepEqual(pipeline.uniformCalls, [['imageSize', [1, 1]]])

  for (const info of [undefined, null, 'handle', 7, true]) {
    const broke = createBackend({ getDefaultTextureInfo: () => info })
    assert.throws(
      () => bindExternalTexture({
        backend: broke,
        graph: ONE_STEP_GRAPH,
        pipeline: createPipeline(),
        texture: undefined,
      }),
      (error) => error instanceof TypeError && /default texture info must be an object/.test(error.message),
      `info ${String(info)} must be rejected`,
    )
    assert.deepEqual(broke.registrations, [])
  }

  const handleless = createBackend({ getDefaultTextureInfo: () => ({ format: 'rgba8' }) })
  assert.throws(
    () => bindExternalTexture({
      backend: handleless,
      graph: ONE_STEP_GRAPH,
      pipeline: createPipeline(),
      texture: null,
    }),
    (error) => error instanceof TypeError && /must expose a \.handle/.test(error.message),
  )
  assert.deepEqual(handleless.registrations, [])
})

test('default texture info ignores inherited fields and validates own dimensions', () => {
  pollute(Object.prototype, {
    format: 'rgba32f',
    glFormat: 6408,
    handle: 'polluted-handle',
    height: 64,
    width: 64,
  }, () => {
    const backend = createBackend({ getDefaultTextureInfo: () => ({ handle: 'own-handle' }) })
    bindExternalTexture({
      backend,
      graph: ONE_STEP_GRAPH,
      pipeline: createPipeline(),
      texture: null,
    })
    assert.equal(backend.registrations[0][1].handle, 'own-handle')
    assert.equal(backend.registrations[0][1].format, 'rgba8')
    assert.equal(backend.registrations[0][1].glFormat, null)
    assert.equal(backend.registrations[0][1].height, 1)
    assert.equal(backend.registrations[0][1].width, 1)
  })

  const sized = createBackend({
    getDefaultTextureInfo: () => ({ format: 'rgba16f', glFormat: 34842, handle: 'sized', height: 2, width: 6 }),
  })
  bindExternalTexture({ backend: sized, graph: ONE_STEP_GRAPH, pipeline: createPipeline(), texture: null })
  assert.deepEqual(sized.registrations[0][1], {
    format: 'rgba16f',
    glFormat: 34842,
    handle: 'sized',
    height: 2,
    width: 6,
  })

  for (const value of [0, -1, Number.NaN]) {
    const broken = createBackend({
      getDefaultTextureInfo: () => ({ handle: 'x', height: value, width: 4 }),
    })
    assert.throws(
      () => bindExternalTexture({
        backend: broken,
        graph: ONE_STEP_GRAPH,
        pipeline: createPipeline(),
        texture: null,
      }),
      {
        name: 'RangeError',
        message: 'backend default texture height must be a positive finite number',
      },
    )
    assert.deepEqual(broken.registrations, [])
  }
})

test('a callable default info is rejected like any other non-object', () => {
  const fn = function defaultInfo() {}
  fn.handle = 'fn-handle'
  const backend = createBackend({ getDefaultTextureInfo: () => fn })

  assert.throws(
    () => bindExternalTexture({
      backend,
      graph: ONE_STEP_GRAPH,
      pipeline: createPipeline(),
      texture: null,
    }),
    (error) => error instanceof TypeError && /default texture info must be an object/.test(error.message),
  )
  assert.deepEqual(backend.registrations, [])
})

test('a prototype-polluted backend never supplies the default texture or its info', () => {
  let infoReads = 0
  pollute(Object.prototype, {
    defaultTexture: 'polluted-default',
    getDefaultTextureInfo() {
      infoReads += 1
      return { handle: 'polluted-info' }
    },
  }, () => {
    const backend = { registerExternalTexture() {} }
    const pipeline = createPipeline()

    assert.throws(
      () => bindExternalTexture({ backend, graph: ONE_STEP_GRAPH, pipeline, texture: null }),
      { name: 'TypeError', message: 'backend transparent default texture is unavailable' },
    )
    assert.equal(infoReads, 0, 'an inherited getDefaultTextureInfo must not run')
    assert.deepEqual(pipeline.uniformCalls, [])

    // A backend that genuinely has no transparent default is not rescued by
    // pollution either; the same diagnostic is reported.
    const own = { defaultTexture: null, registerExternalTexture() {} }
    assert.throws(
      () => bindExternalTexture({ backend: own, graph: ONE_STEP_GRAPH, pipeline, texture: null }),
      { name: 'TypeError', message: 'backend transparent default texture is unavailable' },
    )
  })
})

test('registerExternalTexture and setUniform resolved through a local prototype are called', () => {
  class Backend {
    constructor() {
      this.registrations = []
    }
    getDefaultTextureInfo() {
      return { handle: 'proto-default' }
    }
    registerExternalTexture(id, record, options) {
      this.registrations.push([id, record.handle, options.ownership])
    }
  }
  class Pipeline {
    constructor() {
      this.uniformCalls = []
    }
    setUniform(...args) {
      this.uniformCalls.push(args)
    }
  }

  const backend = new Backend()
  const pipeline = new Pipeline()
  const result = bindExternalTexture({
    backend,
    graph: ONE_STEP_GRAPH,
    pipeline,
    texture: null,
  })

  assert.deepEqual(result, { height: 1, ids: ['imageTex_step_1'], texture: null, width: 1 })
  assert.deepEqual(backend.registrations, [['imageTex_step_1', 'proto-default', 'default']])
  assert.deepEqual(pipeline.uniformCalls, [['imageSize', [1, 1]]])
})

test('a polluted Array iterator cannot silently skip every registration', () => {
  const original = Array.prototype[Symbol.iterator]
  let hits = 0
  pollute(Array.prototype, {
    [Symbol.iterator]: function iterator() {
      hits += 1
      // `[][Symbol.iterator]()` would re-enter this polluted hook.
      return original.call([])
    },
  }, () => {
    const backend = createBackend()
    const pipeline = createPipeline()
    const result = bindExternalTexture({
      backend,
      graph: {
        mediaSteps: [{ textureId: 'media_step_1' }],
        passes: [{ inputs: { image: 'imageTex_step_2' } }],
      },
      pipeline,
      texture: { height: 2, tex: 'handle', width: 3 },
    })

    assert.deepEqual(result.ids, ['media_step_1', 'imageTex_step_2'])
    // Index access, not destructuring: destructuring would itself use the
    // polluted iterator and report undefined ids.
    assert.deepEqual(
      backend.registrations.map((entry) => entry[0]),
      ['media_step_1', 'imageTex_step_2'],
      'every reported id must also reach the backend',
    )
    assert.deepEqual(pipeline.uniformCalls, [['imageSize', [3, 2]]])
  })
  assert.equal(hits, 0, 'binding must not iterate arrays')
  assert.equal(Array.prototype[Symbol.iterator], original)
})

test('a graph without a passes array is rejected before any binding', () => {
  for (const graph of [undefined, null, {}, { passes: 'nope' }]) {
    const backend = createBackend()
    assert.throws(
      () => bindExternalTexture({
        backend,
        graph,
        pipeline: createPipeline(),
        texture: null,
      }),
      { name: 'TypeError', message: 'compiled graph.passes must be an array' },
    )
    assert.deepEqual(backend.registrations, [])
  }
})
