import assert from 'node:assert/strict'
import { test } from 'node:test'

import { graphicsFlags } from '../tools/lib/graphics-flags.js'

const SWIFTSHADER = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const LINUX = [...SWIFTSHADER, '--disable-dev-shm-usage']

test('Linux renders through SwiftShader with the container /dev/shm workaround', () => {
  for (const ci of [true, false]) {
    assert.deepEqual(graphicsFlags({ platform: 'linux', arch: 'x64', ci }), [...SWIFTSHADER, '--disable-dev-shm-usage'])
  }
})

test('Intel macOS CI runners have no usable GPU and render through SwiftShader', () => {
  assert.deepEqual(graphicsFlags({ platform: 'darwin', arch: 'x64', ci: true }), SWIFTSHADER)
})

test('Apple-silicon macOS renders on its Apple GPU through ANGLE Metal, in CI and outside it', () => {
  // Cables Standalone 0.11.0 (Electron 31) cannot create a WebGL context on
  // SwiftShader on GitHub's macos-15 arm64 runner; the runner's virtual
  // Apple GPU is the Metal device Apple-silicon users render on.
  assert.deepEqual(graphicsFlags({ platform: 'darwin', arch: 'arm64', ci: true }), [])
  assert.deepEqual(graphicsFlags({ platform: 'darwin', arch: 'arm64', ci: false }), [])
})

test('macOS outside CI and Windows use the host GPU', () => {
  assert.deepEqual(graphicsFlags({ platform: 'darwin', arch: 'x64', ci: false }), [])
  assert.deepEqual(graphicsFlags({ platform: 'win32', arch: 'x64', ci: true }), [])
})

// The callers splat the result straight into an argv array, so every call has
// to hand back a fresh list: one launch mutating its copy must not add a switch
// to the next instance.
test('each call returns its own array', () => {
  const first = graphicsFlags({ platform: 'linux', arch: 'x64', ci: false })
  first.push('--mutated-by-caller')
  assert.deepEqual(
    graphicsFlags({ platform: 'linux', arch: 'x64', ci: false }),
    [...SWIFTSHADER, '--disable-dev-shm-usage'],
  )
})

// With ci omitted the CI decision is read from the environment at call time,
// not at import time, and an empty CI= counts as "not CI".
test('omitting ci reads the environment per call', () => {
  const previous = process.env.CI
  try {
    process.env.CI = '1'
    assert.deepEqual(graphicsFlags({ platform: 'darwin', arch: 'x64' }), SWIFTSHADER)
    process.env.CI = ''
    assert.deepEqual(graphicsFlags({ platform: 'darwin', arch: 'x64' }), [])
    delete process.env.CI
    assert.deepEqual(graphicsFlags({ platform: 'darwin', arch: 'x64' }), [])
  } finally {
    if (previous === undefined) delete process.env.CI
    else process.env.CI = previous
  }
})

// Linux is software-rendered on every architecture, so the flags never depend
// on arch there.
test('Linux ignores arch', () => {
  assert.deepEqual(
    graphicsFlags({ platform: 'linux', arch: 'arm64', ci: false }),
    [...SWIFTSHADER, '--disable-dev-shm-usage'],
  )
})

// An explicit ci must win over whatever CI variable the host happens to
// export, in both directions, or a runner without CI= silently renders on no
// GPU. Only the ci argument is under test here: the host platform and arch are
// always passed explicitly so the assertion holds on every machine.
test('an explicit ci overrides the environment in both directions', () => {
  const previous = process.env.CI
  try {
    process.env.CI = '1'
    assert.deepEqual(graphicsFlags({ platform: 'darwin', arch: 'x64', ci: false }), [])
    assert.deepEqual(graphicsFlags({ platform: 'darwin', arch: 'arm64', ci: false }), [])
    delete process.env.CI
    assert.deepEqual(graphicsFlags({ platform: 'darwin', arch: 'x64', ci: true }), SWIFTSHADER)
    assert.deepEqual(graphicsFlags({ platform: 'win32', arch: 'x64', ci: false }), [])
  } finally {
    if (previous === undefined) delete process.env.CI
    else process.env.CI = previous
  }
})

// Only the exact string 'arm64' is treated as Apple silicon; every other
// Darwin arch spelling in CI is a machine without a usable GPU.
test('Darwin outside arm64 uses SwiftShader in CI whatever the arch spelling', () => {
  for (const arch of ['x64', 'ia32', 'x86_64', 'arm', '']) {
    assert.deepEqual(graphicsFlags({ platform: 'darwin', arch, ci: true }), SWIFTSHADER, `arch ${JSON.stringify(arch)}`)
  }
})

// The smoke calls this with no arguments and with a partial object; both must
// fall back to the running host and always hand back a splattable array.
test('defaults come from the running host and always return an array', () => {
  const previous = process.env.CI
  try {
    for (const ci of ['1', '']) {
      process.env.CI = ci
      const expected = process.platform === 'linux'
        ? LINUX
        : process.platform === 'darwin' && Boolean(ci) && process.arch !== 'arm64' ? SWIFTSHADER : []
      assert.deepEqual(graphicsFlags(), expected)
      assert.deepEqual(graphicsFlags({}), expected)
      assert.equal(Array.isArray(graphicsFlags()), true)
    }
  } finally {
    if (previous === undefined) delete process.env.CI
    else process.env.CI = previous
  }
})

// An unknown platform is not a GPU-less one, and arch-only or ci-only callers
// still get the Linux workaround when the host is Linux.
test('an unrelated platform gets no switches', () => {
  assert.deepEqual(graphicsFlags({ platform: 'freebsd', arch: 'x64', ci: true }), [])
  assert.deepEqual(graphicsFlags({ platform: 'aix', arch: 'arm64', ci: true }), [])
})
