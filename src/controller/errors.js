const PHASE_CODES = Object.freeze({
  allocation: 'ERR_ALLOCATION',
  capability: 'ERR_CAPABILITY',
  compile: 'ERR_DSL_COMPILE',
  context: 'ERR_CONTEXT_LOST',
  dispose: 'ERR_DISPOSAL',
  initialize: 'ERR_PIPELINE_INITIALIZE',
  load: 'ERR_ENGINE_LOAD',
  render: 'ERR_RENDER',
})

const DETAIL_FIELDS = ['generation', 'capability', 'capabilityCode', 'required', 'actual', 'diagnostics']

// Every value this module reads may come from a throw site it does not own: a
// compiler error, a host refusal, or plain data a caller assembled. Reading a
// field off the prototype chain would let a stray `Object.prototype.message` or
// `Object.prototype.location` reach a user-facing message, so each read is
// restricted to the value's own properties.
// Reading the property is itself allowed to fail: a throwing getter or a
// revoked proxy would otherwise raise from inside the error path and replace
// the failure being reported with an unrelated exception, so a value that
// cannot be read is treated as absent.
function own(source, key) {
  if (source === null || source === undefined) return undefined
  try {
    return Object.hasOwn(source, key) ? source[key] : undefined
  } catch {
    return undefined
  }
}

// A thrown value is a string or number, an object with its own `message`, or a
// real error. The last case covers `DOMException`, which keeps `message` on its
// prototype as an accessor: reading only own properties dropped the text of the
// host refusals this module exists to translate. The inherited read stays
// behind the `Error` check so a polluted `Object.prototype.message` still
// cannot reach a plain object thrown by a caller.
function causeMessageOf(error) {
  if (typeof error === 'string' || typeof error === 'number') return String(error)
  const ownMessage = own(error, 'message')
  if (typeof ownMessage === 'string') return ownMessage
  let isError = false
  try {
    isError = error instanceof Error
  } catch {
    return undefined
  }
  if (!isError) return undefined
  try {
    return error.message
  } catch {
    return undefined
  }
}

export class ControllerError extends Error {
  constructor(code, phase, message, details = {}) {
    const cause = own(details, 'cause')
    super(message, cause === undefined ? undefined : { cause })
    this.name = 'ControllerError'
    this.code = code
    this.phase = phase
    if (cause !== undefined) this.cause = cause
    for (const field of DETAIL_FIELDS) {
      const value = own(details, field)
      if (value !== undefined) this[field] = value
    }
  }
}

const DIAGNOSTIC_DETAIL_LIMIT = 1200

// Compiler surfaces: plain `{ code: 'ERR_COMPILATION_FAILED', diagnostics: [...] }`
// throws, `ERR_EXPANSION_FAILED` `{ errors: [...] }` throws, and lexer/parser
// `SyntaxError`s carrying a single `error.diagnostic`. None of them set
// `error.message`, so the detail must be rendered from the structured records.
// `Array.isArray` and `length` can raise on a revoked proxy, so the shape test
// is guarded the same way as the property reads above.
function isRecordList(value) {
  try {
    return Array.isArray(value) && value.length > 0
  } catch {
    return false
  }
}

function structuredDiagnosticsFrom(error) {
  for (const field of ['diagnostics', 'errors']) {
    const list = own(error, field)
    if (isRecordList(list)) return list
  }
  const diagnostic = own(error, 'diagnostic')
  return diagnostic ? [diagnostic] : null
}

// A source position is a non-negative whole number. A fractional, infinite or
// NaN one is not a line to point at, so it is dropped rather than printed as
// `line Infinity` or `column NaN` in a message that is shown to a user.
function isPositionNumber(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

// Records reach this module in two shapes: the lexer/parser nest a
// `location`, while the compiler's surface-target check puts `line`/`column`
// directly on the record. Reading only the nested shape silently dropped the
// position from every flat record, so both are consulted.
function formatDiagnosticLocation(diagnostic) {
  const location = own(diagnostic, 'location')
  const nestedLine = own(location, 'line')
  const line = isPositionNumber(nestedLine) ? nestedLine : own(diagnostic, 'line')
  if (!isPositionNumber(line)) return ''
  const nestedColumn = own(location, 'column')
  const column = isPositionNumber(nestedColumn) ? nestedColumn : own(diagnostic, 'column')
  return isPositionNumber(column) ? ` (line ${line}, column ${column})` : ` (line ${line})`
}

function formatDiagnostic(diagnostic) {
  if (typeof diagnostic === 'string') return diagnostic
  const code = own(diagnostic, 'code')
  const tag = typeof code === 'string' && code.length > 0 ? `[${code}]` : ''
  const message = own(diagnostic, 'message')
  if (typeof message !== 'string' || message.length === 0) return tag
  const prefix = tag.length > 0 ? `${tag} ` : ''
  return `${prefix}${message}${formatDiagnosticLocation(diagnostic)}`
}

// A blind slice can cut a surrogate pair in half and leave a lone high
// surrogate at the end of a user-facing string; dropping it keeps the tail on a
// code point boundary and is the only character removed.
function truncateDetail(text) {
  const cut = text.slice(0, DIAGNOSTIC_DETAIL_LIMIT)
  const last = cut.charCodeAt(cut.length - 1)
  return last >= 0xd800 && last <= 0xdbff ? cut.slice(0, -1) : cut
}

// The caller's detail bag is copied key by key rather than spread, because the
// spread would run a throwing getter and raise from the error path. A key that
// cannot be read is dropped, matching how `own` handles a field elsewhere.
function copyOwnDetails(source) {
  const copy = {}
  if (source === null || source === undefined) return copy
  let keys
  try {
    keys = Object.keys(source)
  } catch {
    return copy
  }
  for (const key of keys) {
    const value = own(source, key)
    if (value !== undefined) copy[key] = value
  }
  return copy
}

function diagnosticDetail(diagnostics) {
  let rendered
  try {
    rendered = diagnostics.map(formatDiagnostic).filter((text) => text.length > 0).join('; ')
  } catch {
    // A record list that cannot be walked (a torn getter on an index) still has
    // to produce a message; the cause message is used as the detail instead.
    return ''
  }
  if (rendered.length === 0) return ''
  if (rendered.length > DIAGNOSTIC_DETAIL_LIMIT) return `: ${truncateDetail(rendered)}…`
  return `: ${rendered}`
}

// `instanceof` walks the thrown value's prototype chain, and that walk can
// raise: a revoked proxy or a throwing `getPrototypeOf` trap turns the first
// line of the error path into a fresh TypeError, discarding the failure this
// function was called to report. An unreadable chain simply is not a
// ControllerError.
export function isControllerError(value) {
  try {
    return value instanceof ControllerError
  } catch {
    return false
  }
}

export function toControllerError(phase, error, details = {}) {
  if (isControllerError(error)) return error
  // The phase names the pipeline step, so it has to stay a string: a symbol or
  // an object here would otherwise throw inside the formatter and replace the
  // real cause with a TypeError from the error path itself.
  const phaseName = typeof phase === 'string' && phase.length > 0 ? phase : 'unknown'
  const code = Object.hasOwn(PHASE_CODES, phaseName) ? PHASE_CODES[phaseName] : 'ERR_CONTROLLER'
  const diagnostics = structuredDiagnosticsFrom(error)
  let detail = diagnostics ? diagnosticDetail(diagnostics) : ''
  // A thrown value need not be an object or an error. `throw 'context lost'` has
  // no fields at all, so its text is the only reason a host gave; an error class
  // may keep `message` on its prototype, so that read is not own-only either.
  const causeMessage = causeMessageOf(error)
  if (!detail && typeof causeMessage === 'string' && causeMessage.length > 0) detail = `: ${causeMessage}`
  return new ControllerError(
    code,
    phaseName,
    `Noisemaker controller ${phaseName} failed${detail}`,
    {
      ...copyOwnDetails(details),
      ...(diagnostics ? { diagnostics } : {}),
      cause: error,
    },
  )
}
