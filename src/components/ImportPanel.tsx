import { useState } from 'react'
import { parsePrompt } from '../core/parse'
import type { Recipe } from '../core/types'
import { msg } from '../i18n'

interface Props {
  onImported: (r: Recipe) => void
}

export function ImportPanel({ onImported }: Props) {
  const [raw, setRaw] = useState('')
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')

  const m = msg().importer

  const submit = () => {
    const r = parsePrompt(raw, title.trim() || m.defaultTitle)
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
        <h1>{m.title}</h1>
      </div>
      <div className="import">
        <p>{m.lede}</p>
        <ul>
          {m.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <div className="field">
          <label htmlFor="imp-title">{m.name}</label>
          <input id="imp-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={m.namePlaceholder} />
        </div>
        <div className="field">
          <label htmlFor="imp-url">{m.url}</label>
          <input id="imp-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.threads.net/@…" />
        </div>
        <div className="field">
          <label htmlFor="imp-raw">{m.body}</label>
          <textarea id="imp-raw" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={m.bodyPlaceholder} />
        </div>
        <div className="actions">
          <button className="btn primary" disabled={!raw.trim()} onClick={submit}>
            {m.submit}
          </button>
          <span className="note">{m.note}</span>
        </div>
      </div>
    </main>
  )
}
