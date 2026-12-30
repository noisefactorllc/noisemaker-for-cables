/**
 * The 2.x branch's workflow contract.
 *
 * The test jobs admit `2.x`: the push gate runs on every push to `2.x`, and no
 * test job's condition holds it to `main`. Every release, notice or
 * dispatch job runs only for `main`. A job runs only for `main` when its
 * condition names `refs/heads/main` or a `workflow_run` head branch of
 * `main`, or when every trigger of its workflow is a `schedule` (which runs
 * only from the default branch) or a `push` or `workflow_run` filtered to
 * `main` alone. A workflow that holds both test jobs and release jobs admits
 * `2.x` in its triggers, so its release jobs must run only for `main` by
 * their condition.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const WORKFLOWS = fileURLToPath(new URL('../.github/workflows/', import.meta.url))

// Test jobs, by workflow, that must admit 2.x. The push gate (runtime) runs on
// every push; browser and standalone run on the schedule and on dispatch.
const TEST_JOBS = { 'export-kit.yml': ['runtime', 'browser', 'standalone'] }
// Test jobs that must never run on a push: browser and standalone render, and
// a push publishes nothing, so their condition must exclude the push event.
const NO_PUSH_TEST_JOBS = { 'export-kit.yml': ['browser', 'standalone'] }
// Release, notice or dispatch jobs, by workflow, that must run only for main.
const RELEASE_JOBS = { 'export-kit.yml': ['dispatch'] }
// Manual-only 2.x export-kit dispatch jobs: never triggered by push or schedule,
// gated on refs/heads/2.x + workflow_dispatch + full test gates, and pinned to
// series=2.0.
const MANUAL_2X_DISPATCH_JOBS = { 'export-kit.yml': ['dispatch-2x'] }

const MAIN_ONLY_CONDITIONS = [
  /github\.ref\s*==\s*'refs\/heads\/main'/,
  /github\.event\.workflow_run\.head_branch\s*==\s*'main'/
]

// A negated comparison matches the positive pattern by its text alone, so a
// condition such as `!(github.ref == 'refs/heads/main')` must never count as a
// positive gate. Accept only the predicate itself, never `!` before it.
const negates = (text, pattern) =>
  new RegExp(`!\\s*\\(?\\s*(?:${pattern.source})`).test(text)

const unquote = (text) => text.replace(/^['"]+|['"]+$/g, '')

const partition = (text) => {
  const at = text.indexOf(':')
  return at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at + 1)]
}

function lines (name) {
  const found = []
  for (let raw of readFileSync(WORKFLOWS + name, 'utf8').split(/\r\n|\r|\n/)) {
    raw = raw.replace(/\s+#[^'"]*$/, '')
    if (raw.trim() && !raw.trimStart().startsWith('#')) {
      found.push([raw.length - raw.replace(/^ +/, '').length, raw.trim()])
    }
  }
  return found
}

// Return [key, value, index] for each key one level below lines[start].
function children (all, start, indent) {
  const found = []
  let child = null
  for (let index = start + 1; index < all.length; index++) {
    const [depth, text] = all[index]
    if (depth <= indent) break
    if (child === null) child = depth
    if (depth === child && !text.startsWith('- ')) {
      const [key, value] = partition(text)
      found.push([unquote(key.trim()), value.trim(), index])
    }
  }
  return found
}

// The scalar at lines[index]: inline, or a folded or literal block.
function block (all, index) {
  const [depth, text] = all[index]
  const value = partition(text)[1].trim()
  if (value.slice(0, 1) !== '>' && value.slice(0, 1) !== '|') return value
  const parts = []
  for (let later = index + 1; later < all.length; later++) {
    if (all[later][0] <= depth) break
    parts.push(all[later][1])
  }
  return parts.join(' ')
}

function top (all, key) {
  const index = all.findIndex(([depth, text]) => depth === 0 && unquote(partition(text)[0].trim()) === key)
  if (index < 0) throw new assert.AssertionError({ message: `no top-level '${key}'` })
  return index
}

// Map each trigger to its branch filter (null when it has none).
function triggers (name) {
  const all = lines(name)
  const start = top(all, 'on')
  const result = {}
  for (const [event, , index] of children(all, start, 0)) {
    let branches = null
    for (const [key, inline, child] of children(all, index, all[index][0])) {
      if (key !== 'branches') continue
      if (inline.startsWith('[')) {
        branches = inline.replace(/^[[\]]+|[[\]]+$/g, '').split(',')
          .filter(b => b.trim()).map(b => unquote(b.trim()))
      } else {
        branches = []
        for (let later = child + 1; later < all.length; later++) {
          const [depth, text] = all[later]
          if (depth <= all[child][0] && !text.startsWith('- ')) break
          if (text.startsWith('- ')) branches.push(unquote(text.slice(2).trim()))
        }
      }
    }
    result[event] = branches
  }
  return result
}

// Map each job to its condition ('' when it has none).
function jobs (name) {
  const all = lines(name)
  const start = top(all, 'jobs')
  const result = {}
  for (const [job, , index] of children(all, start, 0)) {
    let condition = ''
    for (const [key, , child] of children(all, index, all[index][0])) {
      if (key === 'if') condition = block(all, child)
    }
    result[job] = condition
  }
  return result
}

// Map each job to the jobs it needs ([] when it needs none).
function jobNeeds (name) {
  const all = lines(name)
  const start = top(all, 'jobs')
  const result = {}
  for (const [job, , index] of children(all, start, 0)) {
    const needed = []
    for (const [key, inline, child] of children(all, index, all[index][0])) {
      if (key !== 'needs') continue
      if (inline.startsWith('[')) {
        for (const item of inline.replace(/^\[+|\]+$/g, '').split(',')) {
          if (item.trim()) needed.push(unquote(item.trim()))
        }
      } else if (inline) {
        needed.push(unquote(inline))
      } else {
        for (let later = child + 1; later < all.length; later++) {
          const [depth, text] = all[later]
          if (depth <= all[child][0] && !text.startsWith('- ')) break
          if (text.startsWith('- ')) needed.push(unquote(text.slice(2).trim()))
        }
      }
    }
    result[job] = needed
  }
  return result
}

// A job that must never run on a push either excludes push by name or names
// only the events it may run on, none of which is a push. An alternative can
// hold on a push even when its other branch does not, and a negated predicate
// matches the positive text, so both are rejected before the text is read.
function rejectsPush (condition) {
  if (condition.includes('||')) return false
  const excludesPush = /github\.event_name\s*!=\s*'push'/
  const namesEvent = /github\.event_name\s*==\s*'[a-z_]+'/
  if (negates(condition, excludesPush)) return false
  if (excludesPush.test(condition)) return true
  const events = condition.match(new RegExp(namesEvent.source, 'g')) ?? []
  if (events.length === 0 || negates(condition, namesEvent)) return false
  return !events.some(event => event.endsWith("'push'"))
}

// A condition with an alternative can hold outside main, so it is never
// main-only by its text.
function mainOnlyByCondition (condition) {
  return !condition.includes('||') &&
    MAIN_ONLY_CONDITIONS.some(pattern => pattern.test(condition) && !negates(condition, pattern))
}

function runsOnlyForMain (name, condition) {
  if (mainOnlyByCondition(condition)) return true
  for (const [event, branches] of Object.entries(triggers(name))) {
    if (event === 'schedule') continue
    if ((event === 'push' || event === 'workflow_run') &&
        Array.isArray(branches) && branches.length === 1 && branches[0] === 'main') continue
    return false
  }
  return true
}

for (const [name, names] of Object.entries(TEST_JOBS)) {
  test(`${name} runs on every 2.x push, and its test jobs admit 2.x`, () => {
    const found = triggers(name)
    // A push trigger with no branch filter runs on every branch.
    assert.ok('push' in found && (found.push === null || found.push.includes('2.x')),
      `${name} does not run on a 2.x push`)
    const conditions = jobs(name)
    for (const job of names) {
      assert.ok(job in conditions, `${name} has no job ${job}`)
      const condition = conditions[job]
      assert.ok(!condition.includes('refs/heads/main') || condition.includes('refs/heads/2.x'),
        `${name} job ${job} runs only for main: ${condition}`)
    }
  })
}

for (const [name, names] of Object.entries(NO_PUSH_TEST_JOBS)) {
  test(`every rendering test job of ${name} stays off the push gate`, () => {
    const conditions = jobs(name)
    const found = triggers(name)
    // A push is admitted by the triggers, so only the condition can keep a
    // rendering job off it.
    assert.ok('push' in found && (found.push === null || found.push.includes('2.x')),
      `${name} does not run on a 2.x push`)
    for (const job of names) {
      assert.ok(job in conditions, `${name} has no job ${job}`)
      assert.ok(rejectsPush(conditions[job]),
        `${name} job ${job} can run on a push: ${conditions[job]}`)
    }
  })
}

for (const [name, names] of Object.entries(RELEASE_JOBS)) {
  test(`every release, notice or dispatch job of ${name} runs only for main`, () => {
    const conditions = jobs(name)
    // The test jobs of this workflow admit 2.x in its triggers, so only the
    // condition can hold its release jobs to main.
    const mixed = name in TEST_JOBS
    for (const job of names) {
      assert.ok(job in conditions, `${name} has no job ${job}`)
      const condition = conditions[job]
      assert.ok(mixed ? mainOnlyByCondition(condition) : runsOnlyForMain(name, condition),
        `${name} job ${job} can run outside main`)
    }
  })
}

for (const [name, names] of Object.entries(RELEASE_JOBS)) {
  test(`every release, notice or dispatch job of ${name} runs only after every test gate`, () => {
    const needed = jobNeeds(name)
    const tested = TEST_JOBS[name] ?? []
    // A workflow with no named test gate would make the loop below vacuous.
    assert.ok(tested.length > 0, `${name} names no test gate`)
    for (const job of names) {
      assert.ok(job in needed, `${name} has no job ${job}`)
      for (const gate of tested) {
        assert.ok(needed[job].includes(gate),
          `${name} job ${job} does not wait on ${gate}: [${needed[job].join(', ')}]`)
      }
    }
  })
}

for (const [name, names] of Object.entries(MANUAL_2X_DISPATCH_JOBS)) {
  test(`every manual 2.x dispatch job of ${name} runs only after every test gate`, () => {
    const needed = jobNeeds(name)
    const tested = TEST_JOBS[name] ?? []
    for (const job of names) {
      assert.ok(job in needed, `${name} has no job ${job}`)
      for (const gate of tested) {
        assert.ok(needed[job].includes(gate),
          `${name} job ${job} does not wait on ${gate}: [${needed[job].join(', ')}]`)
      }
    }
  })
}

test('manual 2.x export-kit dispatch jobs run only on 2.x workflow_dispatch', () => {
  for (const [name, names] of Object.entries(MANUAL_2X_DISPATCH_JOBS)) {
    const conditions = jobs(name)
    const text = readFileSync(WORKFLOWS + name, 'utf8')
    for (const job of names) {
      assert.ok(job in conditions, `${name} has no job ${job}`)
      const condition = conditions[job]
      assert.ok(!condition.includes('||'), `${name} job ${job} condition has alternative: ${condition}`)
      assert.match(condition, /github\.event_name\s*==\s*'workflow_dispatch'/)
      assert.match(condition, /github\.ref\s*==\s*'refs\/heads\/2\.x'/)
      assert.ok(!negates(condition, /github\.ref\s*==\s*'refs\/heads\/2\.x'/),
        `${name} job ${job} negates the 2.x ref gate: ${condition}`)
      assert.ok(text.includes('-f series=2.0'), `${name} job ${job} dispatches series 2.0`)
    }
  }
})

// The push-rejection reading above must not accept a condition that can still
// hold on a push: an alternative, or a negated push exclusion.
test('the push gate reader rejects alternatives and negated exclusions', () => {
  assert.equal(rejectsPush("github.event_name != 'push'"), true)
  assert.equal(rejectsPush("!(github.event_name != 'push')"), false)
  assert.equal(rejectsPush("!github.event_name != 'push'"), false)
  assert.equal(rejectsPush("github.event_name != 'push' || needs.runtime.result == 'failure'"), false)
  assert.equal(rejectsPush("github.event_name == 'schedule'"), true)
  assert.equal(rejectsPush("!(github.event_name == 'schedule')"), false)
  assert.equal(rejectsPush("github.event_name == 'push'"), false)
  assert.equal(rejectsPush(''), false)
})

test('the contract reader finds every workflow trigger and job', () => {
  for (const name of new Set([
    ...Object.keys(TEST_JOBS), ...Object.keys(RELEASE_JOBS),
    ...Object.keys(NO_PUSH_TEST_JOBS), ...Object.keys(MANUAL_2X_DISPATCH_JOBS)
  ])) {
    assert.ok(Object.keys(triggers(name)).length > 0, `no triggers read from ${name}`)
    const found = Object.keys(jobs(name))
    assert.ok(found.length > 0, `no jobs read from ${name}`)
    // Every job is named as a test job, a release job, or a manual 2.x dispatch job,
    // so none escapes the contract.
    const listed = [
      ...(TEST_JOBS[name] ?? []),
      ...(RELEASE_JOBS[name] ?? []),
      ...(MANUAL_2X_DISPATCH_JOBS[name] ?? [])
    ]
    assert.deepEqual([...found].sort(), [...listed].sort(), `${name} has a job the contract does not name`)
  }
  assert.ok('push' in triggers('export-kit.yml'))
  assert.ok('schedule' in triggers('export-kit.yml'))
})
