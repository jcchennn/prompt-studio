import { BLOCK_ORDER } from './blocks'
import type { BlockKind, BlockValue, Recipe, TaskMode } from './types'

/** Blocks every built-in recipe must have (PRODUCT.md, Recipe structure), in stacking order. */
export function requiredBlocks(mode: TaskMode): BlockKind[] {
  // Grading keeps the photo as it is (its fixed rules say so): no canvas, layout, lettering or preserve list to decide, and the style is optional.
  if (mode === 'grade') return ['task', 'color', 'mood', 'avoid', 'priority']
  // 轉換照片 always restyles (its fixed rules say so): no task to choose, but a preserve list.
  const kinds: BlockKind[] = ['format', 'style', 'color', 'typography', 'mood', 'avoid', 'priority']
  // 從零生圖 needs to be told what to draw (主題); 轉換照片 takes it from the photo but must say what to keep.
  kinds.push(...(mode === 'transform' ? (['preserve'] as const) : (['task', 'subject'] as const)))
  return kinds.sort((a, b) => BLOCK_ORDER.indexOf(a) - BLOCK_ORDER.indexOf(b))
}

/** Whether a block holds anything: a pick, free text, a background, a topic or a place. */
export const blockFilled = (b: BlockValue) => b.options.length > 0 || !!b.text?.trim() || !!b.background || !!b.ink || !!b.stroke || !!b.caption?.trim() || !!b.topic?.trim() || !!b.place?.trim()

/** Whether a required block is done: 主題內容 needs its topic (or free text), not only picks or a place. */
const blockDone = (b: BlockValue) => (b.kind === 'subject' ? !!b.topic?.trim() || !!b.text?.trim() : blockFilled(b))

/** Required blocks that are absent or left empty, in stacking order. */
export function missingBlocks(recipe: Recipe): BlockKind[] {
  return requiredBlocks(recipe.mode).filter((kind) => !recipe.blocks.some((b) => b.kind === kind && blockDone(b)))
}
