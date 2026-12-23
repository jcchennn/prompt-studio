import { Check, Globe } from 'lucide-react'
import { useRef } from 'react'
import { LOCALES, msg, type Locale } from '../i18n'
import { PopoverMenu, type PopoverHandle } from './PopoverMenu'

/**
 * The top bar's language menu: a globe that drops down every language, each named in itself and marked with its own
 * lang, so a reader who cannot read the page still finds theirs. A pick closes it.
 */
export function LanguageMenu({ locale, setLocale }: { locale: Locale; setLocale: (l: Locale) => void }) {
  const label = msg().settings.language
  const menu = useRef<PopoverHandle>(null)
  const pick = (l: Locale) => {
    setLocale(l)
    menu.current?.close()
  }
  return (
    <PopoverMenu ref={menu} label={label} buttonClass="lang-btn" icon={<Globe size={18} strokeWidth={1.75} />} className="lang-menu">
      {LOCALES.map((l) => (
        <button key={l.id} lang={l.id} aria-pressed={locale === l.id} onClick={() => pick(l.id)}>
          {l.name}
          {locale === l.id && <Check size={14} aria-hidden />}
        </button>
      ))}
    </PopoverMenu>
  )
}
