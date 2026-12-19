import { ArrowLeft, ArrowRight, Check, Lock, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { blockApplies, optionsFor } from '../core/assemble'
import { BLOCK_BY_KIND, BLOCK_ORDER, BLOCKS, blockLabel, conflictsIn, contradicted, GROUP_LABEL, MODE_RULES, optionLines, toggleOption, waiting, type OptionLine } from '../core/blocks'
import { credited } from '../core/credit'
import { isLockedPick, resetStacking, restartIn, resettable, settle } from '../core/defaults'
import { libraryKinds, settledIn, stepDone, stepKinds, stepsFor } from '../core/steps'
import { MODES } from '../core/taxonomy'
import { missingBlocks, requiredBlocks } from '../core/structure'
import type { BlockDef, BlockKind, BlockValue, OptionDef, Recipe, TaskMode, VarDef } from '../core/types'
import { Credit } from './Credit'

interface Props {
  recipe: Recipe
  isMine: boolean
  /** A new recipe from ＋ 新建, not saved yet. */
  isDraft: boolean
  dirty: boolean
  missing: Set<string>
  linkedBlock: number | null
  onHoverBlock: (i: number | null) => void
  onChange: (r: Recipe, changedBlock?: number) => void
  onReset: () => void
  onSaveCopy: () => void
  onDelete: () => void
  /** Guided steps, or every block at once. */
  view: EditorView
  onView: (v: EditorView) => void
  /** The last step's button: unfold the prompt beside the plate. */
  onFinish: () => void
  /** Show a toast that closes by itself; an empty message takes it down. */
  onToast: (text: string, action?: ToastAction) => void
}

/** A toast's one button, like 復原. */
export interface ToastAction {
  label: string
  run: () => void
}

export type EditorView = 'steps' | 'all'

/** What the picker opens on before a color is chosen: the warm paper most plates are drawn on. */
import { isHex } from '../core/colorName'

const PAPER = '#f3ede1'
const INK = '#38393b'

/** The block without one of its optional fields, so a cleared color leaves nothing behind in storage. */
const withoutKey = (b: BlockValue, key: 'background' | 'ink'): BlockValue => {
  const next = { ...b }
  delete next[key]
  return next
}

/** The 色彩 block's background color: a swatch that opens the system color picker, and a way back to none. */
/** A color picker line under a block's chips: 背景色 in 色彩, 文字顏色 in 文字. */
function ColorPick({ label, start, value, onPick, onClear }: { label: string; start: string; value?: string; onPick: (hex: string) => void; onClear?: () => void }) {
  return (
    <div className="optline bg-pick" role="group" aria-label={label}>
      <span className="optline-label" aria-hidden>
        {label}
      </span>
      <div className="chips">
        <label className={`chip bg-swatch${value ? ' set' : ''}`} title={`用色票挑${label}`}>
          <span className="dot" style={value ? { background: value } : undefined} aria-hidden />
          {value ? value.toUpperCase() : '選顏色'}
          <input type="color" value={value ?? start} onChange={(e) => onPick(e.target.value)} aria-label={`選${label}`} />
        </label>
        {value && onClear && (
          <button className="chip add" onClick={onClear}>
            不指定
          </button>
        )}
      </div>
    </div>
  )
}

type Field = 'topic' | 'place'

/** 主題內容's own words, over its chips: what to draw (required in 從零生圖) and, optionally, where. */
function SubjectFields({ topic, place, focus, onFocused, onChange }: { topic?: string; place?: string; focus?: Field; onFocused?: () => void; onChange: (field: Field, value: string) => void }) {
  return (
    <div className="optlines subject-fields">
      <div className="optline">
        <label className="optline-label" htmlFor="subject-topic">
          主題<em>必填</em>
        </label>
        <input
          id="subject-topic"
          value={topic ?? ''}
          autoFocus={focus === 'topic'}
          onFocus={onFocused}
          placeholder="例如：我和家人在海邊散步、巷口的早餐店"
          onChange={(e) => onChange('topic', e.target.value)}
        />
      </div>
      <div className="optline">
        <label className="optline-label" htmlFor="subject-place">
          地點<em>選填</em>
        </label>
        <input
          id="subject-place"
          value={place ?? ''}
          autoFocus={focus === 'place'}
          onFocus={onFocused}
          placeholder="例如：京都、首爾、紐約"
          onChange={(e) => onChange('place', e.target.value)}
        />
      </div>
    </div>
  )
}

export function Editor({ recipe, isMine, isDraft, dirty, missing, linkedBlock, onHoverBlock, onChange, onReset, onSaveCopy, onDelete, view, onView, onFinish, onToast }: Props) {
  const [openText, setOpenText] = useState<Set<number>>(new Set())
  // Folding lines the user opened with 展開, by block kind and line label.
  const [unfolded, setUnfolded] = useState<Set<string>>(new Set())
  const [step, setStep] = useState(0)
  /** What the last pick took back elsewhere, shown under the block it was picked in. */
  const [notice, setNotice] = useState<{ block: number; text: string } | null>(null)
  const stepperRef = useRef<HTMLOListElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  /** A recipe from the library (not the user's own, not a new draft): its mode is fixed. */
  const library = !isMine && !isDraft
  /** The subject field typed into before its block existed: it keeps the focus once the block is added. */
  const [typedInto, setTypedInto] = useState<Field | undefined>()

  const setBlock = (i: number, next: BlockValue) => {
    const blocks = recipe.blocks.slice()
    blocks[i] = next
    onChange({ ...recipe, blocks }, i)
  }

  /** Applies a pick: anything that contradicts it elsewhere in the recipe is taken back, and the user is told. */
  const commit = (blocks: BlockValue[], i: number, id: string, label: string) => {
    // A required choice the pick took back gets its default again, if one still fits (radio buttons never go empty).
    const { recipe: filled, dropped, restored } = settle(recipe, blocks, i, id)
    const swapped = restored.length ? `，改選「${restored.join('」、「')}」` : ''
    setNotice(dropped.length ? { block: i, text: `選了「${label}」，已取消和它矛盾的「${dropped.join('」、「')}」${swapped}。` } : null)
    onChange(filled, i)
  }

  const toggle = (i: number, id: string) => {
    // A required choice is swapped, never cleared: clicking the only pick does nothing.
    if (isLockedPick(recipe, i, id)) return
    const b = recipe.blocks[i]
    const def = b.kind === 'custom' ? undefined : BLOCK_BY_KIND[b.kind]
    const blocks = recipe.blocks.slice()
    blocks[i] = { ...b, options: toggleOption(def, b.options, id) }
    commit(blocks, i, id, def?.options.find((o) => o.id === id)?.label ?? id)
  }

  const removeBlock = (i: number) => {
    onChange({ ...recipe, blocks: recipe.blocks.filter((_, j) => j !== i) })
  }

  /** Inserts a block at its canonical place; the guided view passes the option or text that created it. */
  const addBlock = (kind: BlockKind, init: { option?: string; text?: string; background?: string; topic?: string; place?: string } = {}) => {
    const blocks = recipe.blocks.slice()
    const order = BLOCK_ORDER.indexOf(kind)
    let at = blocks.findIndex((b) => BLOCK_ORDER.indexOf(b.kind) > order)
    if (at < 0) at = blocks.length
    const options = init.option ? toggleOption(kind === 'custom' ? undefined : BLOCK_BY_KIND[kind], [], init.option) : []
    const text = kind === 'custom' ? '' : init.text
    const extra = { ...(init.background && { background: init.background }), ...(init.topic !== undefined && { topic: init.topic }), ...(init.place !== undefined && { place: init.place }) }
    blocks.splice(at, 0, { kind, options, text, ...extra })
    if (text !== undefined) setOpenText(new Set([...[...openText].map((j) => (j >= at ? j + 1 : j)), at]))
    if (init.option && kind !== 'custom') commit(blocks, at, init.option, BLOCK_BY_KIND[kind].options.find((o) => o.id === init.option)?.label ?? init.option)
    else onChange({ ...recipe, blocks }, at)
  }

  const go = (k: number) => {
    setStep(k)
    requestAnimationFrame(() => {
      // On desktop only the body scrolls, so a new step starts at its top; on mobile the page scrolls back to the stepper.
      bodyRef.current?.scrollTo(0, 0)
      stepperRef.current?.scrollIntoView({ block: 'nearest' })
    })
  }

  const setVar = (key: string, value: string) => {
    const variables: VarDef[] = recipe.variables.map((v) => (v.key === key ? { ...v, value } : v))
    const changed = recipe.blocks.findIndex((b) => b.text?.includes(`{{${key}}}`))
    onChange({ ...recipe, variables }, changed >= 0 ? changed : undefined)
  }

  /** The recipe as it was before a mode switch reset it, and what the switch made: 復原 works while nothing else has changed. */
  const switched = useRef<{ before: Recipe; after: Recipe } | null>(null)
  const setMode = (mode: TaskMode) => {
    if (mode === recipe.mode || library) return
    setNotice(null)
    // Every setting after the mode starts over; the user's own recipe saves on change, so the switch can be undone.
    const after = restartIn(recipe, mode)
    const shift = { before: recipe, after }
    switched.current = shift
    onChange(after)
    onToast(`已換成「${MODES.find((m) => m.id === mode)?.label}」，後面的設定都重設了。`, {
      label: '復原',
      run: () => {
        if (switched.current !== shift) return
        switched.current = null
        onChange(shift.before)
      },
    })
  }
  // The next change, another recipe or leaving the editor takes the toast and its 復原 away.
  useEffect(() => {
    if (switched.current && switched.current.after !== recipe) {
      switched.current = null
      onToast('')
    }
  }, [recipe, onToast])
  useEffect(
    () => () => {
      if (switched.current) onToast('')
    },
    [onToast],
  )

  const present = new Set(recipe.blocks.map((b) => b.kind))
  // A library recipe in 從零生圖 or 轉換照片 opens to its canvas and layout only; the rest is settled.
  const settled = settledIn(recipe, library)
  const changeable = (kind: BlockKind) => !settled || libraryKinds(recipe.mode).includes(kind)
  const addable = BLOCKS.filter((d) => !present.has(d.kind) && (!d.modes || d.modes.includes(recipe.mode)) && changeable(d.kind))
  const needed = new Set(missingBlocks(recipe))
  const requiredAddable = addable.filter((d) => needed.has(d.kind))
  const optional = addable.filter((d) => !needed.has(d.kind))
  const emptyRequired = [...needed].filter((k) => present.has(k)).map((k) => blockLabel(k))
  const editableTitle = isMine || isDraft
  const conflicts = conflictsIn(recipe.blocks)
  const clashing = new Set(conflicts.flatMap((c) => [c.a.id, c.b.id]))
  const against = contradicted(recipe.blocks)

  const required = new Set(requiredBlocks(recipe.mode))
  const guided = view === 'steps'

  /** `named`: the block's one line carries its group name (and 擇一) itself, so the hint need not say 單選. */
  const hintOf = (kind: BlockKind, opts: OptionDef[], named = false) => {
    const def = kind === 'custom' ? undefined : BLOCK_BY_KIND[kind]
    const lines = def ? optionLines(def, opts) : []
    const oneOf = !named && lines.length === 1 && lines[0].exclusive
    // A library recipe shows only a few blocks, so the optional ones say so too.
    const parts = [guided && required.has(kind) ? '必選' : guided && settled ? '選填' : '', oneOf ? '單選' : def?.hint ?? '']
    return parts.filter(Boolean).join('・')
  }

  /**
   * Chips for a block, one line per choose-one group plus a line of options that stack. `name` labels a block's
   * single line, when another labelled line (a color picker) follows it, so the two line up.
   */
  const chipLines = (def: BlockDef | undefined, opts: OptionDef[], isOn: (id: string) => boolean, pick: (id: string) => void, extra: ReactNode, name?: string) => {
    const lines = (def ? optionLines(def, opts) : []).map((l, _, all) => (name && all.length === 1 ? { ...l, label: name } : l))
    const chip = (o: OptionDef) => {
      const on = isOn(o.id)
      // An option that contradicts a current pick stays offered, quietly: picking it swaps the two.
      const would = !on ? against.get(o.id) : undefined
      return (
        <button
          key={o.id}
          className={`chip${on && clashing.has(o.id) ? ' clash' : ''}${would ? ' against' : ''}`}
          aria-pressed={on}
          aria-description={would ? `和「${would}」矛盾，選了會取消它` : undefined}
          onClick={() => pick(o.id)}
          title={would ? `和「${would}」矛盾，選了會取消「${would}」` : o.text}
        >
          {o.label}
        </button>
      )
    }
    // A folded line shows its common options plus any folded one already picked; 展開 shows the rest.
    const lineChips = (l: OptionLine) => {
      if (!l.more.length) return l.options.map(chip)
      const key = `${def?.kind}/${l.label}`
      const open = unfolded.has(key)
      const toggleFold = () => {
        const next = new Set(unfolded)
        if (open) next.delete(key)
        else next.add(key)
        setUnfolded(next)
      }
      const shown = open ? [...l.options, ...l.more] : [...l.options, ...l.more.filter((o) => isOn(o.id))]
      const hidden = l.more.filter((o) => !shown.includes(o)).length
      if (!open && !hidden) return shown.map(chip)
      return [
        ...shown.map(chip),
        <button key="fold" className="chip add" aria-expanded={open} onClick={toggleFold}>
          {open ? '收合' : `展開 ${hidden} 個`}
        </button>,
      ]
    }
    if (lines.length === 0 || (lines.length === 1 && !lines[0].label))
      return (
        <div className="chips">
          {lines[0] && lineChips(lines[0])}
          {extra}
        </div>
      )
    return (
      <div className="optlines">
        {lines.map((l, k) => (
          <div key={l.label} className="optline" role="group" aria-label={l.exclusive ? `${l.label}，擇一` : l.label}>
            <span className="optline-label" aria-hidden>
              {l.label}
              {l.exclusive && <em>擇一</em>}
            </span>
            <div className="chips">
              {lineChips(l)}
              {k === lines.length - 1 && extra}
            </div>
          </div>
        ))}
      </div>
    )
  }

  const row = (b: BlockValue, i: number) => {
    const def = b.kind === 'custom' ? undefined : BLOCK_BY_KIND[b.kind]
    // Options hidden in this mode stay visible while selected, so they can be turned off.
    const offered = def ? optionsFor(def, recipe.mode).filter((o) => !o.hideIn?.includes(recipe.mode) || b.options.includes(o.id)) : []
    // A group that waits on another (畫材 on 主要風格) stays hidden while the pick it follows rules out all of it.
    const opts = offered.filter((o) => !o.group || !waiting(o.group, offered, b.options))
    const notes = conflicts.filter((c) => c.a.block === i || c.b.block === i)
    const textOpen = b.text !== undefined && (b.text !== '' || openText.has(i) || b.kind === 'custom')
    // 文字顏色 shows once there is lettering, unless a color variable in the block's text (a library recipe's) already picks it.
    const inkPick = b.kind === 'typography' && !b.options.includes('none') && !recipe.variables.some((v) => v.kind === 'color' && b.text?.includes(`{{${v.key}}}`))
    const hint = hintOf(b.kind, opts, inkPick)
    // A long block of stacking options can be reset in one click, when that would change something.
    const reset = resettable(b.kind, recipe.mode) ? resetStacking(recipe, i) : recipe
    const canReset = reset !== recipe && reset.blocks[i]?.options.join() !== b.options.join()
    return (
      <section
        key={`${b.kind}-${i}`}
        data-kind={b.kind}
        className={`row${linkedBlock === i ? ' linked' : ''}`}
        onMouseEnter={() => onHoverBlock(i)}
        onMouseLeave={() => onHoverBlock(null)}
        aria-label={blockLabel(b.kind, b.heading)}
      >
        <div className="row-head">
          <h3>
            {blockLabel(b.kind, b.heading)}
            {hint && <span className="hint">{hint}</span>}
          </h3>
          {canReset && (
            <button
              className="reset"
              aria-label={`重設「${blockLabel(b.kind, b.heading)}」`}
              title={required.has(b.kind) ? '取消這裡可多選的選項，留下預設' : '取消這裡可多選的選項'}
              onClick={() => {
                setNotice(null)
                onChange(reset, i)
              }}
            >
              重設
            </button>
          )}
        </div>
        <div>
          {b.kind === 'subject' && (
            <SubjectFields topic={b.topic} place={b.place} focus={typedInto} onFocused={() => setTypedInto(undefined)} onChange={(field, value) => setBlock(i, { ...b, [field]: value })} />
          )}
          {chipLines(
            def,
            opts,
            (id) => b.options.includes(id),
            (id) => toggle(i, id),
            !textOpen && (
              <button
                className="chip add"
                onClick={() => {
                  setOpenText(new Set([...openText, i]))
                  setBlock(i, { ...b, text: b.text ?? '' })
                }}
              >
                <Plus size={12} style={{ verticalAlign: '-1px' }} /> 自訂文字
              </button>
            ),
            inkPick ? GROUP_LABEL.text : undefined,
          )}
          {b.kind === 'color' && recipe.mode !== 'grade' && (
            <ColorPick
              label="背景色"
              start={PAPER}
              value={b.background}
              onPick={(hex) => setBlock(i, { ...b, background: hex })}
              onClear={() => setBlock(i, withoutKey(b, 'background'))}
            />
          )}
          {inkPick && (
            <ColorPick label="文字顏色" start={INK} value={b.ink} onPick={(hex) => setBlock(i, { ...b, ink: hex })} onClear={() => setBlock(i, withoutKey(b, 'ink'))} />
          )}
          {notice?.block === i && <p className="swap-note">{notice.text}</p>}
          {notes.map((c) => (
            <p key={`${c.a.id}-${c.b.id}`} className="clash-note">
              「{c.a.label}」和「{c.b.label}」互相矛盾，留一個就好。
            </p>
          ))}
          {textOpen && (
            <textarea
              className="custom"
              aria-label={`${blockLabel(b.kind, b.heading)}的自訂文字`}
              placeholder="寫一句補充，中文或英文都可以，可以用 {{變數}}"
              value={b.text ?? ''}
              onChange={(e) => setBlock(i, { ...b, text: e.target.value })}
            />
          )}
        </div>
        {/* A required block stays: its choices are swapped, not removed. */}
        {!required.has(b.kind) ? (
          <button className="remove" aria-label={`移除「${blockLabel(b.kind, b.heading)}」積木`} onClick={() => removeBlock(i)}>
            <X size={15} />
          </button>
        ) : (
          <span />
        )}
      </section>
    )
  }

  /** A block the recipe does not have yet, offered in the guided view: picking an option adds it. */
  const emptyRow = (kind: Exclude<BlockKind, 'custom'>) => {
    const def = BLOCK_BY_KIND[kind]
    const opts = optionsFor(def, recipe.mode).filter((o) => !o.hideIn?.includes(recipe.mode))
    const hint = hintOf(kind, opts)
    return (
      <section key={`${kind}-empty`} data-kind={kind} className="row" aria-label={def.label}>
        <h3>
          {def.label}
          {hint && <span className="hint">{hint}</span>}
        </h3>
        <div>
          {kind === 'subject' && (
            <SubjectFields
              onChange={(field, value) => {
                setTypedInto(field)
                addBlock('subject', { [field]: value })
              }}
            />
          )}
          {chipLines(
            def,
            opts,
            () => false,
            (id) => addBlock(kind, { option: id }),
            <button className="chip add" onClick={() => addBlock(kind, { text: '' })}>
              <Plus size={12} style={{ verticalAlign: '-1px' }} /> 自訂文字
            </button>,
          )}
          {kind === 'color' && recipe.mode !== 'grade' && <ColorPick label="背景色" start={PAPER} onPick={(hex) => addBlock('color', { background: hex })} />}
        </div>
      </section>
    )
  }

  /**
   * The mode's fixed rules, shown locked under the task: they are always in the prompt and cannot be changed.
   * A library recipe shows only what can be changed, so its rules (like its mode) stay out of the editor.
   */
  const modeRules = library ? undefined : MODE_RULES[recipe.mode]
  const rulesRow = modeRules ? (
    <section
      key="mode-rules"
      className={`row locked${linkedBlock === -1 ? ' linked' : ''}`}
      onMouseEnter={() => onHoverBlock(-1)}
      onMouseLeave={() => onHoverBlock(null)}
      aria-label="固定規則"
    >
      <h3>
        固定規則
        <span className="hint">一定會加，不能改</span>
      </h3>
      <ul className="rules">
        {modeRules.rules.map((r) => (
          <li key={r.text}>
            <Lock size={12} aria-hidden />
            {r.label}
          </li>
        ))}
      </ul>
      <span />
    </section>
  ) : null

  // A library recipe keeps its mode, so it shows no mode control; saving a copy brings it back.
  const modeSwitch = library ? null : (
    <div className="mode-switch">
      <div className="segmented" role="group" aria-label="任務類型">
        {MODES.map((m) => (
          <button
            key={m.id}
            aria-pressed={recipe.mode === m.id}
            title={recipe.mode === m.id ? undefined : `換成${m.label}，後面的設定都會重設`}
            onClick={() => setMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  )

  const vars = recipe.variables.length > 0 && (
    <div className="vars">
      {recipe.variables.map((v) => (
        <div key={v.key} className={`var${missing.has(v.key) ? ' missing' : ''}`}>
          <label htmlFor={`var-${v.key}`}>{v.label}</label>
          {v.kind === 'color' ? (
            <div className="chips">
              <label className="chip bg-swatch set" title={`用色票挑${v.label}`}>
                <span className="dot" style={{ background: v.value }} aria-hidden />
                {v.value.toUpperCase()}
                <input id={`var-${v.key}`} type="color" value={isHex(v.value) ? v.value : PAPER} onChange={(e) => setVar(v.key, e.target.value)} />
              </label>
            </div>
          ) : (
          <input
            id={`var-${v.key}`}
            value={v.value}
            placeholder={`輸入${v.label}`}
            aria-invalid={missing.has(v.key) || undefined}
            onChange={(e) => setVar(v.key, e.target.value)}
          />
          )}
        </div>
      ))}
    </div>
  )

  let content: ReactNode
  if (guided) {
    const steps = stepsFor(recipe, library)
    const at = Math.min(step, steps.length - 1)
    const current = steps[at]
    const indexOf = (kind: BlockKind) => steps.findIndex((x) => x.kinds.includes(kind))
    const kinds = current.kinds.filter(
      (k) => stepKinds(current, recipe.mode).includes(k) || recipe.blocks.some((b) => b.kind === k && blockApplies(b, recipe.mode)),
    )
    const last = at === steps.length - 1
    const stillMissing = missingBlocks(recipe).filter((k) => indexOf(k) >= 0)
    content = (
      <>
        <ol className="stepper" ref={stepperRef} aria-label="步驟">
          {steps.map((s, k) => {
            const done = k !== at && stepDone(s, recipe)
            return (
              <li key={s.id} className={`${k === at ? 'current' : ''}${done ? ' done' : ''}`}>
                <button aria-current={k === at ? 'step' : undefined} onClick={() => go(k)}>
                  <span className="step-no" aria-hidden>{done ? <Check size={12} strokeWidth={2.5} /> : k + 1}</span>
                  <span className="step-label">{s.label}</span>
                  {done && <span className="vh">（已完成）</span>}
                </button>
              </li>
            )
          })}
        </ol>
        <div className="ed-body" ref={bodyRef}>
          {/* The stepper already shows the step's number and name, so only the hint is seen; the heading stays for screen readers. */}
          <div className="step-head">
            <h2 className="vh">
              第 {at + 1} 步，共 {steps.length} 步：{current.label}
            </h2>
            <p>{current.hint}</p>
          </div>
          {current.id === 'job' && modeSwitch}
          {current.id === 'job' && !kinds.includes('task') && rulesRow}
          {(current.id === 'content' || current.id === 'params') && vars}
          {kinds.flatMap((kind) => {
            const present = recipe.blocks.map((b, i) => [b, i] as const).filter(([b]) => b.kind === kind && blockApplies(b, recipe.mode))
            if (kind === 'custom') return present.map(([b, i]) => row(b, i))
            const rows = present.length ? present.map(([b, i]) => row(b, i)) : [emptyRow(kind)]
            return kind === 'task' && rulesRow ? [...rows, rulesRow] : rows
          })}
          {current.id === 'finish' && (
            <div className="addblock">
              <span>還想補充</span>
              <button className="chip add" onClick={() => addBlock('custom')}>
                <Plus size={12} style={{ verticalAlign: '-1px' }} /> 自訂段落
              </button>
            </div>
          )}
          {last && stillMissing.length > 0 && (
            <div className="addblock needed">
              <span>還沒選的必選積木</span>
              {stillMissing.map((k) => (
                <button key={k} className="chip add need" onClick={() => go(indexOf(k))}>
                  {blockLabel(k)}・{steps[indexOf(k)].label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="step-nav">
          {at > 0 ? (
            <button className="btn ghost" onClick={() => go(at - 1)}>
              <ArrowLeft size={14} /> 上一步
            </button>
          ) : (
            <span />
          )}
          {last ? (
            <button className="btn step-finish" onClick={onFinish}>
              看完整 Prompt <ArrowRight size={14} />
            </button>
          ) : (
            <button className="btn" onClick={() => go(at + 1)}>
              下一步：{steps[at + 1].label} <ArrowRight size={14} />
            </button>
          )}
        </div>
      </>
    )
  } else {
    content = (
      <div className="ed-body">
        {modeSwitch}
        {vars}
        {!recipe.blocks.some((b) => b.kind === 'task' && blockApplies(b, recipe.mode)) && rulesRow}
        {recipe.blocks.flatMap((b, i) => (!blockApplies(b, recipe.mode) || !changeable(b.kind) ? [] : b.kind === 'task' && rulesRow ? [row(b, i), rulesRow] : [row(b, i)]))}

        {recipe.blocks.length === 0 && (
          <p className="start-hint">
            從空白開始：依序加入下面的積木，排越前面的，AI 越重視。先選「任務」說清楚要做什麼，再加風格和配色。
          </p>
        )}

        {requiredAddable.length > 0 && (
          <div className="addblock needed">
            <span>還缺的必要積木</span>
            {requiredAddable.map((d) => (
              <button key={d.kind} className="chip add need" onClick={() => addBlock(d.kind)}>
                <Plus size={12} style={{ verticalAlign: '-1px' }} /> {d.label}
              </button>
            ))}
          </div>
        )}
        {emptyRequired.length > 0 && <p className="start-hint">「{emptyRequired.join('」、「')}」還沒選任何選項。</p>}

        {(!settled || optional.length > 0) && (
          <div className="addblock">
            <span>{requiredAddable.length ? '其他積木' : '加入積木'}</span>
            {optional.map((d) => (
              <button key={d.kind} className="chip add" onClick={() => addBlock(d.kind)}>
                <Plus size={12} style={{ verticalAlign: '-1px' }} /> {d.label}
              </button>
            ))}
            {!settled && (
              <button className="chip add" onClick={() => addBlock('custom')}>
                <Plus size={12} style={{ verticalAlign: '-1px' }} /> 自訂段落
              </button>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <main className="editor" id="editor">
      <div className="ed-head">
        <div className="ed-title">
          {editableTitle ? (
            <>
              <label className="vh" htmlFor="title">配方名稱</label>
              <input
                id="title"
                className="title-input"
                value={recipe.title}
                placeholder="幫這個配方取個名字"
                onChange={(e) => onChange({ ...recipe, title: e.target.value })}
              />
            </>
          ) : (
            <h1>{recipe.title}</h1>
          )}
          {credited(recipe.source) && <Credit source={recipe.source} />}
        </div>
        <div className="ed-actions">
          {dirty && !isMine && (
            <button className="btn ghost" onClick={onReset}>
              <RotateCcw size={14} /> 還原
            </button>
          )}
          {isMine ? (
            <button className="btn ghost" onClick={onDelete}>
              <Trash2 size={14} /> 刪除
            </button>
          ) : (
            <button className={`btn${isDraft ? ' primary' : ''}`} onClick={onSaveCopy}>
              <Save size={14} /> {isDraft ? '存成我的配方' : '另存為我的配方'}
            </button>
          )}
        </div>
      </div>

      <div className="textfilter view-switch" role="group" aria-label="編輯方式">
        <button aria-pressed={guided} onClick={() => onView('steps')}>一步一步</button>
        <button aria-pressed={!guided} onClick={() => onView('all')}>全部展開</button>
      </div>

      {content}
    </main>
  )
}
