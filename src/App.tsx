import { Library as LibraryIcon, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AppearanceMenu } from './components/AppearanceMenu'
import { Editor } from './components/Editor'
import { ImportPanel } from './components/ImportPanel'
import { Library } from './components/Library'
import { WallLabel } from './components/WallLabel'
import { assemble, missingVars } from './core/assemble'
import { BLOCK_BY_KIND } from './core/blocks'
import type { OutputFormat, Recipe, TaskMode } from './core/types'
import { ALL_RECIPES, BUILTIN, COMMUNITY } from './data/recipes'
import { copyText, useStored } from './store'
import { useAppearance } from './theme'

type Tab = 'popular' | 'library' | 'favorites' | 'mine' | 'import'

const clone = (r: Recipe): Recipe => JSON.parse(JSON.stringify(r))

function searchable(r: Recipe) {
  const parts = r.blocks.flatMap((b) => {
    const def = b.kind === 'custom' ? undefined : BLOCK_BY_KIND[b.kind]
    return [b.text ?? '', ...b.options.map((id) => def?.options.find((o) => o.id === id)?.label ?? '')]
  })
  return [r.title, r.summary, r.source.author, ...r.tags, ...parts].join(' ').toLowerCase()
}

export default function App() {
  const appearance = useAppearance()
  const [mine, setMine] = useStored<Recipe[]>('mine', [])
  const [favorites, setFavorites] = useStored<string[]>('favorites', [])
  const [format, setFormat] = useStored<OutputFormat>('format', 'paragraph')
  const [working, setWorking] = useStored<Recipe>('working', clone(BUILTIN[0]))
  const [tab, setTab] = useState<Tab>(COMMUNITY.length ? 'popular' : 'library')
  const [query, setQuery] = useState('')
  const [modeFilter, setModeFilter] = useState<'all' | TaskMode>('all')
  const [hoverBlock, setHoverBlock] = useState<number | null>(null)
  const [changed, setChanged] = useState<number | null>(null)
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'blocked'>('idle')
  const [status, setStatus] = useState('')
  const [toast, setToast] = useState('')
  const [showLib, setShowLib] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const isMine = mine.some((r) => r.id === working.id)
  const original = useMemo(() => [...ALL_RECIPES, ...mine].find((r) => r.id === working.id), [working.id, mine])
  const dirty = !!original && !isMine && JSON.stringify(original) !== JSON.stringify(working)

  const assembled = useMemo(() => assemble(working, format), [working, format])
  const missing = useMemo(() => missingVars(working), [working])

  const pool = tab === 'mine' ? mine : tab === 'favorites' ? [...mine, ...ALL_RECIPES].filter((r) => favorites.includes(r.id)) : tab === 'popular' ? COMMUNITY : ALL_RECIPES
  const q = query.trim().toLowerCase()
  const list = pool.filter((r) => (modeFilter === 'all' || r.mode === modeFilter) && (!q || searchable(r).includes(q)))

  const flash = (msg: string) => {
    setToast(msg)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 2200)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const update = (r: Recipe, changedBlock?: number) => {
    setWorking(r)
    setCopyState('idle')
    setStatus('')
    if (changedBlock !== undefined) setChanged(changedBlock)
    if (isMine) setMine((m) => m.map((x) => (x.id === r.id ? r : x)))
  }

  const open = (r: Recipe) => {
    setWorking(clone(r))
    setChanged(null)
    setCopyState('idle')
    setStatus('')
    setShowLib(false)
    if (tab === 'import') setTab('mine')
  }

  const copy = async () => {
    if (missing.length) {
      setCopyState('blocked')
      setStatus(`還差 ${missing.map((v) => `「${v.label}」`).join('、')} 沒填，填好就能複製。`)
      document.getElementById(`var-${missing[0].key}`)?.focus()
      return
    }
    const ok = await copyText(assembled.text)
    if (!ok) {
      setStatus('瀏覽器擋住了剪貼簿，請手動選取預覽文字複製。')
      return
    }
    setCopyState('done')
    setChanged(null)
    flash('已複製，貼到 ChatGPT、Gemini 或 Midjourney 就能用')
    window.setTimeout(() => setCopyState((s) => (s === 'done' ? 'idle' : s)), 1800)
  }

  const saveCopy = () => {
    const r: Recipe = { ...clone(working), id: `mine-${Date.now().toString(36)}`, title: `${working.title}（我的版本）`, source: working.source, createdAt: new Date().toISOString() }
    setMine((m) => [r, ...m])
    setWorking(r)
    flash('已存到「我的配方」')
  }

  const remove = () => {
    if (!window.confirm(`刪除「${working.title}」？這個動作無法復原。`)) return
    setMine((m) => m.filter((x) => x.id !== working.id))
    setFavorites((f) => f.filter((x) => x !== working.id))
    setWorking(clone(BUILTIN[0]))
    flash('已刪除')
  }

  const toggleFav = (id: string) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))

  const imported = (r: Recipe) => {
    setMine((m) => [r, ...m])
    setWorking(r)
    setTab('mine')
    setChanged(null)
    setCopyState('idle')
    setStatus('')
    flash(`已匯入：${r.blocks.length} 個積木${r.variables.length ? `、${r.variables.length} 個變數` : ''}`)
  }

  const tabs: { id: Tab; label: string; n?: number }[] = [
    ...(COMMUNITY.length ? [{ id: 'popular' as const, label: '熱門', n: COMMUNITY.length }] : []),
    { id: 'library', label: '配方庫', n: ALL_RECIPES.length },
    { id: 'favorites', label: '收藏', n: favorites.length },
    { id: 'mine', label: '我的配方', n: mine.length },
    { id: 'import', label: '匯入' },
  ]

  const emptyHint =
    tab === 'favorites' ? (
      <>還沒有收藏。點配方旁邊的星號，常用的就會出現在這裡。</>
    ) : tab === 'mine' ? (
      <>
        還沒有自己的配方。可以<button onClick={() => setTab('import')}>匯入一段收藏的 prompt</button>，或是在編輯後按「另存為我的配方」。
      </>
    ) : (
      <>目前沒有配方。</>
    )

  return (
    <div className="app">
      <header className="topbar">
        <span className="wordmark">Prompt Studio</span>
        <nav className="tabs" aria-label="主要">
          {tabs.map((t) => (
            <button
              key={t.id}
              className="tab"
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => {
                setTab(t.id)
                setShowLib(t.id !== 'import')
              }}
            >
              {t.label}
              {t.n !== undefined && t.n > 0 && <span className="n">{t.n}</span>}
            </button>
          ))}
        </nav>
        <button className="icon-btn mobile-only" aria-label="搜尋" aria-expanded={searchOpen} onClick={() => { setSearchOpen(!searchOpen); setShowLib(true) }}>
          <Search size={18} />
        </button>
        <label className={`search${searchOpen ? ' open' : ''}`}>
          <Search size={15} />
          <span className="vh">搜尋配方</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜尋配方、風格、標籤" />
        </label>
        <AppearanceMenu {...appearance} />
      </header>

      <div className={`work${showLib ? ' show-lib' : ''}`}>
        <Library
          title={tabs.find((t) => t.id === tab)?.label ?? '配方庫'}
          recipes={tab === 'import' ? mine : list}
          currentId={working.id}
          favorites={favorites}
          modeFilter={modeFilter}
          query={query}
          showReactions={tab === 'popular'}
          onModeFilter={setModeFilter}
          onOpen={open}
          onToggleFav={toggleFav}
          emptyHint={emptyHint}
        />

        {tab === 'import' ? (
          <ImportPanel onImported={imported} />
        ) : (
          <>
            <Editor
              recipe={working}
              isMine={isMine}
              dirty={dirty}
              missing={new Set(missing.map((v) => v.key))}
              linkedBlock={hoverBlock}
              onHoverBlock={setHoverBlock}
              onChange={update}
              onReset={() => original && open(original)}
              onSaveCopy={saveCopy}
              onDelete={remove}
            />
            <button className="btn mobile-only show-lib-btn" onClick={() => setShowLib(true)}>
              <LibraryIcon size={14} /> 換配方
            </button>
          </>
        )}

        <WallLabel
          recipe={working}
          assembled={assembled}
          format={format}
          missing={missing}
          linkedBlock={hoverBlock}
          changedBlock={changed}
          copyState={copyState}
          status={status}
          onFormat={setFormat}
          onHoverBlock={setHoverBlock}
          onNoticed={() => setChanged(null)}
          onCopy={copy}
        />
      </div>

      <div className={`toast${toast ? ' show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  )
}
