import { db } from './db'
import { grantCandy } from './economy'
import { claimStamp, localDate } from './stamps'
import type { StampReward } from '../types'

export type LittleGameSource = 'counting' | 'pattern' | 'memory'

export const LITTLE_GAME_DAILY_CANDY_LIMIT = 10
export const LITTLE_GAME_DAILY_STAMP_LIMIT = 1

export interface TodayGameQuota {
  candiesToday: number
  candyLimit: number
  stampClaimedToday: boolean
}

export async function getTodayGameQuota(game: LittleGameSource): Promise<TodayGameQuota> {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = start.getTime() + 86_400_000
  const date = localDate()

  const [todayCandies, todayStamps] = await Promise.all([
    db.candyTransactions
      .where('source')
      .equals(game)
      .filter((tx) => tx.type === 'reward' && tx.createdAt >= start.getTime() && tx.createdAt < end)
      .toArray(),
    db.stampRecords
      .where('[awardDate+source]')
      .equals([date, game])
      .filter((record) => record.status === 'claimed')
      .count()
  ])

  const candiesToday = todayCandies.reduce((sum, tx) => sum + tx.amount, 0)
  return {
    candiesToday,
    candyLimit: LITTLE_GAME_DAILY_CANDY_LIMIT,
    stampClaimedToday: todayStamps >= LITTLE_GAME_DAILY_STAMP_LIMIT
  }
}

export async function rewardLittleGameStep(game: LittleGameSource, roundId: string, stepKey: string | number) {
  const id = `${game}:${roundId}:${stepKey}`
  const result = await grantCandy(id, game, `${roundId}:${stepKey}`, 1)
  return {
    earned: result.transaction.amount,
    limitReached: result.granted && result.transaction.amount === 0,
    balanceAfter: result.transaction.balanceAfter
  }
}

export async function rewardLittleGameRound(
  game: LittleGameSource,
  roundId: string,
  perfect: boolean
): Promise<StampReward> {
  return claimStamp(game, roundId, perfect)
}
