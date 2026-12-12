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
    writeFileSync(join(root, 'test', 'readiness.test.js'), 'readiness.js\n')
    writeFileSync(join(root, 'test', 'other.test.js'), 'other.js\n')
    writeFileSync(join(root, 'test', 'browser', 'placeholder.spec.js'), 'browser.js\n')
    for (const command of ['npm', 'node']) {
      writeFileSync(join(bin, command),
        `#!/bin/sh\nprintf '${command} %s\\n' "$*" >> "$NM_TEST_CALLS"\n`,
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
