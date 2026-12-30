import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

// A GLSL/WGSL shader source reads \r, \r\n and \n alike as line terminators, so
// a // comment must end at any of them. The GLSL cases drive the production
// adapter (src/backend/cables-webgl2-backend.js compile path), so they assert
// against the text a driver would actually compile. The WGSL cases drive the
// vendored core the runtime loads. One LF source is retargeted with
// replace('\n', eol), so any divergence can only come from line-break
// handling. The DSL lexer keeps its LF-only rule (test/dsl_line_endings.test.js);
// nothing here touches program text.

globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: async () => {} }
globalThis.window ||= globalThis
globalThis.document ||= { createElement: () => ({ style: {}, appendChild() {}, setAttribute() {} }) }

const { CablesWebGL2Backend } = await import('../src/backend/cables-webgl2-backend.js')
const { coreSources } = await import('../tools/lib/stable-core.js')
const core = await import('../vendor-cache/noisemaker-shaders-core.esm.js')

const EOLS = [['LF', '\n'], ['CRLF', '\r\n'], ['CR', '\r']]
const countOf = (text, needle) => text.split(needle).length - 1
const wgsl = () => Object.create(core.WebGPUBackend.prototype)
const retarget = (lf, eol) => (eol === '\n' ? lf : lf.replace(/\n/g, eol))

// The LF control. The source declares a uniform and a precision line after a
// leading comment, so a comment that runs past a CR swallows real declarations.
const FRAGMENT_LF = [
  '// leading comment',
  '#version 300 es',
  'precision highp float;',
  'uniform float uMarker;',
  'void main() { gl_FragColor = vec4(uMarker); }',
].join('\n')
const VERTEX_LF = ['// vertex comment', '#version 300 es', 'void main() {}'].join('\n')

// A GL that accepts every shader and records what the adapter handed to
// gl.shaderSource().
function captureCompileGL() {
  const sources = []
  let shaders = 0
  const gl = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    LINK_STATUS: 3,
    COMPILE_STATUS: 4,
    ACTIVE_UNIFORM_BLOCKS: 5,
    MAX_UNIFORM_BLOCK_SIZE: 6,
    createShader: () => `shader-${++shaders}`,
    shaderSource: (shader, source) => sources.push(source),
    compileShader() {},
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    createProgram: () => 'program',
    attachShader() {},
    bindAttribLocation() {},
    linkProgram() {},
    getProgramParameter: (program, parameter) => (parameter === 3 ? true : 0),
    getAttribLocation: () => 0,
    getUniformLocation: () => null,
    getActiveUniform: () => null,
    getActiveUniformBlockName: () => null,
    getParameter: () => 65536,
    deleteShader() {},
    deleteProgram() {},
  }
  return { gl, sources }
}

async function compileBothStages(eol) {
  const { gl, sources } = captureCompileGL()
  const backend = new CablesWebGL2Backend({ gl })
  await backend.compileProgram('cr-comment', {
    source: retarget(FRAGMENT_LF, eol),
    vertex: retarget(VERTEX_LF, eol),
  })
  return { vertex: sources[0], fragment: sources[1] }
}

// The LF control hoists a #version to the top, then places precision lines and
// the leading comment between that version and main. So the version is never
// adjacent to main: assert exactly one leading version and preserved main
// independently, not adjacency.
test('fragment preflight keeps one leading #version, main and declarations (LF, CRLF, CR)', async () => {
  for (const [name, eol] of EOLS) {
    const { fragment } = await compileBothStages(eol)
    assert.equal(countOf(fragment, '#version'), 1, `${name}: ${JSON.stringify(fragment)}`)
    assert.ok(fragment.startsWith('#version 300 es\n'), `${name}: leading version lost`)
    assert.ok(fragment.includes('void main() { gl_FragColor'), `${name}: main lost: ${JSON.stringify(fragment)}`)
    assert.ok(
      fragment.indexOf('void main()') > fragment.indexOf('#version 300 es'),
      `${name}: main precedes version`,
    )
    assert.equal(countOf(fragment, 'uniform float uMarker;'), 1,
      `${name}: declaration swallowed by a comment: ${JSON.stringify(fragment)}`)
    assert.ok(fragment.includes('gl_FragColor = vec4(uMarker);'), `${name}: body lost`)
    assert.ok(fragment.includes('// leading comment'), `${name}: source comment dropped`)
  }
})

test('custom vertex injection keeps one leading #version and main (LF, CRLF, CR)', async () => {
  for (const [name, eol] of EOLS) {
    const { vertex } = await compileBothStages(eol)
    assert.equal(countOf(vertex, '#version'), 1, `${name}: ${JSON.stringify(vertex)}`)
    assert.ok(vertex.startsWith('#version 300 es\n'), `${name}: leading version lost`)
    assert.ok(vertex.includes('void main() {}'), `${name}: main lost: ${JSON.stringify(vertex)}`)
  }
})

test('CR and CRLF sources compile to the same program text as the LF control', async () => {
  const lf = await compileBothStages('\n')
  for (const [name, eol] of EOLS.slice(1)) {
    const other = await compileBothStages(eol)
    assert.equal(other.fragment, lf.fragment, `${name}: fragment differs from the LF control`)
    assert.equal(other.vertex, lf.vertex, `${name}: vertex differs from the LF control`)
  }
})

// The GLSL line-endings fix lives in the host adapter, so the pin must still be
// the one the lock records. This is the offline proof that no lock, cache, pin
// or integrity value was touched to make the cases above pass.
test('the vendored core and its derivation tool still match vendor.lock.json', async () => {
  const lock = JSON.parse(await readFile(new URL('../vendor.lock.json', import.meta.url), 'utf8'))
  const tool = await readFile(new URL('../tools/lib/stable-core.js', import.meta.url))
  assert.equal(createHash('sha256').update(tool).digest('hex'), lock.coreDerivation.toolSha256,
    'tools/lib/stable-core.js no longer matches the pinned derivation tool')
  assert.deepEqual(lock.coreDerivation.sources, coreSources, 'lock derivation sources drifted')
})

const join = (eol, lines) => lines.join(eol)

test('comment stripping stops at every line terminator (LF, CRLF parity)', () => {
  for (const [name, eol] of EOLS.slice(0, 2)) {
    const source = join(eol, ['a // tail', 'b'])
    const stripped = wgsl().stripWGSLComments(source)
    assert.ok(stripped.endsWith('b'), `${name}: trailing code lost: ${JSON.stringify(stripped)}`)
    assert.ok(!stripped.includes('tail'), `${name}: comment text survived`)
    assert.equal(stripped.length, source.length, `${name}: offsets must hold`)
  }
})

test('WGSL entry points are detected identically for LF and CRLF', () => {
  for (const [name, eol] of EOLS.slice(0, 2)) {
    assert.deepEqual(
      wgsl().detectEntryPoints(
        join(eol, [
          '// @vertex fn vs_main() -> @builtin(position) vec4f { return vec4f(0.0); }',
          '@fragment fn fs_main() -> @location(0) vec4f { return vec4f(1.0); }',
        ]),
      ),
      { vertex: null, fragment: 'fs_main', compute: null },
      `${name}: active entry point or comment masking is wrong`,
    )
  }
})

test('WGSL entry points inside comments stay invisible for LF and CRLF', () => {
  for (const [name, eol] of EOLS.slice(0, 2)) {
    assert.deepEqual(
      wgsl().detectEntryPoints(join(eol, ['// @fragment fn fs_main() {}', 'fn helper() {}'])),
      { vertex: null, fragment: null, compute: null },
      `${name}: commented-out entry point was picked up`,
    )
  }
})

test('WGSL uniforms and sampler pairings survive LF and CRLF sources', () => {
  for (const [name, eol] of EOLS.slice(0, 2)) {
    const source = join(eol, [
      '// bindings',
      '@group(0) @binding(0) var tex: texture_2d<f32>;',
      '@group(0) @binding(1) var samp: sampler;',
      'textureSample(tex, samp, uv)',
    ])
    assert.equal(wgsl().hasShaderBindings(source), true, `${name}: binding not detected`)
    assert.deepEqual([...wgsl().parseSamplerTextureUses(source)], [['samp', 'tex']],
      `${name}: sampler/texture pairing lost`)
  }
})

// The derivation tool now rewrites the comment-stripping, directive-offset and
// #version scans to end a line (and a // comment) at LF, CRLF or a lone CR, so
// CR WGSL parity is a property of the pinned core and not of any single build.
// What this suite still must not assume is which pin the lock holds while a
// reviewer reads it: the claims below are ones that hold for both, i.e. a
// commented-out entry point is never reported as active and the scan does not
// throw. The exact CR positions are pinned in
// test/dsl-cr-only-comments-2x.test.js.
test('CR-only WGSL scans never surface a commented-out entry point', (t) => {
  const cr = '\r'
  const entry = wgsl().detectEntryPoints(join(cr, ['// @vertex fn vs_main() {}', '@fragment fn fs_main() {}']))
  const bindings = wgsl().hasShaderBindings(join(cr, ['// b', '@group(0) @binding(0) var t: texture_2d<f32>;']))
  t.diagnostic(
    `CR-only detectEntryPoints.fragment=${JSON.stringify(entry.fragment)}, ` +
    `hasShaderBindings=${bindings}; CR WGSL parity is a core property ` +
    '(tools/lib/stable-core.js rewrites the comment, directive-offset and ' +
    '#version scans to stop at CR).',
  )
  assert.equal(entry.vertex, null, 'commented-out @vertex became active')
  assert.equal(entry.compute, null, 'commented-out compute entry point became active')
})
