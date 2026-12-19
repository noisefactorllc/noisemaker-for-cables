import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const entrypoint = fileURLToPath(new URL('../scripts/test', import.meta.url))

function runSelectedTests(changedFiles, shardCount = '', shardIndex = '') {
  const root = mkdtempSync(join(tmpdir(), 'cables-test-shard-'))
  try {
    const bin = join(root, 'bin')
    mkdirSync(bin)
    mkdirSync(join(root, 'test', 'browser'), { recursive: true })
    mkdirSync(join(root, 'parity'), { recursive: true })
    writeFileSync(join(root, 'test', 'readiness.test.js'), 'readiness.js\n')
    writeFileSync(join(root, 'test', 'other.test.js'), 'other.js\n')
    writeFileSync(join(root, 'test', 'browser', 'placeholder.spec.js'), 'browser.js\n')
    writeFileSync(join(root, 'test', 'browser', 'full-catalog.spec.js'), 'catalog.js\n')
    writeFileSync(join(root, 'parity', 'coverage-matrix.json'),
      JSON.stringify({ denominator: { catalogEffects: 210, renderedAndCompared: 210, compileOnly: [] } }))
    for (const command of ['npm', 'node']) {
      writeFileSync(join(bin, command),
        `#!/bin/sh\nprintf '${command} %s\\n' "$*" >> "$NM_TEST_CALLS"\n` +
        'if [ -n "${NM_CATALOG_BATCH_START:-}" ]; then\n' +
        `  printf 'catalog %s-%s\\n' "$NM_CATALOG_BATCH_START" "$NM_CATALOG_BATCH_END" >> "$NM_TEST_CALLS"\nfi\n`,
        { mode: 0o755 })
    }
    const callsFile = join(root, 'calls.txt')
    execFileSync('sh', [entrypoint], {
      cwd: root,
      env: {
        ...process.env,
        NM_CHANGED_FILES: changedFiles,
        NM_SHARD_COUNT: shardCount,
        NM_SHARD_INDEX: shardIndex,
        NM_TEST_CALLS: callsFile,
        PATH: `${bin}:${process.env.PATH}`,
      },
    })
    return readFileSync(callsFile, 'utf8').trim().split('\n')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('empty selected shard does not run the full unit suite', () => {
  const calls = runSelectedTests('src/runtime/readiness.js', '4', '3')
  assert.deepEqual(calls, [
    'npm run vendor:verify',
    'npm run build',
    'npm pack --dry-run',
  ])
})

test('zero matches before sharding still falls back to the full unit suite', () => {
  const calls = runSelectedTests('scripts/test')
  assert.equal(calls[0], 'npm run vendor:verify')
  assert.match(calls[1], /^node --test test\/.*\.test\.js/)
  assert.deepEqual(calls.slice(2), ['npm run build', 'npm pack --dry-run'])
})

test('sharded specs take one Playwright shard of the whole spec list', () => {
  const calls = runSelectedTests('src/runtime/browser.js', '4', '1')
  assert.deepEqual(calls.slice(0, 1), ['npm run vendor:verify'])
  assert.match(calls[1], /npx playwright install chromium$/)
  assert.match(calls[2], /playwright test --shard=2\/4 test\/browser\/placeholder\.spec\.js$/)
  assert.deepEqual(calls.slice(3), ['npm run build', 'npm pack --dry-run'])

  const mixed = runSelectedTests('src/runtime/readiness.js\nsrc/runtime/browser.js', '2', '0')
  assert.deepEqual(mixed.slice(0, 2), ['npm run vendor:verify', 'node --test test/readiness.test.js'])
  assert.match(mixed[2], /npx playwright install chromium$/)
  assert.match(mixed[3], /playwright test --shard=1\/2 test\/browser\/placeholder\.spec\.js$/)
  assert.deepEqual(mixed.slice(4), ['npm run build', 'npm pack --dry-run'])
})

test('an empty unsharded selection still runs the full unit suite', () => {
  const calls = runSelectedTests('src/runtime/nothing-matches.js')
  assert.equal(calls[0], 'npm run vendor:verify')
  assert.match(calls[1], /^node --test test\/.*\.test\.js/)
  assert.deepEqual(calls.slice(2), ['npm run build', 'npm pack --dry-run'])
})

test('a spec-only selection runs no unit test file', () => {
  const calls = runSelectedTests('src/runtime/browser.js')
  assert.equal(calls[0], 'npm run vendor:verify')
  assert.match(calls[1], /npx playwright install chromium$/)
  assert.match(calls[2], /playwright test test\/browser\/placeholder\.spec\.js$/)
  assert.deepEqual(calls.slice(3), ['npm run build', 'npm pack --dry-run'])
})
test('the catalog sweep renders one catalog slice per shard', () => {
  const calls = runSelectedTests('src/runtime/catalog.js\nsrc/runtime/browser.js', '4', '2')
  assert.equal(calls[0], 'npm run vendor:verify')
  assert.match(calls[1], /npx playwright install chromium$/)
  assert.match(calls[2], /playwright test --shard=3\/4 test\/browser\/placeholder\.spec\.js$/)
  assert.match(calls[3], /playwright test test\/browser\/full-catalog\.spec\.js$/)
  // 210 effects over 4 shards: shard 2 renders 106 to 158.
  assert.equal(calls[4], 'catalog 106-159')
  assert.deepEqual(calls.slice(5), ['npm run build', 'npm pack --dry-run'])
})
