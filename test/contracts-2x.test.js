import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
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

const { createCablesWebGL2BackendClass, TEXTURE_OWNERSHIP } = await import('../src/backend/cables-webgl2-backend.js')
const { Pipeline, compileProgram } = await import('../src/runtime/engine.js')
import { createProgramController } from '../src/controller/program-controller.js'
import {
  SUPPORTED_PORTABLE_FORMAT,
  SUPPORTED_PORTABLE_VERSIONS,
  assertSupportedPortableDefinition,
  registerEffectInstance,
} from '../src/runtime/register-effect.js'
import * as shadersPragma from '../src/runtime/shaders-pragma.js'
import { validateManifest } from '../tools/lib/artifact-lock.js'

const { compileWithPragma } = shadersPragma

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

test('compileProgram and compileWithPragma refuse graph.shaders 1 across multiline and single-line forms without a separate line scan', async () => {
  assert.equal(
    'parseShadersPragma' in shadersPragma,
    false,
    'redundant line-based shaders pragma scanner must be removed',
  )

  const cases = [
    ['search synth\nshaders 1\nnoise().write(o0)\nrender(o0)', '1', 'major'],
    ['search synth\nshaders 1.0\nnoise().write(o0)\nrender(o0)', '1.0', 'minor'],
    ['search synth\nshaders 1.0.353\nnoise().write(o0)\nrender(o0)', '1.0.353', 'patch'],
    ['search synth shaders 1\nnoise().write(o0)\nrender(o0)', '1', 'major'],
    ['search synth\nseed 4 shaders 1\nnoise().write(o0)\nrender(o0)', '1', 'major'],
    ['search synth\nshaders 1.0; noise().write(o0); render(o0)', '1.0', 'minor'],
    ['search synth\nseed 42\ngamut p3\nshaders 1.0.353;\nnoise().write(o0)\nrender(o0)', '1.0.353', 'patch'],
    ['search render\nshaders 1\nmeshLoader().meshRender(rotateX: 1).write(o0)\nrender(o0)', '1', 'major'],
    ['search render shaders 1\nmeshLoader().meshRender(rotateX: 1).write(o0)\nrender(o0)', '1', 'major'],
    ['search synth\nshaders 1\nnoise(noiseType: 10).write(o0)\nrender(o0)', '1', 'major'],
  ]

  for (const [dsl, expectedVersion, expectedPrecision] of cases) {
    await assert.rejects(
      () => compileProgram(dsl),
      (error) => (
        error?.code === 'ERR_UNSUPPORTED_SHADERS_PRAGMA' &&
        error?.pragma?.version === expectedVersion &&
        error?.pragma?.precision === expectedPrecision
      ),
      `expected compileProgram to refuse ${JSON.stringify(dsl)}`,
    )

    const calls = []
    const routed = await compileProgram(dsl, {
      compileLegacy: async (src, pragma) => {
        calls.push([src, pragma])
        return { edition: '1x', version: pragma.version }
      },
    })
    assert.deepEqual(routed, { edition: '1x', version: expectedVersion })
    assert.deepEqual(calls, [[dsl, { version: expectedVersion, precision: expectedPrecision }]])
  }

  for (const invalidDsl of [
    'shaders 1\nsearch synth\nnoise().write(o0)\nrender(o0)',
    'search synth\nshaders 2\nnoise().write(o0)\nrender(o0)',
    'search synth\nnoise().write(o0)\nshaders 1\nrender(o0)',
  ]) {
    await assert.rejects(
      () => compileProgram(invalidDsl),
      (error) => error?.code !== 'ERR_UNSUPPORTED_SHADERS_PRAGMA',
      `expected compiler diagnostic refusal for ${JSON.stringify(invalidDsl)}`,
    )
  }

  let legacyCalled = false
  const nativeGraph = await compileProgram('search synth\nnoise().write(o0)\nrender(o0)', {
    compileLegacy: async () => {
      legacyCalled = true
      return { edition: '1x' }
    },
  })
  assert.equal(legacyCalled, false)
  assert.equal(nativeGraph.shaders, null)

  // Direct compileWithPragma contract checks: extractShadersPragma runs before compile2x
  // (preventing 2.x argument errors on 1.x-only programs) and graph.shaders guards post-compile.
  let compile2xCalled = false
  await assert.rejects(
    () => compileWithPragma('search render\nshaders 1\nmeshLoader().meshRender(rotateX: 1).write(o0)\nrender(o0)', {
      extractShadersPragma: () => '1',
      compile2x: async () => {
        compile2xCalled = true
        throw new Error('compile2x must not run when extractShadersPragma detects 1.x')
      },
    }),
    (error) => (
      error?.code === 'ERR_UNSUPPORTED_SHADERS_PRAGMA' &&
      error?.pragma?.version === '1' &&
      error?.pragma?.precision === 'major'
    ),
  )
  assert.equal(compile2xCalled, false)

  const preRouted = await compileWithPragma('search render\nshaders 1.0\nmeshLoader().meshRender(rotateX: 1).write(o0)\nrender(o0)', {
    extractShadersPragma: () => '1.0',
    compile2x: async () => {
      throw new Error('compile2x must not run when extractShadersPragma routes to compileLegacy')
    },
    compileLegacy: async (src, pragma) => ({ edition: '1x', src, pragma }),
  })
  assert.deepEqual(preRouted.pragma, { version: '1.0', precision: 'minor' })

  await assert.rejects(
    () => compileWithPragma('search synth shaders 1\nnoise().write(o0)\nrender(o0)', {
      compile2x: async () => ({ shaders: '1' }),
    }),
    (error) => (
      error?.code === 'ERR_UNSUPPORTED_SHADERS_PRAGMA' &&
      error?.pragma?.version === '1' &&
      error?.pragma?.precision === 'major'
    ),
  )
  const passthrough = await compileWithPragma('search synth\nnoise().write(o0)\nrender(o0)', {
    compile2x: async () => ({ shaders: null, passes: [] }),
  })
  assert.deepEqual(passthrough, { shaders: null, passes: [] })
})

test('shipped example patch feeds normalized 0..1 loop position to Time and docs describe 0..1 loop timing', async () => {
  const patch = JSON.parse(
    await readFile(new URL('../examples/noisemaker-program.cables', import.meta.url), 'utf8'),
  )
  const opsById = new Map(patch.ops.map((op) => [op.id, op]))
  const timer = patch.ops.find((op) => op.objName === 'Ops.Anim.Timer_v2')
  const program = patch.ops.find((op) => op.objName === 'Ops.Extension.Noisemaker.Program')
  assert.ok(timer, 'example patch must include Ops.Anim.Timer_v2')
  assert.ok(program, 'example patch must include Ops.Extension.Noisemaker.Program')

  const timerLinks = timer.portsOut?.find((port) => port.name === 'Time')?.links || []
  assert.equal(
    timerLinks.some((link) => link.objIn === program.id && link.portIn === 'Time'),
    false,
    'Ops.Anim.Timer_v2 seconds output must not wire directly into Program.Time',
  )

  const portValue = (op, name, fallback) => {
    const port = op.portsIn?.find((entry) => entry.name === name)
    return port ? port.value : fallback
  }

  // Trace the math chain from Timer_v2.Time to Program.Time and evaluate its exact transfer function.
  const chain = []
  let current = timer
  let outPort = 'Time'
  while (current.id !== program.id) {
    const link = current.portsOut
      ?.find((port) => port.name === outPort)
      ?.links
      ?.find((entry) => entry.objOut === current.id)
    assert.ok(link, `missing outgoing link from ${current.objName}.${outPort}`)
    const next = opsById.get(link.objIn)
    assert.ok(next, `missing linked op ${link.objIn}`)
    chain.push({ from: current, link, to: next })
    current = next
    outPort = next.id === program.id ? '' : 'result'
  }

  assert.equal(chain.at(-1).link.portIn, 'Time')
  const evaluatePatchTime = (seconds) => {
    let value = seconds * portValue(timer, 'Speed', 1)
    for (const { to } of chain) {
      if (to.id === program.id) break
      if (to.objName === 'Ops.Math.Divide') {
        assert.equal(to.opId, '86fcfd8c-038d-4b91-9820-a08114f6b7eb')
        value /= portValue(to, 'number2', 2)
      } else if (to.objName === 'Ops.Math.Modulo') {
        assert.equal(to.opId, 'ebc13b25-3705-4265-8f06-5f985b6a7bb1')
        assert.equal(Boolean(portValue(to, 'pingpong', 0)), false)
        const divisor = portValue(to, 'number2', 2)
        value = ((value % divisor) + divisor) % divisor
      } else {
        assert.fail(`unexpected op in Time chain: ${to.objName}`)
      }
    }
    return value
  }

  // Normalized 0..1 loop position wraps cleanly across a 10-second loop.
  assert.equal(evaluatePatchTime(0), 0)
  assert.ok(Math.abs(evaluatePatchTime(2.5) - 0.25) < 1e-12)
  assert.equal(evaluatePatchTime(10), 0)
  assert.ok(Math.abs(evaluatePatchTime(12.5) - 0.25) < 1e-12)

  // Over 120 frames at 60 fps (2s), the pinned Pipeline SimulationClock advances 120 steps
  // (1:1 pacing), not ~1,191 steps from raw seconds.
  const pacedPipeline = new Pipeline(
    { passes: [], textures: {}, programs: new Map() },
    { maxTextureUnits: 8, capabilities: {} },
  )
  let steps = 0
  for (let frame = 0; frame < 120; frame += 1) {
    const loopPos = evaluatePatchTime(frame / 60)
    assert.ok(loopPos >= 0 && loopPos < 1, `loop position out of [0, 1): ${loopPos}`)
    steps += pacedPipeline.clock.advance(loopPos).steps.length
  }
  assert.equal(steps, 120)

  const installDoc = await readFile(new URL('../docs/installation.md', import.meta.url), 'utf8')
  assert.doesNotMatch(installDoc, /\*\*Time\*\*\s+is passed unchanged/i)
  assert.match(installDoc, /\*\*Time\*\*[^\n]*0\.\.1[^\n]*loop/i)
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

test('CablesWebGL2BackendAdapter.moveTexture over an occupied id releases it even without a base moveTexture', () => {
  // The adapter falls back to its own move implementation when the base class
  // has no moveTexture. That branch must still honour the base contract that a
  // record already under the destination id is released first: overwriting it
  // in place orphans its framebuffer and leaves its ownership and kind on the id.
  class BaseWithoutMoveTexture {
    constructor(gl, canvas) {
      this.gl = gl
      this.canvas = canvas
      this.textures = new Map()
      this.fbos = new Map()
      this.destroyed = []
    }
    createTexture(id, spec) {
      const handle = { id }
      this.textures.set(id, { handle, width: spec.width, height: spec.height })
      this.fbos.set(id, { fboFor: id })
      return handle
    }
    destroyTexture(id) {
      const record = this.textures.get(id)
      if (record) this.destroyed.push(record.handle)
      this.textures.delete(id)
      this.fbos.delete(id)
    }
  }

  const Backend = createCablesWebGL2BackendClass(BaseWithoutMoveTexture)
  const backend = new Backend({ gl: {} }, {})
  backend.createTexture('owned_state', { width: 8, height: 8 })
  const borrowedOnly = { borrowed: true }
  backend.registerExternalTexture(
    'media_dest',
    { handle: borrowedOnly, width: 4, height: 4 },
    { ownership: TEXTURE_OWNERSHIP.EXTERNAL, kind: 'media' },
  )

  assert.equal(backend.moveTexture('owned_state', 'media_dest'), true)
  assert.equal(backend.textures.has('owned_state'), false)
  assert.deepEqual(backend.textures.get('media_dest').handle, { id: 'owned_state' })
  assert.deepEqual(backend.fbos.get('media_dest'), { fboFor: 'owned_state' })
  assert.equal(backend.getTextureOwnership('media_dest'), TEXTURE_OWNERSHIP.OWNED)
  // A borrowed handle belongs to its host, so the release must not delete it,
  // and the external kind must not survive onto the moved owned record.
  assert.deepEqual(backend.destroyed, [], 'the borrowed destination handle must not be GL-deleted')
  assert.equal(backend.getTextureKind('media_dest'), undefined)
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

test('labelled particle emit keeps id_emit@render.pointsEmit owner keys while life state stays separate', async () => {
  const lab = await compileProgram(
    'search synth, points, render\nnoise().pointsEmit(_id: "emit").life().pointsRender().write(o0)\nrender(o0)',
  )
  const emitKeys = lab.elementKeys?.emit?.state
  assert.ok(emitKeys, 'labelled pointsEmit must register an element key')
  const suffix = '@render.pointsEmit'
  assert.deepEqual(emitKeys, {
    global_xyz: `global_xyz_id_emit${suffix}`,
    global_rgba: `global_rgba_id_emit${suffix}`,
    global_vel: `global_vel_id_emit${suffix}`,
    stateSize: `stateSize_id_emit${suffix}`,
  })

  // Owner identity survives as the full "id_emit@render.pointsEmit" key, not just the bare label.
  const emitStep = lab.stepStateKeys?.[1]
  assert.equal(emitStep?.op, 'render.pointsEmit')
  assert.deepEqual(emitStep.state, emitKeys)
  assert.ok(Object.values(emitStep.state).every((key) => key.includes(`id_emit${suffix}`)))

  // The downstream modifier keeps its own life state instead of inheriting emit's identity.
  const lifeStep = lab.stepStateKeys?.[2]
  assert.equal(lifeStep?.op, 'points.life')
  assert.equal(lifeStep.state.global_life_data, 'global_life_data_chain_0')
  assert.equal(lifeStep.state.forceMatrix, 'node_2_forceMatrix')
  assert.equal(lifeStep.state.global_life_base_color, 'global_life_base_color_chain_0')
  for (const key of Object.values(lifeStep.state)) {
    assert.equal(key.includes('id_emit'), false, `life state ${key} must stay separate from emit state`)
  }
  assert.deepEqual(lifeStep.shared.global_xyz.ownerKey, `id_emit${suffix}`)
  assert.deepEqual(lifeStep.shared.global_rgba.ownerKey, `id_emit${suffix}`)
  assert.deepEqual(lifeStep.shared.global_vel.ownerKey, `id_emit${suffix}`)
  assert.equal(lifeStep.shared.global_xyz.key, emitKeys.global_xyz)

  // Unlabelled control keeps the positional node_1 identity and allocates no element keys.
  const control = await compileProgram(
    'search synth, points, render\nnoise().pointsEmit().life().pointsRender().write(o0)\nrender(o0)',
  )
  assert.deepEqual(Object.keys(control.elementKeys || {}), [])
  assert.deepEqual(control.stepStateKeys[1].state, {
    global_xyz: 'global_xyz_node_1',
    global_rgba: 'global_rgba_node_1',
    global_vel: 'global_vel_node_1',
    stateSize: 'stateSize_node_1',
  })
  assert.equal(control.stepStateKeys[1].shared, undefined)
  assert.equal(control.stepStateKeys[2].state.global_life_data, 'global_life_data_chain_0')
})

test('volume then solid graph compiles with the solid as final pass reading no volume input', async () => {
  const graph = await compileProgram(
    'search synth, synth3d\nnoise3d(volumeSize: x16).solid(color: #00ff00).write(o0)\nrender(o0)',
  )
  const [volumePass, solidPass, blitPass] = graph.passes
  assert.equal(volumePass.effectKey, 'synth3d.noise3d')
  assert.equal(volumePass.uniforms.volumeSize, 16)
  assert.equal(solidPass.effectKey, 'synth.solid')
  assert.deepEqual(solidPass.inputs, {})
  assert.deepEqual(solidPass.uniforms, {
    volumeSize: 16,
    scale: 3,
    seed: 0,
    speed: 1,
    octaves: 1,
    colorMode: 0,
    ridges: false,
    volumeSize_chain_0: 16,
    color: [0, 1, 0, 1],
    alpha: 1,
  })
  assert.deepEqual(solidPass.outputs, { color: 'node_1_out' })
  assert.equal(volumePass.outputs.color, 'node_0_volumeCache')
  assert.equal(blitPass.inputs.src, solidPass.outputs.color)
  assert.equal(blitPass.outputs.color, 'global_o0')
  assert.equal(graph.renderSurface, 'o0')
})

test('feedback labelled _id keeps each label on its own self texture after moving a program output', async () => {
  const heroRead = 'id_hero@filter.feedback__selfTex'
  const otherRead = 'id_other@filter.feedback__selfTex'
  const expected = [heroRead, otherRead]
  const graphs = {}
  for (const [label, dsl] of [
    ['before', 'search synth, filter\nnoise().write(o2)\nnoise().feedback(_id: "hero").write(o0)\nnoise().feedback(_id: "other").write(o1)\nrender(o0)'],
    ['after', 'search synth, filter\nnoise().feedback(_id: "hero").write(o0)\nnoise().feedback(_id: "other").write(o1)\nnoise().write(o2)\nrender(o0)'],
  ]) {
    const graph = await compileProgram(dsl)
    assert.equal(graph.elementKeys.hero.state._selfTex, heroRead, `${label}: hero element key must come from _id`)
    assert.equal(graph.elementKeys.other.state._selfTex, otherRead, `${label}: other element key must come from _id`)
    const feedbackSteps = Object.values(graph.stepStateKeys)
      .filter((step) => step.op === 'filter.feedback')
    assert.deepEqual(feedbackSteps.map((step) => step.state._selfTex), expected, `${label}: step state must come from _id`)

    // Each label reads and writes its own self texture, in declaration order.
    const feedbackPasses = graph.passes.filter((pass) => pass.effectKey === 'filter.feedback')
    assert.deepEqual(
      feedbackPasses.filter((pass) => pass.inputs.selfTex).map((pass) => pass.inputs.selfTex),
      expected,
      `${label}: feedback reads must use each label's own self texture`,
    )
    assert.deepEqual(
      feedbackPasses.filter((pass) => pass.outputs.fragColor?.endsWith('__selfTex'))
        .map((pass) => pass.outputs.fragColor),
      expected,
      `${label}: feedback state writes must use each label's own self texture`,
    )
    graphs[label] = graph
  }

  // The physical slot of the feedback pass differs between the two orderings,
  // so the identical key above cannot be coming from positional indices.
  const slotOf = (graph) => graph.passes.findIndex((pass) => pass.effectKey === 'filter.feedback')
  assert.equal(slotOf(graphs.before), 3)
  assert.equal(slotOf(graphs.after), 1)
  assert.notEqual(
    graphs.before.passes[3].outputs.fragColor,
    graphs.after.passes[1].outputs.fragColor,
  )
})

test('feedback self texture stays on _id when a blur or write output is inserted before it, while unlabelled feedback shifts by node index', async () => {
  const heroKey = 'id_hero@filter.feedback__selfTex'
  const otherKey = 'id_other@filter.feedback__selfTex'
  const head = 'search synth, filter\n'
  const tail = 'render(o0)'
  const cases = {
    plain: `${head}noise().feedback(_id: "hero").write(o0)\nnoise().feedback(_id: "other").write(o2)\n${tail}`,
    blur: `${head}noise().blur().write(o1)\nnoise().feedback(_id: "hero").write(o0)\nnoise().feedback(_id: "other").write(o2)\n${tail}`,
    output: `${head}noise().write(o1)\nnoise().feedback(_id: "hero").write(o0)\nnoise().feedback(_id: "other").write(o2)\n${tail}`,
  }
  const compiled = {}
  for (const [label, dsl] of Object.entries(cases)) {
    const graph = await compileProgram(dsl)
    const steps = Object.entries(graph.stepStateKeys)
      .filter(([, step]) => step.op === 'filter.feedback')
      .map(([index, step]) => ({ index: Number(index), key: step.state._selfTex }))
    assert.deepEqual(steps.map((step) => step.key), [heroKey, otherKey],
        `${label}: each feedback element keeps its own _id self texture key`)
    assert.equal(graph.elementKeys.hero.state._selfTex, heroKey, `${label}: hero element key`)
    assert.equal(graph.elementKeys.other.state._selfTex, otherKey, `${label}: other element key`)
    for (const step of steps) {
      assert.doesNotMatch(step.key, /^node_\d+_/, `${label}: a labelled key must not be positional`)
    }
    compiled[label] = { graph, steps }
  }

  // The inserted output moves both feedback elements to later node indices, yet
  // their self texture keys are unchanged and the two labels stay independent.
  assert.deepEqual(compiled.plain.steps.map((step) => step.index), [1, 4])
  assert.deepEqual(compiled.blur.steps.map((step) => step.index), [4, 7])
  assert.deepEqual(compiled.output.steps.map((step) => step.index), [3, 6])
  const feedbackReads = (graph) => graph.passes
    .filter((pass) => pass.effectKey === 'filter.feedback')
    .map((pass) => pass.inputs.selfTex)
    .filter(Boolean)
  for (const label of ['plain', 'blur', 'output']) {
    assert.deepEqual(feedbackReads(compiled[label].graph), [heroKey, otherKey],
        `${label}: feedback reads resolve through the label, not the pass slot`)
  }
  assert.notEqual(heroKey, otherKey, 'two labels must not share one state key')

  // Without a label the same key is positional, so an inserted node shifts it.
  const unlabelled = {}
  for (const [label, dsl] of Object.entries({
    plain: `${head}noise().feedback().write(o0)\n${tail}`,
    blur: `${head}noise().blur().write(o1)\nnoise().feedback().write(o0)\n${tail}`,
    output: `${head}noise().write(o1)\nnoise().feedback().write(o0)\n${tail}`,
  })) {
    const graph = await compileProgram(dsl)
    const [index, step] = Object.entries(graph.stepStateKeys)
      .find(([, entry]) => entry.op === 'filter.feedback')
    unlabelled[label] = { index: Number(index), key: step.state._selfTex }
    assert.equal(step.state._selfTex, `node_${index}__selfTex`,
        `${label}: unlabelled feedback key comes from its node index`)
    assert.deepEqual(Object.keys(graph.elementKeys || {}), [],
        `${label}: unlabelled feedback allocates no element keys`)
  }
  assert.equal(unlabelled.plain.key, 'node_1__selfTex')
  assert.equal(unlabelled.blur.key, 'node_4__selfTex')
  assert.equal(unlabelled.output.key, 'node_3__selfTex')
  assert.notEqual(unlabelled.plain.key, unlabelled.output.key,
      'an inserted output must shift an unlabelled feedback key')
  assert.notEqual(unlabelled.plain.key, unlabelled.blur.key,
      'an inserted blur must shift an unlabelled feedback key')

  // A labelled and an unlabelled feedback in one graph must not collide, and the
  // labelled one still survives a reorder on the same key.
  for (const [label, dsl] of Object.entries({
    plain: `${head}noise().feedback(_id: "hero").write(o0)\nnoise().feedback().write(o2)\n${tail}`,
    blur: `${head}noise().blur().write(o1)\nnoise().feedback(_id: "hero").write(o0)\nnoise().feedback().write(o2)\n${tail}`,
  })) {
    const graph = await compileProgram(dsl)
    const keys = Object.entries(graph.stepStateKeys)
      .filter(([, entry]) => entry.op === 'filter.feedback')
      .map(([, entry]) => entry.state._selfTex)
    assert.equal(keys.length, 2, `${label}: both feedback elements compile`)
    assert.notEqual(keys[0], keys[1], `${label}: a label and a bare feedback must not share a state key`)
    assert.equal(keys[0], heroKey, `${label}: the labelled feedback keeps its _id key beside a bare one`)
    assert.match(keys[1], /^node_\d+__selfTex$/, `${label}: the bare feedback stays positional`)
    const stateWrites = graph.passes
      .filter((pass) => pass.effectKey === 'filter.feedback')
      .map((pass) => pass.outputs.fragColor)
      .filter((value) => typeof value === 'string' && value.endsWith('__selfTex'))
    assert.deepEqual(new Set(stateWrites), new Set(keys), `${label}: each feedback writes only its own state texture`)
  }
})

test('let-bound labelled feedback keeps one state key per _id label across two let values', async () => {
  const heroKey = 'id_hero@filter.feedback__selfTex'
  const otherKey = 'id_other@filter.feedback__selfTex'
  const head = 'search synth, filter\n'
  const tail = 'render(o0)'
  const cases = {
    plain: `${head}let hero = feedback(_id: "hero")\nlet other = feedback(_id: "other")\nnoise().hero().write(o0)\nnoise().other().write(o1)\n${tail}`,
    blur: `${head}let hero = feedback(_id: "hero")\nlet other = feedback(_id: "other")\nnoise().blur().write(o2)\nnoise().hero().write(o0)\nnoise().other().write(o1)\n${tail}`,
  }
  for (const [label, dsl] of Object.entries(cases)) {
    const graph = await compileProgram(dsl)
    assert.deepEqual(Object.keys(graph.elementKeys).sort(), ['hero', 'other'],
        `${label}: each let-bound label must allocate its own element key`)
    assert.equal(graph.elementKeys.hero.op, 'filter.feedback', `${label}: hero op`)
    assert.equal(graph.elementKeys.other.op, 'filter.feedback', `${label}: other op`)
    assert.equal(graph.elementKeys.hero.state._selfTex, heroKey, `${label}: hero state key`)
    assert.equal(graph.elementKeys.other.state._selfTex, otherKey, `${label}: other state key`)
    assert.notEqual(heroKey, otherKey, `${label}: two labels must not collide on one state key`)

    const feedbackSteps = Object.entries(graph.stepStateKeys)
      .filter(([, step]) => step.op === 'filter.feedback')
      .map(([, step]) => step.state._selfTex)
    assert.deepEqual(feedbackSteps, [heroKey, otherKey],
        `${label}: let-invoked feedback steps keep their own _id keys`)
    assert.doesNotMatch(feedbackSteps.join(','), /node_\d+/, `${label}: labelled keys must not be positional`)
  }
})

test('let-bound labelled pointsEmit keeps distinct state keys and S011 refuses a twice-invoked let', async () => {
  const oneKey = 'id_one@render.pointsEmit'
  const twoKey = 'id_two@render.pointsEmit'
  const graph = await compileProgram(
    'search synth, points, render\n'
    + 'let one = pointsEmit(_id: "one")\n'
    + 'let two = pointsEmit(_id: "two")\n'
    + 'noise().write(o2)\n'
    + 'noise().one().life().pointsRender().write(o0)\n'
    + 'noise().two().life().pointsRender().write(o1)\n'
    + 'render(o0)',
  )
  assert.deepEqual(Object.keys(graph.elementKeys).sort(), ['one', 'two'])
  const stateKeys = (name) => {
    const { op, state } = graph.elementKeys[name]
    assert.equal(op, 'render.pointsEmit', `${name}: element op`)
    return Object.values(state)
  }
  assert.deepEqual(stateKeys('one'), [
    `global_xyz_${oneKey}`, `stateSize_${oneKey}`, `global_vel_${oneKey}`, `global_rgba_${oneKey}`,
  ])
  assert.deepEqual(stateKeys('two'), [
    `global_xyz_${twoKey}`, `stateSize_${twoKey}`, `global_vel_${twoKey}`, `global_rgba_${twoKey}`,
  ])
  const overlap = stateKeys('one').filter((key) => stateKeys('two').includes(key))
  assert.deepEqual(overlap, [], 'distinct emit labels must not share one state key')
  const emitSteps = Object.values(graph.stepStateKeys)
    .filter((step) => step.op === 'render.pointsEmit')
  assert.deepEqual(emitSteps.map((step) => step.state.global_xyz), [
    `global_xyz_${oneKey}`, `global_xyz_${twoKey}`,
  ])

  for (const [label, dsl] of [
    ['feedback', 'search synth, filter\nlet hero = feedback(_id: "hero")\nnoise().hero().write(o0)\nnoise().hero().write(o1)\nrender(o0)'],
    ['pointsEmit', 'search synth, points, render\nlet one = pointsEmit(_id: "one")\nnoise().one().life().pointsRender().write(o0)\nnoise().one().life().pointsRender().write(o1)\nrender(o0)'],
  ]) {
    await assert.rejects(
      () => compileProgram(dsl),
      (error) => {
        assert.equal(error.code, 'ERR_COMPILATION_FAILED', `${label}: failure code`)
        const errors = error.diagnostics.filter((d) => d.severity === 'error')
        assert.deepEqual(errors.map((d) => d.code), ['S011'], `${label}: S011 rejects the reused let _id`)
        assert.match(errors[0].message, /in a 'let' value used more than once/, `${label}: S011 message`)
        return true
      },
    )
  }
})

// S001 cycle detection belongs to the first closing declaration, not to a call
// site: `let a = noise` then `let noise = a` closes the cycle, so the compiler
// must reject the program while resolving those bindings. The diagnostic names
// the cycle path, carries no location (it is not tied to `noise()`), and the
// call site adds no unknown-effect diagnostic of its own.
const cycleDiagnostics = async (dsl) => {
  try {
    await compileProgram(dsl)
  } catch (error) {
    assert.equal(error.code, 'ERR_COMPILATION_FAILED')
    return error.diagnostics
  }
  assert.fail('the first closing declaration must reject the program')
}

// A bare-alias rebinding chain through a second name never closes on itself, so
// the same `let` shape stays legal and compiles to the graph of the direct call.
const noiseSeeds = (graph) => graph.passes
  .filter((pass) => pass.effectKey === 'synth.noise')
  .map((pass) => pass.uniforms.seed)

test('S001 fires at the first closing bare-alias declaration and the call site stays silent', async () => {
  const head = ['search synth, mixer', 'seed 7', 'let a = noise', 'let noise = a']
  const withCall = [...head, 'noise().write(o0)', 'render(o0)'].join('\n')
  const withoutCall = [...head, 'render(o0)'].join('\n')

  for (const [label, dsl] of [['call site', withCall], ['no call site', withoutCall]]) {
    const diagnostics = await cycleDiagnostics(dsl)
    const cycles = diagnostics.filter((d) => d.code === 'S001'
      && d.message === 'Automation cycle detected: noise -> a -> noise')
    assert.equal(cycles.length, 1, `${label}: one cycle diagnostic, saw ${JSON.stringify(diagnostics)}`)
    assert.equal(cycles[0].severity, 'error', `${label}: cycle is an error`)
    assert.equal(cycles[0].identifier, 'noise', `${label}: cycle is attributed to the declared name`)
    assert.equal(cycles[0].location, undefined, `${label}: the cycle belongs to the declarations, not a call site`)
    assert.deepEqual(
      diagnostics.filter((d) => /Unknown effect/.test(d.message)),
      [],
      `${label}: the call site must not be what fails, saw ${JSON.stringify(diagnostics)}`,
    )
  }
})

test('a bare-alias rebinding chain that never closes on itself still compiles', async () => {
  const direct = await compileProgram('search synth, mixer\nseed 30\nnoise().write(o0)\nrender(o0)')
  const rebinding = await compileProgram(
    'search synth, mixer\nseed 30\n'
    + 'let b = noise\n'
    + 'let c = b\n'
    + 'let b = c\n'
    + 'b().write(o0)\n'
    + 'render(o0)',
  )
  assert.deepEqual(noiseSeeds(rebinding), [41], 'the call-site seed reaches the resolved op')
  assert.deepEqual(rebinding.passes, direct.passes, 'the rebinding chain draws one noise pass like the direct call')
})
