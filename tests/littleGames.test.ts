import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { clearAllLocalData, db } from '../src/services/db'
import {
  getTodayGameQuota,
  rewardLittleGameRound,
  rewardLittleGameStep
} from '../src/services/littleGameRewards'
import { COUNTING_ROUND_SIZE, generateCountingRound } from '../src/features/counting/generator'
import {
  generatePatternRound,
  PATTERN_ROUND_SIZE,
  SEVEN_DAYS_MS,
  TOKEN_GROUPS
} from '../src/features/pattern/generator'
import { generateMemoryDeck, MEMORY_GRID_SIZE, MEMORY_PAIR_COUNT } from '../src/features/memory/generator'

describe('4-year-old little games generators', () => {
  it('generates valid 6-question counting rounds across all modes', () => {
    const mixed = generateCountingRound('mixed')
    expect(mixed).toHaveLength(COUNTING_ROUND_SIZE)
    expect(mixed.filter((q) => q.kind === 'count')).toHaveLength(2)
    expect(mixed.filter((q) => q.kind === 'compare')).toHaveLength(2)
    expect(mixed.filter((q) => q.kind === 'add')).toHaveLength(2)

    mixed.forEach((q) => {
      if (q.kind === 'count') {
        expect(q.count).toBeGreaterThanOrEqual(2)
        expect(q.count).toBeLessThanOrEqual(10)
        expect(q.options).toContain(q.count)
        expect(q.options).toHaveLength(3)
      } else if (q.kind === 'compare') {
        expect(q.leftCount).not.toBe(q.rightCount)
        expect(q.expectedSide).toBe(q.leftCount > q.rightCount ? 'left' : 'right')
      } else {
        expect(q.expected).toBe(q.leftCount + q.rightCount)
        expect(q.expected).toBeLessThanOrEqual(10)
        expect(q.options).toContain(q.expected)
        expect(q.options).toHaveLength(3)
      }
    })
  })

  it('generates progressive 6-question pattern train rounds with 7-day no-repeat and <=20% post-7-day repeat', () => {
    expect(TOKEN_GROUPS.length).toBeGreaterThanOrEqual(18)
    const day0 = 1_700_000_000_000
    const round1 = generatePatternRound(Math.random, { now: day0, history: [], persist: false })
    expect(round1).toHaveLength(PATTERN_ROUND_SIZE)
    expect(new Set(round1.map((q) => q.key)).size).toBe(PATTERN_ROUND_SIZE)
    // Last 2 questions include middle missing car and 4 choices for increased difficulty
    expect(round1[4].missingIndex).toBe(3)
    expect(round1[4].options).toHaveLength(4)
    expect(round1[5].missingIndex).toBe(4)
    expect(round1[5].options).toHaveLength(4)

    round1.forEach((q) => {
      expect(q.sequence).toHaveLength(5)
      expect(q.options.length).toBeGreaterThanOrEqual(3)
      expect(q.options.some((opt) => opt.id === q.expected.id)).toBe(true)
    })

    // Within 7 days: strictly 0 repeats
    const historyWithinWeek = round1.map((q) => ({ key: q.key, timestamp: day0 }))
    const roundWithinWeek = generatePatternRound(Math.random, {
      now: day0 + SEVEN_DAYS_MS - 10_000,
      history: historyWithinWeek,
      persist: false
    })
    const round1KeySet = new Set(round1.map((q) => q.key))
    expect(roundWithinWeek.filter((q) => round1KeySet.has(q.key))).toHaveLength(0)

    // After 7 days: at most 20% repeats (<= 1 of 6)
    const roundAfterWeek = generatePatternRound(Math.random, {
      now: day0 + SEVEN_DAYS_MS + 10_000,
      history: historyWithinWeek,
      persist: false
    })
    expect(roundAfterWeek.filter((q) => round1KeySet.has(q.key)).length).toBeLessThanOrEqual(1)

    // Invariant across 50 rounds: expected token is always visible in the train and never ambiguous
    for (let run = 0; run < 50; run += 1) {
      const round = generatePatternRound(Math.random, { now: day0 + run * 1000, history: [], persist: false })
      for (const q of round) {
        expect(q.sequence.some((t) => t.id === q.expected.id)).toBe(true)
        expect(q.type === 'ABAC' && q.missingIndex === 3).toBe(false)
        expect(q.type === 'ABBA' && q.missingIndex === 4).toBe(false)
      }
    }
  })

  it('generates a 2x4 eight-grid memory deck (4 pairs, 8 cards)', () => {
    const deck = generateMemoryDeck('eight-grid')
    expect(MEMORY_GRID_SIZE).toBe(8)
    expect(deck).toHaveLength(MEMORY_GRID_SIZE)
    expect(deck).toHaveLength(MEMORY_PAIR_COUNT * 2)
    expect(new Set(deck.map((c) => c.pairId)).size).toBe(MEMORY_PAIR_COUNT)
  })
})

describe('little game daily candy and badge limits', () => {
  beforeEach(async () => {
    await clearAllLocalData()
  })

  it('caps each game at 10 candies/day and 1 badge/day independently, requiring a perfect round for the badge', async () => {
    for (const game of ['counting', 'pattern', 'memory'] as const) {
      // Non-perfect round should not award badge
      const imperfect = await rewardLittleGameRound(game, 'round-imperfect', false)
      expect(imperfect.status).toBe('failed')
      expect(imperfect.reason).toBe('NOT_PERFECT')

      // First perfect round awards 1 badge
      const firstBadge = await rewardLittleGameRound(game, 'round-1', true)
      expect(firstBadge.status).toBe('claimed')

      // Second perfect round on the same day hits daily quota
      const secondBadge = await rewardLittleGameRound(game, 'round-2', true)
      expect(secondBadge.status).toBe('failed')
      expect(secondBadge.reason).toBe('QUOTA_EXCEEDED')

      // Up to 10 candies per game per day; 11th step awards 0
      for (let i = 0; i < 10; i += 1) {
        const step = await rewardLittleGameStep(game, 'round-candies', i)
        expect(step.earned).toBe(1)
        expect(step.limitReached).toBe(false)
      }
      const eleventh = await rewardLittleGameStep(game, 'round-candies', 10)
      expect(eleventh.earned).toBe(0)
      expect(eleventh.limitReached).toBe(true)

      const quota = await getTodayGameQuota(game)
      expect(quota.candiesToday).toBe(10)
      expect(quota.stampClaimedToday).toBe(true)
    }

    // Total across all 3 games: 30 candies and 3 claimed badges
    expect((await db.candyWallet.get('primary'))?.balance).toBe(30)
    expect(await db.stampRecords.where('status').equals('claimed').count()).toBe(3)
  })
})
