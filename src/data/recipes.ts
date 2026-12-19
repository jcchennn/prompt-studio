import type { Recipe } from '../core/types'

/**
 * The built-in recipe library. Empty for now: the old recipes predate the current option rules and were
 * taken out so none of them contradicts them; new ones must pass src/data/__tests__/recipes.test.ts.
 */
export const BUILTIN: Recipe[] = []

export const ALL_RECIPES: Recipe[] = BUILTIN
