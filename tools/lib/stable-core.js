import { createHash } from 'node:crypto'

// The release also contains experimental features: the scene vocabulary with
// the camera statement, mixed positional and keyword arguments, and object
// literals (shaders/src/stability.js in the engine). Derive this port's core
// from the release by closing those productions, so the port runs only the
// stable surface.
export const coreSources = Object.freeze({
  release: {
    url: 'https://shaders.noisedeck.app/2.0.0-pre.22/noisemaker-shaders-core.esm.js',
    sha256: '96cedd96d81ebba78dfe2bd441eaa8cfe3f4d8e5b0ea83a9f056ad24e797000b',
  },
})

function replaceOnce(source, before, after) {
  if (!source.includes(before) || source.indexOf(before) !== source.lastIndexOf(before)) {
    throw Error(`Stable core anchor is not unique: ${before.slice(0, 100)}`)
  }
  return source.replace(before, () => after)
}

// Remove one class member and the doc comment directly above it.
function removeMember(source, signature) {
  const line = `\n${signature}\n`
  const at = source.indexOf(line)
  if (at < 0 || at !== source.lastIndexOf(line)) throw Error(`Stable core member is not unique: ${signature}`)
  const indent = signature.match(/^ */)[0]
  const end = source.indexOf(`\n${indent}}\n`, at + line.length - 1)
  if (end < 0) throw Error(`Stable core member end missing: ${signature}`)
  let start = at
  if (source.slice(0, at).endsWith(' */')) {
    start = source.lastIndexOf(`\n${indent}/**`, at)
    if (start < 0 || source.slice(start, at).includes(`\n${indent}}`)) {
      throw Error(`Stable core member comment missing: ${signature}`)
    }
  }
  return source.slice(0, start) + source.slice(end + indent.length + 2)
}

export function deriveStableCore(release) {
  if (createHash('sha256').update(release).digest('hex') !== coreSources.release.sha256) {
    throw Error('Stable core release digest mismatch')
  }
  let core = String(release)

  // The camera statement is experimental program camera syntax: the stable
  // core reads camera(...) as an ordinary chain, in the parser and the
  // validator alike.
  core = replaceOnce(core,
    '  function isProgramCameraStatement(stmt) {\n' +
    '    return stmt.chain?.length === 1 && stmt.chain[0]?.type === "Call" && stmt.chain[0].name === "camera" && !stmt.write && !stmt.write3d;\n' +
    '  }',
    '  function isProgramCameraStatement() {\n    return false;\n  }')
  core = replaceOnce(core,
    '  function isCameraStatement(stmt) {\n' +
    '    return stmt?.chain?.length === 1 && stmt.chain[0]?.type === "Call" && stmt.chain[0].name === "camera" && !stmt.write && !stmt.write3d;\n' +
    '  }',
    '  function isCameraStatement() {\n    return false;\n  }')

  // Mixed positional and keyword arguments stay with the calls that took them
  // before the experiment.
  core = replaceOnce(core, '    const allowMixed = true;',
    '    const allowMixed = nameToken.lexeme === "use" || nameToken.lexeme === "midi" || nameToken.lexeme === "audio";')

  // Object literals are experimental: "{" is an unexpected token, as it is
  // wherever no production starts with it.
  core = replaceOnce(core,
    '      case "LBRACE": {\n        advance();\n        const properties = {};',
    '      case "LBRACE": {\n' +
    '        throw parserError("P001", `Unexpected token ${token.type} at line ${token.line} col ${token.col}`, token);\n' +
    '        const properties = {};')

  // The stable core has no scene vocabulary: scene() and its nodes are
  // ordinary, unknown calls, so no program reaches the scene compiler.
  core = replaceOnce(core, '    SCENE_FUNCTIONS = new Set(Object.keys(SURFACE.sceneCalls));',
    '    SCENE_FUNCTIONS = /* @__PURE__ */ new Set();')
  core = replaceOnce(core, '          if (call.name === "scene") {',
    '          if (call.name === "scene" && SCENE_FUNCTIONS.has(call.name)) {')

  // The renderer's scene and glTF interfaces belong to the experimental scene
  // vocabulary, which the stable core does not have. The stability registry
  // lists camera as a scene host member, so the public camera accessors go
  // too: the renderer keeps its private _camera for its own view calculations.
  for (const signature of [
    '  get camera() {',
    '  set camera(fields) {',
    '  get isScene() {',
    '  get sceneTree() {',
    '  get sceneRenderer() {',
    '  get clock() {',
    '  async loadGLTFFromURL(url, meshId = "mesh0") {',
    '  async loadGLTFFromString(source, meshId = "mesh0") {',
  ]) core = removeMember(core, signature)

  // The port's bundle carries no mutable engine CDN reference. A 1.x shaders
  // pragma reaches the port's own legacy compiler (src/runtime/shaders-pragma.js),
  // so a caller of the core's legacy loader names its origin or provider.
  core = replaceOnce(core, '    DEFAULT_SHADERS_CDN_ORIGIN = "https://shaders.noisedeck.app";',
    '    DEFAULT_SHADERS_CDN_ORIGIN = "";')
  core = replaceOnce(core,
    '  const rawOrigin = typeof legacyShadersOrigin === "string" && legacyShadersOrigin.trim() ? legacyShadersOrigin.trim() : DEFAULT_SHADERS_CDN_ORIGIN;\n',
    '  const rawOrigin = typeof legacyShadersOrigin === "string" && legacyShadersOrigin.trim() ? legacyShadersOrigin.trim() : DEFAULT_SHADERS_CDN_ORIGIN;\n' +
    '  if (!rawOrigin) throw new Error("A shaders pragma needs legacyShadersOrigin or legacyShadersProvider: this core has no default shaders origin");\n')

  core = replaceOnce(core, ' * Build: 74aae7c5\n', ' * Build: 74aae7c5 (stable subset)\n')
  return core
}
