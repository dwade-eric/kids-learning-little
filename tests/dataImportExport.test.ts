import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearAllLocalData,
  db,
  exportLearningData,
  getAppSettings,
  importLearningData,
  parseLearningDataImport,
  saveSetting
} from '../src/services/db'

import { DEFAULT_APP_SETTINGS } from '../src/types'

describe('learning data export & import', () => {
  beforeEach(async () => {
    await clearAllLocalData()
  })

  it('exports and restores settings, wallet, and poetry records via full overwrite', async () => {
    await saveSetting('app', { ...DEFAULT_APP_SETTINGS, soundEnabled: false, reducedMotion: true })
    await db.candyWallet.put({ id: 'primary', balance: 320, updatedAt: 1000 })
    await db.poemProgress.put({
      poemId: 'jing-ye-si',
      firstLearnedAt: 1000,
      lastReviewedAt: 2000,
      newCompleted: true
    })

    const exported = await exportLearningData()

    await clearAllLocalData()
    await saveSetting('app', { ...DEFAULT_APP_SETTINGS, soundEnabled: true, reducedMotion: false })
    await db.candyWallet.put({ id: 'primary', balance: 999, updatedAt: 3000 })

    const result = await importLearningData(exported)
    expect(result.totalRecords).toBe(3)

    expect(await getAppSettings()).toMatchObject({ soundEnabled: false, reducedMotion: true })
    expect((await db.candyWallet.get('primary'))?.balance).toBe(320)
    expect((await db.poemProgress.get('jing-ye-si'))?.newCompleted).toBe(true)
  })

  it('accepts v4 backups missing poetry fields and defaults them to empty', async () => {
    const parsed = parseLearningDataImport({
      databaseVersion: 4,
      settings: [{ key: 'app', value: { soundEnabled: false, reducedMotion: true }, updatedAt: 1000 }],
      wallet: [{ id: 'primary', balance: 50, updatedAt: 1000 }]
    })
    expect(parsed.data.poems).toEqual([])
    await importLearningData(parsed.data)
    expect((await db.candyWallet.get('primary'))?.balance).toBe(50)
  })

  it('rejects invalid payloads without clearing existing data', async () => {
    await db.candyWallet.put({ id: 'primary', balance: 66, updatedAt: 1000 })

    expect(() => parseLearningDataImport(null)).toThrow()
    expect(() => parseLearningDataImport([])).toThrow()
    expect(() => parseLearningDataImport({ foo: 'bar' })).toThrow()
    await expect(importLearningData({ poems: 'not-an-array' })).rejects.toThrow()

    expect((await db.candyWallet.get('primary'))?.balance).toBe(66)
  })

  it('imports legacy v5 backups without dollhouse fields and round-trips v6 dollhouse data', async () => {
    await importLearningData({
      databaseVersion: 5,
      wallet: [{ id: 'primary', balance: 120, updatedAt: 1000 }]
    })
    expect((await db.candyWallet.get('primary'))?.balance).toBe(120)
    expect(await db.dollhouseState.count()).toBe(0)

    await db.dollhouseState.put({
      id: 'primary',
      level: 3,
      cozyScore: 150,
      diamonds: 12,
      weatherMode: 'sunny',
      princessVisitEnabled: false,
      storageCapacity: 24,
      storageExpandTier: 1,
      unlockedSlotIds: ['f1-large-1'],
      paidSlotUnlockCount: 1,
      slotUnlockTickets: 1,
      freeGachaTickets: 2,
      gachaTotalCount: 5,
      gachaPityT3: 0,
      gachaPityT4: 5,
      gachaPityT5: 5,
      claimedMilestoneLevels: [1, 2, 3],
      completedFamilyIds: [],
      updatedAt: 2000
    })

    const exported = await exportLearningData()
    expect(exported.databaseVersion).toBe(6)
    await clearAllLocalData()
    await importLearningData(exported)
    const restored = await db.dollhouseState.get('primary')
    expect(restored?.level).toBe(3)
    expect(restored?.diamonds).toBe(12)
  })
})
