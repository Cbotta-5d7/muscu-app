import { useEffect } from 'react'
import { useStore, getState, setState, activeSession, restFinished, autoCloseCheck, type Route } from './store'
import { alarmArmed, beep, keepAwake, vibrate } from './lib/device'
import { Header } from './ui/Header'
import { screen } from './ui/tokens'
import { Accueil } from './screens/Accueil'
import { MainSession } from './screens/MainSession'
import { Exercise } from './screens/Exercise'
import { ReposFini } from './screens/ReposFini'
import { InfoSheet } from './screens/InfoSheet'
import { Resume } from './screens/Resume'
import { Programme, EditItemSheet } from './screens/Programme'
import { Parametres } from './screens/Parametres'
import { Exercices, PickerSheet, NewExerciseSheet } from './screens/Exercices'
import { Historique, EditSetSheet } from './screens/Historique'

export function routeFromHash(h: string): Route {
  const [name, id] = h.replace(/^#/, '').split('/')
  if (name === 'exercise' && id) return { name, id }
  if (name === 'resume' && id) return { name, sessionId: id }
  if (name === 'programme' || name === 'parametres' || name === 'exercices' || name === 'historique') return { name }
  return { name: 'muscu' }
}

function tick() {
  const now = Date.now()
  setState({ now })
  const s = getState()
  if (s.rest && now >= s.rest.endsAt) {
    const late = now - s.rest.endsAt
    if (document.visibilityState === 'visible') restFinished(late < 3000 ? 'flash' : 'static')
    else {
      // Téléphone verrouillé ou appli en arrière-plan : bip tenté, état « repos terminé » au retour.
      if (late < 15000) { if (s.settings.beep && !alarmArmed()) beep(2); vibrate() }
      restFinished('static', alarmArmed())
    }
  }
}

export default function App() {
  const route = useStore(s => s.route)
  const sheet = useStore(s => s.sheet)
  const inSession = useStore(s => !!activeSession(s))

  useEffect(() => {
    const t = setInterval(tick, 250)
    const a = setInterval(autoCloseCheck, 60000)
    autoCloseCheck()
    const vis = () => { tick(); if (document.visibilityState === 'visible') autoCloseCheck() }
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); clearInterval(a); document.removeEventListener('visibilitychange', vis) }
  }, [])

  useEffect(() => {
    void keepAwake(inSession)
    const vis = () => void keepAwake(inSession && document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', vis)
    return () => document.removeEventListener('visibilitychange', vis)
  }, [inSession])

  let body
  switch (route.name) {
    case 'muscu': body = inSession ? <MainSession /> : <Accueil />; break
    case 'exercise': body = <Exercise id={route.id} />; break
    case 'resume': body = <Resume sessionId={route.sessionId} />; break
    case 'programme': body = <Programme seanceId={route.seanceId} />; break
    case 'parametres': body = <Parametres />; break
    case 'exercices': body = <Exercices />; break
    case 'historique': body = <Historique />; break
  }
  return (
    <div style={screen}>
      {route.name !== 'parametres' && <Header />}
      {body}
      {sheet?.kind === 'info' && <InfoSheet key={sheet.exerciseId} exerciseId={sheet.exerciseId} />}
      {sheet?.kind === 'editSet' && <EditSetSheet key={sheet.setId} setId={sheet.setId} />}
      {sheet?.kind === 'editItem' && <EditItemSheet seanceId={sheet.seanceId} index={sheet.index} />}
      {sheet?.kind === 'picker' && <PickerSheet mode={sheet.mode} seanceId={sheet.seanceId} />}
      {sheet?.kind === 'newExercise' && <NewExerciseSheet />}
      <ReposFini />
    </div>
  )
}
