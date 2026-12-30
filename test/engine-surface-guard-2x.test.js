import assert from 'node:assert/strict'
import { test } from 'node:test'

// The compiler boots its vendored core lazily and touches DOM globals while
// registering effects; stub just enough of the browser surface to stay offline.
globalThis.HTMLElement ||= class {}
globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
globalThis.window ||= globalThis
globalThis.document ||= {
  body: { appendChild() {} },
  createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
  createElementNS: () => ({ style: {} }),
  head: { appendChild() {} },
}

const { compileProgram } = await import('../src/runtime/engine.js')

// `compileLegacy` is the public seam for handing a finished graph back to the
// caller, so it is also the one place a graph can reach `compileProgram`
// without having been produced by 2.x codegen. Surface names in such a graph are
// unchecked by the AST guard, which only reads the parsed 2.x source.
const LEGACY_PROGRAM = 'search synth\nshaders 1\nnoise().write(o0)\nrender(o0)'

const graphThroughLegacy = (graph) => compileProgram(LEGACY_PROGRAM, { compileLegacy: async () => graph })

const rejectionOf = async (graph) => {
  try {
    await graphThroughLegacy(graph)
    return null
  } catch (error) {
    return error
  }
}

// The graph route ends at `rejectPrototypeSurfaceTargets`, the parsed route at
// `assertSurfaceTargets`; both must reject the same surface names.
const compile = (body) => compileProgram(['search synth, synth3d, points, render', body, 'render(o0)'].join('\n'))

const parsedRejectionOf = async (body) => {
  try {
    await compile(body)
    return null
  } catch (error) {
    return error
  }
}

const textOf = (error) => [
  String(error?.message ?? ''),
  ...(Array.isArray(error?.diagnostics) ? error.diagnostics.map((entry) => String(entry?.message ?? '')) : []),
].join(' | ')

// Derived, not hand-listed: a surface guard that enumerates a fixed subset of
// Object.prototype drifts the moment the runtime gains a member, and every name
// it forgets is a silent misbinding of exactly the kind it exists to stop.
const PROTOTYPE_NAMES = Object.getOwnPropertyNames(Object.prototype)
const PREFIXED = PROTOTYPE_NAMES.map((name) => `global_${name}`)

test('every Object.prototype member is rejected as a textureSpecs key', async () => {
  assert.ok(PROTOTYPE_NAMES.length > 0, 'the runtime must expose Object.prototype members')

  for (const name of PROTOTYPE_NAMES) {
    const error = await rejectionOf({ passes: [], textureSpecs: { [name]: {} } })
    assert.ok(error, `textureSpecs['${name}'] must be rejected`)
    assert.equal(error.code, 'ERR_COMPILATION_FAILED', `textureSpecs['${name}']: wrong code`)
    assert.equal(error.diagnostics[0].code, 'S001', `textureSpecs['${name}']: wrong diagnostic code`)
    assert.ok(textOf(error).includes(name), `textureSpecs['${name}']: message must name the target`)
  }
})

test('every Object.prototype member is rejected as a pass output, bare and global_-prefixed', async () => {
  for (const name of PROTOTYPE_NAMES) {
    for (const target of [name, `global_${name}`]) {
      const error = await rejectionOf({ passes: [{ outputs: { o0: target } }], textureSpecs: {} })
      assert.ok(error, `output '${target}' must be rejected`)
      assert.ok(
        error.diagnostics.some((entry) => entry.message.includes(`'${name}'`)),
        `output '${target}': the diagnostic must name the surface '${name}'`,
      )
    }
  }
  assert.deepEqual(PREFIXED.length, PROTOTYPE_NAMES.length)
})

test('every Object.prototype member is rejected as a pass input', async () => {
  for (const name of PROTOTYPE_NAMES) {
    for (const slot of ['tex3d', 'geo', 'a']) {
      const error = await rejectionOf({ passes: [{ inputs: { [slot]: name } }], textureSpecs: {} })
      assert.ok(error, `inputs.${slot} = '${name}' must be rejected`)
      assert.ok(textOf(error).includes(name), `inputs.${slot} = '${name}': message must name the target`)
    }
  }
})

// The guard is a name check, not a substring check: real surfaces that merely
// look like a prototype member must keep compiling, or the fix trades a
// misbinding for a false rejection.
test('near-miss surface names stay legal', async () => {
  const allowed = ['none', 'vol0', 'vol7', 'geo0', 'geo7', 'o5', 'global_o5', 'toString2', 'mytoString', 'ToLocaleString', 'constructorA']
  const graph = await graphThroughLegacy({
    passes: [{ outputs: Object.fromEntries(allowed.slice(0, 6).map((name, index) => [`o${index}`, name])) }],
    textureSpecs: Object.fromEntries(allowed.map((name) => [name, {}])),
  })
  assert.deepEqual(graph.passes[0].outputs, Object.fromEntries(allowed.slice(0, 6).map((name, index) => [`o${index}`, name])))
  assert.deepEqual(Object.keys(graph.textureSpecs), allowed)
})

// Non-string and empty slot values name no surface at all, so they must pass
// through untouched instead of tripping the name check or being coerced.
test('non-string and empty surface values are ignored, not coerced', async () => {
  const graph = {
    passes: [
      { outputs: { o0: '', o1: null, o2: 42, o3: undefined, o4: {} }, inputs: { tex3d: null, geo: 0 } },
      { outputs: [], inputs: [] },
      { outputs: null, inputs: undefined },
    ],
    textureSpecs: {},
  }
  assert.equal(await rejectionOf(graph), null)
})

// Stripping the `global_` prefix can empty a name. What is left names no
// surface, so it is dropped like the empty string rather than looked up.
test('a bare global_ prefix names no surface and is ignored', async () => {
  assert.equal(await rejectionOf({
    passes: [{ outputs: { o0: 'global_' }, inputs: { tex3d: 'global_' } }],
    textureSpecs: { global_: {} },
  }), null)
})

// `passes` and `textureSpecs` arrive from a legacy compiler, so a non-array or
// non-object container must be walked without throwing; only names are checked.
test('malformed graph containers do not crash the guard', async () => {
  for (const graph of [
    { passes: 'x', textureSpecs: {} },
    { passes: null, textureSpecs: {} },
    { passes: [], textureSpecs: null },
    { passes: [], textureSpecs: [] },
    { passes: [[], {}], textureSpecs: {} },
  ]) {
    assert.equal(await rejectionOf(graph), null, `${JSON.stringify(graph)} must pass through`)
  }
})

// `prototype` is not an own member of Object.prototype, so a derived set only
// catches it if it is added back deliberately. It still has to be rejected: a
// surface of that name shadows a constructor field.
test('prototype is rejected on both the graph and the parsed route', async () => {
  for (const target of ['prototype', 'global_prototype']) {
    const error = await rejectionOf({ passes: [{ outputs: { o0: target } }], textureSpecs: {} })
    assert.ok(error, `output '${target}' must be rejected`)
    assert.equal(error.diagnostics[0].code, 'S001')
    assert.ok(textOf(error).includes("'prototype'"), `output '${target}': message must name the prototype surface`)
  }
  const spec = await rejectionOf({ passes: [], textureSpecs: { prototype: {} } })
  assert.ok(spec, 'a prototype textureSpec must be rejected')
  assert.ok(textOf(spec).includes("'prototype'"))

  const parsed = await parsedRejectionOf('noise3d(volumeSize: x16).write3d(vol0, prototype).write(o1)')
  assert.ok(parsed, 'write3d(vol0, prototype) must be rejected')
  assert.equal(parsed.diagnostics[0].code, 'S001')
  assert.match(textOf(parsed), /geometry slot/)
})

// One finding per offending name even when it appears in several slots, and
// every distinct offender is reported so a fix cannot hide behind the first.
test('offenders are deduplicated by name and all are reported', async () => {
  const name = PROTOTYPE_NAMES[PROTOTYPE_NAMES.length - 1]
  const repeated = await rejectionOf({
    passes: [{ outputs: { o0: `global_${name}`, o1: name } }, { inputs: { tex3d: name } }],
    textureSpecs: { [name]: {} },
  })
  assert.ok(repeated, `repeated '${name}' must be rejected`)
  const messages = repeated.diagnostics.map((entry) => entry.message)
  assert.equal(messages.filter((message) => message.includes(`'${name}'`)).length, 1, 'one name is one finding')

  const distinct = await rejectionOf({
    passes: [{ outputs: { o0: PROTOTYPE_NAMES[0] } }, { inputs: { tex3d: PROTOTYPE_NAMES[1] } }],
    textureSpecs: { [PROTOTYPE_NAMES[2]]: {} },
  })
  assert.ok(distinct, 'distinct offenders must be rejected')
  assert.equal(distinct.diagnostics.length, 3)
})

// `graph.renderSurface` is read by the core as `writeSurfaces[renderSurface]`,
// the same lookup an output id takes, so a prototype member is the same silent
// misbinding there. It is a top-level field, not a pass slot, and was the hole
// the pass/textureSpec walk left open.
test('every Object.prototype member is rejected as graph.renderSurface', async () => {
  for (const name of PROTOTYPE_NAMES) {
    for (const target of [name, `global_${name}`]) {
      const error = await rejectionOf({ passes: [], renderSurface: target, textureSpecs: {} })
      assert.ok(error, `renderSurface '${target}' must be rejected`)
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      assert.ok(
        error.diagnostics.some((entry) => entry.message.includes(`'${name}'`)),
        `renderSurface '${target}': the diagnostic must name '${name}'`,
      )
    }
  }
})

// Storage textures are resolved against the write surfaces too, so their ids
// carry the same risk as outputs. The binding key is not a surface: the core
// looks it up as `storageTextures[binding.name]` and only the value names a
// texture, so a prototype-named binding with a real texture id must still pass.
test('Object.prototype ids are rejected in pass.storageTextures, keys are not', async () => {
  for (const name of PROTOTYPE_NAMES) {
    const error = await rejectionOf({ passes: [{ storageTextures: { tex: name } }], textureSpecs: {} })
    assert.ok(error, `storageTextures id '${name}' must be rejected`)
    assert.equal(error.diagnostics[0].code, 'S001')
    assert.ok(textOf(error).includes(`'${name}'`), `storageTextures id '${name}': message must name it`)
  }
  const boundToPrototypeName = await rejectionOf({
    passes: [{ storageTextures: { toString: 'tex_a', __proto__safe: 'o1' } }],
    textureSpecs: {},
  })
  assert.equal(boundToPrototypeName, null, 'a binding key is not a surface target')
})

// Accepted values in the two newly walked fields must come back untouched,
// including `null`, which names no target.
test('renderSurface and storageTextures values pass through when legal', async () => {
  const graph = {
    passes: [{ storageTextures: { tex: 'global_o1' } }],
    renderSurface: 'o0',
    textureSpecs: {},
  }
  assert.equal(await rejectionOf(graph), null)
  const empty = await rejectionOf({ passes: [], renderSurface: null, textureSpecs: {} })
  assert.equal(empty, null, 'a null renderSurface names no surface')
})

test('the guard leaves an accepted graph unreferenced-and-identical', async () => {
  const graph = { passes: [{ outputs: { o0: 'global_o1' }, inputs: { tex3d: 'vol0' } }], textureSpecs: { vol0: { width: 8 } } }
  const snapshot = JSON.stringify(graph)
  const returned = await graphThroughLegacy(graph)
  assert.deepEqual(returned, graph)
  assert.equal(JSON.stringify(graph), snapshot, 'the guard must not mutate the graph it inspects')
})

// The 3d slots accept bare identifiers, so the same names reach the parser
// route. They must be rejected there with a slot-labelled diagnostic rather
// than only by the graph check that runs after codegen.
test('prototype names in 3d slots are rejected with a slot-labelled S001', async () => {
  for (const name of PROTOTYPE_NAMES) {
    for (const slot of ['tex3d', 'geo']) {
      const body = slot === 'tex3d'
        ? `search synth, synth3d, render\nnoise3d(volumeSize: x16).write3d(${name}, geo0).write(o1)\nread3d(vol0, geo0).render3d().write(o2)\nrender(o2)`
        : `search synth, synth3d, render\nnoise3d(volumeSize: x16).write3d(vol0, ${name}).write(o1)\nrender(o1)`
      let error = null
      try {
        await compileProgram(body)
      } catch (thrown) {
        error = thrown
      }
      assert.ok(error, `${slot} slot '${name}' must be rejected`)
      assert.equal(error.code, 'ERR_COMPILATION_FAILED')
      assert.equal(error.diagnostics[0].code, 'S001')
      assert.match(error.diagnostics[0].message, slot === 'tex3d' ? /volume slot/ : /geometry slot/)
      assert.ok(error.diagnostics[0].message.includes(`'${name}'`), `the diagnostic must name '${name}'`)
    }
  }
})
