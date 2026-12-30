import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  isDriverPerformanceNotice,
  isRenderErrorLine,
  renderErrorLines,
} from '../tools/lib/render-error-lines.js'

// The Apple M4 physical-GPU leg reports this driver advice under a WebGL
// context tag.
const performanceNotice =
  '[.WebGL-0x13000158d00]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): ' +
  'GPU stall due to ReadPixels'

test('physical-GPU driver performance notices are not render errors', () => {
  assert.equal(isRenderErrorLine(performanceNotice), false)
  assert.equal(isRenderErrorLine('[.WebGL-0x1]GL Driver Message (OpenGL, Performance, 0, Medium): Program undergoing recompile'), false)
  assert.deepEqual(renderErrorLines([performanceNotice, performanceNotice]), [])
  assert.equal(isDriverPerformanceNotice(performanceNotice), true)
  assert.equal(isDriverPerformanceNotice('[.WebGL-0x1]GL Driver Message (OpenGL, Error, 0, High): x'), false)
})

test('driver messages of other types still fail the smoke', () => {
  const driverError = '[.WebGL-0x1]GL Driver Message (OpenGL, Error, GL_INVALID_OPERATION, High): glDrawArrays: no program'
  const undefinedBehavior = '[.WebGL-0x1]GL Driver Message (OpenGL, Undefined behavior, 0, High): feedback loop'
  assert.equal(isRenderErrorLine(driverError), true)
  assert.equal(isRenderErrorLine(undefinedBehavior), true)
})

test('WebGL errors from a broken shader or draw still fail the smoke', () => {
  const lines = [
    '[.WebGL-0x1]GL_INVALID_OPERATION: glDrawArrays: no valid shader program in use',
    '[.WebGL-0x1]RENDER WARNING: there is no texture bound to the unit 0',
    'WebGL: INVALID_VALUE: uniform4fv: invalid location',
    '[0x1]GL ERROR :GL_INVALID_FRAMEBUFFER_OPERATION : glClear: framebuffer incomplete',
    'Uncaught (in promise) Error: shader compile failed',
    'Unhandled promise rejection: TypeError',
  ]
  assert.deepEqual(renderErrorLines(lines), lines)
})

test('only the driver message type decides, not the payload text', () => {
  // The same payload as an error-severity driver message must fail the smoke,
  // and a payload that names a WebGL error does not rescue a notice.
  assert.equal(
    isRenderErrorLine('[.WebGL-0x1]GL Driver Message (OpenGL, Error, 0, High): GPU stall due to ReadPixels'),
    true,
  )
  assert.equal(
    isRenderErrorLine('[.WebGL-0x1]GL Driver Message (OpenGL, Performance, 0, High): WebGL: INVALID_ENUM: glTexImage2D'),
    false,
  )
  // Chromium repeats a notice with this suffix and drops the WebGL tag.
  assert.equal(
    isDriverPerformanceNotice('GL Driver Message (OpenGL, Performance, 0, High): GPU stall due to ReadPixels (this message will no longer repeat)'),
    true,
  )
  assert.equal(
    isRenderErrorLine('GL Driver Message (OpenGL, Performance, 0, High): GPU stall due to ReadPixels (this message will no longer repeat)'),
    false,
  )
  // A type that merely starts with "Performance" is not the type itself.
  assert.equal(
    isRenderErrorLine('[.WebGL-0x1]GL Driver Message (OpenGL, PerformanceX, 0, High): WebGL error'),
    true,
  )
})

test('untagged out-of-memory errors fail, compile logs and empty lines do not', () => {
  // Chromium emits this one WebGL error kind without the `.WebGL-` prefix.
  assert.equal(isRenderErrorLine('GL_OUT_OF_MEMORY: In RenderbufferStorageMultisample'), true)
  assert.equal(isRenderErrorLine('[.WebGL-0x1]GL_OUT_OF_MEMORY: glTexImage2D: out of memory'), true)
  // A GLSL compile log is a shader diagnostic, not one of the classified errors.
  assert.equal(isRenderErrorLine('ERROR: 0:12: syntax error'), false)
  // Falsy items are filtered without throwing, so a save with no output is safe.
  assert.deepEqual(renderErrorLines(['', '', 'GL_OUT_OF_MEMORY: x']), ['GL_OUT_OF_MEMORY: x'])
})

test('the driver message type field alone decides, whatever the payload holds', () => {
  // A payload that names the notice type does not make an error-severity message a notice.
  const spoofedPayload =
    'GL Driver Message (OpenGL, Error, 0, High): (something, Performance, x) GL_INVALID_OPERATION'
  assert.equal(isDriverPerformanceNotice(spoofedPayload), false)
  assert.equal(isRenderErrorLine(spoofedPayload), true)
  // The type field is matched whole (so `PerformanceX` is not it) and case-insensitively.
  assert.equal(isDriverPerformanceNotice('GL Driver Message (OpenGL,PERFORMANCE,0,High): x'), true)
  assert.equal(
    isDriverPerformanceNotice('GL Driver Message (OpenGL, Performance, 0, High): (nested) GPU stall'),
    true,
  )
  // No header, or a header without a type field, is never a notice.
  assert.equal(isDriverPerformanceNotice('GPU stall due to ReadPixels'), false)
  assert.equal(isDriverPerformanceNotice('GL Driver Message (Performance)'), false)
})

test('an error line that only quotes a notice header later is still a render error', () => {
  // Only a header that opens the line (after an optional context tag) marks the
  // whole line as advice. A real error whose payload echoes a notice header must
  // not be suppressed, or the smoke silently loses a failure.
  const quotedUntagged =
    'GL Driver Message (OpenGL, Error, 0, High): saw GL Driver Message (OpenGL, Performance, 0, High) GL_INVALID_OPERATION'
  const quotedTagged =
    '[.WebGL-0x1]GL_INVALID_OPERATION: glDrawArrays: earlier GL Driver Message (OpenGL, Performance, 0, High): stall'
  const trailingNotice =
    '[.WebGL-0x1]GL_OUT_OF_MEMORY: glTexImage2D: GL Driver Message (OpenGL, Performance, 0, High)'

  assert.equal(isDriverPerformanceNotice(quotedUntagged), false)
  assert.equal(isDriverPerformanceNotice(quotedTagged), false)
  assert.equal(isDriverPerformanceNotice(trailingNotice), false)
  assert.deepEqual(renderErrorLines([quotedUntagged, quotedTagged, trailingNotice]), [
    quotedUntagged,
    quotedTagged,
    trailingNotice,
  ])
  // The same header at line start, with or without an optional leading tag, is advice.
  assert.equal(isDriverPerformanceNotice('  GL Driver Message (OpenGL, Performance, 0, High): x'), true)
  assert.equal(isRenderErrorLine('[.WebGL-0x1] GL Driver Message (OpenGL, Performance, 0, High): x'), false)
  // A tag-like prefix before an error header does not hide the error.
  assert.equal(isRenderErrorLine('[.WebGL-0x1] GL Driver Message (OpenGL, Error, 0, High): x'), true)
})

test('a mixed batch keeps order and returns the original strings', () => {
  const failures = [
    'Uncaught (in promise) Error: shader compile failed',
    '[.WebGL-0x1]GL_INVALID_OPERATION: glDrawArrays: no valid shader program in use',
  ]
  const batch = [
    'cables standalone 0.11.3 ready',
    failures[0],
    performanceNotice,
    failures[1],
    '[smoke] done',
  ]
  assert.deepEqual(renderErrorLines(batch), failures)
  assert.equal(renderErrorLines([]).length, 0)
})

test('unrelated editor output is ignored', () => {
  assert.deepEqual(renderErrorLines([
    'cables standalone 0.11.3 ready',
    '[smoke] booting reload instance',
    'loaded op Ops.Extension.Noisemaker.Program',
  ]), [])
})
