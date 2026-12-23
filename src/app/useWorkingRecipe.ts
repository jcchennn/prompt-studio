import { useMemo } from 'react'
import { newDraft } from '../core/defaults'
import { recipeFrom } from '../core/persisted'
import type { Recipe } from '../core/types'
import { ALL_RECIPES } from '../data/recipes'
import { useStored } from '../store'

/**
 * The recipe open in the editor (`working`): a library recipe's clone, one of the user's own, or a new draft
 * that lives only here until saved. It is this tab's own, so another tab can have another open.
 */
export function useWorkingRecipe(mine: Recipe[], saveMine: (r: Recipe) => void) {
  const [working, setWorking] = useStored<Recipe>('working', () => newDraft(), { sync: false, read: recipeFrom })
  const isMine = mine.some((r) => r.id === working.id)
  const isDraft = working.id.startsWith('draft-')
  const original = useMemo(() => [...ALL_RECIPES, ...mine].find((r) => r.id === working.id), [working.id, mine])
  const dirty = !!original && !isMine && JSON.stringify(original) !== JSON.stringify(working)

  /** An edit: the user's own recipes save on every change; a library recipe's stays here until saved as a copy. */
  const edit = (r: Recipe) => {
    setWorking(r)
    if (isMine) saveMine(r)
  }

  return { working, setWorking, isMine, isDraft, original, dirty, edit }
}
