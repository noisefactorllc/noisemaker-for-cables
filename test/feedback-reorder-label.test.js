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
