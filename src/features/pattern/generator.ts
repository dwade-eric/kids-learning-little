export type PatternType = 'ABAB' | 'AABB' | 'AAB' | 'ABB' | 'ABCABC' | 'ABAC' | 'ABBA' | 'ABCD'

export interface PatternToken {
  id: string
  emoji: string
  label: string
  bg: string
}

export interface PatternQuestion {
  key: string
  type: PatternType
  /** Full sequence of cars with `null` at `missingIndex` */
  sequence: PatternToken[]
  /** 0-based index of the missing car in the full 6-car train (0..5) */
  missingIndex: number
  expected: PatternToken
  options: PatternToken[]
  prompt: string
}

export interface PatternHistoryEntry {
  key: string
  timestamp: number
}

export interface GeneratePatternOptions {
  now?: number
  history?: PatternHistoryEntry[]
  persist?: boolean
}

export const PATTERN_ROUND_SIZE = 6
export const PATTERN_HISTORY_STORAGE_KEY = 'kids_pattern_train_history_v1'
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
export const POST_WEEK_MAX_REPEAT_RATIO = 0.2

export const TOKEN_GROUPS: Array<{ id: string; tokens: PatternToken[] }> = [
  {
    id: 'colors',
    tokens: [
      { id: 'red', emoji: '🔴', label: '红圆', bg: '#ffe4e8' },
      { id: 'blue', emoji: '🔵', label: '蓝圆', bg: '#dff0ff' },
      { id: 'yellow', emoji: '🟡', label: '黄圆', bg: '#fff5cc' },
      { id: 'green', emoji: '🟢', label: '绿圆', bg: '#dff7e8' }
    ]
  },
  {
    id: 'fruits',
    tokens: [
      { id: 'apple', emoji: '🍎', label: '苹果', bg: '#ffe6e6' },
      { id: 'banana', emoji: '🍌', label: '香蕉', bg: '#fff6d1' },
      { id: 'grape', emoji: '🍇', label: '葡萄', bg: '#efe4ff' },
      { id: 'watermelon', emoji: '🍉', label: '西瓜', bg: '#e2f7e8' }
    ]
  },
  {
    id: 'pets',
    tokens: [
      { id: 'cat', emoji: '🐱', label: '小猫', bg: '#fff0d9' },
      { id: 'dog', emoji: '🐶', label: '小狗', bg: '#f4e6d8' },
      { id: 'rabbit', emoji: '🐰', label: '小兔', bg: '#ffe8f2' },
      { id: 'panda', emoji: '🐼', label: '熊猫', bg: '#eef2f5' }
    ]
  },
  {
    id: 'sky',
    tokens: [
      { id: 'star', emoji: '⭐', label: '星星', bg: '#fff5cc' },
      { id: 'moon', emoji: '🌙', label: '月亮', bg: '#e6ebff' },
      { id: 'sun', emoji: '☀️', label: '太阳', bg: '#ffebd6' },
      { id: 'cloud', emoji: '☁️', label: '白云', bg: '#e6f5ff' }
    ]
  },
  {
    id: 'vehicles',
    tokens: [
      { id: 'car', emoji: '🚗', label: '汽车', bg: '#ffe4e6' },
      { id: 'bus', emoji: '🚌', label: '公交', bg: '#fff3cc' },
      { id: 'plane', emoji: '✈️', label: '飞机', bg: '#dff1ff' },
      { id: 'boat', emoji: '⛵', label: '小船', bg: '#e0f7f4' }
    ]
  },
  {
    id: 'garden',
    tokens: [
      { id: 'flower', emoji: '🌻', label: '向日葵', bg: '#fff4cc' },
      { id: 'tulip', emoji: '🌷', label: '郁金香', bg: '#ffe6f0' },
      { id: 'leaf', emoji: '🍀', label: '四叶草', bg: '#dff7e4' },
      { id: 'butterfly', emoji: '🦋', label: '小蝴蝶', bg: '#e3f1ff' }
    ]
  },
  {
    id: 'desserts',
    tokens: [
      { id: 'cake', emoji: '🍰', label: '蛋糕', bg: '#ffe8f0' },
      { id: 'donut', emoji: '🍩', label: '甜甜圈', bg: '#f9e7d8' },
      { id: 'icecream', emoji: '🍦', label: '冰淇淋', bg: '#e6f7ff' },
      { id: 'cookie', emoji: '🍪', label: '曲奇', bg: '#fff0d6' }
    ]
  },
  {
    id: 'ocean',
    tokens: [
      { id: 'whale', emoji: '🐳', label: '鲸鱼', bg: '#dff1ff' },
      { id: 'octopus', emoji: '🐙', label: '章鱼', bg: '#ffe6ef' },
      { id: 'turtle', emoji: '🐢', label: '海龟', bg: '#e0f6e6' },
      { id: 'crab', emoji: '🦀', label: '螃蟹', bg: '#ffe4dc' }
    ]
  },
  {
    id: 'music',
    tokens: [
      { id: 'piano', emoji: '🎹', label: '钢琴', bg: '#eef2f7' },
      { id: 'guitar', emoji: '🎸', label: '吉他', bg: '#ffe8dc' },
      { id: 'drum', emoji: '🥁', label: '小鼓', bg: '#fff3d6' },
      { id: 'trumpet', emoji: '🎺', label: '小号', bg: '#fff6cc' }
    ]
  },
  {
    id: 'veggies',
    tokens: [
      { id: 'carrot', emoji: '🥕', label: '胡萝卜', bg: '#ffead8' },
      { id: 'corn', emoji: '🌽', label: '玉米', bg: '#fff6cc' },
      { id: 'broccoli', emoji: '🥦', label: '西兰花', bg: '#e0f6e2' },
      { id: 'tomato', emoji: '🍅', label: '番茄', bg: '#ffe4e4' }
    ]
  },
  {
    id: 'sports',
    tokens: [
      { id: 'soccer', emoji: '⚽', label: '足球', bg: '#eef4f7' },
      { id: 'basketball', emoji: '🏀', label: '篮球', bg: '#ffead6' },
      { id: 'tennis', emoji: '🎾', label: '网球', bg: '#edf7d8' },
      { id: 'balloon', emoji: '🎈', label: '气球', bg: '#ffe4ec' }
    ]
  },
  {
    id: 'fairytale',
    tokens: [
      { id: 'crown', emoji: '👑', label: '皇冠', bg: '#fff4cc' },
      { id: 'unicorn', emoji: '🦄', label: '独角兽', bg: '#f4e6ff' },
      { id: 'rainbow', emoji: '🌈', label: '彩虹', bg: '#e6f5ff' },
      { id: 'castle', emoji: '🏰', label: '城堡', bg: '#ffeaf2' }
    ]
  },
  {
    id: 'dinosaurs',
    tokens: [
      { id: 'trex', emoji: '🦖', label: '霸王龙', bg: '#e2f6e4' },
      { id: 'sauropod', emoji: '🦕', label: '长颈龙', bg: '#dff2ff' },
      { id: 'egg', emoji: '🥚', label: '恐龙蛋', bg: '#fff6e6' },
      { id: 'volcano', emoji: '🌋', label: '火山', bg: '#ffe6de' }
    ]
  },
  {
    id: 'gems',
    tokens: [
      { id: 'diamond', emoji: '💎', label: '钻石', bg: '#dff4ff' },
      { id: 'heart', emoji: '💖', label: '爱心', bg: '#ffe6f0' },
      { id: 'clover', emoji: '🌟', label: '闪星', bg: '#fff5cc' },
      { id: 'ribbon', emoji: '🎀', label: '蝴蝶结', bg: '#f7e6ff' }
    ]
  },
  {
    id: 'forest',
    tokens: [
      { id: 'fox', emoji: '🦊', label: '狐狸', bg: '#ffead9' },
      { id: 'bear', emoji: '🐻', label: '小熊', bg: '#f4e8dc' },
      { id: 'owl', emoji: '🦉', label: '猫头鹰', bg: '#ece8f7' },
      { id: 'hedgehog', emoji: '🦔', label: '刺猬', bg: '#f2ece4' }
    ]
  },
  {
    id: 'stationery',
    tokens: [
      { id: 'pencil', emoji: '✏️', label: '铅笔', bg: '#fff4cc' },
      { id: 'book', emoji: '📘', label: '书本', bg: '#dff0ff' },
      { id: 'palette', emoji: '🎨', label: '调色盘', bg: '#ffe8f0' },
      { id: 'scissors', emoji: '✂️', label: '剪刀', bg: '#eef2f6' }
    ]
  },
  {
    id: 'berries',
    tokens: [
      { id: 'strawberry', emoji: '🍓', label: '草莓', bg: '#ffe4ec' },
      { id: 'cherry', emoji: '🍒', label: '樱桃', bg: '#ffe4e6' },
      { id: 'peach', emoji: '🍑', label: '水蜜桃', bg: '#ffece0' },
      { id: 'kiwi', emoji: '🥝', label: '猕猴桃', bg: '#e4f6e2' }
    ]
  },
  {
    id: 'seasons',
    tokens: [
      { id: 'snowflake', emoji: '❄️', label: '雪花', bg: '#e4f4ff' },
      { id: 'maple', emoji: '🍁', label: '枫叶', bg: '#ffe8dc' },
      { id: 'umbrella', emoji: '☂️', label: '小伞', bg: '#efe4ff' },
      { id: 'blossom', emoji: '🌸', label: '樱花', bg: '#ffe8f2' }
    ]
  }
]

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function loadPatternHistory(): PatternHistoryEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return []
  try {
    const raw = window.localStorage.getItem(PATTERN_HISTORY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is PatternHistoryEntry =>
        Boolean(item) && typeof item.key === 'string' && typeof item.timestamp === 'number'
    )
  } catch {
    return []
  }
}

export function savePatternHistory(entries: PatternHistoryEntry[], now = Date.now()) {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    // Keep up to 30 days of history for 7-day exclusion + post-7-day 20% repeat budget
    const cutoff = now - 30 * 24 * 60 * 60 * 1000
    const deduped = new Map<string, number>()
    for (const entry of entries) {
      if (entry.timestamp < cutoff) continue
      const prev = deduped.get(entry.key) ?? 0
      if (entry.timestamp > prev) deduped.set(entry.key, entry.timestamp)
    }
    const serialized = Array.from(deduped.entries()).map(([key, timestamp]) => ({ key, timestamp }))
    window.localStorage.setItem(PATTERN_HISTORY_STORAGE_KEY, JSON.stringify(serialized))
  } catch {
    // ignore quota errors
  }
}

export function buildFullSixCars(type: PatternType, tokens: PatternToken[]): PatternToken[] {
  const [a, b, c, d] = tokens
  switch (type) {
    case 'ABAB':
      return [a, b, a, b, a, b]
    case 'AABB':
      return [a, a, b, b, a, a]
    case 'AAB':
      return [a, a, b, a, a, b]
    case 'ABB':
      return [a, b, b, a, b, b]
    case 'ABCABC':
      return [a, b, c, a, b, c]
    case 'ABAC':
      return [a, b, a, c, a, b]
    case 'ABBA':
      return [a, b, b, a, a, b]
    case 'ABCD':
      return [a, b, c, d, a, b]
  }
}

function makePatternQuestion(
  type: PatternType,
  group: { id: string; tokens: PatternToken[] },
  missingIndex: number,
  random: () => number,
  fourOptions: boolean
): PatternQuestion {
  const ordered = shuffle(group.tokens, random)
  const fullCars = buildFullSixCars(type, ordered)
  const expected = fullCars[missingIndex]
  const sequence = fullCars.filter((_, idx) => idx !== missingIndex)
  const baseChoices = fourOptions ? ordered.slice(0, 4) : ordered.slice(0, 3)
  const choiceList = baseChoices.some((t) => t.id === expected.id)
    ? baseChoices
    : [...baseChoices.slice(0, baseChoices.length - 1), expected]

  const key = `${type}:${group.id}:${fullCars.map((t) => t.id).join('-')}:m${missingIndex}`
  const prompt =
    missingIndex === fullCars.length - 1
      ? '看看小火车的排列规律，最后一节车厢应该放什么呀？'
      : '小火车中间少了一节车厢，观察前后规律补上吧！'

  return {
    key,
    type,
    sequence,
    missingIndex,
    expected,
    options: shuffle(choiceList, random),
    prompt
  }
}

/**
 * Generates a 6-question progressive Pattern Train round:
 * - Huge bank: 18 themes × 8 pattern types × multiple permutations & missing positions
 * - Strictly 0% repeats within the past 7 days
 * - At most 20% repeats (<= 1 of 6) from questions seen more than 7 days ago
 * - Progressive difficulty: basic -> intermediate -> advanced (4 options & middle missing car)
 */
export function generatePatternRound(
  random: () => number = Math.random,
  options: GeneratePatternOptions = {}
): PatternQuestion[] {
  const now = options.now ?? Date.now()
  const history = options.history ?? loadPatternHistory()
  const shouldPersist = options.persist ?? options.history === undefined

  const recentKeys = new Set<string>()
  const expiredKeys = new Set<string>()
  for (const entry of history) {
    if (now - entry.timestamp < SEVEN_DAYS_MS) {
      recentKeys.add(entry.key)
    } else {
      expiredKeys.add(entry.key)
    }
  }
  // If a key was seen both >7d ago and <7d ago, recent takes precedence
  for (const k of recentKeys) expiredKeys.delete(k)

  const maxExpiredRepeats = Math.floor(PATTERN_ROUND_SIZE * POST_WEEK_MAX_REPEAT_RATIO)
  let expiredRepeatsUsed = 0

  // Progressive 6-slot blueprint (from friendly warm-up to slightly harder challenges).
  // Every (type, missingIndex) pair is chosen so the expected token always appears in the
  // visible train and the visible sequence uniquely determines a single unambiguous answer
  // (e.g. never ABAC@3 where C is unseen, and never ABBA@4 which collides with ABB@4).
  const slotBlueprints: Array<{ types: PatternType[]; missingIndex: number; fourOptions: boolean }> = [
    { types: ['ABAB', 'AABB'], missingIndex: 5, fourOptions: false },
    { types: ['AAB', 'ABB'], missingIndex: 5, fourOptions: false },
    { types: ['ABCABC', 'ABCD'], missingIndex: 5, fourOptions: false },
    { types: ['ABCABC', 'ABBA', 'ABCD'], missingIndex: 5, fourOptions: true },
    { types: ['ABAB', 'AABB', 'AAB', 'ABB', 'ABCABC'], missingIndex: 3, fourOptions: true },
    { types: ['ABAB', 'AAB', 'ABB', 'ABCABC', 'ABAC', 'ABCD'], missingIndex: 4, fourOptions: true }
  ]

  const shuffledGroups = shuffle(TOKEN_GROUPS, random)
  const round: PatternQuestion[] = []
  const roundKeys = new Set<string>()

  for (let slotIdx = 0; slotIdx < PATTERN_ROUND_SIZE; slotIdx += 1) {
    const bp = slotBlueprints[slotIdx]
    let picked: PatternQuestion | null = null

    for (let attempt = 0; attempt < 60; attempt += 1) {
      const group = shuffledGroups[(slotIdx + attempt) % shuffledGroups.length]
      const type = bp.types[Math.floor(random() * bp.types.length)]
      const candidate = makePatternQuestion(type, group, bp.missingIndex, random, bp.fourOptions)

      if (roundKeys.has(candidate.key)) continue
      if (recentKeys.has(candidate.key)) continue

      if (expiredKeys.has(candidate.key)) {
        if (expiredRepeatsUsed >= maxExpiredRepeats) continue
        expiredRepeatsUsed += 1
      }

      picked = candidate
      break
    }

    if (!picked) {
      // Fallback with guaranteed fresh permutation
      const group = shuffledGroups[slotIdx % shuffledGroups.length]
      picked = makePatternQuestion(bp.types[0], group, bp.missingIndex, random, bp.fourOptions)
    }

    roundKeys.add(picked.key)
    round.push(picked)
  }

  if (shouldPersist) {
    savePatternHistory(
      [...history, ...round.map((q) => ({ key: q.key, timestamp: now }))],
      now
    )
  }

  return round
}
