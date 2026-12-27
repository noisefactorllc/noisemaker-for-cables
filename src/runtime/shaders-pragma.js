export const SHADERS_PRAGMA_PATTERN = /^1(?:\.(?:0|[1-9][0-9]*)){0,2}$/

export function shadersPragmaInfo(version) {
  if (typeof version !== 'string' || !SHADERS_PRAGMA_PATTERN.test(version)) return null
  const parts = version.split('.')
  const precision = parts.length === 1 ? 'major' : (parts.length === 2 ? 'minor' : 'patch')
  return { version, precision }
}

export async function compileWithPragma(dsl, { compile2x, compileLegacy } = {}) {
  if (typeof compile2x !== 'function') {
    throw new TypeError('compile2x must be a function')
  }
  const graph = await compile2x(dsl)
  const pragma = shadersPragmaInfo(graph?.shaders)
  if (pragma) {
    if (typeof compileLegacy !== 'function') {
      const error = new Error(
        `Program declares 'shaders ${pragma.version}', which requires a 1.x shader edition compiler`,
      )
      error.code = 'ERR_UNSUPPORTED_SHADERS_PRAGMA'
      error.pragma = pragma
      throw error
    }
    return compileLegacy(dsl, pragma)
  }
  return graph
}
