import { ArrowRight, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { newDraft } from '../core/defaults'
import { sketchSpec, type SketchSpec } from '../core/sketch'
import { inOccasion, OCCASIONS, type ShownOccasion } from '../core/taxonomy'
import type { Recipe } from '../core/types'
import { Result } from './Result'
import { Sketch } from './Sketch'

/**
 * One recipe per occasion to draw its tile. Avoids repeats so the tiles show different styles,
 * and prefers whole-canvas recipes, since a split layout shrinks the subject too far at tile size.
 */
function representatives(recipes: Recipe[]) {
  const used = new Set<string>()
  const out = new Map<ShownOccasion, Recipe>()
  const split = (r: Recipe) => sketchSpec(r).split !== undefined
  for (const o of OCCASIONS) {
    const pool = recipes.filter((r) => inOccasion(r, o.id))
    const pick = pool.find((r) => !used.has(r.id) && !split(r)) ?? pool.find((r) => !used.has(r.id)) ?? pool[0]
    if (pick) {
      out.set(o.id, pick)
      used.add(pick.id)
    }
  }
  return out
}

/**
 * A tile stands for the whole occasion, so a recipe's sample text (an event name, a city) is drawn as bars.
 * The 肖像 scene includes a dog, so pet photos visibly belong there too.
 */
function tileSpec(r: Recipe, o: ShownOccasion): SketchSpec {
  const spec = sketchSpec(r, o)
  return { ...spec, text: spec.text && { ...spec.text, value: '' } }
}

/** With no recipe for an occasion yet, its tile draws a new recipe's plate in that scene, square like the tile it fills. */
function standIn(o: ShownOccasion): Recipe {
  const draft = newDraft([o], 'generate')
  const blocks = draft.blocks.map((b) => (b.kind === 'format' ? { ...b, options: ['r-1-1'] } : b))
  return { ...draft, id: `tile-${o}`, blocks }
}

export function Entry({ recipes, onPick, onNew }: { recipes: Recipe[]; onPick: (o: ShownOccasion | 'all') => void; onNew: () => void }) {
  const reps = useMemo(() => representatives(recipes), [recipes])
  return (
    <main className="page entry" id="main">
      <header className="page-head">
        <h1>這次想留下什麼回憶？</h1>
        <p>選一種回憶，看適合它的配方。或是從空白開始，自己一塊一塊堆積木。</p>
      </header>
      <ul className="occasions">
        {OCCASIONS.map((o) => {
          const rep = reps.get(o.id) ?? standIn(o.id)
          const n = recipes.filter((r) => inOccasion(r, o.id)).length
          return (
            <li key={o.id}>
              <button className="occasion" onClick={() => onPick(o.id)}>
                {/* A tile stands for an occasion, not a layout, so its picture fills the frame whatever the recipe's canvas. */}
                <span className="frame filled">
                  {rep.result ? <Result result={rep.result} label={`「${rep.title}」的 AI 成果`} /> : <Sketch spec={tileSpec(rep, o.id)} fill />}
                </span>
                <span className="occasion-name">{o.label}</span>
                <span className="occasion-hint">
                  {o.hint}
                  <span className="sep"> · </span>
                  <span className="count">{n} 個配方</span>
                </span>
              </button>
            </li>
          )
        })}
        <li>
          <button className="occasion new" onClick={onNew}>
            <span className="frame filled">
              <span className="new-plate">
                <Plus size={36} strokeWidth={1.25} />
              </span>
            </span>
            <span className="occasion-name">新建</span>
            <span className="occasion-hint">從空白開始堆積木</span>
          </button>
        </li>
      </ul>
      <button className="all-link" onClick={() => onPick('all')}>
        看全部 {recipes.length} 個配方 <ArrowRight size={14} />
      </button>
      <p className="entry-note">{[...reps.values()].some((r) => r.result) ? '標「AI 成果」的圖是用該配方實際生成的；其他圖是依積木規則畫出的示意，用來比較版面、配色和筆觸，不是 AI 生成的結果。' : '圖是依積木規則畫出的示意，用來比較版面、配色和筆觸，不是 AI 生成的結果。'}</p>
    </main>
  )
}
