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
  id: 'job' | 'content' | 'look' | 'layout' | 'finish'
  label: string
  hint: string
  kinds: BlockKind[]
  /** A different name and hint in a mode where the step decides something else. */
  in?: Partial<Record<TaskMode, { label: string; hint: string }>>
}

export const STEPS: Step[] = [
  { id: 'job', label: '做什麼', hint: '先決定要從零畫、轉換照片，還是只幫照片調色；要畫新的圖，再定畫布的方向和比例。', kinds: ['task', 'format', 'original'] },
  {
    id: 'content',
    label: '畫什麼',
    hint: '寫下這次要畫的主題，想要的話再指定地點；再挑畫面裡要有哪些東西。',
    kinds: ['preserve', 'subject'],
    // 轉換照片 draws what the photo shows: the step decides what of the photo to keep.
    in: { transform: { label: '留住什麼', hint: '選要留住原照的哪些地方，其他都會照新的風格重畫。' } },
  },
  { id: 'look', label: '什麼風格', hint: '選一種畫風和人物的畫法，再定配色和氣氛。', kinds: ['style', 'characters', 'color', 'mood'] },
  { id: 'layout', label: '怎麼排', hint: '決定主體在畫面裡怎麼擺，以及畫面上要不要有字。', kinds: ['composition', 'typography'] },
  { id: 'finish', label: '收尾', hint: '列出不要出現的東西，以及顧不到全部時，AI 該先顧哪一點。', kinds: ['avoid', 'priority', 'custom'] },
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
  const vars = step.id === 'content' && recipe.variables.length > 0 && recipe.variables.every((v) => v.value.trim())
  return filled || vars
}

/** The steps that have something to decide in the recipe's mode; 照片調色 has no layout step. */
export function stepsFor(recipe: Recipe): Step[] {
  return STEPS.filter(
    (s) => s.id === 'finish' || stepKinds(s, recipe.mode).length > 0 || recipe.blocks.some((b) => s.kinds.includes(b.kind) && blockApplies(b, recipe.mode)),
  ).map((s) => ({ ...s, ...s.in?.[recipe.mode] }))
}
