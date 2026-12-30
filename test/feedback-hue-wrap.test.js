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

// The sector table says which colour a hue gets, not what reaches it. The loop
// computes a shift and folds the hue before hsv2rgb reads it:
//
//   float hueShift = pin(-0.05 + divRound(pin(0.1 * (hueRotation + 180.0)), 360.0));
//   hsv[0] = fract(hsv[0] + hueShift);
//
// Pin both lines per backend, then run the same steps in 32-bit floats so the
// fold is measured: an unwrapped sum, a doubled shift, or a lost offset fails.
for (const [name, shift, wrap] of [
  ['glsl',
    /\bfloat hueShift = pin\(-0\.05 \+ divRound\(pin\(0\.1 \* \(hueRotation \+ 180\.0\)\), 360\.0\)\);/,
    /\bhsv\[0\] = fract\(hsv\[0\] \+ hueShift\);/],
  // WGSL declares the shift `let` and namespaces the uniform.
  ['wgsl',
    /\blet hueShift = pin\(-0\.05 \+ divRound\(pin\(0\.1 \* \(uniforms\.hueRotation \+ 180\.0\)\), 360\.0\)\);/,
    /\bhsv\.x = fract\(hsv\.x \+ hueShift\);/],
]) {
  test(`filter/feedback ${name} computes the hue shift and folds it back in`, () => {
    assert.match(source, shift, `${name} must state the pinned hue shift`)
    assert.match(source, wrap, `${name} must fold the shift back into [0, 1)`)
    // The fold reads the declared shift; no second, unwrapped add survives.
    const adds = name === 'glsl' ? /hsv\[0\] \+/g : /hsv\.x \+/g
    assert.equal((source.match(adds) ?? []).length, 1,
        `${name} must add the shift to the hue exactly once`)
  })
}

// pin() and divRound() as the shaders state them, in 32-bit floats.
const pin = Math.fround
const f32 = Math.fround

const productError = (a, b, p) => {
  const sa = pin(4097 * a), ah = pin(sa - pin(sa - a)), al = a - ah
  const sb = pin(4097 * b), bh = pin(sb - pin(sb - b)), bl = b - bh
  return pin(pin(pin(pin(ah * bh) - p) + pin(ah * bl)) + pin(al * bh)) + pin(al * bl)
}

const divRound = (a, b) => {
  const q = pin(a / b), p = pin(q * b)
  const r = pin(pin(a - p) - productError(q, b, p))
  return pin(q + pin(r / b))
}

// hueShift = pin(-0.05 + divRound(pin(0.1 * (hueRotation + 180.0)), 360.0))
const hueShiftOf = (rotation) =>
  pin(f32(-0.05 + divRound(pin(f32(f32(0.1 * f32(f32(rotation) + 180)))), 360)))

// fract() as the shaders compute it; a value that rounds up to 1.0 wraps to 0.
const fold = (x) => {
  const f = f32(f32(x) - Math.floor(f32(x)))
  return f >= 1 ? 0 : f
}

// hsv[0] = fract(hsv[0] + hueShift)
const wrapOf = (hue, rotation) => fold(f32(fold(hue) + hueShiftOf(rotation)))

const hueDistance = (a, b) => {
  const d = Math.abs(a - b)
  return Math.min(d, 1 - d)
}

test('filter/feedback hue shift maps the slider onto [-0.05, 0.05]', () => {
  let low = Infinity, high = -Infinity
  for (let rotation = -180; rotation <= 180; rotation += 0.5) {
    const shift = hueShiftOf(rotation)
    assert.ok(Math.abs(shift - (-0.05 + 0.1 * (rotation + 180) / 360)) < 1e-7,
        `rotation ${rotation} shift ${shift} leaves the mapped range`)
    low = Math.min(low, shift)
    high = Math.max(high, shift)
  }
  assert.ok(low >= -0.05 - 1e-7 && low <= -0.05 + 1e-6, `low ${low} leaves -0.05`)
  assert.ok(high <= 0.05 + 1e-7 && high >= 0.05 - 1e-6, `high ${high} leaves 0.05`)
  // Monotone in the slider, so no frame steps the hue backwards, and centred
  // the shift is under 1e-9 rather than a visible nudge.
  assert.ok(hueShiftOf(-180) < hueShiftOf(0) && hueShiftOf(0) < hueShiftOf(180),
      'the shift must grow with the slider')
  assert.ok(Math.abs(hueShiftOf(0)) < 1e-6, `centred shift is ${hueShiftOf(0)}`)
})

test('filter/feedback folds negative and multi-turn hues into [0, 1)', () => {
  for (let i = 0; i < 2048; i++) {
    const hue = (i / 2048) * 8 - 4
    const rotation = ((i * 53) % 361) - 180
    const wrapped = wrapOf(hue, rotation)
    assert.ok(wrapped >= 0 && wrapped < 1, `hue ${hue} @ ${rotation} -> ${wrapped}`)
    // |shift| <= 0.05, so one frame is one shift: the folded hue is the input
    // plus the shift, up to whole turns.
    assert.ok(hueDistance(wrapped, f32(hue + hueShiftOf(rotation))) < 1e-6,
        `hue ${hue} @ ${rotation} wrapped to ${wrapped}`)
  }
})

test('filter/feedback stays continuous across the seam it folds at', () => {
  for (const rotation of [-180, -90, 0, 90, 180]) {
    for (const edge of [-3, -2, -1, 0, 1, 2, 3]) {
      const below = wrapOf(edge - 1e-6, rotation)
      const above = wrapOf(edge + 1e-6, rotation)
      assert.ok(hueDistance(above, below) < 1e-4,
          `hue ${edge} @ ${rotation} jumps ${hueDistance(above, below)}`)
    }
  }
})

test('filter/feedback keeps a folded hue stable when it feeds back each frame', () => {
  for (const rotation of [-180, -90, -45, 0, 45, 90, 180]) {
    const shift = hueShiftOf(rotation)
    let hue = 0.3
    for (let frame = 0; frame < 1000; frame++) {
      const next = wrapOf(hue, rotation)
      assert.ok(next >= 0 && next < 1, `frame ${frame} @ ${rotation} left [0,1): ${next}`)
      // A frame adds exactly one shift: no runaway, and no stall at a seam.
      assert.ok(hueDistance(next, hue) <= Math.abs(shift) + 1e-6,
          `frame ${frame} @ ${rotation} moved ${hueDistance(next, hue)}`)
      hue = next
    }
    // 1000 frames are 1000 identical shifts, so the hue ends where one sum of
    // them puts it, up to the rounding of the 1000 folds.
    const expected = fold(f32(f32(0.3) + f32(1000 * shift)))
    assert.ok(hueDistance(hue, expected) < 1e-4,
        `rotation ${rotation} drifted to ${hue}, not ${expected}`)
  }
  // Centred, a frame leaves the hue where it found it instead of creeping.
  for (const hue of [0, 0.25, 0.5, 0.75]) {
    assert.ok(hueDistance(wrapOf(hue, 0), hue) < 1e-6,
        `hue ${hue} @ 0 moved to ${wrapOf(hue, 0)}`)
  }
})

// The hue rgb2hsv reports for a colour; null for grey.
const hueOf = (rgb) => {
  const max = Math.max(...rgb)
  const d = max - Math.min(...rgb)
  if (!(d > 0)) return null
  const [r, g, b] = rgb
  const raw = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return ((raw / 6) % 1 + 1) % 1
}

// The sector table says which tuple a hue gets, not what fills it. Read the
// h/s/v/c/x/m declarations out of each conversion and run them in 32-bit
// floats, so a chroma that drops `* s`, a ramp without its modulo, an offset
// that adds instead of subtracting, or an s read from the wrong channel fails
// here and not only in a text-shaped assertion.
const HELPERS = {
  abs: (a) => f32(Math.abs(a)),
  floor: (a) => Math.floor(a),
  fract: (a) => f32(f32(a) - Math.floor(f32(a))),
  mod: (a, b) => a - b * Math.floor(a / b),
}
const NAMES = ['h', 's', 'v', 'c', 'x', 'm', 'hsv', ...Object.keys(HELPERS)]

const declare = (body, name, file) => {
  const found = [
    ...body.matchAll(new RegExp(`\\b(?:float|let|var)\\s+${name}\\s*=\\s*([^;]+);`, 'g')),
  ]
  assert.equal(found.length, 1, `${file} hsv2rgb must declare ${name} exactly once`)
  const expr = found[0][1].replace(/\s+/g, ' ').trim()
  assert.match(expr, /^[\w\s.+*/()%,-]+$/, `${file} declares ${name} as ${expr}`)
  // Identifiers, but not the fields of a swizzle: `hsv.y` reads as hsv + y.
  for (const token of expr.match(/(?<!\.)\b[A-Za-z_]\w*/g) ?? []) {
    assert.ok(NAMES.includes(token), `${file} declares ${name} with ${token}`)
  }
  return expr
}

// h, s, v, c, x and m in the order the conversion declares them: each reads
// only the names above it, exactly as the shader does. Every value is rounded
// to float32 between steps, so the harness runs the shader's arithmetic and not
// a tidier restatement of it. `%` truncates in both JS and WGSL, and mod()
// floors in the helper above, as GLSL does.
const unitsOf = (body, file) => {
  const expr = Object.fromEntries(['h', 's', 'v', 'c', 'x', 'm'].map((n) => [n, declare(body, n, file)]))
  assert.equal(expr.s, 'hsv.y', `${file} hsv2rgb must take s from hsv.y`)
  assert.equal(expr.v, 'hsv.z', `${file} hsv2rgb must take v from hsv.z`)
  const mentions = (name, ...tokens) => {
    const bare = expr[name].match(/(?<!\.)\b[A-Za-z_]\w*/g) ?? []
    for (const token of tokens) {
      assert.ok(bare.includes(token), `${file} ${name} must be built from ${token}`)
    }
  }
  mentions('c', 'v', 's')
  mentions('x', 'c', 'h')
  mentions('m', 'v', 'c')
  return (hue, saturation, value) => {
    const scope = { hsv: { x: f32(hue), y: f32(saturation), z: f32(value) } }
    for (const name of ['h', 's', 'v', 'c', 'x', 'm']) {
      const args = [...NAMES.filter((n) => n in scope), ...Object.keys(HELPERS)]
      scope[name] = new Function(...args, `return Math.fround(${expr[name]});`)(
        ...args.map((n) => (n in scope ? scope[n] : HELPERS[n])),
      )
    }
    return scope
  }
}

// One whole frame per backend: shift, fold, then the sector table above, filled
// with the conversion's own chroma, ramp and offset. The colour must carry the
// hue the loop folded to, for negative and multi-turn input across the slider.
for (const [name, table, body] of [
  ['glsl', glslSectors, glsl], ['wgsl', wgslSectors, wgsl],
]) {
  test(`filter/feedback ${name} frame keeps the hue the loop folded`, () => {
    const units = unitsOf(body, `filter/feedback (${name})`)
    for (let i = -1024; i <= 1024; i++) {
      const hue = i / 512
      const rotation = ((i * 37) % 361) - 180
      const h = wrapOf(hue, rotation)
      // The conversion's own h/s/v/c/x/m, fed the hue the loop folded.
      const { c, x, m } = units(h, 0.8, 0.6)
      const term = { c, x }
      const rgb = pick(table, h).map((t) => f32(f32(t in term ? term[t] : 0) + m))
      const carried = hueOf(rgb)
      assert.ok(carried !== null, `hue ${hue} @ ${rotation} came back grey`)
      assert.ok(hueDistance(carried, h) < 1e-3,
          `hue ${hue} @ ${rotation} folded to ${h} but rendered as ${carried}`)
      // The offset carries the value: max(rgb) is v, whatever tuple the
      // sector picked. A hue-only check cannot see an offset that adds.
      assert.ok(Math.abs(Math.max(...rgb) - 0.6) < 1e-6,
          `hue ${hue} @ ${rotation} should carry value 0.6, got ${Math.max(...rgb)}`)
    }
  })
}
