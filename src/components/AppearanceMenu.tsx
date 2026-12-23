import { Palette } from 'lucide-react'
import { msg } from '../i18n'
import { MODES, STYLES, type useAppearance } from '../theme'
import { PopoverMenu } from './PopoverMenu'

/** The appearance menu stays open while the user tries styles; Escape or a click outside closes it. */
export function AppearanceMenu({ mode, style, theme, setMode, setStyle }: ReturnType<typeof useAppearance>) {
  const m = msg().settings
  return (
    <PopoverMenu label={m.title} buttonClass="appearance-btn" icon={<Palette size={18} strokeWidth={1.75} />} className="appearance">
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
    </PopoverMenu>
  )
}
