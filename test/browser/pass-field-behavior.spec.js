import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { expect, test } from '@playwright/test'

// Ported from upstream noisemaker's shaders/tests/test_pass_clear_render.mjs and
// test_pass_viewport_render.mjs (vendored at Build 96f336c6): an effect pass with
// `clear: true` clears the bound colour attachment to transparent black before it
// draws (matching WebGPU's render-pass loadOp), and an effect pass with an authored
// `viewport` box renders only inside that box, with omitted origins resolving to 0
// and authored y=0 addressing the bottom row of the presented image.
//
// Both legs run on the port's Cables WebGL2 adapter through the shared parity
// harness, so the assertions bind the behaviour to the exact vendored core bytes:
// each test first checks the vendored core digest against the coverage matrix
// authority pin and fails on any unbound core change.

const SIZE = 64
const BLUE = [0, 0, 1, 1]
const RED = [1, 0, 0, 1]
const TRANSPARENT = [0, 0, 0, 0]

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const coreSha256 = createHash('sha256')
  .update(readFileSync(join(root, 'vendor-cache/noisemaker-shaders-core.esm.js')))
  .digest('hex')

async function renderCase(page, { name, passes }) {
  await page.goto('/test/browser/fixture.html')
  return page.evaluate(async ({ name, passes, size }) => {
    const core = await import('/vendor-cache/noisemaker-shaders-core.esm.js')
    const { loadEngine } = await import('/src/runtime/engine.js')
    const { runAdapterCase } = await import('/test/browser/harness/pipeline.js')
    const { createHarnessContext, destroyHarnessContext } = await import('/test/browser/harness/webgl.js')
    await loadEngine()
    core.registerOp(`user.${name}`, { name, args: [] })
    core.registerStarterOps([`user.${name}`])
    core.registerEffect(`user.${name}`, new core.Effect({
      name, func: name,
      shaders: {
        blue: { glsl: `#version 300 es\nprecision highp float;\nout vec4 fragColor;\nvoid main() { fragColor = vec4(0.0, 0.0, 1.0, 1.0); }\n` },
        red: { glsl: `#version 300 es\nprecision highp float;\nout vec4 fragColor;\nvoid main() { fragColor = vec4(1.0, 0.0, 0.0, 1.0); }\n` },
        point: { glsl: `#version 300 es\nprecision highp float;\nout vec4 fragColor;\nvoid main() {\n  if (ivec2(gl_FragCoord.xy) != ivec2(16, 16)) discard;\n  fragColor = vec4(1.0, 0.0, 0.0, 1.0);\n}\n` },
      },
      passes,
    }))
    const context = createHarnessContext(size, size)
    try {
      const { captures } = await runAdapterCase({
        id: name, width: size, height: size,
        dsl: `search user, filter; ${name}().write(o0); render(o0)`,
      }, context)
      const capture = captures.get(`${name}@0`)
      return {
        size: [capture.width, capture.height],
        pixels: [...capture.data],
        glError: context.gl.getError(),
      }
    } finally {
      destroyHarnessContext(context, { loseContext: true })
    }
  }, { name, passes, size: SIZE })
}

test.describe.serial('ported pass clear and viewport behaviour', () => {
  test('the vendored core matches the coverage matrix authority pin', () => {
    const matrix = JSON.parse(readFileSync(join(root, 'parity/coverage-matrix.json'), 'utf8'))
    expect(matrix.checkpoint.authority.coreSha256).toBe(coreSha256)
  })

  test('an effect pass with clear true clears the colour attachment before drawing', async ({ page }) => {
    const cleared = await renderCase(page, {
      name: 'vpClearTrue',
      passes: [
        { name: 'base', program: 'blue', inputs: {}, outputs: { color: 'outputTex' } },
        { name: 'mark', program: 'point', clear: true, inputs: {}, outputs: { color: 'outputTex' } },
      ],
    })
    expect(cleared.size).toEqual([SIZE, SIZE])
    expect(cleared.glError).toBe(0)
    const mismatches = []
    const markedIndex = (SIZE - 1 - 16) * SIZE + 16
    for (let index = 0; index < SIZE * SIZE; index += 1) {
      const expected = index === markedIndex ? RED : TRANSPARENT
      const actual = cleared.pixels.slice(index * 4, index * 4 + 4)
      if (actual.some((value, channel) => Math.abs(value - expected[channel]) > 1e-6)) {
        mismatches.push({ index, column: index % SIZE, row: Math.floor(index / SIZE), actual, expected })
      }
    }
    expect(mismatches).toEqual([])
  })

  test('an effect pass without clear keeps the prior colour attachment content', async ({ page }) => {
    const kept = await renderCase(page, {
      name: 'vpClearFalse',
      passes: [
        { name: 'base', program: 'blue', inputs: {}, outputs: { color: 'outputTex' } },
        { name: 'mark', program: 'point', clear: false, inputs: {}, outputs: { color: 'outputTex' } },
      ],
    })
    expect(kept.size).toEqual([SIZE, SIZE])
    expect(kept.glError).toBe(0)
    const markedIndex = (SIZE - 1 - 16) * SIZE + 16
    const mismatches = []
    for (let index = 0; index < SIZE * SIZE; index += 1) {
      const expected = index === markedIndex ? RED : BLUE
      const actual = kept.pixels.slice(index * 4, index * 4 + 4)
      if (actual.some((value, channel) => Math.abs(value - expected[channel]) > 1e-6)) {
        mismatches.push({ index, column: index % SIZE, row: Math.floor(index / SIZE), actual, expected })
      }
    }
    expect(mismatches).toEqual([])
  })

  test('a texture-output pass renders only inside an authored viewport box', async ({ page }) => {
    const boxed = await renderCase(page, {
      name: 'vpBox',
      passes: [
        { name: 'base', program: 'blue', inputs: {}, outputs: { color: 'outputTex' } },
        {
          name: 'inset', program: 'red', clear: false,
          viewport: { x: 0, y: 0, w: 32, h: 32 },
          inputs: {}, outputs: { color: 'outputTex' },
        },
      ],
    })
    expect(boxed.size).toEqual([SIZE, SIZE])
    expect(boxed.glError).toBe(0)
    // Bottom-of-presented-image convention: authored y=0 addresses the bottom
    // row of the presented image, and the presented-texture readback stores the
    // presented image top row first, so box rows map to readback rows
    // SIZE-1-y .. SIZE-h-y.
    const mismatches = []
    for (let index = 0; index < SIZE * SIZE; index += 1) {
      const column = index % SIZE
      const rowFromBottom = SIZE - 1 - Math.floor(index / SIZE)
      const expected = rowFromBottom < 32 && column < 32 ? RED : BLUE
      const actual = boxed.pixels.slice(index * 4, index * 4 + 4)
      if (actual.some((value, channel) => Math.abs(value - expected[channel]) > 1e-6)) {
        mismatches.push({ index, column, rowFromBottom, actual, expected })
      }
    }
    expect(mismatches).toEqual([])
  })

  test('a viewport box with omitted origins resolves them to 0', async ({ page }) => {
    const omitted = await renderCase(page, {
      name: 'vpBoxOmitted',
      passes: [
        { name: 'base', program: 'blue', inputs: {}, outputs: { color: 'outputTex' } },
        {
          name: 'inset', program: 'red', clear: false,
          viewport: { w: 32, h: 32 },
          inputs: {}, outputs: { color: 'outputTex' },
        },
      ],
    })
    expect(omitted.size).toEqual([SIZE, SIZE])
    expect(omitted.glError).toBe(0)
    const mismatches = []
    for (let index = 0; index < SIZE * SIZE; index += 1) {
      const column = index % SIZE
      const rowFromBottom = SIZE - 1 - Math.floor(index / SIZE)
      const expected = rowFromBottom < 32 && column < 32 ? RED : BLUE
      const actual = omitted.pixels.slice(index * 4, index * 4 + 4)
      if (actual.some((value, channel) => Math.abs(value - expected[channel]) > 1e-6)) {
        mismatches.push({ index, column, rowFromBottom, actual, expected })
      }
    }
    expect(mismatches).toEqual([])
  })
})
