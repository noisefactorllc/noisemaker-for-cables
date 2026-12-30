import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readFileSync as readFileSyncNode } from 'node:fs'

const script = fileURLToPath(new URL('../scripts/parity-summary', import.meta.url))
const catalogEffects = JSON.parse(readFileSyncNode(fileURLToPath(new URL('../parity/coverage-matrix.json', import.meta.url)), 'utf8')).denominator.catalogEffects
const catalogIds = Object.keys(JSON.parse(readFileSyncNode(
  fileURLToPath(new URL('../vendor-cache/effects/manifest.json', import.meta.url)), 'utf8',
))).sort()

// Runs the entrypoint with an unrunnable browser so it aborts, and returns the
// last stdout line parsed as the PARITY-SUMMARY counts plus the exit code.
const abortedSummary = async (args) => {
  const child = spawn(process.execPath, [script, ...args], {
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
  return { code, counts: JSON.parse(summaryLine.slice('PARITY-SUMMARY '.length)) }
}

test('a full-catalog abort still reports the authority denominator', async () => {
  // Force an abort after the script's own startup work: an invalid
  // PLAYWRIGHT_BROWSERS_PATH makes chromium.launch throw (or, in environments
  // that forbid binding sockets, the fixture dev server exits before
  // readiness and aborts immediately). Either way the abort summary must keep
  // the no-argument denominator — the authority catalog's own case count — instead
  // of reporting expected 0.
  const { code, counts } = await abortedSummary([])
  assert.equal(counts.expected, catalogEffects)
  assert.equal(counts.executed, 0)
  assert.equal(counts.fail, 1)
  assert.equal(code, 1)
}, { timeout: 120_000 })

test('repeated requested ids are one case, not a doubled denominator', async () => {
  // A case id given twice names one case: the rendered run already collapses
  // duplicates into its target list, so the abort denominator must agree with
  // it instead of counting the same case twice.
  const id = catalogIds[5]
  const { code, counts } = await abortedSummary([id, id])
  assert.equal(counts.expected, 1, `expected one case for a repeated id, got ${counts.expected}`)
  assert.equal(counts.missing, 0)
  assert.equal(counts.executed, 0)
  assert.equal(counts.fail, 1)
  assert.equal(code, 1)
}, { timeout: 120_000 })
