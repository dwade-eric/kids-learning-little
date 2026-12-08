import { useCallback, useEffect, useRef, useState } from 'react'
import { Candy, Check, ChevronLeft, ChevronRight, Mic, RotateCcw, Star, Volume2 } from 'lucide-react'
import { db, getAppSettings } from '../../services/db'
import { RANDOM_ROUND_SIZE, drawRandomWords } from '../../data/words'
import { speakWord } from '../../services/speech'
import { mediaAssetForStamp } from '../../assets/mediaAssets'
import type { AppSettings, StampReward, WordEntry, WordProgress } from '../../types'
import { collectReading, completeWordReading, getTodayWordRewardStats } from './readingService'

export default function WordsPage() {
  const [progress, setProgress] = useState<WordProgress[]>([])
  const [roundWords, setRoundWords] = useState<WordEntry[]>([])
  const [roundPassedIds, setRoundPassedIds] = useState<Set<string>>(new Set())
  const [roundCandies, setRoundCandies] = useState(0)
  const [roundFinished, setRoundFinished] = useState(false)
  const [todayRewardedCount, setTodayRewardedCount] = useState(0)
  const [wordIndex, setWordIndex] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [status, setStatus] = useState<'idle' | 'listening' | 'retry' | 'passed' | 'network'>('idle')
  const [settings, setSettings] = useState<AppSettings>()
  const [stampReward, setStampReward] = useState<StampReward>()
  const [candyEarned, setCandyEarned] = useState(0)
  const [dailyRewardExhausted, setDailyRewardExhausted] = useState(false)
  const [stampLimitReached, setStampLimitReached] = useState(false)
  const [loading, setLoading] = useState(true)
  const readingRequest = useRef(0)

  const refreshProgress = () => db.wordProgress.toArray().then(setProgress)

  const resetReadingSession = useCallback(() => {
    readingRequest.current += 1
    setAttempts(0)
    setStatus('idle')
    setStampReward(undefined)
    setCandyEarned(0)
    setDailyRewardExhausted(false)
    setStampLimitReached(false)
  }, [])

  const startNewRound = useCallback(async () => {
    resetReadingSession()
    const stats = await getTodayWordRewardStats()
    setTodayRewardedCount(stats.rewardedCount)
    setRoundWords(drawRandomWords(RANDOM_ROUND_SIZE, stats.rewardedWordIds))
    setRoundPassedIds(new Set())
    setRoundCandies(0)
    setRoundFinished(false)
    setWordIndex(0)
  }, [resetReadingSession])

  useEffect(() => {
    void Promise.all([
      refreshProgress(),
      getAppSettings().then(setSettings),
      startNewRound()
    ]).finally(() => setLoading(false))
  }, [startNewRound])

  const entry = roundWords[wordIndex]

  const play = () => entry && speakWord(entry, settings?.soundEnabled)

  const listen = async () => {
    if (!entry || status === 'listening') return
    const request = readingRequest.current + 1
    readingRequest.current = request
    const readingEntry = entry
    setStatus('listening')
    try {
      await collectReading()
      if (request !== readingRequest.current) return
      const result = await completeWordReading(readingEntry, attempts)
      if (request !== readingRequest.current) return
      const earned = result.candyGranted ? result.candy.amount : 0
      setStampReward(result.stamp)
      setCandyEarned(earned)
      setDailyRewardExhausted(result.dailyRewardExhausted)
      setStampLimitReached(result.stampLimitReached)
      if (earned > 0) {
        setRoundCandies((prev) => prev + earned)
        setTodayRewardedCount((prev) => prev + earned)
      }
      setRoundPassedIds((prev) => {
        const next = new Set(prev)
        next.add(readingEntry.id)
        return next
      })
      if (result.newlyMastered) await refreshProgress()
      if (request === readingRequest.current) setStatus('passed')
    } catch {
      if (request === readingRequest.current) setStatus('retry')
    }
  }

  const move = (direction: 1 | -1) => {
    resetReadingSession()
    setWordIndex((current) => Math.min(roundWords.length - 1, Math.max(0, current + direction)))
  }

  if (loading || !entry) {
    return <div className="center-page">正在随机抽取 1–2 年级英语单词...</div>
  }

  if (roundFinished) {
    return (
      <div className="result-page">
        <span className="eyebrow">单词跟读完成</span>
        <div className="sudoku-success">✓</div>
        <h2>太棒了！完成本轮 {roundWords.length} 个单词</h2>
        <p>已累计点亮 {progress.length} 颗单词星 · 今日奖励 {Math.min(todayRewardedCount, 20)} / 20 颗糖果（每天前 2 轮可获糖果）</p>
        <div className="sudoku-rewards">
          {roundCandies > 0 ? (
            <span><Candy size={25} /> 本轮获得 {roundCandies} 颗糖果</span>
          ) : (
            <strong className="reward-limit-message">今日前两轮糖果奖励已领完，继续跟读也能练口语哦！</strong>
          )}
        </div>
        <div className="result-actions">
          <button className="button primary" onClick={() => void startNewRound()}>
            <RotateCcw size={20} /> 再来一轮（随机 {RANDOM_ROUND_SIZE} 词）
          </button>
          <a className="button secondary" href="/#/">回到首页</a>
        </div>
      </div>
    )
  }

  const canProceed = status === 'passed' || roundPassedIds.has(entry.id)

  return (
    <div className="word-learning">
      <div className="word-topline">
        <a className="icon-button bordered" href="/#/" aria-label="返回首页">
          <ChevronLeft size={26} />
        </a>
        <div className="progress-track"><span style={{ width: `${(wordIndex + 1) / roundWords.length * 100}%` }} /></div>
        <span>{wordIndex + 1}/{roundWords.length}</span>
        <div className="star-count" title="累计点亮单词星"><Star size={20} fill="currentColor" /> {progress.length}</div>
      </div>

      <article className="word-card">
        <div className="word-picture" role="img" aria-label={entry.imageAlt}>{entry.emoji}</div>
        <div className="word-copy">
          <h2>{entry.word}</h2>
          <button className="sound-button" onClick={play}><Volume2 size={30} /> 听一听</button>
        </div>
      </article>

      <section className="speaking-panel">
        {status === 'passed' ? (
          <div className="pass-message">
            <Check size={32} />
            <strong>
              {dailyRewardExhausted
                ? '今日前两轮英语奖励已领完，本次没有糖果或印章奖励'
                : candyEarned > 0
                  ? `读得真棒，本次获得 ${candyEarned} 颗糖果！`
                  : '读得真棒，这个单词今天已经奖励过了！'}
            </strong>
            {stampReward?.status === 'claimed' && (
              <div className="stamp-reward word-reward-stamp">
                <span className="stamp-avatar-frame result-frame">
                  <img
                    src={mediaAssetForStamp(stampReward.stampId)}
                    alt={`本次获得第 ${stampReward.stampId} 号英语印章`}
                  />
                </span>
                <span>
                  <strong>获得第 {stampReward.stampId} 号英语印章</strong>
                  <small>已加入印章收集册</small>
                </span>
              </div>
            )}
            {stampLimitReached && !dailyRewardExhausted && (
              <span className="word-stamp-result">今日英语印章次数已用完</span>
            )}
          </div>
        ) : (
          <>
            <p>
              {status === 'listening' ? '正在听你说...' :
                status === 'network' ? '现在没有网络，先听一听再跟读吧' :
                status === 'retry' ? '再试一次，慢慢说就好' : '听完后，按住节奏读一遍'}
            </p>
            <button className={`mic-button ${status === 'listening' ? 'listening' : ''}`} onClick={listen}>
              <Mic size={34} /> {status === 'listening' ? '正在收集' : '开始跟读'}
            </button>
          </>
        )}
      </section>

      <div className="word-navigation">
        <button className="icon-button bordered" disabled={wordIndex === 0} onClick={() => move(-1)} aria-label="上一个单词">
          <ChevronLeft size={28} />
        </button>
        <button
          className="button primary"
          disabled={!canProceed}
          onClick={() => {
            if (wordIndex === roundWords.length - 1) {
              resetReadingSession()
              setRoundFinished(true)
            } else {
              move(1)
            }
          }}
        >
          {wordIndex === roundWords.length - 1 ? '完成本轮' : '下一个'} <ChevronRight size={22} />
        </button>
      </div>
    </div>
  )
}
