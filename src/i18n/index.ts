import type { Recipe, VarDef } from '../core/types'
import { RECIPES_EN } from './catalog.en'
import { en } from './en'
import { zhHant, type Messages } from './zh-Hant'

/**
 * The interface languages. Ids are persisted (`prompt-studio:locale`) and set as `<html lang>`. Prompts stay in
 * English whatever the interface language: only what the user reads changes.
 */
export type Locale = 'zh-Hant' | 'en'

/** Each language named in itself, so a reader finds theirs in the language menu whatever language the page is in. */
export const LOCALES: { id: Locale; name: string }[] = [
  { id: 'zh-Hant', name: '繁體中文' },
  { id: 'en', name: 'English' },
]

export const isLocale = (x: unknown): x is Locale => LOCALES.some((l) => l.id === x)

/** The browser's first language we have: any Chinese reads Traditional Chinese, anything else unknown reads English. */
export function detectLocale(languages: readonly string[]): Locale {
  for (const lang of languages) {
    const l = lang.toLowerCase()
    if (l.startsWith('zh')) return 'zh-Hant'
    if (l.startsWith('en')) return 'en'
  }
  return languages.length ? 'en' : 'zh-Hant'
}

let active: Locale = 'zh-Hant'

/**
 * The language every label is read in. App sets it while rendering (useLocale), before any component reads a label,
 * so labels in plain modules (blocks, steps, taxonomy) follow it without each taking a locale argument.
 * Tests run in the default, Traditional Chinese.
 */
export const getLocale = () => active
export const setLocale = (l: Locale) => {
  active = l
}

/** The interface copy in the active language. */
export const msg = (): Messages => (active === 'en' ? en : zhHant)

/** The Chinese name given, or in English the English one, when there is one. */
export const named = (zh: string, english?: string) => (active === 'en' && english ? english : zh)

/**
 * Turns an object's `label` into one read in the active language: the Chinese label it was written with, or the
 * English one. Used on the block library and taxonomy, so every `.label` read stays as it is.
 */
export function localizeLabel<T extends { label: string }>(obj: T, english: string | undefined): T {
  const zh = obj.label
  Object.defineProperty(obj, 'label', { get: () => named(zh, english), enumerable: true, configurable: true })
  return obj
}

/** A built-in recipe's name in the active language. The user's own recipes keep the name they were given. */
export const recipeTitle = (r: Recipe) => (r.title ? named(r.title, RECIPES_EN[r.id]?.title) : msg().untitled)
export const recipeSummary = (r: Recipe) => r.summary && named(r.summary, RECIPES_EN[r.id]?.summary)
export const varLabel = (r: Recipe, v: VarDef) => named(v.label, RECIPES_EN[r.id]?.variables?.[v.key])

/** A count as the active language writes it, e.g. 1,234. */
export const number = (n: number) => n.toLocaleString(active)
