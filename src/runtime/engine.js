import {
  AudioState,
  CAMERA_FIELDS,
  CanvasRenderer,
  MidiState,
  Pipeline,
  WebGL2Backend,
  compileGraph,
  createLegacyEdition,
  extractShadersPragma,
  getEffect,
  lex,
  mergeIntoEnums,
  parse,
  registerEffect,
  registerOp,
  registerStarterOps,
  registerValidatorHook,
  sanitizeEnumName,
  stdEnums,
  validateProgramCamera,
  withLegacyEdition,
} from '../../vendor-cache/noisemaker-shaders-core.esm.js'

import { effectCount, effectIds, registerAllEffects } from '../generated/register-all-effects.js'
import { createLazyReadiness } from './readiness.js'
import { compileWithPragma, shadersPragmaInfo } from './shaders-pragma.js'

// The vendored core keeps its parameter-alias registry internal; its only public
// writer is CanvasRenderer.registerEffectWithRuntime. Seeding that registry with
// an alias stub makes the compiler's deprecated-parameter diagnostics match the
// reference runtime. The stub registration overwrites the real effect instances
// and the op spec, so both are snapshotted and restored immediately after.
let aliasRegistrar = null

function registerParamAliases(opName, aliases, opSpec, effectNames) {
  if (!aliasRegistrar) aliasRegistrar = new CanvasRenderer()
  const separator = opName.indexOf('.')
  const namespace = opName.slice(0, separator)
  const func = opName.slice(separator + 1)
  const names = effectNames || [func, opName, `${namespace}/${func}`, opName]
  const saved = names.map((name) => [name, getEffect(name)])
  aliasRegistrar.registerEffectWithRuntime({
    instance: { func, paramAliases: aliases },
    name: func,
    namespace,
  })
  for (const [name, instance] of saved) {
    if (instance) registerEffect(name, instance)
  }
  if (opSpec) registerOp(opName, opSpec)
}

const core = {
  mergeIntoEnums,
  registerEffect,
  registerOp,
  registerParamAliases,
  registerStarterOps,
  registerValidatorHook,
  sanitizeEnumName,
  stdEnums,
}

export const catalogInfo = Object.freeze({ effectCount, effectIds })

const ensureRegistered = createLazyReadiness(() => registerAllEffects(core))

// `write()`/`render()` targets are lexed as o0-o7, but `read3d()`/`write3d()`
// also accept a bare identifier, so a program can name a surface that is an
// Object.prototype member. Such a target never resolves to a real texture; it
// silently misbinds (e.g. `global___proto__`) or reads an inherited property
// from the surface maps. Reject those names before a graph is handed back.
//
// The set is derived rather than hand-listed: a fixed subset drifts as the
// runtime gains members, and each name it misses is the same silent misbinding
// it exists to stop. `prototype` is not an own member of Object.prototype but is
// kept because a surface of that name still shadows a constructor field.
const PROTOTYPE_SURFACE_NAMES = new Set([
  ...Object.getOwnPropertyNames(Object.prototype),
  'prototype',
])

function surfaceTargetName(value) {
  if (typeof value !== 'string' || value === '') return null
  return value.startsWith('global_') ? value.slice('global_'.length) : value
}

function findPrototypeSurfaceTargets(graph) {
  const offenders = new Set()
  const note = (value) => {
    const name = surfaceTargetName(value)
    if (name && PROTOTYPE_SURFACE_NAMES.has(name)) offenders.add(name)
  }
  for (const pass of Array.isArray(graph?.passes) ? graph.passes : []) {
    for (const value of Object.values(pass?.outputs ?? {})) note(value)
    // `read3d()`/`read()` surface names land on pass inputs, not outputs.
    for (const value of Object.values(pass?.inputs ?? {})) note(value)
    // Compute passes bind storage textures by id; the id is resolved against
    // the write surfaces the same way an output is.
    for (const value of Object.values(pass?.storageTextures ?? {})) note(value)
  }
  for (const key of Object.keys(graph?.textureSpecs ?? {})) note(key)
  // The render target is resolved as `writeSurfaces[renderSurface]`, so it
  // reaches the same lookup as an output rather than naming a pass slot.
  note(graph?.renderSurface)
  return [...offenders]
}

function rejectPrototypeSurfaceTargets(graph) {
  const offenders = findPrototypeSurfaceTargets(graph)
  if (offenders.length === 0) return graph
  const names = offenders.map((name) => `'${name}'`).join(', ')
  const error = new Error(`Surface target ${names} is not a valid surface name`)
  error.code = 'ERR_COMPILATION_FAILED'
  error.diagnostics = offenders.map((name) => ({
    code: 'S001',
    message: `Surface target '${name}' is not a valid surface name`,
    severity: 'error',
  }))
  throw error
}

// `read3d()`/`write3d()` take bare identifiers for both slots, and the 2.x
// compiler does not range-check either reference: `read3d(vol0, toString)`
// compiles with no diagnostic and the bogus geometry name is dropped, while
// `write3d(vol0, bogus)` publishes `global_bogus`. Both are silent misbindings,
// so the parsed references are checked before codegen. The checks read the AST
// rather than the finished graph because a dropped slot leaves no trace there.
const VOL_TARGET_NAME = /^vol[0-7]$/
const GEO_TARGET_NAME = /^geo[0-7]$/
const NONE_TARGET_NAME = 'none'

const SLOT_LABELS = { tex3d: 'volume', geo: 'geometry' }

// Walk the parsed program for read3d()/write3d() slots. OutputRef slots are
// real surfaces (o0-o7) and pass; `Ident` slots are the unchecked hole.
function surfaceTargetsOf(dsl) {
  const ast = parse(lex(dsl))
  const targets = []
  const visit = (node) => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) {
      for (const entry of node) visit(entry)
      return
    }
    if (node.type === 'Read3D' || node.type === 'Write3D') {
      for (const slot of ['tex3d', 'geo']) {
        const ref = node[slot]
        if (ref && typeof ref.name === 'string') {
          targets.push({
            name: ref.name,
            slot,
            refKind: ref.type,
            line: node.loc?.line ?? ref.loc?.line ?? null,
            col: node.loc?.col ?? ref.loc?.col ?? null,
          })
        }
      }
    }
    for (const [key, value] of Object.entries(node)) {
      if (key !== 'loc' && value && typeof value === 'object') visit(value)
    }
  }
  visit(ast)
  return targets
}

function surfaceTargetProblem({ name, slot, refKind }) {
  if (PROTOTYPE_SURFACE_NAMES.has(name)) return 'matching no real surface'
  // `o0`-`o7` are validated by the lexer and name real output surfaces.
  if (refKind === 'OutputRef') return null
  const pattern = slot === 'tex3d' ? VOL_TARGET_NAME : GEO_TARGET_NAME
  if (pattern.test(name) || name === NONE_TARGET_NAME) return null
  return `expected ${slot === 'tex3d' ? 'vol0-vol7' : 'geo0-geo7'} or none`
}

function assertSurfaceTargets(dsl) {
  if (typeof dsl !== 'string') return
  let targets
  try {
    targets = surfaceTargetsOf(dsl)
  } catch {
    // Malformed sources are reported by the compiler with proper diagnostics.
    return
  }
  const offenders = []
  const seen = new Set()
  for (const target of targets) {
    const key = `${target.slot}:${target.name}`
    if (seen.has(key)) continue
    seen.add(key)
    const problem = surfaceTargetProblem(target)
    if (problem) offenders.push({ ...target, problem })
  }
  if (offenders.length === 0) return
  const names = offenders.map(({ name }) => `'${name}'`).join(', ')
  const error = new Error(`Surface target ${names} is not a valid surface name`)
  error.code = 'ERR_COMPILATION_FAILED'
  error.diagnostics = offenders.map(({ name, slot, line, col, problem }) => ({
    code: 'S001',
    message: `Surface target '${name}' ${problem} in read3d()/write3d() ${SLOT_LABELS[slot]} slot`,
    severity: 'error',
    line,
    column: col,
  }))
  throw error
}

export async function compileProgram(dsl, options) {
  await ensureRegistered()
  const compileLegacy = typeof options?.compileLegacy === 'function'
    ? options.compileLegacy
    : (options?.legacyEdition
        ? (source) => withLegacyEdition(options.legacyEdition, () => compileGraph(source, options))
        : undefined)
  // `shaders 1*` programs are handed to the 1.x compiler, whose surface names
  // this 2.x validator knows nothing about. Check the pragma before validating
  // so a legacy program is routed, not pre-rejected with a bogus S001.
  const declaresLegacy = typeof dsl === 'string'
    && typeof extractShadersPragma === 'function'
    && shadersPragmaInfo(extractShadersPragma(dsl)) !== null
  if (!declaresLegacy) assertSurfaceTargets(dsl)
  const graph = await compileWithPragma(dsl, {
    compile2x: (source) => compileGraph(source, options),
    compileLegacy,
    extractShadersPragma,
  })
  return rejectPrototypeSurfaceTargets(graph)
}

const loadedEngine = Object.freeze({
  AudioState,
  CAMERA_FIELDS,
  MidiState,
  Pipeline,
  WebGL2Backend,
  catalogInfo,
  compileProgram,
  createLegacyEdition,
  validateProgramCamera,
  withLegacyEdition,
})

export async function loadEngine() {
  await ensureRegistered()
  return loadedEngine
}

export {
  AudioState,
  CAMERA_FIELDS,
  MidiState,
  Pipeline,
  WebGL2Backend,
  createLegacyEdition,
  validateProgramCamera,
  withLegacyEdition,
}
