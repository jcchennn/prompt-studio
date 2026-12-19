import { Check, ChevronDown, ChevronUp, Copy, ExternalLink } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'
import { hasCJK, type Assembled } from '../core/assemble'
import { canTranslate } from '../translate'
import type { OutputFormat, Recipe, VarDef } from '../core/types'

const PLATFORM: Record<Recipe['source']['platform'], string> = {
  builtin: '內建配方',
  import: '自己匯入',
  threads: 'Threads',
  instagram: 'Instagram',
  civitai: 'Civitai',
  reddit: 'Reddit',
  x: 'X',
  self: '自己建立',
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
  /** The sketch plate, hung above the label on desktop. */
  plate?: ReactNode
  /** Desktop: whether the label is expanded under the plate. The mobile sheet has its own toggle. */
  promptOpen: boolean
  onTogglePrompt: () => void
  onFormat: (f: OutputFormat) => void
  onHoverBlock: (i: number | null) => void
  onNoticed: () => void
  onCopy: () => void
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

  const src = recipe.source

  return (
    <section className={`labelside${expanded ? ' expanded' : ''}${p.promptOpen ? '' : ' prompt-closed'}`} aria-label="Prompt 預覽">
      <button
        className="sheet-toggle mobile-only"
        aria-expanded={expanded}
        aria-label={expanded ? '收合預覽' : '展開預覽'}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
      </button>
      {p.plate}
      <button className="prompt-toggle" aria-expanded={p.promptOpen} aria-controls="wall-label" onClick={p.onTogglePrompt}>
        <span>
          Prompt<span className="count"> · {assembled.text.length.toLocaleString()} 字元</span>
          {recipe.mode !== 'generate' && <span className="count"> · 記得一起上傳照片</span>}
          {p.missing.length > 0 && <span className="prompt-missing"> · 還有 {p.missing.length} 個變數沒填</span>}
        </span>
        <span className="prompt-toggle-action">
          {p.promptOpen ? '收起・看示意圖' : '查看'}
          {p.promptOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </button>
      <article className="label" id="wall-label">
        {/* The recipe is already named in the editor, so the label opens straight on the prompt; only an original example image stays. */}
        {src.image && src.image !== brokenImage && (
          <header className="label-head">
            <a className="original" href={src.url} target="_blank" rel="noreferrer">
              <img src={src.image} alt="原作範例圖" onError={() => setBrokenImage(src.image)} />
            </a>
          </header>
        )}

        {segs.length === 0 ? (
          <p className="label-empty">還沒有任何內容。在左邊加入積木、點選選項，prompt 會出現在這裡。</p>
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

        {format === 'midjourney' && hasCJK(assembled.text) &&
          (canTranslate() ? (
            <p className="lang-note">複製時會把中文翻成英文，翻譯在瀏覽器裡完成，不會傳到別的地方。</p>
          ) : (
            <p className="lang-note warn">Midjourney 看不太懂中文，這個瀏覽器又不能自動翻譯：請把中文改寫成英文，或改用 Chrome 複製。</p>
          ))}

        <footer className="credit">
          <span>
            {src.adapted ? '改編自' : 'Source'} —{' '}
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
