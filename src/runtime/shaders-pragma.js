export function parseShadersPragma(dsl) {
  if (typeof dsl !== 'string') return null
  const lines = dsl.split(/\r?\n/)
  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim()
    if (!trimmed || trimmed.startsWith('//')) continue
    const match = trimmed.match(/^shaders\s+(\d+(?:\.\d+){0,2})\s*$/)
    if (!match) continue
    const version = match[1]
    const parts = version.split('.')
    const precision = parts.length === 1 ? 'major' : (parts.length === 2 ? 'minor' : 'patch')
    return { line: index + 1, version, precision }
  }
  return null
}

export async function compileWithPragma(dsl, { compile2x, compileLegacy } = {}) {
  const pragma = parseShadersPragma(dsl)
  if (pragma && pragma.version.startsWith('1') && typeof compileLegacy === 'function') {
    return compileLegacy(dsl, pragma)
  }
  if (typeof compile2x !== 'function') {
    throw new TypeError('compile2x must be a function')
  }
  return compile2x(dsl, pragma)
}
