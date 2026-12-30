// Edge cases for the controller error formatter. Every throw site this module
// translates is outside its control: compiler records, host refusals, and plain
// objects a caller assembled. The formatter therefore has to survive malformed
// input, must not read a field off the prototype chain, and must never throw
// while reporting the original failure.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { ControllerError, toControllerError } from '../src/controller/errors.js'

test('the phase name maps to a known code and an unknown one degrades', () => {
  const cases = [
    ['allocation', 'ERR_ALLOCATION'],
    ['capability', 'ERR_CAPABILITY'],
    ['compile', 'ERR_DSL_COMPILE'],
    ['context', 'ERR_CONTEXT_LOST'],
    ['dispose', 'ERR_DISPOSAL'],
    ['initialize', 'ERR_PIPELINE_INITIALIZE'],
    ['load', 'ERR_ENGINE_LOAD'],
    ['render', 'ERR_RENDER'],
  ]
  for (const [phase, code] of cases) {
    assert.equal(toControllerError(phase, new Error('x')).code, code, phase)
  }
  // A name that happens to exist on Object.prototype is not a phase, and it
  // must not resolve to Object.prototype's value either.
  for (const phase of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    const error = toControllerError(phase, new Error('x'))
    assert.equal(error.code, 'ERR_CONTROLLER', phase)
    assert.equal(error.phase, phase)
    assert.equal(error.message, `Noisemaker controller ${phase} failed: x`, phase)
  }
})

test('a non-string phase is reported, not thrown on', () => {
  // A symbol would raise a TypeError inside string interpolation, replacing the
  // real cause with an error from the error path itself.
  for (const phase of [Symbol('render'), {}, ['render'], 42, null, undefined, '']) {
    const error = toControllerError(phase, new Error('boom'))
    assert.equal(error.phase, 'unknown', String(phase?.toString?.() ?? phase))
    assert.equal(error.code, 'ERR_CONTROLLER')
    assert.equal(error.message, 'Noisemaker controller unknown failed: boom')
  }
})

test('a field is only read when the value owns it', () => {
  const pollute = {
    message: 'from the prototype',
    location: { line: 9, column: 2 },
    cause: new Error('inherited cause'),
    generation: 7,
  }
  Object.assign(Object.prototype, pollute)
  try {
    // `generation` and `cause` are read from the thrown value's details, which
    // here owns neither, so the policed prototype values must not appear as own
    // fields of the produced error.
    const thrown = { diagnostics: [{ code: 'S001' }] }
    const error = toControllerError('compile', thrown)
    assert.equal(error.message, 'Noisemaker controller compile failed: [S001]')
    assert.equal(Object.hasOwn(error, 'generation'), false, 'inherited details field leaked')
    // The cause is the thrown value itself, never an inherited one.
    assert.equal(error.cause, thrown)

    const withCause = toControllerError('render', undefined)
    assert.equal(withCause.message, 'Noisemaker controller render failed')
    const wrapped = new ControllerError('C', 'p', 'm', { cause: Object.create(pollute) })
    assert.equal(Object.hasOwn(wrapped, 'cause'), true)
    assert.equal(wrapped.cause instanceof Error, false, 'an inherited cause must not be adopted')
  } finally {
    for (const key of Object.keys(pollute)) delete Object.prototype[key]
  }
})

test('an unusable source position is dropped from the detail', () => {
  const at = (line, column) => {
    const error = new Error('Unexpected token')
    error.diagnostic = { code: 'P001', message: 'Unexpected token', location: { line, column } }
    return toControllerError('compile', error).message
  }
  const bare = 'Noisemaker controller compile failed: [P001] Unexpected token'
  // A line that is not a non-negative whole number is dropped outright.
  for (const line of [Infinity, -Infinity, NaN, 1.5, -1, '2', null, undefined]) {
    assert.equal(at(line, 3), bare, `line ${String(line)}`)
  }
  // A line is kept only as `(line N)` when the column is unusable.
  for (const column of [Infinity, -Infinity, NaN, 1.5, -1, '4', null]) {
    assert.equal(at(2, column), `${bare} (line 2)`, `column ${String(column)}`)
  }
  // Zero and whole numbers are real positions.
  assert.equal(at(0, 0), `${bare} (line 0, column 0)`)
  assert.equal(at(3, 4), `${bare} (line 3, column 4)`)
})

test('a diagnostic is rendered defensively', () => {
  const render = (diagnostics) => {
    const error = new Error('ignored when records exist')
    error.diagnostics = diagnostics
    return toControllerError('compile', error).message
  }
  assert.equal(render([{ message: 'no code' }]), 'Noisemaker controller compile failed: no code')
  assert.equal(render([{ code: 7, message: 'non-string code' }]),
    'Noisemaker controller compile failed: non-string code')
  // A record with neither a code nor a message renders nothing, so the cause
  // message is used instead of a bare `: ` tail.
  assert.equal(render([{ code: '' }]), 'Noisemaker controller compile failed: ignored when records exist')
  assert.equal(render([{ message: 42, code: 'S002' }]),
    'Noisemaker controller compile failed: [S002]')
  assert.equal(render([null, 42, {}, 'plain text']),
    'Noisemaker controller compile failed: plain text')
  assert.equal(render([{ message: 'a' }, { code: 'S1', message: 'b' }]),
    'Noisemaker controller compile failed: a; [S1] b')
  // An all-empty record list is not a detail: the cause message is used instead.
  assert.equal(render([{}, null]), 'Noisemaker controller compile failed: ignored when records exist')
  // An empty list is not a record set at all, so the cause message is used.
  assert.equal(render([]), 'Noisemaker controller compile failed: ignored when records exist')
})

test('the diagnostic detail is bounded and marked as truncated', () => {
  const error = new Error('x')
  error.diagnostics = [{ message: 'm'.repeat(2000) }]
  const { message } = toControllerError('compile', error)
  const detail = message.slice('Noisemaker controller compile failed: '.length)
  assert.equal(detail.length, 1201, 'limit plus the ellipsis')
  assert.ok(detail.endsWith('…'))
  assert.equal(detail.slice(0, -1), 'm'.repeat(1200))
})

test('the structured record sets win over the cause message', () => {
  const fromErrors = new Error('outer')
  fromErrors.errors = [{ code: 'E1', message: 'inner' }]
  assert.equal(toControllerError('compile', fromErrors).message,
    'Noisemaker controller compile failed: [E1] inner')
  assert.deepEqual(toControllerError('compile', fromErrors).diagnostics, fromErrors.errors)

  const both = new Error('outer')
  both.diagnostics = [{ message: 'first' }]
  both.errors = [{ message: 'second' }]
  assert.equal(toControllerError('compile', both).message,
    'Noisemaker controller compile failed: first')
})

test('a flat record carries its own line and column', () => {
  // The compiler's surface-target check puts `line`/`column` on the record
  // rather than nesting them under `location`; reading only the nested shape
  // dropped the position from every such message.
  const render = (records) => {
    const error = new Error('outer')
    error.diagnostics = records
    return toControllerError('compile', error).message
  }
  const base = 'Noisemaker controller compile failed'
  assert.equal(
    render([{ code: 'S001', message: "Surface target 'bogus' in slot", line: 3, column: 12 }]),
    `${base}: [S001] Surface target 'bogus' in slot (line 3, column 12)`,
  )
  // The same non-finite and non-numeric guards apply to the flat shape.
  for (const line of [Infinity, -Infinity, NaN, 1.5, -1, '2', null, undefined]) {
    assert.equal(render([{ message: 'm', line, column: 4 }]), `${base}: m`, `line ${String(line)}`)
  }
  for (const column of [Infinity, -Infinity, NaN, 1.5, -1, '4', null]) {
    assert.equal(render([{ message: 'm', line: 3, column }]), `${base}: m (line 3)`, `column ${String(column)}`)
  }
  assert.equal(render([{ message: 'm', line: 0, column: 0 }]), `${base}: m (line 0, column 0)`)
  // A nested location is the lexer/parser shape and wins when both are present.
  assert.equal(
    render([{ message: 'm', line: 9, column: 9, location: { line: 1, column: 2 } }]),
    `${base}: m (line 1, column 2)`,
  )
  // An unusable nested line falls back to the flat one instead of losing it,
  // and each component falls back independently.
  assert.equal(
    render([{ message: 'm', line: 2, column: 5, location: { line: NaN, column: 7 } }]),
    `${base}: m (line 2, column 7)`,
  )
})

test('a thrown primitive keeps its text as the detail', () => {
  // `throw 'context lost'` is a legal throw with no own fields, so the text is
  // the only reason available.
  assert.equal(toControllerError('context', 'context lost').message,
    'Noisemaker controller context failed: context lost')
  assert.equal(toControllerError('render', 'context lost').cause, 'context lost')
  assert.equal(toControllerError('render', 503).message, 'Noisemaker controller render failed: 503')
  // Zero is a legitimate thrown value, not a missing one.
  assert.equal(toControllerError('render', 0).message, 'Noisemaker controller render failed: 0')
  // Still no detail for values that carry none.
  for (const thrown of [undefined, null, true, false, Symbol('s'), '']) {
    assert.equal(toControllerError('render', thrown).message, 'Noisemaker controller render failed')
  }
})

test('an error class that keeps its message on the prototype still reports it', () => {
  // `DOMException` is the host-refusal shape this module exists to translate
  // (policy blocks, browser security errors); it owns only `stack` and reaches
  // `message` through an accessor on its prototype.
  const denied = new DOMException('blocked by policy', 'SecurityError')
  assert.equal(Object.hasOwn(denied, 'message'), false, 'precondition: message is inherited')
  assert.equal(toControllerError('render', denied).message,
    'Noisemaker controller render failed: blocked by policy')
  assert.equal(toControllerError('load', denied).cause, denied)

  // The same accessor shape, built locally, so the guard is covered even where
  // `DOMException` is not an `Error`: `message` lives on the prototype only.
  class AccessorError extends Error {
    #text
    constructor(text) {
      super()
      this.#text = text
    }

    get message() {
      return this.#text
    }
  }
  const accessor = new AccessorError('shader compile failed')
  assert.equal(Object.hasOwn(accessor, 'message'), false, 'precondition: message is inherited')
  assert.equal(toControllerError('compile', accessor).message,
    'Noisemaker controller compile failed: shader compile failed')
  assert.equal(toControllerError('context', new Error()).message,
    'Noisemaker controller context failed', 'an empty inherited message adds nothing')
})

test('the prototype message fallback is limited to real errors', () => {
  // The fallback must not reopen the door the own-property rule closed: a plain
  // object thrown by a caller still cannot borrow `Object.prototype.message`.
  const original = Object.prototype.message
  Object.prototype.message = 'from the prototype'
  try {
    const plain = { detail: 1 }
    assert.equal(toControllerError('render', plain).message, 'Noisemaker controller render failed')
    assert.equal(toControllerError('render', { message: 'own wins' }).message,
      'Noisemaker controller render failed: own wins')
  } finally {
    if (original === undefined) delete Object.prototype.message
    else Object.prototype.message = original
  }
  // A genuine Error with a non-string own message is still ignored.
  const odd = new Error('real')
  odd.message = 42
  assert.equal(toControllerError('render', odd).message, 'Noisemaker controller render failed')
})

test('non-string cause messages are ignored', () => {
  const error = new Error('real')
  error.message = { toString: () => 'object message' }
  assert.equal(toControllerError('render', error).message, 'Noisemaker controller render failed')
  error.message = ''
  assert.equal(toControllerError('render', error).message, 'Noisemaker controller render failed')
})

test('a value whose fields cannot be read is reported, not re-thrown', () => {
  // A revoked proxy is the standard hostile host value: `Array.isArray` and
  // `Object.hasOwn` both raise on it, so the formatter has to degrade instead
  // of replacing the real cause with a TypeError from the error path.
  const revoked = Proxy.revocable([], {})
  revoked.revoke()
  const fromRecords = { diagnostics: revoked.proxy }
  assert.equal(toControllerError('compile', fromRecords).message,
    'Noisemaker controller compile failed')

  // A torn getter on a record index breaks the walk over the record list.
  const torn = [{ message: 'hidden' }]
  Object.defineProperty(torn, '0', { get() { throw new Error('torn index') }, enumerable: true })
  assert.equal(toControllerError('compile', { message: 'outer', diagnostics: torn }).message,
    'Noisemaker controller compile failed: outer')

  // A throwing getter on a field or on a detail key is treated as absent, and
  // the original failure is still reported.
  const throwingMessage = { get message() { throw new Error('torn message') } }
  assert.equal(toControllerError('render', throwingMessage).message,
    'Noisemaker controller render failed')
  const throwingCause = { get cause() { throw new Error('torn cause') } }
  const wrapped = toControllerError('render', new Error('real'), throwingCause)
  assert.equal(wrapped.message, 'Noisemaker controller render failed: real')
  assert.equal(Object.hasOwn(wrapped, 'cause'), true)

  // A detail bag that cannot be enumerated at all still yields an error.
  const unreadableDetails = new Proxy({}, { ownKeys() { throw new Error('no keys') } })
  assert.equal(toControllerError('dispose', new Error('real'), unreadableDetails).message,
    'Noisemaker controller dispose failed: real')
})

test('truncation never leaves half a surrogate pair', () => {
  // 1199 ASCII units then astral characters: a blind slice at 1200 would end on
  // a lone high surrogate.
  const message = 'x'.repeat(1199) + '\u{1F600}'.repeat(10)
  const error = new Error('x')
  error.diagnostics = [{ message }]
  const detail = toControllerError('compile', error).message.slice('Noisemaker controller compile failed: '.length)
  assert.ok(detail.endsWith('…'))
  const body = detail.slice(0, -1)
  assert.equal(body.length, 1199, 'the split pair is dropped, not left dangling')
  const lastCode = body.charCodeAt(body.length - 1)
  assert.ok(lastCode < 0xd800 || lastCode > 0xdbff, 'no lone high surrogate at the cut')
  assert.equal(body, 'x'.repeat(1199))
})

test('a ControllerError passes through untouched and keeps its chain', () => {
  const original = new ControllerError('ERR_RENDER', 'render', 'm', { generation: 2 })
  assert.equal(toControllerError('dispose', original), original)

  const cause = new Error('root')
  const wrapped = toControllerError('dispose', cause, { generation: 5 })
  assert.ok(wrapped instanceof ControllerError)
  assert.equal(wrapped.cause, cause)
  assert.equal(wrapped.generation, 5)
  assert.equal(Object.hasOwn(wrapped, 'cause'), true)

  const explicit = new ControllerError('C', 'p', 'm', { cause, required: 'EXT_color_buffer_float' })
  assert.equal(explicit.name, 'ControllerError')
  assert.equal(explicit.cause, cause)
  assert.equal(explicit.required, 'EXT_color_buffer_float')
  assert.equal(explicit.actual, undefined)
})
