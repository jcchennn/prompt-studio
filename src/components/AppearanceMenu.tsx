import { Palette } from 'lucide-react'
import { msg } from '../i18n'
import { MODES, STYLES, type useAppearance } from '../theme'

/** Uses the native popover, which handles Escape, outside clicks, focus return and the expanded state. */
export function AppearanceMenu({ mode, style, theme, setMode, setStyle }: ReturnType<typeof useAppearance>) {
  const m = msg().settings
  return (
    <>
      <button className="appearance-btn" popoverTarget="appearance" aria-label={m.title} title={m.title}>
        <Palette size={18} strokeWidth={1.75} />
      </button>
      <div id="appearance" className="appearance" popover="auto" role="dialog" aria-label={m.title}>
        <h2 id="appearance-mode">{m.theme}</h2>
        <div className="segmented" role="group" aria-labelledby="appearance-mode">
          {MODES.map((x) => (
            <button key={x.id} aria-pressed={mode === x.id} onClick={() => setMode(x.id)}>
              {x.label}
            </button>
          ))}
        </div>
        <h2 id="appearance-style">{m.style}</h2>
        <div className="styles" role="group" aria-labelledby="appearance-style">
          {STYLES.map((s) => (
            <button key={s.id} className="style-option" aria-pressed={style === s.id} onClick={() => setStyle(s.id)}>
              <span className="swatch" data-style={s.id} data-theme={theme} aria-hidden="true">
                <i />
                <i />
              </span>
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
