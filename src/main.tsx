import { createRoot } from 'react-dom/client'
import './index.css'
import App, { routeFromHash } from './App'
import { loadAll, setState, isFixture, getState, activeSession } from './store'
import { sync } from './lib/sync'
import { registerSW } from 'virtual:pwa-register'

// Nouvelle version déployée : elle s'installe, mais la page ne se recharge qu'en dehors d'une séance,
// pour ne jamais perdre une saisie en cours.
if (!isFixture()) {
  let pending = false
  const update = registerSW({ immediate: true, onNeedRefresh() { pending = true; tryApply() } })
  const tryApply = () => { if (pending && !activeSession(getState())) { pending = false; void update(true) } }
  const check = () => navigator.serviceWorker?.getRegistration().then(r => r?.update())
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void check() })
  setInterval(check, 30 * 60 * 1000)
  setInterval(tryApply, 20 * 1000)
}

async function boot() {
  let route = routeFromHash(location.hash)
  if (isFixture()) {
    const { loadFixture } = await import('./fixture')
    route = loadFixture(new URLSearchParams(location.search).get('fixture') ?? 'main')
    ;(window as unknown as { __muscu: unknown }).__muscu = { getState, setState }
  } else {
    await loadAll()
    void sync.init()
  }
  setState({ route })
  history.replaceState(route, '', isFixture() ? location.search : location.hash || '#muscu')
  createRoot(document.getElementById('root')!).render(<App />)
}
void boot()
