// A generator invoked as a bootstrap returns a suspended iterator before its
// body runs, so the gate would settle "ready" while nothing was registered and
// keep that success cached for the life of the process. The iterator is the only
// trace of that outcome. Generators use a fresh prototype per function, so the
// shared, unforgeable trace is the common generator prototype one or two links
// up the chain; a bounded walk finds it without reading any own property, which
// makes the check immune to spoofed tags and hostile getters. Everything else is
// an ordinary readiness value and passes through unchanged, including a value
// whose prototype cannot be read: the guard never invents a new failure.
const GENERATOR_CHAIN_LIMIT = 3

function isSuspendedIterator(value, generatorPrototypes) {
  if (typeof value !== 'object' || value === null) return false
  let link = value
  try {
    for (let hop = 0; hop < GENERATOR_CHAIN_LIMIT; hop += 1) {
      link = Object.getPrototypeOf(link)
      if (link === null) return false
      if (generatorPrototypes.has(link)) return true
    }
  } catch {
    return false
  }
  return false
}

function assertReadiness(value, generatorPrototypes) {
  if (isSuspendedIterator(value, generatorPrototypes)) {
    throw new TypeError('bootstrap must settle with a readiness value, not a suspended generator')
  }
  return value
}

export function createLazyReadiness(bootstrap) {
  // Only a non-function is refused here; every other outcome reaches callers as
  // a rejection so a failed attempt can be retried.
  if (typeof bootstrap !== 'function') throw new TypeError('bootstrap must be a function')

  // Captured per gate: the prototypes cannot be swapped for a hostile value or
  // changed from outside, and no own property of a result is ever read.
  const generatorPrototypes = new Set([
    Object.getPrototypeOf(Object.getPrototypeOf((function* generator() {})())),
    Object.getPrototypeOf(Object.getPrototypeOf((async function* asyncGenerator() {})())),
  ])

  let readiness = null

  return function ensureReady() {
    if (readiness) return readiness

    const attempt = Promise.resolve()
      .then(bootstrap)
      .then((value) => assertReadiness(value, generatorPrototypes))
    const guarded = attempt.catch((error) => {
      if (readiness === guarded) readiness = null
      throw error
    })

    // Mark the lazy attempt handled immediately while preserving its rejection for every caller.
    guarded.catch(() => {})
    readiness = guarded
    return guarded
  }
}
