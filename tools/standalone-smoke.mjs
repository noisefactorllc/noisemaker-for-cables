#!/usr/bin/env node

import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cp, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { arch, cpus, platform, release, tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from 'playwright'

const catalogEffectCount = Object.keys(
  JSON.parse(await readFile(new URL('../vendor-cache/effects/manifest.json', import.meta.url), 'utf8')),
).length

import { inspectCablesStandalone } from './lib/cables-standalone-identity.js'
import { graphicsFlags } from './lib/graphics-flags.js'
import { removeTemporaryDirectory } from './lib/remove-temporary-directory.js'
import { isDriverPerformanceNotice, renderErrorLines } from './lib/render-error-lines.js'
import { stopChild } from './lib/stop-child.js'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const patchPath = resolve(projectRoot, 'examples/noisemaker-program.cables')
const reportRoot = resolve(projectRoot, 'test-report')
const screenshotPath = resolve(reportRoot, 'standalone-smoke.png')
const reportPath = resolve(reportRoot, 'standalone-smoke.json')
const executableInput = process.env.CABLES_APP
const cdpPort = Number(process.env.CABLES_CDP_PORT || 9334)

if (!executableInput) {
  throw new Error('Set CABLES_APP to the Cables Standalone executable')
}

const sleep = (milliseconds) => new Promise((resolveSleep) => setTimeout(resolveSleep, milliseconds))
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function waitFor(check, message, timeout = 30_000) {
  const started = Date.now()
  let lastError
  while (Date.now() - started < timeout) {
    try {
      const value = await check()
      if (value) return value
    } catch (error) {
      lastError = error
    }
    await sleep(100)
  }
  throw new Error(`${message}${lastError ? `: ${lastError.message}` : ''}`)
}

// The DevTools endpoint can answer /json/version while the electron main
// process is still starting up (a cold CI runner's first-run op cache rewrite
// took >25s in cables 0.11.3 on windows-2025), which strands the websocket
// handshake inside connectOverCDP until its own timeout fires. Retry the
// connect so a slow startup cannot fail an otherwise healthy smoke run.
// attemptTimeouts lets call sites escalate: a busy main thread can hold the
// /json/version fetch Playwright uses to find the websocket URL past a fixed
// 60s window for minutes (run 36870464219, reloaded saved project on
// windows-2025/0.11.0: /json/version answered the poll but three 60s connects
// all timed out at 'retrieving websocket url'), so later attempts get more
// time rather than repeating the same window.
const connectOverCDPWithRetry = async (url, message, attemptTimeouts = [60_000, 60_000, 60_000], sleepMs = 2_000) => {
  let lastError
  for (let attempt = 1; attempt <= attemptTimeouts.length; attempt += 1) {
    try {
      return await chromium.connectOverCDP(url, { timeout: attemptTimeouts[attempt - 1] })
    } catch (error) {
      lastError = error
      if (attempt < attemptTimeouts.length) await sleep(sleepMs)
    }
  }
  throw new Error(
    `${message}: ${lastError && lastError.message ? lastError.message : String(lastError)}`,
  )
}

// The editor window can lag the DevTools HTTP endpoint: /json/version answers
// before the page target exists, and connectOverCDP against a target-less
// endpoint can strand. Wait for a page target to appear before connecting.
const waitForCdpPageTarget = async (url, message, timeout = 90_000) => {
  await waitFor(async () => {
    try {
      const response = await fetch(`${url}/json/list`, { signal: AbortSignal.timeout(5_000) })
      if (!response.ok) return false
      const targets = await response.json()
      return Array.isArray(targets) && targets.some((target) => target.type === 'page')
    } catch {
      return false
    }
  }, message, timeout)
}

const terminalLines = []
const consoleErrors = []
const pageErrors = []
// Saved-project editor instances keep their own output and stage times, so a
// failure in a later instance records that instance, not only the first editor.
const projectDiagnostics = { instances: [], reducedPatch: null, reducedSnapshot: null }
const instanceSummary = (instance) => ({
  attempt: instance.attempt,
  label: instance.label,
  port: instance.port,
  stagesMs: instance.stagesMs,
  teardownMs: instance.teardownMs,
  terminalLines: instance.terminalLines.slice(-120),
})
const driverPerformanceNotices = []
// Chromium's GPU feature status and devices, read over CDP once the editor is
// up, so a run that cannot create a WebGL context records why.
let gpuInfo = null

// Render errors in the given lines. Driver performance notices are set aside
// and reported, so a passing run shows what the classifier excluded.
const renderErrorsIn = (lines) => {
  for (const line of lines) {
    if (isDriverPerformanceNotice(line)) driverPerformanceNotices.push(String(line).slice(0, 300))
  }
  return renderErrorLines(lines)
}

// CI diagnostics: the standalone runners cannot serve job logs to this
// automation's read-only credentials, so any smoke failure must surface its
// state through GitHub workflow-command annotations and the uploaded
// test-report/ artifacts.
const assertNoRenderErrors = (matches, label) => {
  if (matches.length > 0) {
    for (const line of matches.slice(0, 20)) {
      console.error(`::error::${label}: ${String(line).slice(0, 400).replace(/%/g, '%25')}`)
    }
  }
  assert.deepEqual(
    matches,
    [],
    `${label}: ${JSON.stringify(matches.map((line) => String(line).slice(0, 300)))}`,
  )
}
const emitErrorAnnotations = (error) => {
  const detail = [
    `error: ${error && error.message ? error.message : String(error)}`,
    `stack: ${error && error.stack ? error.stack.split('\n').slice(0, 4).join(' | ') : 'none'}`,
    `terminalLines: ${JSON.stringify(terminalLines.slice(-40))}`,
    `consoleErrors: ${JSON.stringify(consoleErrors.slice(-10))}`,
    `pageErrors: ${JSON.stringify(pageErrors.slice(-10))}`,
  ]
  const lastInstance = projectDiagnostics.instances.at(-1)
  if (lastInstance) {
    detail.push(`projectInstance: ${JSON.stringify({ ...instanceSummary(lastInstance), terminalLines: lastInstance.terminalLines.slice(-40) })}`)
  }
  if (projectDiagnostics.reducedPatch) detail.push(`reducedPatch: ${JSON.stringify(projectDiagnostics.reducedPatch)}`)
  if (projectDiagnostics.reducedSnapshot) detail.push(`reducedSnapshot: ${JSON.stringify(projectDiagnostics.reducedSnapshot)}`)
  for (const line of detail) {
    // Keep each annotation under the ~3.5KB limit.
    for (let i = 0; i < line.length; i += 3000) {
      console.error(`::error::${line.slice(i, i + 3000).replace(/%/g, '%25')}`)
    }
  }
}
let browser
let child

await (async () => {

const cablesStandalone = await inspectCablesStandalone(executableInput)
const executable = cablesStandalone.executablePath
assert.equal(cablesStandalone.asarIntegrity.algorithm, 'SHA256')
assert.match(cablesStandalone.asarIntegrity.actualSha256, /^[0-9a-f]{64}$/)
if (cablesStandalone.platform === 'linux') {
  // Linux bundles ship no ElectronAsarIntegrity manifest; the identity check
  // records the computed header and whole-file digests instead.
  assert.equal(cablesStandalone.asarIntegrity.expectedSha256, null)
} else {
  assert.equal(
    cablesStandalone.asarIntegrity.asarPath,
    cablesStandalone.platform === 'windows'
      ? join(cablesStandalone.appDirectory, 'resources/app.asar')
      : join(cablesStandalone.appBundlePath, 'Contents/Resources/app.asar'),
  )
  assert.equal(
    cablesStandalone.asarIntegrity.actualSha256,
    cablesStandalone.asarIntegrity.expectedSha256,
  )
}

let userDataDirectory = await mkdtemp(join(tmpdir(), 'noisemaker-cables-smoke-'))
// On Linux the editor opens folders and links through xdg-open, which can
// start a browser or file manager on the test display. Put a stub first on the
// editor's PATH that records each request and opens nothing.
const externalOpenDirectory = process.platform === 'linux'
  ? await mkdtemp(join(tmpdir(), 'noisemaker-cables-open-'))
  : null
const externalOpenLog = externalOpenDirectory && join(externalOpenDirectory, 'requests.log')
const childEnvironment = {
  ...process.env,
  ELECTRON_DISABLE_SECURITY_WARNINGS: 'true',
  ...(externalOpenDirectory && {
    NOISEMAKER_SMOKE_OPEN_LOG: externalOpenLog,
    PATH: `${externalOpenDirectory}${delimiter}${process.env.PATH ?? ''}`,
  }),
}

try {
  if (externalOpenDirectory) {
    await writeFile(
      join(externalOpenDirectory, 'xdg-open'),
      '#!/bin/sh\nprintf \'%s\\n\' "$*" >> "$NOISEMAKER_SMOKE_OPEN_LOG"\n',
      { mode: 0o755 },
    )
  }
  await mkdir(reportRoot, { recursive: true })
  // A stuck editor process cannot be recovered by reconnecting to it: on
  // a Windows 11 PC (Standalone 0.11.0) the network service crashed and
  // restarted after launch, and all three 60 s connects to the first instance's
  // DevTools websocket hung. Relaunch the editor, like the project instances
  // below, on a fresh port and profile after ending the stuck process tree.
  // Attempt ports stay clear of the project instances' ports.
  for (let attempt = 1; ; attempt += 1) {
    const attemptPort = cdpPort + (attempt - 1) * 30
    child = spawn(executable, [
      `--patch=${patchPath}`,
      `--remote-debugging-port=${attemptPort}`,
      `--user-data-dir=${userDataDirectory}`,
      // Chromium helper processes (renderer, GPU) refuse to start inside
      // sandboxed automation hosts when their own sandbox cannot initialize,
      // which kills the GPU process on macOS hosts; --no-sandbox is also
      // required for the Linux CI container's chrome-sandbox SUID helper.
      '--no-sandbox',
      ...graphicsFlags(),
    ], {
      env: childEnvironment,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding('utf8')
      stream.on('data', (chunk) => terminalLines.push(...chunk.split(/\r?\n/).filter(Boolean)))
    }

    const cdpUrl = `http://127.0.0.1:${attemptPort}`
    try {
      await waitFor(async () => {
        const response = await fetch(`${cdpUrl}/json/version`, { signal: AbortSignal.timeout(5_000) })
        return response.ok
      }, 'Cables Standalone did not expose CDP')
      await waitForCdpPageTarget(cdpUrl, 'Cables Standalone did not expose an editor page target')
      browser = await connectOverCDPWithRetry(
        cdpUrl,
        'Cables Standalone DevTools endpoint did not accept the CDP connection',
        [60_000, 60_000],
      )
      break
    } catch (error) {
      if (attempt === 3) throw error
      console.error(`[smoke] editor instance attempt ${attempt} on port ${attemptPort} failed: ${error.message}\nterminal tail:\n${terminalLines.slice(-30).join('\n')}`)
      if (browser) await browser.close().catch(() => {})
      browser = undefined
      await stopChild(child)
      child = undefined
      // The relaunched editor starts from a fresh profile, and only its own
      // output counts toward the render-error checks.
      terminalLines.length = 0
      await removeTemporaryDirectory(userDataDirectory)
      userDataDirectory = await mkdtemp(join(tmpdir(), 'noisemaker-cables-smoke-'))
    }
  }
  gpuInfo = await browser.newBrowserCDPSession()
    .then((session) => Promise.race([
      session.send('SystemInfo.getInfo'),
      sleep(15_000).then(() => { throw new Error('SystemInfo.getInfo did not answer within 15 s') }),
    ]))
    .then(({ gpu }) => ({
      devices: gpu.devices,
      auxAttributes: gpu.auxAttributes,
      featureStatus: gpu.featureStatus,
    }))
    .catch((error) => ({ error: error.message }))
  const context = browser.contexts()[0]
  const page = await waitFor(() => context.pages()[0], 'Cables editor page did not open')
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  page.on('pageerror', (error) => pageErrors.push(error.message))

  const frame = await waitFor(
    () => page.frames().find((candidate) => candidate.url().includes('/dist/ui/')),
    'Cables editor frame did not load',
  )
  await waitFor(
    () => frame.evaluate(() => Boolean(globalThis.gui?.corePatch)),
    'Cables patch runtime did not initialize',
  )
  const introClose = frame.locator('.introjs-skipbutton', { hasText: 'Close' }).first()
  await introClose.waitFor({ state: 'visible', timeout: 15_000 }).catch(() => {})
  if (await introClose.isVisible().catch(() => false)) {
    await introClose.click({ timeout: 5_000 }).catch(() => {})
  }

  const keyboardFocus = await (async () => {
    await page.evaluate(() => {
      const canvas = document.querySelector('canvas')
      ;(canvas ?? document.body).focus()
    })
    const pageState = await page.evaluate(() => ({
      activeElement: document.activeElement?.tagName ?? null,
      hasFocus: document.hasFocus(),
    }))
    const tags = [await frame.evaluate(() => document.activeElement?.tagName ?? null)]
    for (const press of [1, 2]) {
      await page.keyboard.press('Tab')
      await sleep(150)
      tags.push(await frame.evaluate(() => document.activeElement?.tagName ?? null))
    }
    const after = await page.evaluate(() => document.activeElement?.tagName ?? null)
    // Accessible-control interaction: continue Tab traversal until a visible
    // editor control is focused, then send real keyboard Enter and Space to
    // it. Capture-phase listeners record any activation click and whether the
    // keydown default (activation) was prevented, without mutating the patch.
    const alreadyArmed = await frame.evaluate(() => Boolean(globalThis.__noisemakerKeyboardArm))
    if (!alreadyArmed) {
      await frame.evaluate(() => {
        globalThis.__noisemakerKeyboardArm = {
          click: (event) => {
            event.preventDefault()
            event.stopImmediatePropagation()
            globalThis.__noisemakerKeyboardClicks.push(
              event.target?.id || event.target?.tagName)
          },
          keydown: (event) => {
            setTimeout(() => globalThis.__noisemakerKeydowns.push({
              defaultPrevented: event.defaultPrevented,
              key: event.key,
              on: document.activeElement?.id || document.activeElement?.tagName,
            }), 0)
          },
        }
        globalThis.__noisemakerKeyboardClicks = []
        globalThis.__noisemakerKeydowns = []
        document.addEventListener('click', globalThis.__noisemakerKeyboardArm.click, {
          capture: true,
        })
        document.addEventListener('keydown', globalThis.__noisemakerKeyboardArm.keydown, {
          capture: true,
        })
      })
    }
    await frame.evaluate(() => {
      globalThis.__noisemakerKeyboardClicks.length = 0
      globalThis.__noisemakerKeydowns.length = 0
    })
    // Controls that hand work to the desktop (the project folder, external
    // links) open a file manager or browser on the host; pass over them.
    let focusedControl = null
    const skippedControls = []
    for (let tab = 0; tab < 60 && !focusedControl; tab += 1) {
      await page.keyboard.press('Tab')
      await sleep(120)
      const candidate = await frame.evaluate(() => {
        const el = document.activeElement
        if (!el || el === document.body) return null
        const isControl = el.tagName === 'BUTTON'
          || el.getAttribute?.('role') === 'button'
          || /(^|\s)(button|iconbutton|eleAsButton)/.test(String(el.className))
        if (!isControl) return null
        const href = el.getAttribute?.('href') ?? ''
        if (el.id === 'btn_patch_opendir' || /^(https?|file):/i.test(href) ||
            el.getAttribute?.('target') === '_blank') {
          return { skipped: el.id || href }
        }
        const rect = el.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return null
        return {
          className: String(el.className).slice(0, 60),
          id: el.id || null,
          role: el.getAttribute('role') || el.tagName.toLowerCase(),
          text: (el.textContent || '').trim().slice(0, 40),
        }
      })
      if (candidate?.skipped !== undefined) skippedControls.push(candidate.skipped)
      else focusedControl = candidate
    }
    assert.ok(focusedControl, 'Tab traversal did not focus a visible editor control')
    await page.keyboard.press('Enter')
    await sleep(250)
    await page.keyboard.press('Space')
    await sleep(250)
    const activation = await frame.evaluate(() => ({
      clicks: [...globalThis.__noisemakerKeyboardClicks],
      keydowns: [...globalThis.__noisemakerKeydowns],
    }))
    const activationKeys = activation.keydowns.filter((key) =>
      key.key === 'Enter' || key.key === ' ')
    assert.ok(
      activationKeys.length >= 2,
      `keyboard Enter/Space did not reach the focused control: ${JSON.stringify(activation)}`,
    )
    // Control probe outside the editor iframe: the same CDP keyboard events
    // activate a natively injected host-page control, recording that the
    // suppression above is editor-side.
    const hostPageActivation = await (async () => {
      await page.evaluate(() => {
        const button = document.createElement('button')
        button.id = 'noisemaker-kb-probe'
        button.textContent = 'probe'
        button.style.cssText = 'position:fixed;top:8px;left:8px;z-index:2147483647;'
        document.body.appendChild(button)
        window.__noisemakerHostKbClicks = []
        window.__noisemakerHostKbHandler = (event) => {
          window.__noisemakerHostKbClicks.push(
            event.target?.id || event.target?.tagName)
        }
        document.addEventListener('click', window.__noisemakerHostKbHandler, {
          capture: true,
        })
        button.focus()
      })
      await page.keyboard.press('Enter')
      await sleep(250)
      await page.keyboard.press('Space')
      await sleep(250)
      return await page.evaluate(() => {
        const clicks = [...window.__noisemakerHostKbClicks]
        document.getElementById('noisemaker-kb-probe').remove()
        document.removeEventListener('click', window.__noisemakerHostKbHandler, {
          capture: true,
        })
        delete window.__noisemakerHostKbClicks
        delete window.__noisemakerHostKbHandler
        return { activated: clicks.length >= 2, clicks }
      })
    })()
    assert.deepEqual(
      hostPageActivation,
      { activated: true, clicks: ['noisemaker-kb-probe', 'noisemaker-kb-probe'] },
      'the host page did not activate an injected control with the same keyboard events',
    )
    await frame.evaluate(() => {
      document.removeEventListener('click', globalThis.__noisemakerKeyboardArm.click, {
        capture: true,
      })
      document.removeEventListener('keydown', globalThis.__noisemakerKeyboardArm.keydown, {
        capture: true,
      })
      delete globalThis.__noisemakerKeyboardArm
      delete globalThis.__noisemakerKeyboardClicks
      delete globalThis.__noisemakerKeydowns
    })
    await page.keyboard.press('Escape')
    return {
      accessibleControls: {
        activationClicks: activation.clicks,
        activationDefaultPrevented: activationKeys.every((key) => key.defaultPrevented),
        focusedControl,
        hostPageActivation,
        keyboardEnterSpaceReachesControl: activationKeys.length >= 2,
        skippedControls,
      },
      after,
      hasFocus: pageState.hasFocus,
      pageActive: pageState.activeElement,
      tags,
    }
  })()
  assert.equal(
    keyboardFocus.hasFocus,
    true,
    'the editor page did not own keyboard focus',
  )
  assert.equal(
    keyboardFocus.after,
    'IFRAME',
    'Tab did not move host focus into the editor frame',
  )
  assert.ok(
    keyboardFocus.tags.some((tag, index) => index > 0 && tag !== keyboardFocus.tags[index - 1]),
    `Tab did not traverse editor focus: ${JSON.stringify(keyboardFocus.tags)}`,
  )

  const readProgramState = () => frame.evaluate(() => {
    const program = gui.corePatch().getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
    const texture = program?.getPort('Texture')?.get()
    return program ? {
      dsl: program.getPort('DSL').get(),
      error: program.getPort('Error').get(),
      height: texture?.height,
      ready: program.getPort('Ready').get(),
      texture: Boolean(texture?.tex),
      width: texture?.width,
    } : null
  })

  const readProgramPixels = () => frame.evaluate(() => {
    const patch = gui.corePatch()
    const texture = patch
      .getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
      ?.getPort('Texture')
      ?.get()
    if (!texture?.tex) throw new Error('Program output texture is unavailable')

    const gl = patch.cgl.gl
    const width = Math.min(texture.width, 128)
    const height = Math.min(texture.height, 96)
    const previous = {
      drawFramebuffer: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),
      packAlignment: gl.getParameter(gl.PACK_ALIGNMENT),
      pixelPackBuffer: gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING),
      readFramebuffer: gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),
    }
    const framebuffer = gl.createFramebuffer()
    if (!framebuffer) throw new Error('could not allocate readback framebuffer')

    try {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, framebuffer)
      gl.framebufferTexture2D(
        gl.READ_FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture.tex,
        0,
      )
      const status = gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)
      if (status !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error(`Program output framebuffer is incomplete: ${status}`)
      }
      gl.readBuffer(gl.COLOR_ATTACHMENT0)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
      gl.pixelStorei(gl.PACK_ALIGNMENT, 1)
      gl.finish()

      const pixels = new Float32Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, pixels)
      const words = new Uint32Array(pixels.buffer)
      let hash = 2166136261
      let maximum = -Infinity
      let minimum = Infinity
      let sum = 0
      for (let index = 0; index < pixels.length; index += 1) {
        const value = pixels[index]
        if (!Number.isFinite(value)) {
          throw new Error(`Program output is non-finite at channel ${index}`)
        }
        hash = Math.imul(hash ^ words[index], 16777619) >>> 0
        maximum = Math.max(maximum, value)
        minimum = Math.min(minimum, value)
        sum += value
      }
      return {
        hash: hash.toString(16).padStart(8, '0'),
        height,
        maximum,
        mean: sum / pixels.length,
        minimum,
        width,
      }
    } finally {
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, previous.drawFramebuffer)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, previous.readFramebuffer)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, previous.pixelPackBuffer)
      gl.pixelStorei(gl.PACK_ALIGNMENT, previous.packAlignment)
      gl.deleteFramebuffer(framebuffer)
    }
  })

  const initial = await waitFor(async () => {
    const state = await readProgramState()
    return state?.ready && state.texture && state.error === '' ? state : null
  }, 'default Program op did not become ready')
  assert.match(initial.dsl, /noise\(seed:\s*1/)

  const facade = await frame.evaluate(() => {
    const result = NoisemakerCablesGL.inspectCapabilities(gui.corePatch().cgl, { CGL })
    return {
      effectCount: NoisemakerCablesGL.effectMetadata.effectCount,
      effectIds: NoisemakerCablesGL.effectMetadata.effectIds.length,
      issues: [...result.issues],
      packageVersion: NoisemakerCablesGL.packageVersion,
      supported: result.supported,
    }
  })
  assert.deepEqual(facade, {
    effectCount: catalogEffectCount,
    effectIds: catalogEffectCount,
    issues: [],
    packageVersion: '0.1.0',
    supported: true,
  })

  const downstream = await frame.evaluate(() => {
    const patch = gui.corePatch()
    const program = patch.getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
    const viz = patch.getOpsByObjName('Ops.Ui.VizTexture')[0]
    return {
      inputIsProgramTexture:
        viz?.getPort('Texture In').get() === program?.getPort('Texture').get(),
      outputIsProgramTexture:
        viz?.getPort('Texture Out').get() === program?.getPort('Texture').get(),
      vizPresent: Boolean(viz),
    }
  })
  assert.deepEqual(downstream, {
    inputIsProgramTexture: true,
    outputIsProgramTexture: true,
    vizPresent: true,
  })

  const firstPixels = await readProgramPixels()
  const firstTime = await frame.evaluate(() =>
    gui.corePatch().getOpsByObjName('Ops.Anim.Timer_v2')[0].getPort('Time').get())
  const secondTime = await waitFor(async () => {
    const time = await frame.evaluate(() =>
      gui.corePatch().getOpsByObjName('Ops.Anim.Timer_v2')[0].getPort('Time').get())
    return time > firstTime ? time : null
  }, 'Cables Timer did not advance Noisemaker time')
  const secondPixels = await waitFor(async () => {
    const pixels = await readProgramPixels()
    return pixels.hash !== firstPixels.hash ? pixels : null
  }, 'animated Noisemaker pixels did not change', 10_000)
  assert.ok(secondTime > firstTime)

  const solidDsl = [
    'search synth',
    '',
    'solid(color: #d7263d, alpha: 1)',
    '  .write(o0)',
    '',
    'render(o0)',
  ].join('\n')
  await frame.evaluate((dsl) => {
    gui.corePatch().getOpsByObjName('Ops.Extension.Noisemaker.Program')[0].getPort('DSL').set(dsl)
  }, solidDsl)
  await sleep(1_000)
  const valid = await readProgramState()
  assert.equal(valid.ready, true)
  assert.equal(valid.error, '')
  const solidPixels = await waitFor(async () => {
    const pixels = await readProgramPixels()
    return pixels.hash !== secondPixels.hash ? pixels : null
  }, 'valid DSL hot-swap did not change pixels')

  const invalidDsl = [
    'search synth',
    '',
    'thisEffectDoesNotExist()',
    '  .write(o0)',
    '',
    'render(o0)',
  ].join('\n')
  await frame.evaluate((dsl) => {
    gui.corePatch().getOpsByObjName('Ops.Extension.Noisemaker.Program')[0].getPort('DSL').set(dsl)
  }, invalidDsl)
  const invalid = await waitFor(async () => {
    const state = await readProgramState()
    return state?.ready && state.texture && state.error ? state : null
  }, 'invalid DSL did not report an error while retaining last-good')
  assert.equal(invalid.width, valid.width)
  assert.equal(invalid.height, valid.height)
  await sleep(400)
  const retainedPixels = await readProgramPixels()
  assert.equal(
    retainedPixels.hash,
    solidPixels.hash,
    'invalid DSL replaced last-good pixels',
  )

  const mediaDsl = [
    'search synth',
    '',
    'media()',
    '  .write(o0)',
    '',
    'render(o0)',
  ].join('\n')
  await frame.evaluate(async (dsl) => {
    const patch = gui.corePatch()
    const program = patch.getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
    const color = await new Promise((resolveAdd, rejectAdd) => {
      const timeout = setTimeout(() => rejectAdd(new Error('timed out adding ColorTexture')), 10_000)
      gui.patchView.addOp('Ops.Gl.Textures.ColorTexture', {
        onOpAdd(op) {
          clearTimeout(timeout)
          resolveAdd(op)
        },
      })
    })
    color.setUiAttribs({ subPatch: 0, translate: { x: 420, y: 420 } })
    color.getPort('r').set(0.1)
    color.getPort('g').set(0.8)
    color.getPort('b').set(0.35)
    color.getPort('a').set(1)
    const hostTexture = await new Promise((resolveTexture, rejectTexture) => {
      const started = Date.now()
      const poll = () => {
        const texture = color.getPort('texture_out').get()
        if (texture?.tex) {
          resolveTexture(texture)
          return
        }
        if (Date.now() - started >= 10_000) {
          rejectTexture(new Error('ColorTexture did not allocate a WebGL handle'))
          return
        }
        setTimeout(poll, 25)
      }
      poll()
    })
    const gl = patch.cgl.gl
    const originalBindTexture = gl.bindTexture
    const originalReadPixels = gl.readPixels
    const probe = {
      bindCount: 0,
      colorId: color.id,
      hostHandle: hostTexture?.tex,
      originalBindTexture,
      originalReadPixels,
      readPixelsCount: 0,
    }
    gl.bindTexture = function bindTexture(target, texture) {
      if (texture === probe.hostHandle) probe.bindCount += 1
      return originalBindTexture.call(this, target, texture)
    }
    gl.readPixels = function readPixels(...args) {
      probe.readPixelsCount += 1
      return originalReadPixels.apply(this, args)
    }
    globalThis.__noisemakerMediaProbe = probe
    patch.link(color, 'texture_out', program, 'Input Texture')
    program.getPort('DSL').set(dsl)
  }, mediaDsl)
  try {
    await waitFor(async () => {
      const state = await readProgramState()
      return state?.ready && state.texture && state.error === '' ? state : null
    }, 'media program did not become ready')
  } catch (error) {
    const diagnostics = await frame.evaluate(() => {
      const patch = gui.corePatch()
      const program = patch.getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
      const color = patch.getOpsByObjName('Ops.Gl.Textures.ColorTexture')[0]
      const input = program?.getPort('Input Texture')
      const hostTexture = color?.getPort('texture_out')?.get()
      return {
        colorPresent: Boolean(color),
        hostHandle: Boolean(hostTexture?.tex),
        inputLinked: Boolean(input?.isLinked()),
        inputSameTexture: input?.get() === hostTexture,
        program: program && {
          error: program.getPort('Error').get(),
          ready: program.getPort('Ready').get(),
        },
      }
    })
    error.message += `: ${JSON.stringify(diagnostics)}`
    throw error
  }
  await sleep(750)
  const mediaProbe = await frame.evaluate(() => {
    const gl = gui.corePatch().cgl.gl
    const probe = globalThis.__noisemakerMediaProbe
    gl.bindTexture = probe.originalBindTexture
    gl.readPixels = probe.originalReadPixels
    delete globalThis.__noisemakerMediaProbe
    return {
      bindCount: probe.bindCount,
      hostHandle: Boolean(probe.hostHandle),
      readPixelsCount: probe.readPixelsCount,
    }
  })
  assert.equal(mediaProbe.hostHandle, true)
  assert.ok(mediaProbe.bindCount > 0, 'media render never bound the original CGL texture handle')
  assert.equal(mediaProbe.readPixelsCount, 0, 'media path performed a CPU readback')

  const canvasResizeRequest = { height: 270, width: 480 }
  // One bounded retry for the whole resize probe: a runner relayout race can
  // revert the CGL canvas to the window CSS size between setSize and the
  // texture re-render (run 36868533880, standalone macos-15-intel/0.11.0:
  // canvas, cgl and texture all back at the initial 640x320 while the probe
  // requested 480x270). Re-issuing setSize + Render is idempotent; a real
  // regression still fails after the second attempt.
  let canvasResizeBefore
  let canvasResize
  let canvasResizeTarget
  for (let canvasResizeAttempt = 1; canvasResizeAttempt <= 2 && !canvasResize; canvasResizeAttempt += 1) {
    canvasResizeBefore = await frame.evaluate(({ height, width }) => {
    const patch = gui.corePatch()
    const program = patch.getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
    const texture = program.getPort('Texture').get()
    globalThis.__noisemakerCanvasResizeProbe = { program, texture }
    const before = {
      canvasHeight: patch.cgl.canvasHeight,
      canvasWidth: patch.cgl.canvasWidth,
      height: texture?.height,
      mode: program.getPort('Size').get() === 0 ? 'Canvas' : program.getPort('Size').get(),
      programId: program.id,
      width: texture?.width,
    }
    patch.cgl.setSize(width, height)
    program.getPort('Render').trigger()
    return {
      ...before,
      requestedCss: { height, width },
      target: { height: patch.cgl.canvasHeight, width: patch.cgl.canvasWidth },
    }
  }, canvasResizeRequest)
    canvasResizeTarget = canvasResizeBefore.target
    assert.equal(canvasResizeBefore.mode, 'Canvas')
    assert.notDeepEqual(
      { height: canvasResizeBefore.height, width: canvasResizeBefore.width },
      canvasResizeTarget,
      'Canvas resize target must differ from the initial Program texture size',
    )

    try {
      canvasResize = await waitFor(async () => frame.evaluate(({ height, width }) => {
    const patch = gui.corePatch()
    const program = patch.getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
    const texture = program?.getPort('Texture')?.get()
    const probe = globalThis.__noisemakerCanvasResizeProbe
    if (
      texture?.width !== width ||
      texture?.height !== height ||
      patch.cgl.canvasWidth !== width ||
      patch.cgl.canvasHeight !== height
    ) return null

    const result = {
      canvas: {
        height: patch.cgl.canvas.height,
        width: patch.cgl.canvas.width,
      },
      cgl: {
        canvasHeight: patch.cgl.canvasHeight,
        canvasWidth: patch.cgl.canvasWidth,
        drawingBufferHeight: patch.cgl.gl.drawingBufferHeight,
        drawingBufferWidth: patch.cgl.gl.drawingBufferWidth,
        viewPort: [...patch.cgl.viewPort],
      },
      error: program.getPort('Error').get(),
      height: texture.height,
      mode: program.getPort('Size').get() === 0 ? 'Canvas' : program.getPort('Size').get(),
      programId: program.id,
      ready: program.getPort('Ready').get(),
      replacedTexture: texture !== probe.texture,
      stableProgram: program === probe.program,
      texture: Boolean(texture.tex),
      width: texture.width,
    }
    delete globalThis.__noisemakerCanvasResizeProbe
    return result
    }, canvasResizeTarget), 'Canvas-mode Program texture did not follow the CGL canvas resize')
    } catch (error) {
      if (canvasResizeAttempt >= 2) {
        const diagnostics = await frame.evaluate(() => {
      const patch = gui.corePatch()
      const program = patch.getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
      const texture = program?.getPort('Texture')?.get()
      return {
        canvas: {
          clientHeight: patch.cgl.canvas.clientHeight,
          clientWidth: patch.cgl.canvas.clientWidth,
          height: patch.cgl.canvas.height,
          width: patch.cgl.canvas.width,
        },
        cgl: {
          canvasHeight: patch.cgl.canvasHeight,
          canvasWidth: patch.cgl.canvasWidth,
          drawingBufferHeight: patch.cgl.gl.drawingBufferHeight,
          drawingBufferWidth: patch.cgl.gl.drawingBufferWidth,
          viewPort: [...patch.cgl.viewPort],
        },
        program: {
          error: program?.getPort('Error')?.get(),
          height: texture?.height,
          mode: program?.getPort('Size')?.get(),
          ready: program?.getPort('Ready')?.get(),
          width: texture?.width,
        },
      }
    })
        error.message += `: ${JSON.stringify(diagnostics)}`
        throw error
      }
    }
  }
  assert.deepEqual(canvasResize, {
    canvas: canvasResizeTarget,
    cgl: {
      canvasHeight: canvasResizeTarget.height,
      canvasWidth: canvasResizeTarget.width,
      drawingBufferHeight: canvasResizeTarget.height,
      drawingBufferWidth: canvasResizeTarget.width,
      viewPort: [0, 0, canvasResizeTarget.width, canvasResizeTarget.height],
    },
    error: '',
    height: canvasResizeTarget.height,
    mode: 'Canvas',
    programId: canvasResizeBefore.programId,
    ready: true,
    replacedTexture: true,
    stableProgram: true,
    texture: true,
    width: canvasResizeTarget.width,
  })

  const resize = await frame.evaluate(async () => {
    const program = gui.corePatch().getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
    program.getPort('Size').set('Manual')
    program.getPort('Width').set(320)
    program.getPort('Height').set(180)
    await new Promise((resolveResize) => setTimeout(resolveResize, 1_000))
    const before = program.getPort('Texture').get()
    program.getPort('Reset').trigger()
    await new Promise((resolveReset) => setTimeout(resolveReset, 1_000))
    const after = program.getPort('Texture').get()
    return {
      error: program.getPort('Error').get(),
      height: after?.height,
      ready: program.getPort('Ready').get(),
      stableTexture: before === after,
      width: after?.width,
    }
  })
  assert.deepEqual(resize, {
    error: '',
    height: 180,
    ready: true,
    stableTexture: true,
    width: 320,
  })

  const recreated = await frame.evaluate(async () => {
    const patch = gui.corePatch()
    const oldProgram = patch.getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
    const main = patch.getOpsByObjName('Ops.Gl.MainLoop_v2')[0]
    const timer = patch.getOpsByObjName('Ops.Anim.Timer_v2')[0]
    const viz = patch.getOpsByObjName('Ops.Ui.VizTexture')[0]
    patch.deleteOp(oldProgram.id)
    await new Promise((resolveDelete) => setTimeout(resolveDelete, 250))
    const program = await new Promise((resolveAdd, rejectAdd) => {
      const timeout = setTimeout(() => rejectAdd(new Error('timed out recreating Program')), 10_000)
      gui.patchView.addOp('Ops.Extension.Noisemaker.Program', {
        onOpAdd(op) {
          clearTimeout(timeout)
          resolveAdd(op)
        },
      })
    })
    program.setUiAttribs({ subPatch: 0, translate: { x: 420, y: 100 } })
    patch.link(main, 'trigger', program, 'Render')
    patch.link(timer, 'Time', program, 'Time')
    patch.link(program, 'Texture', viz, 'Texture In')
    return { id: program.id, oldId: oldProgram.id }
  })
  assert.notEqual(recreated.id, recreated.oldId)
  const finalState = await waitFor(async () => {
    const state = await readProgramState()
    return state?.ready && state.texture && state.error === '' ? state : null
  }, 'recreated Program op did not render successfully')
  assert.equal(finalState.ready, true)

  // Saved-project lifecycle: copy the committed project (patch file plus the op
  // directory it references) into a fresh location and open it in further
  // Standalone instances. This exercises the ordinary saved-project lifecycle:
  // the project loads after a full editor restart and renders again, the
  // Noisemaker op can be removed from the saved project and the reduced project
  // still loads cleanly, and a legacy-parameter saved project (retired
  // parameter aliases) fails closed through the current op with the compiler's
  // unknown-argument diagnostic.
  // CDP websocket connects on CI runners can hang after a successful
  // /json/version poll (observed on windows-2025); boot the instance again
  // once before giving up.
  // Each attempt listens on its own port, so a retry never meets a DevTools
  // socket an earlier attempt's process left behind. Instances use base ports a
  // step apart, so the attempt offsets never collide with another instance.
  const bootProjectInstance = async (patchPath, basePort, label) => {
    let lastError
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const cdpPort = basePort + (attempt - 1) * 10
      const profile = await mkdtemp(join(tmpdir(), 'noisemaker-cables-project-profile-'))
      const terminalLines = []
      const terminalTimeline = []
      const record = { attempt, label, port: cdpPort, stagesMs: {}, teardownMs: null, terminalLines, terminalTimeline }
      projectDiagnostics.instances.push(record)
      const spawnedAt = Date.now()
      const reached = (stage) => { record.stagesMs[stage] = Date.now() - spawnedAt }
      const url = `http://127.0.0.1:${cdpPort}`
      const child = spawn(executable, [
        `--patch=${patchPath}`,
        `--remote-debugging-port=${cdpPort}`,
        `--user-data-dir=${profile}`,
        '--no-sandbox',
        ...graphicsFlags(),
      ], {
        env: childEnvironment,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      for (const stream of [child.stdout, child.stderr]) {
        stream.setEncoding('utf8')
        stream.on('data', (chunk) => {
          const arrivedMs = Date.now() - spawnedAt
          for (const line of chunk.split(/\r?\n/).filter(Boolean)) {
            terminalLines.push(line)
            terminalTimeline.push([arrivedMs, line])
          }
        })
      }
      let browser
      let frame
      try {
        // Abort each probe so a stalled endpoint cannot hold one fetch past
        // the wait's own deadline.
        await waitFor(async () => {
          const response = await fetch(`${url}/json/version`, { signal: AbortSignal.timeout(5_000) })
          return response.ok
        }, 'reloaded saved project did not expose CDP', 90_000)
        reached('version')
        await waitForCdpPageTarget(url, 'reloaded saved project did not expose an editor page target')
        reached('pageTarget')
        browser = await connectOverCDPWithRetry(
          url,
          'reloaded saved project DevTools endpoint did not accept the CDP connection',
          [60_000, 120_000, 120_000],
          10_000,
        )
        reached('connect')
        const page = await waitFor(
          () => browser.contexts()[0].pages()[0],
          'reloaded editor page did not open',
        )
        frame = await waitFor(
          () => page.frames().find((candidate) => candidate.url().includes('/dist/ui/')),
          'reloaded editor frame did not load',
        )
        await waitFor(
          () => frame.evaluate(() => Boolean(globalThis.gui?.corePatch)),
          'reloaded patch runtime did not initialize',
        )
        reached('runtime')
        console.error(`[smoke] ${label} instance on port ${cdpPort} (attempt ${attempt}) reached ${JSON.stringify(record.stagesMs)} ms after spawn`)
        const readProgramState = async () => frame.evaluate(() => {
          const program = gui.corePatch().getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
          if (!program) return null
          const texture = program.getPort('Texture')?.get()
          return {
            dsl: program.getPort('DSL').get(),
            error: program.getPort('Error').get(),
            height: texture?.height,
            ready: program.getPort('Ready').get(),
            texture: Boolean(texture?.tex),
            width: texture?.width,
          }
        })
        return { browser, child, frame, profile, readProgramState, record, terminalLines }
      } catch (error) {
        // Sandboxed or cold-start hosts can exceed the default 30 s CDP wait;
        // surface the instance's own output before failing or retrying.
        console.error(`[smoke] project instance attempt ${attempt} on port ${cdpPort} failed: ${error.message}\nterminal tail:\n${terminalLines.slice(-30).join('\n')}`)
        lastError = error
        if (browser) await browser.close().catch(() => {})
        await stopChild(child)
        await removeTemporaryDirectory(profile)
      }
    }
    throw lastError
  }

  const reloadRoot = await mkdtemp(join(tmpdir(), 'noisemaker-cables-reload-'))
  const reloadProjectDirectory = join(reloadRoot, 'project')
  const reloadPatchPath = join(reloadProjectDirectory, 'noisemaker-program.cables')
  await cp(patchPath, reloadPatchPath)
  await cp(
    resolve(projectRoot, 'Ops.Extension.Noisemaker'),
    join(reloadRoot, 'Ops.Extension.Noisemaker'),
    { recursive: true },
  )
  // Close a project instance and record how long each teardown step takes,
  // with the editor's own output and when each line arrived after spawn.
  const closeProjectInstance = async (instance) => {
    const { record } = instance
    record.teardownMs = {}
    const step = async (name, action) => {
      const started = Date.now()
      try {
        await action()
      } finally {
        record.teardownMs[name] = Date.now() - started
      }
    }
    if (instance.browser) await step('browserClose', () => instance.browser.close().catch(() => {}))
    await step('stopChild', () => stopChild(instance.child))
    await step('removeProfile', () => removeTemporaryDirectory(instance.profile))
    const output = record.terminalTimeline.slice(-80).map(([ms, line]) => `  +${ms} ${line.slice(0, 240)}`)
    console.error(`[smoke] ${record.label} instance teardown ${JSON.stringify(record.teardownMs)} ms; editor output (ms after spawn):\n${output.join('\n')}`)
  }
  const reloadPatchSha256 = digest(await readFile(reloadPatchPath))
  const reloadCdpPort = cdpPort + 1
  // Hold the first editor's render loop while the saved-project editors run.
  // Every editor on a runner without a GPU draws through one shared software
  // device, so a running first editor queues its frames ahead of each later
  // editor's load and teardown. The frame counts show the loop ran before the
  // hold and stood still during it.
  const firstEditorFrames = () => frame.evaluate(() => {
    const patch = gui.corePatch()
    for (const method of ['pause', 'resume', 'getFrameNum']) {
      if (typeof patch[method] !== 'function') throw new Error(`patch.${method} is unavailable`)
    }
    return patch.getFrameNum()
  })
  const firstEditorHold = { framesBefore: await firstEditorFrames() }
  await sleep(2_000)
  firstEditorHold.framesAfterTwoSeconds = await firstEditorFrames()
  await frame.evaluate(() => gui.corePatch().pause())
  // A frame already scheduled when the hold starts may still run.
  await sleep(500)
  firstEditorHold.framesAtHold = await firstEditorFrames()
  console.error(`[smoke] first editor held for the saved-project editors ${JSON.stringify(firstEditorHold)}`)
  let savedProjectReload
  console.error('[smoke] booting reload instance')
  let instance = await bootProjectInstance(reloadPatchPath, reloadCdpPort, 'reload')
  try {
    const reloadedState = await waitFor(async () => {
      const state = await instance.readProgramState()
      return state?.ready && state.texture && state.error === '' ? state : null
    }, 'reloaded saved project did not render the committed Program op')
    assert.match(reloadedState.dsl, /noise\(seed:\s*1/)
    savedProjectReload = {
      patchSha256: reloadPatchSha256,
      ready: reloadedState.ready,
      size: { height: reloadedState.height, width: reloadedState.width },
    }

    // Removal from a saved project: delete the Noisemaker op in the loaded
    // saved project, persist the reduced patch, and reopen it in a fresh
    // editor instance.
    const removal = await instance.frame.evaluate(() => {
      const patch = gui.corePatch()
      const program = patch.getOpsByObjName('Ops.Extension.Noisemaker.Program')[0]
      patch.deleteOp(program.id)
      const serialized = typeof patch.serialize === 'function'
        ? patch.serialize()
        : (typeof patch.toJSON === 'function' ? patch.toJSON() : null)
      return {
        opCount: patch.getOpsByObjName('Ops.Extension.Noisemaker.Program').length,
        opIds: patch.ops ? patch.ops.map((op) => op.objName) : null,
        serialized: serialized === null ? null : (typeof serialized === 'string' ? serialized : JSON.stringify(serialized)),
      }
    })
    assert.equal(removal.opCount, 0, 'Noisemaker Program op was not removed from the loaded saved project')
    const removalTerminalErrors = renderErrorsIn(instance.terminalLines)
    assert.deepEqual(removalTerminalErrors, [], 'removing the op from the saved project logged errors')
    // Persist the reduced project in the original saved format (the editor's
    // serialize() omits objName, so its output is not reloadable): take the
    // saved project file, drop the Program op entry and the links that
    // referenced it, and reopen the result in a fresh editor instance.
    const originalProject = JSON.parse(await readFile(reloadPatchPath, 'utf8'))
    const removedProgramIds = new Set(
      originalProject.ops
        .filter((op) => op.objName === 'Ops.Extension.Noisemaker.Program')
        .map((op) => op.id),
    )
    const reducedProject = {
      ...originalProject,
      ops: originalProject.ops.filter((op) => !removedProgramIds.has(op.id)),
    }
    for (const op of reducedProject.ops) {
      for (const portsKey of ['portsIn', 'portsOut']) {
        for (const port of op[portsKey] ?? []) {
          for (const linkKey of ['links']) {
            if (Array.isArray(port[linkKey])) {
              port[linkKey] = port[linkKey].filter((link) =>
                !removedProgramIds.has(link.objIn) && !removedProgramIds.has(link.objOut))
            }
          }
        }
      }
    }
    const reducedText = `${JSON.stringify(reducedProject, null, 2)}\n`
    await writeFile(reloadPatchPath, reducedText)
    projectDiagnostics.reducedPatch = {
      opsWritten: reducedProject.ops.map((op) => op.objName),
      writtenSha256: digest(reducedText),
    }
  } finally {
    await closeProjectInstance(instance)
  }

  // The reload instance was still open on this file when the reduced project
  // was written. Record the file the reduced instance opens.
  if (projectDiagnostics.reducedPatch) {
    const reducedBytes = await readFile(reloadPatchPath)
    let opsBeforeBoot = null
    try {
      opsBeforeBoot = JSON.parse(reducedBytes.toString('utf8')).ops?.map((op) => op.objName ?? null) ?? null
    } catch (error) {
      opsBeforeBoot = `unparsable: ${String(error?.message ?? error).slice(0, 200)}`
    }
    Object.assign(projectDiagnostics.reducedPatch, { beforeBootSha256: digest(reducedBytes), opsBeforeBoot })
    console.error(`[smoke] reduced patch ${JSON.stringify(projectDiagnostics.reducedPatch)}`)
  }

  console.error('[smoke] booting reduced instance')
  const reducedInstance = await bootProjectInstance(reloadPatchPath, reloadCdpPort + 1, 'reduced')
  let savedProjectRemoval
  try {
    const reducedWaitStarted = Date.now()
    let reducedState
    try {
      reducedState = await waitFor(() => reducedInstance.frame.evaluate(() => {
        const mainLoop = gui.corePatch().getOpsByObjName('Ops.Gl.MainLoop_v2').length
        if (mainLoop !== 1) return null
        return {
          noisemakerOps: gui.corePatch().getOpsByObjName('Ops.Extension.Noisemaker.Program').length,
          mainLoop,
        }
      }), 'reduced saved project did not load its remaining ops')
    } catch (error) {
      // Record what the editor holds when the wait ends: no patch, a patch
      // still loading, or a loaded patch without the expected ops.
      projectDiagnostics.reducedSnapshot = await Promise.race([
        reducedInstance.frame.evaluate(() => {
          const patch = globalThis.gui?.corePatch?.()
          if (!patch) return { patch: false }
          const objNames = (patch.ops ?? []).map((op) => op.objName)
          let loadingProgress = null
          try {
            loadingProgress = patch.loading?.getProgress?.() ?? null
          } catch {}
          return { loadingProgress, objNames: objNames.slice(0, 40), opCount: objNames.length, patch: true }
        }),
        sleep(10_000).then(() => ({ evaluateTimedOut: true })),
      ]).catch((snapshotError) => ({ evaluateError: String(snapshotError?.message ?? snapshotError).slice(0, 300) }))
      projectDiagnostics.reducedSnapshot.waitedMs = Date.now() - reducedWaitStarted
      throw error
    }
    console.error(`[smoke] reduced instance held its remaining ops ${Date.now() - reducedWaitStarted} ms after its patch runtime initialized`)
    assert.equal(reducedState.noisemakerOps, 0, 'reduced saved project still contains the Noisemaker op')
    assert.equal(reducedState.mainLoop, 1, 'reduced saved project lost its other ops')
    const reducedTerminalErrors = renderErrorsIn(reducedInstance.terminalLines)
    assertNoRenderErrors(reducedTerminalErrors, 'the reduced saved project logged errors on reload')
    savedProjectRemoval = { noisemakerOps: reducedState.noisemakerOps, mainLoop: reducedState.mainLoop, opCount: reducedState.opCount }
  } finally {
    await closeProjectInstance(reducedInstance)
  }

  // Saved-project upgrade: a project saved against an older parameter surface
  // (retired parameter aliases) must fail closed through the current op: the
  // retired names no longer compile, and the op surfaces the compiler's
  // unknown-argument diagnostic on its Error port instead of rendering or
  // crashing the editor.
  const upgradePatchPath = join(reloadProjectDirectory, 'noisemaker-program-legacy-parameters.cables')
  const upgradedProject = JSON.parse(await readFile(patchPath, 'utf8'))
  const legacyDsl = 'search synth\nnoise(noiseType: 10).write(o0)\nrender(o0)'
  for (const op of upgradedProject.ops) {
    if (op.objName === 'Ops.Extension.Noisemaker.Program') {
      const dslPort = op.portsIn.find((port) => port.name === 'DSL')
      dslPort.value = legacyDsl
    }
  }
  await writeFile(upgradePatchPath, `${JSON.stringify(upgradedProject, null, 2)}\n`)
  console.error('[smoke] booting legacy-parameter instance')
  const upgradeInstance = await bootProjectInstance(upgradePatchPath, reloadCdpPort + 2, 'legacy-parameter')
  let savedProjectUpgrade
  try {
    const upgradedState = await waitFor(async () => {
      const state = await upgradeInstance.readProgramState()
      return state?.error && !state.ready ? state : null
    }, 'legacy-parameter saved project did not surface the retired-parameter compile error')
    assert.match(upgradedState.dsl, /noiseType:/)
    assert.match(upgradedState.error, /Unknown argument 'noiseType'/)
    assert.equal(upgradedState.ready, false)
    const upgradeTerminalErrors = renderErrorsIn(upgradeInstance.terminalLines)
    assertNoRenderErrors(upgradeTerminalErrors, 'the legacy-parameter saved project logged errors on reload')
    savedProjectUpgrade = {
      error: upgradedState.error,
      ready: upgradedState.ready,
    }
  } finally {
    await closeProjectInstance(upgradeInstance)
  }
  firstEditorHold.framesAtRelease = await firstEditorFrames()
  await frame.evaluate(() => gui.corePatch().resume())
  console.error(`[smoke] first editor released ${JSON.stringify(firstEditorHold)}`)
  if (typeof firstEditorHold.framesAtHold === 'number') {
    assert.equal(firstEditorHold.framesAtRelease, firstEditorHold.framesAtHold,
      'the first editor rendered while the saved-project editors ran')
  }
  console.error('[smoke] removing reload tree')
  await removeTemporaryDirectory(reloadRoot)

  console.error('[smoke] screenshot')
  const screenshot = await page.screenshot({ path: screenshotPath })
  const glOrPromiseErrors = renderErrorsIn([...consoleErrors, ...pageErrors])
  assertNoRenderErrors(glOrPromiseErrors, 'the editor session logged console or page errors')

  const terminalGlErrors = renderErrorsIn(terminalLines)
  assertNoRenderErrors(terminalGlErrors, 'the editor session logged terminal errors')

  const report = {
    cablesStandalone,
    host: {
      platform: platform(),
      architecture: arch(),
      release: release(),
      cpu: cpus()[0]?.model,
      sourceSha: process.env.GITHUB_SHA ?? null,
      gpuInfo,
      graphics: await frame.evaluate(() => {
        const gl = gui.corePatch().cgl.gl
        const debug = gl.getExtension('WEBGL_debug_renderer_info')
        return {
          renderer: gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
          vendor: gl.getParameter(debug ? debug.UNMASKED_VENDOR_WEBGL : gl.VENDOR),
          version: gl.getParameter(gl.VERSION),
        }
      }),
    },
    canvasResize,
    canvasResizeBefore,
    consoleErrors,
    externalOpens: externalOpenLog
      ? (await readFile(externalOpenLog, 'utf8').catch(() => '')).split('\n').filter(Boolean)
      : null,
    driverPerformanceNotices: {
      count: driverPerformanceNotices.length,
      samples: driverPerformanceNotices.slice(0, 3),
    },
    facade,
    finalState,
    initial,
    keyboardFocus,
    mediaProbe,
    pageErrors,
    pixels: {
      animated: { first: firstPixels, second: secondPixels },
      invalidRetainedHash: retainedPixels.hash,
      solid: solidPixels,
    },
    recreated,
    resize,
    savedProjectRemoval,
    savedProjectReload,
    savedProjectUpgrade,
    screenshot: 'test-report/standalone-smoke.png',
    screenshotSha256: digest(screenshot),
    time: { first: firstTime, second: secondTime },
  }
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`)
  console.log(JSON.stringify(report, null, 2))
} finally {
  if (browser) await browser.close().catch(() => {})
  if (child) await stopChild(child)
  await removeTemporaryDirectory(userDataDirectory)
  if (externalOpenDirectory) await removeTemporaryDirectory(externalOpenDirectory)
}
})().catch(async (error) => {
  emitErrorAnnotations(error)
  try {
    await mkdir(reportRoot, { recursive: true })
    await writeFile(join(reportRoot, 'standalone-smoke-failure.json'), `${JSON.stringify({
      error: error && error.message ? error.message : String(error),
      stack: error && error.stack ? error.stack : null,
      consoleErrors, pageErrors, gpuInfo, terminalLines: terminalLines.slice(-200),
      projectInstances: projectDiagnostics.instances.map(instanceSummary),
      reducedPatch: projectDiagnostics.reducedPatch,
      reducedSnapshot: projectDiagnostics.reducedSnapshot,
    }, null, 2)}\n`)
  } catch {}
  process.exitCode = 1
})
