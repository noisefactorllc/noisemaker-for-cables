import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { test } from 'node:test'

import { loadDeclaration, loadQualifiedScope, validateDeclaration } from '../tools/compat-gate.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const matrixFile = () => JSON.parse(readFileSync(join(root, 'parity/coverage-matrix.json'), 'utf8'))
const catalogEffects = matrixFile().denominator.catalogEffects
const renderedCompared = matrixFile().denominator.renderedAndCompared

const committed = () => loadDeclaration()

test('the builder reads the same qualified list that the delivery gate validates', () => {
  const { compat } = JSON.parse(readFileSync(join(root, 'export-kit/kit.config.json'), 'utf8'))
  assert.deepEqual(compat, { mode: 'list', fromJsonList: 'export-kit/compat-effects.json' })
  const effects = JSON.parse(readFileSync(join(root, compat.fromJsonList), 'utf8'))
  assert.deepEqual(effects, loadQualifiedScope().qualified)
  assert.deepEqual(committed(), { mode: 'list', effects })
})

test('qualified scope covers every rendered catalog effect', () => {
  const scope = loadQualifiedScope()
  assert.equal(scope.catalog.length, catalogEffects)
  assert.equal(scope.qualified.length, catalogEffects)
  assert.deepEqual(Object.keys(scope.unqualified), [])
  assert.ok(scope.qualified.includes('filter/fibers'))
  assert.ok(scope.qualified.includes('filter/octaveWarp'))
})

function withMatrixFixture(edit, check) {
  const fixture = mkdtempSync(join(tmpdir(), 'cables-compat-'))
  try {
    const paths = [
      'vendor-cache/effects/manifest.json',
      'vendor-cache/noisemaker-shaders-core.esm.js',
      'parity/coverage-matrix.json',
    ]
    for (const path of paths) {
      mkdirSync(dirname(join(fixture, path)), { recursive: true })
      copyFileSync(join(root, path), join(fixture, path))
    }
    const matrixPath = join(fixture, 'parity/coverage-matrix.json')
    const matrix = JSON.parse(readFileSync(matrixPath, 'utf8'))
    edit(matrix)
    writeFileSync(matrixPath, JSON.stringify(matrix))
    check(fixture)
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
}

test('qualified scope rejects a vendored core that drifts from the authority pin', () => {
  withMatrixFixture(
    (matrix) => { matrix.checkpoint.authority.coreSha256 = '0'.repeat(64) },
    (fixture) => assert.throws(() => loadQualifiedScope({ root: fixture }), /core digest/),
  )
})

test('a compile-only matrix entry leaves that effect out of the qualified scope', () => {
  withMatrixFixture(
    (matrix) => {
      matrix.denominator.compileOnly = [{ id: 'filter/octaveWarp', reason: 'probe' }]
      matrix.denominator.renderedAndCompared = catalogEffects - 1
    },
    (fixture) => {
      const scope = loadQualifiedScope({ root: fixture })
      assert.equal(scope.qualified.length, catalogEffects - 1)
      assert.ok(!scope.qualified.includes('filter/octaveWarp'))
      assert.deepEqual(scope.unqualified, { 'filter/octaveWarp': 'probe' })
    },
  )
})

test('qualified scope rejects a matrix denominator that disagrees with the catalog', () => {
  withMatrixFixture(
    (matrix) => { matrix.denominator.catalogEffects = catalogEffects - 1 },
    (fixture) => assert.throws(() => loadQualifiedScope({ root: fixture }), /catalogEffects/),
  )
  withMatrixFixture(
    (matrix) => { matrix.denominator.compileOnly = [{ id: 'filter/octaveWarp', reason: 'probe' }] },
    (fixture) => assert.throws(() => loadQualifiedScope({ root: fixture }), /renderedAndCompared/),
  )
  withMatrixFixture(
    (matrix) => {
      matrix.denominator.compileOnly = [{ id: 'filter/unknown', reason: 'probe' }]
      matrix.denominator.renderedAndCompared = catalogEffects - 1
    },
    (fixture) => assert.throws(() => loadQualifiedScope({ root: fixture }), /not in the catalog/),
  )
})

test('the committed kit declaration matches the qualified scope exactly', () => {
  const scope = loadQualifiedScope()
  const problems = validateDeclaration(committed(), scope)
  assert.deepEqual(problems, [])
  assert.equal(committed().mode, 'list')
  assert.deepEqual([...committed().effects].sort(), scope.qualified)
})

test('pre-delivery rejection: mode "all" is rejected', () => {
  const scope = loadQualifiedScope()
  assert.ok(validateDeclaration({ mode: 'all' }, scope).length > 0)
})

test('pre-delivery rejection: an unqualified id in the declaration is rejected', () => {
  const scope = loadQualifiedScope()
  const extra = { mode: 'list', effects: [...scope.qualified, 'filter/unknown'] }
  assert.ok(validateDeclaration(extra, scope).some((p) => p.includes('unqualified')))
})

test('pre-delivery rejection: an omitted qualified id is rejected', () => {
  const scope = loadQualifiedScope()
  const missing = { mode: 'list', effects: scope.qualified.slice(1) }
  assert.ok(validateDeclaration(missing, scope).some((p) => p.includes('omits')))
})

test('pre-delivery rejection: a renamed qualified id fails (identity control)', () => {
  const scope = loadQualifiedScope()
  const renamed = scope.qualified.map((id) => id === 'filter/fibers' ? 'filter/fiberz' : id)
  const problems = validateDeclaration({ mode: 'list', effects: renamed }, scope)
  assert.ok(problems.some((p) => p.includes('unqualified')))
})

test('pre-delivery rejection: duplicate ids are rejected', () => {
  const scope = loadQualifiedScope()
  const duped = { mode: 'list', effects: [scope.qualified[0], scope.qualified[0]] }
  assert.ok(validateDeclaration(duped, scope).some((p) => p.includes('duplicate')))
})

test('the gate CLI accepts the committed declaration', () => {
  execFileSync(process.execPath, [join(root, 'tools/compat-gate.mjs')], { cwd: root })
})

test('the gate CLI still runs when launched through a symlink', () => {
  // npm/pnpm bin shims and bind-mounted checkouts invoke the file by a link
  // path. Comparing argv[1] to the module path without resolving the link
  // skipped main(), so the gate exited 0 having validated nothing.
  const fixture = mkdtempSync(join(tmpdir(), 'cables-gate-link-'))
  try {
    const link = join(fixture, 'compat-gate')
    symlinkSync(join(root, 'tools/compat-gate.mjs'), link)
    const stdout = execFileSync(process.execPath, [link], { cwd: root, encoding: 'utf8' })
    assert.match(stdout, /declaration matches the qualified scope/)
    const printed = execFileSync(process.execPath, [link, '--print'], { cwd: root, encoding: 'utf8' })
    assert.deepEqual(JSON.parse(printed), { mode: 'list', effects: loadQualifiedScope().qualified })
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
})
