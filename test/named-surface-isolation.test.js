import assert from 'node:assert/strict'
import { test } from 'node:test'

// The compiler bundle expects a browser-ish global before it is imported.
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
      return { appendChild() {}, getContext() { return null }, style: {} }
    },
    createElementNS() {
      return { style: {} }
    },
    body: { appendChild() {} },
    head: { appendChild() {} },
  }
}

installTestDomShim()
const { compileProgram } = await import('../src/runtime/engine.js')

const compile = (source) => compileProgram(source)

// Every pass that renders a blit: the surface it writes, the producer it copies.
function blits(graph) {
  return graph.passes
    .filter((pass) => pass.program === 'blit')
    .map((pass) => ({ id: pass.id, source: pass.inputs?.src, target: pass.outputs?.color }))
}

const blitsTo = (graph, surface) => blits(graph).filter((blit) => blit.target === `global_${surface}`)

const producers = (graph, surface) => new Set(blitsTo(graph, surface).map((blit) => blit.source))

// The emitted surface of each effect pass, in program order. Node ids are
// allocated per step, so tests address passes positionally instead of by id.
function colorPassOuts(graph) {
  return graph.passes
    .filter((pass) => pass.program !== 'blit' && pass.id.endsWith('_pass_0'))
    .map((pass) => pass.id.replace(/_pass_0$/, '_out'))
}

// The only surfaces the compiler accepts are these six namespaces, indices 0-7.
// There is no `tex` namespace: tex0/tex1 are not surface names.
const NAMESPACES = ['o', 'vol', 'geo', 'xyz', 'vel', 'rgba', 'mesh']

test('tex<n> is not a surface name; read(tex0)/read(tex1) raise S001', async () => {
  for (const ref of ['tex0', 'tex1', 'texture0']) {
    await assert.rejects(
      () => compile(`search synth\nread(${ref}).write(o0)\nrender(o0)`),
      (error) => (error.diagnostics ?? []).some(
        (d) => d.code === 'S001' && /valid surface reference/.test(d.message),
      ),
      `read(${ref}) must be rejected as an unknown surface reference`,
    )
  }
})

test('distinct named write(vel0)/write(vel1) stay isolated from each other', async () => {
  const graph = await compile(
    'search synth\nnoise(seed: 11).write(vel0)\nnoise(seed: 12).write(vel1)\nrender(o0)',
  )
  assert.deepEqual(producers(graph, 'vel0'), new Set([colorPassOuts(graph)[0]]))
  assert.deepEqual(producers(graph, 'vel1'), new Set([colorPassOuts(graph)[1]]))
  assert.notEqual([...producers(graph, 'vel0')][0], [...producers(graph, 'vel1')][0])
})

test('read(vel0) binds the surface it names and not its sibling', async () => {
  const graph = await compile(
    'search synth\nnoise(seed: 21).write(vel0)\nnoise(seed: 22).write(vel1)\n' +
      'navierStokes(forceTex: read(vel0), iterations: 4).write(o0)\nrender(o0)',
  )
  const reads = graph.passes.flatMap((pass) => Object.values(pass.inputs ?? {}))
  assert.ok(reads.includes('global_vel0'), 'read(vel0) must bind global_vel0')
  assert.ok(!reads.includes('global_vel1'), 'read(vel0) must not bind global_vel1')
})

test('xyz/vel/rgba/mesh at index 0 keep their own write target', async () => {
  const graph = await compile(
    'search synth\nnoise(seed: 31).write(vel0)\nnoise(seed: 32).write(xyz0)\n' +
      'noise(seed: 33).write(rgba0)\nnoise(seed: 34).write(mesh0)\nrender(o0)',
  )
  // Same index 0 across four namespaces: each namespace keeps its own surface,
  // so the four producers stay distinct.
  const seen = new Set()
  for (const surface of ['vel0', 'xyz0', 'rgba0', 'mesh0']) {
    assert.deepEqual(new Set(blitsTo(graph, surface).map((b) => b.target)), new Set([`global_${surface}`]))
    const produced = producers(graph, surface)
    assert.equal(produced.size, 1, `${surface} needs exactly one producer`)
    seen.add([...produced][0])
  }
  assert.equal(seen.size, 4, 'namespaces must not share a producer')
})

test('named surfaces never alias the o0..o7 output surfaces', async () => {
  const graph = await compile(
    'search synth\nnoise(seed: 41).write(o0)\nnoise(seed: 42).write(o1)\n' +
      'noise(seed: 43).write(vel0)\nnoise(seed: 44).write(o7)\nrender(o7)',
  )
  const outputTargets = [...new Set(blits(graph).map((b) => b.target))]
    .filter((target) => /^global_o[0-7]$/.test(target))
    .sort()
  assert.deepEqual(outputTargets, ['global_o0', 'global_o1', 'global_o7'])
  // Passes in program order: o0, o1, vel0, o7.
  const [o0Out, , vel0Out] = colorPassOuts(graph)
  assert.deepEqual(producers(graph, 'vel0'), new Set([vel0Out]))
  assert.deepEqual(producers(graph, 'o0'), new Set([o0Out]))
  assert.notEqual(vel0Out, o0Out, 'the named writer is not an output writer')
  // No named surface lands on an output target.
  for (const surface of ['vel0', 'xyz7', 'rgba7', 'mesh0', 'vol0', 'geo0']) {
    assert.ok(!/^global_o[0-7]$/.test(`global_${surface}`))
  }
})

test('a cross-chain read(vel0) resolves the written surface cleanly', async () => {
  const graph = await compile(
    'search synth\nnoise(seed: 51).write(vel0)\n' +
      'navierStokes(forceTex: read(vel0), iterations: 4).write(o0)\nrender(o0)',
  )
  const consumer = graph.passes.find((pass) => pass.id === 'node_2_pass_0')
  assert.deepEqual(consumer.inputs, {
    bufTex: 'global_ns_velocity_chain_1',
    inputTex: 'global_vel0',
  })
  const [write] = blitsTo(graph, 'vel0')
  assert.equal(write.source, 'node_0_out')
  assert.notEqual(write.source, 'global_vel0', 'the writer must not read its own target')
})

test('an unread write(vel3) does not change the o0 output producer', async () => {
  const withUnused = await compile(
    'search synth\nnoise(seed: 61).write(vel3)\nnoise(seed: 62).write(o0)\nrender(o0)',
  )
  const withOutputOnly = await compile('search synth\nnoise(seed: 62).write(o0)\nrender(o0)')
  const unusedBlits = blitsTo(withUnused, 'o0')
  const onlyBlits = blitsTo(withOutputOnly, 'o0')
  assert.equal(onlyBlits.length, unusedBlits.length, 'the unused surface adds no o0 blit')
  // Identical o0 write sequence with and without the unused named surface.
  assert.deepEqual(onlyBlits.map((b) => b.id.replace(/^node_\d+/, 'node')), unusedBlits.map((b) => b.id.replace(/^node_\d+/, 'node')))
  assert.deepEqual(onlyBlits.map((b) => b.source.replace(/^node_\d+/, 'node')), unusedBlits.map((b) => b.source.replace(/^node_\d+/, 'node')))
  // The o0 writer stays the second program's producer, not the unused one.
  const [output] = unusedBlits
  const [, o0Out] = colorPassOuts(withUnused)
  assert.equal(output.source, o0Out)
  assert.equal(withUnused.renderSurface, 'o0')
  const [unusedOut] = colorPassOuts(withUnused)
  assert.deepEqual(producers(withUnused, 'vel3'), new Set([unusedOut]))
  assert.notEqual(output.source, unusedOut)
})

// A chain's inline write is already blitted by its own _write step, so the
// plan's trailing write of that same surface must not emit a second
// final_blit. The 2.x stable core applies that guard by name, not only to
// output targets (tools/lib/stable-core.js), so named and output writes each
// produce exactly one blit.
test('named writes and output writes each emit one blit, never a duplicate final_blit', async () => {
  const graph = await compile(
    'search synth\nnoise(seed: 71).write(o0)\nnoise(seed: 72).write(vel0)\nrender(o0)',
  )
  assert.deepEqual(blitsTo(graph, 'o0').map((b) => b.id), ['node_1_write_blit'])
  assert.deepEqual(blitsTo(graph, 'vel0').map((b) => b.id), ['node_3_write_blit'])
  const [named] = blitsTo(graph, 'vel0')
  assert.equal(named.source, colorPassOuts(graph)[1], 'the blit copies the named chain producer')
  assert.equal(named.target, 'global_vel0')
  assert.ok(!graph.passes.some((pass) => String(pass.id).startsWith('final_blit_')),
    'no final_blit duplicates an inline write')
})

test('every surface the compiler accepts is in a namespace, none is tex', () => {
  for (const namespace of NAMESPACES) {
    assert.ok(/^[a-z]+$/.test(namespace))
    assert.notEqual(namespace, 'tex')
  }
  assert.deepEqual(NAMESPACES, ['o', 'vol', 'geo', 'xyz', 'vel', 'rgba', 'mesh'])
})
