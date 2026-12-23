import { ArrowLeft, Plus, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppearanceMenu } from './components/AppearanceMenu'
import { Editor, EDITOR_VIEWS, type EditorView, type ToastAction } from './components/Editor'
import { Entry } from './components/Entry'
import { Gallery } from './components/Gallery'
import { ImportPanel } from './components/ImportPanel'
import { LanguageMenu } from './components/LanguageMenu'
import { Result } from './components/Result'
import { Sketch } from './components/Sketch'
import { WallLabel } from './components/WallLabel'
import { assemble, missingVars } from './core/assemble'
import { hasCJK } from './core/cjk'
import { newDraft } from './core/defaults'
import { booleanFrom, FORMATS, idsFrom, oneOf, recipeFrom, recipesFrom } from './core/persisted'
import { optionOf } from './core/blocks'
import { resultCropped, sceneOf, sketchSpec } from './core/sketch'
import { inOccasion, occasionsOf, OCCASIONS, type ShownOccasion } from './core/taxonomy'
import type { OutputFormat, Recipe } from './core/types'
import { ALL_RECIPES } from './data/recipes'
import { parseLocation, pathOf, type View } from './route'
import { copyText, useStored } from './store'
import { canTranslate, prepareTranslator, translatedNow, translateReady, translatorReady, warmUp } from './translate'
import { useAppearance } from './theme'
import { msg, recipeSummary, recipeTitle, varLabel } from './i18n'
import { useLocale } from './i18n/useLocale'

const BASE = import.meta.env.BASE_URL
const TOAST_MS = 2200
/** Long enough to read the line and reach its button. */
const ACTION_TOAST_MS = 6000

interface Toast {
  text: string
  action?: ToastAction
}
const here = () => parseLocation(location.pathname, location.hash, BASE)

function useView() {
  const [view, setView] = useState<View>(here)
  useEffect(() => {
    const onPop = () => {
      const v = here()
      // An old hash link, a retired occasion or an unknown path is rewritten to the view's own path, without a new history entry.
      if (location.pathname !== pathOf(v, BASE) || location.hash) history.replaceState(null, '', pathOf(v, BASE))
      setView(v)
    }
    onPop()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  /** `replace` swaps the current entry (a filter click) instead of adding a page to go back through. */
  const go = (v: View, replace = false) => {
    const path = pathOf(v, BASE)
    if (location.pathname !== path) {
      if (replace) history.replaceState(null, '', path)
      else history.pushState(null, '', path)
    }
    setView(v)
    if (!replace) window.scrollTo(0, 0)
  }
  return [view, go] as const
}

const clone = (r: Recipe): Recipe => JSON.parse(JSON.stringify(r))

/** An empty state that offers two ways on: its copy reads before, button, between, button, after (src/i18n). */
function twoActions([before, first, between, second, after]: string[], onFirst: () => void, onSecond: () => void) {
  return (
    <>
      {before}
      <button onClick={onFirst}>{first}</button>
      {between}
      <button onClick={onSecond}>{second}</button>
      {after}
    </>
  )
}

function searchable(r: Recipe) {
  const parts = r.blocks.flatMap((b) => [b.text ?? '', ...b.options.map((id) => optionOf(b.kind, id)?.label ?? '')])
  const occasions = occasionsOf(r).map((id) => OCCASIONS.find((o) => o.id === id)?.label)
  // Both names of a built-in recipe are found, whichever language the interface is in.
  return [r.title, recipeTitle(r), r.summary, recipeSummary(r), r.source.author, ...r.tags, ...occasions, ...parts].join(' ').toLowerCase()
}

export default function App() {
  // First, so every label read below is in the chosen language.
  const language = useLocale()
  const m = msg()
  const appearance = useAppearance()
  const [view, go] = useView()
  const [mine, setMine] = useStored<Recipe[]>('mine', [], { read: recipesFrom })
  const [favorites, setFavorites] = useStored<string[]>('favorites', [], { read: idsFrom })
  const [format, setFormat] = useStored<OutputFormat>('format', 'paragraph', { read: oneOf(FORMATS) })
  // The open recipe is this tab's own: another tab may have another open.
  const [working, setWorking] = useStored<Recipe>('working', () => newDraft(), { sync: false, read: recipeFrom })
  const [promptOpen, setPromptOpen] = useStored<boolean>('promptOpen', false, { read: booleanFrom })
  const [editorView, setEditorView] = useStored<EditorView>('editorView', 'steps', { read: oneOf(EDITOR_VIEWS) })
  const [query, setQuery] = useState('')
  const [hoverBlock, setHoverBlock] = useState<number | null>(null)
  const [changed, setChanged] = useState<number | null>(null)
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'blocked'>('idle')
  const [status, setStatus] = useState('')
  const [toast, setToast] = useState<Toast | null>(null)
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
  const resultCaption = (dirty ? m.plate.resultChanged : m.plate.resultMade) + (result && resultCropped(result, spec) ? m.plate.cropped : '')
  const title = recipeTitle(working)
  const plate = result ? (
    <Result key={specKey} result={result} spec={spec} label={m.plate.resultAlt(title)} />
  ) : (
    <Sketch key={specKey} spec={spec} label={m.plate.sketchAlt(title)} />
  )
  const plateFigure = (caption: string, className = 'plate-figure') => (
    <figure className={className}>
      <span className="frame">{plate}</span>
      <figcaption>{result ? resultCaption : caption}</figcaption>
      {hasResult && (
        <div className="textfilter scene-switch" role="group" aria-label={m.plate.resultOrSketch}>
          <span>{m.plate.show}</span>
          <button aria-pressed={!sketchOver} onClick={() => setSketchOver(false)}>
            {m.plate.result}
          </button>
          <button aria-pressed={sketchOver} onClick={() => setSketchOver(true)}>
            {m.plate.sketch}
          </button>
        </div>
      )}
      {!result && (
        <div className="textfilter scene-switch" role="group" aria-label={m.plate.sceneGroup}>
          <span>{m.plate.scene}</span>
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

  /** Show a toast; an empty message takes it down. One with an action stays longer and waits while pointed at or focused. */
  const flash = useCallback((msg: string, action?: ToastAction) => {
    window.clearTimeout(timer.current)
    if (!msg) return setToast(null)
    setToast({ text: msg, action })
    timer.current = window.setTimeout(() => setToast(null), action ? ACTION_TOAST_MS : TOAST_MS)
  }, [])
  const holdToast = () => window.clearTimeout(timer.current)
  const releaseToast = () => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), TOAST_MS)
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
      setStatus(m.copy.missing(missing.map((v) => varLabel(working, v))))
      document.getElementById(`var-${missing[0].key}`)?.focus()
      return
    }
    let text = assembled.text
    let done = m.copy.done
    // Midjourney reads Chinese poorly: its copy gets the Chinese parts in English, translated in the browser.
    let startTranslator = false
    if (format === 'midjourney' && hasCJK(text)) {
      const ahead = canTranslate() ? translatedNow(text) : null
      const now = ahead ?? (translatorReady() ? await translateReady(text) : null)
      if (now) {
        text = now
        done = m.copy.translated
      } else if (canTranslate()) {
        // A model download must not hold the copy: copy as is, then start it.
        startTranslator = true
        done = m.copy.translating
      } else done = m.copy.noTranslator
    }
    const ok = await copyText(text)
    if (startTranslator) prepareTranslator(text)
    if (!ok) {
      setStatus(m.copy.blocked)
      return
    }
    setCopyState('done')
    setChanged(null)
    flash(done)
    window.setTimeout(() => setCopyState((s) => (s === 'done' ? 'idle' : s)), 1800)
  }

  const saveCopy = () => {
    // A copy of a library recipe is named in the language it was saved in, and keeps that name.
    const title = isDraft ? working.title.trim() || m.untitled : `${recipeTitle(working)}${m.recipe.mineSuffix}`
    // The library's result image belongs to the library recipe: a copy is the user's own, drawn as a sketch.
    // A scene picked for the library recipe's sketch becomes the copy's own.
    const r: Recipe = { ...clone(working), ...(scene && !ownRecipe ? { occasions: [scene] } : {}), result: undefined, id: `mine-${Date.now().toString(36)}`, title, createdAt: new Date().toISOString() }
    setMine((m) => [r, ...m])
    setWorking(r)
    flash(m.recipe.saved)
  }

  const remove = () => {
    if (!window.confirm(m.recipe.confirmDelete(title))) return
    setMine((m) => m.filter((x) => x.id !== working.id))
    setFavorites((f) => f.filter((x) => x !== working.id))
    setWorking(newDraft())
    flash(m.recipe.deleted)
    go(from.name === 'edit' ? { name: 'mine' } : from)
  }

  const toggleFav = (id: string) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))

  const imported = (r: Recipe) => {
    setMine((m) => [r, ...m])
    setWorking(r)
    reset()
    setFrom({ name: 'mine' })
    go({ name: 'edit' })
    flash(m.recipe.imported(r.blocks.length, r.variables.length))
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
    { id: 'library' as const, label: m.nav.library, view: { name: 'gallery', occasion: 'all' } as View },
    { id: 'favorites' as const, label: m.nav.favorites, n: favorites.length, view: { name: 'favorites' } as View },
    { id: 'mine' as const, label: m.nav.mine, n: mine.length, view: { name: 'mine' } as View },
    { id: 'import' as const, label: m.nav.import, view: { name: 'import' } as View },
  ]

  const back = from.name === 'gallery' ? m.nav.library : from.name === 'favorites' ? m.nav.favorites : from.name === 'mine' ? m.nav.mine : m.nav.home

  let page: React.ReactNode
  if (view.name === 'start') page = <Entry onBrowse={() => go({ name: 'gallery', occasion: 'all' })} onNew={create} />
  else if (view.name === 'gallery') {
    const occ = OCCASIONS.find((o) => o.id === view.occasion)
    const pool = ALL_RECIPES.filter((r) => (view.occasion === 'all' || inOccasion(r, view.occasion)) && matches(r))
    page = (
      <Gallery
        head={
          <header className="page-head">
            <h1>{q ? m.gallery.search(query.trim()) : m.nav.library}</h1>
            <p>{occ ? m.gallery.occasionLine(occ.label, occ.hint) : ''}{pool.length ? m.gallery.count(pool.length) : ''}</p>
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
          ALL_RECIPES.length
            ? twoActions(m.gallery.emptyOccasion, () => go({ name: 'gallery', occasion: 'all' }, true), create)
            : twoActions(m.gallery.emptyLibrary, create, () => go({ name: 'import' }))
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
            <h1>{view.name === 'mine' ? m.nav.mine : m.nav.favorites}</h1>
            <p>{view.name === 'mine' ? m.gallery.mineLede : m.gallery.favoritesLede}</p>
          </header>
        }
        recipes={pool}
        favorites={favorites}
        query={query.trim()}
        onOpen={open}
        onToggleFav={toggleFav}
        emptyHint={
          view.name === 'favorites' ? m.gallery.emptyFavorites : twoActions(m.gallery.emptyMine, create, () => go({ name: 'import' }))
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
          {plateFigure(m.plate.captionShort, 'plate-figure mobile-only')}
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
            onToast={flash}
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
          plate={plateFigure(m.plate.captionLong)}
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
        <button className="btn primary new-btn" onClick={create} aria-label={m.nav.newRecipe}>
          <Plus size={15} /> <span className="new-label">{m.nav.new}</span>
        </button>
        <nav className="tabs" aria-label={m.nav.main}>
          {tabs.map((t) => (
            <button key={t.id} className="tab" aria-current={current === t.id ? 'page' : undefined} onClick={() => go(t.view)}>
              {t.label}
              {t.n !== undefined && t.n > 0 && <span className="n">{t.n}</span>}
            </button>
          ))}
        </nav>
        <button className="icon-btn mobile-only" aria-label={m.nav.search} aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)}>
          <Search size={18} />
        </button>
        <label className={`search${searchOpen ? ' open' : ''}`}>
          <Search size={15} />
          <span className="vh">{m.nav.searchRecipes}</span>
          <input type="search" value={query} onChange={(e) => search(e.target.value)} placeholder={m.nav.searchPlaceholder} />
        </label>
        <LanguageMenu {...language} />
        <AppearanceMenu {...appearance} />
      </header>

      {page}

      <div
        className={`toast${toast ? ' show' : ''}${toast?.action ? ' has-action' : ''}`}
        role="status"
        aria-live="polite"
        onMouseEnter={toast?.action ? holdToast : undefined}
        onMouseLeave={toast?.action ? releaseToast : undefined}
        onFocus={toast?.action ? holdToast : undefined}
        onBlur={toast?.action ? releaseToast : undefined}
      >
        {toast?.text}
        {toast?.action && (
          <button
            className="toast-action"
            onClick={() => {
              toast.action?.run()
              flash('')
            }}
          >
            {toast.action.label}
          </button>
        )}
      </div>
    </div>
  )
}
