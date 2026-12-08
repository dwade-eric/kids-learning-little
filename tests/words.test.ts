import { describe, expect, it } from 'vitest'
import {
  LEVELS,
  RANDOM_ROUND_SIZE,
  WORDS,
  drawRandomWords,
  newWordsForLevel,
  reviewWordsForLevel,
  wordsForLevel
} from '../src/data/words'

describe('English word catalog', () => {
  it('schedules three hundred unique words across fifty ten-word levels', () => {
    expect(LEVELS).toHaveLength(50)
    expect(WORDS).toHaveLength(300)
    expect(new Set(WORDS.map((word) => word.id)).size).toBe(300)
    expect(new Set(WORDS.map((word) => word.word)).size).toBe(300)

    const displayedIds = new Set<string>()
    LEVELS.forEach((level) => {
      const levelWords = wordsForLevel(level)
      levelWords.forEach((word) => displayedIds.add(word.id))
      expect(levelWords).toHaveLength(10)
      expect(new Set(levelWords.map((word) => word.id)).size).toBe(10)
      expect(newWordsForLevel(level)).toHaveLength(level % 2 === 1 ? 10 : 2)
      expect(reviewWordsForLevel(level)).toHaveLength(level % 2 === 0 ? 8 : 0)
      expect(reviewWordsForLevel(level).every((word) => word.levelId < level)).toBe(true)
    })

    expect(displayedIds).toEqual(new Set(WORDS.map((word) => word.id)))
    expect(WORDS.filter((word) => word.levelId <= 50)).toHaveLength(300)
  })

  it('keeps an order stable within a cycle and reshuffles after its boundary', () => {
    const firstCycle = new Date(2026, 7, 7, 12).getTime()
    const sameCycle = new Date(2026, 7, 8, 12).getTime()
    const nextCycle = new Date(2026, 7, 9, 12).getTime()
    const ids = (timestamp: number) => wordsForLevel(10, timestamp).map((word) => word.id)

    expect(ids(sameCycle)).toEqual(ids(firstCycle))
    expect(ids(nextCycle)).not.toEqual(ids(firstCycle))
    expect(new Set(ids(nextCycle))).toEqual(new Set(ids(firstCycle)))
  })

  it('draws 10 unique random Grade 1-2 words and avoids excluded ids for consecutive rounds', () => {
    const round1 = drawRandomWords()
    expect(round1).toHaveLength(RANDOM_ROUND_SIZE)
    expect(new Set(round1.map((w) => w.id)).size).toBe(10)

    const exclude = new Set(round1.map((w) => w.id))
    const round2 = drawRandomWords(10, exclude)
    expect(round2).toHaveLength(10)
    expect(new Set(round2.map((w) => w.id)).size).toBe(10)
    expect(round2.every((w) => !exclude.has(w.id))).toBe(true)
  })
})
