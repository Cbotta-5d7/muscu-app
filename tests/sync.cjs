// Synchronisation avec une API GitHub simulée : envoi groupé, relance hors ligne, récupération sur un nouveau téléphone.
// Usage : node tests/sync.cjs
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path'), http = require('http')
const ROOT = path.resolve(__dirname, '..')
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' }
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]).replace(/^\/muscu-app\/?/, '')
  let f = path.join(ROOT, 'dist', u || 'index.html')
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(ROOT, 'dist/index.html')
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' })
  fs.createReadStream(f).pipe(res)
}).listen(4183)

let failures = 0
const ok = (c, m) => { if (c) console.log('  ok  ' + m); else { failures++; console.log('  ÉCHEC ' + m) } }
const T = id => `[data-testid="${id}"]`

// Faux dépôt : chemin → { sha, content(base64) }
const repo = new Map()
let puts = 0, offline = false, shaN = 0
async function fakeGitHub(route) {
  const req = route.request()
  const url = new URL(req.url())
  if (!url.pathname.startsWith('/repos/moi/muscu-data/contents/')) return route.fulfill({ status: 404, body: '{}' })
  if (offline) return route.abort('internetdisconnected')
  if (req.headers()['authorization'] !== 'Bearer jeton-test') return route.fulfill({ status: 401, body: '{}' })
  if (!url.pathname.includes('/contents/data/')) return route.fulfill({ status: 404, body: '{}' })
  const p = url.pathname.split('/contents/data/')[1]
  if (req.method() === 'GET') {
    const f = repo.get(p)
    if (!f) return route.fulfill({ status: 404, body: '{}' })
    if ((req.headers()['accept'] || '').includes('raw')) return route.fulfill({ status: 200, body: Buffer.from(f.content, 'base64') })
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ sha: f.sha, content: f.content, encoding: 'base64' }) })
  }
  if (req.method() === 'PUT') {
    const body = JSON.parse(req.postData())
    const cur = repo.get(p)
    if (cur && body.sha !== cur.sha) return route.fulfill({ status: 409, body: '{}' })
    puts++
    const sha = 'sha' + ++shaN
    repo.set(p, { sha, content: body.content })
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ content: { sha } }) })
  }
  route.fulfill({ status: 405, body: '{}' })
}
const read = p => JSON.parse(Buffer.from(repo.get(p).content, 'base64').toString('utf8'))

async function phone(browser) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })
  await ctx.route('https://api.github.com/**', fakeGitHub)
  const page = await ctx.newPage()
  page.on('pageerror', e => { failures++; console.log('  ERREUR JS ' + e.message) })
  await page.goto('http://localhost:4183/muscu-app/')
  await page.waitForSelector('#root > div')
  return { ctx, page }
}

;(async () => {
  const browser = await chromium.launch()
  console.log('Téléphone A : premier lancement, dépôt vide')
  const A = await phone(browser)
  await A.page.goto('http://localhost:4183/muscu-app/#parametres')
  await A.page.reload()
  await A.page.fill(T('repo'), 'moi/muscu-data')
  await A.page.fill(T('token'), 'jeton-test')
  await A.page.click('h1')
  await A.page.waitForFunction(() => document.querySelector('[data-testid="sync-text"]')?.textContent.startsWith('Synchronisé'), null, { timeout: 15000 })
  ok(['exercises.json', 'seances.json', 'sessions.json', 'sets.json'].every(p => repo.has(p)), 'dépôt vide → données initiales envoyées (4 fichiers)')
  ok(read('exercises.json').items.length === 38, '38 exercices dans exercises.json')

  console.log('Saisie d\'une série : envoi groupé après 2 s')
  await A.page.click(T('back'))
  await A.page.click('a[href="#muscu"]')
  await A.page.click(T('start-next'))
  await A.page.click(T('exo-Lying Chest Press'))
  await A.page.fill(T('kg'), '62,5')
  await A.page.fill(T('reps'), '8')
  const p0 = puts
  await A.page.click(T('validate'))
  await A.page.waitForTimeout(1000)
  ok(puts === p0, 'rien envoyé avant 2 s (anti-rebond)')
  await A.page.waitForTimeout(2500)
  ok(read('sets.json').items.some(s => s.kg === 62.5 && s.reps === 8), 'série 62,5 × 8 présente dans sets.json')

  console.log('Hors connexion : mise en file puis relance')
  offline = true
  await A.page.click(T('skip'))
  await A.page.waitForTimeout(2300)
  await A.page.fill(T('kg'), '65')
  await A.page.click(T('validate'))
  await A.page.waitForTimeout(3000)
  ok(!read('sets.json').items.some(s => s.kg === 65), 'pas envoyé hors connexion')
  offline = false
  await A.page.evaluate(() => window.dispatchEvent(new Event('online')))
  await A.page.waitForTimeout(8000)
  ok(read('sets.json').items.some(s => s.kg === 65), 'envoyé au retour du réseau')

  console.log('Conflit de sha : la dernière écriture l\'emporte')
  const f = repo.get('seances.json'); repo.set('seances.json', { ...f, sha: 'autre' })
  await A.page.click('a[href="#programme"]')
  await A.page.fill(T('prog-sets') + ' >> nth=0', '5')
  await A.page.waitForTimeout(4000)
  ok(read('seances.json').items[0].items[0].sets === 5, 'seances.json écrasé malgré le sha périmé')

  console.log('Téléphone B : récupération depuis le dépôt')
  const B = await phone(browser)
  await B.page.goto('http://localhost:4183/muscu-app/#parametres')
  await B.page.reload()
  await B.page.fill(T('repo'), 'moi/muscu-data')
  await B.page.fill(T('token'), 'jeton-test')
  await B.page.click('h1')
  await B.page.waitForTimeout(2000)
  await B.page.click(T('back'))
  await B.page.click('a[href="#historique"]')
  const txt = await B.page.textContent('#root')
  ok(txt.includes('62,5×8') && txt.includes('65×8'), 'séries de A visibles sur B')
  ok(read('sets.json').items.filter(x => !x.id.startsWith('old-')).length === 2, 'B n\'a pas écrasé le dépôt avec ses données vides')

  await browser.close(); server.close()
  console.log(failures ? `\n${failures} échec(s)` : '\nTout est passé.')
  process.exit(failures ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
