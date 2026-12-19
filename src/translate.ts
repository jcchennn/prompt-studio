import { hasCJK } from './core/assemble'
import { replaceCJK, replaceKnown } from './core/cjk'

/*
 * Translates the Chinese in a Midjourney prompt to English with the browser's own on-device translator
 * (Chrome's Translator API), so nothing the user wrote leaves the browser. Where the API is missing,
 * nothing is translated.
 *
 * Two browser rules shape this. Creating a translator that still has to download its model uses up the
 * click, after which the clipboard refuses the copy; and the clipboard only takes a copy within a few
 * seconds of the click. So phrases are translated ahead, while the user edits, once the model is on the
 * device; and a copy never waits on a download: it copies first, then starts the download.
 */

interface Translator {
  translate(input: string): Promise<string>
}
interface TranslatorFactory {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>
  create(o: { sourceLanguage: string; targetLanguage: string }): Promise<Translator>
}

const api = () => (globalThis as { Translator?: TranslatorFactory }).Translator
const SOURCES = ['zh-Hant', 'zh']

/** Whether this browser can translate on its own. */
export const canTranslate = () => api() !== undefined

let ready: Promise<Translator | null> | undefined
let current: Translator | null = null
/** Each Chinese phrase once, so a copy finds what was translated while the user edited. */
const memo = new Map<string, string>()

/** The translator, created once (a download starts here if the model is missing, so call it after a click). */
function translator(): Promise<Translator | null> {
  const t = api()
  if (!t) return Promise.resolve(null)
  ready ??= (async () => {
    for (const sourceLanguage of SOURCES) {
      if ((await t.availability({ sourceLanguage, targetLanguage: 'en' })) !== 'unavailable') return t.create({ sourceLanguage, targetLanguage: 'en' })
    }
    return null
  })().catch(() => null)
  const pending = ready
  void pending.then((x) => {
    current = x
    // A failed attempt (download refused, no space) may work after the next click.
    if (!x && ready === pending) ready = undefined
  })
  return pending
}

const translateWith = (t: Translator) => async (s: string) => {
  if (!memo.has(s)) memo.set(s, await t.translate(s))
  return memo.get(s)!
}

/** The prompt in English if every Chinese phrase in it was translated ahead; otherwise null. */
export const translatedNow = (text: string): string | null => (hasCJK(text) ? replaceKnown(text, memo) : text)

/** Whether a translator is already running here, so translating now needs no download and no click. */
export const translatorReady = () => current !== null

/** Translates with the running translator, giving up after `wait` ms so the click's clipboard window holds. */
export async function translateReady(text: string, wait = 2500): Promise<string | null> {
  if (!current) return null
  let timer = 0
  const late = new Promise<null>((resolve) => (timer = window.setTimeout(() => resolve(null), wait)))
  try {
    return await Promise.race([replaceCJK(text, translateWith(current)), late])
  } catch {
    return null
  } finally {
    window.clearTimeout(timer)
  }
}

/** Starts the translator after a copy, downloading its model if needed; later copies are translated. */
export function prepareTranslator(text: string): void {
  void translator().then((t) => t && replaceCJK(text, translateWith(t)).catch(() => undefined))
}

/**
 * Translates in the background while the user edits, once the model is on this device (a download waits
 * for a click). The copy then finds every phrase already translated.
 */
export async function warmUp(text: string): Promise<void> {
  const t = api()
  if (!t || !hasCJK(text)) return
  try {
    if (!current) {
      const states = await Promise.all(SOURCES.map((sourceLanguage) => t.availability({ sourceLanguage, targetLanguage: 'en' })))
      if (!states.includes('available')) return
    }
    const tr = await translator()
    if (tr) await replaceCJK(text, translateWith(tr))
  } catch {
    /* the copy will try again */
  }
}
