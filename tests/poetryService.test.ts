import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../src/services/db'
import { POEMS, POETRY_LEVEL_COUNT, POETRY_LEVELS } from '../src/data/poems'
import { completePoetryItem, completePoetryLevel, getLevelPlan, readingDurationMs, readingItems, sortPoetryLevels } from '../src/features/poetry/poetryService'

describe('poetry learning', () => {
  beforeEach(async () => {
    vi.useRealTimers()
    await Promise.all([
      db.poemProgress.clear(),
      db.poetryLevelProgress.clear(),
      db.poetryReadingRecords.clear(),
      db.stampRecords.clear(),
      db.candyWallet.clear(),
      db.candyTransactions.clear()
    ])
  })

  it('uses at least three seconds for a five-character line', () => {
    expect(readingDurationMs('春眠不觉晓')).toBe(3_000)
  })

  it('counts title, author, and lines as separate items', () => {
    expect(readingItems(POEMS[0])).toHaveLength(6)
    expect(readingItems(POEMS[0])[0].itemType).toBe('title')
    expect(readingItems(POEMS[0])[1].itemType).toBe('author')
  })

  it('provides 100 levels and schedules every poem once plus one review', () => {
    expect(POEMS).toHaveLength(100)
    expect(new Set(POEMS.map((poem) => poem.id)).size).toBe(100)
    expect(POETRY_LEVEL_COUNT).toBe(100)
    expect(POETRY_LEVELS.every((poems) => poems.length === 2 && poems[0] !== poems[1])).toBe(true)

    const appearances = new Map<string, number[]>()
    POETRY_LEVELS.forEach((poems, index) => poems.forEach((poemId) => {
      appearances.set(poemId, [...(appearances.get(poemId) ?? []), index + 1])
    }))

    expect(appearances.size).toBe(100)
    expect([...appearances.values()].every((levels) => levels.length === 2)).toBe(true)
    expect([...appearances.values()].slice(0, 96).every(([learned, reviewed]) => reviewed - learned === 3)).toBe(true)
    expect([...appearances.values()].slice(96).every(([learned, reviewed]) => reviewed - learned === 2)).toBe(true)
  })

  it('awards two candy only once per reading item and one stamp per level', async () => {
    const poems = await getLevelPlan(1)
    for (const poem of poems) {
      for (const item of readingItems(poem)) {
        await completePoetryItem(1, poem, item.itemIndex)
      }
    }
    const repeated = await completePoetryItem(1, poems[0], 0)
    expect(repeated.candyGranted).toBe(false)
    const result = await completePoetryLevel(1, poems)
    expect(result.completed).toBe(true)
    expect(result.stamp?.status).toBe('claimed')
    expect((await db.candyWallet.get('primary'))?.balance).toBe(24)
    expect((await completePoetryLevel(1, poems)).stamp?.status).toBe('claimed')
    expect(await db.stampRecords.where('source').equals('poetry').count()).toBe(1)
  })

  it('keeps the first two levels from repeating a poem and only reviews after three levels', async () => {
    const first = await getLevelPlan(1)
    await db.poetryLevelProgress.update(1, { status: 'completed' })
    const second = await getLevelPlan(2)
    expect(second.some((poem) => first.some((item) => item.id === poem.id))).toBe(false)
    await db.poetryLevelProgress.update(2, { status: 'completed' })
    const third = await getLevelPlan(3)
    expect(third.some((poem) => first.some((item) => item.id === poem.id))).toBe(false)
    await db.poetryLevelProgress.update(3, { status: 'completed' })
    const fourth = await getLevelPlan(4)
    expect(fourth.some((poem) => first.some((item) => item.id === poem.id))).toBe(true)
  })

  it('pins the nearest unpassed unlocked level first, followed by completed descending and locked ascending', () => {
    expect(sortPoetryLevels([1, 2, 3, 4, 5], {})).toEqual([1, 2, 3, 4, 5])
    expect(sortPoetryLevels([1, 2, 3, 4, 5, 6], { 1: true, 2: true, 3: true })).toEqual([4, 3, 2, 1, 5, 6])
    expect(sortPoetryLevels([1, 2, 3], { 1: true, 2: true, 3: true })).toEqual([3, 2, 1])
  })
})
