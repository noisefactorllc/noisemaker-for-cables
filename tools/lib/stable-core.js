import { createHash } from 'node:crypto'

// The release also contains experimental features: the scene vocabulary with
// the camera statement, mixed positional and keyword arguments, and object
// literals (shaders/src/stability.js in the engine). Derive this port's core
// from the release by closing those productions, so the port runs only the
// stable surface.
export const coreSources = Object.freeze({
  release: {
    url: 'https://shaders.noisedeck.app/2.0.0-pre.27/noisemaker-shaders-core.esm.js',
    sha256: 'c5f4e2f04633ca00445f433f61754f174910ee7cf23607bbccd4e5d8b0c46c20',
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

  // A volume/geometry copy (write3d of a read3d surface) takes its atlas size
  // from the source at copy time. Overwriting the source surface later with a
  // different volume size must not retroactively re-size the earlier copy, so
  // the copy keeps the size its blit was compiled against.
  core = replaceOnce(core,
    '    const source = exportedTextures.get(id);\n' +
    '    if (!source || source === id) return textureSpecs[id];\n',
    '    const source = exportedTextures.get(id);\n' +
    '    if (!source || source === id) return textureSpecs[id];\n' +
    '    if (textureSpecs[source]) return textureSpecs[id];\n')

  // read(o3) is an output read, read(xyz0)/read(vel0)/read(rgba0) are reads of
  // named surfaces: both bind the same global_<name> texture, and only read(none)
  // leaves the chain input unbound.
  core = replaceOnce(core,
    '        const tex = step.args?.tex;\n' +
    '        if (tex && tex.kind === "output") {\n',
    '        const tex = step.args?.tex;\n' +
    '        if (tex && tex.name !== "none" && (tex.kind === "output" || tex.kind === "source" || tex.kind === "xyz" || tex.kind === "vel" || tex.kind === "rgba")) {\n')

  // An inline write already blitted into its target, so the plan's trailing
  // write of that same named surface must not emit a second final_blit.
  core = replaceOnce(core,
    '      const alreadyWritten = lastInlineWriteTarget && lastInlineWriteTarget.kind === "output" && lastInlineWriteTarget.name === outName;\n',
    '      const alreadyWritten = lastInlineWriteTarget && lastInlineWriteTarget.name === outName;\n')

  // A shader source reads LF, CRLF and lone CR alike as line terminators, so
  // the core's own scanners must end a line (and a // comment) at any of them.
  // The release only stops at LF, which swallows every declaration after the
  // first CR-terminated comment. Each replacement below rewrites one scan loop
  // of a single function, so a release that changes any of them fails the
  // uniqueness check instead of silently keeping the old rule.
  const lineBreak = '"\\n" || ch === "\\r"'
  core = replaceOnce(core,
    '    const ch = source[i];\n    if (ch === "\\n") {\n      i++;\n      lineStart = true;',
    '    const ch = source[i];\n' +
    `    if (ch === ${lineBreak}) {\n      i++;\n      lineStart = true;`)
  core = replaceOnce(core,
    `    if (ch === " " || ch === "\t" || ch === "\\r" || ch === "\\f" || ch === "\\v") {\n` +
    '      i++;\n      continue;\n    }',
    `    if (ch === " " || ch === "\t" || ch === "\\f" || ch === "\\v") {\n` +
    '      i++;\n      continue;\n    }')
  core = replaceOnce(core,
    '        while (i < len && source[i] !== "\\n") {\n          i++;\n        }\n        onlyWsOnLine = false;',
    '        while (i < len && source[i] !== "\\n" && source[i] !== "\\r") {\n          i++;\n        }\n' +
    '        onlyWsOnLine = false;')
  core = replaceOnce(core,
    `          if (c === "\\n" || c === "\\r" && k + 1 < len && source[k + 1] === "\\n") {\n` +
    '            break;\n          }\n' +
    `          if (c === " " || c === "\t" || c === "\\f" || c === "\\v" || c === "\\r") {`,
    '          if (c === "\\n" || c === "\\r") {\n            break;\n          }\n' +
    `          if (c === " " || c === "\t" || c === "\\f" || c === "\\v") {`)
  core = replaceOnce(core,
    '      while (i < text.length && text[i] !== "\\n") {\n        out += " ";\n        i++;\n      }',
    '      while (i < text.length && text[i] !== "\\n" && text[i] !== "\\r") {\n' +
    '        out += " ";\n        i++;\n      }')

  // stripWgslComments blanks comments in place: the replacement must keep the
  // source length *and* every CR, or every offset after a CR-only block comment
  // shifts. A // comment therefore ends at the first CR as well, and a block
  // comment is scrubbed only up to (not across) its CRs.
  core = replaceOnce(core,
    '      const newline = source.indexOf("\\n", end);\n      end = newline === -1 ? source.length : newline;',
    '      while (end < source.length && source[end] !== "\\n" && source[end] !== "\\r") {\n        end++;\n      }')
  core = replaceOnce(core,
    '      parts.push(source.slice(slash, end).replace(/[^\\n]+/g, (line) => " ".repeat(line.length)));',
    '      parts.push(source.slice(slash, end).replace(/[^\\r\\n]+/g, (line) => " ".repeat(line.length)));')

  // The directive insert offset walks the leading trivia of a WGSL module. Its
  // two // scans also stopped at LF only, so a CR-only comment ahead of a
  // module-scope directive (enable f16;) was skipped as if it were a whole
  // header: the defines landed above the directive instead of below it.
  core = replaceOnce(core,
    '          p += 2;\n          while (p < len && source[p] !== "\\n") {\n            p++;\n          }',
    '          p += 2;\n          while (p < len && source[p] !== "\\n" && source[p] !== "\\r") {\n            p++;\n          }')
  core = replaceOnce(core,
    '          j += 2;\n          while (j < len && source[j] !== "\\n") {\n            j++;\n          }',
    '          j += 2;\n          while (j < len && source[j] !== "\\n" && source[j] !== "\\r") {\n            j++;\n          }')

  core = replaceOnce(core, ' * Build: 0bd35aa1\n', ' * Build: 0bd35aa1 (stable subset)\n')
  return core
}
