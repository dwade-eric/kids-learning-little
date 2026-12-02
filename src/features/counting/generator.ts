export type CountingMode = 'mixed' | 'count' | 'compare' | 'add'

export interface CountItemTheme {
  emoji: string
  name: string
  measure: string
}

export interface CountQuestion {
  kind: 'count'
  theme: CountItemTheme
  count: number
  options: number[]
  prompt: string
}

export interface CompareQuestion {
  kind: 'compare'
  theme: CountItemTheme
  leftCount: number
  rightCount: number
  expectedSide: 'left' | 'right'
  prompt: string
}

export interface PictureAddQuestion {
  kind: 'add'
  theme: CountItemTheme
  leftCount: number
  rightCount: number
  expected: number
  options: number[]
  prompt: string
}

export type CountingQuestion = CountQuestion | CompareQuestion | PictureAddQuestion

export const COUNTING_ROUND_SIZE = 6

const THEMES: CountItemTheme[] = [
  { emoji: '🍎', name: '苹果', measure: '个' },
  { emoji: '🍓', name: '草莓', measure: '颗' },
  { emoji: '🦆', name: '小鸭子', measure: '只' },
  { emoji: '🐱', name: '小猫咪', measure: '只' },
  { emoji: '🐶', name: '小狗狗', measure: '只' },
  { emoji: '⭐', name: '小星星', measure: '颗' },
  { emoji: '🌻', name: '向日葵', measure: '朵' },
  { emoji: '🚗', name: '小汽车', measure: '辆' },
  { emoji: '🐰', name: '小兔子', measure: '只' },
  { emoji: '🎈', name: '小气球', measure: '个' }
]

function randInt(min: number, max: number, random: () => number) {
  return min + Math.floor(random() * (max - min + 1))
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function buildNumberOptions(expected: number, min: number, max: number, random: () => number): number[] {
  const set = new Set<number>([expected])
  const nearby = shuffle([expected - 2, expected - 1, expected + 1, expected + 2].filter((n) => n >= min && n <= max), random)
  for (const n of nearby) {
    if (set.size >= 3) break
    set.add(n)
  }
  while (set.size < 3) {
    set.add(randInt(min, max, random))
  }
  return shuffle([...set], random)
}

function makeCountQuestion(theme: CountItemTheme, random: () => number): CountQuestion {
  const count = randInt(2, 10, random)
  return {
    kind: 'count',
    theme,
    count,
    options: buildNumberOptions(count, 1, 10, random),
    prompt: `数一数，一共有几${theme.measure}${theme.name}？`
  }
}

function makeCompareQuestion(theme: CountItemTheme, random: () => number): CompareQuestion {
  let leftCount = randInt(1, 8, random)
  let rightCount = randInt(1, 8, random)
  while (leftCount === rightCount) {
    rightCount = randInt(1, 8, random)
  }
  return {
    kind: 'compare',
    theme,
    leftCount,
    rightCount,
    expectedSide: leftCount > rightCount ? 'left' : 'right',
    prompt: `看一看，哪一边的${theme.name}更多呀？`
  }
}

function makePictureAddQuestion(theme: CountItemTheme, random: () => number): PictureAddQuestion {
  const leftCount = randInt(1, 5, random)
  const rightCount = randInt(1, Math.min(5, 10 - leftCount), random)
  const expected = leftCount + rightCount
  return {
    kind: 'add',
    theme,
    leftCount,
    rightCount,
    expected,
    options: buildNumberOptions(expected, 2, 10, random),
    prompt: `算一算，${leftCount}${theme.measure}${theme.name}加上${rightCount}${theme.measure}${theme.name}，一共是几${theme.measure}？`
  }
}

export function generateCountingRound(mode: CountingMode = 'mixed', random: () => number = Math.random): CountingQuestion[] {
  const themes = shuffle(THEMES, random)
  const kinds: ('count' | 'compare' | 'add')[] =
    mode === 'mixed'
      ? ['count', 'count', 'compare', 'compare', 'add', 'add']
      : Array.from({ length: COUNTING_ROUND_SIZE }, () => mode)

  return kinds.map((kind, idx) => {
    const theme = themes[idx % themes.length]
    if (kind === 'count') return makeCountQuestion(theme, random)
    if (kind === 'compare') return makeCompareQuestion(theme, random)
    return makePictureAddQuestion(theme, random)
  })
}
