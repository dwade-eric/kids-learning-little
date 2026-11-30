import Dexie, { type EntityTable } from 'dexie'
import type {
  AppSettings,
  AvatarAppearance,
  CandyTransaction,
  CandyWallet,
  EquipmentPurchase,
  MathAnswer,
  MathSession,
  MathSettings,
  StampRecord,
  SudokuSession,
  WordProgress,
  PoemProgress,
  PoetryLevelProgress,
  PoetryReadingRecord
} from '../types'
import { DEFAULT_APP_SETTINGS, DEFAULT_MATH_SETTINGS } from '../types'

interface SettingRow {
  key: string
  value: unknown
  updatedAt: number
}

class KidsLearningDatabase extends Dexie {
  mathSessions!: EntityTable<MathSession, 'id'>
  mathAnswers!: EntityTable<MathAnswer, 'id'>
  wordProgress!: EntityTable<WordProgress, 'wordId'>
  appSettings!: EntityTable<SettingRow, 'key'>
  stampRecords!: EntityTable<StampRecord, 'id'>
  sudokuSessions!: EntityTable<SudokuSession, 'id'>
  candyWallet!: EntityTable<CandyWallet, 'id'>
  candyTransactions!: EntityTable<CandyTransaction, 'id'>
  equipmentPurchases!: EntityTable<EquipmentPurchase, 'itemId'>
  avatarAppearance!: EntityTable<AvatarAppearance, 'id'>
  poemProgress!: EntityTable<PoemProgress, 'poemId'>
  poetryLevelProgress!: EntityTable<PoetryLevelProgress, 'levelId'>
  poetryReadingRecords!: EntityTable<PoetryReadingRecord, 'id'>

  constructor() {
    super('kidsLearning')
    this.version(1).stores({
      mathSessions: 'id, status, startedAt',
      mathAnswers: 'id, sessionId, [sessionId+questionIndex]',
      wordProgress: 'wordId, levelId, status',
      appSettings: 'key, updatedAt'
    })
    this.version(2).stores({
      mathSessions: 'id, status, startedAt',
      mathAnswers: 'id, sessionId, [sessionId+questionIndex]',
      wordProgress: 'wordId, levelId, status',
      appSettings: 'key, updatedAt',
      stampRecords: 'id, source, taskId, status, awardDate, stampId, [awardDate+source]'
    })
    this.version(3)
      .stores({
        mathSessions: 'id, status, startedAt',
        mathAnswers: 'id, sessionId, [sessionId+questionIndex]',
        wordProgress: 'wordId, levelId, status',
        appSettings: 'key, updatedAt',
        stampRecords: 'id, source, taskId, status, awardDate, stampId, [awardDate+source]'
      })
      .upgrade(async (transaction) => {
        await transaction.table('stampRecords').clear()
      })
    this.version(4).stores({
      mathSessions: 'id, status, startedAt',
      mathAnswers: 'id, sessionId, [sessionId+questionIndex]',
      wordProgress: 'wordId, levelId, status',
      appSettings: 'key, updatedAt',
      stampRecords: 'id, source, taskId, status, awardDate, stampId, [awardDate+source]',
      sudokuSessions: 'id, status, size, startedAt, completedAt',
      candyWallet: 'id',
      candyTransactions: 'id, type, source, referenceId, createdAt',
      equipmentPurchases: 'itemId, slot, purchasedAt',
      avatarAppearance: 'id, updatedAt'
    })
    this.version(5).stores({
      mathSessions: 'id, status, startedAt',
      mathAnswers: 'id, sessionId, [sessionId+questionIndex]',
      wordProgress: 'wordId, levelId, status',
      appSettings: 'key, updatedAt',
      stampRecords: 'id, source, taskId, status, awardDate, stampId, [awardDate+source]',
      sudokuSessions: 'id, status, size, startedAt, completedAt',
      candyWallet: 'id',
      candyTransactions: 'id, type, source, referenceId, createdAt',
      equipmentPurchases: 'itemId, slot, purchasedAt',
      avatarAppearance: 'id, updatedAt',
      poemProgress: 'poemId, firstLearnedAt, lastReviewedAt',
      poetryLevelProgress: 'levelId, status, planDate, completedAt',
      poetryReadingRecords: 'id, levelId, poemId, completedAt, [levelId+poemId]'
    })
  }
}

export const db = new KidsLearningDatabase()

export async function getMathSettings(): Promise<MathSettings> {
  const row = await db.appSettings.get('math')
  return {
    ...DEFAULT_MATH_SETTINGS,
    ...(row?.value as Partial<MathSettings> | undefined),
    questionCount: 20
  }
}

export async function getAppSettings(): Promise<AppSettings> {
  const row = await db.appSettings.get('app')
  return { ...DEFAULT_APP_SETTINGS, ...(row?.value as Partial<AppSettings> | undefined) }
}

export async function saveSetting(key: 'math' | 'app', value: MathSettings | AppSettings) {
  await db.appSettings.put({ key, value, updatedAt: Date.now() })
}

export async function clearLearningData() {
  await db.transaction('rw', [db.mathSessions, db.mathAnswers, db.wordProgress, db.poemProgress, db.poetryLevelProgress, db.poetryReadingRecords], async () => {
    await Promise.all([db.mathSessions.clear(), db.mathAnswers.clear(), db.wordProgress.clear(), db.poemProgress.clear(), db.poetryLevelProgress.clear(), db.poetryReadingRecords.clear()])
  })
}

export async function clearAllLocalData() {
  await db.transaction(
    'rw',
    [
      db.mathSessions,
      db.mathAnswers,
      db.wordProgress,
      db.appSettings,
      db.stampRecords,
      db.sudokuSessions,
      db.candyWallet,
      db.candyTransactions,
      db.equipmentPurchases,
      db.avatarAppearance,
      db.poemProgress,
      db.poetryLevelProgress,
      db.poetryReadingRecords
    ],
    async () => {
      await Promise.all([
        db.mathSessions.clear(),
        db.mathAnswers.clear(),
        db.wordProgress.clear(),
        db.appSettings.clear(),
        db.stampRecords.clear(),
        db.sudokuSessions.clear(),
        db.candyWallet.clear(),
        db.candyTransactions.clear(),
        db.equipmentPurchases.clear(),
        db.avatarAppearance.clear(),
        db.poemProgress.clear(),
        db.poetryLevelProgress.clear(),
        db.poetryReadingRecords.clear()
      ])
    }
  )
}

export async function exportLearningData() {
  const [sessions, answers, words, settings, stamps, sudoku, wallet, candy, purchases, appearance, poems, poetryLevels, poetryReadings] = await Promise.all([
    db.mathSessions.toArray(),
    db.mathAnswers.toArray(),
    db.wordProgress.toArray(),
    db.appSettings.toArray(),
    db.stampRecords.toArray(),
    db.sudokuSessions.toArray(),
    db.candyWallet.toArray(),
    db.candyTransactions.toArray(),
    db.equipmentPurchases.toArray(),
    db.avatarAppearance.toArray(),
    db.poemProgress.toArray(),
    db.poetryLevelProgress.toArray(),
    db.poetryReadingRecords.toArray()
  ])
  return {
    exportedAt: new Date().toISOString(),
    appVersion: '1.0.0',
    databaseVersion: 5,
    speechRecognitionSupported: Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
    sessions,
    answers,
    words,
    settings,
    stamps,
    sudoku,
    wallet,
    candy,
    purchases,
    appearance, poems, poetryLevels, poetryReadings
  }
}
