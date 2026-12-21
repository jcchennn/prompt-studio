import { Check, Globe } from 'lucide-react'
import { LOCALES, msg, type Locale } from '../i18n'

/**
 * The top bar's language menu: a globe that drops down every language, each named in itself and marked with its own
 * lang, so a reader who cannot read the page still finds theirs. Uses the native popover, like the appearance menu.
 */
export function LanguageMenu({ locale, setLocale }: { locale: Locale; setLocale: (l: Locale) => void }) {
  const label = msg().settings.language
  const pick = (l: Locale) => {
    setLocale(l)
    document.getElementById('language')?.hidePopover()
  }
  return (
    <>
      <button className="lang-btn" popoverTarget="language" aria-label={label} title={label}>
        <Globe size={18} strokeWidth={1.75} />
      </button>
      <div id="language" className="lang-menu" popover="auto" role="dialog" aria-label={label}>
        {LOCALES.map((l) => (
          <button key={l.id} lang={l.id} aria-pressed={locale === l.id} onClick={() => pick(l.id)}>
            {l.name}
            {locale === l.id && <Check size={14} aria-hidden />}
          </button>
        ))}
      </div>
    </>
  )
}
