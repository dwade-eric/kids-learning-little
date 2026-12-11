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
import { generatePatternRound, PATTERN_ROUND_SIZE, type PatternQuestion, type PatternToken } from './generator'

export default function PatternPage() {
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [quota, setQuota] = useState<TodayGameQuota>({ candiesToday: 0, candyLimit: 10, stampClaimedToday: false })
  const [roundId, setRoundId] = useState('')
  const [questions, setQuestions] = useState<PatternQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [hadMistake, setHadMistake] = useState(false)
  const [perfectCount, setPerfectCount] = useState(0)
  const [candiesThisRound, setCandiesThisRound] = useState(0)
  const [status, setStatus] = useState<'idle' | 'playing' | 'correct' | 'completed'>('idle')
  const [feedbackText, setFeedbackText] = useState('')
  const [shake, setShake] = useState(false)
  const [stampReward, setStampReward] = useState<StampReward>()
  const advanceTimer = useRef<number>()

  const refreshQuota = () => void getTodayGameQuota('pattern').then(setQuota)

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

  const startRound = () => {
    window.clearTimeout(advanceTimer.current)
    setRoundId(crypto.randomUUID())
    setQuestions(generatePatternRound())
    setIndex(0)
    setHadMistake(false)
    setPerfectCount(0)
    setCandiesThisRound(0)
    setFeedbackText('')
    setStampReward(undefined)
    setStatus('playing')
  }

  const pickOption = async (token: PatternToken) => {
    if (!current || status !== 'playing') return
    if (token.id !== current.expected.id) {
      setHadMistake(true)
      setShake(true)
      setFeedbackText('小火车还没对齐，再看看前面的顺序哦～')
      speakChinese('再看看前面的顺序哦', soundEnabled, 0.88)
      window.setTimeout(() => setShake(false), 450)
      return
    }

    setStatus('correct')
    const firstTry = !hadMistake
    const nextPerfectCount = perfectCount + (firstTry ? 1 : 0)
    setPerfectCount(nextPerfectCount)

    let earned = 0
    let limitReached = false
    if (firstTry) {
      const reward = await rewardLittleGameStep('pattern', roundId, index)
      earned = reward.earned
      limitReached = reward.limitReached
      if (earned > 0) setCandiesThisRound((c) => c + earned)
      refreshQuota()
    }

    const praise = firstTry
      ? earned > 0
        ? `呜呜！答对啦，糖果 +1`
        : limitReached
          ? '呜呜！答对啦，今日糖果已领满 10 颗'
          : '呜呜！答对啦，小火车出发！'
      : '找到规律啦！下次一次答对可以拿糖果哦'
    setFeedbackText(praise)
    speakChinese(firstTry ? '答对啦，小火车出发！' : '找对啦，真棒！', soundEnabled, 0.9)

    advanceTimer.current = window.setTimeout(async () => {
      const nextIndex = index + 1
      if (nextIndex >= questions.length) {
        const allPerfect = nextPerfectCount === questions.length
        const stamp = await rewardLittleGameRound('pattern', roundId, allPerfect)
        setStampReward(stamp)
        refreshQuota()
        setStatus('completed')
      } else {
        setIndex(nextIndex)
        setHadMistake(false)
        setFeedbackText('')
        setStatus('playing')
      }
    }, 1300)
  }

  if (status === 'idle') {
    return (
      <div className="little-game-page">
        <header className="section-heading">
          <div>
            <span className="eyebrow">逻辑启蒙 · 适合 4 岁</span>
            <h2>找规律小火车</h2>
          </div>
          <div className="little-quota-pills">
            <span className="quota-pill candy"><Gem size={16} fill="currentColor" /> 今日糖果 {quota.candiesToday}/{quota.candyLimit}</span>
            <span className="quota-pill stamp"><Award size={16} /> 今日徽章 {quota.stampClaimedToday ? '1/1' : '0/1'}</span>
          </div>
        </header>

        <div className="pattern-intro-card">
          <div className="pattern-preview-train" aria-hidden="true">
            <span className="train-engine">🚂</span>
            <span className="train-car" style={{ background: '#ffe6e6' }}>🍎</span>
            <span className="train-car" style={{ background: '#fff6d1' }}>🍌</span>
            <span className="train-car" style={{ background: '#ffe6e6' }}>🍎</span>
            <span className="train-car missing">?</span>
          </div>
          <h3>帮小火车补齐空车厢！</h3>
          <p>每轮 {PATTERN_ROUND_SIZE} 题，18 套主题题库 7 天不重样，从简单到进阶挑战！</p>
          <button className="button primary large" onClick={startRound}>
            <Play size={22} /> 开始开火车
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
        <span className="eyebrow">找规律小火车</span>
        <h2>{perfectCount} / {questions.length}</h2>
        <p>
          {allPerfect
            ? `小火车一路畅通！全部一次答对，本轮获得 ${candiesThisRound} 颗糖果！`
            : `到达终点啦！一次答对 ${perfectCount} 题，本轮获得 ${candiesThisRound} 颗糖果！`}
        </p>
        {stampReward && (
          <div className={`stamp-reward ${stampReward.status}`}>
            <span className="stamp-avatar-frame result-frame">
              <img src={mediaAssetForStamp(stampReward.stampId)} alt="本次规律徽章" />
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
          <button className="button primary" onClick={startRound}>
            <RotateCcw size={20} /> 再玩一轮
          </button>
          <a className="button secondary" href="/#/"><Home size={20} /> 回首页</a>
        </div>
      </div>
    )
  }

  return (
    <div className="little-play-page">
      <div className="session-progress">
        <span>第 {index + 1} / {questions.length} 题 · {current.type}</span>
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

      <div className={`train-track-card ${shake ? 'shake' : ''} ${status === 'correct' ? 'train-go' : ''}`}>
        <div className="train-row">
          <span className="train-engine" aria-hidden="true">🚂</span>
          {(() => {
            const fullLength = current.sequence.length + 1
            const cars = []
            let seqCursor = 0
            for (let pos = 0; pos < fullLength; pos += 1) {
              if (pos === current.missingIndex) {
                cars.push(
                  <div
                    key={`missing-${pos}`}
                    className={`train-car ${status === 'correct' ? 'filled' : 'missing'}`}
                    style={status === 'correct' ? { background: current.expected.bg } : undefined}
                  >
                    <span>{status === 'correct' ? current.expected.emoji : '?'}</span>
                  </div>
                )
              } else {
                const token = current.sequence[seqCursor]
                seqCursor += 1
                cars.push(
                  <div key={`car-${pos}`} className="train-car" style={{ background: token.bg }} aria-label={token.label}>
                    <span>{token.emoji}</span>
                  </div>
                )
              }
            }
            return cars
          })()}
        </div>
        <div className="train-rails" aria-hidden="true" />
      </div>

      <div className="big-choice-row pattern-options">
        {current.options.map((token) => (
          <button
            key={token.id}
            className={`big-choice-btn pattern-choice ${status === 'correct' && token.id === current.expected.id ? 'correct' : ''}`}
            style={{ background: token.bg }}
            disabled={status !== 'playing'}
            onClick={() => void pickOption(token)}
            aria-label={token.label}
          >
            <span className="pattern-choice-emoji">{token.emoji}</span>
            <small>{token.label}</small>
          </button>
        ))}
      </div>

      <div className={`little-feedback-banner ${status === 'correct' ? 'success' : feedbackText ? 'retry' : ''}`} role="status">
        {status === 'correct' && <Check size={20} />}
        <span>{feedbackText || '从下面选一个放进问号车厢吧！'}</span>
      </div>
    </div>
  )
}
