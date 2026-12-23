import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react'
import { Fragment, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Assembled } from '../core/assemble'
import { hasCJK } from '../core/cjk'
import { canTranslate, onTranslateSupport } from '../translate'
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
/** A value as a whole word where it starts or ends with a letter, so a city named Art never marks “artwork”. */
const word = (t: string) => `${/^\w/.test(t) ? '\\b' : ''}${esc(t)}${/\w$/.test(t) ? '\\b' : ''}`

/** Marks filled variable values in gallery blue and unfilled ones in red. Display only; copied text is unchanged. */
function markVars(text: string, vars: VarDef[], missing: VarDef[]) {
  const miss = missing.map((v) => `[${v.label}]`)
  const filled = vars.filter((v) => v.value.trim().length >= 2 && !missing.includes(v)).map((v) => v.value.trim())
  const tokens = [...miss, ...filled]
  if (!tokens.length) return text
  const re = new RegExp(`(${tokens.map(word).join('|')})`, 'g')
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

/** Lower-cases a first letter that only starts a sentence: "Gradients" reads "gradients", "HDR halos" stays. */
const lowerFirst = (s: string) => (/^\p{Lu}\p{Ll}/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s)

export function WallLabel(p: Props) {
  const [expanded, setExpanded] = useState(false)
  const [brokenImage, setBrokenImage] = useState<string>()
  const translates = useSyncExternalStore(onTranslateSupport, canTranslate, canTranslate)
  const { recipe, assembled, format } = p
  // The Avoid note is typeset as its own line on the label (paragraph/sections); copy text is unaffected.
  // Everything else reads exactly as copied: each segment keeps the separator and heading assemble gave it.
  const avoidSeg = format === 'midjourney' ? undefined : assembled.segments.find((s) => s.kind === 'avoid')
  const segs = assembled.segments.filter((s) => s !== avoidSeg)
  const avoidText = avoidSeg?.text.replace(/^avoid:?\s*/i, '').replace(/\.$/, '').replace(/\n/g, ', ')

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
          {m.prompt}<span className="count"> · {chars}</span>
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
                {i > 0 && s.sep}
                <span
                  className={`seg${p.linkedBlock === s.blockIndex ? ' linked' : ''}${p.changedBlock === s.blockIndex ? ' changed' : ''}`}
                  onMouseEnter={() => {
                    p.onHoverBlock(s.blockIndex)
                    if (p.changedBlock === s.blockIndex) p.onNoticed()
                  }}
                  onMouseLeave={() => p.onHoverBlock(null)}
                >
                  {s.titled && <span className="hd">{s.heading}</span>}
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
            Avoid — {lowerFirst(avoidText)}
          </p>
        )}

        {format === 'midjourney' && hasCJK(assembled.text) &&
          (translates ? (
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
