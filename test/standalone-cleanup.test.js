import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

test('temporary Standalone cleanup requests bounded recursive ENOTEMPTY retries', async () => {
  const cleanupModule = await import('../tools/lib/remove-temporary-directory.js')
  const calls = []

  await cleanupModule.removeTemporaryDirectory('/tmp/cables-profile', {
    remove: async (...args) => calls.push(args),
  })

  assert.deepEqual(calls, [[
    '/tmp/cables-profile',
    {
      force: true,
      maxRetries: 10,
      recursive: true,
      retryDelay: 100,
    },
  ]])
})

test('temporary Standalone cleanup propagates a persistent failure after Node exhausts retries', async () => {
  const cleanupModule = await import('../tools/lib/remove-temporary-directory.js')
  const persistent = Object.assign(new Error('profile remains non-empty'), { code: 'ENOTEMPTY' })
  let calls = 0

  await assert.rejects(
    cleanupModule.removeTemporaryDirectory('/tmp/cables-profile', {
      remove: async () => {
        calls += 1
        throw persistent
      },
    }),
    (error) => error === persistent,
  )
  assert.equal(calls, 1)
})

test('temporary Standalone cleanup hands each call a fresh, unfrozen option set', async () => {
  const cleanupModule = await import('../tools/lib/remove-temporary-directory.js')
  const seen = []

  await cleanupModule.removeTemporaryDirectory('/tmp/cables-profile', {
    remove: async (path, options) => {
      seen.push({ path, options })
      options.maxRetries = 0
    },
  })
  await cleanupModule.removeTemporaryDirectory('/tmp/cables-profile', {
    remove: async (path, options) => seen.push({ path, options }),
  })

  assert.notEqual(seen[0].options, seen[1].options, 'a first call must not leak its mutation')
  assert.deepEqual(seen[1].options, { force: true, maxRetries: 10, recursive: true, retryDelay: 100 })
})

test('temporary Standalone cleanup resolves the removal result and tolerates a missing path', async () => {
  const cleanupModule = await import('../tools/lib/remove-temporary-directory.js')

  assert.equal(
    await cleanupModule.removeTemporaryDirectory('/tmp/cables-profile', { remove: async () => 'removed' }),
    'removed',
  )
  // `force: true` makes Node's rm resolve on a path that is already gone.
  assert.equal(await cleanupModule.removeTemporaryDirectory('/tmp/cables-profile-does-not-exist'), undefined)
})

test('Standalone finally cleanup block stops after the temp removal attempts', async () => {
  const source = await readFile(
    new URL('../tools/standalone-smoke.mjs', import.meta.url),
    'utf8',
  )
  const block = source.slice(source.lastIndexOf('\n} finally {'))
  const browserClose = block.indexOf('if (browser) await browser.close(')
  const childStop = block.indexOf('if (child) await stopChild(child)')
  const tempRemoval = block.indexOf('await removeTemporaryDirectory(userDataDirectory)')
  const externalRemoval = block.indexOf('await removeTemporaryDirectory(externalOpenDirectory)')

  assert.ok(browserClose >= 0, 'browser close is missing from finally cleanup')
  assert.ok(childStop > browserClose, 'child stop must follow browser close')
  assert.ok(tempRemoval > childStop, 'temp removal must follow awaited child stop')
  assert.ok(externalRemoval > tempRemoval, 'the external open directory is removed after the profile')
})

test('Standalone finally cleanup remains browser close then child stop then retried temp removal', async () => {
  const source = await readFile(
    new URL('../tools/standalone-smoke.mjs', import.meta.url),
    'utf8',
  )
  const browserClose = source.lastIndexOf('if (browser) await browser.close(')
  const childStop = source.lastIndexOf('if (child) await stopChild(child)')
  const tempRemoval = source.lastIndexOf('await removeTemporaryDirectory(userDataDirectory)')

  assert.ok(browserClose >= 0, 'browser close is missing from finally cleanup')
  assert.ok(childStop > browserClose, 'child stop must follow browser close')
  assert.ok(tempRemoval > childStop, 'temp removal must follow awaited child stop')
})
