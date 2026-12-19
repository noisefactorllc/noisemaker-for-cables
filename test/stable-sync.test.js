import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createFakeWebGL2 } from './support/fake-webgl2.js'

globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: async () => {} }
globalThis.window ||= globalThis
globalThis.document ||= { createElement: () => ({ style: {}, appendChild() {}, setAttribute() {} }) }

const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js')
const { loadEngine } = await import('../src/runtime/engine.js')
await loadEngine()

test('let-bound MIDI and audio selectors reach stable effect uniforms', () => {
  for (const [source, expected] of [
    ['let ch = 5; solid(alpha: midi(channel: ch)).write(o0)', { channel: 5 }],
    ['let band = 3; solid(alpha: audio(band: band)).write(o0)', { band: 3 }],
  ]) {
    const result = core.compile(`search synth; ${source}`)
    assert.deepEqual(result.diagnostics.filter(d => d.severity === 'error'), [])
    const value = result.plans[0].chain[0].args.alpha
    for (const [key, expectedValue] of Object.entries(expected)) assert.equal(value[key], expectedValue)
  }
})

test('extra positionals warn while preserving a valid program', () => {
  const result = core.compile('search synth; solid(#ff0000, 1, 99).write(o0)')
  assert.deepEqual(result.diagnostics.filter(d => d.severity === 'error'), [])
  assert.equal(result.diagnostics.filter(d => d.code === 'S009' && d.severity === 'warning').length, 1)
})

test('ordinary calls and arrays accept internal comments and trailing commas', () => {
  for (const source of [
    'solid(// color\n#ffffff).write(o0)',
    'solid(color: [1, // green\n0, 0,]).write(o0)',
  ]) {
    const result = core.compile(`search synth; ${source}`)
    assert.deepEqual(result.diagnostics.filter(d => d.severity === 'error'), [])
  }
})

test('array-valued bindings unparse to valid stable DSL', () => {
  for (const [input, expected] of [
    ['[1, 2, 3]', '[1, 2, 3]'],
    ['[0.0000001, #33669980, false, "uv", [1, 2]]', '[0.0000001, #33669980, false, "uv", [1, 2]]'],
    ['[osc(type: oscKind.sine), audio(band: audioBand.low), midi(channel: 1), solid(), o0]',
      '[osc(type: oscKind.sine, min: 0, max: 1, speed: 1, offset: 0, seed: 1), audio(band: audioBand.low, min: 0, max: 1), midi(channel: 1, mode: midiMode.velocity, min: 0, max: 1, sensitivity: 1), solid(), o0]'],
  ]) {
    const compiled = core.compile(`search synth; let p = ${input}; solid().write(o0)`)
    assert.deepEqual(compiled.diagnostics.filter(d => d.severity === 'error'), [])
    const source = core.unparse(compiled)
    assert.ok(source.includes(`let p = ${expected}`), source)
    const reparsed = core.compile(source)
    assert.deepEqual(reparsed.diagnostics.filter(d => d.severity === 'error'), [])
    assert.equal(core.unparse(reparsed), source)
  }
})

test('let-bound numbers unparse losslessly through validation', () => {
  for (const [source, expected] of [
    ['search synth; let p = [-0, 1]; solid().write(o0)', 'let p = [-0, 1]'],
    ['search synth; let p = [3.141592653589793, 0.1234567890123]; solid().write(o0)',
      'let p = [3.141592653589793, 0.1234567890123]'],
    ['search synth; let s = -0; noise(speed: s).write(o0)', 'let s = -0'],
  ]) {
    const compiled = core.compile(source)
    assert.deepEqual(compiled.diagnostics.filter(d => d.severity === 'error'), [])
    const text = core.unparse(compiled)
    assert.ok(text.includes(expected), text)
    const reparsed = core.compile(text)
    assert.deepEqual(reparsed.diagnostics.filter(d => d.severity === 'error'), [])
    assert.equal(core.unparse(reparsed), text)
  }
})

test('structural writes stay visible and cannot be replaced as effects', () => {
  const compiled = core.compile('search synth; solid().write(o0)')
  const write = core.listSteps(compiled).find(step => step.effectName === '_write')
  assert.equal(write.kind, 'builtin')
  assert.equal(write.canReplaceWithStarter, false)
  assert.equal(write.canReplaceWithNonStarter, false)
  assert.equal(core.replaceEffect(compiled, write.stepIndex, 'solid').success, false)
  assert.equal(core.getCompatibleReplacements(compiled, write.stepIndex).success, false)
})

test('pipeline input aliases keep upstream textures alive until their last read', () => {
  const passes = [
    { nodeId: 'node_0', outputs: { color: 'node_0_out' } },
    { nodeId: 'node_1', inputs: { color: 'node_1_inputColor' }, outputs: { color: 'node_1_out' } },
    { nodeId: 'node_2', inputs: { color: 'node_2_inputColor' }, outputs: { color: 'node_2_out' } },
  ]
  assert.deepEqual(core.analyzeLiveness(passes).get('node_0_out'), { start: 0, end: 1 })
  const allocated = core.allocateResources(passes)
  assert.notEqual(allocated.get('node_0_out'), allocated.get('node_1_out'))
  assert.equal(allocated.get('node_0_out'), allocated.get('node_2_out'))
})

function cubemapHarness(backendName, fail = false) {
  return {
    width: 8, height: 4,
    resize(width, height) { this.width = width; this.height = height },
    setUniform() {}, render() {},
    surfaces: new Map([['o0', { read: 'frame' }]]),
    backend: {
      getName: () => backendName,
      async readPixels() {
        if (fail) throw Error('readback failed')
        return { width: 1, height: 2, data: Uint8Array.of(1, 2, 3, 255, 4, 5, 6, 255) }
      },
    },
  }
}

test('cubemap readback uses top-row-first pixels on each backend', async () => {
  for (const backend of ['WebGL2', 'WebGPU']) {
    const pipeline = cubemapHarness(backend)
    const faces = await core.Pipeline.prototype.renderCubemap.call(pipeline, { size: 2 })
    assert.equal(faces.length, 6)
    assert.deepEqual([...faces[0].data], backend === 'WebGPU'
      ? [4, 5, 6, 255, 1, 2, 3, 255] : [1, 2, 3, 255, 4, 5, 6, 255])
    assert.deepEqual([pipeline.width, pipeline.height], [8, 4])
  }
})

test('a failed cubemap readback restores the render dimensions', async () => {
  const pipeline = cubemapHarness('WebGL2', true)
  await assert.rejects(core.Pipeline.prototype.renderCubemap.call(pipeline, { size: 2 }), /readback failed/)
  assert.deepEqual([pipeline.width, pipeline.height], [8, 4])
})

test('OBJ loading preserves packed vertex and UV data through shared geometry', async () => {
  let uploaded
  const renderer = Object.create(core.CanvasRenderer.prototype)
  renderer._meshCache = new Map()
  renderer._pipeline = { backend: { uploadMeshData(...args) {
    uploaded = args
    return { vertexCount: args[6] }
  } } }
  const result = await renderer.loadOBJFromString([
    'v 0 0 0', 'v 1 0 0', 'v 0 1 0',
    'vt 0 0', 'vt 1 0', 'vt 0 1', 'f 1/1 2/2 3/3',
  ].join('\n'))
  assert.deepEqual(result, { success: true, vertexCount: 3 })
  assert.deepEqual([...uploaded[1].slice(0, 12)], [0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1])
  assert.deepEqual([...uploaded[3].slice(0, 12)], [0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0])
  assert.ok(uploaded[1].slice(12).every(x => x === 0))
  assert.equal(renderer._meshCache.get('mesh0').vertexCount, 3)
})

test('WebGPU depth targets survive pending work and retire after completion', async () => {
  globalThis.GPUTextureUsage ||= { RENDER_ATTACHMENT: 16 }
  const complete = []
  const textures = []
  const backend = Object.create(core.WebGPUBackend.prototype)
  backend.device = {
    createTexture() {
      const texture = { destroyed: false, destroy() { this.destroyed = true } }
      textures.push(texture)
      return texture
    },
    queue: { onSubmittedWorkDone: () => new Promise(resolve => complete.push(resolve)) },
  }
  const first = backend.getDepthTexture(4, 4)
  assert.equal(backend.getDepthTexture(4, 4), first)
  for (let size = 5; size <= 8; size++) backend.getDepthTexture(size, size)
  assert.equal(first.destroyed, false)
  assert.equal(backend.depthTextures.size, 4)
  assert.equal(complete.length, 1)
  complete[0]()
  await Promise.resolve()
  assert.equal(first.destroyed, true)
  assert.ok(textures.slice(1).every(texture => !texture.destroyed))
})

test('WebGPU uniform sizing ignores braces inside WGSL comments', () => {
  const backend = Object.create(core.WebGPUBackend.prototype)
  const size = backend.parseDeclaredUniformBufferSize([
    'struct Params {',
    ' // } is not the end of this struct',
    ' color: vec4<f32>,',
    ' extra: vec4<f32>,',
    '}',
    '@group(0) @binding(0) var<uniform> params: Params;',
  ].join('\n'))
  assert.equal(size, 32)
})

test('WebGL2 depth setup restores the caller framebuffer and releases storage', () => {
  let bound = { id: 'caller' }
  const original = bound
  const deleted = []
  const gl = {
    FRAMEBUFFER: 1, FRAMEBUFFER_BINDING: 2, RENDERBUFFER: 3,
    FRAMEBUFFER_COMPLETE: 4, DEPTH_COMPONENT24: 5, DEPTH_ATTACHMENT: 6,
    getParameter: () => bound,
    createRenderbuffer: () => ({ id: 'depth' }),
    bindFramebuffer(target, fbo) { bound = fbo },
    bindRenderbuffer() {}, renderbufferStorage() {}, framebufferRenderbuffer() {},
    checkFramebufferStatus: () => 4,
    deleteRenderbuffer(buffer) { deleted.push(buffer) },
  }
  const backend = Object.create(core.WebGL2Backend.prototype)
  backend.gl = gl
  backend.depthBuffers = new Map()
  const fbo = { id: 'target' }
  backend.ensureDepthBuffer(fbo, 4, 4)
  assert.equal(bound, original)
  const depth = backend.depthBuffers.get(fbo).buffer
  backend.releaseDepthBuffer(fbo)
  backend.releaseDepthBuffer(fbo)
  assert.deepEqual(deleted, [depth])
  assert.equal(backend.depthBuffers.has(fbo), false)
})

test('experimental syntax and renderer interfaces remain absent', () => {
  for (const source of ['scene().write(o0)', 'solid(#ffffff, alpha: 0).write(o0)', 'solid(alpha: { x: 1 }).write(o0)']) {
    let rejected = false
    try { rejected = core.compile(`search synth; ${source}`).diagnostics.some(d => d.severity === 'error') }
    catch { rejected = true }
    assert.equal(rejected, true, source)
  }
  for (const member of ['sceneTree', 'sceneRenderer', 'clock', 'isScene', 'loadGLTFFromURL', 'loadGLTFFromString']) {
    assert.equal(member in core.CanvasRenderer.prototype, false, member)
  }
})

test('color constructors keep the supplied components', () => {
  for (const [call, expected] of [
    ['solid(color: vec3(0.3, 0.2, 0.25))', [0.3, 0.2, 0.25]],
    ['solid(color: vec4(0.3, 0.2, 0.25, 0.4))', [0.3, 0.2, 0.25, 0.4]],
  ]) {
    const compiled = core.compile(`search synth; ${call}.write(o0)`)
    assert.deepEqual(compiled.diagnostics.filter(d => d.severity === 'error'), [])
    const args = compiled.plans[0].chain[0].args
    assert.deepEqual(args.color, expected, call)
  }
  for (const call of ['solid(color: vec3(0.3, 0.2, 0.25, 9))', 'solid(color: vec4(0.3, 0.2, 0.25, 0.4, 9))']) {
    const compiled = core.compile(`search synth; ${call}.write(o0)`)
    assert.ok(compiled.diagnostics.some(d => d.code === 'S002'), call)
  }
})

test('stable element ids survive compile and unparse without becoming uniforms', () => {
  const source = 'search synth; solid(_id: "base").write(o1, _id: "stored"); read(surface: o1, _id: "input").write(o0, _id: "out")'
  const compiled = core.compile(source)
  assert.deepEqual(compiled.diagnostics, [])
  const ids = result => result.plans.flatMap(plan => plan.chain || []).map(step => step.args?._id)
  assert.deepEqual(ids(compiled), ['base', 'stored', 'input', 'out'])
  const text = core.unparse(compiled)
  assert.deepEqual(ids(core.compile(text)), ids(compiled))
  const graph = core.compileGraph(source)
  for (const pass of graph.passes) assert.equal(Object.hasOwn(pass.uniforms || {}, '_id'), false)
})

test('let bindings preserve nested effect arguments and sibling values', () => {
  const source = 'search synth, mixer; let layer = blendMode(tex: solid(color: #336699), mix: 0.25); noise().layer().write(o0)'
  const compiled = core.compile(source)
  assert.deepEqual(compiled.diagnostics.filter(d => d.severity === 'error'), [])
  const text = core.unparse(compiled)
  assert.ok(text.includes('solid('), text)
  assert.ok(text.includes('0.25'), text)
  const again = core.compile(text)
  assert.deepEqual(again.diagnostics.filter(d => d.severity === 'error'), [])
  assert.equal(core.unparse(again), text)
})

test('let-bound RGB colors retain their components under keyword overrides', () => {
  core.registerOp('filter.rgbprobe', { name: 'rgbprobe', args: ['r', 'g', 'b'].map(name => ({ name, type: 'float', default: 0 })) })
  const color = [0x80 / 255, 0x40 / 255, 0x20 / 255]
  for (const [call, expected] of [
    ['t()', color], ['t(_skip: false)', color], ['t(_id: "color")', color],
    ['t(g: 0.25)', [color[0], 0.25, color[2]]],
  ]) {
    const compiled = core.compile(`search synth, filter; let t = rgbprobe(#804020); solid().${call}.write(o0)`)
    assert.deepEqual(compiled.diagnostics, [])
    const args = compiled.plans[0].chain.find(step => step.op === 'filter.rgbprobe').args
    assert.deepEqual([args.r, args.g, args.b], expected, call)
  }
})

test('a read chain supplied as an effect argument reports a diagnostic', () => {
  const compiled = core.compile('search synth, mixer, filter; solid().blendMode(tex: read(o1).invert()).write(o0)')
  const errors = compiled.diagnostics.filter(d => d.severity === 'error')
  assert.equal(errors.length, 1)
  assert.match(errors[0].message, /Chain for argument 'tex'.*only effect calls/)
})

test('configuration effects retain their handed-on texture names', () => {
  for (const field of ['outputTex', 'outputXyz', 'outputVel', 'outputRgba']) {
    const effect = new core.Effect({ name: 'handoff', func: 'handoff', [field]: 'stateTex' })
    assert.equal(effect[field], 'stateTex', field)
  }
})

test('storage-only passes scope and allocate their targets for following effects', () => {
  for (const target of ['outputTex', 'work']) {
    const name = target === 'work' ? 'storedNamed' : 'storedDirect'
    core.registerOp(`user.${name}`, { name, args: [] })
    core.registerStarterOps([`user.${name}`])
    core.registerEffect(`user.${name}`, new core.Effect({
      name, func: name,
      ...(target === 'work' ? { textures: { work: { width: 8, height: 8, format: 'rgba8unorm' } }, outputTex: 'work' } : {}),
      passes: [{ name: 'fill', program: 'fill', type: 'compute', storageTextures: { outputBuffer: target } }],
    }))
    const graph = core.compileGraph(`search user, filter; ${name}().invert().write(o0)`)
    const expected = target === 'work' ? 'node_0_work' : 'node_0_out'
    assert.equal(graph.passes[0].storageTextures.outputBuffer, expected)
    assert.equal(Object.hasOwn(graph.passes[0], 'outputs'), false)
    assert.ok(graph.textures.get(expected)?.usage.includes('storage'), expected)
  }
})

test('a reused WebGPU texture must cover every required usage', () => {
  const pipeline = Object.create(core.Pipeline.prototype)
  pipeline.backend = { resolveUsage: names => names.reduce((bits, name) => bits | ({ sample: 1, storage: 2 }[name]), 0) }
  assert.equal(pipeline.textureUsageCovers({ usage: 1 }, ['sample', 'storage']), false)
  assert.equal(pipeline.textureUsageCovers({ usage: 3 }, ['sample', 'storage']), true)
  assert.equal(pipeline.textureUsageCovers({}, ['sample', 'storage']), true)
})

test('blend factors preserve zero and normalize color factors for WebGPU', () => {
  const gl = Object.create(core.WebGL2Backend.prototype)
  gl.gl = { ZERO: 0, ONE: 1 }
  assert.equal(gl.resolveBlendFactor('zero'), 0)
  const gpu = Object.create(core.WebGPUBackend.prototype)
  for (const [input, expected] of [['SRC_COLOR', 'src'], ['DST_COLOR', 'dst'], ['ONE_MINUS_SRC_COLOR', 'one-minus-src'], ['ONE_MINUS_DST_COLOR', 'one-minus-dst']]) {
    const blend = gpu.resolveBlendState([input, 'ZERO'])
    assert.equal(blend.color.srcFactor, expected)
    assert.equal(blend.color.dstFactor, 'zero')
  }
})

test('screen triangle counts resolve from input dimensions or a positive override', () => {
  const gpu = Object.create(core.WebGPUBackend.prototype)
  gpu.textures = new Map([['mesh0_positions', { width: 8, height: 4 }]])
  const pass = { count: 'screen', inputs: { meshPositions: 'mesh0_positions' } }
  assert.equal(gpu.resolveMeshVertexCount(pass, {}), 32)
  assert.equal(gpu.resolveMeshVertexCount({ ...pass, countUniform: 'vertices', uniforms: { vertices: 0 } }, {}), 32)
  assert.equal(gpu.resolveMeshVertexCount({ ...pass, countUniform: 'vertices', uniforms: { vertices: 6 } }, {}), 6)
  assert.equal(gpu.resolveMeshVertexCount({ count: 'screen' }, {}), 3)
})

test('prototype-property names lex as identifiers, reserved words stay keywords', () => {
  for (const name of ['toString', 'valueOf', 'constructor', 'hasOwnProperty', '__proto__']) {
    assert.equal(core.lex(name)[0].type, 'IDENT', name)
  }
  assert.deepEqual(core.lex('oscKind.toString').map(token => token.type), ['IDENT', 'DOT', 'IDENT', 'EOF'])
  const source = 'let render write write3d true false if elif else break continue return search subchain'
  assert.deepEqual(core.lex(source).map(token => token.type), [
    'LET', 'RENDER', 'WRITE', 'WRITE3D', 'TRUE', 'FALSE', 'IF', 'ELIF',
    'ELSE', 'BREAK', 'CONTINUE', 'RETURN', 'SEARCH', 'SUBCHAIN', 'EOF'
  ])
})

test('filter/text declares no own id field', async () => {
  const { default: Text } = await import('../vendor-cache/effects/filter/text.js')
  const text = new Text()
  assert.equal(Object.hasOwn(text, 'id'), false, 'filter/text must have no own id field')
  assert.equal(text.func, 'text')
})

test('pipeline frame deltas stay regular at zero and across loop boundaries', async () => {
  class MockBackend extends core.Backend {
    async init() {}
    createTexture(id, spec) { this.textures.set(id, { id, ...spec }); return this.textures.get(id) }
    destroyTexture(id) { this.textures.delete(id) }
    async compileProgram(id) { this.programs.set(id, {}); return this.programs.get(id) }
    executePass() {}
    beginFrame() {}
    endFrame() {}
    resize() {}
    getName() { return 'Mock' }
  }
  const pipeline = new core.Pipeline({ passes: [], textures: new Map() }, new MockBackend(null))
  await pipeline.init(8, 8)
  try {
    for (let frame = 0; frame <= 12; frame++) {
      pipeline.render((frame % 6) / 6)
      const expected = frame === 0 ? 0 : 1 / 6
      assert.ok(Math.abs(pipeline.globalUniforms.deltaTime - expected) < 1e-12,
        `frame ${frame}: ${pipeline.globalUniforms.deltaTime}`)
    }
  } finally {
    pipeline.dispose()
  }
})

test('non-finite argument results fall back to finite defaults', () => {
  const v2Default = [0, 0]
  const v3Default = [0, 0, 0]
  const v4Default = [0, 0, 0, 1]
  const colorDefault = [1, 1, 1]
  core.registerOp('synth.finiteProbe', {
    name: 'finiteProbe',
    args: [
      { name: 'f', type: 'float', default: 1 },
      { name: 'fb', type: 'float', default: 1, min: 0, max: 10 },
      { name: 'i', type: 'int', default: 1, min: 0, max: 10 },
      { name: 'v2', type: 'vec2', default: v2Default },
      { name: 'v3', type: 'vec3', default: v3Default },
      { name: 'v4', type: 'vec4', default: v4Default },
      { name: 'col', type: 'color', default: colorDefault },
    ],
  })
  core.registerStarterOps(['synth.finiteProbe'])
  try {
    for (const [callExpr, key, expected, defaultArray] of [
      ['finiteProbe(f: 1 / 0)', 'f', 1, null],
      ['finiteProbe(f: 0 / 0)', 'f', 1, null],
      ['finiteProbe(fb: 1 / 0)', 'fb', 1, null],
      ['finiteProbe(i: 0 / 0)', 'i', 1, null],
      ['finiteProbe(v2: vec2(1 / 0, 0 / 0))', 'v2', v2Default, v2Default],
      ['finiteProbe(v3: vec3(1 / 0, 0 / 0, 1))', 'v3', v3Default, v3Default],
      ['finiteProbe(v4: vec4(1 / 0, 0 / 0, 1, 1))', 'v4', v4Default, v4Default],
      ['finiteProbe(col: [1 / 0, 0 / 0, 0])', 'col', colorDefault, colorDefault],
      ['finiteProbe(col: vec3(1 / 0, 0 / 0, 0))', 'col', colorDefault, colorDefault],
      ['finiteProbe(col: vec4(1 / 0, 0 / 0, 0, 1))', 'col', colorDefault, colorDefault],
    ]) {
      const result = core.compile(`search synth\n${callExpr}.write(o0)\nrender(o0)`)
      const diagnostics = result.diagnostics
      assert.ok(diagnostics.length >= 1, `expected a diagnostic for ${callExpr}`)
      assert.ok(diagnostics.every(d => d.code === 'S002'), `${callExpr}: ${JSON.stringify(diagnostics)}`)
      assert.ok(diagnostics.every(d => !d.message.includes('clamped to NaN')), `${callExpr}: ${JSON.stringify(diagnostics)}`)
      const value = result.plans[0].chain[0].args[key]
      assert.deepEqual(value, expected, `${callExpr}: ${JSON.stringify(value)}`)
      if (defaultArray) assert.notEqual(value, defaultArray, `${callExpr} must copy the default array`)
    }
  } finally {
    core.unregisterEffect('synth.finiteProbe')
  }
})

test('identifiers that start with a surface-reference prefix stay identifiers', () => {
  const tokens = core.lex('let s1x = 1; let o0y = 2; let vol3z = 3; let mesh4w = 4;')
  assert.deepEqual(tokens.filter(t => t.type === 'IDENT').map(t => t.lexeme), ['s1x', 'o0y', 'vol3z', 'mesh4w'])
  for (const name of ['s1x', 'o0y', 'vol3z', 'mesh4w']) {
    const result = core.compile(`search synth; let ${name} = 1; solid(alpha: ${name}).write(o0)`)
    assert.deepEqual(result.diagnostics.filter(d => d.severity === 'error'), [], name)
  }
  const bare = core.lex('solid().write(o0)')
  assert.ok(bare.some(t => t.type === 'OUTPUT_REF' && t.lexeme === 'o0'))
})

test('WGSL struct byte layout ignores commented-out fields and array mentions', () => {
  const backend = Object.create(core.WebGPUBackend.prototype)
  const source = `
struct Params {
    // width_old: f32,
    width: f32,
    height: f32,
    /* array<f32> mention that must not skip the struct */
    depth: f32,
}
@group(0) @binding(0) var<uniform> u: Params;
@fragment
fn main() -> @location(0) vec4<f32> {
    return vec4<f32>(u.width, u.height, u.depth, 1.0);
}
`
  const layout = backend.parseWgslStructByteLayout(source)
  assert.ok(layout, 'byte layout was not parsed')
  assert.deepEqual(layout.map(entry => [entry.name, entry.offset]), [['width', 0], ['height', 4], ['depth', 8]])
  assert.equal(layout.structSize, 12)
})

test('WGSL entry-point scan skips comments and accepts extra attributes', () => {
  const backend = Object.create(core.WebGPUBackend.prototype)
  const source = `
// @fragment fn dead() -> @location(0) vec4<f32> { return vec4<f32>(0.0); }
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3<u32>) {
}
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
    return vec4<f32>(0.0);
}
`
  const entries = backend.detectEntryPoints(source)
  assert.equal(entries.compute, 'main')
  assert.equal(entries.vertex, 'vs')
  assert.equal(entries.fragment, null)
})

test('byte uniform layouts pack typed scalar and matrix values on WebGL2', () => {
  const gl = createFakeWebGL2()
  const backend = new core.WebGL2Backend(gl)
  const layout = {
    type: 'byte',
    structSize: 96,
    layout: [
      { name: 'count', offset: 0, size: 4, type: 'int' },
      { name: 'mask', offset: 4, size: 4, type: 'uint' },
      { name: 'scale', offset: 8, size: 4, type: 'float' },
      { name: 'color', offset: 16, size: 12, type: 'float', components: 3 },
      { name: 'basis', offset: 48, size: 48, type: 'mat3', components: 9 },
    ],
  }
  assert.equal(backend.getPackedUniformLayoutSize(layout), 96)
  const bytes = backend.packUniformsWithLayout({
    count: 3,
    mask: 7,
    scale: 0.5,
    color: new Float32Array([1, 0.5, 0.25]),
    basis: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  }, layout, 0)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  assert.equal(bytes.length, 96)
  assert.equal(view.getInt32(0, true), 3)
  assert.equal(view.getUint32(4, true), 7)
  assert.equal(view.getFloat32(8, true), 0.5)
  assert.deepEqual([0, 1, 2].map(i => view.getFloat32(16 + i * 4, true)), [1, 0.5, 0.25])
  const basis = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  for (let i = 0; i < basis.length; i++) {
    const at = 48 + (i + Math.floor(i / 3)) * 4
    assert.equal(view.getFloat32(at, true), basis[i], `basis component ${i}`)
  }
})

test('WebGPU compute dispatch resolves its target from outputs and storage textures', () => {
  const gpu = Object.create(core.WebGPUBackend.prototype)
  gpu.textures = new Map([
    ['node_0_work', { width: 64, height: 32 }],
    ['node_0_volume', { width: 16, height: 8, depth: 4 }],
    ['node_1_out', { width: 8, height: 4 }],
  ])
  const state = { screenWidth: 128, screenHeight: 96 }
  // A pass with no render outputs dispatches from its storage texture target.
  assert.deepEqual(gpu.resolveWorkgroups({ storageTextures: { outputBuffer: 'node_0_work' } }, state), [8, 4, 1])
  // A volume target keeps its depth in the dispatch.
  assert.deepEqual(gpu.resolveWorkgroups({ storageTextures: { outputBuffer: 'node_0_volume' } }, state), [2, 1, 4])
  // The output surface resolves through the write-surface table before the id.
  assert.deepEqual(gpu.resolveWorkgroups(
    { outputs: { color: 'outputTex' } },
    { ...state, graph: { renderSurface: 'o0' }, writeSurfaces: { o0: 'node_1_out' } },
  ), [1, 1, 1])
  // A global surface reference resolves by its surface name.
  assert.deepEqual(gpu.resolveWorkgroups(
    { outputs: { color: 'global_o1' } },
    { ...state, writeSurfaces: { o1: 'node_1_out' } },
  ), [1, 1, 1])
  // Without any target the screen size still decides.
  assert.deepEqual(gpu.resolveWorkgroups({}, state), [16, 12, 1])
})

function webgpuReadback(format, width, height, fill) {
  const bytesPerPixel = { rgba8unorm: 4, bgra8unorm: 4, rg8unorm: 2, r8unorm: 1 }[format]
  const bytesPerRow = Math.ceil(width * bytesPerPixel / 256) * 256
  const buffer = new ArrayBuffer(bytesPerRow * height)
  fill(new Uint8Array(buffer), bytesPerRow)
  globalThis.GPUBufferUsage ||= { COPY_DST: 8, MAP_READ: 1 }
  globalThis.GPUMapMode ||= { READ: 1 }
  const backend = Object.create(core.WebGPUBackend.prototype)
  backend.textures = new Map([['tex', { handle: {}, width, height, format }]])
  backend.device = {
    createBuffer: () => ({
      mapAsync: async () => {},
      getMappedRange: () => buffer,
      unmap() {},
      destroy() {},
    }),
    createCommandEncoder: () => ({ copyTextureToBuffer() {}, finish: () => ({}) }),
  }
  backend.queue = { submit() {} }
  return backend.readPixels('tex')
}

test('WebGPU readback decodes row-padded channel formats', async () => {
  // Two rows of two pixels: the second row starts at the 256-byte aligned
  // stride, not immediately after the first row.
  const rows = await webgpuReadback('rg8unorm', 2, 2, (bytes, stride) => {
    bytes.set([10, 20, 30, 40], 0)
    bytes.set([50, 60, 70, 80], stride)
  })
  assert.equal(rows.width, 2)
  assert.equal(rows.height, 2)
  assert.deepEqual([...rows.data], [10, 20, 0, 255, 30, 40, 0, 255, 50, 60, 0, 255, 70, 80, 0, 255])

  const single = await webgpuReadback('r8unorm', 2, 1, (bytes) => bytes.set([90, 120], 0))
  assert.deepEqual([...single.data], [90, 90, 90, 255, 120, 120, 120, 255])

  const bgra = await webgpuReadback('bgra8unorm', 2, 1, (bytes) => bytes.set([1, 2, 3, 4, 5, 6, 7, 8], 0))
  assert.deepEqual([...bgra.data], [3, 2, 1, 4, 7, 6, 5, 8])
})

test('WebGPU texture copies validate format, usage and volume depth', () => {
  Object.assign(globalThis.GPUTextureUsage ||= {}, { COPY_SRC: 1, COPY_DST: 2 })
  const scaled = []
  const copies = []
  const warnings = []
  const warn = console.warn
  console.warn = (message) => warnings.push(message)
  try {
    const backend = Object.create(core.WebGPUBackend.prototype)
    backend.copyTextureScaled = (src, dst) => scaled.push([src, dst])
    backend.device = {
      createCommandEncoder: () => ({
        copyTextureToTexture: (_src, _dst, size) => copies.push(size),
        finish: () => ({}),
      }),
      queue: { submit() {} },
    }
    const texture = (extra) => ({ handle: {}, width: 4, height: 4, format: 'rgba16f', ...extra })
    backend.textures = new Map([
      ['src', texture({ usage: 1 })],
      ['dst', texture({ usage: 2 })],
      ['mip', texture({ usage: 2, mipLevels: 2 })],
      ['other', texture({ usage: 2, format: 'rgba32f' })],
      ['noSrc', texture({ usage: 2 })],
      ['volSrc', texture({ usage: 1, is3D: true, depth: 3 })],
      ['volDst', texture({ usage: 2, is3D: true, depth: 3 })],
      ['volShort', texture({ usage: 2, is3D: true, depth: 2 })],
    ])

    backend.copyTexture('src', 'dst')
    assert.deepEqual(copies, [[4, 4, 1]])
    assert.deepEqual(scaled, [])

    // A mipmapped destination still resamples at matching dimensions.
    backend.copyTexture('src', 'mip')
    // A format change cannot use copyTextureToTexture.
    backend.copyTexture('src', 'other')
    // A destination without COPY_DST cannot receive a direct copy.
    backend.copyTexture('noSrc', 'dst')
    assert.deepEqual(scaled, [['src', 'mip'], ['src', 'other'], ['noSrc', 'dst']])

    // A volume copy keeps its depth.
    backend.copyTexture('volSrc', 'volDst')
    assert.deepEqual(copies.at(-1), [4, 4, 3])

    // Volume depth must match and be a positive integer.
    backend.copyTexture('volSrc', 'volShort')
    assert.equal(scaled.length, 3)
    assert.equal(copies.length, 2)
    assert.equal(warnings.length, 1)
    assert.match(warnings[0], /Incompatible 3D texture copy/)
  } finally {
    console.warn = warn
  }
})

test('tag and category lookups reject identifiers that are not plain strings', () => {
  assert.equal(core.getTagDefinition('color').id, 'color')
  // Inherited prototype keys are not tag definitions.
  for (const tagId of ['__proto__', 'constructor', 'toString', 5, null, {}, ['color']]) {
    assert.equal(core.getTagDefinition(tagId), null, `tag ${String(tagId)}`)
  }

  assert.equal(core.getUniformCategory({ ui: { category: 'noise' } }), 'noise')
  for (const category of ['', 5, null, {}, ['noise']]) {
    assert.equal(core.getUniformCategory({ ui: { category } }), 'general', `category ${String(category)}`)
  }
  assert.equal(core.getUniformCategory(null), 'general')
})

function recordingRenderBackend(textures) {
  const passes = []
  const pipelines = []
  const backend = Object.create(core.WebGPUBackend.prototype)
  backend.textures = new Map(Object.entries(textures))
  backend.context = null
  backend.commandEncoder = {
    beginRenderPass(descriptor) {
      passes.push(descriptor)
      return { setPipeline() {}, setBindGroup() {}, setViewport() {}, draw() {}, end() {} }
    },
  }
  backend.resolveRenderPipeline = (program, options) => {
    pipelines.push(options)
    return { kind: 'render' }
  }
  backend.resolve3DRenderPipeline = (program, options) => {
    pipelines.push(options)
    return { kind: '3d' }
  }
  backend.createBindGroup = () => ({})
  backend.getDepthTexture = () => ({ createView: () => ({}) })
  backend.resolveMeshVertexCount = () => 3
  return { backend, passes, pipelines }
}

test('WebGPU render passes normalize the target format and keep depth when not clearing', () => {
  const { backend, passes, pipelines } = recordingRenderBackend({
    color: { handle: {}, view: {}, width: 64, height: 32, format: 'rgba8' },
    already: { handle: {}, view: {}, width: 16, height: 16, format: 'rgba16float' },
    plain: { handle: {}, view: {}, width: 8, height: 8 },
  })
  const program = {}
  const state = {}
  backend.executeRenderPass({ id: 'p', outputs: { color: 'color' }, drawMode: 'triangle-list' }, program, state)
  // The attachment format resolves through the same table as texture creation.
  assert.equal(pipelines.at(-1).format, 'rgba8unorm')
  // An already-resolved format passes through unchanged and stays valid.
  backend.executeRenderPass({ id: 'p', outputs: { color: 'already' }, drawMode: 'triangle-list' }, program, state)
  assert.equal(pipelines.at(-1).format, 'rgba16float')
  assert.equal(backend.resolveFormat('rgba16float'), 'rgba16float')
  // A texture without a format uses the default rather than an unresolved value.
  backend.executeRenderPass({ id: 'p', outputs: { color: 'plain' }, drawMode: 'triangle-list' }, program, state)
  assert.equal(pipelines.at(-1).format, 'rgba16float')
  assert.equal(backend.resolveFormat(undefined), 'rgba8unorm')

  backend.executeRenderPass(
    { id: 'p', outputs: { color: 'color' }, drawMode: 'triangles', clear: false }, program, state)
  const keptDepth = passes.at(-1)
  assert.equal(keptDepth.colorAttachments[0].loadOp, 'load')
  assert.equal(keptDepth.depthStencilAttachment.depthLoadOp, 'load')

  // A pass without a clear flag clears its depth; clear set to false keeps it.
  backend.executeRenderPass({ id: 'p', outputs: { color: 'color' }, drawMode: 'triangles' }, program, state)
  const clearedDepth = passes.at(-1)
  assert.equal(clearedDepth.colorAttachments[0].loadOp, 'load')
  assert.equal(clearedDepth.depthStencilAttachment.depthLoadOp, 'clear')
})
