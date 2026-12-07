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

test('assertSupportedPortableDefinition and registerEffectInstance admit Portable v1/v2 and refuse unsupported versions', async () => {
  assert.equal(SUPPORTED_PORTABLE_FORMAT, 'noisemaker-portable-effect')
  assert.deepEqual(SUPPORTED_PORTABLE_VERSIONS, [1, 2])
  assert.doesNotThrow(() => assertSupportedPortableDefinition({ format: 'noisemaker-portable-effect', version: 1 }, 'synth/a'))
  assert.doesNotThrow(() => assertSupportedPortableDefinition({ format: 'noisemaker-portable-effect', version: 2 }, 'synth/b'))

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
})

test('registerEffectInstance handles Portable v2 object-keyed passes, explicit starter flag, and 2.x global metadata', async () => {
  const core = createFakeCore()
  const v2InlineStarter = {
    format: 'noisemaker-portable-effect',
    version: 2,
    func: 'seededGen',
    starter: true,
    tiling: 'exact',
    loopLevel: 'exact',
    cooperatingGroups: [{ group: 'sim', role: 'emitter' }],
    globals: {
      seed: { type: 'int', default: 1, min: 0, max: 100, inheritsSeed: true },
      tex: { type: 'surface', default: 'none', unset: 'transparent', ui: { category: 'input', label: 'source' } },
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
  assert.equal(texArg.unset, 'transparent')
  assert.deepEqual(texArg.ui, { category: 'input', label: 'source' })
  assert.deepEqual(modeArg.displayOrder, ['a', 'b'])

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
  assert.equal(parseShadersPragma('shaders 1\nsearch synth\nnoise().write(o0)\nrender(o0)'), null)
  assert.equal(parseShadersPragma('search synth\nshaders 2\nnoise().write(o0)\nrender(o0)'), null)
  assert.equal(parseShadersPragma('search synth\nnoise().write(o0)\nshaders 1\nrender(o0)'), null)
  assert.equal(parseShadersPragma('search synth\nnoise().write(o0)\nrender(o0)'), null)
  const native = await compileWithPragma('search synth\nnoise().write(o0)\nrender(o0)', {
    compile2x: async () => ({ edition: '2x' }),
    compileLegacy: async () => ({ edition: '1x' }),
  })
  assert.deepEqual(native, { edition: '2x' })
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

test('program controller exposes keyOf, stateKeysOf, and moveState safely when idle', () => {
  const controller = createProgramController({
    cgl: { gl: {} },
    createOutputTexture: () => ({}),
    engineLoader: async () => ({}),
  })
  assert.equal(typeof controller.keyOf, 'function')
  assert.equal(typeof controller.stateKeysOf, 'function')
  assert.equal(typeof controller.moveState, 'function')
  assert.equal(controller.keyOf(0), null)
  assert.equal(controller.stateKeysOf(0), null)
  assert.equal(controller.moveState(0, {}), false)
})
