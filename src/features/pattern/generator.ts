export type PatternType = 'ABAB' | 'AABB' | 'ABCABC'

export interface PatternToken {
  id: string
  emoji: string
  label: string
  bg: string
}

export interface PatternQuestion {
  type: PatternType
  sequence: PatternToken[]
  expected: PatternToken
  options: PatternToken[]
  prompt: string
}

export const PATTERN_ROUND_SIZE = 6

const TOKEN_GROUPS: PatternToken[][] = [
  [
    { id: 'red', emoji: '🔴', label: '红圆', bg: '#ffe4e8' },
    { id: 'blue', emoji: '🔵', label: '蓝圆', bg: '#dff0ff' },
    { id: 'yellow', emoji: '🟡', label: '黄圆', bg: '#fff5cc' },
    { id: 'green', emoji: '🟢', label: '绿圆', bg: '#dff7e8' }
  ],
  [
    { id: 'apple', emoji: '🍎', label: '苹果', bg: '#ffe6e6' },
    { id: 'banana', emoji: '🍌', label: '香蕉', bg: '#fff6d1' },
    { id: 'grape', emoji: '🍇', label: '葡萄', bg: '#efe4ff' },
    { id: 'watermelon', emoji: '🍉', label: '西瓜', bg: '#e2f7e8' }
  ],
  [
    { id: 'cat', emoji: '🐱', label: '小猫', bg: '#fff0d9' },
    { id: 'dog', emoji: '🐶', label: '小狗', bg: '#f4e6d8' },
    { id: 'rabbit', emoji: '🐰', label: '小兔', bg: '#ffe8f2' },
    { id: 'panda', emoji: '🐼', label: '熊猫', bg: '#eef2f5' }
  ],
  [
    { id: 'star', emoji: '⭐', label: '星星', bg: '#fff5cc' },
    { id: 'moon', emoji: '🌙', label: '月亮', bg: '#e6ebff' },
    { id: 'sun', emoji: '☀️', label: '太阳', bg: '#ffebd6' },
    { id: 'cloud', emoji: '☁️', label: '白云', bg: '#e6f5ff' }
  ],
  [
    { id: 'car', emoji: '🚗', label: '汽车', bg: '#ffe4e6' },
    { id: 'bus', emoji: '🚌', label: '公交', bg: '#fff3cc' },
    { id: 'plane', emoji: '✈️', label: '飞机', bg: '#dff1ff' },
    { id: 'boat', emoji: '⛵', label: '小船', bg: '#e0f7f4' }
  ],
  [
    { id: 'flower', emoji: '🌻', label: '向日葵', bg: '#fff4cc' },
    { id: 'tulip', emoji: '🌷', label: '郁金香', bg: '#ffe6f0' },
    { id: 'leaf', emoji: '🍀', label: '四叶草', bg: '#dff7e4' },
    { id: 'butterfly', emoji: '🦋', label: '小蝴蝶', bg: '#e3f1ff' }
  ]
]

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function makePatternQuestion(type: PatternType, group: PatternToken[], random: () => number): PatternQuestion {
  const [a, b, c] = shuffle(group, random)
  let sequence: PatternToken[]
  let expected: PatternToken

  if (type === 'ABAB') {
    sequence = [a, b, a, b, a]
    expected = b
  } else if (type === 'AABB') {
    sequence = [a, a, b, b, a]
    expected = a
  } else {
    sequence = [a, b, c, a, b]
    expected = c
  }

  return {
    type,
    sequence,
    expected,
    options: shuffle([a, b, c], random),
    prompt: '看看小火车的排列规律，最后一节车厢应该放什么呀？'
  }
}

export function generatePatternRound(random: () => number = Math.random): PatternQuestion[] {
  const groups = shuffle(TOKEN_GROUPS, random)
  const types: PatternType[] = ['ABAB', 'ABAB', 'AABB', 'AABB', 'ABCABC', 'ABCABC']
  return types.map((type, idx) => makePatternQuestion(type, groups[idx % groups.length], random))
}
