// Parcours complet avec Playwright, sur l'appli construite (dist), données réelles (catalogue + séances pré-remplis).
// Usage : node tests/e2e.cjs
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path'), http = require('http')
const ROOT = path.resolve(__dirname, '..')
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' }
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]).replace(/^\/muscu-app\/?/, '')
  let f = path.join(ROOT, 'dist', u || 'index.html')
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(ROOT, 'dist/index.html')
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' })
  fs.createReadStream(f).pipe(res)
}).listen(4182)

let failures = 0, step = ''
const ok = (cond, msg) => { if (cond) console.log('  ok  ' + msg); else { failures++; console.log('  ÉCHEC ' + msg) } }
const T = id => `[data-testid="${id}"]`

/** Aucun défilement : aucun conteneur ne dépasse sa hauteur visible. */
async function noScroll(page, label) {
  const bad = await page.evaluate(() => {
    const out = []
    for (const el of document.querySelectorAll('#root *')) {
      const cs = getComputedStyle(el)
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1 && !el.closest('[role=dialog]')) out.push(`${el.scrollHeight}>${el.clientHeight}`)
    }
    if (document.documentElement.scrollHeight > innerHeight + 1) out.push('document')
    return out
  })
  if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, label.replace(/[^\w]+/g, '_') + '.png') })
  ok(bad.length === 0, `pas de défilement : ${label}${bad.length ? ' (' + bad.join(', ') + ')' : ''}`)
}

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Paris', locale: 'fr-FR', serviceWorkers: 'block' })
  const page = await ctx.newPage()
  page.on('pageerror', e => { failures++; console.log('  ERREUR JS ' + e.message) })
  let dialogAnswer = true
  page.on('dialog', d => (dialogAnswer ? d.accept() : d.dismiss()))
  await page.clock.install({ time: new Date('2026-12-10T18:00:00+01:00') })
  await page.goto('http://localhost:4182/muscu-app/')
  await page.waitForSelector(T('start-next'))

  console.log('Démarrer la Séance 1')
  ok((await page.textContent(T('start-next'))).includes('Séance 1 · Pecs, dos, jambes, bras'), 'carte « Suivante » = Séance 1')
  await page.click(T('start-next'))
  await page.waitForSelector(T('session-card'))
  ok(await page.locator('[data-testid^="exo-"]').count() === 7, '7 cartes d\'exercice')
  ok((await page.textContent(T('exo-Lying Chest Press'))).includes('Pectoraux · 6-10 reps'), 'deuxième ligne « Pectoraux · 6-10 reps »')
  await noScroll(page, 'Muscu, Séance 1')

  console.log('Valider une série, chrono, +30 s, passer')
  await page.click(T('exo-Lying Chest Press'))
  ok((await page.textContent(T('series-title'))) === 'Série 1 sur 4', 'Série 1 sur 4')
  ok((await page.textContent(T('objective'))) === 'Objectif 6-10 reps · RIR 1-2', 'objectif affiché')
  await page.fill(T('kg'), '50')
  await page.fill(T('reps'), '10')
  await page.click(T('validate'))
  await page.waitForSelector(T('rest-card'))
  ok((await page.textContent(T('rest-left'))) === '2:00', 'chrono 2:00 (repos Chest Press)')
  ok(await page.isVisible(T('rest-pill')), 'pastille chrono dans l\'en-tête')
  await page.click(T('plus30'))
  ok((await page.textContent(T('rest-left'))) === '2:30', '+30 s → 2:30')
  await noScroll(page, 'écran exercice (repos)')
  await page.click(T('skip'))
  ok(await page.isVisible(T('repos-fini')), 'Passer → écran vert')
  await page.clock.runFor(2300)
  ok(!(await page.isVisible(T('repos-fini'))), 'retour à l\'exercice après 2 s')
  ok((await page.textContent(T('series-title'))) === 'Série 2 sur 4', 'Série 2 sur 4')
  ok((await page.inputValue(T('kg'))) === '50' && (await page.inputValue(T('reps'))) === '10', 'champs pré-remplis avec la dernière série')

  console.log('Annuler une série')
  await page.fill(T('kg'), '52,5')
  await page.fill(T('reps'), '9')
  await page.click(T('validate'))
  await page.waitForSelector(T('cancel-set'))
  ok((await page.textContent(T('cancel-set'))).includes('Annuler la série 2'), '« Annuler la série 2 »')
  await page.click(T('cancel-set'))
  ok((await page.textContent(T('series-title'))) === 'Série 2 sur 4', 'série 2 supprimée')
  ok((await page.inputValue(T('kg'))) === '52,5', 'valeurs de la série annulée reprises')
  let msg = ''
  dialogAnswer = false; page.once('dialog', d => { msg = d.message() })
  await page.click(T('cancel'))
  ok(msg.includes('La série du jour sera effacée') && (await page.isVisible(T('exercise-screen'))) && (await page.locator(T('today-set')).count()) === 1, 'annuler l\'exercice demande confirmation (refus : rien effacé)')
  dialogAnswer = true

  console.log('Corriger une série depuis sa pastille')
  await page.locator(T('today-set')).first().click()
  await page.fill(T('edit-reps'), '11')
  await page.click(T('save-set'))
  ok((await page.locator(T('today-set')).first().textContent()).includes('× 11'), 'pastille S1 corrigée (× 11)')
  await page.locator(T('today-set')).first().click()
  await page.fill(T('edit-reps'), '10')
  await page.click(T('save-set'))

  console.log('Fin de repos naturelle')
  await page.click(T('validate'))
  await page.clock.runFor(121000)
  ok(await page.isVisible(T('repos-fini')), 'repos terminé → écran vert')
  await page.clock.runFor(2300)
  ok(!(await page.isVisible(T('repos-fini'))), 'retour automatique')
  ok(await page.isVisible(T('today-dot')), 'point « Auj. » sur la courbe')
  await noScroll(page, 'écran exercice (saisie)')

  console.log('Le chrono survit au rechargement')
  await page.click(T('validate'))
  await page.waitForTimeout(300)
  await page.reload()
  await page.waitForSelector(T('rest-pill'))
  ok(await page.isVisible(T('rest-card')), 'chrono toujours affiché après rechargement')
  await page.click(T('skip'))
  await page.clock.runFor(2300)

  console.log('Onglet Muscu : retour à l\'exercice en cours')
  await page.click('a[href="#historique"]')
  await page.click('a[href="#muscu"]')
  ok((await page.textContent(T('exercise-name'))) === 'Lying Chest Press', 'Muscu ramène à Lying Chest Press')

  console.log('Autre exercice')
  await page.click('[aria-label="Retour à la séance"]')
  ok((await page.textContent(T('exo-Lying Chest Press'))).includes('3/4'), 'carte Chest Press 3/4')
  await page.click(T('other-exercise'))
  await page.fill(T('search'), 'adduct')
  await page.click(T('cat-Hip Adductor'))
  await page.fill(T('kg'), '40')
  await page.fill(T('reps'), '12')
  await page.click(T('validate'))
  await page.click(T('skip'))
  await page.clock.runFor(2300)
  await page.click('[aria-label="Retour à la séance"]')
  ok((await page.textContent(T('exo-Hip Adductor'))).includes('1 série'), 'exercice hors programme en carte bleue')

  console.log('Bulle info : consigne, lombaires, alternative')
  await page.click(T('exo-Leg Press'))
  ok(await page.isVisible(T('lumbar-pill')), 'pastille « Lombaires » à côté du nom')
  await page.click(T('lumbar-pill'))
  ok((await page.inputValue(T('technique'))).startsWith('Bas du dos plaqué.'), 'consigne affichée')
  ok((await page.inputValue(T('lumbar'))).startsWith('Si le bassin décolle'), 'bloc ATTENTION LOMBAIRES')
  await page.click(T('alt-Leg Extension'))
  ok((await page.textContent(T('exercise-name'))) === 'Leg Extension', 'alternative cliquable → Leg Extension')

  console.log('Terminer')
  await page.click('[aria-label="Retour à la séance"]')
  await page.click(T('finish'))
  await page.waitForSelector(T('resume'))
  ok((await page.textContent(T('resume-sets'))).replace(/\s/g, '') === '3/22+1', 'résumé 3/22 +1')
  await page.click(T('close-resume'))
  ok((await page.textContent(T('start-next'))).includes('Séance 2'), 'suivante = Séance 2')

  console.log('Historique : modifier puis supprimer une série')
  await page.click('a[href="#historique"]')
  await page.locator(T('hist-set')).first().click()
  await page.fill(T('edit-kg'), '55')
  await page.click(T('save-set'))
  ok((await page.locator(T('hist-set')).first().textContent()) === '55×10', 'série modifiée 55×10')
  const before = await page.locator(T('hist-set')).count()
  await page.locator(T('hist-set')).first().click()
  await page.click(T('delete-set'))
  ok(await page.locator(T('hist-set')).count() === before - 1, 'série supprimée')

  console.log('Programme : modifier les répétitions')
  await page.click('a[href="#programme"]')
  await noScroll(page, 'Programme, Séance 1')
  await page.locator(T('prog-row')).nth(2).click()
  await page.fill(T('item-max'), '12')
  await page.click(T('close-item'))
  ok((await page.locator(T('prog-row')).nth(2).textContent()).includes('10-12 reps'), 'Leg Press 10-12 reps')
  for (const s of ['Séance 2', 'Séance 3']) {
    await page.click(T('tab-' + s))
    ok(await page.locator(T('prog-row')).count() === 9, `${s} : 9 exercices`)
    await noScroll(page, `Programme, ${s}`)
  }

  console.log('Paramètres : créer et dupliquer une séance')
  await page.click(T('gear'))
  await page.click(T('create-seance'))
  ok(await page.isVisible(T('tab-Séance 4')), 'Séance 4 créée')
  await page.click(T('gear'))
  await page.click(T('dup-Séance 1'))
  ok(await page.locator(T('param-seance')).count() === 5, 'Séance 1 dupliquée (5 séances)')
  ok((await page.textContent(T('sync-text'))).includes('Jeton non renseigné'), 'état de synchronisation affiché')

  console.log('Séance de 9 exercices sans défilement')
  await page.click(T('back'))
  await page.click(T('tab-Séance 2'))
  await page.click(T('launch'))
  await page.waitForSelector(T('session-card'))
  ok(await page.locator('[data-testid^="exo-"]').count() === 9, '9 cartes')
  await noScroll(page, 'Muscu, Séance 2 (9 exercices)')
  await page.click(T('exo-Seated Row'))
  await noScroll(page, 'écran exercice, Séance 2')

  console.log('Persistance après rechargement')
  await page.reload()
  await page.waitForSelector('#root > div')
  await page.click('a[href="#historique"]')
  ok(await page.locator(T('hist-session')).count() === 1, 'historique conservé (IndexedDB)')

  await page.screenshot({ path: path.join(process.argv[2] || '.', 'e2e-last.png') })
  await browser.close(); server.close()
  console.log(failures ? `\n${failures} échec(s)` : '\nTout est passé.')
  process.exit(failures ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
