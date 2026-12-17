import assert from 'node:assert/strict'
import { test } from 'node:test'

globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis

const { createCablesWebGL2BackendClass, TEXTURE_OWNERSHIP } = await import('../src/backend/cables-webgl2-backend.js')
import { createProgramController } from '../src/controller/program-controller.js'
import {
  SUPPORTED_PORTABLE_FORMAT,
  SUPPORTED_PORTABLE_VERSIONS,
  assertSupportedPortableDefinition,
  registerEffectInstance,
} from '../src/runtime/register-effect.js'
import { parseShadersPragma, compileWithPragma } from '../src/runtime/shaders-pragma.js'
import { validateManifest } from '../tools/lib/artifact-lock.js'

function createFakeCore() {
  const calls = { effects: [], ops: [], starters: [] }
  return {
    calls,
    registerEffect(name, instance) { calls.effects.push([name, instance]) },
    registerOp(name, spec) { calls.ops.push([name, spec]) },
    registerStarterOps(names) { calls.starters.push(names) },
    sanitizeEnumName(name) { return name },
  }
}

test('assertSupportedPortableDefinition and registerEffectInstance admit Portable v2 and legacy definitions while refusing unsupported versions', async () => {
  assert.equal(SUPPORTED_PORTABLE_FORMAT, 'noisemaker-portable-effect')
  assert.deepEqual(SUPPORTED_PORTABLE_VERSIONS, [2])
  assert.doesNotThrow(() => assertSupportedPortableDefinition({ version: 1 }, 'synth/legacy'))
  assert.doesNotThrow(() => assertSupportedPortableDefinition({ format: 'noisemaker-portable-effect', version: 2 }, 'synth/b'))
  assert.throws(
    () => assertSupportedPortableDefinition({ format: 'noisemaker-portable-effect', version: 1 }, 'synth/a'),
    /unsupported portable format version/i,
  )

  const core = createFakeCore()
  await assert.rejects(
    registerEffectInstance(core, 'synth', 'future', {
      format: 'noisemaker-portable-effect',
      version: 3,
      func: 'future',
      globals: {},
      passes: {},
    }),
    /unsupported portable format version/i,
  )
  await assert.rejects(
    registerEffectInstance(core, 'synth', 'wrongFmt', {
      format: 'other-format',
      version: 2,
      func: 'wrongFmt',
      globals: {},
      passes: {},
    }),
    /unsupported portable format/i,
  )

  // Authoritative tiling-spec and loopLevel validation.
  assert.doesNotThrow(() => assertSupportedPortableDefinition({
    format: 'noisemaker-portable-effect',
    version: 2,
    tiling: 'overlap',
    samplingRadius: {
      max: [
        { px: 4, renderScale: true },
        { param: 'radius', scale: 1.5, add: 1, min: 0, max: 16, abs: true, renderScale: true },
      ],
    },
    loopLevel: 'noise',
    globals: { radius: { type: 'float', default: 2 } },
  }, 'user/okOverlap'))
  assert.doesNotThrow(() => assertSupportedPortableDefinition({
    format: 'noisemaker-portable-effect',
    version: 2,
    tiling: 'none',
    tilingReason: 'reads frame history',
    loopLevel: 'exact',
  }, 'user/okNone'))

  for (const [label, def] of [
    ['invalid tiling mode', { tiling: 'supported' }],
    ['overlap missing samplingRadius', { tiling: 'overlap' }],
    ['overlap with tilingReason', { tiling: 'overlap', samplingRadius: 1, tilingReason: 'nope' }],
    ['overlap negative radius', { tiling: 'overlap', samplingRadius: -1 }],
    ['overlap empty radius object', { tiling: 'overlap', samplingRadius: {} }],
    ['overlap mixed px and param', { tiling: 'overlap', globals: { r: { type: 'float', default: 1 } }, samplingRadius: { px: 2, param: 'r' } }],
    ['overlap unknown param', { tiling: 'overlap', globals: { r: { type: 'float', default: 1 } }, samplingRadius: { param: 'missing' } }],
    ['overlap min > max', { tiling: 'overlap', globals: { r: { type: 'float', default: 1 } }, samplingRadius: { param: 'r', min: 5, max: 2 } }],
    ['overlap empty max array', { tiling: 'overlap', samplingRadius: { max: [] } }],
    ['exact non-zero radius', { tiling: 'exact', samplingRadius: 2 }],
    ['exact with tilingReason', { tiling: 'exact', tilingReason: 'nope' }],
    ['none missing tilingReason', { tiling: 'none' }],
    ['none with samplingRadius', { tiling: 'none', tilingReason: 'stateful', samplingRadius: 1 }],
    ['samplingRadius without tiling', { samplingRadius: 1 }],
    ['invalid loopLevel', { loopLevel: 'frame' }],
  ]) {
    assert.throws(
      () => assertSupportedPortableDefinition({ format: 'noisemaker-portable-effect', version: 2, ...def }, `user/${label}`),
      Error,
      `expected ${label} to fail`,
    )
  }
})

test('registerEffectInstance handles Portable v2 object-keyed passes, explicit starter flag, and 2.x global metadata', async () => {
  const core = createFakeCore()
  const v2InlineStarter = {
    format: 'noisemaker-portable-effect',
    version: 2,
    func: 'seededGen',
    starter: true,
    tiling: 'exact',
    samplingRadius: 0,
    loopLevel: 'exact',
    cooperatingGroups: [{ group: 'sim', role: 'owner', resources: { global_sim: 'write' } }],
    globals: {
      seed: { type: 'int', default: 1, min: 0, max: 100, inheritsSeed: true },
      tex: { type: 'surface', default: 'none', unset: 'black', ui: { category: 'input', label: 'source' } },
      mode: { type: 'int', default: 0, displayOrder: ['a', 'b'], choices: { a: 0, b: 1 } },
    },
    passes: {
      main: { program: 'main', inputs: { inputTex: 'inputTex' }, outputs: { fragColor: 'outputTex' } },
    },
  }
  await registerEffectInstance(core, 'synth', 'seededGen', v2InlineStarter, {})
  assert.deepEqual(core.calls.starters, [['seededGen', 'synth.seededGen']])
  const opSpec = core.calls.ops.find(([name]) => name === 'synth.seededGen')[1]
  const seedArg = opSpec.args.find(a => a.name === 'seed')
  const texArg = opSpec.args.find(a => a.name === 'tex')
  const modeArg = opSpec.args.find(a => a.name === 'mode')
  assert.equal(seedArg.inheritsSeed, true)
  assert.equal(texArg.unset, 'black')
  assert.deepEqual(texArg.ui, { category: 'input', label: 'source' })
  assert.deepEqual(modeArg.displayOrder, ['a', 'b'])

  // Emitters declaring their own global_xyz/vel/rgba textures remain starters.
  const coreOwnGlobal = createFakeCore()
  await registerEffectInstance(coreOwnGlobal, 'user', 'ownParticles', {
    format: 'noisemaker-portable-effect',
    version: 2,
    func: 'ownParticles',
    textures: { global_xyz: { width: 64, height: 64, format: 'rgba32f' } },
    globals: {},
    passes: {
      step: { program: 'step', inputs: { xyz: 'global_xyz' }, outputs: { fragColor: 'outputTex' } },
    },
  }, {})
  assert.deepEqual(coreOwnGlobal.calls.starters, [['ownParticles', 'user.ownParticles']])

  // Explicit starter: false overrides empty/non-pipeline passes, and particle pipeline inputs are non-starters.
  const core2 = createFakeCore()
  await registerEffectInstance(core2, 'points', 'simStep', {
    format: 'noisemaker-portable-effect',
    version: 2,
    func: 'simStep',
    globals: {},
    passes: {
      agent: { program: 'agent', inputs: { xyzTex: 'global_xyz' } },
    },
  }, {})
  assert.deepEqual(core2.calls.starters, [])

  // Portable v2 particle consumers reading inputXyz/inputVel/inputRgba/src are non-starters too.
  for (const [idx, texRef] of ['inputXyz', 'inputVel', 'inputRgba', 'src'].entries()) {
    const coreP = createFakeCore()
    await registerEffectInstance(coreP, 'points', `consumer${idx}`, {
      format: 'noisemaker-portable-effect',
      version: 2,
      func: `consumer${idx}`,
      globals: {},
      passes: {
        main: { program: 'main', inputs: { particles: texRef } },
      },
    }, {})
    assert.deepEqual(coreP.calls.starters, [])
  }

  // Admitted Portable v2 selfTex/feedback-only generators remain starters unless starter: false is explicit.
  for (const [idx, texRef] of ['selfTex', 'feedback'].entries()) {
    const coreGen = createFakeCore()
    await registerEffectInstance(coreGen, 'user', `fbGen${idx}`, {
      format: 'noisemaker-portable-effect',
      version: 2,
      func: `fbGen${idx}`,
      globals: {},
      passes: {
        main: { program: 'main', inputs: { s: texRef }, outputs: { fragColor: 'outputTex' } },
      },
    }, {})
    assert.deepEqual(coreGen.calls.starters, [[`fbGen${idx}`, `user.fbGen${idx}`]])

    const coreExplicitNonStarter = createFakeCore()
    await registerEffectInstance(coreExplicitNonStarter, 'user', `fbNonStarter${idx}`, {
      format: 'noisemaker-portable-effect',
      version: 2,
      func: `fbNonStarter${idx}`,
      starter: false,
      globals: {},
      passes: {
        main: { program: 'main', inputs: { s: texRef }, outputs: { fragColor: 'outputTex' } },
      },
    }, {})
    assert.deepEqual(coreExplicitNonStarter.calls.starters, [])
  }
})

test('validateManifest refuses unsupported Portable format version descriptors fail-closed', () => {
  assert.doesNotThrow(() => validateManifest({
    'synth/noise': { format: 'noisemaker-portable-effect', version: 2 },
  }))
  assert.throws(
    () => validateManifest({
      'synth/future': { format: 'noisemaker-portable-effect', version: 3 },
    }),
    /unsupported portable format version/i,
  )
})

test('parseShadersPragma and compileWithPragma handle all three 1.x pragma precisions', async () => {
  const cases = [
    ['search synth\nshaders 1\nnoise().write(o0)\nrender(o0)', '1', 'major'],
    ['search synth\nshaders 1.0\nnoise().write(o0)\nrender(o0)', '1.0', 'minor'],
    ['search synth\nshaders 1.0.353\nnoise().write(o0)\nrender(o0)', '1.0.353', 'patch'],
  ]
  for (const [dsl, expectedVersion, expectedPrecision] of cases) {
    const pragma = parseShadersPragma(dsl)
    assert.deepEqual(pragma, { line: 2, version: expectedVersion, precision: expectedPrecision })

    const calls = []
    const result = await compileWithPragma(dsl, {
      compile2x: async () => { calls.push('2x'); return { edition: '2x' } },
      compileLegacy: async (src, p) => { calls.push(['legacy', p.version]); return { edition: '1x', version: p.version } },
    })
    assert.deepEqual(result, { edition: '1x', version: expectedVersion })
    assert.deepEqual(calls, [['legacy', expectedVersion]])
  }

  assert.equal(parseShadersPragma('search synth\nshaders 1.0.353;\nnoise().write(o0)\nrender(o0)')?.version, '1.0.353')
  assert.deepEqual(
    parseShadersPragma('search synth\nseed 42\ngamut p3\nshaders 1.0\nnoise().write(o0)\nrender(o0)'),
    { line: 4, version: '1.0', precision: 'minor' },
  )
  assert.equal(parseShadersPragma('shaders 1\nsearch synth\nnoise().write(o0)\nrender(o0)'), null)
  assert.equal(parseShadersPragma('search synth\nshaders 2\nnoise().write(o0)\nrender(o0)'), null)
  assert.equal(parseShadersPragma('search synth\nnoise().write(o0)\nshaders 1\nrender(o0)'), null)
  assert.equal(parseShadersPragma('search synth\nnoise().write(o0)\nrender(o0)'), null)
  const native = await compileWithPragma('search synth\nnoise().write(o0)\nrender(o0)', {
    compile2x: async () => ({ edition: '2x' }),
    compileLegacy: async () => ({ edition: '1x' }),
  })
  assert.deepEqual(native, { edition: '2x' })

  for (const [dsl, expectedVersion] of cases) {
    let called2x = false
    await assert.rejects(
      () => compileWithPragma(dsl, {
        compile2x: async () => { called2x = true; return { edition: '2x' } },
      }),
      (error) => error?.code === 'ERR_UNSUPPORTED_SHADERS_PRAGMA' && error?.pragma?.version === expectedVersion,
    )
    assert.equal(called2x, false, `shaders ${expectedVersion} must not fall through to compile2x`)
  }
})

test('CablesWebGL2BackendAdapter.moveTexture preserves texture, FBO, ownership, kind, and presented ID', () => {
  class FakeBaseBackend {
    constructor(gl, canvas) {
      this.gl = gl
      this.canvas = canvas
      this.textures = new Map()
      this.fbos = new Map()
      this.moved = []
    }
    createTexture(id, spec) {
      const handle = { id, spec }
      this.textures.set(id, { handle, width: spec.width, height: spec.height })
      this.fbos.set(id, { fboFor: id })
      return handle
    }
    moveTexture(oldId, newId) {
      this.moved.push([oldId, newId])
      const rec = this.textures.get(oldId)
      if (!rec) return false
      this.textures.delete(oldId)
      this.textures.set(newId, rec)
      const fbo = this.fbos.get(oldId)
      if (fbo) {
        this.fbos.delete(oldId)
        this.fbos.set(newId, fbo)
      }
      return true
    }
  }

  const Backend = createCablesWebGL2BackendClass(FakeBaseBackend)
  const backend = new Backend({ gl: {} }, {})
  backend.createTexture('node_0_state', { width: 64, height: 64 })
  backend.present('node_0_state')

  assert.equal(backend.moveTexture('node_0_state', 'id_ca2d_state'), true)
  assert.deepEqual(backend.moved, [['node_0_state', 'id_ca2d_state']])
  assert.equal(backend.textures.has('node_0_state'), false)
  assert.equal(backend.textures.has('id_ca2d_state'), true)
  assert.equal(backend.getTextureOwnership('node_0_state'), undefined)
  assert.equal(backend.getTextureOwnership('id_ca2d_state'), TEXTURE_OWNERSHIP.OWNED)
  assert.equal(backend.presentedTextureId, 'id_ca2d_state')

  // External texture move keeps external ownership and kind.
  backend.registerExternalTexture('ext_old', { handle: {}, width: 32, height: 32 }, { ownership: TEXTURE_OWNERSHIP.EXTERNAL, kind: 'media' })
  assert.equal(backend.moveTexture('ext_old', 'ext_new'), true)
  assert.equal(backend.getTextureOwnership('ext_new'), TEXTURE_OWNERSHIP.EXTERNAL)
  assert.equal(backend.getTextureKind('ext_new'), 'media')
  assert.equal(backend.getTextureOwnership('ext_old'), undefined)
  assert.equal(backend.getTextureKind('ext_old'), undefined)
})

test('program controller exposes keyOf, stateKeysOf, and moveState from active graph and pipeline', async () => {
  const idle = createProgramController({
    cgl: { gl: {} },
    createOutputTexture: () => ({}),
    engineLoader: async () => ({}),
  })
  assert.equal(typeof idle.keyOf, 'function')
  assert.equal(typeof idle.stateKeysOf, 'function')
  assert.equal(typeof idle.moveState, 'function')
  assert.equal(idle.keyOf('hero', 'selfTex'), null)
  assert.equal(idle.stateKeysOf(0), null)
  assert.equal(idle.moveState('oldKey', 'newKey'), false)

  const moves = []
  const fakeGraph = {
    dsl: 'search synth, filter\nnoise().feedback(_id: "hero").write(o0)\nrender(o0)',
    passes: [{ id: 'pass:0', program: 'prog:0' }],
    programs: new Map([['prog:0', { source: 'main' }]]),
    textures: {},
    renderSurface: 'o0',
    elementKeys: {
      hero: { state: { selfTex: 'id_hero@filter.feedback__selfTex' } },
    },
    stepStateKeys: {
      1: { state: { selfTex: 'id_hero@filter.feedback__selfTex' } },
    },
  }
  class FakeBackend {
    constructor() {
      this.capabilities = { colorBufferFloat: true, floatBlend: true, floatLinear: true, maxDrawBuffers: 4, maxTextureSize: 4096 }
      this.maxTextureUnits = 8
      this.defaultTexture = {}
      this.presentedTextureId = 'o0'
    }
    init() { return Promise.resolve() }
    compileProgram() { return Promise.resolve() }
    registerExternalTexture() {}
    getPresentedTextureInfo() { return { format: 'rgba16f', handle: {}, height: 64, id: 'o0', width: 64 } }
    destroy() {}
  }
  class FakePipeline {
    constructor(graph, backend) {
      this.graph = graph
      this.backend = backend
    }
    resolveProgramSpec(pass) { return this.graph.programs.get(pass.program) }
    setMidiState() {}
    setAudioState() {}
    resize() {}
    setUniform() {}
    syncTime() {}
    render() {}
    moveState(fromKey, toKey) {
      moves.push([fromKey, toKey])
      return true
    }
    dispose() {}
  }
  const canvas = { width: 64, height: 64 }
  const gl = {
    MAX_COLOR_ATTACHMENTS: 1, MAX_DRAW_BUFFERS: 2, MAX_TEXTURE_IMAGE_UNITS: 3,
    MAX_TEXTURE_SIZE: 4, MAX_UNIFORM_BLOCK_SIZE: 5, MAX_UNIFORM_BUFFER_BINDINGS: 6,
    canvas,
    createVertexArray: () => ({}),
    getExtension: () => ({}),
    getParameter: () => 16384,
    texImage3D: () => {},
  }
  const controller = createProgramController({
    cgl: { CGL: { MESH: { lastMesh: {} } }, canvas, canvasWidth: 64, canvasHeight: 64, currentProgram: {}, gl },
    stateGuard: (_cgl, _opts, fn) => (typeof _opts === 'function' ? _opts() : fn()),
    prepareGLState: () => {},
    backendFactory: () => new FakeBackend(),
    bindInputTexture: () => ({ ids: [], texture: null }),
    outputCopierFactory: () => ({
      copy: () => ({ tex: {} }),
      dispose() {},
      getTexture: () => ({ tex: {} }),
      resize() {},
    }),
    createOutputTexture: () => ({ tex: {}, setSize() {}, delete() {} }),
    engineLoader: async () => ({
      Pipeline: FakePipeline,
      compileProgram: async () => fakeGraph,
    }),
  })
  const state = await controller.configure({ dsl: fakeGraph.dsl, size: { width: 64, height: 64 } })
  assert.equal(state.error, null, `unexpected configure error: ${state.error?.message}`)
  assert.equal(controller.keyOf('hero', 'selfTex'), 'id_hero@filter.feedback__selfTex')
  assert.equal(controller.keyOf('hero', 'missing'), null)
  assert.equal(controller.keyOf('missing', 'selfTex'), null)
  assert.deepEqual(controller.stateKeysOf(1), { selfTex: 'id_hero@filter.feedback__selfTex' })
  assert.equal(controller.stateKeysOf(99), null)
  assert.equal(controller.moveState('step_1_selfTex', 'id_hero@filter.feedback__selfTex'), true)
  assert.deepEqual(moves, [['step_1_selfTex', 'id_hero@filter.feedback__selfTex']])
})
