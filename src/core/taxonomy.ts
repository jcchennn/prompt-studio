import { msg } from '../i18n'
import type { Look, Occasion, Recipe, TaskMode } from './types'

/** The occasions offered, by what the photo shows. Order is the order on the entry screen. */
export type ShownOccasion = 'travel' | 'people' | 'object'

/** Ids are persisted in saved recipes: do not rename. Labels are read in the interface language (src/i18n). */
const occasion = (id: ShownOccasion) => ({
  id,
  get label() {
    return msg().taxonomy.occasions[id].label
  },
  get hint() {
    return msg().taxonomy.occasions[id].hint
  },
})
export const OCCASIONS: { id: ShownOccasion; readonly label: string; readonly hint: string }[] = [occasion('travel'), occasion('people'), occasion('object')]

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

// Own keys only: `in` would take a path like /toString or /constructor for an occasion.
export const isOccasion = (key: string): key is Occasion => Object.prototype.hasOwnProperty.call(OCCASION_OF, key)

/** Whether a recipe is listed under an offered occasion, counting the retired ids it may carry. */
export const inOccasion = (r: Recipe, o: ShownOccasion) => (r.occasions ?? []).some((id) => OCCASION_OF[id] === o || OCCASION_OF[id] === 'any')

/** The offered occasions a recipe is listed under. */
export const occasionsOf = (r: Recipe): ShownOccasion[] => OCCASIONS.map((o) => o.id).filter((o) => inOccasion(r, o))

const look = (id: Look) => ({
  id,
  get label() {
    return msg().taxonomy.looks[id]
  },
})
export const LOOKS: { id: Look; readonly label: string }[] = [look('illustration'), look('print'), look('photo'), look('craft')]

/** The three ways to start, in the order the editor offers them. Mode ids are persisted. */
export const modeLabel = (id: TaskMode) => msg().taxonomy.modes[id]
const mode = (id: TaskMode) => ({
  id,
  get label() {
    return modeLabel(id)
  },
})
export const MODES: { id: TaskMode; readonly label: string }[] = [mode('generate'), mode('transform'), mode('grade')]
