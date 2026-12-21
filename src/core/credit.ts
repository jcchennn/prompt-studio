import { msg } from '../i18n'
import type { RecipeSource, SourcePlatform } from './types'

/** Platforms keep their own names; the app's own kinds of source are said in the interface language. */
const BRAND: Partial<Record<SourcePlatform, string>> = { threads: 'Threads', instagram: 'Instagram', civitai: 'Civitai', reddit: 'Reddit', x: 'X' }

export const platformName = (p: SourcePlatform) => BRAND[p] ?? msg().taxonomy.platforms[p as 'builtin' | 'import' | 'self']

/** Whether a recipe came from someone else's prompt, and so is credited where it is named. */
export const credited = (src: RecipeSource) => !!(src.url || src.author)

/** 改編自 for a prompt rewritten into blocks, Source for one kept as written. */
export const creditWord = (src: RecipeSource) => (src.adapted ? msg().taxonomy.adaptedFrom : msg().taxonomy.source)

export const creditWho = (src: RecipeSource) => `${platformName(src.platform)}${src.author ? ` · ${src.author}` : ''}`

/** The credit as plain text, for places that cannot hold a link (a card is one button). */
export const creditText = (src: RecipeSource) => `${creditWord(src)} ${creditWho(src)}`
