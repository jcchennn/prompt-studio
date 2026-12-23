import type { BlockValue, VarDef } from './types'

/*
 * Variables in a recipe's words: `{{key}}`, spaces inside the braces allowed. One definition for the prompt,
 * the editor and the sketch, so they always agree on which variables a text names.
 */

const VAR_RE = /\{\{\s*([\w-]+)\s*\}\}/g

/** The keys of the variables a text names, in order, once each. */
export const varKeys = (text: string | undefined) => [...new Set([...(text ?? '').matchAll(VAR_RE)].map((m) => m[1]))]

/** Whether a text names the variable. */
export const namesVar = (text: string | undefined, key: string) => varKeys(text).includes(key)

/** Replaces each variable a text names; `by` returns the text for a key, or null to leave the `{{key}}` as typed. */
export const replaceVars = (text: string, by: (key: string) => string | null) => text.replace(VAR_RE, (whole, key: string) => by(key) ?? whole)

/** What the user writes in a block, where variables can be named: its free text, and 主題內容's topic and place. */
export const wordsOf = (b: BlockValue) => [b.text, b.topic, b.place]

/** Whether any of a block's words names the variable. */
export const blockNamesVar = (b: BlockValue, key: string) => wordsOf(b).some((t) => namesVar(t, key))

/**
 * The text's sentences, each with the spaces after it, so dropping one leaves the rest as written. A sentence ends
 * at . ! ? before a space or the end (never inside 1.5 or e.g), at 。！？, or at a line break.
 */
export function sentences(text: string): string[] {
  const out: string[] = []
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    const ends = c === '\n' || '。！？'.includes(c) || ('.!?'.includes(c) && (i + 1 === text.length || /\s/.test(text[i + 1])))
    if (!ends) continue
    let j = i + 1
    while (j < text.length && text[j] !== '\n' && /\s/.test(text[j])) j++
    out.push(text.slice(start, j))
    start = j
    i = j - 1
  }
  if (start < text.length) out.push(text.slice(start))
  return out
}

/** The text without the sentences that name any of the keys (and without spaces they leave at a line's end). */
export function withoutSentences(text: string, keys: ReadonlySet<string>): string {
  if (!keys.size) return text
  const kept = sentences(text).filter((s) => !varKeys(s).some((k) => keys.has(k)))
  return kept.join('').replace(/[^\S\n]+\n/g, '\n')
}

/**
 * The color variable a block's free text names (watercolor-tiles' 「Background color: {{paper}}.」), if any. It
 * decides the block's color: the block's own picker is then hidden and says nothing, so the prompt, the sketch
 * and the variable field always name the same color.
 */
export const namedColor = (b: BlockValue, vars: VarDef[]) => vars.find((v) => v.kind === 'color' && namesVar(b.text, v.key))
