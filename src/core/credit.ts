import type { Recipe, RecipeSource } from './types'

export const PLATFORM: Record<Recipe['source']['platform'], string> = {
  builtin: '內建配方',
  import: '自己匯入',
  threads: 'Threads',
  instagram: 'Instagram',
  civitai: 'Civitai',
  reddit: 'Reddit',
  x: 'X',
  self: '自己建立',
}

/** Whether a recipe came from someone else's prompt, and so is credited where it is named. */
export const credited = (src: RecipeSource) => !!(src.url || src.author)

/** 改編自 for a prompt rewritten into blocks, Source for one kept as written. */
export const creditWord = (src: RecipeSource) => (src.adapted ? '改編自' : 'Source')

export const creditWho = (src: RecipeSource) => `${PLATFORM[src.platform]}${src.author ? ` · ${src.author}` : ''}`

/** The credit as plain text, for places that cannot hold a link (a card is one button). */
export const creditText = (src: RecipeSource) => `${creditWord(src)} ${creditWho(src)}`
