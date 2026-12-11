import type { WordEntry } from '../types'

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  interface SpeechRecognitionEvent extends Event {
    results: { [index: number]: { [index: number]: { transcript: string } } }
  }
  interface SpeechRecognitionErrorEvent extends Event {
    error: string
  }
  interface SpeechRecognitionInstance extends EventTarget {
    lang: string
    interimResults: boolean
    maxAlternatives: number
    onresult: ((event: SpeechRecognitionEvent) => void) | null
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
    onend: (() => void) | null
    start(): void
    abort(): void
  }
  interface SpeechRecognitionConstructor {
    new (): SpeechRecognitionInstance
  }
}

export function normalizeTranscript(value: string) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').trim().replace(/\s+/g, ' ')
}

export function matchesWord(entry: WordEntry, transcript: string) {
  const normalized = normalizeTranscript(transcript)
  return [entry.word, ...entry.aliases].some((candidate) => normalizeTranscript(candidate) === normalized)
}

export function recognitionSupported() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
}

export function speakWord(entry: WordEntry, enabled = true) {
  if (!enabled || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(entry.word)
  utterance.lang = 'en-US'
  utterance.rate = 0.5
  window.speechSynthesis.speak(utterance)
}

export function speakPoetry(text: string, enabled = true) {
  speakChinese(text, enabled, 0.5)
}

export function speakChinese(text: string, enabled = true, rate = 0.82) {
  if (!enabled || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'zh-CN'
  utterance.rate = rate
  const mandarinVoice = selectMandarinVoice(window.speechSynthesis.getVoices())
  if (mandarinVoice) utterance.voice = mandarinVoice
  window.speechSynthesis.speak(utterance)
}

export const MEMORY_ENGLISH_RATE = 0.7

export function speakBilingual(zh: string, en: string, enabled = true) {
  if (!enabled || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()

  const enUtterance = new SpeechSynthesisUtterance(en)
  enUtterance.lang = 'en-US'
  enUtterance.rate = MEMORY_ENGLISH_RATE

  const zhUtterance = new SpeechSynthesisUtterance(zh)
  zhUtterance.lang = 'zh-CN'
  zhUtterance.rate = 0.85
  const mandarinVoice = selectMandarinVoice(window.speechSynthesis.getVoices())
  if (mandarinVoice) zhUtterance.voice = mandarinVoice

  // 先读英文（0.7倍慢速），再读中文
  window.speechSynthesis.speak(enUtterance)
  window.speechSynthesis.speak(zhUtterance)
}

export function selectMandarinVoice(voices: SpeechSynthesisVoice[]) {
  const isCantonese = (voice: SpeechSynthesisVoice) => {
    const identity = `${voice.lang} ${voice.name}`.toLowerCase()
    return /zh[-_](hk|mo)|yue|cantonese|粤语|廣東話|广东话/.test(identity)
  }
  const candidates = voices.filter((voice) => (
    /^(zh[-_](cn|hans)|cmn)/i.test(voice.lang) && !isCantonese(voice)
  ))
  return candidates.find((voice) => /^zh[-_]cn$/i.test(voice.lang))
    ?? candidates.find((voice) => /mandarin|普通话|普通話|国语|國語/i.test(voice.name))
    ?? candidates[0]
}

export function recognizeWord(): Promise<string> {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Recognition) return Promise.reject(new Error('unsupported'))
  return new Promise((resolve, reject) => {
    const recognition = new Recognition()
    let settled = false
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 3
    recognition.onresult = (event) => {
      settled = true
      resolve(event.results[0][0].transcript)
    }
    recognition.onerror = (event) => {
      settled = true
      reject(new Error(event.error))
    }
    recognition.onend = () => {
      if (!settled) reject(new Error('no-speech'))
    }
    recognition.start()
  })
}
