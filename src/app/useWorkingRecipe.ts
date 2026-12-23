import { useCallback, useMemo } from 'react'
import { newDraft } from '../core/defaults'
import { fingerprint, followLibrary, recipeFrom, textFrom } from '../core/persisted'
import type { Recipe } from '../core/types'
import { ALL_RECIPES } from '../data/recipes'
import { useStored } from '../store'

const LIBRARY = new Map(ALL_RECIPES.map((r) => [r.id, r]))

/**
 * The recipe open in the editor: a library recipe's copy, one of the user's own, or a new draft that lives only here
 * until saved. It is this tab's own, so another tab can have another open. One of the user's own is read from 我的配方,
 * so it never falls behind an edit made in another tab.
 */
export function useWorkingRecipe(mine: Recipe[], saveMine: (r: Recipe) => void) {
  const [stored, setStored] = useStored<Recipe>('working', () => newDraft(), { sync: false, read: recipeFrom })
  /** The library recipe's fingerprint when it was opened: a copy left unedited follows the library's updates. */
  const [base, setBase] = useStored<string>('workingBase', '', { sync: false, read: textFrom })
  const own = mine.find((r) => r.id === stored.id)
  const library = own ? undefined : LIBRARY.get(stored.id)
  const working = useMemo(() => own ?? followLibrary(stored, base, library), [own, stored, base, library])
  const dirty = useMemo(() => !!library && fingerprint(library) !== fingerprint(working), [library, working])

  /** Puts a recipe in the editor. A library recipe's result image stays in the library, read from there. */
  const open = useCallback(
    (r: Recipe) => {
      const from = LIBRARY.get(r.id)
      setStored(from ? { ...r, result: undefined } : r)
      setBase(from ? fingerprint(from) : '')
    },
    [setStored, setBase],
  )

  /** An edit: the user's own recipes save on every change; a library recipe's stays here until saved as a copy. */
  const edit = (r: Recipe) => {
    setStored(r)
    if (own) saveMine(r)
  }

  /** 還原: a library recipe as the library has it now. */
  const revert = () => {
    if (library) open(structuredClone(library))
  }

  return {
    working,
    isMine: !!own,
    isDraft: working.id.startsWith('draft-'),
    dirty,
    /** The library's result image, for a library recipe that has one. */
    result: library?.result,
    open,
    edit,
    revert,
  }
}
