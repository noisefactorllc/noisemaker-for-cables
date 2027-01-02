import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { test } from 'node:test'

import {
  createFakeCablesOp,
  createFakeCGLNamespace,
} from './support/fake-cables-op.js'

const projectFile = (path) => new URL(`../${path}`, import.meta.url)
const catalogIds = Object.keys(JSON.parse(await readFile(projectFile('vendor-cache/effects/manifest.json'), 'utf8')))
const readProjectFile = (path) => readFile(projectFile(path), 'utf8')

function installTestDomShim(target = globalThis) {
  target.HTMLElement ||= class {}
  target.customElements ||= {
    define() {},
    get() {},
    whenDefined() {
      return Promise.resolve()
    },
  }
  target.window ||= target
  target.document ||= {
    createElement() {
      return {
        appendChild() {},
        getContext() {
          return null
        },
        setAttribute() {},
        style: {},
      }
    },
    createElementNS() {
      return { style: {} }
    },
    head: { appendChild() {} },
    body: { appendChild() {} },
  }
}

function executableSource(source) {
  let output = ''
  let index = 0

  while (index < source.length) {
    const character = source[index]
    const next = source[index + 1]

    if (character === '/' && next === '/') {
      index += 2
      while (index < source.length && source[index] !== '\n') index += 1
      output += '\n'
      continue
    }

    if (character === '/' && next === '*') {
      index += 2
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        index += 1
      }
      index += 2
      output += ' '
      continue
    }

    if (character === '"' || character === "'" || character === '`') {
      const quote = character
      index += 1
      while (index < source.length) {
        if (source[index] === '\\') {
          index += 2
          continue
        }
        if (source[index] === quote) {
          index += 1
          break
        }
        index += 1
      }
      output += `${quote}${quote}`
      continue
    }

    output += character
    index += 1
  }

  return output
}

// A registration tuple is only correct when its ID is paired with the import
// variable that binds that effect's own module. Swapping two variables keeps
// the import list and the ID list individually valid, so nothing above this
// line can see it. Resolving the variable's module and comparing its effectId
// to the tuple ID is the check that can.
function mismatchedRegistrations(tuples, modulesByVariable) {
  return tuples
    .filter(([id, variable]) => modulesByVariable.get(variable)?.effectId !== id)
    .map(([id, variable]) => `${id} <- ${variable}`)
}

test('generated effect entry statically imports every locked effect exactly once in ID order', async () => {
  const lock = JSON.parse(await readProjectFile('vendor.lock.json'))
  const source = await readProjectFile('src/generated/register-all-effects.js')
  const lockedPaths = lock.artifacts
    .map((artifact) => artifact.path)
    .filter((path) => path.startsWith('effects/') && path.endsWith('.js'))
  const lockedIds = lockedPaths.map((path) => path.slice('effects/'.length, -'.js'.length))
  const imports = [...source.matchAll(/^import effect\d+ from '\.\.\/\.\.\/vendor-cache\/(effects\/[^']+\.js)'$/gm)]
    .map((match) => match[1])
  const registeredIds = [...source.matchAll(/^\s+\['([^']+)', effect\d+\],$/gm)]
    .map((match) => match[1])

  assert.equal(lock.effectCount, catalogIds.length)
  assert.equal(imports.length, lock.effectCount)
  assert.deepEqual(imports, lockedPaths)
  assert.deepEqual(registeredIds, lockedIds)
  assert.match(source, new RegExp(`export const effectCount = ${lock.effectCount}\\b`))
  assert.deepEqual(
    [...source.matchAll(/^  '([^']+)',$/gm)].map((match) => match[1]),
    lockedIds,
  )
  assert.match(source, /export const effectIds = Object\.freeze\(\[/)
  assert.doesNotMatch(source, /\bimport\s*\(/)
  assert.doesNotMatch(source, /\bfetch\s*\(/)
  assert.doesNotMatch(source, /shaders\.noisedeck\.app/)

  // Paths and variables can still disagree even when both lists above are in
  // order: the ID comes from the tuple, the module from the import variable.
  const variablesByPath = new Map(
    [...source.matchAll(/^import (effect\d+) from '\.\.\/\.\.\/vendor-cache\/(effects\/[^']+\.js)'$/gm)]
      .map((match) => [match[2], match[1]]),
  )
  const tuples = [...source.matchAll(/^\s+\['([^']+)', (effect\d+)\],$/gm)]
    .map((match) => [match[1], match[2]])
  assert.equal(tuples.length, lockedIds.length)

  const modulesByVariable = new Map()
  for (const lockedPath of lockedPaths) {
    const variable = variablesByPath.get(lockedPath)
    assert.ok(variable, `no import binds ${lockedPath}`)
    const module = await import(`../vendor-cache/${lockedPath}`)
    assert.equal(module.effectId, lockedPath.slice('effects/'.length, -'.js'.length))
    modulesByVariable.set(variable, module)
  }
  // Every tuple's variable must resolve to the module whose effectId is its ID.
  assert.deepEqual(mismatchedRegistrations(tuples, modulesByVariable), [])
  for (const [id, variable] of tuples) {
    assert.equal(modulesByVariable.get(variable)?.effectId, id, `${id} <- ${variable}`)
  }

  // In-memory proof the check has teeth: swap the first two registration
  // variables (both IDs stay in place and both imports stay valid) and confirm
  // exactly those two pairs are reported, while the real tuples stay clean.
  const swapped = tuples.map((tuple) => [...tuple])
  ;[swapped[0][1], swapped[1][1]] = [swapped[1][1], swapped[0][1]]
  const reported = mismatchedRegistrations(swapped, modulesByVariable)
  assert.equal(reported.length, 2)
  assert.deepEqual(reported.sort(), [`${tuples[0][0]} <- ${tuples[1][1]}`, `${tuples[1][0]} <- ${tuples[0][1]}`].sort())
  assert.deepEqual(
    swapped.map(([id]) => id),
    tuples.map(([id]) => id),
  )
  assert.deepEqual(mismatchedRegistrations(tuples, modulesByVariable), [])
})

test('engine facade loads the pinned catalog and compiles with the reference Polymorphic compiler', async () => {
  installTestDomShim()
  const engine = await import('../src/runtime/engine.js')

  const immediateGraph = await engine.compileProgram(
    'search synth\nnoise(seed: 1, scaleX: 50, scaleY: 50).write(o0)\nrender(o0)',
  )
  assert.ok(Array.isArray(immediateGraph.passes) && immediateGraph.passes.length >= 1)

  const loaded = await engine.loadEngine()

  assert.equal(engine.catalogInfo.effectCount, catalogIds.length)
  assert.equal(engine.catalogInfo.effectIds.length, catalogIds.length)
  assert.equal(engine.catalogInfo.effectIds[0], 'classicNoisedeck/bitEffects')
  assert.equal(Object.isFrozen(engine.catalogInfo.effectIds), true)
  assert.equal(loaded.catalogInfo, engine.catalogInfo)
  assert.equal(loaded.Pipeline, engine.Pipeline)
  assert.equal(loaded.WebGL2Backend, engine.WebGL2Backend)

  const graph = await engine.compileProgram(
    'search synth, filter\nnoise(seed: 1, scaleX: 50, scaleY: 50)\n.blur(radiusX: 8, radiusY: 8)\n.write(o0)\nrender(o0)',
  )
  assert.ok(Array.isArray(graph.passes) && graph.passes.length >= 2)
  assert.ok(graph.renderSurface)
  const program = Object.values(graph.programs).find(
    (candidate) => typeof (candidate.glsl || candidate.fragment) === 'string',
  )
  assert.ok(program)
  assert.match(program.glsl || program.fragment, /void\s+main/)
})

test('pinned engine preserves choice precedence and renamed pass uniforms', async () => {
  installTestDomShim()
  const engine = await import('../src/runtime/engine.js')
  await engine.loadEngine()
  const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

  const choices = await engine.compileProgram(`search synth, filter
sacredGeometry(geometry: seed).channel(channel: a).write(o0)
render(o0)`)
  assert.equal(
    choices.passes.find(({ effectKey }) => effectKey === 'synth.sacredGeometry').uniforms.geometry,
    core.getEffect('synth.sacredGeometry').globals.geometry.choices.seed,
  )
  assert.equal(
    choices.passes.find(({ effectKey }) => effectKey === 'filter.channel').uniforms.channel,
    3,
  )

  const particles = await engine.compileProgram(`search synth, render
noise().pointsEmit().pointsRender().write(o0)
render(o0)`)
  const initPass = particles.passes.find(
    ({ effectKey, uniformAliases }) => effectKey === 'render.pointsEmit' && uniformAliases,
  )
  assert.deepEqual(initPass.uniformAliases, { layoutMode: 'layout' })
  assert.equal(initPass.uniforms.layoutMode, initPass.uniforms.layout)
  assert.equal(core.getEffect('render.pointsEmit').globals.layout.ui.resetOnChange, true)
  assert.equal(core.getEffect('render.pointsEmit').globals.seed.ui.resetOnChange, true)
  assert.equal(core.getEffect('synth3d.cellularAutomata3d').globals.density.ui.resetOnChange, true)
})

test('pinned core exposes renderer sinks and bounded WebGL2 frame export', async () => {
  installTestDomShim()
  const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js')
  const { CablesWebGL2Backend } = await import('../src/backend/cables-webgl2-backend.js')

  for (const exportName of ['CanvasSink', 'SinkManager', 'FrameExportQueue']) {
    assert.equal(typeof core[exportName], 'function', `missing ${exportName} export`)
  }

  const presented = []
  const canvasSink = new core.CanvasSink({
    present(textureId) {
      presented.push(textureId)
    },
  })
  assert.equal(canvasSink.submit('global_o0', 125), true)
  assert.deepEqual(presented, ['global_o0'])

  const backend = Object.create(CablesWebGL2Backend.prototype)
  backend.gl = {}
  backend.textures = new Map()
  const queue = backend.createFrameExportQueue({ slots: 2 })
  assert.equal(queue instanceof core.FrameExportQueue, true)
  assert.equal(queue.available, false)
  queue.close({ backendLost: true })
  assert.equal(queue.adapter, null)
})

test('pinned core supports device-qualified MIDI and audio automation', async () => {
  installTestDomShim()
  const runtime = await import('../src/runtime/engine.js')
  const loaded = await runtime.loadEngine()
  assert.equal(loaded.MidiState, runtime.MidiState)
  assert.equal(loaded.AudioState, runtime.AudioState)

  const midi = new runtime.MidiState()
  midi.handleMessage(
    new Uint8Array([0x90, 60, 96]),
    { id: 'controller-a', name: 'Launch Control XL' },
  )
  midi.handleMessage(
    new Uint8Array([0x90, 72, 112]),
    { id: 'controller-b', name: 'Launch Control XL' },
  )
  assert.equal(midi.getChannel(1).key, 72)
  assert.equal(midi.getPortState({ id: 'controller-a' }).getChannel(1).key, 60)
  assert.equal(midi.getPortState({ name: 'Launch Control XL' }), null)

  const audio = new runtime.AudioState()
  audio.registerDevice({ id: 'interface-b', name: 'Interface', channelCount: 2 })
  audio.setChannelValues('interface-b', 2, { low: 0.25, raw: -0.5 })
  const channel = audio.getDeviceChannelState({
    id: 'interface-b',
    name: 'Interface',
    channel: 2,
  })
  assert.equal(channel.low, 0.25)
  assert.equal(channel.raw, -0.5)
  assert.equal(channel.rawReady, true)

  const graph = await runtime.compileProgram(`search synth
noise(
  scaleX: audio(band: audioBand.raw, channel: 2, name: "Interface", id: "interface-b"),
  scaleY: midi(channel: 1, name: "Launch Control XL", id: "controller-a")
).write(o0)
render(o0)`)
  const requirements = new loaded.Pipeline(graph, null).getAudioInputRequirements()
  assert.deepEqual(requirements, {
    needsLegacy: false,
    needsLegacyRaw: false,
    selected: [{
      id: 'interface-b',
      name: 'Interface',
      channel: 2,
      needsRaw: true,
    }],
  })
})

test('pinned core preserves and evaluates nested automation sources', async () => {
  installTestDomShim()
  const runtime = await import('../src/runtime/engine.js')

  const graph = await runtime.compileProgram(`search synth
let rate = osc(type: oscKind.sine)
let carrier = osc(type: oscKind.saw, speed: rate)
let inner = audio(
  band: audioBand.raw,
  channel: 2,
  name: "Inner Interface",
  id: "inner-id"
)
let outer = audio(
  band: audioBand.low,
  min: inner,
  channel: 1,
  name: "Outer Interface",
  id: "outer-id"
)
noise(scaleX: carrier, scaleY: outer).write(o0)
render(o0)`)
  const pipeline = new runtime.Pipeline(graph, null)
  const uniforms = graph.passes[0].uniforms

  assert.equal(uniforms.scaleX.speed.type, 'Oscillator')
  assert.equal(uniforms.scaleX.speed._varRef, 'rate')
  assert.equal(uniforms.scaleY.min.type, 'Audio')
  assert.equal(uniforms.scaleY.min._varRef, 'inner')
  assert.deepEqual(
    pipeline.getAudioInputRequirements().selected.map(({ id }) => id).sort(),
    ['inner-id', 'outer-id'],
  )

  const expectedQuarter = ((-20 / (Math.PI * 2)) % 1 + 1) % 1
  assert.ok(
    Math.abs(pipeline.resolveUniformValue(uniforms.scaleX, 0.25) - expectedQuarter) < 1e-9,
  )
})

test('browser bundle is self-contained while preserving caller-requested native fetch', async () => {
  const lock = JSON.parse(await readProjectFile('vendor.lock.json'))
  const bundle = await readProjectFile(
    'Ops.Extension.Noisemaker/Ops.Extension.Noisemaker.Program/lib_noisemaker-cablesgl.js',
  )
  const executable = executableSource(bundle)

  assert.doesNotMatch(bundle, /shaders\.noisedeck\.app/)
  assert.doesNotMatch(bundle, /\/Users\//)
  assert.doesNotMatch(bundle, /sourceMappingURL/)
  assert.match(executable, /\bfetch\s*\(/)
  assert.doesNotMatch(executable, /\bimport\s*\(/)

  const context = {
    AbortController,
    AbortSignal,
    Blob,
    TextDecoder,
    TextEncoder,
    URL,
    console,
    performance,
    setTimeout,
    structuredClone,
  }
  installTestDomShim(context)
  vm.runInNewContext(bundle, context, {
    filename: 'lib_noisemaker-cablesgl.js',
    timeout: 20_000,
  })

  assert.equal(typeof context.NoisemakerCablesGL, 'object')
  assert.equal(context.NoisemakerCablesGL.packageVersion, '0.1.0')
  assert.equal(context.NoisemakerCablesGL.catalogInfo.effectCount, lock.effectCount)
  assert.equal(context.NoisemakerCablesGL.effectMetadata, context.NoisemakerCablesGL.catalogInfo)
  assert.equal(context.NoisemakerCablesGL.effectMetadata.effectIds.length, lock.effectCount)
  const loaded = await context.NoisemakerCablesGL.loadEngine()
  assert.equal(loaded.catalogInfo.effectCount, lock.effectCount)
  assert.equal(typeof loaded.Pipeline.prototype.addSink, 'function')
  assert.equal(typeof loaded.Pipeline.prototype.getAudioInputRequirements, 'function')
  assert.equal(typeof loaded.MidiState, 'function')
  assert.equal(typeof loaded.AudioState, 'function')
  assert.equal(typeof loaded.WebGL2Backend.prototype.createFrameExportQueue, 'function')
  assert.equal(typeof context.NoisemakerCablesGL.compileProgram, 'function')
  assert.equal(typeof context.NoisemakerCablesGL.createProgramController, 'function')
  assert.equal(typeof context.NoisemakerCablesGL.inspectCapabilities, 'function')
  assert.equal(typeof context.NoisemakerCablesGL.installProgramOp, 'function')
  assert.equal(typeof context.NoisemakerCablesGL.MidiState, 'function')
  assert.equal(typeof context.NoisemakerCablesGL.AudioState, 'function')

  const nestedGraph = await context.NoisemakerCablesGL.compileProgram(`search synth
let rate = osc(type: oscKind.sine)
let carrier = osc(type: oscKind.saw, speed: rate)
noise(scaleX: carrier).write(o0)
render(o0)`)
  assert.equal(nestedGraph.passes[0].uniforms.scaleX.speed.type, 'Oscillator')
  assert.equal(nestedGraph.passes[0].uniforms.scaleX.speed._varRef, 'rate')

  const extensionNames = new Set([
    'EXT_color_buffer_float',
    'EXT_float_blend',
    'OES_texture_float_linear',
  ])
  const limits = new Map([
    [0, 4],
    [1, 4096],
    [2, 4],
    [3, 9],
    [4, 16384],
    [5, 8],
  ])
  const cgl = {
    currentProgram: null,
    gl: {
      MAX_COLOR_ATTACHMENTS: 0,
      MAX_TEXTURE_SIZE: 1,
      MAX_DRAW_BUFFERS: 2,
      MAX_TEXTURE_IMAGE_UNITS: 3,
      MAX_UNIFORM_BLOCK_SIZE: 4,
      MAX_UNIFORM_BUFFER_BINDINGS: 5,
      createVertexArray() {},
      texImage3D() {},
      getExtension(name) { return extensionNames.has(name) ? {} : null },
      getParameter(name) { return limits.get(name) },
    },
  }
  const capabilities = context.NoisemakerCablesGL.inspectCapabilities(cgl, {
    CGL: { MESH: { lastMesh: null } },
  })
  assert.equal(capabilities.supported, true)
  assert.deepEqual(Array.from(capabilities.issues), [])

  const fakeOp = createFakeCablesOp()
  const fakeCGL = createFakeCGLNamespace()
  let controllerOptions
  const controller = {
    dispose: () => Promise.resolve({}),
    getState: () => ({ error: null, ready: false, texture: null }),
  }
  context.NoisemakerCablesGL.installProgramOp(fakeOp.op, {
    CGL: fakeCGL,
    cgl: fakeOp.cgl,
    createProgramController(options) {
      controllerOptions = options
      return controller
    },
    scheduleMicrotask() {},
  })
  assert.equal(
    controllerOptions.capabilityInspector,
    context.NoisemakerCablesGL.inspectCapabilities,
  )
})

test('browser bundle rejects the retired noiseType parameter with the pinned native diagnostic', async () => {
  const bundle = await readProjectFile(
    'Ops.Extension.Noisemaker/Ops.Extension.Noisemaker.Program/lib_noisemaker-cablesgl.js',
  )
  const warnings = []
  const bundleConsole = Object.assign(Object.create(console), {
    warn: (...args) => warnings.push(args.join(' ')),
  })
  const context = {
    AbortController,
    AbortSignal,
    Blob,
    TextDecoder,
    TextEncoder,
    URL,
    console: bundleConsole,
    performance,
    setTimeout,
    structuredClone,
  }
  installTestDomShim(context)
  vm.runInNewContext(bundle, context, {
    filename: 'lib_noisemaker-cablesgl.js',
    timeout: 20_000,
  })

  await assert.rejects(
    () =>
      context.NoisemakerCablesGL.compileProgram(
        'search synth\n\nnoise(noiseType: 10)\n  .write(o0)\n\nrender(o0)',
      ),
    (error) => {
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      assert.equal(error.diagnostics.length, 1)
      const [diagnostic] = error.diagnostics
      assert.equal(diagnostic.code, 'S001')
      assert.equal(diagnostic.message, "Unknown argument 'noiseType' for noise()")
      assert.equal(diagnostic.severity, 'error')
      assert.deepEqual(warnings, [])
      return true
    },
  )
})

test('pinned core and cables runtime compile chained variable alias syntax into valid render graph passes', async () => {
  installTestDomShim()
  const runtime = await import('../src/runtime/engine.js')

  const dsl = `search synth, filter
let gen = noise(scaleX: 50)
let eff = rotate(1, 0.1)
gen().eff().write(o0)
render(o0)`

  const graph = await runtime.compileProgram(dsl)
  assert.equal(graph.renderSurface, 'o0')
  assert.equal(graph.passes.length, 3)
  assert.deepEqual(
    graph.passes.map((p) => p.id),
    ['node_0_pass_0', 'node_1_pass_0', 'node_2_write_blit'],
  )

  const bundle = await readProjectFile(
    'Ops.Extension.Noisemaker/Ops.Extension.Noisemaker.Program/lib_noisemaker-cablesgl.js',
  )
  const context = {
    AbortController,
    AbortSignal,
    Blob,
    TextDecoder,
    TextEncoder,
    URL,
    console,
    performance,
    setTimeout,
    structuredClone,
  }
  installTestDomShim(context)
  vm.runInNewContext(bundle, context, {
    filename: 'lib_noisemaker-cablesgl.js',
    timeout: 20_000,
  })

  const bundleGraph = await context.NoisemakerCablesGL.compileProgram(dsl)
  assert.equal(bundleGraph.renderSurface, 'o0')
  assert.equal(bundleGraph.passes.length, 3)
  assert.deepEqual(
    [...bundleGraph.passes.map((p) => p.id)],
    ['node_0_pass_0', 'node_1_pass_0', 'node_2_write_blit'],
  )
})

test('pinned core validates legacy MIDI channels as static integers 1 to 16', async () => {
  installTestDomShim()
  const { compile } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

  const modes = ['noteChange', 'gateNote', 'gateVelocity', 'triggerNote', 'velocity']
  for (const mode of modes) {
    for (const channel of ['0', '17', '1.5', 'true', '"1"', 'osc()']) {
      const result = compile(
        `search synth\nnoise(scaleX: midi(channel: ${channel}, mode: midiMode.${mode})).write(o0)\nrender(o0)`,
      )
      assert.ok(
        result.diagnostics.some((d) => d.code === 'S001' || d.code === 'S002'),
        `${mode} with invalid channel ${channel} should emit diagnostic S001 or S002`,
      )
      assert.equal(
        result.plans[0].chain[0].args.scaleX._invalid,
        true,
        `${mode} channel ${channel} should be marked invalid`,
      )
    }
    for (const channel of [1, 16]) {
      const result = compile(
        `search synth\nnoise(scaleX: midi(channel: ${channel}, mode: midiMode.${mode})).write(o0)\nrender(o0)`,
      )
      assert.equal(result.diagnostics.length, 0)
      assert.equal(result.plans[0].chain[0].args.scaleX.channel, channel)
    }
  }
})

test('pinned core pipeline recreates global surfaces when format changes', async () => {
  installTestDomShim()
  const { Pipeline } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

  const destroyed = []
  const created = []
  const textures = new Map()

  const backend = {
    textures,
    capabilities: { maxTextureSize: 4096 },
    createTexture(id, desc) {
      const tex = { id, ...desc }
      created.push(tex)
      textures.set(id, tex)
      return tex
    },
    destroyTexture(id) {
      destroyed.push(id)
      textures.delete(id)
    },
  }

  const makeGraph = (fmt) => ({
    renderSurface: 'o0',
    textures: new Map([
      ['global_vel', { width: 128, height: 128, format: fmt }],
    ]),
    passes: [
      {
        inputs: { u_vel: 'global_vel' },
        outputs: { fragColor: 'o0' },
      },
    ],
  })

  const p = new Pipeline(makeGraph('rgba32f'), backend)
  p.createSurfaces()
  assert.equal(backend.textures.get('global_vel_read')?.format, 'rgba32f')
  assert.equal(backend.textures.get('global_vel_write')?.format, 'rgba32f')

  // Re-run createSurfaces with matching format: preserved without destruction
  const initialCreatedCount = created.length
  p.createSurfaces()
  assert.equal(created.length, initialCreatedCount)
  assert.equal(destroyed.length, 0)

  // Re-run createSurfaces with changed format: destroyed and recreated with new format
  p.graph = makeGraph('rgba16f')
  p.createSurfaces()
  assert.ok(destroyed.includes('global_vel_read'))
  assert.ok(destroyed.includes('global_vel_write'))
  assert.equal(backend.textures.get('global_vel_read')?.format, 'rgba16f')
  assert.equal(backend.textures.get('global_vel_write')?.format, 'rgba16f')
})

test('pinned core Pipeline preserves scoped texture dimensions across setUniform', async () => {
  installTestDomShim()
  const { Pipeline } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

  const textures = new Map()
  const backend = {
    textures,
    capabilities: { maxTextureSize: 4096 },
    createTexture(id, desc) {
      const tex = { id, ...desc }
      textures.set(id, tex)
      return tex
    },
    destroyTexture(id) {
      textures.delete(id)
    },
  }

  const graph = {
    passes: [
      {
        id: 'pass_0',
        uniforms: {
          volumeSize: 128,
          volumeSize_chain_0: 128,
        },
      },
      {
        id: 'pass_1',
        uniforms: {
          volumeSize: 64,
          volumeSize_chain_1: 64,
        },
      },
    ],
    textures: new Map([
      ['node_0_volumeCache', { width: { param: 'volumeSize_chain_0' }, height: { param: 'volumeSize_chain_0', power: 2 }, format: 'rgba16f' }],
      ['node_1_volumeCache', { width: { param: 'volumeSize_chain_1' }, height: { param: 'volumeSize_chain_1', power: 2 }, format: 'rgba16f' }],
    ]),
    surfaces: new Map(),
  }

  const p = new Pipeline(graph, backend)
  p.recreateTextures(p.collectDefaultUniforms())

  const atlasBeforeP0 = backend.textures.get('node_0_volumeCache')
  const atlasBeforeP1 = backend.textures.get('node_1_volumeCache')
  assert.equal(atlasBeforeP0.width, 128)
  assert.equal(atlasBeforeP0.height, 16384)
  assert.equal(atlasBeforeP1.width, 64)
  assert.equal(atlasBeforeP1.height, 4096)

  p.setUniform('volumeSize_chain_1', 32)
  const atlasAfterP0 = backend.textures.get('node_0_volumeCache')
  const atlasAfterP1 = backend.textures.get('node_1_volumeCache')

  // Unaffected scoped texture is preserved identically
  assert.equal(atlasAfterP0, atlasBeforeP0)
  assert.equal(atlasAfterP0.width, 128)
  assert.equal(atlasAfterP0.height, 16384)

  // Modified scoped texture was resized
  assert.notEqual(atlasAfterP1, atlasBeforeP1)
  assert.equal(atlasAfterP1.width, 32)
  assert.equal(atlasAfterP1.height, 1024)
})

test('pinned core SinkManager supports shouldDeferRender backpressure lifecycle', async () => {
  installTestDomShim()
  const { SinkManager } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

  const manager = new SinkManager()
  let defer = false
  const unregister = manager.add({
    configure() {},
    submit() { return true },
    close() {},
    deferRender() { return defer },
  })

  assert.equal(manager.shouldDeferRender(), false)
  defer = true
  assert.equal(manager.shouldDeferRender(), true)
  unregister()
  assert.equal(manager.shouldDeferRender(), false)
})

test('pinned core Pipeline delegates shouldDeferRender to its sinkManager', async () => {
  installTestDomShim()
  const { Pipeline } = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

  const graph = {
    passes: [],
    textures: new Map(),
    surfaces: new Map(),
    renderSurface: 'o0',
  }
  const p = new Pipeline(graph, null)
  assert.equal(typeof p.shouldDeferRender, 'function')
  assert.equal(p.shouldDeferRender(), false)

  let defer = false
  const unregister = p.sinkManager.add({
    configure() {},
    submit() { return true },
    close() {},
    deferRender() { return defer },
  })

  assert.equal(p.shouldDeferRender(), false)
  defer = true
  assert.equal(p.shouldDeferRender(), true)
  unregister()
  assert.equal(p.shouldDeferRender(), false)
})

test('effect replacement clones programs without breaking cycles, sharing or descriptors', async () => {
  installTestDomShim()
  const { replaceEffect, registerOp, registerStarterOps } = await import(
    '../vendor-cache/noisemaker-shaders-core.esm.js'
  )
  registerOp('test.shared', { name: 'shared', args: [] })
  registerStarterOps(['test.shared'])

  const shared = { key: 'value' }
  const cycle = { tag: 'loop' }
  cycle.self = cycle
  shared.loop = cycle
  const compiled = {
    searchNamespaces: ['test'],
    plans: [
      {
        chain: [
          { op: 'test.solid', temp: 0, from: null, args: {} },
          { op: 'test.shared', temp: 1, from: 0, args: shared },
        ],
        getterOnly: undefined,
        shared,
      },
    ],
  }
  Object.defineProperty(compiled.plans[0], 'getterOnly', {
    get: () => 7,
    enumerable: true,
  })

  const result = replaceEffect(compiled, 0, 'shared', {})
  assert.equal(result.success, true, result.error)
  const clone = result.program
  assert.notEqual(clone, compiled)
  // The replacement lands on the clone; the original program is untouched.
  assert.equal(compiled.plans[0].chain[0].op, 'test.solid')
  assert.equal(clone.plans[0].chain[0].op, 'test.shared')
  // Shared references stay shared in the clone.
  assert.equal(clone.plans[0].chain[1].args, clone.plans[0].shared)
  // Cycles survive.
  assert.equal(
    clone.plans[0].shared.loop.self,
    clone.plans[0].shared.loop,
  )
  // Property descriptors survive.
  const descriptor = Object.getOwnPropertyDescriptor(
    clone.plans[0],
    'getterOnly',
  )
  assert.equal(typeof descriptor.get, 'function')
  assert.equal(clone.plans[0].getterOnly, 7)
})

test('pinned WebGL2 frame export queue enforces slot bounds and rejects malformed enqueues', async () => {
  installTestDomShim()
  const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js')
  const { CablesWebGL2Backend } = await import('../src/backend/cables-webgl2-backend.js')

  const backend = Object.create(CablesWebGL2Backend.prototype)
  backend.gl = {}
  backend.textures = new Map()

  // Both documented bounds are usable; the default is used when slots is absent.
  for (const slots of [2, 3, 8]) {
    const queue = backend.createFrameExportQueue({ slots })
    assert.equal(queue instanceof core.FrameExportQueue, true)
    assert.equal(queue.stats.dropped, 0)
    queue.close({ backendLost: true })
  }
  const defaulted = backend.createFrameExportQueue()
  assert.equal(defaulted.adapter instanceof Object, true)
  defaulted.close({ backendLost: true })

  for (const slots of [1, 0, -1, 9, 2.5, Number.NaN, Number.POSITIVE_INFINITY, '3', null, {}]) {
    assert.throws(
      () => backend.createFrameExportQueue({ slots }),
      { name: 'RangeError', message: 'Frame export slots must be an integer from 2 through 8' },
      `slots ${String(slots)} must be rejected`,
    )
  }

  const queue = backend.createFrameExportQueue({ slots: 2 })
  // A non-callable callback is a caller bug and must not consume a slot.
  assert.throws(
    () => queue.enqueue('global_o0', 0),
    { name: 'TypeError', message: 'Frame export callback must be a function' },
  )
  assert.throws(
    () => queue.enqueue('global_o0', 0, null),
    { name: 'TypeError', message: 'Frame export callback must be a function' },
  )
  assert.deepEqual(queue.stats, { accepted: 0, dropped: 0, completed: 0, failed: 0 })
  assert.equal(queue.available, false)

  // An unconfigured queue drops instead of queueing, and never calls back.
  let called = 0
  const onFrame = () => {
    called += 1
  }
  assert.equal(queue.enqueue('global_o0', 0, onFrame), false)
  assert.deepEqual(queue.stats, { accepted: 0, dropped: 1, completed: 0, failed: 0 })
  assert.equal(called, 0)

  queue.close({ backendLost: true })
  assert.equal(queue.enqueue('global_o0', 0, onFrame), false)
  assert.equal(queue.stats.dropped, 2)
  assert.equal(called, 0)
})

test('pinned core and browser bundle reject malformed program sources identically', async () => {
  installTestDomShim()
  const runtime = await import('../src/runtime/engine.js')

  const bundle = await readProjectFile(
    'Ops.Extension.Noisemaker/Ops.Extension.Noisemaker.Program/lib_noisemaker-cablesgl.js',
  )
  const context = {
    AbortController,
    AbortSignal,
    Blob,
    TextDecoder,
    TextEncoder,
    URL,
    console,
    performance,
    setTimeout,
    structuredClone,
  }
  installTestDomShim(context)
  vm.runInNewContext(bundle, context, {
    filename: 'lib_noisemaker-cablesgl.js',
    timeout: 20_000,
  })

  // Non-string sources fail the same way on both surfaces.
  for (const source of [null, undefined, 42, {}, ['search synth']]) {
    for (const compile of [runtime.compileProgram, context.NoisemakerCablesGL.compileProgram]) {
      await assert.rejects(
        () => compile(source),
        { name: 'TypeError', message: 'compileGraph: source must be a string' },
        `source ${String(source)} must be rejected`,
      )
    }
  }

  // Whitespace-only input is a parse error, not a crash, and both surfaces
  // report the same diagnostic code and location.
  const cases = [
    { source: '', code: 'P004', column: 1 },
    { source: '   ', code: 'P004', column: 4 },
    { source: '\n\n', code: 'P004' },
    { source: 'search', code: 'P004', column: 7 },
    { source: 'garbage', code: 'P001', column: 8 },
  ]
  for (const { source, code, column } of cases) {
    const diagnostics = []
    for (const compile of [runtime.compileProgram, context.NoisemakerCablesGL.compileProgram]) {
      await assert.rejects(
        () => compile(source),
        (error) => {
          // The bundle runs in a vm realm, so its SyntaxError is a distinct
          // constructor; the name is the realm-independent check.
          assert.equal(error.name, 'SyntaxError')
          assert.equal(error.diagnostic.code, code)
          assert.equal(error.diagnostic.severity, 'error')
          assert.equal(error.diagnostic.stage, 'parser')
          diagnostics.push(error.diagnostic)
          return true
        },
        `source ${JSON.stringify(source)} must fail with ${code}`,
      )
    }
    assert.equal(diagnostics.length, 2)
    // Compare structurally: the vm realm's diagnostic objects have different
    // prototypes, so deepStrictEqual would fail on identity of the prototype.
    assert.equal(JSON.stringify(diagnostics[0]), JSON.stringify(diagnostics[1]))
    if (column !== undefined) {
      assert.equal(diagnostics[0].location.column, column)
    }
    assert.equal(diagnostics[0].location.line, source.includes('\n') ? 3 : 1)
  }
})
