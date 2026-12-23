import { ArrowLeft, Plus, Search } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Toast } from './app/Toast'
import { useCopyPrompt } from './app/useCopyPrompt'
import { useMedia } from './app/useMedia'
import { useRecipes } from './app/useRecipes'
import { useRoute } from './app/useRoute'
import { ToastContext, useToast } from './app/useToast'
import { useWorkingRecipe } from './app/useWorkingRecipe'
import { AppearanceMenu } from './components/AppearanceMenu'
import { Editor, EDITOR_VIEWS, type EditorHandle, type EditorView } from './components/Editor'
import type { Locale } from './i18n'
import { Entry } from './components/Entry'
import { Gallery } from './components/Gallery'
import { ImportPanel } from './components/ImportPanel'
import { LanguageMenu } from './components/LanguageMenu'
import { PlateFrame } from './components/PlateFrame'
import { Result } from './components/Result'
import { Sketch } from './components/Sketch'
import { WallLabel } from './components/WallLabel'
import { assemble, missingVars } from './core/assemble'
import { isBlank, newDraft } from './core/defaults'
import { optionOf } from './core/blocks'
import { booleanFrom, FORMATS, oneOf } from './core/persisted'
import { resultCropped, sceneOf, sketchSpec, type SketchSpec } from './core/sketch'
import { inOccasion, occasionsOf, OCCASIONS, type ShownOccasion } from './core/taxonomy'
import type { OutputFormat, Recipe } from './core/types'
import { ALL_RECIPES } from './data/recipes'
import type { View } from './route'
import { useStored } from './store'
import { useAppearance } from './theme'
import { msg, recipeSummary, recipeTitle, varLabel } from './i18n'
import { useLocale } from './i18n/useLocale'

const clone = (r: Recipe): Recipe => JSON.parse(JSON.stringify(r))

/** Where the editor becomes one column (styles.css): the plate moves from over the prompt to above the editor. */
const NARROW = '(max-width: 900px)'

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
  const narrow = useMedia(NARROW)
  const [view, go] = useRoute()
  const { mine, favorites, saveMine, addMine, removeMine, toggleFavorite } = useRecipes()
  // A favorite whose recipe is gone (deleted elsewhere, or retired from the library) is not counted or listed.
  const favoriteRecipes = useMemo(() => [...mine, ...ALL_RECIPES].filter((r) => favorites.includes(r.id)), [mine, favorites])
  const { working, isMine, isDraft, dirty, result: libraryResult, open: openRecipe, edit, revert: revertRecipe } = useWorkingRecipe(mine, saveMine)
  const [format, setFormat] = useStored<OutputFormat>('format', 'paragraph', { read: oneOf(FORMATS) })
  const [promptOpen, setPromptOpen] = useStored<boolean>('promptOpen', false, { read: booleanFrom })
  const [editorView, setEditorView] = useStored<EditorView>('editorView', 'steps', { read: oneOf(EDITOR_VIEWS) })
  const { toast, toaster, hold, release } = useToast()
  const [query, setQuery] = useState('')
  const [hoverBlock, setHoverBlock] = useState<number | null>(null)
  const [changed, setChanged] = useState<number | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  /** The scene picked for a library recipe's sketch: a view choice that leaves the recipe as it is. */
  const [scene, setScene] = useState<ShownOccasion | undefined>(undefined)
  // A library recipe with a result can show its sketch instead, to see what an edit changes. A view choice, reset on opening another.
  const [sketchOver, setSketchOver] = useState(false)
  /** Where the editor's back link returns to. */
  const [from, setFrom] = useState<View>({ name: 'start' })
  /** Each recipe opened gets an editor of its own: its step, notes and open text boxes start over. */
  const [session, setSession] = useState(0)
  const editor = useRef<EditorHandle>(null)

  const assembled = useMemo(() => assemble(working, format), [working, format])
  const missing = useMemo(() => missingVars(working), [working])
  const copying = useCopyPrompt({
    recipe: working,
    assembled,
    format,
    missing,
    onMissing: (v) => editor.current?.showVar(v.key),
    onCopied: (said) => {
      setChanged(null)
      toaster.show(said)
    },
  })
  const occasionShown = from.name === 'gallery' && from.occasion !== 'all' ? from.occasion : undefined
  // The user's own recipes and drafts keep their scene in their occasions; a library recipe's is only a view.
  const ownRecipe = isMine || isDraft
  const specKey = useMemo(
    () => JSON.stringify(sketchSpec(working, ownRecipe ? undefined : (scene ?? occasionShown))),
    [working, ownRecipe, scene, occasionShown],
  )
  // One spec object per drawing: an edit the plate does not show (a title, a word it does not draw) leaves the plate alone.
  const spec = useMemo(() => JSON.parse(specKey) as SketchSpec, [specKey])
  const pickScene = (o: ShownOccasion) => (ownRecipe ? update({ ...working, occasions: [o] }) : setScene(o))
  // A library recipe with a result shows that image; the user's own recipes and drafts show their sketch.
  const hasResult = !!libraryResult
  const result = !sketchOver ? libraryResult : undefined
  const resultCaption = (dirty ? m.plate.resultChanged : m.plate.resultMade) + (result && resultCropped(result, spec) ? m.plate.cropped : '')
  const title = recipeTitle(working)
  const plate = result ? (
    <Result result={result} spec={spec} label={m.plate.resultAlt(title)} />
  ) : (
    <Sketch spec={spec} label={m.plate.sketchAlt(title)} />
  )
  // Drawn only where it shows: above the editor on a narrow screen, else over the folded prompt.
  const plateFigure = (caption: string, className = 'plate-figure') => (
    <figure className={className}>
      <PlateFrame drawing={specKey}>{plate}</PlateFrame>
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
  /** While the top bar's search narrows a page, its head offers the way back to everything (on mobile the field is folded away). */
  const clearSearch = q ? (
    <button className="clear-search" onClick={() => setQuery('')}>
      {m.gallery.clearSearch}
    </button>
  ) : null

  /** Another recipe in the editor (or the same one reverted): view choices, marks and the editor itself start over. */
  const reset = () => {
    setScene(undefined)
    setSketchOver(false)
    setChanged(null)
    setHoverBlock(null)
    copying.clear()
    setSession((n) => n + 1)
  }

  /** The toast whose 復原 reopens what the last recipe opened closed; it goes at the next edit. */
  const reopen = useRef(0)

  const update = (r: Recipe, changedBlock?: number | null) => {
    if (reopen.current) toaster.close(reopen.current)
    reopen.current = 0
    edit(r)
    copying.clear()
    if (changedBlock !== undefined) setChanged(changedBlock)
  }

  /**
   * Puts another recipe in the editor. Work that lives only in the open one (a draft with something in it, a library
   * recipe's edits) is not lost without a word: the toast names it, and its 復原 brings it back.
   */
  const replace = (next: Recipe, imported?: { blocks: number; variables: number }) => {
    const before = working
    // The name of the work that would be lost, if any.
    const lost = isDraft ? (isBlank(before) ? undefined : before.title.trim() || m.untitled) : dirty ? recipeTitle(before) : undefined
    openRecipe(next)
    reset()
    if (!lost) {
      if (imported) toaster.show(m.recipe.imported(imported.blocks, imported.variables))
      return
    }
    reopen.current = toaster.show(imported ? m.recipe.importedOver(imported.blocks, imported.variables, lost) : m.recipe.closed(lost), {
      action: {
        label: m.editor.undo,
        run: () => {
          reopen.current = 0
          openRecipe(before)
          reset()
          go({ name: 'edit' })
        },
      },
    })
  }

  const open = (r: Recipe) => {
    // The recipe already open keeps its edits.
    if (r.id !== working.id) replace(clone(r))
    if (view.name !== 'edit') setFrom(view)
    go({ name: 'edit' })
  }

  /** 還原: a library recipe back as the library has it. */
  const revert = () => {
    revertRecipe()
    reset()
  }

  const create = () => {
    const occasion = view.name === 'gallery' && view.occasion !== 'all' ? view.occasion : undefined
    replace(newDraft(occasion ? [occasion] : []))
    if (view.name !== 'edit') setFrom(view)
    go({ name: 'edit' })
  }

  const saveCopy = () => {
    // A copy of a library recipe is named in the language it was saved in, and keeps that name.
    const title = isDraft ? working.title.trim() || m.untitled : `${recipeTitle(working)}${m.recipe.mineSuffix}`
    // The library's result image belongs to the library recipe: a copy is the user's own, drawn as a sketch.
    // The scene the library recipe's sketch was showing (picked, or the gallery's) becomes the copy's own.
    const shown = ownRecipe ? undefined : (scene ?? occasionShown)
    // Like its name, its summary and variable labels are kept in the language it was saved in.
    const r: Recipe = {
      ...clone(working),
      ...(shown ? { occasions: [shown] } : {}),
      summary: recipeSummary(working),
      variables: working.variables.map((v) => ({ ...v, label: varLabel(working, v) })),
      result: undefined,
      id: `mine-${Date.now().toString(36)}`,
      title,
      createdAt: new Date().toISOString(),
    }
    addMine(r)
    openRecipe(r)
    toaster.show(m.recipe.saved)
  }

  const remove = () => {
    if (!window.confirm(m.recipe.confirmDelete(title))) return
    removeMine(working.id)
    openRecipe(newDraft())
    toaster.show(m.recipe.deleted)
    go(from)
  }

  const imported = (r: Recipe) => {
    addMine(r)
    replace(r, { blocks: r.blocks.length, variables: r.variables.length })
    setFrom({ name: 'mine' })
    go({ name: 'edit' })
  }

  /** A toast says what just happened, in the language it was said in: a new language starts without it. */
  const changeLocale = (l: Locale) => {
    language.setLocale(l)
    toaster.close()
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
    { id: 'favorites' as const, label: m.nav.favorites, n: favoriteRecipes.length, view: { name: 'favorites' } as View },
    { id: 'mine' as const, label: m.nav.mine, n: mine.length, view: { name: 'mine' } as View },
    { id: 'import' as const, label: m.nav.import, view: { name: 'import' } as View },
  ]

  const back = from.name === 'gallery' ? m.nav.library : from.name === 'favorites' ? m.nav.favorites : from.name === 'mine' ? m.nav.mine : from.name === 'import' ? m.nav.import : m.nav.home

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
            <p>
              {occ ? m.gallery.occasionLine(occ.label, occ.hint) : ''}
              {pool.length ? m.gallery.count(pool.length) : ''}
              {clearSearch}
            </p>
          </header>
        }
        recipes={pool}
        occasion={occ?.id}
        occasionFilter={{ value: view.occasion, onChange: (o) => go({ name: 'gallery', occasion: o }, true) }}
        favorites={favorites}
        query={query.trim()}
        onOpen={open}
        onToggleFav={toggleFavorite}
        emptyHint={
          ALL_RECIPES.length
            ? twoActions(m.gallery.emptyOccasion, () => go({ name: 'gallery', occasion: 'all' }, true), create)
            : twoActions(m.gallery.emptyLibrary, create, () => go({ name: 'import' }))
        }
      />
    )
  } else if (view.name === 'favorites' || view.name === 'mine') {
    const pool = (view.name === 'mine' ? mine : favoriteRecipes).filter(matches)
    page = (
      <Gallery
        key={view.name}
        head={
          <header className="page-head">
            <h1>{view.name === 'mine' ? m.nav.mine : m.nav.favorites}</h1>
            <p>{view.name === 'mine' ? m.gallery.mineLede : m.gallery.favoritesLede}</p>
            {q && (
              <p>
                {m.gallery.filtered(query.trim())}
                {clearSearch}
              </p>
            )}
          </header>
        }
        recipes={pool}
        favorites={favorites}
        query={query.trim()}
        onOpen={open}
        onToggleFav={toggleFavorite}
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
          <button className="back" onClick={() => go(from)}>
            <ArrowLeft size={14} /> {back}
          </button>
          {narrow && plateFigure(m.plate.captionShort, 'plate-figure mobile-only')}
          <Editor
            key={session}
            ref={editor}
            recipe={working}
            isMine={isMine}
            isDraft={isDraft}
            dirty={dirty}
            missing={new Set(missing.map((v) => v.key))}
            linkedBlock={hoverBlock}
            onHoverBlock={setHoverBlock}
            onChange={update}
            onReset={revert}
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
          copyState={copying.copyState}
          status={copying.status}
          promptOpen={promptOpen}
          onTogglePrompt={() => setPromptOpen(!promptOpen)}
          plate={narrow || promptOpen ? undefined : plateFigure(m.plate.captionLong)}
          onFormat={setFormat}
          onHoverBlock={setHoverBlock}
          onNoticed={() => setChanged(null)}
          onCopy={copying.copy}
        />
      </div>
    )

  return (
    <ToastContext value={toaster}>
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
          <LanguageMenu locale={language.locale} setLocale={changeLocale} />
          <AppearanceMenu {...appearance} />
        </header>
        {/* Right under the top bar in reading order too, as it is on screen, so its 復原 is a few stops away. */}
        <Toast toast={toast} onClose={toaster.close} onHold={hold} onRelease={release} />

        {page}
      </div>
    </ToastContext>
  )
}
