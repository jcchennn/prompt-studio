import { Star } from 'lucide-react'
import type { Recipe, TaskMode } from '../core/types'

const MODE_LABEL: Record<TaskMode, string> = { generate: '生圖', transform: '轉換' }

interface Props {
  title: string
  recipes: Recipe[]
  currentId: string
  favorites: string[]
  modeFilter: 'all' | TaskMode
  query: string
  showReactions: boolean
  onModeFilter: (m: 'all' | TaskMode) => void
  onOpen: (r: Recipe) => void
  onToggleFav: (id: string) => void
  emptyHint: React.ReactNode
}

export function Library({ title, recipes, currentId, favorites, modeFilter, query, showReactions, onModeFilter, onOpen, onToggleFav, emptyHint }: Props) {
  return (
    <aside className="library" aria-label="配方庫">
      <div className="lib-head">
        <h2>{title}</h2>
        <span className="m count">{recipes.length}</span>
      </div>
      <div className="modefilter" role="group" aria-label="依任務篩選">
        {(['all', 'generate', 'transform'] as const).map((m) => (
          <button key={m} aria-pressed={modeFilter === m} onClick={() => onModeFilter(m)}>
            {m === 'all' ? '全部' : m === 'generate' ? '從零生圖' : '轉換照片'}
          </button>
        ))}
      </div>
      {recipes.length === 0 ? (
        <div className="empty">{query ? <>找不到符合「{query}」的配方。試試風格名稱，例如「繪本」或「底片」。</> : emptyHint}</div>
      ) : (
        <ul className="lib-list">
          {recipes.map((r) => {
            const fav = favorites.includes(r.id)
            return (
              <li key={r.id} className="lib-item" aria-current={r.id === currentId}>
                <button className="open" onClick={() => onOpen(r)} title={r.summary ?? r.title}>
                  <span className="t">{r.title}</span>
                  <span className="m count">
                    {showReactions && r.source.reactions ? (
                      <>
                        {r.source.reactions.toLocaleString()}
                        <span className="vh"> 個回應</span>
                      </>
                    ) : (
                      MODE_LABEL[r.mode]
                    )}
                  </span>
                </button>
                <button
                  className="star"
                  aria-pressed={fav}
                  aria-label={fav ? `取消收藏「${r.title}」` : `收藏「${r.title}」`}
                  onClick={() => onToggleFav(r.id)}
                >
                  <Star size={15} strokeWidth={1.75} fill={fav ? 'currentColor' : 'none'} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
