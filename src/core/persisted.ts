import { BLOCK_ORDER } from './blocks'
import type { BlockKind, BlockValue, OutputFormat, Recipe, RecipeSource, TaskMode, VarDef } from './types'

/*
 * What localStorage holds was written by this app, by an older or newer version of it, or by hand. These check
 * it and repair what they can, so one bad field never blanks the page. What cannot be read returns null, and a
 * reader that leaves part out calls `lost`: either way the store keeps a copy of the stored text first.
 */

type Data = Record<string, unknown>

const isObject = (x: unknown): x is Data => typeof x === 'object' && x !== null && !Array.isArray(x)
const isString = (x: unknown): x is string => typeof x === 'string'

const MODES: readonly TaskMode[] = ['generate', 'transform', 'grade']
export const FORMATS: readonly OutputFormat[] = ['paragraph', 'sections', 'midjourney']

/** A block's optional fields that hold words or colors: kept when they are strings, dropped otherwise. */
const WORDS = ['heading', 'text', 'background', 'ink', 'stroke', 'caption', 'topic', 'place'] as const

function block(data: unknown): BlockValue[] {
  if (!isObject(data)) return []
  const words: Partial<Record<(typeof WORDS)[number], string>> = {}
  for (const k of WORDS) if (isString(data[k])) words[k] = data[k]
  if (!BLOCK_ORDER.includes(data.kind as BlockKind)) {
    // A kind this version does not know (from a newer version) keeps its words, as a block of its own.
    if (!words.text?.trim()) return []
    return [{ kind: 'custom', heading: words.heading ?? (isString(data.kind) ? data.kind.toUpperCase() : undefined), options: [], text: words.text }]
  }
  const options = Array.isArray(data.options) ? data.options.filter(isString) : []
  return [{ kind: data.kind as BlockKind, options, ...words }]
}

function variable(data: unknown): VarDef[] {
  if (!isObject(data) || !isString(data.key)) return []
  return [
    {
      key: data.key,
      label: isString(data.label) ? data.label : data.key,
      value: isString(data.value) ? data.value : '',
      ...(data.kind === 'color' && { kind: 'color' as const }),
      ...(data.optional === true && { optional: true }),
    },
  ]
}

const source = (data: unknown): RecipeSource => (isObject(data) && isString(data.platform) ? (data as unknown as RecipeSource) : { platform: 'self' })

/**
 * A stored recipe, repaired: null only without an id or a list of blocks. One saved between 12/16 and 12/20,
 * when 只調色調光 (tf-grade) was a 轉換照片 task, becomes the 照片調色 recipe it was, instead of a restyle.
 */
export function recipeFrom(data: unknown): Recipe | null {
  if (!isObject(data) || !isString(data.id) || !Array.isArray(data.blocks)) return null
  const blocks = data.blocks.flatMap(block)
  let mode = MODES.includes(data.mode as TaskMode) ? (data.mode as TaskMode) : 'generate'
  if (mode === 'transform' && blocks.some((b) => b.kind === 'task' && b.options.includes('tf-grade'))) mode = 'grade'
  return {
    ...(data as unknown as Recipe),
    title: isString(data.title) ? data.title : '',
    mode,
    tags: Array.isArray(data.tags) ? data.tags.filter(isString) : [],
    variables: Array.isArray(data.variables) ? data.variables.flatMap(variable) : [],
    blocks,
    source: source(data.source),
  }
}

/** Called by a reader that had to leave something out, so the store keeps a copy of what it read. */
export type Lost = () => void

/** A stored list of recipes: the readable ones (the store keeps a copy when some are not), or null when it is no list. */
export function recipesFrom(data: unknown, lost: Lost): Recipe[] | null {
  if (!Array.isArray(data)) return null
  const recipes = data.map(recipeFrom).filter((r) => r !== null)
  if (recipes.length < data.length) lost()
  return recipes
}

/** A stored list of recipe ids. */
export const idsFrom = (data: unknown): string[] | null => (Array.isArray(data) ? data.filter(isString) : null)

/** A stored string, or null. */
export const textFrom = (data: unknown): string | null => (isString(data) ? data : null)

/** A short hash of a text (FNV-1a), for backup names and fingerprints. */
export function hash(s: string): string {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}

/**
 * What the user can change in a recipe, as a short hash. It reads the recipe as stored (`recipeFrom`), so the order a
 * block's fields were written in does not count, and leaves out the result image, which is the library's, never theirs.
 */
export const fingerprint = (r: Recipe): string => hash(JSON.stringify({ ...(recipeFrom(r) ?? r), result: undefined }))

/**
 * The open recipe to show. A library recipe left as it was opened (`base`: its fingerprint then) follows the library
 * once an update has changed it; one the user edited stays as they left it.
 */
export function followLibrary(stored: Recipe, base: string, library: Recipe | undefined): Recipe {
  if (!library || !base || fingerprint(stored) !== base || fingerprint(library) === base) return stored
  return structuredClone(library)
}

/** One of a fixed set of values, or null. */
export const oneOf =
  <T>(values: readonly T[]) =>
  (data: unknown): T | null =>
    values.includes(data as T) ? (data as T) : null

export const booleanFrom = (data: unknown): boolean | null => (typeof data === 'boolean' ? data : null)
