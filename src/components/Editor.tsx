import { ArrowLeft, ArrowRight, Check, Lock, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react'
import { Fragment, useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { useToaster } from '../app/useToast'
import { blockApplies, optionsFor } from '../core/assemble'
import { BLOCK_BY_KIND, BLOCK_ORDER, BLOCKS, blockLabel, conflictsIn, contradicted, groupLabel, MODE_RULES, optionLines, refLabel, rulesFor, toggleOption, unmet, waiting, type OptionLine, type OptionRef } from '../core/blocks'
import { credited } from '../core/credit'
import { isLockedPick, resetStacking, resettable, settle, switchIn, type SwitchRun } from '../core/defaults'
import { libraryKinds, settledIn, stepAt, stepDone, stepKinds, stepsFor, varsStep, type Step } from '../core/steps'
import { MODES } from '../core/taxonomy'
import { missingBlocks, requiredBlocks } from '../core/structure'
import type { BlockDef, BlockKind, BlockValue, OptionDef, Recipe, TaskMode, VarDef } from '../core/types'
import { blockNamesVar, namedColor, namesVar } from '../core/vars'
import { msg, recipeTitle, varLabel } from '../i18n'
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
  /** An edit, and the block it changed: the label marks that sentence. `null` clears the mark (a block removed). */
  onChange: (r: Recipe, changedBlock?: number | null) => void
  onReset: () => void
  onSaveCopy: () => void
  onDelete: () => void
  /** Guided steps, or every block at once. */
  view: EditorView
  onView: (v: EditorView) => void
  /** The last step's button: unfold the prompt beside the plate. */
  onFinish: () => void
  ref?: Ref<EditorHandle>
}

/** What the app can ask of the editor. */
export interface EditorHandle {
  /** Brings a variable's field into view, on its step, and puts the focus in it (a copy held back for it). */
  showVar: (key: string) => void
}

/** What the last pick took back elsewhere, shown under the block it was picked in. Labels are read when shown. */
interface Notice {
  block: number
  picked: OptionRef
  dropped: OptionRef[]
  restored: OptionRef[]
}

export const EDITOR_VIEWS = ['steps', 'all'] as const
export type EditorView = (typeof EDITOR_VIEWS)[number]

/** What the picker opens on before a color is chosen: the warm paper most plates are drawn on. */
import { isHex } from '../core/colorName'

const PAPER = '#f3ede1'
const INK = '#38393b'

/** The block without one of its optional fields, so a cleared color or text leaves nothing behind in storage. */
const withoutKey = (b: BlockValue, key: 'background' | 'ink' | 'stroke' | 'text'): BlockValue => {
  const next = { ...b }
  delete next[key]
  return next
}

/** The 色彩 block's background color: a swatch that opens the system color picker, and a way back to none. */
/** A color picker line under a block's chips: 背景色 in 色彩, 文字顏色 and 字框顏色 in 文字. */
function ColorPick({ label, start, value, onPick, onClear }: { label: string; start: string; value?: string; onPick: (hex: string) => void; onClear?: () => void }) {
  const m = msg().editor
  return (
    <div className="optline bg-pick" role="group" aria-label={label}>
      <span className="optline-label" aria-hidden>
        {label}
      </span>
      <div className="chips">
        <label className={`chip bg-swatch${value ? ' set' : ''}`} title={m.pickWith(label)}>
          <span className="dot" style={value ? { background: value } : undefined} aria-hidden />
          {value ? value.toUpperCase() : m.pickColor}
          <input type="color" value={value ?? start} onChange={(e) => onPick(e.target.value)} aria-label={m.pickLabel(label)} />
        </label>
        {value && onClear && (
          <button className="chip add" onClick={onClear}>
            {m.noColor}
          </button>
        )}
      </div>
    </div>
  )
}

type Field = 'topic' | 'place'

/** 主題內容's own words, over its chips: what to draw (required in 從零生圖) and, optionally, where. */
function SubjectFields({ topic, place, focus, onFocused, onChange }: { topic?: string; place?: string; focus?: Field; onFocused?: () => void; onChange: (field: Field, value: string) => void }) {
  const m = msg().editor
  return (
    <div className="optlines subject-fields">
      <div className="optline">
        <label className="optline-label" htmlFor="subject-topic">
          {m.topic}
          <em>{m.requiredMark}</em>
        </label>
        <input
          id="subject-topic"
          value={topic ?? ''}
          autoFocus={focus === 'topic'}
          onFocus={onFocused}
          placeholder={m.topicPlaceholder}
          onChange={(e) => onChange('topic', e.target.value)}
        />
      </div>
      <div className="optline">
        <label className="optline-label" htmlFor="subject-place">
          {m.place}
          <em>{m.optionalMark}</em>
        </label>
        <input
          id="subject-place"
          value={place ?? ''}
          autoFocus={focus === 'place'}
          onFocus={onFocused}
          placeholder={m.placePlaceholder}
          onChange={(e) => onChange('place', e.target.value)}
        />
      </div>
    </div>
  )
}

export function Editor({ recipe, isMine, isDraft, dirty, missing, linkedBlock, onHoverBlock, onChange, onReset, onSaveCopy, onDelete, view, onView, onFinish, ref }: Props) {
  const m = msg().editor
  const [openText, setOpenText] = useState<Set<number>>(new Set())
  // Folding lines the user opened with 展開, by block kind and line label.
  const [unfolded, setUnfolded] = useState<Set<string>>(new Set())
  /** The step shown, by id, so a copy saved from a library recipe stays where it was (`stepAt`). */
  const [stepId, setStepId] = useState<Step['id'] | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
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
  const commit = (blocks: BlockValue[], i: number, id: string) => {
    // A required choice the pick took back gets its default again, if one still fits (radio buttons never go empty).
    const { recipe: filled, dropped, restored } = settle(recipe, blocks, i, id)
    setNotice(dropped.length ? { block: i, picked: { kind: blocks[i].kind, id }, dropped, restored } : null)
    onChange(filled, i)
  }

  const toggle = (i: number, id: string) => {
    // A required choice is swapped, never cleared: clicking the only pick does nothing.
    if (isLockedPick(recipe, i, id)) return
    const b = recipe.blocks[i]
    const def = b.kind === 'custom' ? undefined : BLOCK_BY_KIND[b.kind]
    const blocks = recipe.blocks.slice()
    blocks[i] = { ...b, options: toggleOption(def, b.options, id) }
    commit(blocks, i, id)
  }

  /** Takes a block out; whatever the editor and the label held by block index moves up with the blocks after it. */
  const removeBlock = (i: number) => {
    const shift = (j: number) => (j > i ? j - 1 : j)
    setOpenText(new Set([...openText].filter((j) => j !== i).map(shift)))
    setNotice((n) => (!n || n.block === i ? null : { ...n, block: shift(n.block) }))
    onHoverBlock(null)
    onChange({ ...recipe, blocks: recipe.blocks.filter((_, j) => j !== i) }, null)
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
    if (init.option) commit(blocks, at, init.option)
    else onChange({ ...recipe, blocks }, at)
  }

  const steps = stepsFor(recipe, library)
  const at = stepAt(steps, stepId)
  const go = (k: number) => {
    setStepId(steps[k].id)
    requestAnimationFrame(() => {
      // On desktop only the body scrolls, so a new step starts at its top; on mobile the page scrolls back to the stepper.
      bodyRef.current?.scrollTo(0, 0)
      stepperRef.current?.scrollIntoView({ block: 'nearest' })
    })
  }

  const setVar = (key: string, value: string) => {
    const variables: VarDef[] = recipe.variables.map((v) => (v.key === key ? { ...v, value } : v))
    const changed = recipe.blocks.findIndex((b) => blockNamesVar(b, key))
    onChange({ ...recipe, variables }, changed >= 0 ? changed : undefined)
  }

  useImperativeHandle(ref, () => ({
    showVar(key: string) {
      const k = varsStep(steps)
      if (view === 'steps' && k >= 0 && k !== at) go(k)
      requestAnimationFrame(() => document.getElementById(`var-${key}`)?.focus())
    },
  }))

  const toaster = useToaster()
  /**
   * The recipe as it was before a run of mode switches, what the last switch made, and that switch's toast:
   * while nothing else changes, 復原 brings the recipe back, and so does switching back to the mode it was in.
   */
  const switched = useRef<(SwitchRun & { toast: number }) | null>(null)
  const setMode = (mode: TaskMode, fromKeyboard: boolean) => {
    if (mode === recipe.mode || library) return
    setNotice(null)
    // Every setting after the mode starts over; the user's own recipe saves on change, so the switch can be undone.
    const { next, run } = switchIn(recipe, mode, switched.current)
    const label = MODES.find((x) => x.id === mode)?.label ?? mode
    const shift = run && { ...run, toast: 0 }
    switched.current = shift
    onChange(next)
    if (!shift) {
      toaster.show(m.switchedBack(label))
      return
    }
    shift.toast = toaster.show(m.switched(label), {
      action: {
        label: m.undo,
        run: () => {
          if (switched.current !== shift) return
          switched.current = null
          onChange(shift.before)
        },
      },
      // From the keyboard, 復原 is many stops away: the focus goes to it, and comes back after.
      focus: fromKeyboard,
    })
  }
  // The next change, another recipe or leaving the editor takes the switch's toast and its 復原 away, and no other toast.
  useEffect(() => {
    const shift = switched.current
    if (shift && shift.after !== recipe) {
      switched.current = null
      toaster.close(shift.toast)
    }
  }, [recipe, toaster])
  useEffect(
    () => () => {
      if (switched.current) toaster.close(switched.current.toast)
    },
    [toaster],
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
    const parts = [guided && required.has(kind) ? m.required : guided && settled ? m.optional : '', oneOf ? m.pickOne : (def?.hint ?? '')]
    return m.hints(parts.filter(Boolean))
  }

  /**
   * Chips for a block, one line per choose-one group plus a line of options that stack. `name` labels a block's
   * single line, when another labelled line (a color picker) follows it, so the two line up.
   */
  const chipLines = (def: BlockDef | undefined, opts: OptionDef[], isOn: (id: string) => boolean, pick: (id: string) => void, extra: ReactNode, name?: string, after?: Record<string, ReactNode>) => {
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
          aria-description={would ? m.wouldDrop(would) : undefined}
          onClick={() => pick(o.id)}
          title={would ? m.wouldDropTitle(would) : o.text}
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
          {open ? m.collapse : m.expand(hidden)}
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
          <Fragment key={l.label}>
            <div className="optline" role="group" aria-label={l.exclusive ? m.oneOfLabel(l.label) : l.label}>
              <span className="optline-label" aria-hidden>
                {l.label}
                {l.exclusive && <em>{m.oneOf}</em>}
              </span>
              <div className="chips">
                {lineChips(l)}
                {k === lines.length - 1 && extra}
              </div>
            </div>
            {/* A field that belongs to one line (字框顏色 to 字框, 副標文字 to 副標) sits right under it. */}
            {after?.[l.label]}
          </Fragment>
        ))}
      </div>
    )
  }

  /**
   * The variable a block's text writes out (the city 字母窗景 sets), when a library recipe asks for it in its own
   * last step: the options that follow that pick (地名寫法, 拼字正確) are about the value typed, so they sit under it.
   */
  const byVar = (b: BlockValue) =>
    guided && settled && b.kind !== 'custom' ? recipe.variables.find((v) => v.kind !== 'color' && namesVar(b.text, v.key)) : undefined

  /** 字框顏色, offered once a 字框 (細框, 粗框) is picked. */
  const strokePick = (b: BlockValue, i: number) =>
    b.kind === 'typography' && b.options.some((id) => id.startsWith('outline-')) ? (
      <ColorPick label={m.outlineColor} start={INK} value={b.stroke} onPick={(hex) => setBlock(i, { ...b, stroke: hex })} onClear={() => setBlock(i, withoutKey(b, 'stroke'))} />
    ) : null

  /** 副標文字, offered once 副標 is 自訂. */
  const captionField = (b: BlockValue, i: number) =>
    b.kind === 'typography' && b.options.includes('subline-custom') ? (
      <div className="optline field-line">
        <label className="optline-label" htmlFor={`caption-${i}`}>
          {m.caption}
        </label>
        <input id={`caption-${i}`} value={b.caption ?? ''} placeholder={m.captionPlaceholder} onChange={(e) => setBlock(i, { ...b, caption: e.target.value })} />
      </div>
    ) : null

  /** The fields that belong to one line of 文字, right under it. */
  const afterLines = (b: BlockValue, i: number) => ({ [groupLabel('outline')]: strokePick(b, i), [groupLabel('subline')]: captionField(b, i) })

  const row = (b: BlockValue, i: number) => {
    const def = b.kind === 'custom' ? undefined : BLOCK_BY_KIND[b.kind]
    // Options hidden in this mode stay visible while selected, so they can be turned off.
    // Options that need another (地名寫法 on 字母窗景) wait for it.
    const offered = def
      ? optionsFor(def, recipe.mode).filter(
          (o) => !(o.needs && byVar(b)) && (b.options.includes(o.id) || (!o.hideIn?.includes(recipe.mode) && !unmet(def, o.id, b.options))),
        )
      : []
    // A group that waits on another (畫材 on 主要風格) stays hidden while the pick it follows rules out all of it.
    const opts = offered.filter((o) => !o.group || !waiting(o.group, offered, b.options))
    const notes = conflicts.filter((c) => c.a.block === i || c.b.block === i)
    // A library recipe's text that writes out a variable is the recipe's own wording: the variable is changed in 自訂內容, not the sentence.
    const templated = library && b.kind !== 'custom' && recipe.variables.some((v) => namesVar(b.text, v.key))
    // Opening 自訂文字 changes nothing until something is typed.
    const textOpen = !templated && (!!b.text || openText.has(i) || b.kind === 'custom')
    // 文字顏色 shows once there is lettering, and 背景色 outside 照片調色, unless a color variable in the block's text
    // (a library recipe's) already picks the color: the variable then decides, in the prompt and the sketch alike.
    const ownColor = !namedColor(b, recipe.variables)
    const inkPick = b.kind === 'typography' && !b.options.includes('none') && ownColor
    const paperPick = b.kind === 'color' && recipe.mode !== 'grade' && ownColor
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
              aria-label={m.resetLabel(blockLabel(b.kind, b.heading))}
              title={required.has(b.kind) ? m.resetKeepDefault : m.resetAll}
              onClick={() => {
                setNotice(null)
                onChange(reset, i)
              }}
            >
              {m.reset}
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
            !textOpen && !templated && (
              <button className="chip add" onClick={() => setOpenText(new Set([...openText, i]))}>
                <Plus size={12} style={{ verticalAlign: '-1px' }} /> {m.customText}
              </button>
            ),
            inkPick ? groupLabel('text') : undefined,
            byVar(b) ? undefined : afterLines(b, i),
          )}
          {paperPick && (
            <ColorPick
              label={m.background}
              start={PAPER}
              value={b.background}
              onPick={(hex) => setBlock(i, { ...b, background: hex })}
              onClear={() => setBlock(i, withoutKey(b, 'background'))}
            />
          )}
          {inkPick && (
            <ColorPick label={m.textColor} start={INK} value={b.ink} onPick={(hex) => setBlock(i, { ...b, ink: hex })} onClear={() => setBlock(i, withoutKey(b, 'ink'))} />
          )}
          {notice?.block === i && <p className="swap-note">{m.swapped(refLabel(notice.picked), notice.dropped.map(refLabel), notice.restored.map(refLabel))}</p>}
          {notes.map((c) => (
            <p key={`${c.a.id}-${c.b.id}`} className="clash-note">
              {m.clash(c.a.label, c.b.label)}
            </p>
          ))}
          {textOpen && (
            <textarea
              className="custom"
              aria-label={m.customTextLabel(blockLabel(b.kind, b.heading))}
              placeholder={m.customTextPlaceholder}
              value={b.text ?? ''}
              // Emptied again, a block's text goes, so typing and deleting leaves the recipe as it was.
              onChange={(e) => setBlock(i, e.target.value || b.kind === 'custom' ? { ...b, text: e.target.value } : withoutKey(b, 'text'))}
            />
          )}
        </div>
        {/* A required block stays: its choices are swapped, not removed. */}
        {!required.has(b.kind) ? (
          <button className="remove" aria-label={m.removeBlock(blockLabel(b.kind, b.heading))} onClick={() => removeBlock(i)}>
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
    const opts = optionsFor(def, recipe.mode).filter((o) => !o.hideIn?.includes(recipe.mode) && !o.needs)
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
              <Plus size={12} style={{ verticalAlign: '-1px' }} /> {m.customText}
            </button>,
          )}
          {kind === 'color' && recipe.mode !== 'grade' && <ColorPick label={m.background} start={PAPER} onPick={(hex) => addBlock('color', { background: hex })} />}
        </div>
      </section>
    )
  }

  /**
   * The mode's fixed rules, shown locked under the task: they are always in the prompt and cannot be changed,
   * unless the task already says in its own words what to do with the photo (`rulesFor`), which the row says.
   * A library recipe shows only what can be changed, so its rules (like its mode) stay out of the editor.
   */
  const modeRules = library ? undefined : MODE_RULES[recipe.mode]
  const rules = rulesFor(recipe)
  const rulesRow = modeRules ? (
    <section
      key="mode-rules"
      className={`row locked${linkedBlock === -1 ? ' linked' : ''}`}
      onMouseEnter={() => onHoverBlock(-1)}
      onMouseLeave={() => onHoverBlock(null)}
      aria-label={m.rules}
    >
      <h3>
        {m.rules}
        <span className="hint">{rules.length ? m.rulesHint : m.rulesOwnTask}</span>
      </h3>
      <ul className="rules">
        {rules.map((r) => (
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
      <div className="segmented" role="group" aria-label={m.modeGroup}>
        {MODES.map((x) => (
          <button
            key={x.id}
            aria-pressed={recipe.mode === x.id}
            title={recipe.mode === x.id ? undefined : m.switchTo(x.label)}
            onClick={(e) => setMode(x.id, e.detail === 0)}
          >
            {x.label}
          </button>
        ))}
      </div>
    </div>
  )

  const vars = recipe.variables.length > 0 && (
    <div className="vars">
      {recipe.variables.map((v) => (
        <div key={v.key} className={`var${missing.has(v.key) ? ' missing' : ''}`}>
          <label htmlFor={`var-${v.key}`}>{varLabel(recipe, v)}</label>
          {v.kind === 'color' ? (
            <div className="chips">
              <label className={`chip bg-swatch${isHex(v.value) ? ' set' : ''}`} title={m.pickWith(varLabel(recipe, v))}>
                <span className="dot" style={isHex(v.value) ? { background: v.value } : undefined} aria-hidden />
                {isHex(v.value) ? v.value.toUpperCase() : m.pickColor}
                <input id={`var-${v.key}`} type="color" value={isHex(v.value) ? v.value : PAPER} onChange={(e) => setVar(v.key, e.target.value)} />
              </label>
              {/* An optional color can go back to none: the recipe's palette picks it then. */}
              {v.optional && isHex(v.value) && (
                <button className="chip add" onClick={() => setVar(v.key, '')}>
                  {m.noColor}
                </button>
              )}
            </div>
          ) : (
          <input
            id={`var-${v.key}`}
            value={v.value}
            placeholder={m.varPlaceholder(varLabel(recipe, v))}
            aria-invalid={missing.has(v.key) || undefined}
            onChange={(e) => setVar(v.key, e.target.value)}
          />
          )}
          {recipe.blocks.map((b, i) => {
            if (b.kind === 'custom' || byVar(b)?.key !== v.key) return null
            const def = BLOCK_BY_KIND[b.kind]
            const opts = optionsFor(def, recipe.mode).filter((o) => o.needs && (b.options.includes(o.id) || (!o.hideIn?.includes(recipe.mode) && !unmet(def, o.id, b.options))))
            return opts.length ? (
              <div key={i} className="var-opts">
                {chipLines(def, opts, (id) => b.options.includes(id), (id) => toggle(i, id), null, undefined, afterLines(b, i))}
              </div>
            ) : null
          })}
        </div>
      ))}
    </div>
  )

  let content: ReactNode
  if (guided) {
    const current = steps[at]
    const indexOf = (kind: BlockKind) => steps.findIndex((x) => x.kinds.includes(kind))
    const kinds = current.kinds.filter(
      (k) => stepKinds(current, recipe.mode).includes(k) || recipe.blocks.some((b) => b.kind === k && blockApplies(b, recipe.mode)),
    )
    const last = at === steps.length - 1
    const stillMissing = missingBlocks(recipe).filter((k) => indexOf(k) >= 0)
    content = (
      <>
        <ol className="stepper" ref={stepperRef} aria-label={m.steps}>
          {steps.map((s, k) => {
            const done = k !== at && stepDone(s, recipe)
            return (
              <li key={s.id} className={`${k === at ? 'current' : ''}${done ? ' done' : ''}`}>
                <button aria-current={k === at ? 'step' : undefined} onClick={() => go(k)}>
                  <span className="step-no" aria-hidden>{done ? <Check size={12} strokeWidth={2.5} /> : k + 1}</span>
                  <span className="step-label">{s.label}</span>
                  {done && <span className="vh">{m.stepDone}</span>}
                </button>
              </li>
            )
          })}
        </ol>
        <div className="ed-body" ref={bodyRef}>
          {/* The stepper already shows the step's number and name, so only the hint is seen; the heading stays for screen readers. */}
          <div className="step-head">
            <h2 className="vh">
              {m.stepOf(at + 1, steps.length, current.label)}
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
              <span>{m.addMore}</span>
              <button className="chip add" onClick={() => addBlock('custom')}>
                <Plus size={12} style={{ verticalAlign: '-1px' }} /> {m.customBlock}
              </button>
            </div>
          )}
          {last && stillMissing.length > 0 && (
            <div className="addblock needed">
              <span>{m.missingRequired}</span>
              {stillMissing.map((k) => (
                <button key={k} className="chip add need" onClick={() => go(indexOf(k))}>
                  {m.neededIn(blockLabel(k), steps[indexOf(k)].label)}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="step-nav">
          {at > 0 ? (
            <button className="btn ghost" onClick={() => go(at - 1)}>
              <ArrowLeft size={14} /> {m.prev}
            </button>
          ) : (
            <span />
          )}
          {last ? (
            <button className="btn step-finish" onClick={onFinish}>
              {m.finish} <ArrowRight size={14} />
            </button>
          ) : (
            <button className="btn" onClick={() => go(at + 1)}>
              {m.next(steps[at + 1].label)} <ArrowRight size={14} />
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
            {m.startHint}
          </p>
        )}

        {requiredAddable.length > 0 && (
          <div className="addblock needed">
            <span>{m.missingBlocks}</span>
            {requiredAddable.map((d) => (
              <button key={d.kind} className="chip add need" onClick={() => addBlock(d.kind)}>
                <Plus size={12} style={{ verticalAlign: '-1px' }} /> {d.label}
              </button>
            ))}
          </div>
        )}
        {emptyRequired.length > 0 && <p className="start-hint">{m.emptyRequired(emptyRequired)}</p>}

        {(!settled || optional.length > 0) && (
          <div className="addblock">
            <span>{requiredAddable.length ? m.otherBlocks : m.addBlock}</span>
            {optional.map((d) => (
              <button key={d.kind} className="chip add" onClick={() => addBlock(d.kind)}>
                <Plus size={12} style={{ verticalAlign: '-1px' }} /> {d.label}
              </button>
            ))}
            {!settled && (
              <button className="chip add" onClick={() => addBlock('custom')}>
                <Plus size={12} style={{ verticalAlign: '-1px' }} /> {m.customBlock}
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
              <label className="vh" htmlFor="title">{m.titleLabel}</label>
              <input
                id="title"
                className="title-input"
                value={recipe.title}
                placeholder={m.titlePlaceholder}
                onChange={(e) => onChange({ ...recipe, title: e.target.value })}
              />
            </>
          ) : (
            <h1>{recipeTitle(recipe)}</h1>
          )}
          {credited(recipe.source) && <Credit source={recipe.source} />}
        </div>
        <div className="ed-actions">
          {dirty && !isMine && (
            <button className="btn ghost" onClick={onReset}>
              <RotateCcw size={14} /> {m.revert}
            </button>
          )}
          {isMine ? (
            <button className="btn ghost" onClick={onDelete}>
              <Trash2 size={14} /> {m.delete}
            </button>
          ) : (
            <button className={`btn${isDraft ? ' primary' : ''}`} onClick={onSaveCopy}>
              <Save size={14} /> {isDraft ? m.saveMine : m.saveCopy}
            </button>
          )}
        </div>
      </div>

      <div className="textfilter view-switch" role="group" aria-label={m.viewGroup}>
        <button aria-pressed={guided} onClick={() => onView('steps')}>{m.viewSteps}</button>
        <button aria-pressed={!guided} onClick={() => onView('all')}>{m.viewAll}</button>
      </div>

      {content}
    </main>
  )
}
