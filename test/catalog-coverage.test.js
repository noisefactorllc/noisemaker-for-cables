import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const lock = JSON.parse(await readFile(new URL('../vendor.lock.json', import.meta.url), 'utf8'))

function installTestDomShim(target = globalThis) {
  target.HTMLElement ||= class {}
  target.customElements ||= { define() {}, get() {}, whenDefined: () => Promise.resolve() }
  target.window ||= target
  target.document ||= {
    createElement: () => ({ appendChild() {}, getContext: () => null, style: {} }),
    createElementNS: () => ({ style: {} }),
    head: { appendChild() {} },
    body: { appendChild() {} },
  }
}

test('every locked effect has an explicit valid Polymorphic catalog program', async () => {
  installTestDomShim()
  const manifest = JSON.parse(
    await readFile(new URL('../vendor-cache/effects/manifest.json', import.meta.url), 'utf8'),
  )
  const effectIds = Object.keys(manifest).sort()
  const { compileProgram } = await import('../src/runtime/engine.js')
  const { createCatalogProgram } = await import('../parity/catalog-inputs.js')

  assert.equal(effectIds.length, lock.effectCount)
  const compiled = []
  const failures = []
  let highestSurfaceArity = 0
  const arity = new Map()

  for (const effectId of effectIds) {
    try {
      const module = await import(`../vendor-cache/effects/${effectId}.js`)
      const definition =
        typeof module.default === 'function' ? new module.default() : module.default
      const fixture = createCatalogProgram({ effectId, definition, metadata: manifest[effectId] })
      assert.equal(typeof fixture, 'string', `${effectId} fixture must be a DSL string`)
      assert.ok(fixture.trim(), `${effectId} fixture must not be empty`)
      const surfaceInputs = Object.entries(definition.globals || {})
        .filter(([, spec]) => spec?.type === 'surface')
        .map(([name]) => name)
      for (const name of surfaceInputs) {
        const connection = fixture.match(
          new RegExp(`\\b${name}\\s*:\\s*read\\s*\\(\\s*(o[0-7])\\s*\\)`),
        )
        assert.match(
          fixture,
          new RegExp(`\\b${name}\\s*:\\s*read\\s*\\(`),
          `${effectId} fixture leaves surface input ${name} disconnected`,
        )
        assert.ok(connection, `${effectId} fixture must connect ${name} to o0-o7`)
      }
      arity.set(effectId, surfaceInputs.length)
      highestSurfaceArity = Math.max(highestSurfaceArity, surfaceInputs.length)
      // A read of a surface slot that nothing wrote compiles cleanly (the pass
      // just samples `global_oN`), so only this check catches a fixture that
      // points a surface input at an unwritten slot.
      const written = new Set(
        [...fixture.matchAll(/\.write\s*\(\s*(o[0-7])\s*\)/g)].map((match) => match[1]),
      )
      for (const [, slot] of fixture.matchAll(/\bread\s*\(\s*(o[0-7])\s*\)/g)) {
        assert.ok(written.has(slot), `${effectId} fixture reads unwritten surface ${slot}`)
      }
      const presentation = fixture.match(/\brender\s*\(\s*(o[0-7])\s*\)/)?.[1]
      assert.ok(
        presentation && written.has(presentation),
        `${effectId} fixture renders an unwritten surface`,
      )

      const graph = await compileProgram(fixture)
      const expectedKey = `${definition.namespace}.${definition.func}`
      const targetPasses = graph.passes.filter((pass) => pass.effectKey === expectedKey)
      assert.ok(
        targetPasses.length > 0,
        `${effectId} fixture did not compile the target effect ${expectedKey}`,
      )
      // A surface that no pass of the effect samples is forwarded down the
      // chain: a later effect in the compiled graph must read it.
      const sampled = new Set(
        Object.values(definition.passes || {}).flatMap((pass) => Object.values(pass.inputs || {})),
      )
      const laterPasses = graph.passes.slice(graph.passes.indexOf(targetPasses.at(-1)) + 1)
      for (const name of surfaceInputs) {
        const surface = fixture.match(
          new RegExp(`\\b${name}\\s*:\\s*read\\s*\\(\\s*(o[0-7])\\s*\\)`),
        )[1]
        const readers = sampled.has(name) ? targetPasses : laterPasses
        assert.ok(
          readers.some((pass) =>
            Object.values(pass.inputs || {}).includes(`global_${surface}`),
          ),
          `${effectId} did not connect compiled surface input ${name}`,
        )
      }
      assert.ok(graph.renderSurface, `${effectId} fixture has no presentation target`)
      compiled.push(effectId)
    } catch (error) {
      failures.push(`${effectId}: ${error?.stack || error}`)
    }
  }

  assert.deepEqual(compiled, effectIds, failures.join('\n\n'))
  assert.equal(compiled.length, lock.effectCount, 'every catalog program compiled')
  // parity/catalog-inputs.js refuses to synthesize a surface fixture above
  // seven inputs and throws instead, so the highest-arity catalog effects must
  // stay covered by explicit programs. Pin the observed ceiling so adding an
  // eighth surface input to one of them fails here, not only in the browser sweep.
  const ceiling = [...arity].filter(([, count]) => count === highestSurfaceArity).map(([id]) => id)
  assert.equal(highestSurfaceArity, 9, `surface fixture arity ceiling moved: ${ceiling}`)
  assert.deepEqual(ceiling, ['mixer/mashup'], 'high-arity effects need a fixture review')
  // The generator throws above seven, so an eighth surface input on any other
  // effect would make createCatalogProgram throw and surface as a compile
  // failure; this asserts the boundary itself rather than only its side effect.
  assert.throws(
    () => createCatalogProgram({
      effectId: 'synth/arity8',
      definition: { namespace: 'synth', func: 'arity8', globals: Object.fromEntries(
        Array.from({ length: 8 }, (_, index) => [`s${index}`, { type: 'surface' }]),
      ) },
    }),
    /explicit high-arity surface fixture/,
  )
})
