import assert from 'node:assert/strict'
import { test } from 'node:test'

// Same shipped-browser-globals shim the other 2.x runtime tests install before
// pulling in the engine (the module registers UI elements at import time).
globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis
globalThis.document ||= {
  body: { appendChild() {} },
  createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
  createElementNS: () => ({ style: {} }),
  head: { appendChild() {} },
}

const { Pipeline, WebGL2Backend, WebGPUBackend } = await import(
  '../vendor-cache/noisemaker-shaders-core.esm.js'
)

const glsl = WebGL2Backend.prototype
const wgsl = WebGPUBackend.prototype

// --- GLSL preflight over lone-CR line endings ------------------------------

function preflightWith(programSource) {
  const pipeline = Object.create(Pipeline.prototype)
  pipeline.backend = { capabilities: {} }
  pipeline.graph = {
    passes: [{ name: 'main', program: 'p', outputs: { color: 'out' } }],
    textures: { out: { format: 'rgba16f' } },
  }
  pipeline.getCapabilities = () => ({})
  pipeline.resolveProgramSpec = () => programSource
  return pipeline.preflight()
}

test('preflight reads a lone-CR GLSL source as GLSL on both backends', () => {
  const source = '// comment\r#version 300 es\rprecision highp float;\rvoid main() {}\r'
  const result = preflightWith({ glsl: source, wgsl: 'diagnostic only, not GLSL:\r' })
  assert.equal(result.backends.webgl2.authorable, true, JSON.stringify(result.backends.webgl2))
  assert.deepEqual(result.backends.webgl2.reasons, [])
  // CRLF and LF forms must agree with the CR form.
  for (const eol of ['\r\n', '\n']) {
    const variant = source.replace(/\r/g, eol)
    const other = preflightWith({ glsl: variant, wgsl: 'diagnostic only, not GLSL:\r' })
    assert.equal(other.backends.webgl2.authorable, true, `${JSON.stringify(eol)}: not authorable`)
  }
})

test('a CR-terminated line comment hides a trailing main() from preflight', () => {
  // The comment runs to the CR; a scanner that only stops at LF swallows the
  // rest of the source and then reports "no GLSL source".
  const source = '// void main() {\rprecision highp float;\r'
  // `source` (not `glsl`): a lone `glsl` key is trusted without inspection.
  const result = preflightWith({ source })
  assert.equal(result.backends.webgl2.authorable, false)
})

// --- GLSL version-directive stripping over CR line endings -----------------

test('injectDefines removes every #version after a CR-only comment', () => {
  for (const [label, source] of [
    ['lone CR', '// c\r#version 300 es\rvoid main() {}\r'],
    ['CRLF', '// c\r\n#version 300 es\r\nvoid main() {}\r\n'],
    ['LF', '// c\n#version 300 es\nvoid main() {}\n'],
    ['after block comment', '/* c */#version 300 es\nvoid main() {}\n'],
  ]) {
    const out = glsl.injectDefines.call({}, source, { FOO: 1 })
    const versions = out.match(/#version/g) || []
    assert.equal(versions.length, 1, `${label}: ${JSON.stringify(out)}`)
    assert.ok(out.startsWith('#version 300 es\n'), `${label}: ${JSON.stringify(out)}`)
    assert.ok(out.includes('#define FOO 1'), `${label}: defines lost`)
    assert.ok(out.includes('void main() {}'), `${label}: body lost`)
  }
})

test('injectDefines keeps a CR-only body byte-identical apart from the header', () => {
  const body = '// c\r#version 300 es\rvoid main() {}\r'
  const out = glsl.injectDefines.call({}, body, {})
  assert.ok(out.endsWith('// c\r\rvoid main() {}\r'), JSON.stringify(out))
})

// --- stripWGSLComments keeps CRs (and therefore offsets) -------------------

test('stripWGSLComments blanks a CR-only line comment without dropping CRs', () => {
  const source = '// lead\rconst a: f32 = 1.0;\r'
  const stripped = wgsl.stripWGSLComments.call({}, source)
  assert.equal(stripped.length, source.length)
  assert.equal((stripped.match(/\r/g) || []).length, 2)
  assert.ok(stripped.endsWith('const a: f32 = 1.0;\r'), JSON.stringify(stripped))
  assert.equal(stripped.indexOf('const'), source.indexOf('const'))
})

test('stripWGSLComments preserves CRs inside a /* */ block comment', () => {
  // Three lone CRs inside the block comment, two after it. A `[^\n]+` scrub
  // rewrites every non-LF run, so the three inner CRs collapse and the total
  // drops to 2; the pinned core keeps all 5 and every later offset.
  const source = '/* a\rb\rc\rd */\r@fragment fn fs() {}\r'
  const stripped = wgsl.stripWGSLComments.call({}, source)
  assert.equal((source.match(/\r/g) || []).length, 5)
  assert.equal(stripped.length, source.length, JSON.stringify(stripped))
  assert.equal((stripped.match(/\r/g) || []).length, 5, JSON.stringify(stripped))
  // Offsets after the comment must not shift on either EOL style.
  assert.equal(stripped.indexOf('@fragment'), source.indexOf('@fragment'))
  const crlf = source.replace(/\r/g, '\r\n')
  const strippedCrlf = wgsl.stripWGSLComments.call({}, crlf)
  assert.equal(strippedCrlf.length, crlf.length)
  assert.equal(strippedCrlf.indexOf('@fragment'), crlf.indexOf('@fragment'))
  assert.equal(wgsl.stripWGSLComments.call({}, '/*\n * x\n */fn f(){}').indexOf('fn'),
    '/*\n * x\n */fn f(){}'.indexOf('fn'))
})

// The reported probe: three lone CRs inside one block comment, two after it.
// A `[^\n]+` scrub rewrites every non-LF run, so the three inner CRs collapse
// into a shorter run and every later offset shifts. Pin the CR positions
// themselves, not just their count, so a shift cannot pass as a drop.
test('stripWGSLComments keeps each CR of a CR-only block comment in place', () => {
  const source = '/*\ra\rb\r*/\rlet x = 1;\r'
  const crIndexes = (text) => [...text].flatMap((ch, i) => (ch === '\r' ? [i] : []))
  assert.deepEqual(crIndexes(source), [2, 4, 6, 9, 20])
  const stripped = wgsl.stripWGSLComments.call({}, source)

  assert.equal(stripped.length, source.length, JSON.stringify(stripped))
  assert.deepEqual(crIndexes(stripped), crIndexes(source), JSON.stringify(stripped))
  assert.equal(stripped.indexOf('let'), source.indexOf('let'))
  assert.ok(!stripped.includes('\ra'), `comment letter survived: ${JSON.stringify(stripped)}`)
  assert.ok(stripped.endsWith('\rlet x = 1;\r'), JSON.stringify(stripped))
})

// A module-scope directive stays above the injected defines for every line
// terminator. The leading-trivia scan used to end a // comment at LF only, so a
// CR-only header read as one long comment and the defines landed above
// `enable f16;` instead of below it.
test('injectDefines places defines below a module-scope enable for CR and CRLF too', () => {
  for (const [name, eol] of [['LF', '\n'], ['CRLF', '\r\n'], ['CR', '\r']]) {
    const source = `// c${eol}enable f16;${eol}fn fs(){}${eol}`
    const out = wgsl.injectDefines.call({}, source, { D: 1 })
    const directive = out.indexOf('enable f16;')
    const injected = out.indexOf('const D: i32 = 1;')

    assert.equal(out.split('enable f16;').length - 1, 1, `${name}: directive duplicated or lost: ${JSON.stringify(out)}`)
    assert.ok(directive >= 0, `${name}: directive dropped: ${JSON.stringify(out)}`)
    assert.ok(injected > directive, `${name}: defines injected above the directive: ${JSON.stringify(out)}`)
    assert.ok(out.startsWith('// c'), `${name}: leading comment reordered: ${JSON.stringify(out)}`)
    assert.ok(out.indexOf('fn fs(){}') > injected, `${name}: body moved above the defines: ${JSON.stringify(out)}`)
  }
})

// --- Explicit uniform component ordering ----------------------------------

test('packed uniform layout orders fields by slot then component', () => {
  const backend = Object.create(wgsl)
  const source = [
    'let first = uniforms.data[0].zw;',
    'let second = uniforms.data[0].xy;',
    'let third = uniforms.data[1].y;',
  ].join('\n')
  const layout = backend.parsePackedUniformLayout(source)
  assert.deepEqual(layout, [
    { name: 'second', slot: 0, components: 'xy' },
    { name: 'first', slot: 0, components: 'zw' },
    { name: 'third', slot: 1, components: 'y' },
  ])

  // Byte order follows that explicit ordering, not the source's declaration order.
  const packed = backend.packUniformsWithLayout(
    { first: [1, 2], second: [3, 4], third: 5 },
    layout,
  )
  // 'third' is component y of slot 1, so it lands at byte 20 (float index 5)
  // and float index 4 stays zero.
  const view = new Float32Array(packed.buffer, packed.byteOffset, packed.byteLength / 4)
  assert.deepEqual(Array.from(view.slice(0, 6)), [3, 4, 1, 2, 0, 5])

  // Named-struct layouts keep declared field order, ignoring padding entries.
  // Only comment-annotated vector fields expand into per-component names, so
  // that documented form is the one pinned here.
  const named = backend.parseNamedStructLayout([
    'struct SampleParams {',
    '  dims : vec4<f32>, // (bias, scale, channels, sampleRate)',
    '  pad0 : vec4<f32>, // (unused, _)',
    '  settings : vec2<f32>, // (octaves, gain)',
    '}',
  ].join('\n'))
  assert.deepEqual(named, [
    { name: 'bias', slot: 0, components: 'x' },
    { name: 'scale', slot: 0, components: 'y' },
    { name: 'channels', slot: 0, components: 'z' },
    { name: 'sampleRate', slot: 0, components: 'w' },
    { name: 'octaves', slot: 2, components: 'x' },
    { name: 'gain', slot: 2, components: 'y' },
  ])

  // A layout is stable under normalization (cache keys depend on it). The
  // normalizer is a WebGL2Backend member, so it is reached through the GL
  // prototype rather than the WebGPU one that owns the packed-layout parser.
  const normalized = glsl.normalizePackedUniformLayout.call(backend, layout)
  assert.deepEqual(normalized, layout)
})
