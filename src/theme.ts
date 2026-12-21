import { useEffect, useLayoutEffect, useState } from 'react'
import { msg } from './i18n'
import { useStored } from './store'

export type ThemeMode = 'system' | 'light' | 'dark'
export type StyleId = 'gallery' | 'handwritten' | 'sticker' | 'ticket'

const themeMode = (id: ThemeMode) => ({
  id,
  get label() {
    return msg().settings.themes[id]
  },
})
export const MODES: { id: ThemeMode; readonly label: string }[] = [themeMode('system'), themeMode('light'), themeMode('dark')]

/** Ids are persisted and matched by [data-style] in themes.css. Labels are read in the interface language. */
const style = (id: StyleId) => ({
  id,
  get label() {
    return msg().settings.styles[id]
  },
})
export const STYLES: { id: StyleId; readonly label: string }[] = [style('gallery'), style('handwritten'), style('sticker'), style('ticket')]

/** Faces a style needs beyond the default ones. Loaded on first use, so the default look does not pay for them. */
const FONTS: Partial<Record<StyleId, () => Promise<unknown>>> = {
  // Pangolin draws only the Latin wordmark, so its Latin subset is enough.
  handwritten: () => Promise.all([import('@fontsource/iansui/index.css'), import('@fontsource/pangolin/latin-400.css')]),
  sticker: () => import('@fontsource/huninn/index.css'),
  ticket: () =>
    Promise.all([
      import('@fontsource/barlow-semi-condensed/latin-400.css'),
      import('@fontsource/barlow-semi-condensed/latin-500.css'),
      import('@fontsource/barlow-semi-condensed/latin-700.css'),
    ]),
}

const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Owns the appearance settings and mirrors them to <html>. The inline script in index.html does the same before first paint. */
export function useAppearance() {
  const [storedMode, setMode] = useStored<ThemeMode>('theme', 'system')
  const [storedStyle, setStyle] = useStored<StyleId>('style', 'gallery')
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(DARK_QUERY).matches)

  useLayoutEffect(() => {
    const mq = window.matchMedia(DARK_QUERY)
    const onChange = () => setSystemDark(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Storage may hold a value this version does not know.
  const mode = MODES.some((m) => m.id === storedMode) ? storedMode : 'system'
  const style = STYLES.some((s) => s.id === storedStyle) ? storedStyle : 'gallery'
  const theme: 'light' | 'dark' = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.style = style
    const bar = getComputedStyle(root).getPropertyValue('--bar').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar)
  }, [theme, style])

  useEffect(() => {
    // Offline or blocked: the fallback faces in the font stack still work.
    FONTS[style]?.().catch(() => {})
  }, [style])

  return { mode, style, theme, setMode, setStyle }
}
