import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const entrypoint = fileURLToPath(new URL('../scripts/test', import.meta.url))
const projectRoot = fileURLToPath(new URL('..', import.meta.url))

// The stand-in npm/node/npx below have to be executable, so the fixture cannot
// live on a noexec mount: there the shell skips the stand-in, and the real npm
// runs against this checkout's package.json instead. Probe the candidates in
// order and settle on the first one that can run a script.
function findExecRoot() {
  for (const dir of [projectRoot, tmpdir()]) {
    const probe = join(dir, `.nm-exec-probe-${process.pid}`)
    try {
      writeFileSync(probe, '#!/bin/sh\nexit 0\n', { mode: 0o755 })
      execFileSync(probe, { stdio: 'ignore' })
      return dir
    } catch {
      continue
    } finally {
      rmSync(probe, { force: true })
    }
  }
  return null
}

// No exec mount means the stand-ins cannot run, so every assertion below would
// exercise the real npm instead of the entrypoint's selection logic. Skip the
// suite there rather than fail with a confusing command list.
const fixtureRoot = findExecRoot()
const skip = fixtureRoot ? false : 'no exec-capable directory for the stand-in commands'
const fixtureBase = fixtureRoot ?? tmpdir()

function buildFixture(label) {
  const root = mkdtempSync(join(fixtureBase, `.cables-test-shard-${label}-`))
  const bin = join(root, 'bin')
  mkdirSync(bin)
  mkdirSync(join(root, 'test', 'browser'), { recursive: true })
  mkdirSync(join(root, 'scripts'), { recursive: true })
  writeFileSync(join(root, 'test', 'readiness.test.js'), 'readiness.js\n')
  writeFileSync(join(root, 'test', 'other.test.js'), 'other.js\n')
  // Names nothing a changed path could match, so it only runs when the
  // selection collapses to the whole unit suite.
  writeFileSync(join(root, 'test', 'zeta.test.js'), 'zeta.js\n')
  writeFileSync(join(root, 'test', 'browser', 'placeholder.spec.js'), 'browser.js\n')
  for (const command of ['npm', 'node', 'npx']) {
    writeFileSync(join(bin, command),
      `#!/bin/sh\nprintf '${command} %s\\n' "$*" >> "$NM_TEST_CALLS"\n`,
      { mode: 0o755 })
  }
  writeFileSync(join(root, 'scripts', 'parity-summary'),
    '#!/bin/sh\nprintf \'parity-summary %s\\n\' "$*" >> "$NM_TEST_CALLS"\n',
    { mode: 0o755 })
  writeFileSync(join(root, 'calls.txt'), '')
  return { root, bin, callsFile: join(root, 'calls.txt') }
}

function runEntrypoint(changedFiles, shardCount = '', shardIndex = '', scriptPath = entrypoint) {
  const { root, bin, callsFile } = buildFixture('run')
  try {
    // stderr must be captured for real: `spawnSync` keeps the two streams apart,
    // so an "Illegal number" printed by `test`/arith shows up here. Using
    // `execFileSync` with `encoding` returns a plain string, and destructuring
    // `stderr` off it is always undefined, which silently disables every
    // doesNotMatch below. The self-check test at the bottom of this file fails
    // if the capture ever goes dead again.
    const result = spawnSync('sh', [scriptPath], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        NM_CHANGED_FILES: changedFiles,
        NM_SHARD_COUNT: shardCount,
        NM_SHARD_INDEX: shardIndex,
        NM_TEST_CALLS: callsFile,
        PLAYWRIGHT_BROWSERS_PATH: '',
        PATH: `${bin}:${process.env.PATH}`,
        // Keep the entrypoint's scratch files inside the writable fixture.
        TMPDIR: root,
      },
    })
    if (result.error) throw result.error
    const calls = readFileSync(callsFile, 'utf8').trim().split('\n').filter(Boolean)
    return { calls, stderr: result.stderr ?? '', status: result.status }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

function runSelectedTests(changedFiles, shardCount = '', shardIndex = '') {
  return runEntrypoint(changedFiles, shardCount, shardIndex).calls
}

const gating = ['npm run vendor:verify']
const packaging = ['npm run build', 'npm pack --dry-run']
const bothUnits = ['node --test test/other.test.js test/readiness.test.js']

test('empty selected shard does not run the full unit suite', { skip }, () => {
  const calls = runSelectedTests('src/runtime/readiness.js', '4', '3')
  assert.deepEqual(calls, [...gating, ...packaging])
})

test('zero matches before sharding still falls back to the full unit suite', { skip }, () => {
  const calls = runSelectedTests('scripts/test')
  assert.equal(calls[0], 'npm run vendor:verify')
  assert.match(calls[1], /^node --test test\/.*\.test\.js/)
  assert.deepEqual(calls.slice(2), packaging)
})

test('unset NM_CHANGED_FILES runs the whole check untouched', { skip }, () => {
  assert.deepEqual(runSelectedTests(''), ['npm run check'])
})

test('CRLF changed-file lists still narrow the unit suite', { skip }, () => {
  const calls = runSelectedTests('src/runtime/readiness.js\r\nsrc/runtime/other.js\r')
  assert.deepEqual(calls, [...gating, ...bothUnits, ...packaging])
})

test('CRLF changed-file lists still select the parity sweep', { skip }, () => {
  const calls = runSelectedTests('vendor-cache/effects/glow.js\r\nsrc/runtime/readiness.js\r')
  assert.deepEqual(calls, [...gating,
    'node --test test/readiness.test.js',
    'npm run build',
    'parity-summary glow',
    'npm pack --dry-run'])
})

test('a shard count without an index keeps the whole selection', { skip }, () => {
  const calls = runSelectedTests('src/runtime/readiness.js', '2')
  assert.deepEqual(calls, [...gating,
    'node --test test/readiness.test.js',
    ...packaging])
})

test('an out-of-range shard index runs no tests but still gates', { skip }, () => {
  const calls = runSelectedTests('src/runtime/readiness.js\nsrc/runtime/other.js', '2', '9')
  assert.deepEqual(calls, [...gating, ...packaging])
})

test('a non-numeric shard count is ignored instead of aborting', { skip }, () => {
  const calls = runSelectedTests('src/runtime/readiness.js', 'abc', '0')
  assert.deepEqual(calls, [...gating,
    'node --test test/readiness.test.js',
    ...packaging])
})

test('a valid shard pair still splits the selected unit tests', { skip }, () => {
  const narrow = 'src/runtime/readiness.js\nsrc/runtime/other.js'
  // With two shards the spec shard takes one, so a unit split needs a wider
  // count: 6 leaves 2 unit shards and 4 spec shards.
  const first = runSelectedTests(narrow, '6', '0')
  assert.deepEqual(first, [...gating, 'node --test test/other.test.js', ...packaging])
  const second = runSelectedTests(narrow, '6', '1')
  assert.deepEqual(second, [...gating, 'node --test test/readiness.test.js', ...packaging])
})

// A malformed index used to make `[ -ge ]` fail, drop every selected test and
// still exit 0. Each of these must behave like "no sharding": keep the whole
// selection, because a bad supervisor value may only widen the run.
for (const index of ['x', '1st', '-1', '008', '1 ', '2x']) {
  test(`a malformed shard index (${index}) keeps the whole selection`, { skip }, () => {
    const calls = runSelectedTests('src/runtime/readiness.js\nsrc/runtime/other.js', '2', index)
    assert.deepEqual(calls, [...gating, ...bothUnits, ...packaging])
  })
}

// All digits is not enough: a value longer than the shell's integer type makes
// `[ "$shard_index" -ge "$unit_shards" ]` print "Illegal number" and answer
// false, which takes the unit branch with no matching modulo and drops every
// selected test. Both values must be treated as unshardable instead.
for (const digits of ['99999999999999999999', '4294967296', '1000000000']) {
  test(`an oversized shard index (${digits}) keeps the whole selection`, { skip }, () => {
    const calls = runSelectedTests('src/runtime/readiness.js\nsrc/runtime/other.js', '2', digits)
    assert.deepEqual(calls, [...gating, ...bothUnits, ...packaging])
  })
}

test('an oversized shard index still keeps the parity sweep', { skip }, () => {
  const { calls, stderr } = runEntrypoint('vendor-cache/effects/glow.js\nsrc/runtime/readiness.js', '2', '99999999999999999999')
  assert.doesNotMatch(stderr, /Illegal number|arithmetic syntax error/)
  assert.deepEqual(calls, [...gating,
    'node --test test/readiness.test.js',
    'npm run build',
    'parity-summary glow',
    'npm pack --dry-run'])
})

test('an oversized shard count is ignored instead of aborting', { skip }, () => {
  const { calls, stderr } = runEntrypoint('src/runtime/readiness.js\nsrc/runtime/other.js', '99999999999999999999', '1')
  assert.doesNotMatch(stderr, /Illegal number|arithmetic syntax error/)
  assert.deepEqual(calls, [...gating, ...bothUnits, ...packaging])
})

// The length bound must not swallow values that are still safe to compare, so
// a multi-digit count has to keep splitting. Anything from 6 up leaves two unit
// shards, so index 0 is `other` and index 1 is `readiness` no matter how wide
// the count is. A bound tightened to one digit (or two) would turn every value
// below into "no sharding" and fail here while the rest of the suite stays
// green.
for (const count of ['10', '12', '100', '999999999']) {
  test(`a multi-digit shard count (${count}) still splits the unit shards`, { skip }, () => {
    const narrow = 'src/runtime/readiness.js\nsrc/runtime/other.js'
    const first = runEntrypoint(narrow, count, '0')
    assert.doesNotMatch(first.stderr, /Illegal number|arithmetic syntax error/)
    assert.deepEqual(first.calls, [...gating, 'node --test test/other.test.js', ...packaging])
    const second = runEntrypoint(narrow, count, '1')
    assert.doesNotMatch(second.stderr, /Illegal number|arithmetic syntax error/)
    assert.deepEqual(second.calls, [...gating, 'node --test test/readiness.test.js', ...packaging])
  })
}

// The length bound is a boundary, not a one-way gate: nine digits must still be
// compared and sharded, ten must be rejected and widen the run to the whole
// selection. Accepting ten lets `test` overflow and print "Illegal number";
// rejecting nine would stop sharding any wide run. Both sides assert a zero
// exit, so a widening fallback that also aborts cannot pass.
test('the shard length bound splits at ten digits', { skip }, () => {
  const narrow = 'src/runtime/readiness.js\nsrc/runtime/other.js'
  const nine = runEntrypoint(narrow, '999999999', '1')
  assert.equal(nine.status, 0)
  assert.doesNotMatch(nine.stderr, /Illegal number|arithmetic syntax error/)
  assert.deepEqual(nine.calls, [...gating, 'node --test test/readiness.test.js', ...packaging])
  const ten = runEntrypoint(narrow, '1000000000', '0')
  assert.equal(ten.status, 0)
  assert.doesNotMatch(ten.stderr, /Illegal number|arithmetic syntax error/)
  assert.deepEqual(ten.calls, [...gating, ...bothUnits, ...packaging])
})

// The last unit shard is index unit_shards-1, so index 2 of a 12-shard run is
// the first spec shard: it must not fall back to the whole unit suite, and with
// no browser spec selected it runs no tests at all.
test('the first spec shard of a multi-digit count runs no unit tests', { skip }, () => {
  const calls = runSelectedTests('src/runtime/readiness.js\nsrc/runtime/other.js', '12', '2')
  assert.deepEqual(calls, [...gating, ...packaging])
})

test('a malformed shard index still keeps the parity sweep', { skip }, () => {
  const calls = runSelectedTests('vendor-cache/effects/glow.js\nsrc/runtime/readiness.js\r', '2', 'x')
  assert.deepEqual(calls, [...gating,
    'node --test test/readiness.test.js',
    'npm run build',
    'parity-summary glow',
    'npm pack --dry-run'])
})

test('a shard index with a single shard does not split', { skip }, () => {
  const calls = runSelectedTests('src/runtime/readiness.js\nsrc/runtime/other.js', '1', '0')
  assert.deepEqual(calls, [...gating, ...bothUnits, ...packaging])
})

test('a changed browser spec runs through Playwright on its shard', { skip }, () => {
  const calls = runSelectedTests('test/browser/placeholder.spec.js', '2', '1')
  assert.deepEqual(calls, [...gating,
    'npx playwright install chromium',
    'npx playwright test test/browser/placeholder.spec.js',
    ...packaging])
})

// Guards the guard: every `doesNotMatch(stderr, ...)` above is only meaningful
// if stderr is really captured. A copy of the entrypoint that prints a shard
// error to stderr must surface it, or those assertions are dead code that would
// stay green if the entrypoint started shouting to stderr. The call list also
// has to match, so the noisy copy is proven to have run to the end.
test('stderr from the entrypoint is really captured', { skip }, () => {
  const root = mkdtempSync(join(fixtureBase, '.cables-test-noisy-'))
  try {
    const noisy = join(root, 'noisy-test.sh')
    const noise = 'Illegal number: 99999999999999999999'
    writeFileSync(noisy,
      `${readFileSync(entrypoint, 'utf8')}\nprintf '%s\\n' '${noise}' >&2\n`)
    const { calls, stderr } = runEntrypoint('src/runtime/readiness.js', '', '', noisy)
    assert.match(stderr, /Illegal number/)
    assert.deepEqual(calls, [...gating, 'node --test test/readiness.test.js', ...packaging])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
