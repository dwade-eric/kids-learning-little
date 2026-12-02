import { useEffect, useRef, useState } from 'react'
import { Award, Check, Gem, Home, Play, RotateCcw, Volume2 } from 'lucide-react'
import { getAppSettings } from '../../services/db'
import { speakChinese } from '../../services/speech'
import {
  getTodayGameQuota,
  rewardLittleGameRound,
  rewardLittleGameStep,
  type TodayGameQuota
} from '../../services/littleGameRewards'
import { mediaAssetForStamp } from '../../assets/mediaAssets'
import type { StampReward } from '../../types'
import {
  COUNTING_ROUND_SIZE,
  generateCountingRound,
  type CountingMode,
  type CountingQuestion
} from './generator'

export default function CountingPage() {
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [quota, setQuota] = useState<TodayGameQuota>({ candiesToday: 0, candyLimit: 10, stampClaimedToday: false })
  const [mode, setMode] = useState<CountingMode>('mixed')
  const [roundId, setRoundId] = useState('')
  const [questions, setQuestions] = useState<CountingQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [tappedIndices, setTappedIndices] = useState<number[]>([])
  const [hadMistake, setHadMistake] = useState(false)
  const [perfectCount, setPerfectCount] = useState(0)
  const [candiesThisRound, setCandiesThisRound] = useState(0)
  const [status, setStatus] = useState<'idle' | 'playing' | 'correct' | 'completed'>('idle')
  const [feedbackText, setFeedbackText] = useState('')
  const [shake, setShake] = useState(false)
  const [stampReward, setStampReward] = useState<StampReward>()
  const advanceTimer = useRef<number>()

  const refreshQuota = () => void getTodayGameQuota('counting').then(setQuota)

  useEffect(() => {
    void getAppSettings().then((s) => setSoundEnabled(s.soundEnabled))
    refreshQuota()
    return () => {
      window.clearTimeout(advanceTimer.current)
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }
  }, [])

  const current = questions[index]

  useEffect(() => {
    if (status === 'playing' && current) {
      speakChinese(current.prompt, soundEnabled, 0.85)
    }
  }, [status, index, current, soundEnabled])

  const startRound = (nextMode: CountingMode) => {
    window.clearTimeout(advanceTimer.current)
    const nextQuestions = generateCountingRound(nextMode)
    setMode(nextMode)
    setRoundId(crypto.randomUUID())
    setQuestions(nextQuestions)
    setIndex(0)
    setTappedIndices([])
    setHadMistake(false)
    setPerfectCount(0)
    setCandiesThisRound(0)
    setFeedbackText('')
    setStampReward(undefined)
    setStatus('playing')
  }

  const handleItemTap = (itemIdx: number) => {
    if (status !== 'playing') return
    setTappedIndices((prev) => {
      if (prev.includes(itemIdx)) return prev
      const next = [...prev, itemIdx]
      speakChinese(String(next.length), soundEnabled, 0.95)
      return next
    })
  }

  const handleCorrect = async () => {
    if (!current || status !== 'playing') return
    setStatus('correct')

    const firstTry = !hadMistake
    const nextPerfectCount = perfectCount + (firstTry ? 1 : 0)
    setPerfectCount(nextPerfectCount)

    let earned = 0
    let limitReached = false
    if (firstTry) {
      const reward = await rewardLittleGameStep('counting', roundId, index)
      earned = reward.earned
      limitReached = reward.limitReached
      if (earned > 0) setCandiesThisRound((c) => c + earned)
      refreshQuota()
    }

    const praise = firstTry
      ? earned > 0
        ? '答对啦！糖果 +1'
        : limitReached
          ? '答对啦！今日糖果已领满 10 颗'
          : '答对啦，真棒！'
      : '找到正确答案啦！下次一次答对可以拿糖果哦'
    setFeedbackText(praise)
    speakChinese(firstTry ? '答对啦，真棒！' : '找到啦，真聪明！', soundEnabled, 0.9)

    advanceTimer.current = window.setTimeout(async () => {
      const nextIndex = index + 1
      if (nextIndex >= questions.length) {
        const allPerfect = nextPerfectCount === questions.length
        const stamp = await rewardLittleGameRound('counting', roundId, allPerfect)
        setStampReward(stamp)
        refreshQuota()
        setStatus('completed')
      } else {
        setIndex(nextIndex)
        setTappedIndices([])
        setHadMistake(false)
        setFeedbackText('')
        setStatus('playing')
      }
    }, 1250)
  }

  const handleWrong = () => {
    if (status !== 'playing') return
    setHadMistake(true)
    setShake(true)
    setFeedbackText('再仔细数一数哦～')
    speakChinese('再仔细数一数哦', soundEnabled, 0.88)
    window.setTimeout(() => setShake(false), 450)
  }

  if (status === 'idle') {
    return (
      <div className="little-game-page">
        <header className="section-heading">
          <div>
            <span className="eyebrow">数感启蒙 · 适合 4 岁</span>
            <h2>数一数 & 比大小</h2>
          </div>
          <div className="little-quota-pills">
            <span className="quota-pill candy"><Gem size={16} fill="currentColor" /> 今日糖果 {quota.candiesToday}/{quota.candyLimit}</span>
            <span className="quota-pill stamp"><Award size={16} /> 今日徽章 {quota.stampClaimedToday ? '1/1' : '0/1'}</span>
          </div>
        </header>

        <div className="little-mode-grid">
          <button className="little-mode-card featured" onClick={() => startRound('mixed')}>
            <span className="little-mode-emoji">🌟</span>
            <strong>综合闯关（推荐）</strong>
            <small>每轮 {COUNTING_ROUND_SIZE} 题：数数 + 比大小 + 看图加法</small>
            <span className="go-chip"><Play size={16} /> 开始闯关</span>
          </button>
          <button className="little-mode-card" onClick={() => startRound('count')}>
            <span className="little-mode-emoji">🍎</span>
            <strong>点一点数数</strong>
            <small>1~10 个图案，点一个亮一个跟着报数</small>
            <span className="go-chip">去数数</span>
          </button>
          <button className="little-mode-card" onClick={() => startRound('compare')}>
            <span className="little-mode-emoji">🦆</span>
            <strong>哪边更多</strong>
            <small>比一比左右两边，找出更多的那一边</small>
            <span className="go-chip">比大小</span>
          </button>
          <button className="little-mode-card" onClick={() => startRound('add')}>
            <span className="little-mode-emoji">🍓</span>
            <strong>看图加法</strong>
            <small>10 以内看图合起来数一数</small>
            <span className="go-chip">算一算</span>
          </button>
        </div>
        <p className="little-rule-hint">每一次答对奖励 1 颗糖果（每天最多 10 颗）；一轮全部一次答对奖励 1 枚徽章（每天最多 1 枚）。</p>
      </div>
    )
  }

  if (status === 'completed') {
    const allPerfect = perfectCount === questions.length
    return (
      <div className="result-page">
        <div className="result-stars" aria-hidden="true">{allPerfect ? '★ ★ ★' : '★ ★'}</div>
        <span className="eyebrow">数一数 & 比大小</span>
        <h2>{perfectCount} / {questions.length}</h2>
        <p>
          {allPerfect
            ? `太厉害啦！全部一次答对，本轮获得 ${candiesThisRound} 颗糖果！`
            : `完成啦！一次答对 ${perfectCount} 题，本轮获得 ${candiesThisRound} 颗糖果！`}
        </p>
        {stampReward && (
          <div className={`stamp-reward ${stampReward.status}`}>
            <span className="stamp-avatar-frame result-frame">
              <img src={mediaAssetForStamp(stampReward.stampId)} alt="本次数感徽章" />
            </span>
            <span>
              <strong>{stampReward.status === 'claimed' ? '获得 1 枚新徽章！' : '本次未获得徽章'}</strong>
              <small>
                {stampReward.status === 'claimed'
                  ? '已存入印章收集册'
                  : stampReward.reason === 'NOT_PERFECT'
                    ? '一轮全部一次答对才能获得徽章哦'
                    : '今日该玩法徽章名额已领完（每天最多 1 枚）'}
              </small>
            </span>
          </div>
        )}
        <div className="result-actions">
          <button className="button primary" onClick={() => startRound(mode)}>
            <RotateCcw size={20} /> 再玩一轮
          </button>
          <button className="button secondary" onClick={() => setStatus('idle')}>切换小玩法</button>
          <a className="button secondary" href="/#/"><Home size={20} /> 回首页</a>
        </div>
      </div>
    )
  }

  return (
    <div className="little-play-page">
      <div className="session-progress">
        <span>第 {index + 1} / {questions.length} 题</span>
        <div className="progress-track">
          <span style={{ width: `${((index + (status === 'correct' ? 1 : 0)) / questions.length) * 100}%` }} />
        </div>
        <span className="quota-inline"><Gem size={15} fill="currentColor" /> {quota.candiesToday}/{quota.candyLimit}</span>
      </div>

      <div className="little-prompt-bar">
        <h2>{current.prompt}</h2>
        <button className="sound-button" onClick={() => speakChinese(current.prompt, soundEnabled, 0.85)}>
          <Volume2 size={22} /> 听题目
        </button>
      </div>

      <div className={`counting-stage ${shake ? 'shake' : ''}`}>
        {current.kind === 'count' && (
          <>
            <p className="tap-tip">点一点图案可以跟着数数（已数 {tappedIndices.length} 个）</p>
            <div className="counting-items-grid">
              {Array.from({ length: current.count }, (_, idx) => {
                const order = tappedIndices.indexOf(idx)
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`counting-item-btn ${order >= 0 ? 'counted' : ''}`}
                    onClick={() => handleItemTap(idx)}
                  >
                    <span className="counting-emoji">{current.theme.emoji}</span>
                    {order >= 0 && <b className="counting-badge">{order + 1}</b>}
                  </button>
                )
              })}
            </div>
            <div className="big-choice-row">
              {current.options.map((num) => (
                <button
                  key={num}
                  className={`big-choice-btn ${status === 'correct' && num === current.count ? 'correct' : ''}`}
                  disabled={status !== 'playing'}
                  onClick={() => (num === current.count ? void handleCorrect() : handleWrong())}
                >
                  {num}
                </button>
              ))}
            </div>
          </>
        )}

        {current.kind === 'compare' && (
          <div className="compare-grid">
            {(['left', 'right'] as const).map((side) => {
              const count = side === 'left' ? current.leftCount : current.rightCount
              const isWinner = status === 'correct' && side === current.expectedSide
              return (
                <button
                  key={side}
                  className={`compare-side-card ${isWinner ? 'correct' : ''}`}
                  disabled={status !== 'playing'}
                  onClick={() => (side === current.expectedSide ? void handleCorrect() : handleWrong())}
                >
                  <span className="compare-side-label">{side === 'left' ? '左边' : '右边'}</span>
                  <div className="compare-emoji-cluster">
                    {Array.from({ length: count }, (_, idx) => (
                      <span key={idx} className="compare-emoji">{current.theme.emoji}</span>
                    ))}
                  </div>
                  <span className="compare-tap-hint">点击选择这一边</span>
                </button>
              )
            })}
          </div>
        )}

        {current.kind === 'add' && (
          <>
            <div className="picture-add-board">
              <div className="picture-add-group">
                {Array.from({ length: current.leftCount }, (_, idx) => {
                  const order = tappedIndices.indexOf(idx)
                  return (
                    <button
                      key={`l-${idx}`}
                      type="button"
                      className={`counting-item-btn small ${order >= 0 ? 'counted' : ''}`}
                      onClick={() => handleItemTap(idx)}
                    >
                      <span className="counting-emoji">{current.theme.emoji}</span>
                      {order >= 0 && <b className="counting-badge">{order + 1}</b>}
                    </button>
                  )
                })}
              </div>
              <span className="picture-add-plus">+</span>
              <div className="picture-add-group">
                {Array.from({ length: current.rightCount }, (_, idx) => {
                  const keyIdx = current.leftCount + idx
                  const order = tappedIndices.indexOf(keyIdx)
                  return (
                    <button
                      key={`r-${idx}`}
                      type="button"
                      className={`counting-item-btn small ${order >= 0 ? 'counted' : ''}`}
                      onClick={() => handleItemTap(keyIdx)}
                    >
                      <span className="counting-emoji">{current.theme.emoji}</span>
                      {order >= 0 && <b className="counting-badge">{order + 1}</b>}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="big-choice-row">
              {current.options.map((num) => (
                <button
                  key={num}
                  className={`big-choice-btn ${status === 'correct' && num === current.expected ? 'correct' : ''}`}
                  disabled={status !== 'playing'}
                  onClick={() => (num === current.expected ? void handleCorrect() : handleWrong())}
                >
                  {num}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className={`little-feedback-banner ${status === 'correct' ? 'success' : feedbackText ? 'retry' : ''}`} role="status">
        {status === 'correct' && <Check size={20} />}
        <span>{feedbackText || '点一点选出正确的答案吧！'}</span>
      </div>
    </div>
  )
}
