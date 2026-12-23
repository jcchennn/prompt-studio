import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/noto-sans-tc/wght.css'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import './themes.css'
import './styles.css'
import './skins/handwritten.css'
import './skins/sticker.css'
import './skins/ticket.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
