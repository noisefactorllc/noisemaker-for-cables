import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import {
  lstat,
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, relative } from 'node:path'
import { promisify } from 'node:util'
import { test } from 'node:test'

const execFileAsync = promisify(execFile)
const projectRoot = new URL('..', import.meta.url)

const declaredFiles = [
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
]

const expectedArchiveFiles = [
  'Ops.Extension.Noisemaker/Ops.Extension.Noisemaker.Program/Ops.Extension.Noisemaker.Program.js',
  'Ops.Extension.Noisemaker/Ops.Extension.Noisemaker.Program/Ops.Extension.Noisemaker.Program.json',
  'Ops.Extension.Noisemaker/Ops.Extension.Noisemaker.Program/Ops.Extension.Noisemaker.Program.md',
  'Ops.Extension.Noisemaker/Ops.Extension.Noisemaker.Program/lib_noisemaker-cablesgl.js',
  'Ops.Extension.Noisemaker/Ops.Extension.Noisemaker.json',
  'LICENSE',
  'README.md',
  'TRADEMARK.md',
  'docs/architecture.md',
  'docs/catalog-update.md',
  'docs/hero.jpg',
  'docs/installation.md',
  'examples/README.md',
  'examples/noisemaker-program.cables',
  'package.json',
  'parity/catalog-inputs.js',
  'parity/programs.json',
  'vendor.lock.json',
].sort()

async function walkFiles(root, directory = root) {
  const files = []
  const entries = await readdir(directory, { withFileTypes: true })

  for (const entry of entries) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) files.push(...await walkFiles(root, path))
    else if (entry.isFile()) files.push(relative(root, path))
  }

  return files
}

// npm < 11 prints `npm pack --json` as an array of pack results, npm >= 11
// prints an object keyed by package name. Both shapes describe one archive;
// accept either so the distribution contract is identical on both npm lines.
function packEntries(stdout) {
  const parsed = JSON.parse(stdout)
  if (Array.isArray(parsed)) return parsed
  if (parsed && typeof parsed === 'object') return Object.values(parsed)
  return []
}

// Binary payloads (docs/hero.jpg) are not text, so scanning them for
// machine-local paths reports meaningless matches on compressed bytes.
function isBinary(bytes) {
  return bytes.subarray(0, 8000).includes(0)
}

// A `files` entry that names a directory keeps its trailing slash, and lstat
// follows the trailing slash: `lstat('link/')` reports the directory behind a
// symlink, not the link. Strip it so the symlink guard is never vacuous, and
// reject entries that could resolve outside the project.
function distributionEntry(declared) {
  assert.equal(typeof declared, 'string', 'declared path must be a string')
  assert.equal(declared.startsWith('/'), false, `${declared} must stay project-relative`)
  const path = declared.replace(/\/+$/, '')
  assert.notEqual(path, '', `${declared} must name a path, not the project root`)
  assert.equal(
    path.split('/').includes('..'),
    false,
    `${declared} must not escape the project root`,
  )
  return { path, expectsDirectory: path !== declared }
}

async function inspectEntry(baseUrl, declared) {
  const { path, expectsDirectory } = distributionEntry(declared)
  const stats = await lstat(new URL(path, baseUrl))
  const kind = stats.isSymbolicLink()
    ? 'symlink'
    : stats.isDirectory()
      ? 'directory'
      : stats.isFile()
        ? 'file'
        : 'other'
  return { path, expectsDirectory, kind }
}

function mediaExample(documentation) {
  const match = /For media,[\s\S]*?```text\r?\n([\s\S]*?)\r?\n```/.exec(documentation)
  if (!match) return null
  // A doc saved with CRLF must yield the same DSL text as an LF copy.
  const example = match[1].replace(/\r\n/g, '\n').trim()
  return example === '' ? null : example
}

test('npm pack result parsing accepts both npm output shapes', () => {
  const entry = { filename: 'pkg-0.1.0.tgz', entryCount: 1, files: [{ path: 'README.md' }] }

  assert.deepEqual(packEntries(JSON.stringify([entry])), [entry])
  assert.deepEqual(packEntries(JSON.stringify({ '@scope/pkg': entry })), [entry])
  assert.deepEqual(packEntries(JSON.stringify({})), [])
  assert.throws(() => packEntries('not json'), SyntaxError)
})

test('media example extraction tolerates CRLF and rejects empty blocks', () => {
  const lf = 'For media, use:\n\n```text\nsearch synth\nmedia()\n```\n'
  assert.equal(mediaExample(lf), 'search synth\nmedia()')
  assert.equal(mediaExample(lf.replace(/\n/g, '\r\n')), 'search synth\nmedia()')
  assert.equal(mediaExample('For media, use:\n\n```text\n   \n```\n'), null)
  assert.equal(mediaExample('```text\nsearch synth\n```\n'), null)
})

test('binary payload detection keeps the jpg out of text scans', async () => {
  assert.equal(isBinary(Buffer.from('plain text')), false)
  assert.equal(isBinary(Buffer.from('a\0b')), true)
  assert.equal(isBinary(await readFile(new URL('../docs/hero.jpg', import.meta.url))), true)
})

test('declared path normalization survives trailing-slash and traversal inputs', () => {
  assert.deepEqual(distributionEntry('Ops.Extension.Noisemaker/'), {
    path: 'Ops.Extension.Noisemaker',
    expectsDirectory: true,
  })
  assert.deepEqual(distributionEntry('Ops.Extension.Noisemaker'), {
    path: 'Ops.Extension.Noisemaker',
    expectsDirectory: false,
  })
  assert.deepEqual(distributionEntry('docs/hero.jpg'), {
    path: 'docs/hero.jpg',
    expectsDirectory: false,
  })
  for (const bad of ['', '/', '//', '/etc/passwd', '../outside', 'docs/../../x', 42]) {
    assert.throws(() => distributionEntry(bad), assert.AssertionError, `${bad} must be rejected`)
  }
})

test('the trailing-slash form of a declared path still detects symlinks', async () => {
  const root = await mkdtemp(join(tmpdir(), 'noisemaker-entry-'))
  try {
    const { mkdir, symlink, writeFile } = await import('node:fs/promises')
    await mkdir(join(root, 'real-dir'))
    await writeFile(join(root, 'real-file'), 'x')
    await symlink('real-dir', join(root, 'linked-dir'))
    await symlink('real-file', join(root, 'linked-file'))
    const base = new URL(`file://${root}/`)

    // The regression: lstat('linked-dir/') reports the real directory.
    assert.equal((await lstat(join(root, 'linked-dir/'))).isSymbolicLink(), false)
    assert.equal((await inspectEntry(base, 'linked-dir/')).kind, 'symlink')
    assert.equal((await inspectEntry(base, 'linked-dir')).kind, 'symlink')
    assert.equal((await inspectEntry(base, 'linked-file')).kind, 'symlink')
    assert.equal((await inspectEntry(base, 'real-file')).kind, 'file')
    assert.equal((await inspectEntry(base, 'real-dir/')).kind, 'directory')
  } finally {
    await rm(root, { force: true, recursive: true })
  }
})

test('every declared distribution path is a plain file or directory', async () => {
  const base = new URL('..', import.meta.url)
  for (const declared of declaredFiles) {
    const { path, expectsDirectory, kind } = await inspectEntry(base, declared)
    assert.notEqual(kind, 'symlink', `${declared} must not be a symlink`)
    assert.equal(kind === 'file' || kind === 'directory', true, `${path} must be a regular file or directory`)
    // `Ops.Extension.Noisemaker/` is packed as a directory; keep that contract.
    assert.equal(kind === 'directory', expectsDirectory, `${declared} has the wrong entry kind`)
  }
})

test('npm archive is the exact self-contained Cables Standalone distribution', async () => {
  const temporaryDirectory = await mkdtemp(join(tmpdir(), 'noisemaker-for-cables-pack-'))

  try {
    const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
    assert.deepEqual(packageJson.files, declaredFiles)
    assert.equal(packageJson.private, true)
    assert.equal(packageJson.type, 'module')

    const { stdout } = await execFileAsync(
      'npm',
      ['pack', '--json', '--pack-destination', temporaryDirectory],
      { cwd: projectRoot },
    )
    const results = packEntries(stdout)
    assert.equal(results.length, 1, 'npm pack must report exactly one archive')
    const [packResult] = results
    assert.equal(typeof packResult.filename, 'string')
    assert.equal(packResult.entryCount, 18)
    assert.equal(
      packResult.files.some((file) => file.path.startsWith('vendor-cache/')),
      false,
    )
    assert.deepEqual(packResult.files.map((file) => file.path).sort(), expectedArchiveFiles)

    const archivePath = join(temporaryDirectory, packResult.filename)
    assert.equal((await stat(archivePath)).isFile(), true)
    const archiveMagic = await readFile(archivePath)
    // `tar -xzf` below only works while npm keeps packing a gzip stream.
    assert.deepEqual([...archiveMagic.subarray(0, 2)], [0x1f, 0x8b])
    await execFileAsync('tar', ['-xzf', archivePath, '-C', temporaryDirectory])

    const packageRoot = join(temporaryDirectory, 'package')
    const actualFiles = (await walkFiles(packageRoot)).sort()
    assert.deepEqual(actualFiles, expectedArchiveFiles)

    const forbidden = /localhost|\/Users\/|\/home\//i
    let scanned = 0
    let binary = 0
    for (const path of actualFiles) {
      const bytes = await readFile(join(packageRoot, path))
      if (isBinary(bytes)) {
        binary += 1
        continue
      }
      scanned += 1
      assert.doesNotMatch(
        bytes.toString('utf8'),
        forbidden,
        `${path} contains a machine-local or cache reference`,
      )
    }
    // The leak scan above is only meaningful if it really covered the text
    // payload; pin the split so a skip-everything or scan-nothing change fails.
    assert.equal(scanned + binary, actualFiles.length, 'every archived file must be classified')
    assert.equal(binary, 1, 'only docs/hero.jpg is a binary payload')
    assert.equal(scanned, actualFiles.length - 1, 'all text payloads must be scanned')

    const hero = await readFile(join(packageRoot, 'docs/hero.jpg'))
    assert.deepEqual([...hero.subarray(0, 2)], [0xff, 0xd8], 'hero.jpg must stay a JPEG')
    assert.equal(
      hero.length,
      (await stat(new URL('../docs/hero.jpg', import.meta.url))).size,
      'hero.jpg must be shipped byte-for-byte',
    )
    assert.equal(
      (await readFile(join(packageRoot, 'vendor.lock.json'))).equals(
        await readFile(new URL('../vendor.lock.json', import.meta.url)),
      ),
      true,
      'vendor.lock.json must ship exactly the pinned lock',
    )

    const opDirectory = join(
      packageRoot,
      'Ops.Extension.Noisemaker',
      'Ops.Extension.Noisemaker.Program',
    )
    const metadata = JSON.parse(await readFile(join(
      opDirectory,
      'Ops.Extension.Noisemaker.Program.json',
    ), 'utf8'))
    assert.equal(metadata.libs, undefined)
    assert.deepEqual(metadata.dependencies, [{
      src: './lib_noisemaker-cablesgl.js',
      type: 'commonjs',
    }])
    for (const dependency of metadata.dependencies) {
      assert.equal((await stat(join(opDirectory, basename(dependency.src)))).isFile(), true)
    }

    const example = JSON.parse(await readFile(
      join(packageRoot, 'examples/noisemaker-program.cables'),
      'utf8',
    ))
    assert.deepEqual(example.dirs?.ops, ['../Ops.Extension.Noisemaker'])
    assert.equal(
      example.ops.some((op) => op.objName === 'Ops.Extension.Noisemaker.Program'),
      true,
    )
    assert.equal(
      example.ops.some((op) => op.objName === 'Ops.Ui.VizTexture'),
      true,
    )
    assert.equal(
      example.ops.some((op) => op.objName === 'Ops.Gl.ImageCompose.DrawImage_v3'),
      false,
    )
    const program = example.ops.find((op) => op.objName === 'Ops.Extension.Noisemaker.Program')
    const viz = example.ops.find((op) => op.objName === 'Ops.Ui.VizTexture')
    const textureLinks = program.portsOut
      ?.find((port) => port.name === 'Texture')
      ?.links || []
    assert.equal(
      textureLinks.some((link) => (
        link.objIn === viz.id &&
        link.portIn === 'Texture In' &&
        link.objOut === program.id
      )),
      true,
    )
  } finally {
    await rm(temporaryDirectory, { force: true, recursive: true })
  }
})

test('documented media DSL compiles with the pinned full Polymorphic catalog', async () => {
  const documentation = await readFile(new URL('../examples/README.md', import.meta.url), 'utf8')
  const example = mediaExample(documentation)
  assert.ok(example, 'media example code block is missing or empty')
  assert.match(example, /^search\b/m, 'media example must start a program with search')
  assert.match(example, /\bmedia\s*\(\s*\)/, 'media example must call media()')
  assert.match(example, /\brender\s*\(\s*o0\s*\)/, 'media example must render o0')

  globalThis.HTMLElement ||= class {}
  globalThis.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
  globalThis.window ||= globalThis
  globalThis.document ||= {
    body: { appendChild() {} },
    createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
    createElementNS: () => ({ style: {} }),
    head: { appendChild() {} },
  }
  const { compileProgram } = await import('../src/runtime/engine.js')
  await assert.rejects(
    () => compileProgram(''),
    /search/,
    'an empty program must be rejected, never compiled to zero passes',
  )
  const graph = await compileProgram(example)
  assert.ok(graph.passes.length > 0)
})
