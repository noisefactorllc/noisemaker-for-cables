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

const compile = (body) => compileProgram(['search synth, synth3d, points, render', body, 'render(o0)'].join('\n'))

// Surface targets are validated by name, so a program that names an
// Object.prototype member must fail on its own target and never fall through to
// an inherited property or bind a surface called `global___proto__`.
const PROTOTYPE_KEYS = ['__proto__', 'constructor', 'toString', 'valueOf']

const rejectionOf = async (body) => {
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

const surfaceNames = (compiled) => compiled.passes
  .flatMap((pass) => Object.values(pass?.outputs ?? {}))
  .filter((value) => typeof value === 'string')

const WRITE_VOL = 'noise3d(volumeSize: x16).write3d(vol0, geo0)'

test('o-surface targets stay inside o0-o7 and out of Object.prototype', async () => {
  const outOfRange = await rejectionOf('noise(seed: 1).write(o8)')
  assert.ok(outOfRange, 'o8 must be rejected')
  assert.match(textOf(outOfRange), /out of range; expected o0-o7/)

  for (const key of PROTOTYPE_KEYS) {
    const write = await rejectionOf(`noise(seed: 1).write(${key})`)
    assert.ok(write, `write(${key}) must be rejected`)
    assert.match(textOf(write), /write\(\) requires an explicit surface reference/)

    const render = await rejectionOf(`noise(seed: 1).write(o1)\nrender(${key})`)
    assert.ok(render, `render(${key}) must be rejected`)
    assert.match(textOf(render), /Expected output reference in render\(\)/)

    const read = await rejectionOf(`read(${key}).write(o1)`)
    assert.ok(read, `read(${key}) must be rejected`)
    assert.match(textOf(read), /read\(\) requires a valid surface reference/)
  }
})

test('write3d rejects prototype keys in either slot instead of misbinding', async () => {
  for (const key of PROTOTYPE_KEYS) {
    const volumeSlot = await rejectionOf(`noise3d(volumeSize: x16).write3d(${key}, geo0)`)
    assert.ok(volumeSlot, `write3d(${key}, geo0) must be rejected`)
    assert.match(textOf(volumeSlot), /Surface target .* volume slot/)

    const geoSorrow = await rejectionOf(`noise3d(volumeSize: x16).write3d(vol0, ${key})`)
    assert.ok(geoSorrow, `write3d(vol0, ${key}) must be rejected`)
    assert.match(textOf(geoSorrow), /Surface target .* geometry slot/)
  }
})

// The geometry slot is the unchecked one: base 2.x compiles
// `read3d(vol0, toString)` with no diagnostic and drops the bogus name, which
// makes the graph indistinguishable from the geo0 form. That silent misbinding
// is exactly what must fail.
test('read3d validates the geometry slot on its own, not via the volume slot', async () => {
  for (const key of PROTOTYPE_KEYS) {
    const geometryOnly = await rejectionOf(`${WRITE_VOL}\nread3d(vol0, ${key}).render3d().write(o1)`)
    assert.ok(geometryOnly, `read3d(vol0, ${key}) must be rejected`)
    assert.match(textOf(geometryOnly), /geometry slot/)

    const volumeOnly = await rejectionOf(`${WRITE_VOL}\nread3d(${key}, geo0).render3d().write(o1)`)
    assert.ok(volumeOnly, `read3d(${key}, geo0) must be rejected`)
    assert.match(textOf(volumeOnly), /volume slot/)

    const both = await rejectionOf(`${WRITE_VOL}\nread3d(${key}, ${key}).render3d().write(o1)`)
    assert.ok(both, `read3d(${key}, ${key}) must be rejected`)
  }
})

test('non-surface identifiers and out-of-range 3d slots are rejected', async () => {
  const cases = [
    [`${WRITE_VOL}\nread3d(vol0, bogus).render3d().write(o1)`, /geometry slot/],
    [`${WRITE_VOL}\nread3d(bogus, geo0).render3d().write(o1)`, /volume slot/],
    ['noise3d(volumeSize: x16).write3d(vol0, bogus).write(o1)', /geometry slot/],
    ['noise3d(volumeSize: x16).write3d(bogus, geo0).write(o1)', /volume slot/],
    ['noise3d(volumeSize: x16).write3d(vol0, geo9).write(o1)', /expected geo0-geo7/],
    ['noise3d(volumeSize: x16).write3d(vol9, geo0).write(o1)', /expected vol0-vol7/],
  ]
  for (const [body, pattern] of cases) {
    const error = await rejectionOf(body)
    assert.ok(error, `${body} must be rejected`)
    assert.match(textOf(error), pattern)
    assert.equal(error?.code, 'ERR_COMPILATION_FAILED')
    assert.ok(Array.isArray(error?.diagnostics) && error.diagnostics.length > 0)
    assert.equal(error.diagnostics[0].code, 'S001')
    // The diagnostic must point at the offending slot, not at line 1.
    const bodyLines = body.split('\n')
    const badLine = bodyLines.findIndex((line) => /read3d|write3d/.test(line) && /bogus|geo9|vol9/.test(line))
    assert.notEqual(badLine, -1)
    assert.equal(error.diagnostics[0].line, badLine + 2)
    assert.ok(Number.isInteger(error.diagnostics[0].column) && error.diagnostics[0].column > 0)
  }
})

test('valid 3d programs still compile and publish only own surface names', async () => {
  const compiled = await compile(`${WRITE_VOL}\nread3d(vol0, geo0).render3d().write(o1)`)
  const names = surfaceNames(compiled)
  assert.ok(names.includes('global_vol0'), 'the volume surface is published')
  assert.ok(names.includes('global_geo0'), 'the geometry surface is published')
  assert.ok(names.includes('global_o1'), 'the render target is published')

  for (const name of names) {
    const surface = name.startsWith('global_') ? name.slice('global_'.length) : name
    assert.equal(Object.hasOwn(Object.prototype, surface), false, `${name} shadows an Object.prototype member`)
    assert.match(surface, /^[A-Za-z_][A-Za-z0-9_]*$/, `${name} is a plain own surface name`)
  }
  assert.equal(Object.getPrototypeOf(compiled.passes[0].outputs), Object.prototype)
})

// The guard runs before 2.x codegen, so a 1.x pragma program must still be
// routed to compileLegacy rather than pre-rejected on names it may legitimately use.
test('legacy pragma programs bypass 2.x surface validation', async () => {
  let legacySources = []
  const compileLegacy = async (source) => {
    legacySources.push(source)
    return { edition: '1x', passes: [] }
  }
  const program = 'search synth\nshaders 1\nnoise().write(o0)\nrender(o0)'
  const graph = await compileProgram(program, { compileLegacy })
  assert.deepEqual(graph, { edition: '1x', passes: [] })
  assert.deepEqual(legacySources, [program])
})

// A `shaders 1` program that names a prototype key in a 3d slot belongs to the
// 1.x compiler. It must be routed there instead of dying as a 2.x S001 error.
test('legacy pragma programs reach compileLegacy despite prototype-key targets', async () => {
  const legacySources = []
  const compileLegacy = async (source) => {
    legacySources.push(source)
    return { edition: '1x', passes: [] }
  }
  const program = 'search synth, synth3d\nshaders 1\nread3d(vol0, toString).render3d().write(o0)\nrender(o0)'
  const graph = await compileProgram(program, { compileLegacy })
  assert.deepEqual(graph, { edition: '1x', passes: [] })
  assert.deepEqual(legacySources, [program])
})

// Two bad slots in one call are two independent findings, each labelled with
// the slot it came from, so a fix cannot be hidden by reporting only the first.
test('one call with both slots invalid reports one S001 per slot', async () => {
  const error = await rejectionOf('noise3d(volumeSize: x16).write3d(vol9, geo9).write(o1)')
  assert.ok(error, 'write3d(vol9, geo9) must be rejected')
  assert.equal(error.code, 'ERR_COMPILATION_FAILED')
  assert.deepEqual(error.diagnostics.map((entry) => entry.code), ['S001', 'S001'])
  assert.match(textOf(error), /'vol9' .*volume slot/)
  assert.match(textOf(error), /'geo9' .*geometry slot/)
})

// The same bad name in the same slot twice is one finding, not two: the guard
// reports the defect once and points at the first occurrence.
test('a repeated bad slot is reported once', async () => {
  const error = await rejectionOf(
    `${WRITE_VOL}\nread3d(vol0, gearbox).render3d().write(o1)\nread3d(vol1, gearbox).render3d().write(o2)`,
  )
  assert.ok(error, 'a repeated bad geometry slot must be rejected')
  assert.equal(error.diagnostics.length, 1)
  assert.equal(error.diagnostics[0].code, 'S001')
  assert.match(error.diagnostics[0].message, /'gearbox' .*geometry slot/)
  // The diagnostic must land on the first offending line, not the second.
  assert.equal(error.diagnostics[0].line, 3)
})

// `none` is the one non-surface name both slots accept; the reference compiler
// treats it as "no surface", so the guard must not reject it.
test('none is accepted in either 3d slot', async () => {
  for (const body of [
    'noise3d(volumeSize: x16).write3d(none, geo0).write(o1)',
    'noise3d(volumeSize: x16).write3d(vol0, none).write(o1)',
    'noise3d(volumeSize: x16).write3d(none, none).write(o1)',
  ]) {
    const error = await rejectionOf(body)
    assert.equal(error, null, `${body} must compile`)
  }
  const compiled = await compile(`${WRITE_VOL}\nread3d(none, geo0).render3d().write(o1)`)
  assert.ok(surfaceNames(compiled).includes('global_o1'))
})

// o0-o7 are real surfaces, so they stay legal in a 3d slot and write3d still
// publishes the o-surface it names.
test('output surface references stay legal in 3d slots', async () => {
  for (const body of [
    'noise3d(volumeSize: x16).write3d(o5, geo0).write(o1)',
    'noise3d(volumeSize: x16).write3d(vol0, o5).write(o1)',
    `${WRITE_VOL}\nread3d(vol0, geo7).render3d().write(o1)`,
  ]) {
    assert.equal(await rejectionOf(body), null, `${body} must compile`)
  }
  const compiled = await compile('noise3d(volumeSize: x16).write3d(vol0, o5).write(o1)')
  const names = surfaceNames(compiled)
  assert.ok(names.includes('global_vol0'))
  assert.ok(names.includes('global_o5'), 'the geometry slot publishes the o-surface it names')
})

// A slot continued on the next line must report that line, not the call's start.
test('a bad slot on a continuation line reports its own line', async () => {
  const body = 'noise3d(volumeSize: x16)\n  .write3d(vol0,\n           gearbox)\n  .write(o1)'
  const error = await rejectionOf(body)
  assert.ok(error, 'a bad geometry slot on a continuation line must be rejected')
  assert.equal(error.diagnostics[0].code, 'S001')
  assert.match(error.diagnostics[0].message, /geometry slot/)
  assert.equal(error.diagnostics[0].line, 3)
  assert.ok(Number.isInteger(error.diagnostics[0].column) && error.diagnostics[0].column > 0)
})
