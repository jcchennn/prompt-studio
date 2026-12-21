import { BLOCK_BY_KIND, blockHeading, canvasOf, MODE_RULES } from './blocks'
import { colorName, isHex } from './colorName'
import type { BlockDef, BlockValue, OptionDef, OutputFormat, Recipe, Segment, TaskMode, VarDef } from './types'

const VAR_RE = /\{\{\s*([\w-]+)\s*\}\}/g

/** A picked color as the prompt says it: a plain English name, then the exact code, e.g. "a soft cream (#f6f1e6)". */
export const colorPhrase = (hex: string) => `${colorName(hex.toLowerCase())} (${hex.toLowerCase()})`

export function interpolate(text: string, vars: VarDef[]): string {
  // An optional variable left empty takes its whole sentence with it.
  for (const v of vars) {
    if (v.optional && !v.value.trim()) text = text.replace(new RegExp(`[^.!?。]*\\{\\{\\s*${v.key}\\s*\\}\\}[^.!?。]*[.!?。]?\\s*`, 'g'), '')
  }
  return text.replace(VAR_RE, (_, key: string) => {
    const v = vars.find((x) => x.key === key)
    if (!v) return `[${key}]`
    if (v.kind === 'color' && isHex(v.value)) return colorPhrase(v.value)
    return v.value.trim() || `[${v.label}]`
  })
}

/** Variables referenced in the recipe that have no value yet. */
export function missingVars(recipe: Recipe): VarDef[] {
  const used = new Set<string>()
  for (const b of recipe.blocks) for (const m of (b.text ?? '').matchAll(VAR_RE)) used.add(m[1])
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

/** Chinese, Japanese or Korean characters: the user wrote this part in their own language. */
export const hasCJK = (s: string) => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(s)

/** A Chinese sentence typed without an ending gets a 。, so it does not run into the English that follows. */
const closeCJK = (s: string) => (hasCJK(s.slice(-1)) ? `${s}。` : s)

/** The picked background as a sentence: a plain color name, then the exact code. Grading never repaints a background. */
function backgroundOf(value: BlockValue, mode: TaskMode, format: OutputFormat): string {
  if (value.kind !== 'color' || mode === 'grade' || !isHex(value.background)) return ''
  const hex = value.background.toLowerCase()
  return format === 'midjourney' ? `${colorName(hex).replace(/^an? /, '')} background ${hex}` : `Background color: ${colorName(hex)} (${hex}).`
}

/** The picked lettering color, said the same way. No text (不放字) means no lettering to color. */
function inkOf(value: BlockValue, format: OutputFormat): string {
  if (value.kind !== 'typography' || value.options.includes('none') || !isHex(value.ink)) return ''
  const hex = value.ink.toLowerCase()
  return format === 'midjourney' ? `${colorName(hex).replace(/^an? /, '')} lettering ${hex}` : `Lettering color: ${colorName(hex)} (${hex}).`
}

/** The letters' outline color, while an outline (字框) is picked. */
function strokeOf(value: BlockValue, format: OutputFormat): string {
  if (value.kind !== 'typography' || !value.options.some((id) => id.startsWith('outline-')) || !isHex(value.stroke)) return ''
  const hex = value.stroke.toLowerCase()
  return format === 'midjourney' ? `${colorName(hex).replace(/^an? /, '')} letter outlines ${hex}` : `Letter outline color: ${colorName(hex)} (${hex}).`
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

function renderBlock(value: BlockValue, mode: TaskMode, format: OutputFormat, vars: VarDef[]): string {
  const def = value.kind === 'custom' ? undefined : BLOCK_BY_KIND[value.kind]
  const opts = selected(def, value, mode)
  const custom = value.text ? closeCJK(interpolate(value.text, vars).trim()) : ''
  const background = [backgroundOf(value, mode, format) || inkOf(value, format), strokeOf(value, format), captionOf(value, format)].filter(Boolean).join(format === 'midjourney' ? ', ' : ' ')
  const topic = topicOf(value, format, vars)

  if (format === 'midjourney') {
    if (value.kind === 'avoid' || value.kind === 'format') return '' // emitted as params
    const parts = [topic, ...opts.map((o) => stripEnd(o.text)), background, ...(custom ? [stripEnd(custom.replace(/\s*\n+\s*/g, ' '))] : [])]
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
  return [topic, ...opts.map(textOf), background, custom].filter(Boolean).join(' ')
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export interface Assembled {
  segments: Segment[]
  text: string
}

export function assemble(recipe: Recipe, format: OutputFormat): Assembled {
  const segments: Segment[] = []
  recipe.blocks.forEach((value, blockIndex) => {
    if (!blockApplies(value, recipe.mode)) return
    const text = renderBlock(value, recipe.mode, format, recipe.variables)
    if (!text) return
    segments.push({ blockIndex, kind: value.kind, heading: blockHeading(value.kind, value.heading), text })
  })

  // A mode's fixed rules follow the task, or open the prompt when there is none. blockIndex -1: no block owns them.
  const rules = MODE_RULES[recipe.mode]
  if (rules) {
    const sep = format === 'midjourney' ? ', ' : ' '
    const text = rules.rules.map((r) => (format === 'midjourney' ? stripEnd(r.text) : r.text)).join(format === 'sections' ? '\n' : sep)
    const at = segments.findIndex((s) => s.kind === 'task') + 1
    segments.splice(at, 0, { blockIndex: -1, kind: 'custom', heading: rules.heading, text })
  }

  if (format === 'midjourney') {
    const params: string[] = []
    recipe.blocks.forEach((value, blockIndex) => {
      if (value.kind === 'format') {
        const opts = selected(BLOCK_BY_KIND.format, value, recipe.mode)
        const { ar, textOf } = canvasOf(opts)
        if (ar) params.push(`--ar ${ar[0]}:${ar[1]}`)
        const rest = opts.filter((o) => !o.ratio && textOf(o)).map((o) => stripEnd(textOf(o)))
        if (rest.length) segments.splice(1, 0, { blockIndex, kind: 'format', heading: 'FORMAT', text: rest.join(', ') })
      }
      if (value.kind === 'avoid') {
        const terms = selected(BLOCK_BY_KIND.avoid, value, recipe.mode).map((o) => o.text)
        if (value.text) terms.push(stripEnd(interpolate(value.text, recipe.variables)).replace(/^avoid:?\s*/i, ''))
        if (terms.length) params.push(`--no ${terms.join(', ')}`)
      }
      void blockIndex
    })
    const body = segments.map((s) => s.text).join(', ')
    if (params.length) {
      const pIndex = recipe.blocks.findIndex((b) => b.kind === 'format' || b.kind === 'avoid')
      segments.push({ blockIndex: pIndex, kind: 'format', heading: 'PARAMS', text: params.join(' ') })
    }
    return { segments, text: [body, params.join(' ')].filter(Boolean).join(' ') }
  }

  if (format === 'sections') {
    const text = segments
      .map((s, i) => (i === 0 && s.kind === 'task' ? s.text : `${s.heading}\n${s.text}`))
      .join('\n\n')
    return { segments, text }
  }

  const multiline = segments.some((s) => s.text.includes('\n'))
  return { segments, text: segments.map((s) => s.text).join(multiline ? '\n\n' : ' ') }
}
