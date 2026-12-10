import { useState } from 'react'
import { useStore, sortedSeances, navigate, duplicateSeance, deleteSeance, createSeance, reorderSeances, updateSettings, type SyncState } from '../store'
import { mss, parseMss, plural } from '../lib/format'
import { DragList, move } from '../ui/DragList'
import { SHADOW } from '../ui/tokens'
import { IcBack, IcCopy, IcEdit, IcGrip, IcPlus, IcTrash } from '../ui/Icons'

const caps = { fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', color: '#C24E00' } as const
const iconBtn = (bg: string, color: string) => ({ width: 44, height: 44, flex: 'none', border: 0, padding: 0, borderRadius: 22, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center' }) as const

function Toggle({ on, onChange, label, testId }: { on: boolean; onChange: (v: boolean) => void; label: string; testId?: string }) {
  return (
    <button type="button" data-testid={testId} aria-pressed={on} aria-label={label} onClick={() => onChange(!on)} style={{ width: 52, height: 32, border: 0, borderRadius: 16, background: on ? '#EE6100' : '#E6DDD5', padding: 3, display: 'flex', justifyContent: on ? 'flex-end' : 'flex-start', transition: 'background 0.2s' }}>
      <span style={{ width: 26, height: 26, borderRadius: 13, background: '#FFFFFF' }} />
    </button>
  )
}

function syncText(s: SyncState, now: number) {
  if (s.status === 'off') return { color: '#E8833A', halo: '#FCEBDD', text: `Jeton non renseigné${s.pending ? ` · ${plural(s.pending, 'envoi')} en attente` : ''}` }
  if (s.status === 'error') return { color: '#C2364A', halo: '#FDE8EA', text: `Erreur : ${s.error ?? 'inconnue'}${s.pending ? ` · ${plural(s.pending, 'envoi')} en attente` : ''}` }
  if (s.status === 'pending') return { color: '#E8833A', halo: '#FCEBDD', text: `${plural(s.pending, 'envoi')} en attente` }
  const m = s.lastSync ? Math.floor((now - s.lastSync) / 60000) : 0
  return { color: '#1DAE6B', halo: '#DDF5E8', text: m < 1 ? 'Synchronisé à l\'instant' : m < 60 ? `Synchronisé il y a ${m} min` : `Synchronisé il y a ${Math.floor(m / 60)} h` }
}

export function Parametres() {
  const st = useStore(s => s)
  const seances = sortedSeances(st)
  const [rest, setRest] = useState(mss(st.settings.defaultRest))
  const [token, setToken] = useState(st.settings.token)
  const [repo, setRepo] = useState(st.settings.repo)
  const sync = syncText(st.sync, st.now)
  const edit = (id: string) => navigate({ name: 'programme', seanceId: id })
  return (
    <>
      <div style={{ height: 72, flex: 'none', padding: '0 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button type="button" aria-label="Retour" data-testid="back" onClick={() => history.length > 1 ? history.back() : navigate({ name: 'programme' })} style={{ ...iconBtn('#FFFFFF', '#1D1A26'), boxShadow: SHADOW }}><IcBack /></button>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>Paramètres</h1>
      </div>
      <div className="noscroll" style={{ flex: 1, padding: '4px 16px 16px', display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, overflowY: 'auto' }}>
        <span style={caps}>MES SÉANCES FIXES</span>
        <DragList items={seances} keyOf={s => s.id} gap={10} onReorder={(a, b) => reorderSeances(move(seances, a, b).map(s => s.id))}
          render={(s, _i, handle) => (
            <div data-testid="param-seance" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 8px 10px 6px', background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 22 }}>
              <span onPointerDown={handle} aria-label="Déplacer" style={{ touchAction: 'none', display: 'flex', alignItems: 'center', alignSelf: 'stretch', cursor: 'grab' }}><IcGrip /></span>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 15, fontWeight: 800 }}>{s.name}</span>
                <span style={{ fontSize: 12, color: '#6B6679', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title} · {s.items.length} exos</span>
              </div>
              <button type="button" aria-label="Modifier" onClick={() => edit(s.id)} style={iconBtn('#FFEEDF', '#C24E00')}><IcEdit /></button>
              <button type="button" aria-label="Dupliquer" data-testid={'dup-' + s.name} onClick={() => duplicateSeance(s.id)} style={iconBtn('#FFEEDF', '#C24E00')}><IcCopy /></button>
              <button type="button" aria-label="Supprimer" data-testid={'del-' + s.name} onClick={() => { if (confirm(`Supprimer ${s.name} ?`)) deleteSeance(s.id) }} style={iconBtn('#FDE8EA', '#C2364A')}><IcTrash /></button>
            </div>
          )} />
        <button type="button" data-testid="create-seance" onClick={() => edit(createSeance().id)} style={{ height: 52, flex: 'none', borderRadius: 26, border: 0, background: '#EE6100', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 16, fontWeight: 800 }}>
          <IcPlus w={2.8} />Créer une séance</button>
        <span style={{ ...caps, marginTop: 8 }}>RÉGLAGES</span>
        <div style={{ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 26, padding: '4px 16px', flex: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56, borderBottom: '1px solid #F2EDE8' }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Repos par défaut</span>
            <input aria-label="Repos par défaut" value={rest} onChange={e => { setRest(e.target.value); const v = parseMss(e.target.value); if (v > 0) updateSettings({ defaultRest: v }) }} onBlur={() => setRest(mss(st.settings.defaultRest))}
              style={{ width: 72, height: 38, boxSizing: 'border-box', padding: '8px 14px', border: 0, borderRadius: 14, background: '#FFEEDF', color: '#1D1A26', fontSize: 16, fontWeight: 800, fontVariantNumeric: 'tabular-nums', textAlign: 'center' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56, borderBottom: '1px solid #F2EDE8' }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Bip de fin de repos</span>
            <Toggle on={st.settings.beep} onChange={v => updateSettings({ beep: v })} label="Bip de fin de repos" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Clôture auto après 2 h</span>
            <Toggle on={st.settings.autoClose} onChange={v => updateSettings({ autoClose: v })} label="Clôture automatique de la séance" />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 26, flex: 'none' }}>
          <span data-testid="sync-dot" style={{ width: 10, height: 10, flex: 'none', borderRadius: 5, background: sync.color, boxShadow: `0 0 0 4px ${sync.halo}` }} />
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>Sauvegarde GitHub</span>
            <span data-testid="sync-text" style={{ fontSize: 12, color: '#6B6679' }}>{sync.text}</span>
          </div>
        </div>
        <div style={{ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 26, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10, flex: 'none' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#6B6679' }}>JETON GITHUB
            <input data-testid="token" type="password" autoComplete="off" value={token} placeholder="github_pat_…" onChange={e => setToken(e.target.value)} onBlur={() => token !== st.settings.token && updateSettings({ token: token.trim() })}
              style={{ height: 48, borderRadius: 18, border: '2px solid #E6DDD5', background: '#F7F4F1', color: '#1D1A26', fontSize: 15, fontWeight: 600, padding: '0 14px', boxSizing: 'border-box', width: '100%', letterSpacing: 0 }} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#6B6679' }}>DÉPÔT
            <input data-testid="repo" autoCapitalize="off" autoCorrect="off" value={repo} placeholder="utilisateur/muscu-data" onChange={e => setRepo(e.target.value)} onBlur={() => repo !== st.settings.repo && updateSettings({ repo: repo.trim() })}
              style={{ height: 48, borderRadius: 18, border: '2px solid #E6DDD5', background: '#F7F4F1', color: '#1D1A26', fontSize: 15, fontWeight: 600, padding: '0 14px', boxSizing: 'border-box', width: '100%', letterSpacing: 0 }} />
          </label>
        </div>
      </div>
    </>
  )
}
