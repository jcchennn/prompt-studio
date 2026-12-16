import { Palette } from 'lucide-react'
import { MODES, STYLES, type useAppearance } from '../theme'

/** Uses the native popover, which handles Escape, outside clicks, focus return and the expanded state. */
export function AppearanceMenu({ mode, style, theme, setMode, setStyle }: ReturnType<typeof useAppearance>) {
  return (
    <>
      <button className="appearance-btn" popoverTarget="appearance" aria-label="外觀設定" title="外觀設定">
        <Palette size={18} strokeWidth={1.75} />
      </button>
      <div id="appearance" className="appearance" popover="auto" role="dialog" aria-label="外觀設定">
        <h2 id="appearance-mode">明暗</h2>
        <div className="segmented" role="group" aria-labelledby="appearance-mode">
          {MODES.map((m) => (
            <button key={m.id} aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        <h2 id="appearance-style">風格</h2>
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
