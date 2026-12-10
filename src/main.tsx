import { createRoot } from 'react-dom/client'
import './index.css'
import App, { routeFromHash } from './App'
import { loadAll, setState, isFixture, getState } from './store'
import { sync } from './lib/sync'
import { registerSW } from 'virtual:pwa-register'

// Nouvelle version déployée : elle s'installe et la page se recharge d'elle-même.
if (!isFixture()) {
  const update = registerSW({ immediate: true })
  const check = () => navigator.serviceWorker?.getRegistration().then(r => r?.update())
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void check() })
  setInterval(check, 30 * 60 * 1000)
  void update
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
