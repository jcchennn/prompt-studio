import { useCallback } from 'react'
import { idsFrom, recipesFrom } from '../core/persisted'
import type { Recipe } from '../core/types'
import { useStored } from '../store'

/** The user's own recipes (我的配方) and favorites, kept in this browser and in step across its tabs. */
export function useRecipes() {
  const [mine, setMine] = useStored<Recipe[]>('mine', [], { read: recipesFrom })
  const [favorites, setFavorites] = useStored<string[]>('favorites', [], { read: idsFrom })

  /** Saves an edit to one of the user's own recipes. */
  const saveMine = useCallback((r: Recipe) => setMine((m) => m.map((x) => (x.id === r.id ? r : x))), [setMine])
  /** Puts a new recipe at the top of 我的配方. */
  const addMine = useCallback((r: Recipe) => setMine((m) => [r, ...m]), [setMine])
  const removeMine = useCallback(
    (id: string) => {
      setMine((m) => m.filter((x) => x.id !== id))
      setFavorites((f) => f.filter((x) => x !== id))
    },
    [setMine, setFavorites],
  )
  const toggleFavorite = useCallback((id: string) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])), [setFavorites])

  return { mine, favorites, saveMine, addMine, removeMine, toggleFavorite }
}
