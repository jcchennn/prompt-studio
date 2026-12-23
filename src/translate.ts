import { hasCJK, replaceCJK, replaceKnown } from './core/cjk'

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

type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available'

interface Translator {
  translate(input: string): Promise<string>
}
interface TranslatorFactory {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<Availability>
  create(o: { sourceLanguage: string; targetLanguage: string }): Promise<Translator>
}

const api = () => (globalThis as { Translator?: TranslatorFactory }).Translator
const SOURCES = ['zh-Hant', 'zh']

/** Whether Chinese to English is possible here: unknown until the browser has been asked. */
let supported: boolean | undefined
const listeners = new Set<() => void>()

/** Whether this browser can translate on its own: it has the API, and has not said it lacks Chinese to English. */
export const canTranslate = () => api() !== undefined && supported !== false

/** Calls `listener` when `canTranslate` changes; returns the unsubscribe. */
export function onTranslateSupport(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Each source's availability; asking never downloads anything or uses up a click. */
async function availabilities(t: TranslatorFactory): Promise<Availability[]> {
  const states = await Promise.all(
    SOURCES.map((sourceLanguage) => t.availability({ sourceLanguage, targetLanguage: 'en' }).catch((): Availability => 'unavailable')),
  )
  const next = states.some((s) => s !== 'unavailable')
  if (supported !== next) {
    supported = next
    for (const l of listeners) l()
  }
  return states
}

let ready: Promise<Translator | null> | undefined
let current: Translator | null = null
/** Each Chinese phrase once, so a copy finds what was translated while the user edited. */
const memo = new Map<string, string>()

/**
 * The translator, created once. Only after a click (`download`) may it be one whose model still has to
 * download: creating that uses up the click. Without one, only a model already on this device is used.
 */
function translator(download: boolean): Promise<Translator | null> {
  const t = api()
  if (!t) return Promise.resolve(null)
  if (ready) return ready
  const pending = (async () => {
    const states = await availabilities(t)
    const i = states.findIndex((s) => (download ? s !== 'unavailable' : s === 'available'))
    return i < 0 ? null : t.create({ sourceLanguage: SOURCES[i], targetLanguage: 'en' })
  })().catch(() => null)
  ready = pending
  void pending.then((x) => {
    current = x
    // A failed attempt (download refused, no space, no model yet) may work after the next click.
    if (!x && ready === pending) ready = undefined
  })
  return pending
}

/** Forgets a translator that failed, so the next copy starts a new one instead of waiting on it forever. */
function forget(t: Translator) {
  if (current !== t) return
  current = null
  ready = undefined
}

const translateWith = (t: Translator) => async (s: string) => {
  if (!memo.has(s)) {
    try {
      memo.set(s, await t.translate(s))
    } catch (e) {
      forget(t)
      throw e
    }
  }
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
  void translator(true).then((t) => t && replaceCJK(text, translateWith(t)).catch(() => undefined))
}

/**
 * Translates in the background while the user edits, once the model is on this device (a download waits
 * for a click). The copy then finds every phrase already translated.
 */
export async function warmUp(text: string): Promise<void> {
  if (!api() || !hasCJK(text)) return
  try {
    const tr = await translator(false)
    if (tr) await replaceCJK(text, translateWith(tr))
  } catch {
    /* the copy will try again */
  }
}
