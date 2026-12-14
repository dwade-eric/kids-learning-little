import { type ChangeEvent, useCallback, useEffect, useRef, useState } from 'react'
import { Candy, Download, Gift, History, Settings2, Trash2, Upload } from 'lucide-react'
import {
  clearAllLocalData,
  clearLearningData,
  exportLearningData,
  getAppSettings,
  importLearningData,
  parseLearningDataImport,
  saveSetting,
  type ParsedLearningBackup
} from '../../services/db'
import { getCandyBalance, grantCandyFromParent } from '../../services/economy'
import { setBgmEnabled } from '../../services/bgm'
import type { AppSettings } from '../../types'

type Tab = 'history' | 'settings' | 'candy'
type ClearScope = 'learning' | 'all'
interface PendingImport {
  fileName: string
  parsed: ParsedLearningBackup
}
interface ImportStatus {
  kind: 'success' | 'error'
  text: string
}
const CANDY_PRESETS = [50, 100, 500, 1_000]

export default function ParentPage() {
  const [tab, setTab] = useState<Tab>('history')
  const [appSettings, setAppSettings] = useState<AppSettings>()
  const [confirmClear, setConfirmClear] = useState<ClearScope>()
  const [pendingImport, setPendingImport] = useState<PendingImport>()
  const [importing, setImporting] = useState(false)
  const [importStatus, setImportStatus] = useState<ImportStatus>()
  const [candyBalance, setCandyBalance] = useState(0)
  const [candyAmount, setCandyAmount] = useState('100')
  const [candyMessage, setCandyMessage] = useState('')
  const [grantingCandy, setGrantingCandy] = useState(false)
  const candyGrantInFlight = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadParentData = useCallback(async () => {
    const [nextAppSettings, balance] = await Promise.all([
      getAppSettings(),
      getCandyBalance()
    ])
    setAppSettings(nextAppSettings)
    setCandyBalance(balance)
    document.documentElement.classList.toggle('reduce-motion', nextAppSettings.reducedMotion)
  }, [])

  useEffect(() => {
    void loadParentData()
  }, [loadParentData])

  const updateApp = async (patch: Partial<AppSettings>) => {
    if (!appSettings) return
    const next = { ...appSettings, ...patch }
    setAppSettings(next)
    document.documentElement.classList.toggle('reduce-motion', next.reducedMotion)
    setBgmEnabled(next.soundEnabled)
    await saveSetting('app', next)
  }

  const download = async () => {
    const data = await exportLearningData()
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `kids-learning-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImportStatus(undefined)
    try {
      const text = await file.text()
      const json: unknown = JSON.parse(text)
      const parsed = parseLearningDataImport(json)
      setPendingImport({ fileName: file.name, parsed })
    } catch (error) {
      const message = error instanceof SyntaxError
        ? '导入失败：文件内容不是有效的 JSON'
        : error instanceof Error
          ? error.message
          : '导入失败：无法解析备份文件'
      setImportStatus({ kind: 'error', text: message })
    }
  }

  const confirmImport = async () => {
    if (!pendingImport || importing) return
    setImporting(true)
    setImportStatus(undefined)
    try {
      const result = await importLearningData(pendingImport.parsed.data)
      await loadParentData()
      setPendingImport(undefined)
      setImportStatus({ kind: 'success', text: `导入成功，已恢复 ${result.totalRecords} 条记录` })
    } catch (error) {
      const message = error instanceof Error ? error.message : '导入失败，请检查文件后重试'
      setPendingImport(undefined)
      setImportStatus({ kind: 'error', text: message })
    } finally {
      setImporting(false)
    }
  }

  const clear = async () => {
    const scope = confirmClear
    if (!scope) return
    if (scope === 'all') {
      await clearAllLocalData()
      const nextAppSettings = await getAppSettings()
      setAppSettings(nextAppSettings)
      setCandyBalance(0)
      setCandyMessage('')
      document.documentElement.classList.remove('reduce-motion')
    } else {
      await clearLearningData()
    }
    setConfirmClear(undefined)
  }

  const grantShopCandy = async () => {
    const amount = Number(candyAmount)
    if (!Number.isSafeInteger(amount) || amount <= 0 || candyGrantInFlight.current) {
      setCandyMessage('请输入大于 0 的整数')
      return
    }
    candyGrantInFlight.current = true
    setGrantingCandy(true)
    setCandyMessage('')
    try {
      const transaction = await grantCandyFromParent(amount)
      setCandyBalance(transaction.balanceAfter)
      setCandyMessage(`已发放 ${amount} 颗糖果`)
    } catch {
      setCandyMessage('发放失败，请重试')
    } finally {
      candyGrantInFlight.current = false
      setGrantingCandy(false)
    }
  }

  return (
    <div className="parent-page">
      <header className="section-heading">
        <div><span className="eyebrow">仅供家长操作</span><h2>家长中心</h2></div>
      </header>
      <div className="tabs">
        <button className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>
          <History size={20} /> 学习记录
        </button>
        <button className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}>
          <Settings2 size={20} /> 学习设置
        </button>
        <button className={tab === 'candy' ? 'active' : ''} onClick={() => setTab('candy')}>
          <Candy size={20} /> 商城糖果
        </button>
      </div>

      {tab === 'history' ? (
        <section className="parent-section">
          <div className="section-toolbar">
            <h3>唐诗朗读</h3>
            <div className="toolbar-actions">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={(event) => void handleImportFile(event)}
              />
              <button className="button compact secondary" onClick={() => fileInputRef.current?.click()}>
                <Upload size={19} /> 导入数据
              </button>
              <button className="button compact secondary" onClick={download}><Download size={19} /> 导出数据</button>
            </div>
          </div>
          {importStatus && (
            <div className={`import-status ${importStatus.kind}`} role="status">
              {importStatus.text}
            </div>
          )}
          <div className="empty-state">朗读记录已保存在本地，点击导出数据查看详情</div>
        </section>
      ) : tab === 'settings' ? (
        <section className="parent-section settings-list">
          <h3>应用设置</h3>
          <SettingToggle label="发音与声音" checked={appSettings?.soundEnabled ?? true} onChange={(checked) => void updateApp({ soundEnabled: checked })} />
          <SettingToggle label="减少动画" checked={appSettings?.reducedMotion ?? false} onChange={(checked) => void updateApp({ reducedMotion: checked })} />
          <div className="setting-row">
            <span>玩具屋每日扭蛋上限</span>
            <select
              aria-label="玩具屋每日扭蛋上限"
              value={appSettings?.dollhouseDailyGachaLimit ?? 10}
              onChange={(event) => void updateApp({ dollhouseDailyGachaLimit: Number(event.target.value) })}
            >
              <option value={5}>每天 5 次</option>
              <option value={10}>每天 10 次（推荐）</option>
              <option value={20}>每天 20 次</option>
              <option value={0}>不限制</option>
            </select>
          </div>
          <div className="danger-zone">
            <div><strong>清除学习记录</strong><small>唐诗朗读进度会被清除，设置和奖励保留</small></div>
            <button className="button danger" onClick={() => setConfirmClear('learning')}><Trash2 size={19} /> 清除</button>
          </div>
          <div className="danger-zone">
            <div><strong>清除全部应用数据</strong><small>学习、奖励、装扮、玩具屋和设置都会删除</small></div>
            <button className="button danger" onClick={() => setConfirmClear('all')}><Trash2 size={19} /> 全部清除</button>
          </div>
        </section>
      ) : (
        <section className="parent-section candy-admin">
          <div className="candy-admin-balance">
            <span>当前商城余额</span>
            <strong><Candy size={26} /> {candyBalance}</strong>
          </div>
          <h3>发放额度</h3>
          <div className="candy-presets" role="group" aria-label="常用糖果额度">
            {CANDY_PRESETS.map((amount) => (
              <button
                className={candyAmount === String(amount) ? 'active' : ''}
                key={amount}
                onClick={() => {
                  setCandyAmount(String(amount))
                  setCandyMessage('')
                }}
              >
                {amount}
              </button>
            ))}
          </div>
          <label className="candy-custom-amount">
            <span>自定义额度</span>
            <input
              inputMode="numeric"
              value={candyAmount}
              onChange={(event) => {
                setCandyAmount(event.target.value.replace(/\D/g, '').slice(0, 6))
                setCandyMessage('')
              }}
              aria-label="发放糖果数量"
            />
          </label>
          <button
            className="button primary candy-grant-button"
            disabled={grantingCandy || !candyAmount}
            onClick={() => void grantShopCandy()}
          >
            <Gift size={20} /> {grantingCandy ? '发放中' : '发放糖果'}
          </button>
          <div className="candy-grant-message" role="status">{candyMessage}</div>
        </section>
      )}

      {pendingImport && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <Upload size={34} />
            <h2>确定导入并覆盖本地数据？</h2>
            <p>
              文件：{pendingImport.fileName}（共 {pendingImport.parsed.totalRecords} 条记录
              {pendingImport.parsed.exportedAt ? `，导出于 ${new Date(pendingImport.parsed.exportedAt).toLocaleString('zh-CN')}` : ''}
              ）。导入将覆盖当前设备上的全部学习记录、徽章、糖果、已购装扮和家长设置，此操作无法撤销。
            </p>
            <div className="modal-actions">
              <button className="button secondary" disabled={importing} onClick={() => setPendingImport(undefined)}>取消</button>
              <button className="button primary" disabled={importing} onClick={() => void confirmImport()}>
                {importing ? '导入中...' : '确定导入'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmClear && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <Trash2 size={34} />
            <h2>{confirmClear === 'all' ? '确定清除全部应用数据？' : '确定清除学习记录？'}</h2>
            <p>{confirmClear === 'all'
              ? '学习记录、徽章、糖果、已购装扮和家长设置都会删除，此操作无法撤销。'
              : '唐诗朗读进度会被删除，家长设置和奖励会保留。'}</p>
            <div className="modal-actions">
              <button className="button secondary" onClick={() => setConfirmClear(undefined)}>取消</button>
              <button className="button danger" onClick={() => void clear()}>确定清除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SettingToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="setting-row">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  )
}
