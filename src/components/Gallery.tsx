import { Star } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { canvasLabel } from '../core/blocks'
import { credited, creditText } from '../core/credit'
import { sketchSpec } from '../core/sketch'
import { LOOKS, modeLabel, OCCASIONS, type ShownOccasion } from '../core/taxonomy'
import { msg, recipeSummary, recipeTitle } from '../i18n'
import type { Look, Occasion, Recipe, TaskMode } from '../core/types'
import { Result } from './Result'
import { Sketch } from './Sketch'


function ratioOf(r: Recipe) {
  return canvasLabel(r.blocks.find((b) => b.kind === 'format')?.options ?? [])
}

/**
 * A card's frame, which draws its picture once the card comes near the screen: a long gallery (my recipes may
 * hold dozens) does not draw every plate on opening. The frame keeps its size, so nothing moves as it fills.
 */
function CardFrame({ children }: { children: ReactNode }) {
  const frame = useRef<HTMLSpanElement>(null)
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const el = frame.current
    if (near || !el) return
    const watch = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: '50% 0px' })
    watch.observe(el)
    return () => watch.disconnect()
  }, [near])
  return (
    <span ref={frame} className="frame filled">
      {near && children}
    </span>
  )
}

function PlateCard({ recipe, occasion, fav, onOpen, onToggleFav }: { recipe: Recipe; occasion?: Occasion; fav: boolean; onOpen: () => void; onToggleFav: () => void }) {
  const spec = useMemo(() => sketchSpec(recipe, occasion), [recipe, occasion])
  const look = LOOKS.find((l) => l.id === recipe.look)?.label
  const meta = [modeLabel(recipe.mode), ratioOf(recipe), look].filter(Boolean).join(' · ')
  const m = msg()
  const title = recipeTitle(recipe)
  const summary = recipeSummary(recipe)
  return (
    <li className="plate-card">
      <button className="plate-open" onClick={onOpen}>
        {/* The card's meta line names the canvas, so its picture fills the frame; the editor shows the plate at its shape. */}
        <CardFrame>
          {recipe.result ? <Result result={recipe.result} label={m.plate.resultAlt(title)} /> : <Sketch spec={spec} fill />}
        </CardFrame>
        <span className="plate-title">{title}</span>
        <span className="plate-meta">{meta}</span>
        {credited(recipe.source) && <span className="plate-credit">{creditText(recipe.source)}</span>}
        {summary && <span className="plate-sum">{summary}</span>}
      </button>
      <button className="star" aria-pressed={fav} aria-label={fav ? m.gallery.unfavorite(title) : m.gallery.favorite(title)} onClick={onToggleFav}>
        <Star size={15} strokeWidth={1.75} fill={fav ? 'currentColor' : 'none'} />
      </button>
    </li>
  )
}

interface Props {
  head: ReactNode
  recipes: Recipe[]
  occasion?: Occasion
  favorites: string[]
  query: string
  onOpen: (r: Recipe) => void
  onToggleFav: (id: string) => void
  emptyHint: ReactNode
  /** The library's first filter: which memory the recipes are for. Its value lives in the URL. */
  occasionFilter?: { value: ShownOccasion | 'all'; onChange: (o: ShownOccasion | 'all') => void }
}

export function Gallery({ head, recipes, occasion, favorites, query, onOpen, onToggleFav, emptyHint, occasionFilter }: Props) {
  const [look, setLook] = useState<'all' | Look>('all')
  const [mode, setMode] = useState<'all' | TaskMode>('all')
  const looks = LOOKS.filter((l) => recipes.some((r) => r.look === l.id))
  const modes = (['generate', 'transform', 'grade'] as const).filter((m) => recipes.some((r) => r.mode === m))
  // A pick none of these recipes has (another memory or search left it behind, and its row may be gone) does not filter.
  const lookOn = looks.some((l) => l.id === look) ? look : 'all'
  const modeOn = modes.some((x) => x === mode) ? mode : 'all'
  const shown = recipes.filter((r) => (lookOn === 'all' || r.look === lookOn) && (modeOn === 'all' || r.mode === modeOn))
  const m = msg().gallery

  return (
    <main className="page" id="main">
      {head}
      {(occasionFilter || looks.length > 1 || modes.length > 1) && (
        <div className="filters">
          {occasionFilter && (
            <div className="textfilter" role="group" aria-label={m.byOccasion}>
              <span>{m.occasion}</span>
              {[{ id: 'all' as const, label: m.all }, ...OCCASIONS].map((o) => (
                <button key={o.id} aria-pressed={occasionFilter.value === o.id} onClick={() => occasionFilter.onChange(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          )}
          {looks.length > 1 && (
            <div className="textfilter" role="group" aria-label={m.byLook}>
              <span>{m.look}</span>
              <button aria-pressed={lookOn === 'all'} onClick={() => setLook('all')}>{m.all}</button>
              {looks.map((l) => (
                <button key={l.id} aria-pressed={lookOn === l.id} onClick={() => setLook(l.id)}>{l.label}</button>
              ))}
            </div>
          )}
          {modes.length > 1 && (
            <div className="textfilter" role="group" aria-label={m.byMode}>
              <span>{m.mode}</span>
              <button aria-pressed={modeOn === 'all'} onClick={() => setMode('all')}>{m.all}</button>
              {modes.map((id) => (
                <button key={id} aria-pressed={modeOn === id} onClick={() => setMode(id)}>{modeLabel(id)}</button>
              ))}
            </div>
          )}
        </div>
      )}
      {shown.length === 0 ? (
        <div className="empty">
          {query ? m.noMatch(query) : recipes.length ? m.noCombo : emptyHint}
        </div>
      ) : (
        <>
          <ul className="plates">
            {shown.map((r) => (
              <PlateCard key={r.id} recipe={r} occasion={occasion} fav={favorites.includes(r.id)} onOpen={() => onOpen(r)} onToggleFav={() => onToggleFav(r.id)} />
            ))}
          </ul>
          <p className="plates-note">{shown.some((r) => r.result) ? m.noteWithResults : m.note}</p>
        </>
      )}
    </main>
  )
}
