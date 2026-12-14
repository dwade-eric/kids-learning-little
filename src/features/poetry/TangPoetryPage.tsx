import { useEffect, useMemo, useRef, useState } from 'react'
import { Award, ChevronLeft, ChevronRight, Lock, Volume2, Check, Gem } from 'lucide-react'
import { getAppSettings } from '../../services/db'
import { speakPoetry } from '../../services/speech'
import { mediaAssetForStamp } from '../../assets/mediaAssets'
import { POETRY_LEVEL_COUNT } from '../../data/poems'
import type { AppSettings, Poem } from '../../types'
import {
  completePoetryItem,
  completePoetryLevel,
  DAILY_LEVEL_LIMIT,
  getCompletedLevelsToday,
  getLevelPlan,
  getLevelProgress,
  isLevelUnlocked,
  readingDurationMs,
  readingItems,
  sortPoetryLevels
} from './poetryService'

const POETRY_LEVEL_IDS = Array.from({ length: POETRY_LEVEL_COUNT }, (_, index) => index + 1)

export default function TangPoetryPage() {
  const [level, setLevel] = useState<number>()
  const [plans, setPlans] = useState<Record<number, [Poem, Poem]>>({})
  const [completed, setCompleted] = useState<Record<number, boolean>>({})
  const [todayCount, setTodayCount] = useState(0)
  const [settings, setSettings] = useState<AppSettings>()
  const [poemIndex, setPoemIndex] = useState(0)
  const [itemIndex, setItemIndex] = useState(0)
  const [reading, setReading] = useState(false)
  const [done, setDone] = useState(false)
  const [message, setMessage] = useState('')
  const [badge, setBadge] = useState<number>()
  const request = useRef(0)

  const refresh = async () => {
    const count = await getCompletedLevelsToday()
    setTodayCount(count)
    const entries = await Promise.all(POETRY_LEVEL_IDS.map(async (id) => {
      const progress = await getLevelProgress(id)
      return [id, progress?.status === 'completed'] as const
    }))
    setCompleted(Object.fromEntries(entries.map(([id, isDone]) => [id, isDone])))
  }

  useEffect(() => {
    void Promise.all([refresh(), getAppSettings().then(setSettings)])
  }, [])

  const poems = level ? plans[level] : undefined
  const poem = poems?.[poemIndex]
  const items = useMemo(() => poem ? readingItems(poem) : [], [poem])
  const item = items[itemIndex]

  const open = async (id: number) => {
    if (!(await isLevelUnlocked(id)) || (todayCount >= DAILY_LEVEL_LIMIT && !completed[id])) return
    request.current += 1
    const plan = await getLevelPlan(id)
    setPlans((current) => ({ ...current, [id]: plan }))
    setLevel(id)
    setPoemIndex(0)
    setItemIndex(0)
    setDone(false)
    setMessage('')
  }

  const read = async () => {
    if (!level || !poem || !item || reading || done) return
    const currentRequest = ++request.current
    setReading(true)
    setMessage('')
    await new Promise<void>((resolve) => window.setTimeout(resolve, readingDurationMs(item.text)))
    if (currentRequest !== request.current) return
    try {
      await completePoetryItem(level, poem, item.itemIndex)
      const isLastItem = itemIndex === items.length - 1
      if (isLastItem && poemIndex === 1) {
        const result = await completePoetryLevel(level, poems!)
        if (result.completed) {
          setCompleted((current) => ({ ...current, [level]: true }))
          setTodayCount((count) => count + (completed[level] ? 0 : 1))
          setMessage(result.stamp?.status === 'claimed' ? '本关完成！获得 1 枚徽章。' : '本关完成！')
          if (result.stamp?.status === 'claimed') setBadge(result.stamp.stampId)
          setDone(false)
        }
      } else if (isLastItem) {
        setPoemIndex((current) => current + 1)
        setItemIndex(0)
        setDone(false)
      } else {
        setItemIndex((current) => current + 1)
        setDone(false)
      }
    } catch {
      setMessage('保存进度失败，请再试一次。')
    } finally {
      if (currentRequest === request.current) setReading(false)
    }
  }

  if (!level) {
    const sortedLevelIds = sortPoetryLevels(POETRY_LEVEL_IDS, completed)
    return (
      <div className="poetry-page">
        <header className="section-heading">
          <div><span className="eyebrow">唐诗三百首</span><h2>选择朗读关卡</h2></div>
          <span className="star-count"><Award size={22} /> 今日 {todayCount}/{DAILY_LEVEL_LIMIT} 关</span>
        </header>
        <div className="level-grid">
          {sortedLevelIds.map((id) => {
            const isDone = Boolean(completed[id])
            const unlocked = id === 1 || Boolean(completed[id - 1])
            const blockedToday = todayCount >= DAILY_LEVEL_LIMIT && !isDone
            const isCurrent = unlocked && !isDone
            return (
              <button
                className={`level-tile ${unlocked && !blockedToday ? '' : 'locked'} ${isCurrent ? 'current' : ''}`}
                key={id}
                disabled={!unlocked || blockedToday}
                onClick={() => void open(id)}
              >
                <span className="level-number">{unlocked && !blockedToday ? id : <Lock size={30} />}</span>
                <span>
                  <strong>第 {id} 关{isCurrent ? ' · 待闯关' : ''}</strong>
                  <small>{isDone ? '已完成' : blockedToday ? '明天再来' : unlocked ? '隔两关复习 · 每首两遍' : '完成上一关解锁'}</small>
                </span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="poetry-page">
      <div className="word-topline">
        <button className="icon-button bordered" onClick={() => setLevel(undefined)} aria-label="返回关卡"><ChevronLeft size={26} /></button>
        <div className="progress-track"><span style={{ width: `${((poemIndex * items.length) + itemIndex + 1) / (items.length * 2) * 100}%` }} /></div>
        <span>{poemIndex + 1}/2 · {itemIndex + 1}/{items.length}</span>
      </div>
      <article className="word-card poetry-card">
        <div className="word-picture" role="img" aria-label="唐诗">🪷</div>
        <div className="word-copy">
          <h2>{item?.text}</h2>
          <p>{item?.itemType === 'title' ? '诗题' : item?.itemType === 'author' ? '作者' : '诗句'}</p>
          <button className="sound-button" onClick={() => item && speakPoetry(item.text, settings?.soundEnabled)}><Volume2 size={30} /> 发声</button>
        </div>
      </article>
      <section className="speaking-panel">
        {message ? <div className="pass-message"><Check size={32} /><strong>{message}</strong></div> : <p>{reading ? `正在朗读，请等待 ${Math.round(readingDurationMs(item?.text ?? '') / 1000)} 秒...` : '先点击发声，再点击朗读'}</p>}
        <button className={`mic-button ${reading ? 'listening' : ''}`} disabled={reading || done} onClick={() => void read()}>
          <Gem size={30} /> {reading ? '朗读中' : done ? '已完成' : '朗读'}
        </button>
      </section>
      <div className="word-navigation">
        <button className="icon-button bordered" disabled={poemIndex === 0 && itemIndex === 0} onClick={() => { setDone(false); if (itemIndex > 0) setItemIndex((i) => i - 1); else { setPoemIndex((i) => i - 1); setItemIndex(items.length - 1) } }} aria-label="上一个内容"><ChevronLeft size={28} /></button>
        <button className="button primary" disabled={!done} onClick={() => { setDone(false); if (itemIndex < items.length - 1) setItemIndex((i) => i + 1); else if (poemIndex === 0) { setPoemIndex(1); setItemIndex(0) } else setLevel(undefined) }}>下一个 <ChevronRight size={22} /></button>
      </div>
      {badge && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="poetry-badge-title">
          <div className="modal poetry-badge-modal">
            <span className="stamp-avatar-frame result-frame">
              <img src={mediaAssetForStamp(badge)} alt={`获得第 ${badge} 号徽章`} />
            </span>
            <h2 id="poetry-badge-title">恭喜获得徽章！</h2>
            <p>太棒了，你完成了第 {level} 关唐诗朗读。</p>
            <button className="button primary" onClick={() => {
              setBadge(undefined)
              setLevel(undefined)
              void refresh()
            }}>确认</button>
          </div>
        </div>
      )}
    </div>
  )
}
