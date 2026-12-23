import { useEffect, useState } from 'react'
import type { Assembled } from '../core/assemble'
import { hasCJK } from '../core/cjk'
import type { OutputFormat, Recipe, VarDef } from '../core/types'
import { msg, varLabel } from '../i18n'
import { copyText } from '../store'
import { canTranslate, prepareTranslator, translatedNow, translateReady, translatorReady, warmUp } from '../translate'

export type CopyState = 'idle' | 'done' | 'blocked'

interface Options {
  recipe: Recipe
  assembled: Assembled
  format: OutputFormat
  missing: VarDef[]
  /** Shows the first missing variable's field, so the user can fill it in. */
  onMissing: (v: VarDef) => void
  /** After a copy: the toast says what was copied. */
  onCopied: (said: string) => void
}

/** The copy button: held back while a variable is empty, and translating a Midjourney copy's Chinese in the browser. */
export function useCopyPrompt({ recipe, assembled, format, missing, onMissing, onCopied }: Options) {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  /** Why the last copy did not go through; worded when shown, so it follows a language change. */
  const [problem, setProblem] = useState<'missing' | 'clipboard' | null>(null)
  const status =
    problem === 'missing' && missing.length ? msg().copy.missing(missing.map((v) => varLabel(recipe, v))) : problem === 'clipboard' ? msg().copy.blocked : ''

  // Midjourney copies get their Chinese translated: start while the user is still editing, so the copy is instant.
  useEffect(() => {
    if (format !== 'midjourney' || !hasCJK(assembled.text)) return
    const t = window.setTimeout(() => void warmUp(assembled.text), 500)
    return () => window.clearTimeout(t)
  }, [format, assembled.text])

  const copy = async () => {
    const m = msg()
    if (missing.length) {
      setCopyState('blocked')
      setProblem('missing')
      onMissing(missing[0])
      return
    }
    let text = assembled.text
    let done = m.copy.done
    // Midjourney reads Chinese poorly: its copy gets the Chinese parts in English, translated in the browser.
    let startTranslator = false
    if (format === 'midjourney' && hasCJK(text)) {
      const ahead = canTranslate() ? translatedNow(text) : null
      const now = ahead ?? (translatorReady() ? await translateReady(text) : null)
      if (now) {
        text = now
        done = m.copy.translated
      } else if (canTranslate()) {
        // A model download must not hold the copy: copy as is, then start it.
        startTranslator = true
        done = m.copy.translating
      } else done = m.copy.noTranslator
    }
    const ok = await copyText(text)
    if (startTranslator) prepareTranslator(text)
    if (!ok) {
      setProblem('clipboard')
      return
    }
    setCopyState('done')
    onCopied(done)
    window.setTimeout(() => setCopyState((s) => (s === 'done' ? 'idle' : s)), 1800)
  }

  /** Back to a fresh copy button, after an edit or on opening another recipe. */
  const clear = () => {
    setCopyState('idle')
    setProblem(null)
  }

  return { copyState, status, copy, clear }
}
