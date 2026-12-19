import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { expect, test } from '@playwright/test'

import { attachArtifacts, expectCleanDiagnostics, loadHarness } from './spec-helpers.js'

const coverageMatrix = JSON.parse(readFileSync(
  fileURLToPath(new URL('../../parity/coverage-matrix.json', import.meta.url)),
  'utf8',
))

test.describe.serial('Task 9 full catalog sorted sweep', () => {
  test('octaveWarp renders and matches the independent reference', async ({ page }) => {
    test.setTimeout(120_000)
    expect(await loadHarness(page)).toBe('object')
    const catalog = await page.evaluate(async () =>
      (await window.task9Harness.runFullCatalog({ start: 0, end: 0 })).effectNames)
    const index = catalog.indexOf('filter/octaveWarp')
    expect(index).toBeGreaterThanOrEqual(0)
    const batch = await page.evaluate(({ start, end }) =>
      window.task9Harness.runFullCatalog({ start, end }), { start: index, end: index + 1 })
    const result = batch.results[0]
    expect(batch.failures).toEqual([])
    expect(result).toMatchObject({
      id: 'filter/octaveWarp', rendered: true, compared: true,
      finite: true, copyExact: true, mismatchedChannels: 0,
    })
  })

  test('all 210 effects compile and link; executable effects render finite pixels that match the independent reference and copy exactly', async ({ page }, testInfo) => {
    test.setTimeout(1_800_000)
    // A sharded gate runs one catalog slice per invocation; the union of the
    // slices covers the whole catalog and every per-effect assertion stays.
    const batchStart = Number(process.env.NM_CATALOG_BATCH_START ?? 0)
    const batchEnd = Number(process.env.NM_CATALOG_BATCH_END ?? 210)
    const report = {
      comparedCount: 0,
      compiledCount: 0,
      effectCount: 0,
      effectNames: [],
      failures: [],
      preflight: { failures: [] },
      renderedCount: 0,
      results: [],
    }
    const batchSize = 40
    for (let start = batchStart; start < batchEnd; start += batchSize) {
      expect(await loadHarness(page)).toBe('object')
      const batch = await page.evaluate(
        ({ end, start }) => window.task9Harness.runFullCatalog({ end, start }),
        { end: Math.min(batchEnd, start + batchSize), start },
      )
      report.effectCount = batch.effectCount
      report.effectNames = batch.effectNames
      report.failures.push(...batch.failures)
      report.preflight.failures.push(
        ...batch.preflight.failures.map((failure) => `batch ${start}-${batch.end}: ${failure}`),
      )
      report.compiledCount += batch.compiledCount
      report.renderedCount += batch.renderedCount
      report.comparedCount += batch.comparedCount
      report.results.push(...batch.results)
      await page.waitForTimeout(100)
    }
    await attachArtifacts(testInfo, report.results)
    expectCleanDiagnostics(report)

    // Each batch returns the whole sorted catalog, so the catalog checks hold in
    // every invocation and the result checks cover this shard's catalog slice.
    const catalogEffects = coverageMatrix.denominator.catalogEffects
    const sliceEnd = Math.min(batchEnd, catalogEffects)
    const sliceNames = report.effectNames.slice(batchStart, sliceEnd)
    const sliceCompileOnly = coverageMatrix.denominator.compileOnly
      .filter(({ id }) => sliceNames.includes(id))
    expect(coverageMatrix.denominator.renderedAndCompared)
      .toBe(catalogEffects - coverageMatrix.denominator.compileOnly.length)
    expect(sliceNames.length).toBe(sliceEnd - batchStart)
    expect(report.results.map(({ id }) => id).sort()).toEqual([...sliceNames].sort())
    expect(report.compiledCount).toBe(sliceEnd - batchStart)
    expect(report.renderedCount).toBe(sliceEnd - batchStart - sliceCompileOnly.length)
    expect(report.comparedCount).toBe(sliceEnd - batchStart - sliceCompileOnly.length)
    expect(report.effectNames).toEqual([...report.effectNames].sort())
    expect(new Set(report.effectNames).size).toBe(catalogEffects)
    if (batchStart === 0 && sliceEnd === catalogEffects) {
      // The unsliced run keeps the whole-catalog denominator checks.
      expect(report.compiledCount).toBe(catalogEffects)
      expect(report.renderedCount).toBe(coverageMatrix.denominator.renderedAndCompared)
      expect(report.comparedCount).toBe(coverageMatrix.denominator.renderedAndCompared)
    }
    for (const result of report.results) {
      expect(result.compiled, `${result.id}: compiled`).toBe(true)
      expect(result.linked, `${result.id}: linked`).toBe(true)
      if (!result.rendered) {
        const { reason, ...expected } = coverageMatrix.denominator.compileOnly.find(
          ({ id }) => id === result.id,
        )
        expect(result).toMatchObject(expected)
        continue
      }
      expect(result.comparisonMethod).toBe(coverageMatrix.checkpoint.comparisonMethod)
      expect(result.channelCeiling).toBe(coverageMatrix.checkpoint.channelCeiling)
      expect(result.comparedChannels).toBe(
        coverageMatrix.checkpoint.frameSize.width *
        coverageMatrix.checkpoint.frameSize.height * 4,
      )
      expect(result.finite, `${result.id}: finite float readback`).toBe(true)
      expect(result.copyExact, `${result.id}: adapter internal -> CGL output copy`).toBe(true)
      expect(result.classification, `${result.id}: no classification escapes the zero ceiling`).toBeUndefined()
      expect(
        result.mismatchedChannels,
        `${result.id}: reference vs adapter float channel mismatch ceiling`,
      ).toBe(result.channelCeiling)
    }
    const mismatching = report.results.filter(
      ({ rendered, mismatchedChannels }) => rendered && mismatchedChannels > 0,
    )
    expect(mismatching.map(({ id }) => id)).toEqual([])
    const unrendered = report.results.filter(({ rendered }) => !rendered)
    expect(unrendered.map(({ id }) => id)).toEqual(sliceCompileOnly.map(({ id }) => id))
  })
})
