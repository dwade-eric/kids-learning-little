import { useEffect, useState } from 'react'
import { Download, History, Settings2, Trash2 } from 'lucide-react'
import { clearAllLocalData, clearLearningData, exportLearningData, getAppSettings, saveSetting } from '../../services/db'
import type { AppSettings } from '../../types'

type Tab = 'history' | 'settings'
type ClearScope = 'learning' | 'all'

export default function ParentPage() {
  const [tab, setTab] = useState<Tab>('history')
  const [appSettings, setAppSettings] = useState<AppSettings>()
  const [confirmClear, setConfirmClear] = useState<ClearScope>()

  useEffect(() => {
    void Promise.all([
      getAppSettings().then(setAppSettings),
    ])
  }, [])

  const updateApp = async (patch: Partial<AppSettings>) => {
    if (!appSettings) return
    const next = { ...appSettings, ...patch }
    setAppSettings(next)
    document.documentElement.classList.toggle('reduce-motion', next.reducedMotion)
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

  const clear = async () => {
    const scope = confirmClear
    if (!scope) return
    if (scope === 'all') {
      await clearAllLocalData()
      const nextAppSettings = await getAppSettings()
      setAppSettings(nextAppSettings)
      document.documentElement.classList.remove('reduce-motion')
    } else {
      await clearLearningData()
    }
    setConfirmClear(undefined)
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
      </div>

      {tab === 'history' ? (
        <section className="parent-section">
          <div className="section-toolbar">
            <h3>唐诗朗读</h3>
            <button className="button compact secondary" onClick={download}><Download size={19} /> 导出数据</button>
          </div>
          <div className="empty-state">朗读记录已保存在本地，点击导出数据查看详情</div>
        </section>
      ) : (
        <section className="parent-section settings-list">
          <h3>应用设置</h3>
          <SettingToggle label="发音与声音" checked={appSettings?.soundEnabled ?? true} onChange={(checked) => void updateApp({ soundEnabled: checked })} />
          <SettingToggle label="减少动画" checked={appSettings?.reducedMotion ?? false} onChange={(checked) => void updateApp({ reducedMotion: checked })} />
          <div className="danger-zone">
            <div><strong>清除学习记录</strong><small>唐诗朗读进度会被清除，设置和奖励保留</small></div>
            <button className="button danger" onClick={() => setConfirmClear('learning')}><Trash2 size={19} /> 清除</button>
          </div>
          <div className="danger-zone">
            <div><strong>清除全部应用数据</strong><small>学习、奖励、装扮和设置都会删除</small></div>
            <button className="button danger" onClick={() => setConfirmClear('all')}><Trash2 size={19} /> 全部清除</button>
          </div>
        </section>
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
