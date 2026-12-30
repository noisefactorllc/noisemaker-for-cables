import { createProgramController } from './controller/program-controller.js'
import { installProgramOp as installProgramOpSource } from './op/install-program-op.js'
import { inspectCapabilities } from './runtime/capabilities.js'
import { catalogInfo, loadEngine } from './runtime/engine.js'

export const packageVersion = '0.1.0'
export const effectMetadata = catalogInfo

export * from './runtime/engine.js'

function isObjectLike(value) {
  return typeof value === 'object' && value !== null
}

function facadeMember(env, name, fallback) {
  const facade = isObjectLike(env.facade) ? env.facade : {}
  return env[name] ?? (typeof facade[name] === 'function' ? facade[name] : fallback)
}

function installProgramOp(op, env = {}) {
  if (!isObjectLike(env)) throw new TypeError('env must be an object')

  return installProgramOpSource(op, {
    ...env,
    capabilityInspector: facadeMember(env, 'capabilityInspector', inspectCapabilities),
    createProgramController: facadeMember(env, 'createProgramController', createProgramController),
    engineLoader: facadeMember(env, 'engineLoader', loadEngine),
  })
}

export { createProgramController, inspectCapabilities, installProgramOp }
