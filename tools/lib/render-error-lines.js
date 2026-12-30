// Classifies editor terminal, console, and page messages for the standalone
// smoke. A matching line is a render or promise error that fails the smoke.
//
// Chromium forwards GL debug output as
// `GL Driver Message (<source>, <type>, <id>, <severity>): <text>`. On a
// physical GPU the driver reports performance notices such as
// `GPU stall due to ReadPixels`; those are advice, not errors, so a driver
// message whose type is Performance does not count. Driver messages of any
// other type, and every other WebGL or GL error, still do.

// `gl_out_of_memory` is the one WebGL error kind Chromium also emits without a
// `.WebGL-` tag (multisample renderbuffer allocation), so the tag cannot be
// required. GLSL compile logs (`ERROR: 0:12:`) stay out of this classifier.
const RENDER_ERROR_PATTERN = /webgl|gl_invalid|gl_out_of_memory|\bgl error\b|unhandled|uncaught.*promise|promise rejection/i
// Only a message whose header opens the line is a notice. The optional
// `[.WebGL-0x…]` tag may precede it. Without this anchor a real error line that
// merely quotes a notice header later in its text would be suppressed.
const DRIVER_PERFORMANCE_NOTICE = /^\s*(?:\[[^\]]*\]\s*)?GL Driver Message \([^,()]*,\s*Performance\s*,[^()]*\)/i

export function isDriverPerformanceNotice(line) {
  return DRIVER_PERFORMANCE_NOTICE.test(String(line))
}

export function isRenderErrorLine(line) {
  const text = String(line)
  return RENDER_ERROR_PATTERN.test(text) && !isDriverPerformanceNotice(text)
}

export function renderErrorLines(lines) {
  return lines.filter(isRenderErrorLine)
}
