import { BLOCK_BY_KIND, blockHeading } from './blocks'
import type { BlockDef, BlockValue, OutputFormat, Recipe, Segment, TaskMode, VarDef } from './types'

const VAR_RE = /\{\{\s*([\w-]+)\s*\}\}/g

export function interpolate(text: string, vars: VarDef[]): string {
  return text.replace(VAR_RE, (_, key: string) => {
    const v = vars.find((x) => x.key === key)
    if (!v) return `[${key}]`
    return v.value.trim() || `[${v.label}]`
  })
}

/** Variables referenced in the recipe that have no value yet. */
export function missingVars(recipe: Recipe): VarDef[] {
  const used = new Set<string>()
  for (const b of recipe.blocks) for (const m of (b.text ?? '').matchAll(VAR_RE)) used.add(m[1])
  return recipe.variables.filter((v) => used.has(v.key) && !v.value.trim())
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
 * Task options are mode-specific, so a task without one for the new mode gets that mode's first option.
 * The old option stays in the list (it is ignored in the other mode), so switching back restores it.
 * A task that is only free text (imported or crawled) is left alone.
 */
export function switchMode(recipe: Recipe, mode: TaskMode): Recipe {
  const available = optionsFor(BLOCK_BY_KIND.task, mode)
  const blocks = recipe.blocks.map((b) => {
    if (b.kind !== 'task' || (b.text?.trim() && !b.options.length)) return b
    if (available.some((o) => b.options.includes(o.id))) return b
    return { ...b, options: [...b.options, available[0].id] }
  })
  return { ...recipe, mode, blocks }
}

const stripEnd = (s: string) => s.trim().replace(/[.。]+$/, '')

function selected(def: BlockDef | undefined, value: BlockValue, mode: TaskMode) {
  if (!def) return []
  const opts = optionsFor(def, mode)
  return value.options.map((id) => opts.find((o) => o.id === id)).filter((o) => o !== undefined)
}

function renderBlock(value: BlockValue, mode: TaskMode, format: OutputFormat, vars: VarDef[]): string {
  const def = value.kind === 'custom' ? undefined : BLOCK_BY_KIND[value.kind]
  const opts = selected(def, value, mode)
  const custom = value.text ? interpolate(value.text, vars).trim() : ''

  if (format === 'midjourney') {
    if (value.kind === 'avoid' || value.kind === 'format') return '' // emitted as params
    const parts = [...opts.map((o) => stripEnd(o.text)), ...(custom ? [stripEnd(custom.replace(/\s*\n+\s*/g, ' '))] : [])]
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

  return [...opts.map((o) => o.text), custom].filter(Boolean).join(' ')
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

  if (format === 'midjourney') {
    const params: string[] = []
    recipe.blocks.forEach((value, blockIndex) => {
      if (value.kind === 'format') {
        const opts = selected(BLOCK_BY_KIND.format, value, recipe.mode)
        const ar = opts.find((o) => o.mj)
        if (ar?.mj) params.push(ar.mj)
        const rest = opts.filter((o) => !o.mj).map((o) => stripEnd(o.text))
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
