import type { Look, Occasion, Recipe, TaskMode } from './types'

/** The occasions offered, by what the photo shows. Order is the order on the entry screen. */
export type ShownOccasion = 'travel' | 'people' | 'object'

/** Ids are persisted in saved recipes: do not rename. */
export const OCCASIONS: { id: ShownOccasion; label: string; hint: string }[] = [
  { id: 'travel', label: '風景', hint: '城市、山海、旅途中的街角' },
  { id: 'people', label: '肖像', hint: '家人、朋友、合照、毛孩' },
  { id: 'object', label: '物品', hint: '食物、桌面、隨身小物' },
]

/**
 * Where each occasion id is listed now: the retired ones fold into an offered one, and general (通用, any photo)
 * is listed under every occasion, as a built-in recipe that suits any photo carries all three.
 */
export const OCCASION_OF: Record<Occasion, ShownOccasion | 'any'> = {
  travel: 'travel',
  people: 'people',
  object: 'object',
  general: 'any',
  pet: 'people',
  milestone: 'people',
  everyday: 'object',
}

export const isOccasion = (key: string): key is Occasion => key in OCCASION_OF

/** Whether a recipe is listed under an offered occasion, counting the retired ids it may carry. */
export const inOccasion = (r: Recipe, o: ShownOccasion) => (r.occasions ?? []).some((id) => OCCASION_OF[id] === o || OCCASION_OF[id] === 'any')

/** The offered occasions a recipe is listed under. */
export const occasionsOf = (r: Recipe): ShownOccasion[] => OCCASIONS.map((o) => o.id).filter((o) => inOccasion(r, o))

export const LOOKS: { id: Look; label: string }[] = [
  { id: 'illustration', label: '插畫' },
  { id: 'print', label: '版畫印刷' },
  { id: 'photo', label: '攝影' },
  { id: 'craft', label: '立體手作' },
]

/** The three ways to start, in the order the editor offers them. Mode ids are persisted. */
export const MODES: { id: TaskMode; label: string }[] = [
  { id: 'generate', label: '從零生圖' },
  { id: 'transform', label: '轉換照片' },
  { id: 'grade', label: '照片調色' },
]

export const MODE_LABEL = Object.fromEntries(MODES.map((m) => [m.id, m.label])) as Record<TaskMode, string>
