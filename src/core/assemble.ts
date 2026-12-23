import { BLOCK_BY_KIND, blockHeading, canvasOf, MODE_RULES, rulesFor } from './blocks'
import { hasCJK } from './cjk'
import { colorName, isHex } from './colorName'
import type { BlockDef, BlockValue, OptionDef, OutputFormat, Recipe, Segment, TaskMode, VarDef } from './types'
import { namedColor, replaceVars, varKeys, withoutSentences, wordsOf } from './vars'

/** A picked color as the prompt says it: a plain English name, then the exact code, e.g. "a soft cream (#f6f1e6)". */
export const colorPhrase = (hex: string) => `${colorName(hex.toLowerCase())} (${hex.toLowerCase()})`

/**
 * Fills in the variables a text names. An optional variable left empty takes its whole sentence with it, and a
 * `{{name}}` no variable has stays as typed.
 */
export function interpolate(text: string, vars: VarDef[]): string {
  const empty = new Set(vars.filter((v) => v.optional && !v.value.trim()).map((v) => v.key))
  return replaceVars(withoutSentences(text, empty), (key) => {
    const v = vars.find((x) => x.key === key)
    if (!v) return null
    if (v.kind === 'color' && isHex(v.value)) return colorPhrase(v.value)
    return v.value.trim() || `[${v.label}]`
  })
}

/** Variables the recipe's words name (free text, topic, place) that have no value yet. */
export function missingVars(recipe: Recipe): VarDef[] {
  const used = new Set(recipe.blocks.flatMap((b) => wordsOf(b).flatMap(varKeys)))
  return recipe.variables.filter((v) => used.has(v.key) && !v.optional && !v.value.trim())
}

export function optionsFor(def: BlockDef, mode: TaskMode) {
  return def.options.filter((o) => !o.modes || o.modes.includes(mode))
}

/** Mode-specific blocks hide in the other mode, unless they carry free text (imported text never disappears). */
export function blockApplies(value: Pick<BlockValue, 'kind' | 'text'>, mode: TaskMode): boolean {
  if (value.kind === 'custom' || value.text?.trim()) return true
  const modes = BLOCK_BY_KIND[value.kind].modes
  return !modes || modes.includes(mode)
}

/**
 * Each mode has its own main tasks, so a task without a main task for the new mode gets that mode's first.
 * The old one stays in the list (it is ignored in the other mode), so switching back restores it.
 * 轉換照片 has no task to choose: its fixed rules restyle, and the task block is not rendered there.
 * A task that is only free text (imported or crawled) is left alone.
 */
export function switchMode(recipe: Recipe, mode: TaskMode): Recipe {
  const def = BLOCK_BY_KIND.task
  const offered = optionsFor(def, mode).filter((o) => !o.hideIn?.includes(mode))
  const blocks = recipe.blocks.map((b) => {
    if (b.kind !== 'task' || (b.text?.trim() && !b.options.length)) return b
    // Picks from other modes stay, unseen, for the way back; a mode with no task to choose (轉換照片) adds none.
    if (!offered.length || offered.some((o) => o.group === 'job' && b.options.includes(o.id))) return b
    const first = offered.find((o) => o.group === 'job') ?? offered[0]
    return { ...b, options: [...b.options, first.id] }
  })
  return { ...recipe, mode, blocks }
}

const stripEnd = (s: string) => s.trim().replace(/[.。]+$/, '')

/** A Chinese sentence typed without an ending gets a 。, so it does not run into the English that follows. */
const closeCJK = (s: string) => (hasCJK(s.slice(-1)) ? `${s}。` : s)

/**
 * A color picked in a block, the one way every picker says it: a sentence with a plain color name, then the exact
 * code ("Background color: a soft cream (#f6f1e6)."), or a Midjourney phrase ("soft cream background #f6f1e6").
 */
function saidColor(hex: string, format: OutputFormat, label: string, noun: string): string {
  const code = hex.toLowerCase()
  return format === 'midjourney' ? `${colorName(code).replace(/^an? /, '')} ${noun} ${code}` : `${label}: ${colorPhrase(code)}.`
}

/**
 * The picked background. Grading never repaints a background, and a color variable the block's text names says
 * the color instead (`namedColor`).
 */
function backgroundOf(value: BlockValue, mode: TaskMode, format: OutputFormat, vars: VarDef[]): string {
  if (value.kind !== 'color' || mode === 'grade' || !isHex(value.background) || namedColor(value, vars)) return ''
  return saidColor(value.background, format, 'Background color', 'background')
}

/** The picked lettering color. No text (不放字) means no lettering to color. */
function inkOf(value: BlockValue, format: OutputFormat, vars: VarDef[]): string {
  if (value.kind !== 'typography' || value.options.includes('none') || !isHex(value.ink) || namedColor(value, vars)) return ''
  return saidColor(value.ink, format, 'Lettering color', 'lettering')
}

/** The letters' outline color, while an outline (字框) is picked. */
function strokeOf(value: BlockValue, format: OutputFormat): string {
  if (value.kind !== 'typography' || !value.options.some((id) => id.startsWith('outline-')) || !isHex(value.stroke)) return ''
  return saidColor(value.stroke, format, 'Letter outline color', 'letter outlines')
}

/** The caption's own words, while 副標 is 自訂. */
function captionOf(value: BlockValue, format: OutputFormat): string {
  const words = value.caption?.replace(/\s+/g, ' ').trim()
  if (value.kind !== 'typography' || !value.options.includes('subline-custom') || !words) return ''
  return format === 'midjourney' ? `caption "${words}"` : `The caption reads: “${words}”.`
}

function selected(def: BlockDef | undefined, value: BlockValue, mode: TaskMode) {
  if (!def) return []
  const opts = optionsFor(def, mode)
  return value.options.map((id) => opts.find((o) => o.id === id)).filter((o) => o !== undefined)
}

/** A phrase the user typed, closed as a sentence: 。 after Chinese, a period after anything else. */
const sentence = (s: string) => (hasCJK(s.slice(-1)) ? `${s}。` : /[.!?。！？]$/.test(s) ? s : `${s}.`)

/** 主題內容's topic and place, in the user's words, ahead of the picked options: the subject leads. */
function topicOf(value: BlockValue, format: OutputFormat, vars: VarDef[]): string {
  if (value.kind !== 'subject') return ''
  const topic = interpolate(value.topic ?? '', vars).replace(/\s+/g, ' ').trim()
  const place = interpolate(value.place ?? '', vars).replace(/\s+/g, ' ').trim()
  if (format === 'midjourney') return [topic && stripEnd(topic), place && `in ${stripEnd(place)}`].filter(Boolean).join(', ')
  return [topic && `Subject: ${sentence(topic)}`, place && `Place: ${sentence(place)}`].filter(Boolean).join(' ')
}

/** An option's fragment in a Midjourney copy. */
const midjourneyText = (o: OptionDef) => o.midjourney ?? o.text

/** A list marker at the start of a line: "- ", "• ", "1. ". */
const BULLET = /^(?:[-*•・]|\d{1,2}[.)])\s+/

/** Free text on one line, as Midjourney takes it: list markers dropped, lines that do not end a sentence joined by commas. */
function oneLine(s: string): string {
  const lines = s.split(/\n+/).map((l) => l.trim().replace(BULLET, '')).filter(Boolean)
  return lines.reduce((out, l) => (out ? `${out}${/[.!?;:,。！？；：，、]$/.test(out) ? ' ' : ', '}${l}` : l), '')
}

/** A label that opens a typed avoid list, already said by --no: "Avoid:", "Negative prompt:", 「避免：」. */
const AVOID_LABEL = /^(?:avoid\b:?|negative(?: prompt)?\s*[:：]|避免\s*[:：]?)\s*/i

/** The avoid block's terms for --no: its picks, then each line or item the user typed, without markers or periods. */
function avoidTerms(value: BlockValue, mode: TaskMode, vars: VarDef[]): string[] {
  const picked = selected(BLOCK_BY_KIND.avoid, value, mode).map((o) => stripEnd(midjourneyText(o)))
  const typed = interpolate(value.text ?? '', vars)
    .split(/\n+/)
    .map((l) => stripEnd(l.trim().replace(BULLET, '').replace(AVOID_LABEL, '')))
  return [...picked, ...typed].filter(Boolean)
}

/** A Midjourney parameter typed into free text, e.g. `--stylize 250`; `key` is its name in lower case. */
interface TypedParam {
  key: string
  text: string
  value: string
  blockIndex: number
}

/** Where a typed parameter starts: `--` and a letter, at the start of a line or after a space. */
const PARAM_AT = /(?:^|\s)--[a-z]/i

/** Splits the parameters off each line of free text: they belong at the end of a Midjourney prompt, said once. */
function splitParams(text: string, blockIndex: number): { words: string; params: TypedParam[] } {
  const params: TypedParam[] = []
  const lines = text.split('\n').map((line) => {
    const at = line.search(PARAM_AT)
    if (at < 0) return line
    for (const chunk of line.slice(at).trim().split(/\s+(?=--[a-z])/i)) {
      const [, name, value] = chunk.match(/^--([a-z][\w-]*)\s*(.*)$/i) ?? []
      if (name) params.push({ key: name.toLowerCase(), text: chunk, value: value.trim(), blockIndex })
    }
    return line.slice(0, at)
  })
  return { words: lines.join('\n').trim(), params }
}

function renderBlock(value: BlockValue, mode: TaskMode, format: OutputFormat, vars: VarDef[]): string {
  const def = value.kind === 'custom' ? undefined : BLOCK_BY_KIND[value.kind]
  const opts = selected(def, value, mode)
  const custom = value.text ? closeCJK(interpolate(value.text, vars).trim()) : ''
  const background = [backgroundOf(value, mode, format, vars) || inkOf(value, format, vars), strokeOf(value, format), captionOf(value, format)].filter(Boolean).join(format === 'midjourney' ? ', ' : ' ')
  const topic = topicOf(value, format, vars)

  if (format === 'midjourney') {
    // The canvas's ratio becomes --ar; the rest of the format block (layout, orientation without a ratio) is said.
    const said = value.kind === 'format' ? opts.filter((o) => !o.ratio).map(canvasOf(opts).textOf) : opts.map(midjourneyText)
    const parts = [topic, ...said.filter(Boolean).map(stripEnd), background, custom && labelled(value, stripEnd(oneLine(custom)))]
    return parts.filter(Boolean).join(', ')
  }

  if (def?.render === 'list') {
    const terms = opts.map((o) => o.text)
    if (format === 'sections') {
      const body = terms.length ? terms.map((t, i) => (i === 0 ? cap(t) : t)).join(def.sectionJoin ?? ', ') : ''
      return [body, custom].filter(Boolean).join('\n')
    }
    if (!terms.length) return custom && !custom.toLowerCase().startsWith(def.lead!.toLowerCase()) ? `${def.lead} ${custom}` : custom
    return [`${def.lead} ${terms.join(', ')}.`, custom].filter(Boolean).join(' ')
  }

  const textOf = value.kind === 'format' ? canvasOf(opts).textOf : (o: OptionDef) => o.text
  return [topic, ...opts.map(textOf), background, format === 'sections' ? custom : labelled(value, custom)].filter(Boolean).join(' ')
}

/**
 * A pasted section the library has no block for keeps its own heading in the formats that print no headings
 * (「Lighting: soft window light」 reads as it was pasted); 分段 prints it as the section's heading instead.
 */
const labelled = (value: BlockValue, text: string) =>
  value.kind === 'custom' && value.heading && text ? `${value.heading}${hasCJK(value.heading) ? '：' : ': '}${text}` : text

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export interface Assembled {
  segments: Segment[]
  text: string
}

/** The prompt as copied: each segment after its separator, under its heading when it is titled. */
export const joinSegments = (segments: Segment[]) => segments.map((s) => `${s.sep}${s.titled ? `${s.heading}\n` : ''}${s.text}`).join('')

type Part = Omit<Segment, 'sep' | 'titled'>

export function assemble(recipe: Recipe, format: OutputFormat): Assembled {
  const { mode, variables: vars } = recipe
  const mj = format === 'midjourney'
  const parts: Part[] = []
  /** Midjourney: what the format block says besides its ratio, read early. */
  const layout: Part[] = []
  /** Midjourney: the picked canvas, the parameters typed into free text, and every avoid term. */
  let canvas: Part | undefined
  const typed: TypedParam[] = []
  const avoid: { blockIndex: number; terms: string[] }[] = []

  recipe.blocks.forEach((value, blockIndex) => {
    if (!blockApplies(value, mode)) return
    let block = value
    if (mj && value.text) {
      const { words, params } = splitParams(value.text, blockIndex)
      typed.push(...params)
      block = { ...value, text: words }
    }
    if (mj && value.kind === 'avoid') {
      const terms = avoidTerms(block, mode, vars)
      if (terms.length) avoid.push({ blockIndex, terms })
      return
    }
    if (mj && value.kind === 'format' && !canvas) {
      const { ar } = canvasOf(selected(BLOCK_BY_KIND.format, value, mode))
      if (ar) canvas = { blockIndex, kind: 'format', heading: 'PARAMS', text: `--ar ${ar[0]}:${ar[1]}` }
    }
    const text = renderBlock(block, mode, format, vars)
    if (!text) return
    ;(mj && value.kind === 'format' ? layout : parts).push({ blockIndex, kind: value.kind, heading: blockHeading(value.kind, value.heading), text })
  })

  // A mode's fixed rules follow the task, or open the prompt when there is none. blockIndex -1: no block owns them.
  const rules = rulesFor(recipe)
  if (rules.length) {
    const sep = mj ? ', ' : ' '
    const text = rules.map((r) => (mj ? stripEnd(r.text) : r.text)).join(format === 'sections' ? '\n' : sep)
    const at = parts.findIndex((s) => s.kind === 'task') + 1
    parts.splice(at, 0, { blockIndex: -1, kind: 'custom', heading: MODE_RULES[mode]!.heading, text })
  }

  if (mj) {
    // The layout follows the first part, as it always has: Midjourney weighs the start of a prompt most.
    parts.splice(1, 0, ...layout)
    // Parameters close the prompt, each once: the picked canvas wins over a typed --ar, and every --no is merged.
    const typedShape = typed.find((p) => p.key === 'ar' || p.key === 'aspect')
    const params: Part[] = []
    const shape = canvas ?? (typedShape && { blockIndex: typedShape.blockIndex, kind: recipe.blocks[typedShape.blockIndex].kind, heading: 'PARAMS', text: typedShape.text })
    if (shape) params.push(shape)
    const seen = new Set(['ar', 'aspect', 'no'])
    for (const p of typed) {
      if (seen.has(p.key)) continue
      seen.add(p.key)
      params.push({ blockIndex: p.blockIndex, kind: recipe.blocks[p.blockIndex].kind, heading: 'PARAMS', text: p.text })
    }
    const typedNo = typed.filter((p) => p.key === 'no' && p.value)
    const no = [...avoid.flatMap((a) => a.terms), ...typedNo.map((p) => stripEnd(p.value))]
    if (no.length) params.push({ blockIndex: (avoid[0] ?? typedNo[0]).blockIndex, kind: 'avoid', heading: 'PARAMS', text: `--no ${no.join(', ')}` })
    const segments: Segment[] = [
      ...parts.map((s, i) => ({ ...s, sep: i ? ', ' : '', titled: false })),
      ...params.map((s, i) => ({ ...s, sep: parts.length || i ? ' ' : '', titled: false })),
    ]
    return { segments, text: joinSegments(segments) }
  }

  if (format === 'sections') {
    // A prompt that opens with its task opens on the task itself, without a heading.
    const segments = parts.map((s, i) => ({ ...s, sep: i ? '\n\n' : '', titled: !(i === 0 && s.kind === 'task') }))
    return { segments, text: joinSegments(segments) }
  }

  const multiline = parts.some((s) => s.text.includes('\n'))
  const segments = parts.map((s, i) => ({ ...s, sep: i ? (multiline ? '\n\n' : ' ') : '', titled: false }))
  return { segments, text: joinSegments(segments) }
}
