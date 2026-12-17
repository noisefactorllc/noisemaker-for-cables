export const SHADERS_PRAGMA_PATTERN = /^1(?:\.(?:0|[1-9][0-9]*)){0,2}$/

export function parseShadersPragma(dsl) {
  if (typeof dsl !== 'string') return null
  const lines = dsl.replace(/\/\*[\s\S]*?\*\//g, '').split(/\r?\n/)
  let sawSearch = false
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].replace(/\/\/.*$/, '').trim()
    if (!trimmed) continue
    if (!sawSearch) {
      if (/^search\b/.test(trimmed)) {
        sawSearch = true
        continue
      }
      return null
    }
    if (/^(?:seed|gamut|camera|migration)\b/.test(trimmed)) continue
    const match = trimmed.match(/^shaders\s+(\S+?);*$/)
    if (match && SHADERS_PRAGMA_PATTERN.test(match[1])) {
      const version = match[1]
      const parts = version.split('.')
      const precision = parts.length === 1 ? 'major' : (parts.length === 2 ? 'minor' : 'patch')
      return { line: index + 1, version, precision }
    }
    return null
  }
  return null
}

export async function compileWithPragma(dsl, { compile2x, compileLegacy } = {}) {
  const pragma = parseShadersPragma(dsl)
  if (pragma && SHADERS_PRAGMA_PATTERN.test(pragma.version)) {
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
  if (typeof compile2x !== 'function') {
    throw new TypeError('compile2x must be a function')
  }
  return compile2x(dsl, pragma)
}
