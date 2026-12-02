import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { clearAllLocalData, db } from '../src/services/db'
import {
  getTodayGameQuota,
  rewardLittleGameRound,
  rewardLittleGameStep
} from '../src/services/littleGameRewards'
import { COUNTING_ROUND_SIZE, generateCountingRound } from '../src/features/counting/generator'
import { generatePatternRound, PATTERN_ROUND_SIZE } from '../src/features/pattern/generator'
import { generateMemoryDeck } from '../src/features/memory/generator'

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

  it('generates valid 6-question pattern train rounds', () => {
    const round = generatePatternRound()
    expect(round).toHaveLength(PATTERN_ROUND_SIZE)
    expect(round.map((q) => q.type)).toEqual(['ABAB', 'ABAB', 'AABB', 'AABB', 'ABCABC', 'ABCABC'])
    round.forEach((q) => {
      expect(q.sequence).toHaveLength(5)
      expect(q.options).toHaveLength(3)
      expect(q.options.some((opt) => opt.id === q.expected.id)).toBe(true)
    })
  })

  it('generates paired memory decks for easy (6 cards) and normal (12 cards)', () => {
    const easy = generateMemoryDeck('easy')
    expect(easy).toHaveLength(6)
    expect(new Set(easy.map((c) => c.pairId)).size).toBe(3)

    const normal = generateMemoryDeck('normal')
    expect(normal).toHaveLength(12)
    expect(new Set(normal.map((c) => c.pairId)).size).toBe(6)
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
