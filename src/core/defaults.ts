import { optionsFor } from './assemble'
import { BLOCK_BY_KIND, BLOCK_ORDER, contradicted, dropConflicts, toggleOption, type OptionRef } from './blocks'
import { blockFilled, requiredBlocks } from './structure'
import type { BlockKind, BlockValue, OptionDef, Recipe, TaskMode } from './types'
import { varKeys } from './vars'

/*
 * Required choices work like radio buttons: each holds a pick from the start, and a pick can only be
 * swapped for another, never taken back to nothing. A slot is one choose-one group of a required block,
 * or the whole block when it has no group (at least one pick, or its own free text).
 */

type Kind = Exclude<BlockKind, 'custom'>
type Prefer = string[] | Partial<Record<TaskMode, string[]>>

interface Slot {
  kind: Kind
  /** The choose-one group; the whole block when unset. 文字's 無文字 belongs to its 'text' group. */
  group?: string
  /** Picked first when the slot is empty, if offered and not contradicted; otherwise the first option that is. */
  prefer: Prefer
}

export const SLOTS: Slot[] = [
  { kind: 'task', group: 'job', prefer: { generate: ['gen-illustration'], grade: ['tf-grade'] } },
  { kind: 'preserve', prefer: ['identity'] },
  { kind: 'style', group: 'main-style', prefer: ['hand-drawn', 'film-35mm'] },
  // Instagram Stories: a vertical 9:16 canvas.
  { kind: 'format', group: 'orient', prefer: ['orient-portrait'] },
  { kind: 'format', group: 'ratio', prefer: ['r-9-16'] },
  { kind: 'color', group: 'palette', prefer: { generate: ['restrained-7'], transform: ['restrained-7'], grade: ['film-warm'] } },
  { kind: 'typography', group: 'text', prefer: ['none'] },
  { kind: 'mood', prefer: ['warm'] },
  { kind: 'avoid', prefer: ['ai-look'] },
  { kind: 'priority', prefer: { generate: ['restraint'], transform: ['restraint'], grade: ['faithful'] } },
]

const inSlot = (slot: Slot, o: OptionDef) => !slot.group || o.group === slot.group || (slot.group === 'text' && !!o.alone)
const offered = (kind: Kind, mode: TaskMode) => optionsFor(BLOCK_BY_KIND[kind], mode).filter((o) => !o.hideIn?.includes(mode))
const preferred = (p: Prefer, mode: TaskMode) => (Array.isArray(p) ? p : (p[mode] ?? []))

/** Whether the block already holds this slot's pick (a block slot is also held by free text or a background). */
function held(slot: Slot, b: BlockValue): boolean {
  const def = BLOCK_BY_KIND[slot.kind]
  if (!slot.group) return blockFilled(b)
  return b.options.some((id) => {
    const o = def.options.find((x) => x.id === id)
    return !!o && inSlot(slot, o)
  })
}

const slotKey = (s: Slot) => `${s.kind}:${s.group ?? ''}`

/** The slots of the recipe's required blocks that hold a pick now. */
export function heldSlots(recipe: Recipe): Set<string> {
  const required = new Set(requiredBlocks(recipe.mode))
  return new Set(SLOTS.filter((s) => required.has(s.kind) && recipe.blocks.some((b) => b.kind === s.kind && held(s, b))).map(slotKey))
}

/**
 * Gives every empty slot of the recipe's required blocks its default pick, adding a missing block at its
 * canonical place. `only` limits it to the given slots (those a pick elsewhere just emptied).
 * A slot whose every option contradicts the recipe stays empty.
 */
export function withDefaults(recipe: Recipe, only?: Set<string>): Recipe {
  const required = new Set(requiredBlocks(recipe.mode))
  let blocks = recipe.blocks
  for (const slot of SLOTS) {
    if (!required.has(slot.kind) || (only && !only.has(slotKey(slot)))) continue
    // A pasted recipe may hold two blocks of a kind: a pick in either holds the slot.
    if (blocks.some((b) => b.kind === slot.kind && held(slot, b))) continue
    let i = blocks.findIndex((b) => b.kind === slot.kind)
    const against = contradicted(blocks)
    const choices = offered(slot.kind, recipe.mode).filter((o) => inSlot(slot, o) && !against.has(o.id))
    const pick = preferred(slot.prefer, recipe.mode).find((id) => choices.some((o) => o.id === id)) ?? choices[0]?.id
    if (!pick) continue
    blocks = blocks.slice()
    if (i < 0) {
      i = blocks.findIndex((b) => BLOCK_ORDER.indexOf(b.kind) > BLOCK_ORDER.indexOf(slot.kind))
      if (i < 0) i = blocks.length
      blocks.splice(i, 0, { kind: slot.kind, options: [] })
    }
    blocks[i] = { ...blocks[i], options: toggleOption(BLOCK_BY_KIND[slot.kind], blocks[i].options, pick) }
  }
  // 主題內容 has no pick to give, but its row (with the topic field) is there from the start.
  if (!only && required.has('subject') && !blocks.some((b) => b.kind === 'subject')) {
    blocks = blocks.slice()
    const at = blocks.findIndex((b) => BLOCK_ORDER.indexOf(b.kind) > BLOCK_ORDER.indexOf('subject'))
    blocks.splice(at < 0 ? blocks.length : at, 0, { kind: 'subject', options: [] })
  }
  return blocks === recipe.blocks ? recipe : { ...recipe, blocks }
}

/**
 * Whether clicking this selected option would leave a required slot empty: then the click does nothing. Another
 * block of the same kind that holds the slot (a pasted recipe may have two) leaves the pick free.
 */
export function isLockedPick(recipe: Recipe, blockIndex: number, id: string): boolean {
  const b = recipe.blocks[blockIndex]
  if (!b || b.kind === 'custom' || !b.options.includes(id) || !requiredBlocks(recipe.mode).includes(b.kind)) return false
  const def = BLOCK_BY_KIND[b.kind]
  const o = def.options.find((x) => x.id === id)
  if (!o) return false
  const slot = SLOTS.find((s) => s.kind === b.kind && (!s.group || inSlot(s, o)))
  if (!slot) return false
  const others = recipe.blocks.filter((x, j) => j !== blockIndex && x.kind === b.kind)
  return !held(slot, { ...b, options: b.options.filter((x) => x !== id) }) && !others.some((x) => held(slot, x))
}

/** A new recipe: every required choice already picked (an Instagram Stories canvas), ready to swap. */
export function newDraft(occasions: Recipe['occasions'] = [], mode: TaskMode = 'transform'): Recipe {
  return withDefaults({
    id: `draft-${Date.now().toString(36)}`,
    title: '',
    mode,
    occasions,
    tags: [],
    variables: [],
    blocks: [],
    source: { platform: 'self' },
    createdAt: new Date().toISOString(),
  })
}

/** A draft holding nothing but what ＋ 新建 or a mode switch gave it: closing it loses nothing. */
export function isBlank(recipe: Recipe): boolean {
  if (recipe.title.trim() || recipe.variables.length) return false
  return JSON.stringify(recipe.blocks) === JSON.stringify(newDraft(recipe.occasions, recipe.mode).blocks)
}

export interface Settled {
  recipe: Recipe
  /** The picks the change took back, because they contradict it. */
  dropped: OptionRef[]
  /** The defaults given back to required choices those took away. */
  restored: OptionRef[]
}

/**
 * What the editor does after a chip in block `i` is clicked (`blocks` already holds the click): a new pick
 * takes back what contradicts it anywhere, and a required choice that leaves empty gets its default again.
 */
export function settle(recipe: Recipe, blocks: BlockValue[], i: number, id: string): Settled {
  const picked = blocks[i].options.includes(id)
  const { blocks: next, dropped } = picked ? dropConflicts(blocks, id) : { blocks, dropped: [] }
  const filled = withDefaults({ ...recipe, blocks: next }, heldSlots({ ...recipe, blocks }))
  const restored = filled.blocks.flatMap((b, k) => b.options.filter((x) => !next[k]?.options.includes(x)).map((x): OptionRef => ({ kind: b.kind, id: x })))
  return { recipe: filled, dropped, restored }
}

/**
 * A click on chip `id` in block `i`, as the editor makes it: the only pick of a required choice stays (null, nothing
 * changes); any other click toggles the chip, then the recipe settles.
 */
export function clickOption(recipe: Recipe, i: number, id: string): Settled | null {
  if (isLockedPick(recipe, i, id)) return null
  const b = recipe.blocks[i]
  const blocks = recipe.blocks.slice()
  blocks[i] = { ...b, options: toggleOption(b.kind === 'custom' ? undefined : BLOCK_BY_KIND[b.kind], b.options, id) }
  return settle(recipe, blocks, i, id)
}

/** Where a new block of this kind goes: before the first block that comes after it in the canonical order. */
export function placeFor(blocks: BlockValue[], kind: BlockKind): number {
  const order = BLOCK_ORDER.indexOf(kind)
  const at = blocks.findIndex((b) => BLOCK_ORDER.indexOf(b.kind) > order)
  return at < 0 ? blocks.length : at
}

/** A block offering at least this many options that stack in a mode is long enough to get 重設. */
export const RESET_AT = 8

const stacks = (o: OptionDef) => !o.group && !o.alone

/** Whether a block has enough stacking options in this mode to offer 重設. */
export function resettable(kind: BlockKind, mode: TaskMode): boolean {
  return kind !== 'custom' && offered(kind, mode).filter(stacks).length >= RESET_AT
}

/**
 * 重設: takes back the block's stacking picks, keeping its choose-one picks and free text. A required
 * block that empties gets its default again, as after any pick, so 重設 never leaves a required choice empty.
 */
export function resetStacking(recipe: Recipe, i: number): Recipe {
  const b = recipe.blocks[i]
  if (!b || b.kind === 'custom') return recipe
  const def = BLOCK_BY_KIND[b.kind]
  const blocks = recipe.blocks.slice()
  // An id the library no longer has is left alone, as everywhere else.
  const keep = (id: string) => {
    const o = def.options.find((x) => x.id === id)
    return !o || !stacks(o)
  }
  blocks[i] = { ...b, options: b.options.filter(keep) }
  return withDefaults({ ...recipe, blocks }, heldSlots(recipe))
}

/**
 * Switching between 從零生圖, 轉換照片 and 照片調色 starts the recipe over in the new mode: every pick is dropped
 * and the required choices get their defaults, as in a new draft. What the user wrote is not a setting: blocks
 * with free text stay, without their picks, with the variables that text names (an import read as the wrong
 * mode keeps its text). The recipe also keeps its id, name, scene (occasions), tags, source and creation time.
 */
export function restartIn(recipe: Recipe, mode: TaskMode): Recipe {
  const blocks = recipe.blocks
    .filter((b) => b.text?.trim())
    .map((b): BlockValue => ({ kind: b.kind, ...(b.heading && { heading: b.heading }), options: [], text: b.text }))
  const named = new Set(blocks.flatMap((b) => varKeys(b.text)))
  return withDefaults({ ...recipe, mode, blocks, variables: recipe.variables.filter((v) => named.has(v.key)) })
}

/** Mode switches in the editor with nothing else changed between them. */
export interface SwitchRun {
  /** The recipe as it was before the first switch. */
  before: Recipe
  /** What the last switch made. */
  after: Recipe
}

/**
 * The editor's mode switch (`restartIn`). While the recipe is still what the last switch made, the run goes on from
 * the recipe before its first switch: switching on and on never loses it, and switching back to its mode brings it
 * back as it was (the run then ends, `run: null`). Any other recipe starts a new run.
 */
export function switchIn(recipe: Recipe, mode: TaskMode, last?: SwitchRun | null): { next: Recipe; run: SwitchRun | null } {
  const before = last && last.after === recipe ? last.before : recipe
  if (mode === before.mode) return { next: before, run: null }
  const next = restartIn(before, mode)
  return { next, run: { before, after: next } }
}
