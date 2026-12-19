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
  label: string
  hint: string
  kinds: BlockKind[]
  /** A different name and hint in a mode where the step decides something else. */
  in?: Partial<Record<TaskMode, { label: string; hint: string }>>
}

export const STEPS: Step[] = [
  {
    id: 'job',
    label: '類型與版面',
    hint: '先決定要從零畫、轉換照片，還是只幫照片調色；再定畫布的方向和比例。',
    kinds: ['task', 'format', 'original'],
    // 照片調色 keeps the photo's own canvas: the step only picks the kind of work and how to adjust it.
    in: { grade: { label: '類型', hint: '先決定要從零畫、轉換照片，還是只幫照片調色；再選要調色還是修光。' } },
  },
  {
    id: 'content',
    label: '主題',
    hint: '寫下這次要畫的主題，想要的話再指定地點；再挑畫面裡要有哪些東西。',
    kinds: ['preserve', 'subject'],
    // 轉換照片 draws what the photo shows: the step decides what of the photo to keep.
    in: { transform: { label: '保留原貌', hint: '選要留住原照的哪些地方，其他都會照新的風格重畫。' } },
  },
  { id: 'look', label: '風格', hint: '選一種畫風和人物的畫法，再定配色和氣氛。', kinds: ['style', 'characters', 'color', 'mood'] },
  { id: 'layout', label: '構圖與文字', hint: '決定主體在畫面裡怎麼擺，以及畫面上要不要有字。', kinds: ['composition', 'typography'] },
  { id: 'finish', label: '注意事項', hint: '列出不要出現的東西，以及顧不到全部時，AI 該先顧哪一點。', kinds: ['avoid', 'priority', 'custom'] },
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
  const vars = (step.id === 'content' || step.id === 'params') && recipe.variables.length > 0 && recipe.variables.every((v) => v.value.trim())
  return filled || vars
}

/** The first step of a library recipe: its mode and task are fixed, so the step is only about the canvas, named 版面. */
const SETTLED_JOB: Partial<Record<TaskMode, string>> = {
  generate: '定畫布的方向和比例。',
  transform: '定畫布的方向和比例；想要的話，再把原照放在旁邊。',
}

/** A library recipe's steps: 版面 (the first step without the task, which would change the settled style), and 構圖與文字. */
const SETTLED: Step[] = STEPS.filter((s) => s.id === 'job' || s.id === 'layout').map((s) => (s.id === 'job' ? { ...s, kinds: s.kinds.filter((k) => k !== 'task') } : s))

/** A library recipe's last step: its variables, already filled with defaults, to adjust if wanted. It holds no blocks. */
export const PARAMS_STEP: Step = { id: 'params', label: '自訂內容', hint: '這份配方預留可以改的地方，例如城市、主角或顏色；不改也能直接用。', kinds: [] }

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
    const steps = SETTLED.map((s) => ({ ...s, ...s.in?.[recipe.mode], ...(s.id === 'job' && { label: '版面', hint: SETTLED_JOB[recipe.mode] }) }))
    return recipe.variables.length ? [...steps, PARAMS_STEP] : steps
  }
  return STEPS.filter(
    (s) => s.id === 'finish' || stepKinds(s, recipe.mode).length > 0 || recipe.blocks.some((b) => s.kinds.includes(b.kind) && blockApplies(b, recipe.mode)),
  ).map((s) => ({ ...s, ...s.in?.[recipe.mode] }))
}
