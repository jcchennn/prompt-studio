/**
 * Finds the parts of a prompt the user wrote in Chinese (or Japanese, Korean), so they can be translated
 * on their own while the English around them stays word for word.
 */
const CJK = '\\u3000-\\u303f\\u3040-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff\\uac00-\\ud7af\\uff01-\\uff60'

/** A run starts and ends on a CJK character and may hold Latin words, digits and spaces between, within one clause. */
const RUN = new RegExp(`[${CJK}](?:[^,.;:"\\n]*[${CJK}])?`, 'g')

export const cjkRuns = (text: string) => [...new Set(text.match(RUN) ?? [])]

/** The phrase sent to the translator: the run without the 。 that closed it. */
export const phraseOf = (run: string) => run.replace(/。$/, '')

/** A translation's closing period stays only where the original closed its sentence with 。, so a phrase fits Midjourney's commas. */
const finish = (run: string, en: string) => (run.endsWith('。') ? en.trim().replace(/\.?$/, '.') : en.trim().replace(/[.。]+$/, ''))

/** Replaces every CJK run with its known translation, or null if any phrase is not translated yet. */
export function replaceKnown(text: string, known: ReadonlyMap<string, string>): string | null {
  if (!cjkRuns(text).every((run) => known.has(phraseOf(run)))) return null
  return text.replace(RUN, (run) => finish(run, known.get(phraseOf(run))!))
}

/** Translates every CJK run, then replaces it. */
export async function replaceCJK(text: string, translate: (s: string) => Promise<string>): Promise<string> {
  const known = new Map<string, string>()
  for (const run of cjkRuns(text)) known.set(phraseOf(run), await translate(phraseOf(run)))
  return replaceKnown(text, known)!
}
