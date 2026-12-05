import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { registerPwa } from './lib/pwa'

registerPwa()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Hand off from the static launch splash once React has painted. A timer (not
// requestAnimationFrame) keeps this reliable in backgrounded tabs.
const splash = document.getElementById('orbit-splash')
if (splash) {
  window.setTimeout(() => {
    splash.dataset.hidden = ''
    splash.setAttribute('aria-hidden', 'true')
    window.setTimeout(() => splash.remove(), 350)
  }, 50)
}
