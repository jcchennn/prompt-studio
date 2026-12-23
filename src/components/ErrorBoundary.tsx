import { Component, type ReactNode } from 'react'
import { msg } from '../i18n'
import { forget } from '../store'

/**
 * Catches a render that throws (stored data this version cannot draw, say) and offers a way on instead of a
 * blank page: reload, or start from a new recipe, which puts the open one aside and leaves the user's own alone.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    const m = msg().crash
    return (
      <main className="page crash" id="main">
        <h1>{m.title}</h1>
        <p>{m.body}</p>
        <div className="actions">
          <button className="btn primary" onClick={() => location.reload()}>
            {m.reload}
          </button>
          <button
            className="btn"
            onClick={() => {
              forget('working')
              location.reload()
            }}
          >
            {m.fresh}
          </button>
        </div>
      </main>
    )
  }
}
