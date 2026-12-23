/**
 * Finds the parts of a prompt the user wrote in Chinese (or Japanese, Korean), so they can be translated
 * on their own while the English around them stays word for word.
 */

/** Chinese, Japanese and Korean letters. */
const LETTERS = '\\u3040-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff\\uac00-\\ud7af'
/** Their punctuation and full-width forms, which belong to a run only around letters. */
const MARKS = '\\u3000-\\u303f\\uff01-\\uff60'

const LETTER = new RegExp(`[${LETTERS}]`)

/** Whether the text holds Chinese, Japanese or Korean: the user wrote this part in their own language. */
export const hasCJK = (s: string) => LETTER.test(s)

/**
 * A run starts and ends on a CJK character and may hold Latin words, digits and spaces between, within one
 * clause. It never reaches across a Midjourney parameter (` --no`), which must stay as written.
 */
const RUN = new RegExp(`[${LETTERS}${MARKS}](?:(?:(?!\\s--)[^,.;:"\\n])*[${LETTERS}${MARKS}])?`, 'g')

/** The runs to translate: punctuation alone (a full-width comma in English text) is left as it is. */
export const cjkRuns = (text: string) => [...new Set((text.match(RUN) ?? []).filter(hasCJK))]

/** The phrase sent to the translator: the run without the 。 that closed it. */
export const phraseOf = (run: string) => run.replace(/。$/, '')

/** A translation's closing period stays only where the original closed its sentence with 。, so a phrase fits Midjourney's commas. */
const finish = (run: string, en: string) => (run.endsWith('。') ? en.trim().replace(/\.?$/, '.') : en.trim().replace(/[.。]+$/, ''))

/** Replaces every CJK run with its known translation, or null if any phrase is not translated yet. */
export function replaceKnown(text: string, known: ReadonlyMap<string, string>): string | null {
  if (!cjkRuns(text).every((run) => known.has(phraseOf(run)))) return null
  return text.replace(RUN, (run) => (hasCJK(run) ? finish(run, known.get(phraseOf(run))!) : run))
}

/** Translates every CJK run, then replaces it. */
export async function replaceCJK(text: string, translate: (s: string) => Promise<string>): Promise<string> {
  const known = new Map<string, string>()
  for (const run of cjkRuns(text)) known.set(phraseOf(run), await translate(phraseOf(run)))
  return replaceKnown(text, known)!
}
