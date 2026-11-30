import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/services/db'
import { grantCandy } from '../src/services/economy'

describe('candy grants', () => {
  beforeEach(async () => {
    await Promise.all([db.candyWallet.clear(), db.candyTransactions.clear()])
  })

  it('grants the same learning reward only once', async () => {
    await grantCandy('english:apple', 'english-word', 'apple', 1)
    await grantCandy('english:apple', 'english-word', 'apple', 1)

    expect((await db.candyWallet.get('primary'))?.balance).toBe(1)
    expect(await db.candyTransactions.count()).toBe(1)
  })

  it('stops normal learning rewards at their daily source limit', async () => {
    for (let index = 0; index < 21; index += 1) {
      await grantCandy(`english:${index}`, 'english-word', `word-${index}`, 1)
    }

    expect((await db.candyWallet.get('primary'))?.balance).toBe(20)
    expect((await db.candyTransactions.get('english:20'))?.amount).toBe(0)
  })
})
