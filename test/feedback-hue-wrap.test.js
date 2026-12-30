import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import test from 'node:test'
import assert from 'node:assert/strict'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'vendor-cache/effects/filter/feedback.js'), 'utf8')
const between = (text, start, end) => text.slice(text.indexOf(start), text.indexOf(end))
const glsl = between(source, 'vec3 hsv2rgb(', 'vec3 rgb2hsv(')
const wgsl = between(source, 'fn hsv2rgb(', 'fn rgb2hsv(')

test('filter/feedback glsl hsv2rgb takes every hue from 5/6 up, 1.0 included', () => {
  assert.match(glsl, /float h = fract\(hsv\.x\);/,
      'hsv2rgb must wrap the hue with fract()')
  assert.doesNotMatch(glsl, /h < 1\.0\)/,
      'the last sector must not leave h = 1.0 out')
  assert.match(glsl, /\} else \{\n(?:\s*\/\/[^\n]*\n)*\s*rgb = vec3\(c, 0\.0, x\);\n\s*\}\n\n\s*return rgb/,
      'the last sector must take every hue the earlier sectors leave')
})

test('filter/feedback wgsl hsv2rgb takes every hue the earlier sectors leave', () => {
  assert.match(wgsl, /\} else \{\n\s*rgb = vec3<f32>\(c, 0\.0, x\);\n\s*\}\n\n\s*return rgb/,
      'the last sector must take every hue the earlier sectors leave')
  // The GLSL half pins fract(); WGSL must wrap the hue the same way, or a hue
  // shift below zero falls on the negative h < 1.0/6.0 sector...
  assert.match(wgsl, /let h = fract\(hsv\.x\);/,
      'wgsl hsv2rgb must wrap the hue with fract()')
})

// The shape assertions above do not read the sector boundaries, so a branch
// rewritten to `h < 1.0/6.0` on the wrong side, a GLSL lower bound that stops
// covering a boundary, or a WGSL chain that skips a sector stays green. Read the
// branch table out of each conversion and compare the two backends sector by
// sector over the hue domain, 0.0 through 1.0 included. 1.0 is the hue the
// conversions must handle: a hue just below a whole number reaches them as
// fract() == 1.0 in float32, and the last sector owns it.
const sectors = (body, ifPattern, elsePattern) => {
  const last = body.match(elsePattern)
  return [
    ...[...body.matchAll(ifPattern)].map((m) => ({
      cond: m[1].trim(),
      rgb: m[2].split(',').map((s) => s.trim()),
    })),
    { cond: null, rgb: last ? last[1].split(',').map((s) => s.trim()) : null },
  ]
}

const glslSectors = sectors(
  glsl,
  /if\s*\(([^{\n]+)\)\s*\{\n(?:\s*\/\/[^\n]*\n|\s*\n)*\s*rgb = vec3\(([^{}]*)\);/g,
  /\}\s*else\s*\{\n(?:\s*\/\/[^\n]*\n|\s*\n)*\s*rgb = vec3\(([^{}]*)\);/,
)
const wgslSectors = sectors(
  wgsl,
  /if\s*\(([^{\n]+)\)\s*\{\n\s*rgb = vec3<f32>\(([^{}]*)\);/g,
  /\}\s*else\s*\{\n\s*rgb = vec3<f32>\(([^{}]*)\);/,
)

// A sector condition is only comparisons of h against number literals.
const holds = (cond, h) => {
  assert.match(cond, /^[\dh\s.+\-*/<>=&()]+$/, `unexpected sector condition: ${cond}`)
  return new Function('h', `return (${cond})`)(h)
}

// The hue edges a bounded sector claims, as numbers. GLSL bounds both sides of
// the sector, WGSL leans on the chain for the lower side.
const num = (expr) => {
  assert.match(expr, /^[\d\s.+\-*/()]+$/, `unexpected sector bound: ${expr}`)
  return new Function(`return (${expr})`)()
}
const bounds = (cond) => {
  const both = cond.match(/^(.+?) <= h && h < (.+)$/)
  if (both) return [num(both[1]), num(both[2])]
  const upper = cond.match(/^h < (.+)$/)
  assert.ok(upper, `unexpected sector condition: ${cond}`)
  return [null, num(upper[1])]
}

// First matching branch wins and the null condition is the final else, which is
// exactly the if/else-if order each shader runs.
const pick = (table, h) => table.find((s) => s.cond === null || holds(s.cond, h)).rgb

test('filter/feedback hsv2rgb sectors agree across backends over the whole hue domain', () => {
  for (const [name, table] of [['glsl', glslSectors], ['wgsl', wgslSectors]]) {
    assert.equal(table.length, 6, `${name} hsv2rgb must have six sectors`)
    assert.equal(table[table.length - 1].cond, null, `${name} hsv2rgb must end in else`)
    assert.ok(table[table.length - 1].rgb,
        `${name} hsv2rgb must end in an else that assigns rgb`)
    assert.deepEqual(table.map((s) => s.rgb), [
      ['c', 'x', '0.0'], ['x', 'c', '0.0'], ['0.0', 'c', 'x'],
      ['0.0', 'x', 'c'], ['x', '0.0', 'c'], ['c', '0.0', 'x'],
    ], `${name} hsv2rgb sectors are out of order`)
  }

  // The bounded sectors must tile [0, 5/6) left to right with no gap and no
  // overlap, so a rewritten bound cannot open a hole that only the else covers.
  for (const [name, table] of [['glsl', glslSectors], ['wgsl', wgslSectors]]) {
    let edge = 0
    for (const sector of table.filter((s) => s.cond !== null)) {
      const [lower, upper] = bounds(sector.cond)
      if (lower !== null) {
        assert.equal(lower, edge, `${name} hsv2rgb sector starts at ${lower}, not ${edge}`)
      }
      assert.ok(upper > edge, `${name} hsv2rgb sector ${sector.cond} is empty`)
      edge = upper
    }
    assert.equal(edge, 5 / 6, `${name} hsv2rgb bounded sectors stop at ${edge}, not 5/6`)
  }

  // 0.99999994 is the largest float32 below 1.0 and 1.0 is the fract() rounding
  // the last sector was widened for; both must land on the wrap sector.
  for (const h of [0.99999994, 1]) {
    for (const [name, table] of [['glsl', glslSectors], ['wgsl', wgslSectors]]) {
      assert.deepEqual(pick(table, h), ['c', '0.0', 'x'],
          `${name} hsv2rgb must send hue ${h} to the wrap sector`)
    }
  }

  // The sector just above each internal edge must be the one the table puts
  // there: one ulp past a boundary cannot fall back to the previous sector.
  const edges = [...Array.from({ length: 5 }, (_, i) => (i + 1) / 6), 0.99999994]
  for (const h of edges) {
    for (const [name, table] of [['glsl', glslSectors], ['wgsl', wgslSectors]]) {
      assert.deepEqual(pick(table, h), pick(table, h + Number.EPSILON),
          `${name} hsv2rgb drops the sector above hue ${h}`)
    }
  }

  const domain = [...Array.from({ length: 121 }, (_, i) => i / 120), 0.99999994, 1]
  for (const h of domain) {
    assert.deepEqual(pick(glslSectors, h), pick(wgslSectors, h),
        `glsl and wgsl hsv2rgb disagree at hue ${h}`)
  }
})
