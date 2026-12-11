export type MemoryDifficulty = 'nine-grid'

export interface MemoryCard {
  uid: string
  pairId: string
  emoji: string
  zh: string
  en: string
  /** True for the decorative lucky-star center cell of the 3x3 nine-grid */
  isBonusCenter?: boolean
}

interface MemorySeed {
  pairId: string
  emoji: string
  zh: string
  en: string
}

export const MEMORY_GRID_SIZE = 9
export const MEMORY_PAIR_COUNT = 4

const MEMORY_POOL: MemorySeed[] = [
  { pairId: 'cat', emoji: '🐱', zh: '小猫', en: 'cat' },
  { pairId: 'dog', emoji: '🐶', zh: '小狗', en: 'dog' },
  { pairId: 'rabbit', emoji: '🐰', zh: '小兔', en: 'rabbit' },
  { pairId: 'panda', emoji: '🐼', zh: '熊猫', en: 'panda' },
  { pairId: 'duck', emoji: '🦆', zh: '鸭子', en: 'duck' },
  { pairId: 'frog', emoji: '🐸', zh: '青蛙', en: 'frog' },
  { pairId: 'bear', emoji: '🐻', zh: '小熊', en: 'bear' },
  { pairId: 'fox', emoji: '🦊', zh: '狐狸', en: 'fox' },
  { pairId: 'apple', emoji: '🍎', zh: '苹果', en: 'apple' },
  { pairId: 'banana', emoji: '🍌', zh: '香蕉', en: 'banana' },
  { pairId: 'strawberry', emoji: '🍓', zh: '草莓', en: 'strawberry' },
  { pairId: 'watermelon', emoji: '🍉', zh: '西瓜', en: 'watermelon' },
  { pairId: 'grape', emoji: '🍇', zh: '葡萄', en: 'grape' },
  { pairId: 'peach', emoji: '🍑', zh: '桃子', en: 'peach' },
  { pairId: 'car', emoji: '🚗', zh: '汽车', en: 'car' },
  { pairId: 'plane', emoji: '✈️', zh: '飞机', en: 'plane' },
  { pairId: 'bus', emoji: '🚌', zh: '公交车', en: 'bus' },
  { pairId: 'boat', emoji: '⛵', zh: '小船', en: 'boat' },
  { pairId: 'sun', emoji: '☀️', zh: '太阳', en: 'sun' },
  { pairId: 'moon', emoji: '🌙', zh: '月亮', en: 'moon' },
  { pairId: 'flower', emoji: '🌻', zh: '太阳花', en: 'flower' },
  { pairId: 'cake', emoji: '🎂', zh: '蛋糕', en: 'cake' },
  { pairId: 'whale', emoji: '🐳', zh: '鲸鱼', en: 'whale' },
  { pairId: 'butterfly', emoji: '🦋', zh: '蝴蝶', en: 'butterfly' }
]

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/**
 * Generates a 3x3 nine-grid memory deck (9 cells):
 * 4 matching pairs (8 flip cards) + 1 glowing lucky-star center cell at index 4.
 */
export function generateMemoryDeck(
  _difficulty: MemoryDifficulty = 'nine-grid',
  random: () => number = Math.random
): MemoryCard[] {
  const chosen = shuffle(MEMORY_POOL, random).slice(0, MEMORY_PAIR_COUNT)
  const pairCards = shuffle(
    chosen.flatMap<MemoryCard>((seed) => [
      { ...seed, uid: `${seed.pairId}-a` },
      { ...seed, uid: `${seed.pairId}-b` }
    ]),
    random
  )

  const centerCard: MemoryCard = {
    uid: 'center-lucky-star',
    pairId: '__bonus_center__',
    emoji: '⭐',
    zh: '幸运星',
    en: 'star',
    isBonusCenter: true
  }

  return [...pairCards.slice(0, 4), centerCard, ...pairCards.slice(4)]
}
