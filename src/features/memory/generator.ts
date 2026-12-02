export type MemoryDifficulty = 'easy' | 'normal'

export interface MemoryCard {
  uid: string
  pairId: string
  emoji: string
  zh: string
  en: string
}

interface MemorySeed {
  pairId: string
  emoji: string
  zh: string
  en: string
}

const MEMORY_POOL: MemorySeed[] = [
  { pairId: 'cat', emoji: '🐱', zh: '小猫', en: 'cat' },
  { pairId: 'dog', emoji: '🐶', zh: '小狗', en: 'dog' },
  { pairId: 'rabbit', emoji: '🐰', zh: '小兔', en: 'rabbit' },
  { pairId: 'panda', emoji: '🐼', zh: '熊猫', en: 'panda' },
  { pairId: 'duck', emoji: '🦆', zh: '鸭子', en: 'duck' },
  { pairId: 'frog', emoji: '🐸', zh: '青蛙', en: 'frog' },
  { pairId: 'apple', emoji: '🍎', zh: '苹果', en: 'apple' },
  { pairId: 'banana', emoji: '🍌', zh: '香蕉', en: 'banana' },
  { pairId: 'strawberry', emoji: '🍓', zh: '草莓', en: 'strawberry' },
  { pairId: 'watermelon', emoji: '🍉', zh: '西瓜', en: 'watermelon' },
  { pairId: 'car', emoji: '🚗', zh: '汽车', en: 'car' },
  { pairId: 'plane', emoji: '✈️', zh: '飞机', en: 'plane' },
  { pairId: 'sun', emoji: '☀️', zh: '太阳', en: 'sun' },
  { pairId: 'star', emoji: '⭐', zh: '星星', en: 'star' },
  { pairId: 'flower', emoji: '🌻', zh: '太阳花', en: 'flower' },
  { pairId: 'cake', emoji: '🎂', zh: '蛋糕', en: 'cake' }
]

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function generateMemoryDeck(difficulty: MemoryDifficulty, random: () => number = Math.random): MemoryCard[] {
  const pairCount = difficulty === 'easy' ? 3 : 6
  const chosen = shuffle(MEMORY_POOL, random).slice(0, pairCount)
  const cards: MemoryCard[] = chosen.flatMap((seed) => [
    { ...seed, uid: `${seed.pairId}-a` },
    { ...seed, uid: `${seed.pairId}-b` }
  ])
  return shuffle(cards, random)
}
