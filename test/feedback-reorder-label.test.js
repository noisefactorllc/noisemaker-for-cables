import assert from 'node:assert/strict'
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

const { compileProgram } = await import('../src/runtime/engine.js')

const HERO = 'id_hero@filter.feedback__selfTex'
const OTHER = 'id_other@filter.feedback__selfTex'

// Each ordering puts a different amount of work before the feedback chain, so the
// positional node index behind an unlabelled feedback() moves while a labelled
// feedback(_id:) has to keep the same state key.
const ORDERINGS = {
  base: 'noise().write(o2)',
  'blur inserted': 'noise().blur().write(o2)',
  'noise output inserted': 'noise().write(o2)\nnoise().write(o1)',
}

const labelled = (prefix) =>
  `${prefix}\nnoise().feedback(_id: "hero").write(o0)\nnoise().feedback(_id: "other").write(o1)\nrender(o0)`

const unlabelled = (prefix) =>
  `${prefix}\nnoise().feedback().write(o0)\nnoise().feedback(_id: "other").write(o1)\nrender(o0)`

async function inspect(dsl) {
  const graph = await compileProgram(dsl)
  const feedbackSteps = Object.values(graph.stepStateKeys)
    .filter((step) => step.op === 'filter.feedback')
  const feedbackPasses = graph.passes.filter((pass) => pass.effectKey === 'filter.feedback')
  return {
    graph,
    stepSelfTex: feedbackSteps.map((step) => step.state._selfTex),
    readSelfTex: feedbackPasses.filter((pass) => pass.inputs.selfTex)
      .map((pass) => pass.inputs.selfTex),
    writeSelfTex: feedbackPasses
      .filter((pass) => pass.outputs.fragColor?.endsWith('__selfTex'))
      .map((pass) => pass.outputs.fragColor),
    slotOfFeedback: graph.passes.findIndex((pass) => pass.effectKey === 'filter.feedback'),
  }
}

test('feedback(_id: "hero") keeps id_hero while an unlabelled feedback() shifts with reordered output', async () => {
  const labelledBy = {}
  const unlabelledBy = {}
  for (const [label, prefix] of Object.entries(ORDERINGS)) {
    labelledBy[label] = await inspect(`search synth, filter\n${labelled(prefix)}`)
    unlabelledBy[label] = await inspect(`search synth, filter\n${unlabelled(prefix)}`)
  }

  // The inserted work must actually push the feedback pass later in the pass list,
  // or the pinned-key assertions below would be vacuous.
  const slots = Object.values(labelledBy).map((seen) => seen.slotOfFeedback)
  assert.ok(slots[0] < slots[1], `blur insertion must move the feedback pass: ${slots.join(', ')}`)
  assert.ok(slots[0] < slots[2], `noise insertion must move the feedback pass: ${slots.join(', ')}`)

  for (const label of Object.keys(ORDERINGS)) {
    const seen = labelledBy[label]
    assert.equal(seen.graph.elementKeys.hero.state._selfTex, HERO,
      `${label}: hero element key must come from _id`)
    assert.equal(seen.graph.elementKeys.other.state._selfTex, OTHER,
      `${label}: the second label must stay independent`)
    assert.deepEqual(seen.stepSelfTex, [HERO, OTHER], `${label}: step state must come from _id`)
    assert.deepEqual(seen.readSelfTex, [HERO, OTHER], `${label}: feedback reads must use each label`)
    assert.deepEqual(seen.writeSelfTex, [HERO, OTHER], `${label}: feedback writes must use each label`)
  }

  // Same program shape without labels: the state key is positional and moves.
  const unlabelledKeys = Object.values(unlabelledBy).map((seen) => seen.stepSelfTex[0])
  for (const key of unlabelledKeys) {
    assert.match(key, /^node_\d+__selfTex$/, `unlabelled feedback must keep a positional key, got ${key}`)
  }
  assert.equal(new Set(unlabelledKeys).size, unlabelledKeys.length,
    `unlabelled feedback key must shift with the inserted output: ${unlabelledKeys.join(', ')}`)
  for (const label of Object.keys(ORDERINGS)) {
    assert.notEqual(unlabelledBy[label].stepSelfTex[0], HERO,
      `${label}: an unlabelled feedback must not borrow the labelled key`)
    assert.equal(unlabelledBy[label].graph.elementKeys.other.state._selfTex, OTHER,
      `${label}: the second label must stay independent of an unlabelled feedback`)
    assert.equal(unlabelledBy[label].stepSelfTex[1], OTHER,
      `${label}: the second label's step state must stay pinned`)
  }

  // The pinned key is not a physical slot: base and inserted orderings write the
  // same labelled texture from different pass positions and different node outputs.
  const base = labelledBy.base
  const inserted = labelledBy['blur inserted']
  assert.notEqual(base.slotOfFeedback, inserted.slotOfFeedback)
  assert.deepEqual(base.readSelfTex, inserted.readSelfTex)
  const heroPass = (seen) => seen.graph.passes.find(
    (pass) => pass.effectKey === 'filter.feedback' && pass.inputs.selfTex === HERO,
  )
  assert.notEqual(heroPass(base).outputs.fragColor, heroPass(inserted).outputs.fragColor)
})

// --- Boundaries of the same label semantics --------------------------------

const feedbackStepsOf = (graph) => Object.entries(graph.stepStateKeys ?? {})
  .filter(([, step]) => step.op === 'filter.feedback')
  .map(([temp, step]) => [temp, step.state._selfTex])

const elementSelfTexOf = (graph) => Object.fromEntries(
  Object.entries(graph.elementKeys ?? {}).map(([name, element]) => [name, element.state._selfTex]),
)

test('a program with only unlabelled feedbacks publishes no labelled element state', async () => {
  const graph = await compileProgram(
    'search synth, filter\nnoise().feedback().write(o0)\nnoise().feedback().write(o1)\nrender(o0)',
  )
  assert.deepEqual(elementSelfTexOf(graph), {}, 'unlabelled feedbacks must not create element entries')
  const keys = feedbackStepsOf(graph).map(([, selfTex]) => selfTex)
  assert.equal(keys.length, 2, `expected two feedback steps, saw ${JSON.stringify(keys)}`)
  for (const key of keys) {
    assert.match(key, /^node_\d+__selfTex$/, `unlabelled feedback must keep a positional key, got ${key}`)
  }
  assert.equal(new Set(keys).size, keys.length, `unlabelled feedbacks must not share one key: ${keys.join(', ')}`)
})

test('a duplicate _id keeps the first element and leaves the later one positional', async () => {
  const graph = await compileProgram(
    'search synth, filter\n'
    + 'noise().feedback(_id: "hero").write(o0)\n'
    + 'noise().feedback(_id: "hero").write(o1)\n'
    + 'render(o0)',
  )
  assert.deepEqual(elementSelfTexOf(graph), { hero: HERO }, 'one label owns exactly one element entry')
  const keys = feedbackStepsOf(graph).map(([, selfTex]) => selfTex)
  assert.equal(keys.length, 2, `expected two feedback steps, saw ${JSON.stringify(keys)}`)
  assert.equal(keys[0], HERO, 'the first element keeps the labelled key')
  assert.match(keys[1], /^node_\d+__selfTex$/, `the refused duplicate must fall back to a positional key, got ${keys[1]}`)
  assert.notEqual(keys[1], HERO, 'the duplicate must not write the first element state')
  const writes = graph.passes
    .filter((pass) => pass.effectKey === 'filter.feedback' && pass.outputs.fragColor?.endsWith('__selfTex'))
    .map((pass) => pass.outputs.fragColor)
  assert.deepEqual(writes, [HERO, keys[1]], `each feedback pass writes its own state texture, saw ${writes.join(', ')}`)
})

test('a label that looks like a positional key stays distinct from it', async () => {
  const graph = await compileProgram(
    'search synth, filter\nnoise().feedback().write(o0)\nnoise().feedback(_id: "node_1").write(o1)\nrender(o0)',
  )
  const keys = feedbackStepsOf(graph).map(([, selfTex]) => selfTex)
  assert.equal(keys.length, 2, `expected two feedback steps, saw ${JSON.stringify(keys)}`)
  assert.match(keys[0], /^node_\d+__selfTex$/, `the unlabelled step keeps a positional key, got ${keys[0]}`)
  assert.equal(keys[1], 'id_node_1@filter.feedback__selfTex', 'a label is namespaced even when it mimics a node key')
  assert.notEqual(keys[0], keys[1], 'a mimicking label must not collide with the positional key')
  assert.deepEqual(elementSelfTexOf(graph), { node_1: keys[1] }, 'only the labelled step owns an element entry')
})

test('a skipped labelled feedback publishes no pass and no labelled element state', async () => {
  const graph = await compileProgram(
    'search synth, filter\nnoise().feedback(_id: "hero", _skip: true).write(o0)\nrender(o0)',
  )
  assert.deepEqual(elementSelfTexOf(graph), {}, 'a skipped element must not claim labelled state')
  assert.deepEqual(feedbackStepsOf(graph), [], 'a skipped element must not publish step state')
  assert.deepEqual(
    graph.passes.filter((pass) => pass.effectKey === 'filter.feedback'),
    [],
    'a skipped element must not publish feedback passes',
  )
})

test('malformed _id values are refused with a diagnostic instead of a labelled key', async () => {
  const literals = ['""', '" "', '"a/b"', '"a@filter.feedback"', '5', 'true', 'null', '[]', '-1', '1.5']
  for (const literal of literals) {
    await assert.rejects(
      () => compileProgram(`search synth, filter\nnoise().feedback(_id: ${literal}).write(o0)\nrender(o0)`),
      (error) => {
        assert.equal(error.code, 'ERR_COMPILATION_FAILED', `_id: ${literal} must fail compilation`)
        const errors = (error.diagnostics ?? []).filter((d) => d.severity === 'error')
        assert.ok(errors.length > 0, `_id: ${literal} must report an error diagnostic`)
        assert.equal(errors[0].code, 'S001', `_id: ${literal} must report S001, saw ${errors[0].code}`)
        return true
      },
      `_id: ${literal} must be refused`,
    )
  }
})

test('a non-literal _id expression is refused by the lexer, never bound as a label', async () => {
  // Expressions are not literals: they fail earlier, in lexing, so the refusal
  // is a plain SyntaxError carrying one lexical diagnostic and no element entry.
  for (const expression of ['"hero" === 0 ? "" : ""', '"hero" + "x"']) {
    await assert.rejects(
      () => compileProgram(`search synth, filter\nnoise().feedback(_id: ${expression}).write(o0)\nrender(o0)`),
      (error) => {
        assert.ok(error instanceof SyntaxError, `_id: ${expression} must be a parser refusal, got ${error?.name}`)
        assert.ok(!error.code, `_id: ${expression} must not masquerade as a compilation failure`)
        assert.equal(error.diagnostic?.severity, 'error', `_id: ${expression} must report an error diagnostic`)
        assert.match(error.diagnostic.code, /^[LP]\d+$/, `_id: ${expression} must report a lexer/parser code`)
        return true
      },
      `_id: ${expression} must be refused`,
    )
  }
})

test('a label must be letter-led and otherwise ASCII letters, digits and underscores', async () => {
  const valid = ['a', 'H', 'h1', 'h_1', 'Hero', 'hero_', 'my_hero_2', 'node_1']
  for (const id of valid) {
    const graph = await compileProgram(
      `search synth, filter\nnoise().feedback(_id: "${id}").write(o0)\nrender(o0)`,
    )
    assert.equal(graph.elementKeys[id].state._selfTex, `id_${id}@filter.feedback__selfTex`,
      `_id: "${id}" must be accepted as a label`)
  }
  for (const id of ['_hero', '1hero', 'héro', 'hero node', 'hero__selfTex ']) {
    await assert.rejects(
      () => compileProgram(`search synth, filter\nnoise().feedback(_id: "${id}").write(o0)\nrender(o0)`),
      (error) => error.code === 'ERR_COMPILATION_FAILED',
      `_id: "${id}" must be refused`,
    )
  }
})

test('compiling the same labelled source again yields the same keys', async () => {
  const source = `search synth, filter\n${labelled(ORDERINGS.base)}`
  const first = await compileProgram(source)
  // Compile an unrelated program in between: no compile may leak state into the next.
  await compileProgram(`search synth, filter\n${unlabelled(ORDERINGS['blur inserted'])}`)
  const second = await compileProgram(source)
  assert.deepEqual(elementSelfTexOf(second), elementSelfTexOf(first), 'element keys must be reproducible')
  assert.deepEqual(feedbackStepsOf(second), feedbackStepsOf(first), 'step keys must be reproducible')
  const writes = (graph) => graph.passes
    .filter((pass) => pass.effectKey === 'filter.feedback')
    .map((pass) => [pass.inputs.selfTex ?? null, pass.outputs.fragColor])
  assert.deepEqual(writes(second), writes(first), 'feedback bindings must be reproducible')
})
