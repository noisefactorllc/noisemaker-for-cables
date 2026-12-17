import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readFileSync as readFileSyncNode } from 'node:fs'

const script = fileURLToPath(new URL('../scripts/parity-summary', import.meta.url))
const catalogEffects = JSON.parse(readFileSyncNode(fileURLToPath(new URL('../parity/coverage-matrix.json', import.meta.url)), 'utf8')).denominator.catalogEffects

test('a full-catalog abort still reports the authority denominator', async () => {
  // Force an abort after the script's own startup work: an invalid
  // PLAYWRIGHT_BROWSERS_PATH makes chromium.launch throw (or, in environments
  // that forbid binding sockets, the fixture dev server exits before
  // readiness and aborts immediately). Either way the abort summary must keep
  // the no-argument denominator — the authority catalog's own case count — instead
  // of reporting expected 0.
  const child = spawn(process.execPath, [script], {
    env: {
      ...process.env,
      PLAYWRIGHT_BROWSERS_PATH: '/nonexistent-parity-summary-browsers',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let stdout = ''
  child.stdout.on('data', (chunk) => { stdout += chunk })
  const code = await new Promise((resolve) => child.on('close', resolve))
  const summaryLine = stdout.trim().split('\n').pop()
  assert.match(summaryLine, /^PARITY-SUMMARY /)
  const counts = JSON.parse(summaryLine.slice('PARITY-SUMMARY '.length))
  assert.equal(counts.expected, catalogEffects)
  assert.equal(counts.executed, 0)
  assert.equal(counts.fail, 1)
  assert.equal(code, 1)
}, { timeout: 120_000 })