import { Star } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { canvasLabel } from '../core/blocks'
import { credited, creditText } from '../core/credit'
import { sketchSpec } from '../core/sketch'
import { LOOKS, MODE_LABEL, OCCASIONS, type ShownOccasion } from '../core/taxonomy'
import type { Look, Occasion, Recipe, TaskMode } from '../core/types'
import { Result } from './Result'
import { Sketch } from './Sketch'


function ratioOf(r: Recipe) {
  return canvasLabel(r.blocks.find((b) => b.kind === 'format')?.options ?? [])
}

function PlateCard({ recipe, occasion, fav, onOpen, onToggleFav }: { recipe: Recipe; occasion?: Occasion; fav: boolean; onOpen: () => void; onToggleFav: () => void }) {
  const spec = useMemo(() => sketchSpec(recipe, occasion), [recipe, occasion])
  const look = LOOKS.find((l) => l.id === recipe.look)?.label
  const meta = [MODE_LABEL[recipe.mode], ratioOf(recipe), look].filter(Boolean).join(' · ')
  return (
    <li className="plate-card">
      <button className="plate-open" onClick={onOpen}>
        {/* The card's meta line names the canvas, so its picture fills the frame; the editor shows the plate at its shape. */}
        <span className="frame filled">
          {recipe.result ? <Result result={recipe.result} label={`「${recipe.title}」的 AI 成果`} /> : <Sketch spec={spec} fill />}
        </span>
        <span className="plate-title">{recipe.title || '未命名配方'}</span>
        <span className="plate-meta">{meta}</span>
        {credited(recipe.source) && <span className="plate-credit">{creditText(recipe.source)}</span>}
        {recipe.summary && <span className="plate-sum">{recipe.summary}</span>}
      </button>
      <button className="star" aria-pressed={fav} aria-label={fav ? `取消收藏「${recipe.title}」` : `收藏「${recipe.title}」`} onClick={onToggleFav}>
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
  const shown = recipes.filter((r) => (look === 'all' || r.look === look) && (mode === 'all' || r.mode === mode))

  return (
    <main className="page" id="main">
      {head}
      {(occasionFilter || looks.length > 1 || modes.length > 1) && (
        <div className="filters">
          {occasionFilter && (
            <div className="textfilter" role="group" aria-label="依回憶篩選">
              <span>回憶</span>
              {[{ id: 'all' as const, label: '全部' }, ...OCCASIONS].map((o) => (
                <button key={o.id} aria-pressed={occasionFilter.value === o.id} onClick={() => occasionFilter.onChange(o.id)}>
                  {o.label}
                </button>
              ))}
            </div>
          )}
          {looks.length > 1 && (
            <div className="textfilter" role="group" aria-label="依風格篩選">
              <span>風格</span>
              <button aria-pressed={look === 'all'} onClick={() => setLook('all')}>全部</button>
              {looks.map((l) => (
                <button key={l.id} aria-pressed={look === l.id} onClick={() => setLook(l.id)}>{l.label}</button>
              ))}
            </div>
          )}
          {modes.length > 1 && (
            <div className="textfilter" role="group" aria-label="依輸入篩選">
              <span>輸入</span>
              <button aria-pressed={mode === 'all'} onClick={() => setMode('all')}>全部</button>
              {modes.map((m) => (
                <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{MODE_LABEL[m]}</button>
              ))}
            </div>
          )}
        </div>
      )}
      {shown.length === 0 ? (
        <div className="empty">
          {query ? <>找不到符合「{query}」的配方。試試風格名稱，例如「繪本」或「底片」。</> : recipes.length ? <>這個組合沒有配方，換一個篩選看看。</> : emptyHint}
        </div>
      ) : (
        <>
          <ul className="plates">
            {shown.map((r) => (
              <PlateCard key={r.id} recipe={r} occasion={occasion} fav={favorites.includes(r.id)} onOpen={() => onOpen(r)} onToggleFav={() => onToggleFav(r.id)} />
            ))}
          </ul>
          <p className="plates-note">{shown.some((r) => r.result) ? '標「AI 成果」的圖是用該配方實際生成的；其他圖是依積木規則畫出的示意，用來比較版面、配色和筆觸，不是 AI 生成的結果。' : '圖是依積木規則畫出的示意，用來比較版面、配色和筆觸，不是 AI 生成的結果。'}</p>
        </>
      )}
    </main>
  )
}
