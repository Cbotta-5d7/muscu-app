// Comparaison visuelle : capture de chaque écran de la maquette et de l'appli (données identiques), en 390 × 844.
// Usage : node tests/visual.cjs <dossier de sortie>   (nécessite `npm run build`)
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path'), http = require('http')
const { PNG } = require('pngjs')
const pixelmatch = require('pixelmatch').default || require('pixelmatch')

const ROOT = path.resolve(__dirname, '..')
const OUT = path.resolve(process.argv[2] || 'visual-out')
fs.mkdirSync(OUT, { recursive: true })
const PAIRS = [
  ['Accueil', 'accueil'], ['Main', 'main'], ['Serie', 'serie'], ['SerieChrono', 'chrono'], ['ReposFini', 'fini'],
  ['SerieInfo', 'info'], ['Resume', 'resume'], ['Programme', 'programme'], ['Parametres', 'parametres'],
  ['Exercices', 'exercices'], ['Historique', 'historique'], ['HistoriqueEdit', 'edit'],
]
const only = process.argv[3] ? process.argv[3].split(',') : null
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' }

function serve() {
  return http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split('?')[0])
    let f
    if (u.startsWith('/muscu-app/')) { f = path.join(ROOT, 'dist', u.slice(11) || 'index.html'); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(ROOT, 'dist/index.html') }
    else if (u === '/maquette/support.js') f = path.join(__dirname, 'dc-support.js')
    else if (u.startsWith('/maquette/')) f = path.join(ROOT, u)
    else if (u.startsWith('/fonts/')) f = path.join(ROOT, 'src/fonts', u.slice(7))
    if (!f || !fs.existsSync(f)) { res.writeHead(404); return res.end() }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' })
    fs.createReadStream(f).pipe(res)
  }).listen(4180)
}

// Même police que Google Fonts (fichiers identiques, servis localement).
const fontCss = fs.readFileSync(path.join(ROOT, 'src/fonts/fonts.css'), 'utf8').replace(/url\(\.\//g, 'url(http://localhost:4180/fonts/')

;(async () => {
  const server = serve()
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, timezoneId: 'Europe/Paris', locale: 'fr-FR', serviceWorkers: 'block' })
  await ctx.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: fontCss }))
  const rows = []
  for (const [file, state] of PAIRS) {
    if (only && !only.includes(state)) continue
    const p1 = await ctx.newPage()
    await p1.goto(`http://localhost:4180/maquette/${file}.dc.html`)
    await p1.waitForSelector('html[data-rendered]')
    await p1.evaluate(() => document.fonts.ready)
    await p1.waitForTimeout(150)
    const a = await p1.screenshot({ clip: { x: 0, y: 0, width: 390, height: 844 } })
    await p1.close()
    const p2 = await ctx.newPage()
    await p2.clock.setFixedTime(new Date('2026-12-10T18:00:00+01:00'))
    await p2.goto(`http://localhost:4180/muscu-app/?fixture=${state}`)
    await p2.waitForSelector('#root > div')
    await p2.evaluate(() => document.fonts.ready)
    await p2.addStyleTag({ content: '*{animation:none!important;transition:none!important}' })
    await p2.waitForTimeout(400)
    const b = await p2.screenshot()
    await p2.close()
    const A = PNG.sync.read(a), B = PNG.sync.read(b)
    const W = 390, H = 844, diff = new PNG({ width: W, height: H })
    const n = pixelmatch(A.data, B.data, diff.data, W, H, { threshold: 0.15 })
    const comp = new PNG({ width: W * 3 + 20, height: H })
    comp.data.fill(255)
    PNG.bitblt(A, comp, 0, 0, W, H, 0, 0); PNG.bitblt(B, comp, 0, 0, W, H, W + 10, 0); PNG.bitblt(diff, comp, 0, 0, W, H, 2 * W + 20, 0)
    fs.writeFileSync(path.join(OUT, `${state}.png`), PNG.sync.write(comp))
    rows.push(`${state.padEnd(12)} ${((n / (W * H)) * 100).toFixed(2)} % de pixels différents`)
  }
  console.log(rows.join('\n'))
  await browser.close(); server.close()
})()
