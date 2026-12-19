import { useState } from 'react'
import { parsePrompt } from '../core/parse'
import type { Recipe } from '../core/types'

interface Props {
  onImported: (r: Recipe) => void
}

export function ImportPanel({ onImported }: Props) {
  const [raw, setRaw] = useState('')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')

  const submit = () => {
    const r = parsePrompt(raw, title.trim() || '匯入的配方')
    if (url.trim()) {
      const platform = /threads\.(net|com)/.test(url) ? 'threads' : /instagram\.com/.test(url) ? 'instagram' : /civitai\.com/.test(url) ? 'civitai' : 'import'
      r.source = { platform, url: url.trim() }
    }
    onImported(r)
    setRaw('')
    setTitle('')
    setUrl('')
  }

  return (
    <main className="page import-page" id="main">
      <div className="ed-head">
        <h1>匯入 prompt</h1>
      </div>
      <div className="import">
        <p>把在 Threads、Instagram 收藏的 prompt 整段貼進來，系統會自動切成積木，存進「我的配方」。</p>
        <ul>
          <li>全大寫的標題行（FORMAT、COLOR、AVOID…）和「風格：」這類標籤，會變成各自的積木</li>
          <li>【倫敦】、[城市]、{'{角色}'} 這類括號會變成可以填寫的變數</li>
          <li>「指令：」前面的作者說明會自動略過</li>
        </ul>
        <div className="field">
          <label htmlFor="imp-title">名稱</label>
          <input id="imp-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例如：復古旅行繪本" />
        </div>
        <div className="field">
          <label htmlFor="imp-url">原文連結（選填，會顯示在出處）</label>
          <input id="imp-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.threads.net/@…" />
        </div>
        <div className="field">
          <label htmlFor="imp-raw">Prompt 內容</label>
          <textarea id="imp-raw" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="貼上整段 prompt…" />
        </div>
        <div className="actions">
          <button className="btn primary" disabled={!raw.trim()} onClick={submit}>
            匯入並開啟
          </button>
          <span className="note">匯入的文字會原樣保留，不會翻譯。</span>
        </div>
      </div>
    </main>
  )
}
