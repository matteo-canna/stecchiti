// Sesta prova con browser veri (entrare in una partita): QR con la fotocamera, foto, codice, ingresso diretto, sito aperto dal telefono. node test/e2e6.cjs lan | https://indirizzo/
const { chromium, devices } = require('playwright'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { PNG } = require('pngjs');
const mode = process.argv[2] || 'lan', ok = (t) => console.log(`  ok  [${mode.replace(/^https?:\/\//, '')}] ${t}`);

/** Un'immagine in grigi con il QR un po' storto e spostato, come lo vede una fotocamera. */
async function vista(testo, W, H) {
  const { default: qrcode } = await import('../web/vendor/qrcode.mjs'), q = qrcode(0, 'M'); q.addData(testo); q.make(); const n = q.getModuleCount(), k = 5, a = 0.12, cx = W * 0.55, cy = H * 0.48, out = Buffer.alloc(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = ((x - cx) * Math.cos(a) + (y - cy) * Math.sin(a)) / k + n / 2, v = (-(x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)) / k + n / 2, dentro = u > -4 && v > -4 && u < n + 4 && v < n + 4; out[y * W + x] = u >= 0 && v >= 0 && u < n && v < n && q.isDark(Math.floor(v), Math.floor(u)) ? 38 : dentro ? 225 : 110 + ((x * 7 + y * 13) % 30); } return out;
}
async function video(testo, file) { const W = 640, H = 480, y = await vista(testo, W, H), uv = Buffer.alloc((W * H) / 2, 128), f = Buffer.concat([Buffer.from('FRAME\n'), y, uv]); fs.writeFileSync(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`), f, f, f])); }
async function foto(testo, file) { const W = 900, H = 1200, g = await vista(testo, W, H), p = new PNG({ width: W, height: H }); for (let i = 0; i < W * H; i++) { p.data[i * 4] = p.data[i * 4 + 1] = p.data[i * 4 + 2] = g[i]; p.data[i * 4 + 3] = 255; } fs.writeFileSync(file, PNG.sync.write(p)); }

(async () => {
  let base = mode; const closers = [], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stecchiti-')); closers.push(() => fs.rmSync(tmp, { recursive: true }));
  if (mode === 'lan') { const { createServer } = await import('../server.js'); const s = createServer(); await new Promise((r) => s.listen(0, r)); base = `http://localhost:${s.address().port}/`; closers.push(() => { s.closeAllConnections(); s.close(); }); }
  const errors = [], { defaultBrowserType, ...d } = devices['iPhone 13'], one = await chromium.launch(); closers.push(() => one.close());
  const page = async (br, o, name) => { const c = await br.newContext({ locale: 'it-IT', ...o }), p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`)); return p; };
  try {
    const host = await page(one, { viewport: { width: 1280, height: 720 } }, 'schermo'); await host.goto(base); await host.waitForFunction(() => window.__stecchiti?.net.url); const S = (f, a) => host.evaluate(f, a), until = (f, a) => host.waitForFunction(f, a, { timeout: 20000 }), code = await S(() => __stecchiti.net.code), url = `${base}pad.html#${code}`; assert.match(await host.textContent('#indirizzo'), /^Oppure scrivi il codice su\n/);

    const a = await page(one, d, 'Anna'); await a.goto(base); await a.waitForURL(/pad\.html$/); await a.waitForSelector('#p-codice:not([hidden])'); assert.ok(await a.isVisible('#b-inquadra')); ok('sito aperto dal telefono: si va alla pagina per entrare');
    await a.fill('#codice', 'ab'); await a.press('#codice', 'Enter'); assert.match(await a.textContent('#in-nota'), /cinque lettere/); await a.fill('#codice', ''); await a.locator('#codice').pressSequentially(code.toLowerCase()); await a.waitForSelector('#p-crea:not([hidden])'); await a.fill('#nome', 'Anna'); await a.locator('#nome').blur(); await a.click('#b-entra'); await until(() => __stecchiti.match.players.length === 1); ok('codice della stanza: alla quinta lettera si entra');

    await a.waitForSelector('#comandi:not([hidden])'); await a.click('#b-imp'); await a.click('#schede [data-s=altro]'); await a.click('#i-esci'); await a.waitForSelector('#p-codice:not([hidden])'); await until(() => __stecchiti.match.players.length === 0); ok('«Esci dalla partita» libera il posto e torna alla pagina per entrare');
    await a.goto('about:blank'); await a.goto(url); await a.waitForSelector('#comandi:not([hidden])'); await until(() => __stecchiti.match.players[0]?.name === 'Anna'); ok('chi ha già il suo omino entra diretto con il link del QR');

    await video('https://example.com/pad.html#ABCDE', path.join(tmp, 'altro.y4m')); await video(url, path.join(tmp, 'qr.y4m')); await foto(url, path.join(tmp, 'qr.png'));
    const cam = async (file) => { const br = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${path.join(tmp, file)}`] }); closers.push(() => br.close()); return page(br, { ...d, permissions: ['camera'] }, file); };
    const [b, c] = await Promise.all([cam('qr.y4m'), cam('altro.y4m')]); await b.goto(base + 'pad.html'); await b.click('#b-inquadra'); await b.waitForSelector('#p-crea:not([hidden])', { timeout: 20000 }); assert.equal(await b.evaluate(() => location.hash), '#' + code); assert.ok(await b.evaluate(() => document.getElementById('scan').srcObject === null)); await b.fill('#nome', 'Bruno'); await b.locator('#nome').blur(); await b.click('#b-entra'); await until(() => __stecchiti.match.players.length === 2); ok('QR inquadrato con la fotocamera: si entra, e la fotocamera si spegne');
    await c.goto(base + 'pad.html'); await c.click('#b-inquadra'); await c.waitForSelector('text=/non è di una partita/'); if (process.env.FOTO) await c.screenshot({ path: process.env.FOTO }); await c.click('#sc-no'); await c.waitForSelector('#p-codice:not([hidden])'); assert.equal(new URL(c.url()).origin, new URL(base).origin); ok('un QR che non c’entra viene rifiutato');

    const e = await page(one, d, 'Elena'); await e.addInitScript(() => { Object.defineProperty(navigator, 'mediaDevices', { value: undefined }); }); await e.goto(base + 'pad.html'); const scelta = e.waitForEvent('filechooser'); await e.click('#b-inquadra'); await (await scelta).setFiles(path.join(tmp, 'qr.png')); await e.waitForSelector('#p-crea:not([hidden])'); ok('senza fotocamera nella pagina basta una foto al QR');

    const s = await page(one, d, 'telefono schermo'); await s.goto(base + 'pad.html'); await s.click('a.schermo'); await s.waitForFunction(() => window.__stecchiti?.net.url); ok('volendo il telefono fa da schermo');
    const v = await page(one, d, 'vecchia'); await v.addInitScript(() => { if (!sessionStorage.v) { sessionStorage.v = 1; localStorage.setItem('stecchiti.ultimo', JSON.stringify({ c: 'ZZZZZ', t: Date.now() })); } }); await v.goto(base + 'pad.html'); await v.waitForSelector('text=/ultima partita è finita/', { timeout: 25000 }); assert.ok(await v.isVisible('#b-inquadra')); ok('ultima partita finita: niente errore, si può entrare in una nuova');
    assert.deepEqual(errors, []); ok('nessun errore JavaScript');
  } finally { for (const f of closers.reverse()) await f(); }
  process.exit(0);
})().catch((e) => { console.error(`  FALLITO [${mode}]`, e.message.slice(0, 700)); process.exit(1); });
