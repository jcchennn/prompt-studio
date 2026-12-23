import { msg } from '../i18n'
import { blockApplies } from './assemble'
import { BLOCK_BY_KIND } from './blocks'
import type { BlockKind, Recipe, TaskMode } from './types'
import { blockFilled, missingBlocks } from './structure'

/**
 * The guided editor walks through the blocks in five steps, each holding blocks of one kind of
 * decision. The canvas (format, and the original photo beside the artwork) is settled in the first
 * step, as one picks a paper size before drawing. Steps only group the editor; the assembled prompt
 * keeps the recipe's own block order.
 */
export interface Step {
  id: 'params' | 'job' | 'content' | 'look' | 'layout' | 'finish'
  /** Read in the interface language. */
  readonly label: string
  readonly hint: string
  kinds: BlockKind[]
  /** A different name and hint in a mode where the step decides something else. */
  in?: Partial<Record<TaskMode, { label: string; hint: string }>>
}

/** A step's own name and hint, read in the interface language each time (src/i18n). */
type StepKey = 'job' | 'jobGrade' | 'content' | 'contentTransform' | 'look' | 'layout' | 'finish' | 'params'
const named = (key: StepKey) => ({
  get label() {
    return msg().steps[key].label
  },
  get hint() {
    return msg().steps[key].hint
  },
})
const step = (id: Step['id'], key: StepKey, kinds: BlockKind[], modes?: Partial<Record<TaskMode, StepKey>>): Step =>
  Object.defineProperties(
    { id, kinds, label: '', hint: '', ...(modes && { in: Object.fromEntries(Object.entries(modes).map(([m, k]) => [m, named(k)])) }) },
    Object.getOwnPropertyDescriptors(named(key)),
  )

export const STEPS: Step[] = [
  // 照片調色 keeps the photo's own canvas: the step only picks the kind of work and how to adjust it (類型).
  step('job', 'job', ['task', 'format', 'original'], { grade: 'jobGrade' }),
  // 轉換照片 draws what the photo shows: the step decides what of the photo to keep (保留原貌).
  step('content', 'content', ['preserve', 'subject'], { transform: 'contentTransform' }),
  step('look', 'look', ['style', 'characters', 'color', 'mood']),
  step('layout', 'layout', ['composition', 'typography']),
  step('finish', 'finish', ['avoid', 'priority', 'custom']),
]

export function stepIndexOf(kind: BlockKind): number {
  return STEPS.findIndex((s) => s.kinds.includes(kind))
}

/** The step's block kinds that exist in this mode. */
export function stepKinds(step: Step, mode: TaskMode): BlockKind[] {
  return step.kinds.filter((k) => k === 'custom' || !BLOCK_BY_KIND[k].modes || BLOCK_BY_KIND[k].modes!.includes(mode))
}

/** A step is done once something in it is filled and none of its required blocks is missing. */
export function stepDone(step: Step, recipe: Recipe): boolean {
  const missing = new Set(missingBlocks(recipe))
  if (step.kinds.some((k) => missing.has(k))) return false
  const filled = recipe.blocks.some((b) => step.kinds.includes(b.kind) && blockFilled(b))
  const vars = (step.id === 'content' || step.id === 'params') && recipe.variables.length > 0 && recipe.variables.every((v) => v.optional || v.value.trim())
  return filled || vars
}

/** A step holding other kinds. Its name and hint stay getters: a spread here, at module load, would fix them in one language. */
function withKinds(s: Step, kinds: BlockKind[]): Step {
  const { label, hint } = Object.getOwnPropertyDescriptors(s)
  return Object.defineProperties({ ...s, kinds }, { label, hint })
}

/** A library recipe's steps: 版面 (the first step without the task, which would change the settled style), and 構圖與文字. */
const SETTLED: Step[] = STEPS.filter((s) => s.id === 'job' || s.id === 'layout').map((s) => (s.id === 'job' ? withKinds(s, s.kinds.filter((k) => k !== 'task')) : s))

/** A library recipe's last step: its variables, already filled with defaults, to adjust if wanted. It holds no blocks. */
export const PARAMS_STEP: Step = step('params', 'params', [])

/**
 * Whether a recipe is edited as a library recipe: its look is settled, so 從零生圖 and 轉換照片 offer only
 * its parameters, the canvas (版面) and the layout (構圖與文字). 照片調色 has no layout, so it keeps its steps.
 */
export const settledIn = (recipe: Recipe, library: boolean) => library && recipe.mode !== 'grade'

/** The block kinds a library recipe can still change. */
export function libraryKinds(mode: TaskMode): BlockKind[] {
  return SETTLED.flatMap((s) => stepKinds(s, mode))
}

/** The steps that have something to decide in the recipe's mode; 照片調色 has no layout step. */
export function stepsFor(recipe: Recipe, library = false): Step[] {
  if (settledIn(recipe, library)) {
    const steps = SETTLED.map((s) => ({ ...s, ...s.in?.[recipe.mode], ...(s.id === 'job' && { label: msg().steps.canvas.label, hint: msg().steps.canvas[recipe.mode as 'generate' | 'transform'] }) }))
    return recipe.variables.length ? [...steps, PARAMS_STEP] : steps
  }
  return STEPS.filter(
    (s) => s.id === 'finish' || stepKinds(s, recipe.mode).length > 0 || recipe.blocks.some((b) => s.kinds.includes(b.kind) && blockApplies(b, recipe.mode)),
  ).map((s) => ({ ...s, ...s.in?.[recipe.mode] }))
}

/**
 * Where a step is among `steps`, by id. A step that is gone gives way to the one that took its place, so saving a
 * library recipe's copy keeps the editor where it was (自訂內容 becomes 主題, which holds the variables); else the first.
 */
export function stepAt(steps: Step[], id: Step['id'] | null): number {
  const k = steps.findIndex((s) => s.id === id)
  if (k >= 0) return k
  const standIn = id === 'params' ? 'content' : id === 'content' ? 'params' : null
  return Math.max(0, steps.findIndex((s) => s.id === standIn))
}

/** The step that shows the recipe's variables, if any does. */
export const varsStep = (steps: Step[]): number => steps.findIndex((s) => s.id === 'content' || s.id === 'params')
