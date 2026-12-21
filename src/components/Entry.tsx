import { ArrowRight, Plus } from 'lucide-react'
import { msg } from '../i18n'

/** The home page: what the tool is for and how it works, in the order the user does it. The recipes themselves live in 配方庫. */
export function Entry({ onBrowse, onNew }: { onBrowse: () => void; onNew: () => void }) {
  const m = msg().entry
  return (
    <main className="page entry" id="main">
      <header className="intro">
        <h1>{m.title}</h1>
        <p className="intro-lede">{m.lede}</p>
        <div className="intro-actions">
          <button className="btn primary" onClick={onBrowse}>
            {m.browse} <ArrowRight size={14} />
          </button>
          <button className="btn" onClick={onNew}>
            <Plus size={14} /> {m.fromBlank}
          </button>
        </div>
      </header>

      <section className="intro-section" aria-labelledby="how-h">
        <h2 id="how-h">{m.howTitle}</h2>
        <ol className="how">
          {m.how.map((h, i) => (
            <li key={i}>
              <span className="how-n">{i + 1}</span>
              <span className="how-title">{h.title}</span>
              <span className="how-text">{h.text}</span>
            </li>
          ))}
        </ol>
        <p className="entry-note">{m.note}</p>
      </section>
    </main>
  )
}
