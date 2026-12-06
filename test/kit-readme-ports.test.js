import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const readProjectFile = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')

test('the kit README names every Program op input port other than DSL', async () => {
  const definition = JSON.parse(
    await readProjectFile(
      'Ops.Extension.Noisemaker/Ops.Extension.Noisemaker.Program/Ops.Extension.Noisemaker.Program.json',
    ),
  )
  const declared = definition.layout.portsIn.map((port) => port.name).filter((name) => name !== 'DSL')

  const template = await readProjectFile('export-kit/kit/README.template.md')
  const start = template.indexOf('The other ports are:')
  assert.notEqual(start, -1, 'the template has no port list')
  const list = template.slice(start).split(/\n\s*\n/)[1]
  const named = [...list.matchAll(/\*\*([^*]+)\*\*/g)].map((match) => match[1])

  assert.deepEqual(
    declared.filter((name) => !named.includes(name)),
    [],
    'ports that the op declares and the template does not name',
  )
  assert.deepEqual(
    named.filter((name) => !declared.includes(name)),
    [],
    'names in the template port list that the op does not declare',
  )
})
