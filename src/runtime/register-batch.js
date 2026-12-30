export function createEffectBatchRegistrar(
  effects,
  { bootCore, finalizeEnums, registerEffectInstance },
) {
  if (!Array.isArray(effects)) throw new TypeError('effects must be an array')
  if (
    typeof bootCore !== 'function' ||
    typeof finalizeEnums !== 'function' ||
    typeof registerEffectInstance !== 'function'
  ) {
    throw new TypeError('effect batch registration dependencies must be functions')
  }
  for (const [index, entry] of effects.entries()) {
    if (Array.isArray(entry) && entry.length !== 2) {
      throw new TypeError(
        `Generated effect entry at index ${index} must be a [effectId, export] pair`,
      )
    }
  }

  const stateByCore = new WeakMap()

  return function registerEffectBatch(core) {
    if ((typeof core !== 'object' && typeof core !== 'function') || core === null) {
      return Promise.reject(new TypeError('core must be an object'))
    }
    let state = stateByCore.get(core)
    if (!state) {
      state = { allChoices: {}, promise: null }
      stateByCore.set(core, state)
    }
    if (state.promise) return state.promise

    const attempt = (async () => {
      await bootCore(core)

      for (const [index, entry] of effects.entries()) {
        if (!Array.isArray(entry)) {
          throw new TypeError(`Generated effect entry at index ${index} must be a [effectId, export] pair`)
        }
        const [effectId, exported] = entry
        const separator =
          typeof effectId === 'string' ? effectId.indexOf('/') : -1
        if (
          separator <= 0 ||
          separator === effectId.length - 1 ||
          effectId.slice(0, separator).trim() !== effectId.slice(0, separator) ||
          effectId.slice(separator + 1).trim() !== effectId.slice(separator + 1)
        ) {
          const received = typeof effectId === 'string' ? `"${effectId}"` : typeof effectId
          throw new Error(
            `Invalid generated effect ID at index ${index}: expected a "namespace/name" string, received ${received}`,
          )
        }
        const namespace = effectId.slice(0, separator)
        const effectName = effectId.slice(separator + 1)
        await registerEffectInstance(
          core,
          namespace,
          effectName,
          exported,
          state.allChoices,
        )
      }

      await finalizeEnums(core, state.allChoices)
      return effects.length
    })()
    const guarded = attempt.catch((error) => {
      if (state.promise === guarded) state.promise = null
      throw error
    })

    guarded.catch(() => {})
    state.promise = guarded
    return guarded
  }
}
