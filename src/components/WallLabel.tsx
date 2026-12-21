import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react'
import { Fragment, useState, type ReactNode } from 'react'
import { hasCJK, type Assembled } from '../core/assemble'
import { canTranslate } from '../translate'
import type { OutputFormat, Recipe, VarDef } from '../core/types'
import { msg, number } from '../i18n'

const FORMATS: OutputFormat[] = ['paragraph', 'sections', 'midjourney']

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
  const m = msg().label
  const chars = m.chars(number(assembled.text.length))

  return (
    <section className={`labelside${expanded ? ' expanded' : ''}${p.promptOpen ? '' : ' prompt-closed'}`} aria-label={m.preview}>
      <button
        className="sheet-toggle mobile-only"
        aria-expanded={expanded}
        aria-label={expanded ? m.collapse : m.expand}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
      </button>
      {p.plate}
      <button className="prompt-toggle" aria-expanded={p.promptOpen} aria-controls="wall-label" onClick={p.onTogglePrompt}>
        <span>
          Prompt<span className="count"> · {chars}</span>
          {recipe.mode !== 'generate' && <span className="count"> · {m.uploadPhotos}</span>}
          {p.missing.length > 0 && <span className="prompt-missing"> · {m.missingVars(p.missing.length)}</span>}
        </span>
        <span className="prompt-toggle-action">
          {p.promptOpen ? m.hide : m.show}
          {p.promptOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </button>
      <article className="label" id="wall-label">
        {/* The recipe is already named in the editor, so the label opens straight on the prompt; only an original example image stays. */}
        {src.image && src.image !== brokenImage && (
          <header className="label-head">
            <a className="original" href={src.url} target="_blank" rel="noreferrer">
              <img src={src.image} alt={m.originalExample} onError={() => setBrokenImage(src.image)} />
            </a>
          </header>
        )}

        {segs.length === 0 ? (
          <p className="label-empty">{m.empty}</p>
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
            <p className="lang-note">{m.translateNote}</p>
          ) : (
            <p className="lang-note warn">{m.translateWarn}</p>
          ))}

        {/* The source is credited under the recipe's name in the editor, where it is seen first. */}
        <footer className="credit">
          <span className="count">{chars}</span>
        </footer>
      </article>

      <div className="copybar">
        <div className="fmt" role="group" aria-label={m.formatGroup}>
          {FORMATS.map((f) => (
            <button key={f} aria-pressed={format === f} onClick={() => p.onFormat(f)}>
              {m.formats[f]}
            </button>
          ))}
        </div>
        <button className={`copy ${p.copyState}`} onClick={p.onCopy} disabled={!assembled.text}>
          {p.copyState === 'done' ? <Check size={16} /> : <Copy size={16} />}
          {p.copyState === 'done' ? m.copied : m.copy}
        </button>
      </div>
      <p className="status" role="status">{p.status}</p>
    </section>
  )
}
