import { useLayoutEffect } from 'react'
import { useStored } from '../store'
import { detectLocale, isLocale, msg, setLocale, type Locale } from '.'

/**
 * Owns the interface language: the one the user picked, else the browser's. Nothing is stored until the user picks,
 * so the page keeps following the browser until then. The inline script in index.html sets <html lang> the same way
 * before first paint.
 */
export function useLocale() {
  const [stored, setStored] = useStored<Locale | null>('locale', null)
  const locale = isLocale(stored) ? stored : detectLocale(navigator.languages ?? [navigator.language])
  // Set while rendering, so every label read in this render, in any module, is in this language.
  setLocale(locale)

  useLayoutEffect(() => {
    document.documentElement.lang = locale
    document.querySelector('meta[name="description"]')?.setAttribute('content', msg().meta.description)
  }, [locale])

  return { locale, setLocale: setStored as (l: Locale) => void }
}
