import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import test from 'node:test'
import assert from 'node:assert/strict'

// hsv2rgb must wrap the hue. fract() returns 1.0 for a hue just below a whole
// number, and these conversions took their last sector only below 1.0 and gave
// black above it. Mesa folds hsv2rgb's fract() into a fract() that wraps the
// hue before the call, so there a hue shift just below zero rendered saturated
// red as black. ANGLE and Dawn keep both calls, so a render cannot show it;
// the contract pins that each conversion wraps with fract() and that its last
// sector takes every hue from 5/6 up, 1.0 included, mirroring the upstream
// test_glsl_mod_parity.mjs hueWrapSources table. filter/feedback has its own
// contract in test/feedback-hue-wrap.test.js.
const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const hueWrapSources = {
  'classicNoisedeck/bitEffects': ['glsl', 'wgsl'],
  'classicNoisedeck/colorLab': ['glsl', 'wgsl'],
  'classicNoisedeck/effects': ['glsl', 'wgsl'],
  'classicNoisedeck/fractal': ['glsl', 'wgsl'],
  'classicNoisedeck/lensDistortion': ['glsl', 'wgsl'],
  'classicNoisedeck/shapeMixer': ['glsl', 'wgsl'],
  'classicNoisedeck/shapes3d': ['glsl', 'wgsl'],
  'filter/cellRefract': ['glsl', 'wgsl'],
  'filter/kaleido': ['glsl', 'wgsl'],
  'filter/prismaticAberration': ['glsl', 'wgsl'],
  'mixer/coalesce': ['glsl', 'wgsl'],
  'mixer/composite': ['glsl', 'wgsl'],
}

function hsv2rgbSource(source, file, language) {
  const start = source.search(
    language === 'glsl' ? /^vec3 hsv2rgb\(/m : /^fn hsv2rgb\(/m,
  )
  assert.ok(start >= 0, `${file} has no hsv2rgb`)
  let depth = 0
  for (let i = source.indexOf('{', start); i < source.length; i++) {
    if (source[i] === '{') depth++
    if (source[i] === '}' && --depth === 0) return source.slice(start, i + 1)
  }
  throw new Error(`${file} hsv2rgb has no closing brace`)
}

for (const [effect, languages] of Object.entries(hueWrapSources)) {
  const source = readFileSync(
    join(root, 'vendor-cache/effects', `${effect}.js`),
    'utf8',
  )
  for (const language of languages) {
    const file = `${effect} (${language})`
    const body = hsv2rgbSource(source, file, language)

    if (language === 'glsl') {
      test(`${effect} glsl hsv2rgb wraps the hue and takes every hue from 5/6 up, 1.0 included`, () => {
        assert.match(
          body,
          /float h = fract\(hsv\.x\);/,
          'hsv2rgb must wrap the hue with fract()',
        )
        assert.doesNotMatch(
          body,
          /h < 1\.0\)/,
          'the last sector must not leave h = 1.0 out',
        )
        assert.match(
          body,
          /else \{\s*rgb = vec3\(c, 0\.0, x\);\s*\}\s*return rgb/,
          'the last sector must take every hue the earlier sectors leave',
        )
      })
    } else {
      test(`${effect} wgsl hsv2rgb wraps the hue and takes every hue the earlier sectors leave`, () => {
        assert.match(
          body,
          /let h = fract\(hsv\.x\);/,
          'hsv2rgb must wrap the hue with fract()',
        )
        assert.match(
          body,
          /else \{\s*rgb = vec3(?:<f32>|f)?\(c, 0\.0, x\);\s*\}\s*return rgb/,
          'the last sector must take every hue the earlier sectors leave',
        )
      })
    }
  }
}


// The checks above pin the shape of the source text. They do not measure the
// wrap, so a conversion that keeps `fract()` in the text but drops it from the
// value, or a sector chain with a wrong edge, still reads green. The harness
// below reads the hue declaration and the sector chain out of each conversion
// and runs them in 32-bit floats: negative and multi-turn hues must land on the
// colour of their folded hue, the six joins and the 0/1 seam must stay
// continuous, and the colour must carry back the hue and value it came from.
const f32 = Math.fround

// fract() as the shaders compute it, x - floor(x). A hue a hair below a whole
// number rounds to exactly 1.0 here, which is why the last sector must take 1.0
// and not leave it black.
const fold = (x) => f32(f32(x) - Math.floor(f32(x)))

// `rgb = vec3(...)` inside a sector, either branch form, one line or many.
const SECTOR =
  /(?:else\s+)?if\s*\(([^()]*)\)\s*\{\s*rgb\s*=\s*vec[34](?:<f32>|f)?\s*\(([^()]*)\)\s*;\s*\}|else\s*\{\s*rgb\s*=\s*vec[34](?:<f32>|f)?\s*\(([^()]*)\)\s*;\s*\}/g

// A sector condition is only comparisons of h against number literals.
const holds = (cond, h) => {
  assert.match(cond, /^[\dh\s.+*/<>=&()-]+$/, `unexpected sector condition: ${cond}`)
  return new Function('h', `return (${cond})`)(h)
}

// The names a conversion declares, and the helpers it may call. GLSL mod() and
// the WGSL helpers all bound onto [0, b); JS `%` truncates like WGSL's `%`.
const SCOPE = ['h', 'c', 'x', 'm', 's', 'v']
const HELPERS = {
  abs: (a) => f32(Math.abs(a)),
  floor: (a) => Math.floor(a),
  mod: (a, b) => a - b * Math.floor(a / b),
  mod_f: (a, b) => a - b * Math.floor(a / b),
  modulo: (a, b) => a - b * Math.floor(a / b),
}
const ALLOWED = new Set([...SCOPE, 'hsv', ...Object.keys(HELPERS)])

function declarationOf(text, name, file) {
  const found = [
    ...text.matchAll(new RegExp(`\\b(?:float|let|var)\\s+${name}\\s*=\\s*([^;]+);`, 'g')),
  ]
  assert.equal(found.length, 1, `${file} hsv2rgb must declare ${name} exactly once`)
  const expr = found[0][1].replace(/\s+/g, ' ').trim()
  assert.match(expr, /^[\w\s.+*/()%,-]+$/, `${file} declares ${name} as ${expr}`)
  // Identifiers, but not the fields of a swizzle: `hsv.y` reads as hsv + y.
  for (const token of expr.match(/(?<!\.)\b[A-Za-z_]\w*/g) ?? []) {
    assert.ok(ALLOWED.has(token), `${file} declares ${name} with ${token}`)
  }
  return expr
}

const compile = (expr) =>
  new Function(...SCOPE, ...Object.keys(HELPERS), `return Math.fround(${expr});`)

function conversionOf(body, file) {
  const text = body.replace(/\/\/[^\n]*/g, ' ')
  const declaration = text.match(/\b(?:float|let) h = ([^;]+);/)
  assert.ok(declaration, `${file} hsv2rgb must declare h`)
  const hue = declaration[1].trim()
  assert.ok(hue === 'fract(hsv.x)' || hue === 'hsv.x',
      `${file} hsv2rgb declares h as ${hue}`)
  // Derived from the source, so a dropped fract() is measured, not assumed.
  const wrap = hue === 'fract(hsv.x)' ? fold : f32
  // Hue alone cannot see saturation or value: a chroma that drops `* s`, or an
  // s/v read from a constant, keeps every hue round-tripping while flattening
  // each colour, so pin what the conversion feeds its own sector table.
  assert.match(declarationOf(text, 's', file), /^hsv\.y$/,
      `${file} hsv2rgb must take s from hsv.y`)
  assert.match(declarationOf(text, 'v', file), /^hsv\.z$/,
      `${file} hsv2rgb must take v from hsv.z`)
  assert.match(declarationOf(text, 'c', file), /^(?:v \* s|hsv\.z \* hsv\.y)$/,
      `${file} hsv2rgb must scale the chroma by s`)
  assert.match(declarationOf(text, 'm', file), /^(?:v - c|hsv\.z - c)$/,
      `${file} hsv2rgb must lift the colour by v - c`)
  const chroma = compile(declarationOf(text, 'c', file))
  const ramp = compile(declarationOf(text, 'x', file))
  const offset = compile(declarationOf(text, 'm', file))
  // The offset reaches every channel, however the source spells the vector:
  // vec3(m, m, m), vec3<f32>(m, m, m), vec3f(m, m, m) or the splat vec3f(m).
  assert.match(text, /return rgb \+ (?:vec[34](?:<f32>|f)?\((?:m, ){2}m\)|vec[34](?:<f32>|f)?\(m\));/,
      `${file} hsv2rgb must add m to every channel`)
  const sectors = [...text.matchAll(SECTOR)].map((m) => ({
    cond: m[1] ?? null,
    rgb: (m[2] ?? m[3]).split(',').map((term) => term.trim()),
  }))
  assert.equal(sectors.length, 6, `${file} hsv2rgb must have six sectors`)
  for (const sector of sectors) {
    for (const term of sector.rgb) {
      assert.match(term, /^(?:c|x|[\d.]+)$/, `${file} hsv2rgb sector term "${term}"`)
    }
  }
  const env = Object.values(HELPERS)
  return (hueValue, saturation = 0.8, value = 0.6) => {
    const h = wrap(f32(hueValue))
    const s = f32(saturation)
    const v = f32(value)
    const c = chroma(h, undefined, undefined, undefined, s, v, ...env)
    const x = ramp(h, c, undefined, undefined, s, v, ...env)
    const m = offset(h, c, undefined, undefined, s, v, ...env)
    const size = (term) => (term === 'c' ? c : term === 'x' ? x : f32(Number(term)))
    const sector = sectors.find((s2) => s2.cond === null || holds(s2.cond, h))
    assert.ok(sector, `${file} hsv2rgb leaves hue ${h} unassigned`)
    return sector.rgb.map((term) => f32(size(term) + m))
  }
}

// The hue a colour carries, the way rgb2hsv reports it; null for grey.
function hueOf(rgb) {
  const max = Math.max(...rgb)
  const d = max - Math.min(...rgb)
  if (!(d > 0)) return null
  const [r, g, b] = rgb
  const raw = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return ((raw / 6) % 1 + 1) % 1
}

const hueDistance = (a, b) => {
  const d = Math.abs(a - b)
  return Math.min(d, 1 - d)
}

for (const [effect, languages] of Object.entries(hueWrapSources)) {
  const source = readFileSync(join(root, 'vendor-cache/effects', `${effect}.js`), 'utf8')
  for (const language of languages) {
    const file = `${effect} (${language})`
    const body = hsv2rgbSource(source, file, language)
    const convert = conversionOf(body, file)

    test(`${file} hsv2rgb folds negative and multi-turn hues onto one colour`, () => {
      const close = (a, b, label) => {
        for (const [channel, now] of a.entries()) {
          assert.ok(Math.abs(now - b[channel]) < 1e-5,
              `${label} channel ${channel}: ${now} != ${b[channel]}`)
        }
      }
      for (const raw of [-7.5, -4, -2.5, -1, -1e-7, 0, 1 / 6, 0.5, 5 / 6, 1, 1.5, 2, 7.5]) {
        // One whole turn either way is the same colour; a whole turn from a hue
        // a hair below an integer folds to the same point up to the last f32
        // bits, so compare with a float-sized tolerance.
        close(convert(raw), convert(f32(raw - Math.floor(raw))), `hue ${raw}`)
        close(convert(raw + 3), convert(raw), `hue ${raw} + 3`)
        close(convert(raw - 2), convert(raw), `hue ${raw} - 2`)
      }
    })

    test(`${file} hsv2rgb stays continuous across every join and the 0/1 seam`, () => {
      const step = 1 / 1024
      let previous = convert(0)
      for (let i = 1; i <= 1024; i++) {
        const rgb = convert(i * step)
        for (const [channel, now] of rgb.entries()) {
          assert.ok(Math.abs(now - previous[channel]) < 0.02,
              `hue ${i * step} jumps at channel ${channel}: ${previous[channel]} -> ${now}`)
        }
        previous = rgb
      }
      // The hue just below 1.0 rounds to 1.0 in float32 and must stay on the
      // same colour as hue 0, not fall to black.
      const below = convert(f32(1 - 2 ** -25))
      for (const [channel, now] of below.entries()) {
        assert.ok(Math.abs(now - convert(0)[channel]) < 0.02,
            `hue ~1.0 drifts from hue 0 at channel ${channel}: ${now}`)
      }
      assert.ok(Math.max(...below) > 0.5 * 0.6,
          `hue ~1.0 went dark: ${JSON.stringify(below)}`)
      assert.ok(hueOf(below) !== null, 'hue ~1.0 lost its hue')
    })

    test(`${file} hsv2rgb keeps the hue its colour carries`, () => {
      for (let i = -2048; i <= 2048; i++) {
        const hue = i / 1024
        const carried = hueOf(convert(hue))
        assert.ok(carried !== null, `hue ${hue} came back grey`)
        assert.ok(hueDistance(carried, f32(hue - Math.floor(hue))) < 1e-3,
            `hue ${hue} came back as ${carried}`)
      }
    })

    // Hue alone cannot see c and m: they scale and lift every channel together,
    // so a broken chroma or a shifted offset keeps the hue and only changes the
    // value. The brightest channel is exactly v for any saturation <= 1, since
    // x never exceeds c and m = v - c closes the gap.
    test(`${file} hsv2rgb keeps the value its colour carries`, () => {
      for (let i = -512; i <= 512; i++) {
        const hue = i / 512
        for (const saturation of [0, 0.25, 0.8, 1]) {
          for (const value of [0.2, 0.6, 1]) {
            const rgb = convert(hue, saturation, value)
            assert.ok(Math.abs(Math.max(...rgb) - value) < 1e-5,
                `hue ${hue} s ${saturation} v ${value} peaks at ${Math.max(...rgb)}`)
            assert.ok(Math.min(...rgb) >= -1e-6,
                `hue ${hue} s ${saturation} v ${value} went negative: ${rgb}`)
          }
        }
      }
    })
  }
}
