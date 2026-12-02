import { useEffect, useRef, useState } from 'react'
import { Award, Check, Gem, Home, Play, RotateCcw } from 'lucide-react'
import { getAppSettings } from '../../services/db'
import { speakBilingual, speakChinese } from '../../services/speech'
import {
  getTodayGameQuota,
  rewardLittleGameRound,
  rewardLittleGameStep,
  type TodayGameQuota
} from '../../services/littleGameRewards'
import { mediaAssetForStamp } from '../../assets/mediaAssets'
import type { StampReward } from '../../types'
import { generateMemoryDeck, type MemoryCard, type MemoryDifficulty } from './generator'

export default function MemoryPage() {
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [quota, setQuota] = useState<TodayGameQuota>({ candiesToday: 0, candyLimit: 10, stampClaimedToday: false })
  const [difficulty, setDifficulty] = useState<MemoryDifficulty>('easy')
  const [roundId, setRoundId] = useState('')
  const [deck, setDeck] = useState<MemoryCard[]>([])
  const [flippedUids, setFlippedUids] = useState<string[]>([])
  const [matchedPairs, setMatchedPairs] = useState<Set<string>>(() => new Set())
  const [locked, setLocked] = useState(false)
  const [moves, setMoves] = useState(0)
  const [candiesThisRound, setCandiesThisRound] = useState(0)
  const [status, setStatus] = useState<'idle' | 'playing' | 'completed'>('idle')
  const [feedbackText, setFeedbackText] = useState('')
  const [stampReward, setStampReward] = useState<StampReward>()
  const timerRef = useRef<number>()

  const refreshQuota = () => void getTodayGameQuota('memory').then(setQuota)

  useEffect(() => {
    void getAppSettings().then((s) => setSoundEnabled(s.soundEnabled))
    refreshQuota()
    return () => {
      window.clearTimeout(timerRef.current)
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }
  }, [])

  const startRound = (nextDifficulty: MemoryDifficulty) => {
    window.clearTimeout(timerRef.current)
    setDifficulty(nextDifficulty)
    setRoundId(crypto.randomUUID())
    setDeck(generateMemoryDeck(nextDifficulty))
    setFlippedUids([])
    setMatchedPairs(new Set())
    setLocked(false)
    setMoves(0)
    setCandiesThisRound(0)
    setFeedbackText('翻开两张相同的卡片就能配对哦！')
    setStampReward(undefined)
    setStatus('playing')
    speakChinese('翻开两张一样的卡片吧', soundEnabled, 0.88)
  }

  const handleCardTap = (card: MemoryCard) => {
    if (status !== 'playing' || locked) return
    if (matchedPairs.has(card.pairId) || flippedUids.includes(card.uid)) return

    speakBilingual(card.zh, card.en, soundEnabled)
    const nextFlipped = [...flippedUids, card.uid]
    setFlippedUids(nextFlipped)

    if (nextFlipped.length < 2) return

    setMoves((m) => m + 1)
    setLocked(true)
    const [firstUid, secondUid] = nextFlipped
    const first = deck.find((c) => c.uid === firstUid)
    const second = deck.find((c) => c.uid === secondUid)

    if (first && second && first.pairId === second.pairId) {
      const nextMatched = new Set(matchedPairs).add(first.pairId)
      setMatchedPairs(nextMatched)
      setFlippedUids([])

      void rewardLittleGameStep('memory', roundId, first.pairId).then((reward) => {
        if (reward.earned > 0) setCandiesThisRound((c) => c + reward.earned)
        refreshQuota()
        setFeedbackText(
          reward.earned > 0
            ? `配对成功：${first.zh}！糖果 +1`
            : reward.limitReached
              ? `配对成功：${first.zh}！（今日糖果已领满 10 颗）`
              : `配对成功：${first.zh}！`
        )
      })

      const totalPairs = deck.length / 2
      if (nextMatched.size >= totalPairs) {
        timerRef.current = window.setTimeout(async () => {
          const stamp = await rewardLittleGameRound('memory', roundId, true)
          setStampReward(stamp)
          refreshQuota()
          setLocked(false)
          setStatus('completed')
          speakChinese('太棒啦，全部配对成功！', soundEnabled, 0.9)
        }, 700)
      } else {
        timerRef.current = window.setTimeout(() => setLocked(false), 350)
      }
    } else {
      setFeedbackText('不一样哦，记住它们的位置再试试！')
      timerRef.current = window.setTimeout(() => {
        setFlippedUids([])
        setLocked(false)
      }, 950)
    }
  }

  if (status === 'idle') {
    return (
      <div className="little-game-page">
        <header className="section-heading">
          <div>
            <span className="eyebrow">专注与记忆 · 适合 4 岁</span>
            <h2>记忆翻翻乐</h2>
          </div>
          <div className="little-quota-pills">
            <span className="quota-pill candy"><Gem size={16} fill="currentColor" /> 今日糖果 {quota.candiesToday}/{quota.candyLimit}</span>
            <span className="quota-pill stamp"><Award size={16} /> 今日徽章 {quota.stampClaimedToday ? '1/1' : '0/1'}</span>
          </div>
        </header>

        <div className="little-mode-grid two-col">
          <button className="little-mode-card featured" onClick={() => startRound('easy')}>
            <span className="little-mode-emoji">🐣</span>
            <strong>轻松 2×3（6 张牌）</strong>
            <small>3 对可爱卡片，翻牌中英双语播报</small>
            <span className="go-chip"><Play size={16} /> 开始翻牌</span>
          </button>
          <button className="little-mode-card" onClick={() => startRound('normal')}>
            <span className="little-mode-emoji">🦊</span>
            <strong>进阶 3×4（12 张牌）</strong>
            <small>6 对可爱卡片，挑战超强小记忆</small>
            <span className="go-chip"><Play size={16} /> 开始挑战</span>
          </button>
        </div>
        <p className="little-rule-hint">每配对成功 1 对奖励 1 颗糖果（每天最多 10 颗）；完成一整局全部配对奖励 1 枚徽章（每天最多 1 枚）。</p>
      </div>
    )
  }

  if (status === 'completed') {
    const totalPairs = deck.length / 2
    return (
      <div className="result-page">
        <div className="result-stars" aria-hidden="true">★ ★ ★</div>
        <span className="eyebrow">记忆翻翻乐</span>
        <h2>全部配对成功！</h2>
        <p>共找到 {totalPairs} 对卡片（翻牌 {moves} 次），本轮获得 {candiesThisRound} 颗糖果！</p>
        {stampReward && (
          <div className={`stamp-reward ${stampReward.status}`}>
            <span className="stamp-avatar-frame result-frame">
              <img src={mediaAssetForStamp(stampReward.stampId)} alt="本次翻翻乐徽章" />
            </span>
            <span>
              <strong>{stampReward.status === 'claimed' ? '获得 1 枚新徽章！' : '今日徽章已领完'}</strong>
              <small>
                {stampReward.status === 'claimed'
                  ? '已存入印章收集册'
                  : '今日该玩法徽章名额已领完（每天最多 1 枚）'}
              </small>
            </span>
          </div>
        )}
        <div className="result-actions">
          <button className="button primary" onClick={() => startRound(difficulty)}>
            <RotateCcw size={20} /> 再玩一局
          </button>
          <button className="button secondary" onClick={() => setStatus('idle')}>切换难度</button>
          <a className="button secondary" href="/#/"><Home size={20} /> 回首页</a>
        </div>
      </div>
    )
  }

  const totalPairs = deck.length / 2

  return (
    <div className="little-play-page">
      <div className="session-progress">
        <span>已配对 {matchedPairs.size} / {totalPairs} 对</span>
        <div className="progress-track">
          <span style={{ width: `${(matchedPairs.size / totalPairs) * 100}%` }} />
        </div>
        <span className="quota-inline"><Gem size={15} fill="currentColor" /> {quota.candiesToday}/{quota.candyLimit}</span>
      </div>

      <div className={`memory-board ${difficulty === 'easy' ? 'cols-3' : 'cols-4'}`}>
        {deck.map((card) => {
          const matched = matchedPairs.has(card.pairId)
          const revealed = matched || flippedUids.includes(card.uid)
          return (
            <button
              key={card.uid}
              type="button"
              className={`memory-card ${revealed ? 'revealed' : ''} ${matched ? 'matched' : ''}`}
              disabled={revealed || locked}
              onClick={() => handleCardTap(card)}
              aria-label={revealed ? `${card.zh} ${card.en}` : '背面卡片'}
            >
              {revealed ? (
                <>
                  <span className="memory-card-emoji">{card.emoji}</span>
                  <strong>{card.zh}</strong>
                  <small>{card.en}</small>
                </>
              ) : (
                <span className="memory-card-back" aria-hidden="true">🌟</span>
              )}
            </button>
          )
        })}
      </div>

      <div className={`little-feedback-banner ${feedbackText.includes('配对成功') ? 'success' : ''}`} role="status">
        {feedbackText.includes('配对成功') && <Check size={20} />}
        <span>{feedbackText}</span>
      </div>
    </div>
  )
}
