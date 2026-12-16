import { Check, ChevronDown, ChevronUp, Copy, ExternalLink } from 'lucide-react'
import { Fragment, useState } from 'react'
import type { Assembled } from '../core/assemble'
import { BLOCK_BY_KIND } from '../core/blocks'
import type { OutputFormat, Recipe, VarDef } from '../core/types'

const PLATFORM: Record<Recipe['source']['platform'], string> = {
  builtin: '內建配方',
  import: '自己匯入',
  threads: 'Threads',
  instagram: 'Instagram',
  civitai: 'Civitai',
  reddit: 'Reddit',
}

const FORMATS: { id: OutputFormat; label: string }[] = [
  { id: 'paragraph', label: '段落' },
  { id: 'sections', label: '分段' },
  { id: 'midjourney', label: 'Midjourney' },
]

interface Props {
  recipe: Recipe
  assembled: Assembled
  format: OutputFormat
  missing: VarDef[]
  linkedBlock: number | null
  changedBlock: number | null
  copyState: 'idle' | 'done' | 'blocked'
  status: string
  onFormat: (f: OutputFormat) => void
  onHoverBlock: (i: number | null) => void
  onNoticed: () => void
  onCopy: () => void
}

function labelsOf(recipe: Recipe, kind: 'style' | 'color' | 'format') {
  const b = recipe.blocks.find((x) => x.kind === kind)
  if (!b) return []
  return b.options.map((id) => BLOCK_BY_KIND[kind].options.find((o) => o.id === id)?.label).filter(Boolean) as string[]
}

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Marks filled variable values in gallery blue and unfilled ones in red. Display only; copied text is unchanged. */
function markVars(text: string, vars: VarDef[], missing: VarDef[]) {
  const miss = missing.map((v) => `[${v.label}]`)
  const filled = vars.filter((v) => v.value.trim().length >= 2 && !missing.includes(v)).map((v) => v.value.trim())
  const tokens = [...miss, ...filled]
  if (!tokens.length) return text
  const re = new RegExp(`(${tokens.map(esc).join('|')})`, 'g')
  return text.split(re).map((part, i) =>
    miss.includes(part) ? (
      <span key={i} className="var-missing">{part}</span>
    ) : filled.includes(part) ? (
      <span key={i} className="var-mark">{part}</span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}

export function WallLabel(p: Props) {
  const [expanded, setExpanded] = useState(false)
  const [brokenImage, setBrokenImage] = useState<string>()
  const { recipe, assembled, format } = p
  // The Avoid note is typeset as its own line on the label (paragraph/sections); copy text is unaffected.
  const avoidSeg = format === 'midjourney' ? undefined : assembled.segments.find((s) => s.kind === 'avoid')
  const segs = assembled.segments.filter((s) => s !== avoidSeg)
  const avoidText = avoidSeg?.text.replace(/^avoid:?\s*/i, '').replace(/\.$/, '').replace(/\n/g, ', ')
  const multiline = segs.some((s) => s.text.includes('\n'))
  const sep = (i: number) => {
    if (i === 0) return ''
    if (format === 'sections') return '\n\n'
    if (format === 'midjourney') return segs[i].heading === 'PARAMS' ? ' ' : ', '
    return multiline ? '\n\n' : ' '
  }

  const ratio = labelsOf(recipe, 'format')[0]
  const chosen = [...labelsOf(recipe, 'style'), ...labelsOf(recipe, 'color')]
  const medium = (chosen.length ? chosen : recipe.tags).join('、')
  const src = recipe.source

  return (
    <section className={`labelside${expanded ? ' expanded' : ''}`} aria-label="Prompt 預覽">
      <button
        className="sheet-toggle mobile-only"
        aria-expanded={expanded}
        aria-label={expanded ? '收合預覽' : '展開預覽'}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
      </button>
      <article className="label">
        <header className="label-head">
          <div>
            <h2>{recipe.title || '未命名配方'}</h2>
            <p className="meta">
              {recipe.mode === 'generate' ? '從零生圖' : '轉換照片（記得一起上傳照片）'}
              {ratio ? ` · ${ratio}` : ''}
            </p>
            {medium && <p className="medium">{medium}</p>}
          </div>
          {src.image && src.image !== brokenImage && (
            <a className="original" href={src.url} target="_blank" rel="noreferrer">
              <img src={src.image} alt="原作範例圖" onError={() => setBrokenImage(src.image)} />
            </a>
          )}
        </header>

        {segs.length === 0 ? (
          <p className="label-empty">還沒有任何內容。從左邊選一個配方，或在編輯區點選積木裡的選項。</p>
        ) : (
          <p className="body" aria-live="polite">
            {segs.map((s, i) => (
              <Fragment key={`${s.blockIndex}-${i}`}>
                {sep(i)}
                <span
                  className={`seg${p.linkedBlock === s.blockIndex ? ' linked' : ''}${p.changedBlock === s.blockIndex ? ' changed' : ''}`}
                  onMouseEnter={() => {
                    p.onHoverBlock(s.blockIndex)
                    if (p.changedBlock === s.blockIndex) p.onNoticed()
                  }}
                  onMouseLeave={() => p.onHoverBlock(null)}
                >
                  {format === 'sections' && !(i === 0 && s.kind === 'task') && <span className="hd">{s.heading}</span>}
                  {markVars(s.text, recipe.variables, p.missing)}
                </span>
              </Fragment>
            ))}
          </p>
        )}

        {avoidSeg && avoidText && (
          <p
            className={`avoid seg${p.linkedBlock === avoidSeg.blockIndex ? ' linked' : ''}${p.changedBlock === avoidSeg.blockIndex ? ' changed' : ''}`}
            onMouseEnter={() => {
              p.onHoverBlock(avoidSeg.blockIndex)
              if (p.changedBlock === avoidSeg.blockIndex) p.onNoticed()
            }}
            onMouseLeave={() => p.onHoverBlock(null)}
          >
            Avoid — {avoidText.charAt(0).toLowerCase() + avoidText.slice(1)}
          </p>
        )}

        <footer className="credit">
          <span>
            Source —{' '}
            {src.url ? (
              <a href={src.url} target="_blank" rel="noreferrer">
                {PLATFORM[src.platform]}
                {src.author ? ` · ${src.author}` : ''}
                <ExternalLink size={12} />
              </a>
            ) : (
              PLATFORM[src.platform]
            )}
          </span>
          <span className="count">{assembled.text.length.toLocaleString()} 字元</span>
        </footer>
      </article>

      <div className="copybar">
        <div className="fmt" role="group" aria-label="輸出格式">
          {FORMATS.map((f) => (
            <button key={f.id} aria-pressed={format === f.id} onClick={() => p.onFormat(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <button className={`copy ${p.copyState}`} onClick={p.onCopy} disabled={!assembled.text}>
          {p.copyState === 'done' ? <Check size={16} /> : <Copy size={16} />}
          {p.copyState === 'done' ? '已複製' : '複製 Prompt'}
        </button>
      </div>
      <p className="status" role="status">{p.status}</p>
    </section>
  )
}
