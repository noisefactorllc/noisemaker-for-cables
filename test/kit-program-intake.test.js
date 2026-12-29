import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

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

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const KIT_CONFIG = join(ROOT, 'export-kit/kit.config.json')
const PROGRAM_OP = 'Ops.Extension.Noisemaker.Program'
const PROGRAM_DSL = 'search synth\nmigration 12\nnoise(octaves: 2.5, _id: "hero").write(o0)\nrender(o0)'

const config = JSON.parse(readFileSync(KIT_CONFIG, 'utf8'))

// The kit config alone says which templates receive the program: injection
// sources are kit paths, and a kit path that is produced by a `subtrees` entry
// resolves back to its repo source (no filenames hardcoded here).
const kitPath = (p) => resolve(ROOT, 'export-kit/kit', p)
const subtreeSource = (p) => config.subtrees.find((entry) => entry.to === p)?.from
const locate = (source) => {
  const candidates = [kitPath(source), resolve(ROOT, source), resolve(ROOT, subtreeSource(source) ?? source)]
  const found = candidates.find((candidate) => existsSync(candidate))
  assert.ok(found, `no file for inject.pairs source ${JSON.stringify(source)} in ${candidates.join(', ')}`)
  return found
}

const pairs = config.inject.pairs
assert.equal(pairs.length, 2, 'kit config must declare both injection targets')

const targets = pairs.map(({ source, target }) => ({
  label: `${source} -> ${target}`,
  target,
  path: locate(source),
}))

const readPatch = (path) => JSON.parse(readFileSync(path, 'utf8'))

// Both exported patch targets store the program in the `DSL` input of the
// Noisemaker Program op, found by structure rather than array position.
const dslPort = (patch, label) => {
  const op = patch.ops.find((entry) => entry.objName === PROGRAM_OP)
  assert.ok(op, `${label}: ${PROGRAM_OP} op must exist`)
  const port = op.portsIn.find((entry) => entry.name === 'DSL')
  assert.ok(port, `${label}: Noisemaker Program op must expose a DSL input`)
  return port
}

test('both inject.pairs targets from kit config hold a real program input', () => {
  const template = readPatch(targets[0].path)
  assert.equal(dslPort(template, targets[0].label).value, '{{NM_DSL_RAW}}',
    `${targets[0].label}: template keeps the injection placeholder for ${targets[0].target}`)

  const example = readPatch(targets[1].path)
  const stored = dslPort(example, targets[1].label).value
  assert.equal(typeof stored, 'string', `${targets[1].label}: stored program must be text`)
  assert.match(stored, /^search synth/, `${targets[1].label}: stores a real program, not a placeholder`)
})

// Deck 2.5 emits the downloaded program as search/points/render with the seed
// as its own statement and one chained line, so both product inputs get that
// exact shape: the seed statement and the `emit` label are authored, not added
// by intake.
const POINTS_DSL = 'search synth, points, render\n\nseed 7\nnoise().pointsEmit(_id: "emit").life().pointsRender().write(o0)\n\nrender(o0)'
const EMITTER = 'id_emit@render.pointsEmit'

// Intake swaps the incoming program into the stored field, so the text has to
// come back unchanged from a real serialise/parse cycle before it compiles.
test('program text with _id and octaves 2.5 survives both targets and rounds to 3', async () => {
  for (const { label, path } of targets) {
    const patch = readPatch(path)
    dslPort(patch, label).value = PROGRAM_DSL

    const stored = dslPort(JSON.parse(JSON.stringify(patch)), label).value
    assert.equal(stored, PROGRAM_DSL, `${label}: must round-trip the program text verbatim`)
    assert.match(stored, /_id: "hero"/, `${label}: round-trip keeps the _id label`)
    assert.match(stored, /octaves: 2\.5/, `${label}: round-trip keeps octaves 2.5`)

    const graph = await compileProgram(stored)
    const noise = graph.passes.find((pass) => pass.effectKey === 'synth.noise')
    assert.ok(noise, `${label}: program must compile a synth.noise pass`)
    assert.match(noise.stateId, /id_hero@synth\.noise/, `${label}: must keep the hero _id label`)
    assert.equal(noise.uniforms.octaves, 3, `${label}: octaves 2.5 must round to 3`)
    assert.ok(Number.isInteger(noise.uniforms.octaves), `${label}: octaves must be an integer`)
  }
})

// A patch authored on Windows carries CRLF line breaks in the DSL field. Intake
// stores the text byte for byte, so the CRLF program must round-trip unchanged
// and still compile to the same pass as its LF twin.
test('CRLF program text round-trips and compiles like its LF twin', async () => {
  const crlf = PROGRAM_DSL.replace(/\n/g, '\r\n')
  assert.notEqual(crlf, PROGRAM_DSL)

  for (const { label, path } of targets) {
    const patch = readPatch(path)
    dslPort(patch, label).value = crlf

    const stored = dslPort(JSON.parse(JSON.stringify(patch)), label).value
    assert.equal(stored, crlf, `${label}: must keep the CRLF text verbatim`)
    assert.match(stored, /\r\nrender\(o0\)$/, `${label}: the final line break survives`)

    const noise = (await compileProgram(stored)).passes.find((pass) => pass.effectKey === 'synth.noise')
    assert.ok(noise, `${label}: CRLF program must compile a synth.noise pass`)
    assert.match(noise.stateId, /id_hero@synth\.noise/, `${label}: CRLF keeps the hero _id label`)
    assert.equal(noise.uniforms.octaves, 3, `${label}: CRLF octaves 2.5 must round to 3`)
  }
})

// The seeded emitter program must reach both product inputs intact and compile
// to the emitter the program names: `seed 7` lowers to seed 8 upstream, the
// pointsRender reads bind to the labelled emitter's own state textures.
test('seeded emitter program survives both targets and keeps the real emitter', async () => {
  for (const { label, path } of targets) {
    const patch = readPatch(path)
    dslPort(patch, label).value = POINTS_DSL

    const stored = dslPort(JSON.parse(JSON.stringify(patch)), label).value
    assert.equal(stored, POINTS_DSL, `${label}: must round-trip the seeded emitter program verbatim`)
    assert.match(stored, /^search synth, points, render\n\nseed 7\n/m, `${label}: keeps the authored seed statement`)
    assert.match(stored, /pointsEmit\(_id: "emit"\)/, `${label}: keeps the authored emit label`)

    const graph = await compileProgram(stored)
    const noise = graph.passes.filter((pass) => pass.effectKey === 'synth.noise')
    assert.equal(noise.length, 1, `${label}: program must compile one synth.noise pass`)
    assert.equal(noise[0].uniforms.seed, 8, `${label}: the authored seed 7 must lower to seed 8`)
    assert.equal(noise[0].uniforms.octaves, 2, `${label}: seeded emitter noise keeps octaves 2`)

    const emit = graph.passes.find((pass) => pass.effectKey === 'render.pointsEmit' && pass.outputs?.outXYZ)
    assert.ok(emit, `${label}: program must compile a stateful render.pointsEmit pass`)
    assert.equal(emit.stateId, EMITTER, `${label}: the emitter is the labelled one, not a node id`)

    const reads = graph.passes.filter((pass) => pass.effectKey === 'render.pointsRender' && pass.inputs?.xyzTex)
    assert.equal(reads.length, 3, `${label}: pointsRender samples the emitter state three times`)
    for (const pass of reads) {
      assert.equal(pass.inputs.xyzTex, emit.outputs.outXYZ, `${label}: pointsRender reads the emitter's xyz state`)
      assert.equal(pass.inputs.rgbaTex, emit.outputs.outRGBA, `${label}: pointsRender reads the emitter's rgba state`)
      assert.equal(pass.inputs.xyzTex, `global_xyz_${EMITTER}`, `${label}: reads are scoped to the emit label`)
    }
  }
})
