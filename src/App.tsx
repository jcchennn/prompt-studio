import { ArrowLeft, Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AppearanceMenu } from './components/AppearanceMenu'
import { Editor, type EditorView } from './components/Editor'
import { Entry } from './components/Entry'
import { Gallery } from './components/Gallery'
import { ImportPanel } from './components/ImportPanel'
import { Result } from './components/Result'
import { Sketch } from './components/Sketch'
import { WallLabel } from './components/WallLabel'
import { assemble, hasCJK, missingVars } from './core/assemble'
import { newDraft } from './core/defaults'
import { BLOCK_BY_KIND } from './core/blocks'
import { resultCropped, sceneOf, sketchSpec } from './core/sketch'
import { inOccasion, isOccasion, OCCASION_OF, occasionsOf, OCCASIONS, type ShownOccasion } from './core/taxonomy'
import type { OutputFormat, Recipe } from './core/types'
import { ALL_RECIPES } from './data/recipes'
import { copyText, useStored } from './store'
import { canTranslate, prepareTranslator, translatedNow, translateReady, translatorReady, warmUp } from './translate'
import { useAppearance } from './theme'

/** Views live in the hash so the browser's back button works; the app stays a single page. */
type View =
  | { name: 'start' }
  | { name: 'gallery'; occasion: ShownOccasion | 'all' }
  | { name: 'favorites' }
  | { name: 'mine' }
  | { name: 'import' }
  | { name: 'edit' }

function parseHash(hash: string): View {
  const key = hash.replace(/^#\/?/, '')
  if (key === 'all') return { name: 'gallery', occasion: 'all' }
  // A link to a retired occasion (#/pet, #/everyday, #/milestone) opens the one it folded into; #/general, every recipe.
  if (isOccasion(key)) return { name: 'gallery', occasion: OCCASION_OF[key] === 'any' ? 'all' : (OCCASION_OF[key] as ShownOccasion) }
  if (key === 'favorites' || key === 'mine' || key === 'import' || key === 'edit') return { name: key }
  return { name: 'start' }
}

const hashOf = (v: View) => `#/${v.name === 'start' ? '' : v.name === 'gallery' ? v.occasion : v.name}`

function useView() {
  const [view, setView] = useState<View>(() => parseHash(location.hash))
  useEffect(() => {
    const onHash = () => {
      const v = parseHash(location.hash)
      // A retired occasion's link is rewritten to the one it folded into, without a new history entry.
      if (v.name === 'gallery' && location.hash !== hashOf(v)) history.replaceState(null, '', hashOf(v))
      setView(v)
    }
    onHash()
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  /** `replace` swaps the current entry (a filter click) instead of adding a page to go back through. */
  const go = (v: View, replace = false) => {
    if (location.hash !== hashOf(v)) {
      if (replace) history.replaceState(null, '', hashOf(v))
      else location.hash = hashOf(v)
    }
    setView(v)
    if (!replace) window.scrollTo(0, 0)
  }
  return [view, go] as const
}

const clone = (r: Recipe): Recipe => JSON.parse(JSON.stringify(r))

function searchable(r: Recipe) {
  const parts = r.blocks.flatMap((b) => {
    const def = b.kind === 'custom' ? undefined : BLOCK_BY_KIND[b.kind]
    return [b.text ?? '', ...b.options.map((id) => def?.options.find((o) => o.id === id)?.label ?? '')]
  })
  const occasions = occasionsOf(r).map((id) => OCCASIONS.find((o) => o.id === id)?.label)
  return [r.title, r.summary, r.source.author, ...r.tags, ...occasions, ...parts].join(' ').toLowerCase()
}

export default function App() {
  const appearance = useAppearance()
  const [view, go] = useView()
  const [mine, setMine] = useStored<Recipe[]>('mine', [])
  const [favorites, setFavorites] = useStored<string[]>('favorites', [])
  const [format, setFormat] = useStored<OutputFormat>('format', 'paragraph')
  const [working, setWorking] = useStored<Recipe>('working', newDraft())
  const [promptOpen, setPromptOpen] = useStored<boolean>('promptOpen', false)
  const [editorView, setEditorView] = useStored<EditorView>('editorView', 'steps')
  const [query, setQuery] = useState('')
  const [hoverBlock, setHoverBlock] = useState<number | null>(null)
  const [changed, setChanged] = useState<number | null>(null)
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'blocked'>('idle')
  const [status, setStatus] = useState('')
  const [toast, setToast] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  /** The scene picked for a library recipe's sketch: a view choice that leaves the recipe as it is. */
  const [scene, setScene] = useState<ShownOccasion | undefined>(undefined)
  // A library recipe with a result can show its sketch instead, to see what an edit changes. A view choice, reset on opening another.
  const [sketchOver, setSketchOver] = useState(false)
  /** Where the editor's back link returns to. */
  const [from, setFrom] = useState<View>({ name: 'start' })
  const timer = useRef<number | undefined>(undefined)

  const isMine = mine.some((r) => r.id === working.id)
  const isDraft = working.id.startsWith('draft-')
  const original = useMemo(() => [...ALL_RECIPES, ...mine].find((r) => r.id === working.id), [working.id, mine])
  const dirty = !!original && !isMine && JSON.stringify(original) !== JSON.stringify(working)

  const assembled = useMemo(() => assemble(working, format), [working, format])
  const missing = useMemo(() => missingVars(working), [working])
  const occasionShown = from.name === 'gallery' && from.occasion !== 'all' ? from.occasion : undefined
  // The user's own recipes and drafts keep their scene in their occasions; a library recipe's is only a view.
  const ownRecipe = isMine || isDraft
  const spec = useMemo(() => sketchSpec(working, ownRecipe ? undefined : (scene ?? occasionShown)), [working, ownRecipe, scene, occasionShown])
  const pickScene = (o: ShownOccasion) => (ownRecipe ? update({ ...working, occasions: [o] }) : setScene(o))
  // Remounting on change replays the short redraw fade, so the user sees the plate follow each edit.
  const specKey = useMemo(() => JSON.stringify(spec), [spec])
  // A library recipe with a result shows that image; the user's own recipes and drafts show their sketch.
  const hasResult = !isMine && !isDraft && !!working.result
  const result = hasResult && !sketchOver ? working.result : undefined
  const resultCaption =
    (dirty ? 'AI 成果・用原本的配方生成，你調整過，結果會不同' : 'AI 成果・用這份配方實際生成的圖') +
    (result && resultCropped(result, spec) ? '；依版面裁切' : '')
  const plate = result ? (
    <Result key={specKey} result={result} spec={spec} label={`「${working.title}」的 AI 成果`} />
  ) : (
    <Sketch key={specKey} spec={spec} label={`示意圖：${working.title || '未命名配方'}`} />
  )
  const plateFigure = (caption: string, className = 'plate-figure') => (
    <figure className={className}>
      <span className="frame">{plate}</span>
      <figcaption>{result ? resultCaption : caption}</figcaption>
      {hasResult && (
        <div className="textfilter scene-switch" role="group" aria-label="成果或示意圖">
          <span>顯示</span>
          <button aria-pressed={!sketchOver} onClick={() => setSketchOver(false)}>
            AI 成果
          </button>
          <button aria-pressed={sketchOver} onClick={() => setSketchOver(true)}>
            示意圖
          </button>
        </div>
      )}
      {!result && (
        <div className="textfilter scene-switch" role="group" aria-label="示意圖場景">
          <span>示意場景</span>
          {OCCASIONS.map((o) => (
            <button key={o.id} aria-pressed={sceneOf(spec) === o.id} onClick={() => pickScene(o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      )}
    </figure>
  )

  const q = query.trim().toLowerCase()
  const matches = (r: Recipe) => !q || searchable(r).includes(q)

  const flash = (msg: string) => {
    setToast(msg)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 2200)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const reset = () => {
    setScene(undefined)
    setSketchOver(false)
    setChanged(null)
    setCopyState('idle')
    setStatus('')
  }

  const update = (r: Recipe, changedBlock?: number) => {
    setWorking(r)
    setCopyState('idle')
    setStatus('')
    if (changedBlock !== undefined) setChanged(changedBlock)
    if (isMine) setMine((m) => m.map((x) => (x.id === r.id ? r : x)))
  }

  const open = (r: Recipe) => {
    setWorking(clone(r))
    reset()
    if (view.name !== 'edit') setFrom(view)
    go({ name: 'edit' })
  }

  const create = () => {
    const occasion = view.name === 'gallery' && view.occasion !== 'all' ? view.occasion : undefined
    setWorking(newDraft(occasion ? [occasion] : []))
    reset()
    if (view.name !== 'edit') setFrom(view)
    go({ name: 'edit' })
  }

  // Midjourney copies get their Chinese translated: start while the user is still editing, so the copy is instant.
  useEffect(() => {
    if (format !== 'midjourney' || !hasCJK(assembled.text)) return
    const t = window.setTimeout(() => void warmUp(assembled.text), 500)
    return () => window.clearTimeout(t)
  }, [format, assembled.text])

  const copy = async () => {
    if (missing.length) {
      setCopyState('blocked')
      setStatus(`還差 ${missing.map((v) => `「${v.label}」`).join('、')} 沒填，填好就能複製。`)
      document.getElementById(`var-${missing[0].key}`)?.focus()
      return
    }
    let text = assembled.text
    let done = '已複製，貼到 ChatGPT、Gemini 或 Midjourney 就能用'
    // Midjourney reads Chinese poorly: its copy gets the Chinese parts in English, translated in the browser.
    let startTranslator = false
    if (format === 'midjourney' && hasCJK(text)) {
      const ahead = canTranslate() ? translatedNow(text) : null
      const now = ahead ?? (translatorReady() ? await translateReady(text) : null)
      if (now) {
        text = now
        done = '已複製，中文已翻成英文'
      } else if (canTranslate()) {
        // A model download must not hold the copy: copy as is, then start it.
        startTranslator = true
        done = '已複製，中文先照原樣保留：瀏覽器正在準備翻譯，稍後再按一次複製就會翻成英文'
      } else done = '已複製；這個瀏覽器不能自動翻譯，中文照原樣保留'
    }
    const ok = await copyText(text)
    if (startTranslator) prepareTranslator(text)
    if (!ok) {
      setStatus('瀏覽器擋住了剪貼簿，請手動選取預覽文字複製。')
      return
    }
    setCopyState('done')
    setChanged(null)
    flash(done)
    window.setTimeout(() => setCopyState((s) => (s === 'done' ? 'idle' : s)), 1800)
  }

  const saveCopy = () => {
    const title = isDraft ? working.title.trim() || '未命名配方' : `${working.title}（我的版本）`
    // The library's result image belongs to the library recipe: a copy is the user's own, drawn as a sketch.
    // A scene picked for the library recipe's sketch becomes the copy's own.
    const r: Recipe = { ...clone(working), ...(scene && !ownRecipe ? { occasions: [scene] } : {}), result: undefined, id: `mine-${Date.now().toString(36)}`, title, createdAt: new Date().toISOString() }
    setMine((m) => [r, ...m])
    setWorking(r)
    flash('已存到「我的配方」')
  }

  const remove = () => {
    if (!window.confirm(`刪除「${working.title}」？這個動作無法復原。`)) return
    setMine((m) => m.filter((x) => x.id !== working.id))
    setFavorites((f) => f.filter((x) => x !== working.id))
    setWorking(newDraft())
    flash('已刪除')
    go(from.name === 'edit' ? { name: 'mine' } : from)
  }

  const toggleFav = (id: string) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))

  const imported = (r: Recipe) => {
    setMine((m) => [r, ...m])
    setWorking(r)
    reset()
    setFrom({ name: 'mine' })
    go({ name: 'edit' })
    flash(`已匯入：${r.blocks.length} 個積木${r.variables.length ? `、${r.variables.length} 個變數` : ''}`)
  }

  const search = (value: string) => {
    setQuery(value)
    if (value.trim() && view.name !== 'gallery' && view.name !== 'favorites' && view.name !== 'mine') go({ name: 'gallery', occasion: 'all' })
  }

  // The tab a view belongs to; the editor belongs to wherever it was opened from. The home page has no tab.
  const section = (v: View): 'home' | 'library' | 'favorites' | 'mine' | 'import' =>
    v.name === 'favorites' || v.name === 'mine' || v.name === 'import' ? v.name : v.name === 'edit' ? section(from) : v.name === 'start' ? 'home' : 'library'
  const current = section(view)
  const tabs = [
    { id: 'library' as const, label: '配方庫', view: { name: 'gallery', occasion: 'all' } as View },
    { id: 'favorites' as const, label: '收藏', n: favorites.length, view: { name: 'favorites' } as View },
    { id: 'mine' as const, label: '我的配方', n: mine.length, view: { name: 'mine' } as View },
    { id: 'import' as const, label: '匯入', view: { name: 'import' } as View },
  ]

  const back = from.name === 'gallery' ? '配方庫' : from.name === 'favorites' ? '收藏' : from.name === 'mine' ? '我的配方' : '首頁'

  let page: React.ReactNode
  if (view.name === 'start') page = <Entry onBrowse={() => go({ name: 'gallery', occasion: 'all' })} onNew={create} />
  else if (view.name === 'gallery') {
    const occ = OCCASIONS.find((o) => o.id === view.occasion)
    const pool = ALL_RECIPES.filter((r) => (view.occasion === 'all' || inOccasion(r, view.occasion)) && matches(r))
    page = (
      <Gallery
        head={
          <header className="page-head">
            <h1>{q ? `搜尋「${query.trim()}」` : '配方庫'}</h1>
            <p>{occ ? `${occ.label}：${occ.hint}。` : ''}{pool.length ? `${pool.length} 個配方，點一張開始調整。` : ''}</p>
          </header>
        }
        recipes={pool}
        occasion={occ?.id}
        occasionFilter={{ value: view.occasion, onChange: (o) => go({ name: 'gallery', occasion: o }, true) }}
        favorites={favorites}
        query={query.trim()}
        onOpen={open}
        onToggleFav={toggleFav}
        emptyHint={
          ALL_RECIPES.length ? (
            <>
              這種回憶還沒有配方，配方庫正在一份一份補上。可以先<button onClick={() => go({ name: 'gallery', occasion: 'all' }, true)}>看全部配方</button>，或<button onClick={create}>從空白新建</button>。
            </>
          ) : (
            <>
              配方庫正在整理，目前還沒有配方。可以<button onClick={create}>從空白新建</button>，或<button onClick={() => go({ name: 'import' })}>匯入一段收藏的 prompt</button>。
            </>
          )
        }
      />
    )
  } else if (view.name === 'favorites' || view.name === 'mine') {
    const pool = (view.name === 'mine' ? mine : [...mine, ...ALL_RECIPES].filter((r) => favorites.includes(r.id))).filter(matches)
    page = (
      <Gallery
        key={view.name}
        head={
          <header className="page-head">
            <h1>{view.name === 'mine' ? '我的配方' : '收藏'}</h1>
            <p>{view.name === 'mine' ? '自己新建、匯入或另存的配方，存在這個瀏覽器裡。' : '加上星號的配方。'}</p>
          </header>
        }
        recipes={pool}
        favorites={favorites}
        query={query.trim()}
        onOpen={open}
        onToggleFav={toggleFav}
        emptyHint={
          view.name === 'favorites' ? (
            <>還沒有收藏。點配方下方的星號，常用的就會出現在這裡。</>
          ) : (
            <>
              還沒有自己的配方。可以<button onClick={create}>從空白新建</button>、<button onClick={() => go({ name: 'import' })}>匯入一段收藏的 prompt</button>。
            </>
          )
        }
      />
    )
  } else if (view.name === 'import') page = <ImportPanel onImported={imported} />
  else
    page = (
      <div className="work">
        <div className="edit-col">
          <button className="back" onClick={() => go(from.name === 'edit' ? { name: 'start' } : from)}>
            <ArrowLeft size={14} /> {back}
          </button>
          {plateFigure('示意圖・不是 AI 生成的結果', 'plate-figure mobile-only')}
          <Editor
            recipe={working}
            isMine={isMine}
            isDraft={isDraft}
            dirty={dirty}
            missing={new Set(missing.map((v) => v.key))}
            linkedBlock={hoverBlock}
            onHoverBlock={setHoverBlock}
            onChange={update}
            onReset={() => original && open(original)}
            onSaveCopy={saveCopy}
            onDelete={remove}
            view={editorView}
            onView={setEditorView}
            onFinish={() => setPromptOpen(true)}
          />
        </div>

        <WallLabel
          recipe={working}
          assembled={assembled}
          format={format}
          missing={missing}
          linkedBlock={hoverBlock}
          changedBlock={changed}
          copyState={copyState}
          status={status}
          promptOpen={promptOpen}
          onTogglePrompt={() => setPromptOpen(!promptOpen)}
          plate={plateFigure('示意圖・依積木畫出版面、配色和筆觸，不是 AI 生成的結果')}
          onFormat={setFormat}
          onHoverBlock={setHoverBlock}
          onNoticed={() => setChanged(null)}
          onCopy={copy}
        />
      </div>
    )

  return (
    <div className={`app view-${view.name}`}>
      <header className="topbar">
        <button className="wordmark" onClick={() => go({ name: 'start' })}>Prompt Studio</button>
        <button className="btn primary new-btn" onClick={create} aria-label="新建配方">
          <Plus size={15} /> <span className="new-label">新建</span>
        </button>
        <nav className="tabs" aria-label="主要">
          {tabs.map((t) => (
            <button key={t.id} className="tab" aria-current={current === t.id ? 'page' : undefined} onClick={() => go(t.view)}>
              {t.label}
              {t.n !== undefined && t.n > 0 && <span className="n">{t.n}</span>}
            </button>
          ))}
        </nav>
        <button className="icon-btn mobile-only" aria-label="搜尋" aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)}>
          <Search size={18} />
        </button>
        <label className={`search${searchOpen ? ' open' : ''}`}>
          <Search size={15} />
          <span className="vh">搜尋配方</span>
          <input type="search" value={query} onChange={(e) => search(e.target.value)} placeholder="搜尋配方、風格、回憶" />
        </label>
        <AppearanceMenu {...appearance} />
      </header>

      {page}

      <div className={`toast${toast ? ' show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  )
}
