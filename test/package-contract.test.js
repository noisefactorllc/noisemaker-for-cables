import assert from 'node:assert/strict'
import { constants } from 'node:fs'
import { access, readFile } from 'node:fs/promises'
import { test } from 'node:test'

const readProjectFile = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')

test('private package metadata describes the portable Cables distribution', async () => {
  const packageJson = JSON.parse(await readProjectFile('package.json'))

  assert.equal(packageJson.name, '@noisefactor/noisemaker-for-cables')
  assert.equal(
    packageJson.description,
    "Noisemaker for Cables runs Noisemaker's Polymorphic shader engine inside Cables GL.",
  )
  assert.deepEqual(packageJson.repository, {
    type: 'git',
    url: 'https://github.com/noisefactorllc/noisemaker-for-cables.git',
  })
  assert.equal(packageJson.private, true)
  assert.equal(packageJson.type, 'module')
  assert.equal(packageJson.exports, undefined)
})

test('published files are limited to package assets and lock metadata', async () => {
  const packageJson = JSON.parse(await readProjectFile('package.json'))

  assert.deepEqual(packageJson.files, [
    'Ops.Extension.Noisemaker/',
    'README.md',
    'TRADEMARK.md',
    'docs/architecture.md',
    'docs/catalog-update.md',
    'docs/hero.jpg',
    'docs/installation.md',
    'examples/README.md',
    'examples/noisemaker-program.cables',
    'parity/catalog-inputs.js',
    'parity/programs.json',
    'vendor.lock.json',
  ])
})

test('published files cover every relative file link in the README', async () => {
  const packageJson = JSON.parse(await readProjectFile('package.json'))
  const readme = await readProjectFile('README.md')
  const links = [
    ...readme.matchAll(/\]\(([^()\s]+)\)/g),
    ...readme.matchAll(/(?:src|href)="([^"\s]+)"/g),
  ]
    .map((match) => match[1].split('#')[0])
    .filter((link) => link.length > 0 && !link.startsWith('http'))

  assert.ok(links.length > 0, 'README must link at least one packed file')

  // npm always packs the manifest, README, and LICENSE at the project root
  const autoPacked = new Set(['package.json', 'README.md', 'LICENSE'])

  for (const link of links) {
    const covered = packageJson.files.some((entry) =>
      entry.endsWith('/') ? link.startsWith(entry) : link === entry,
    )
    assert.ok(covered || autoPacked.has(link), `README link is not packed: ${link}`)
    await access(new URL(`../${link}`, import.meta.url), constants.R_OK)
  }
})

test('package scripts expose the complete development workflow', async () => {
  const packageJson = JSON.parse(await readProjectFile('package.json'))

  for (const script of [
    'test',
    'build',
    'vendor:update',
    'vendor:verify',
    'test:browser',
    'test:standalone',
    'check',
    'verify',
  ]) {
    assert.equal(typeof packageJson.scripts[script], 'string', `missing ${script} script`)
  }
  for (const step of ['npm run vendor:verify', 'npm test', 'npm run build', 'npm pack --dry-run']) {
    assert.ok(packageJson.scripts.check.includes(step), `check is missing ${step}`)
  }
  assert.ok(!packageJson.scripts.check.includes('test:browser'), 'check must not render')
  assert.match(packageJson.scripts.verify, /npm run check/)
  assert.match(packageJson.scripts.verify, /npm run test:browser/)
})

test('source facade exposes only the planned bridge APIs', async () => {
  const source = await readProjectFile('src/index.js')

  assert.equal(
    source,
    [
      "export { createProgramController } from './controller/program-controller.js'",
      "export { CablesWebGL2Backend } from './backend/cables-webgl2-backend.js'",
      "export { captureGLState, restoreGLState, withGLState } from './runtime/gl-state.js'",
      '',
    ].join('\n'),
  )
})

test('README identifies Noisemaker for Cables, its package, and its single-op scope', async () => {
  const readme = await readProjectFile('README.md')

  assert.match(readme, /^# Noisemaker for Cables$/m)
  assert.match(readme, /`@noisefactor\/noisemaker-for-cables`/)
  assert.match(readme, /Ops\.Extension\.Noisemaker\.Program/)
})

test('README points to the live compatibility report for measured support', async () => {
  const readme = await readProjectFile('README.md')

  assert.match(
    readme,
    /^- Measured support: the \[compatibility report\]\(https:\/\/github\.com\/noisefactorllc\/noisemaker-for-cables\/issues\/5\)/m,
  )
  assert.doesNotMatch(readme, /current measured support/i)
  assert.doesNotMatch(readme, /docs\/COMPATIBILITY\.md|docs\/COMPLETION_GAPS\.md/)
})

test('reproducible vendor source is tracked while generated and local-only data is ignored', async () => {
  const gitignore = await readProjectFile('.gitignore')
  const patterns = new Set(
    gitignore
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  )

  for (const pattern of [
    'node_modules/',
    'playwright-report/',
    'test-report/',
    'test-results/',
    'test/screenshots/',
    '.build/',
  ]) {
    assert.ok(patterns.has(pattern), `missing ignore pattern: ${pattern}`)
  }
  assert.equal(patterns.has('vendor-cache/'), false, 'vendor-cache must be versioned source input')
})

test('catalog documentation defines the versioned vendor-cache and update-only mutable alias', async () => {
  const documentation = await readProjectFile('docs/catalog-update.md')

  assert.match(documentation, /vendor-cache.*source input.*versioned/is)
  assert.match(documentation, /mutable.*\/1\/.*only.*explicit.*update/is)
})

test('agent process artifact directories are absent and ignored from initial staging', async () => {
  const gitignore = await readProjectFile('.gitignore')
  const patterns = new Set(
    gitignore
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  )

  for (const directory of ['.superpowers/', 'docs/superpowers/']) {
    assert.ok(patterns.has(directory), `missing ignore pattern: ${directory}`)
    await assert.rejects(
      access(new URL(`../${directory}`, import.meta.url), constants.F_OK),
      (error) => error?.code === 'ENOENT',
      `${directory} must be absent from release source`,
    )
  }
})
