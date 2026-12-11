import { afterEach, describe, expect, it } from 'vitest'
import {
  matchesWord,
  MEMORY_ENGLISH_RATE,
  normalizeTranscript,
  selectMandarinVoice,
  speakBilingual
} from '../src/services/speech'
import type { WordEntry } from '../src/types'

const entry: WordEntry = {
  id: 'test',
  levelId: 1,
  word: 'apple',
  aliases: ['an apple'],
  emoji: '',
  imageAlt: ''
}

describe('speech matching', () => {
  it('normalizes case, punctuation, and whitespace', () => {
    expect(normalizeTranscript('  Apple!  ')).toBe('apple')
    expect(normalizeTranscript('an   apple.')).toBe('an apple')
  })

  it('matches the target word and configured aliases', () => {
    expect(matchesWord(entry, 'APPLE')).toBe(true)
    expect(matchesWord(entry, 'An apple.')).toBe(true)
    expect(matchesWord(entry, 'orange')).toBe(false)
  })

  it('selects a mainland Mandarin voice instead of Cantonese', () => {
    const voices = [
      { lang: 'zh-HK', name: 'Cantonese' },
      { lang: 'zh-CN', name: '普通话' }
    ] as SpeechSynthesisVoice[]
    expect(selectMandarinVoice(voices)?.lang).toBe('zh-CN')
  })

  describe('speakBilingual order and English speed', () => {
    const originalWindow = (globalThis as { window?: unknown }).window
    const originalUtterance = (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance

    afterEach(() => {
      if (originalWindow === undefined) delete (globalThis as { window?: unknown }).window
      else (globalThis as { window?: unknown }).window = originalWindow
      if (originalUtterance === undefined) delete (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance
      else (globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance = originalUtterance
    })

    it('speaks English first at 0.7x rate, then Chinese second', () => {
      const spoken: Array<{ text: string; lang: string; rate: number }> = []
      class FakeUtterance {
        text: string
        lang = ''
        rate = 1
        voice: unknown = null
        constructor(text: string) {
          this.text = text
        }
      }
      ;(globalThis as { SpeechSynthesisUtterance?: unknown }).SpeechSynthesisUtterance = FakeUtterance
      ;(globalThis as { window?: unknown }).window = {
        speechSynthesis: {
          cancel: () => {},
          getVoices: () => [{ lang: 'zh-CN', name: '普通话' }],
          speak: (u: FakeUtterance) => spoken.push({ text: u.text, lang: u.lang, rate: u.rate })
        }
      }

      speakBilingual('小猫', 'cat', true)
      expect(MEMORY_ENGLISH_RATE).toBe(0.7)
      expect(spoken).toHaveLength(2)
      expect(spoken[0]).toEqual({ text: 'cat', lang: 'en-US', rate: 0.7 })
      expect(spoken[1]).toEqual({ text: '小猫', lang: 'zh-CN', rate: 0.85 })
    })
  })
})
