import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { test } from 'node:test'

import { stopChild } from '../tools/lib/stop-child.js'

// Succeeds on the next microtask, like the fake clocks below: the code under
// test awaits it, so no real waiting is needed.
const immediate = async () => {}

function unfinished(promise, milliseconds = 100) {
  let done = false
  promise.then(() => { done = true }, () => { done = true })
  return new Promise((resolve) => setTimeout(() => resolve(done), milliseconds))
}

test('waits for child exit after escalating from SIGTERM to SIGKILL', async () => {
  const child = new EventEmitter()
  const signals = []
  let elapseGrace
  let observeSigkill

  child.exitCode = null
  const sigkillSent = new Promise((resolve) => {
    observeSigkill = resolve
  })
  child.kill = (signal) => {
    signals.push(signal)
    if (signal === 'SIGKILL') observeSigkill()
    return true
  }

  const delay = () => new Promise((resolve) => {
    elapseGrace = resolve
  })
  let settled = false
  const stopped = stopChild(child, { delay, graceMilliseconds: 5 }).then(() => {
    settled = true
  })

  await Promise.resolve()
  assert.deepEqual(signals, ['SIGTERM'])
  assert.equal(settled, false)

  elapseGrace()
  await sigkillSent
  assert.deepEqual(signals, ['SIGTERM', 'SIGKILL'])
  assert.equal(settled, false, 'stopChild resolved before the SIGKILL exit event')

  child.exitCode = 0
  child.emit('exit', 0, 'SIGKILL')
  await stopped
  assert.equal(settled, true)
})

test('releases the child stdio pipes once the child is gone', async () => {
  const destroyed = []
  const stream = (name) => ({ destroy: () => destroyed.push(name) })
  const exitedChild = Object.assign(new EventEmitter(), {
    exitCode: 0,
    stderr: stream('stderr'),
    stdin: null,
    stdout: stream('stdout'),
  })
  await stopChild(exitedChild)
  assert.deepEqual(destroyed.sort(), ['stderr', 'stdout'])

  destroyed.length = 0
  const runningChild = Object.assign(new EventEmitter(), {
    exitCode: null,
    stderr: stream('stderr'),
    stdout: stream('stdout'),
  })
  runningChild.kill = () => {
    runningChild.exitCode = 0
    runningChild.emit('exit', 0, null)
    return true
  }
  await stopChild(runningChild, { delay: () => new Promise(() => {}) })
  assert.deepEqual(destroyed.sort(), ['stderr', 'stdout'])
})

test('ends the whole process tree on Windows before waiting for exit', async () => {
  const child = Object.assign(new EventEmitter(), { exitCode: null, pid: 4242 })
  const signals = []
  const trees = []
  child.kill = (signal) => {
    signals.push(signal)
    return true
  }
  const killTree = async (pid) => {
    trees.push(pid)
    child.exitCode = 1
    child.emit('exit', 1, null)
    return true
  }
  await stopChild(child, { platform: 'win32', killTree, delay: () => new Promise(() => {}) })
  assert.deepEqual(trees, [4242])
  assert.deepEqual(signals, [], 'a tree kill must not fall back to signalling the main process alone')
})

test('falls back to SIGKILL on Windows when the tree kill leaves the child running', async () => {
  const child = Object.assign(new EventEmitter(), { exitCode: null, pid: 4243 })
  const signals = []
  child.kill = (signal) => {
    signals.push(signal)
    if (signal === 'SIGKILL') {
      child.exitCode = 1
      child.emit('exit', 1, 'SIGKILL')
    }
    return true
  }
  await stopChild(child, { platform: 'win32', killTree: async () => false, delay: async () => {} })
  assert.deepEqual(signals, ['SIGKILL'])
})

test('signals the main process directly off Windows', async () => {
  const child = Object.assign(new EventEmitter(), { exitCode: null, pid: 4244 })
  const signals = []
  const trees = []
  child.kill = (signal) => {
    signals.push(signal)
    child.exitCode = 0
    child.emit('exit', 0, signal)
    return true
  }
  await stopChild(child, {
    platform: 'darwin',
    killTree: async (pid) => trees.push(pid),
    delay: () => new Promise(() => {}),
  })
  assert.deepEqual(signals, ['SIGTERM'])
  assert.deepEqual(trees, [])
})

// taskkill needs a real pid, and the guard only accepts an integer: a child
// that never launched has no pid, and a non-numeric one must not reach execFile
// as "taskkill /PID undefined".
test('does not run the tree kill without an integer pid', async () => {
  for (const pid of [undefined, null, NaN, '4245', 4245.5]) {
    const child = Object.assign(new EventEmitter(), { exitCode: null, pid })
    const trees = []
    const signals = []
    child.kill = (signal) => {
      signals.push(signal)
      child.exitCode = 0
      child.emit('exit', 0, signal)
      return true
    }
    await stopChild(child, {
      platform: 'win32',
      killTree: async (value) => trees.push(value),
      delay: () => new Promise(() => {}),
    })
    assert.deepEqual(trees, [], `killTree ran for pid ${String(pid)}`)
    assert.deepEqual(signals, ['SIGTERM'], `pid ${String(pid)} was not signalled directly`)
  }
})

// A child that never launches (ENOENT, EACCES) emits 'error' and 'close' but
// never 'exit'. Cleanup must settle instead of hanging the runner.
test('settles when a child that never launched emits error', async () => {
  const child = spawn('/nonexistent-cables-standalone-binary', [])
  child.on('error', () => {})
  assert.equal(
    await unfinished(stopChild(child, { delay: immediate })),
    true,
    'stopChild never settled for a child that failed to launch',
  )
})

test('settles for a launch error that landed before cleanup ran', async () => {
  const child = spawn('/nonexistent-cables-standalone-binary', [])
  child.on('error', () => {})
  await new Promise((resolve) => child.once('close', resolve))
  assert.equal(await unfinished(stopChild(child, { delay: immediate })), true)
})

// Node reports a running child's error without ending it, so only the missing
// pid marks a child that never started; a live one must still be waited for.
test('waits for exit when a child that did start emits an error', async () => {
  const child = Object.assign(new EventEmitter(), { exitCode: null, pid: 5150 })
  const signals = []
  child.kill = (signal) => {
    signals.push(signal)
    return true
  }
  const stopped = stopChild(child, { delay: () => new Promise(() => {}) })
  child.emit('error', new Error('child reported an error while running'))
  assert.equal(await unfinished(stopped), false, 'a running child was treated as gone after an error')

  child.exitCode = 0
  child.emit('exit', 0, null)
  await stopped
  assert.deepEqual(signals, ['SIGTERM'])
})

// kill() returning false means the signal was not delivered: the wait after
// the escalation must be bounded, or the caller hangs for the whole job.
test('stops waiting when the escalation signal cannot be delivered', async () => {
  const destroyed = []
  const child = Object.assign(new EventEmitter(), {
    exitCode: null,
    pid: 5151,
    stderr: { destroy: () => destroyed.push('stderr') },
    stdout: { destroy: () => destroyed.push('stdout') },
  })
  const signals = []
  child.kill = (signal) => {
    signals.push(signal)
    return false
  }
  assert.equal(
    await unfinished(stopChild(child, { delay: immediate })),
    true,
    'stopChild kept waiting for a child that never exits',
  )
  assert.deepEqual(signals, ['SIGTERM', 'SIGKILL'])
  assert.deepEqual(destroyed.sort(), ['stderr', 'stdout'], 'the abandoned pipes were not released')
})

// Even a delivered SIGKILL can leave a wedged child alive. Cleanup gives up on
// the escalation grace rather than hanging; that child may then outlive the
// runner (a known orphan risk), so its pipes are released here regardless.
test('settles for a child wedged after SIGKILL without holding the runner', async () => {
  const destroyed = []
  const child = Object.assign(new EventEmitter(), {
    exitCode: null,
    pid: 5153,
    stderr: { destroy: () => destroyed.push('stderr') },
    stdout: { destroy: () => destroyed.push('stdout') },
  })
  const signals = []
  child.kill = (signal) => {
    signals.push(signal)
    return true
  }
  assert.equal(await unfinished(stopChild(child, { delay: immediate })), true, 'a wedged child held stopChild forever')
  assert.deepEqual(signals, ['SIGTERM', 'SIGKILL'])
  assert.deepEqual(destroyed.sort(), ['stderr', 'stdout'])
})

// A child that exited by signal has no exitCode; cleanup must not signal it
// again nor wait for an exit event that already fired.
test('releases a child that exited by signal without signalling it', async () => {
  const destroyed = []
  const child = Object.assign(new EventEmitter(), {
    exitCode: null,
    pid: 5152,
    signalCode: 'SIGTERM',
    stdin: null,
    stderr: { destroy: () => destroyed.push('stderr') },
    stdout: { destroy: () => destroyed.push('stdout') },
  })
  child.kill = () => assert.fail('an already-exited child was signalled')
  assert.equal(await unfinished(stopChild(child, { delay: immediate })), true)
  assert.deepEqual(destroyed.sort(), ['stderr', 'stdout'])
})
