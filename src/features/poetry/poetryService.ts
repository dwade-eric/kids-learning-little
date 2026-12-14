import { POETRY_LEVEL_COUNT, poemById, poemsForLevel } from '../../data/poems'
import { db } from '../../services/db'
import { localDate, claimStampInTransaction } from '../../services/stamps'
import { grantCandyInTransaction } from '../../services/economy'
import type { Poem, PoetryLevelProgress, PoetryReadingRecord } from '../../types'

export const DAILY_LEVEL_LIMIT = 2
export const REVIEW_LEVEL_GAP = { min: 3, max: 3 }

export function readingItems(poem: Poem) {
  return [
    { itemIndex: 0, itemType: 'title' as const, text: poem.title },
    { itemIndex: 1, itemType: 'author' as const, text: poem.author },
    ...poem.lines.map((text, index) => ({ itemIndex: index + 2, itemType: 'line' as const, text }))
  ]
}

export async function getPoetryLevelCount() {
  return POETRY_LEVEL_COUNT
}

export async function getCompletedLevelsToday() {
  const date = localDate()
  return db.poetryLevelProgress
    .where('status').equals('completed')
    .filter((level) => level.planDate === date)
    .count()
}

export async function getLevelPlan(levelId: number): Promise<[Poem, Poem]> {
  const scheduledPlan = poemsForLevel(levelId)
  if (!scheduledPlan) throw new Error('LEVEL_NOT_FOUND')
  const date = localDate()
  const saved = await db.poetryLevelProgress.get(levelId)
  if (saved) {
    const poems = saved.poemIds.map(poemById)
    if (poems.every(Boolean)) {
      if (saved.status === 'in_progress' && saved.planDate !== date) {
        await db.poetryLevelProgress.update(levelId, { planDate: date })
      }
      return poems as [Poem, Poem]
    }
  }

  await db.poetryLevelProgress.put({
    levelId,
    status: saved?.status ?? 'in_progress',
    poemIds: [scheduledPlan[0].id, scheduledPlan[1].id],
    planDate: date,
    completedAt: saved?.completedAt
  })
  return scheduledPlan
}

export async function getLevelProgress(levelId: number) {
  return db.poetryLevelProgress.get(levelId)
}

export async function isLevelUnlocked(levelId: number) {
  if (levelId === 1) return true
  return (await db.poetryLevelProgress.get(levelId - 1))?.status === 'completed'
}

export async function completePoetryItem(levelId: number, poem: Poem, itemIndex: number) {
  const taskId = `poetry-reading:${localDate()}:${levelId}:${poem.id}:${itemIndex}`
  return db.transaction(
    'rw',
    [db.poemProgress, db.poetryReadingRecords, db.poetryLevelProgress, db.candyWallet, db.candyTransactions],
    async () => {
      const existing = await db.poetryReadingRecords.get(taskId)
      if (existing) return { record: existing, candyGranted: false }
      const item = readingItems(poem).find((entry) => entry.itemIndex === itemIndex)
      if (!item) throw new Error('ITEM_NOT_FOUND')
      const candy = await grantCandyInTransaction(taskId, 'poetry-reading', taskId, 2)
      const record: PoetryReadingRecord = {
        id: taskId,
        levelId,
        poemId: poem.id,
        itemIndex,
        itemType: item.itemType,
        text: item.text,
        completedAt: Date.now(),
        candyTransactionId: candy.id
      }
      await db.poetryReadingRecords.add(record)
      const progress = await db.poemProgress.get(poem.id)
      await db.poemProgress.put({
        poemId: poem.id,
        firstLearnedAt: progress?.firstLearnedAt ?? Date.now(),
        lastReviewedAt: Date.now(),
        newCompleted: progress?.newCompleted ?? true
      })
      return { record, candyGranted: candy.amount > 0, candy }
    }
  )
}

export async function completePoetryLevel(levelId: number, poems: [Poem, Poem]) {
  const date = localDate()
  return db.transaction(
    'rw',
    [db.poetryLevelProgress, db.poetryReadingRecords, db.stampRecords],
    async () => {
      const progress = await db.poetryLevelProgress.get(levelId)
      if (progress?.status === 'completed') return { completed: true, stamp: await claimStampInTransaction('poetry', `level:${levelId}`) }
      const completedToday = await db.poetryLevelProgress
        .where('status').equals('completed')
        .filter((level) => level.planDate === date)
        .count()
      if (completedToday >= DAILY_LEVEL_LIMIT) throw new Error('DAILY_LEVEL_LIMIT')
      const expected = poems.flatMap((poem) => readingItems(poem).map((item) => `${poem.id}:${item.itemIndex}`))
      const completed = await db.poetryReadingRecords.where('levelId').equals(levelId).toArray()
      if (expected.some((key) => !completed.some((item) => `${item.poemId}:${item.itemIndex}` === key))) {
        return { completed: false }
      }
      await db.poetryLevelProgress.put({
        levelId,
        status: 'completed',
        poemIds: [poems[0].id, poems[1].id],
        planDate: date,
        completedAt: Date.now()
      } satisfies PoetryLevelProgress)
      const stamp = await claimStampInTransaction('poetry', `level:${levelId}`)
      return { completed: true, stamp }
    }
  )
}

export function readingDurationMs(text: string) {
  const characters = text.replace(/[\s，。！？、：；“”‘’（）]/g, '').length
  return Math.max(3_000, Math.ceil(Math.max(1, characters) / 5) * 3_000)
}

export function sortPoetryLevels(levelIds: readonly number[], completed: Record<number, boolean>) {
  return [...levelIds].sort((a, b) => {
    const rank = (id: number) => {
      const isDone = Boolean(completed[id])
      const unlocked = id === 1 || Boolean(completed[id - 1])
      if (unlocked && !isDone) return 0
      if (isDone) return 1
      return 2
    }
    const rankDiff = rank(a) - rank(b)
    if (rankDiff !== 0) return rankDiff
    if (completed[a] && completed[b]) return b - a
    return a - b
  })
}
