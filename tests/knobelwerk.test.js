'use strict';
/* Prüft die App in einem echten Browser. Start: npm ci && npx playwright install chromium && npm test */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let server, browser, base;

before(async () => {
  server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.join(ROOT, name === '/' ? 'index.html' : name);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file));
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

/** Eigener Kontext je Test, also auch eigener Speicher. */
async function open(t, viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true }); t.after(() => context.close());
  const page = await context.newPage(); page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message)); page.on('console', m => m.type() === 'error' && page.errors.push(m.text()));
  page.on('dialog', d => d.accept());
  await page.goto(base); await page.waitForSelector('h1'); return page;
}
/** Wechselt die Seite und wartet, bis der Router fertig ist. */
async function go(page, hash) {
  await page.evaluate(async h => { if (location.hash !== h) { const changed = new Promise(ok => addEventListener('hashchange', ok, { once: true })); location.hash = h; await changed; } while (leave === null) await new Promise(ok => setTimeout(ok, 5)); await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))); }, hash);
}
/** Speichert ein Beispiel als eigene Übung und öffnet sie. */
async function saveCopy(page, sample, change = {}) {
  const id = await page.evaluate(async ([s, c]) => { const id = uid(); await Store.put('apps', id, { ...clone(slim(findApp(s))), ...c, id, created: 1, updated: 1 }); return id; }, [sample, change]);
  await go(page, '#/app/' + id); return id;
}
const texts = page => page.evaluate(() => Notes.all());

for (const [name, width, height] of [['Desktop', 1280, 900], ['iPad', 820, 1180], ['Smartphone', 390, 844]])
  test(`Alle Beispiele laden ohne Fehler und ohne Überbreite: ${name}`, async t => {
    const page = await open(t, { width, height }), ids = await page.evaluate(() => SAMPLES.map(s => s.id)), bad = [];
    assert.deepEqual(await page.evaluate(() => Object.keys(TYPES).filter(k => !findApp('beispiel-' + k))), [], 'Werkzeuge ohne Beispiel');
    for (const id of ids) {
      page.errors.length = 0; await go(page, '#/app/' + id);
      const r = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, empty: !document.querySelector('.stage')?.children.length, broken: /Diese Übung ist unvollständig/.test(document.querySelector('.stage')?.textContent) }));
      if (r.over > 0 || r.empty || r.broken || page.errors.length) bad.push({ id, ...r, errors: [...page.errors] });
    }
    assert.deepEqual(bad, []);
  });

test('Der Editor öffnet sich für jedes Werkzeug', async t => {
  const page = await open(t);
  for (const id of await page.evaluate(() => Object.keys(TYPES))) {
    await go(page, '#/neu/' + id); assert.ok(await page.$('form.editor'), id); await page.click('text=Übung speichern');
    assert.deepEqual(await page.evaluate(() => { const l = document.querySelectorAll('.fielderr').length; return l > 0 && document.activeElement.getAttribute('aria-invalid') === 'true'; }), true, id + ': Fehler am Feld');
  }
  assert.deepEqual(page.errors, []);
});

test('Teilen-Links erhalten den Inhalt', async t => {
  const page = await open(t);
  assert.deepEqual(await page.evaluate(async () => { const bad = []; for (const a of SAMPLES) if (JSON.stringify(checkApp(await unpack(await pack(slim(a))))) !== JSON.stringify(checkApp(clone(slim(a))))) bad.push(a.id); return bad; }), []);
});

test('Zahlen werden wie im Deutschen verglichen', async t => {
  const page = await open(t);
  for (const [input, solution, want] of [
    ['1000', '1.000', true], ['1.000', '1000', true], ['1 000', '1000', true], ['1', '1.000', false], ['1,000', '1.000', false],
    ['1.234.567', '1234567', true], ['1.234,5', '1234,50', true], ['−1.000', '-1000', true], ['1.0000', '1', true],
    ['2,50', '2.5', true], ['0.125', '0,125', true], ['0125', '0.125', false], ['12', '13', false], ['Strom', 'Fluss|Strom', true],
  ]) assert.equal(await page.evaluate(([a, b]) => matches(a, b), [input, solution]), want, `Eingabe ${input}, Lösung ${solution}`);
});

test('Geteilte Übungen mit gleichem Titel haben getrennte Texte', async t => {
  const page = await open(t);
  const [a, b] = await page.evaluate(async () => { const x = clone(slim(findApp('beispiel-essay'))); return [await pack({ ...x, task: 'A' }), await pack({ ...x, task: 'B' })]; });
  await go(page, '#/t/' + a); await page.fill('.stage textarea', 'Text zu A');
  await go(page, '#/t/' + b); assert.equal(await page.inputValue('.stage textarea'), '');
  await go(page, '#/t/' + a); assert.equal(await page.inputValue('.stage textarea'), 'Text zu A');
});

test('Geteilte Sammlungen trennen Texte und Lernstand bei gleichem Titel', async t => {
  const page = await open(t);
  const code = await page.evaluate(() => { const x = clone(slim(findApp('beispiel-essay'))); return pack({ c: { title: 'S', desc: '' }, a: [{ ...x, task: 'A' }, { ...x, task: 'B' }] }); });
  await go(page, `#/t/${code}/0`); await page.fill('.stage textarea', 'Text zu A');
  await page.evaluate(async () => { await Store.put('done', Notes.keys()[0], 1); });
  await go(page, `#/t/${code}/1`); assert.equal(await page.inputValue('.stage textarea'), ''); assert.equal(await page.locator('.path .done').count(), 1);
});

test('Löschen entfernt auch Texte und Lernstand, eingebettete eingeschlossen', async t => {
  const page = await open(t);
  const data = await page.evaluate(() => ({ items: [{ t: 'Folie', text: '', m: '', app: clone(slim(findApp('beispiel-essay'))) }] }));
  await go(page, '#/app/beispiel-essay'); await page.fill('.stage textarea', 'bleibt');
  const id = await saveCopy(page, 'beispiel-slides', { data }); await page.fill('.stage .player textarea', 'geheim');
  await page.evaluate(id => Store.put('done', id, 1), id);
  assert.ok(Object.keys(await texts(page)).some(k => k.startsWith(id + '/')));
  await go(page, '#/meine'); await page.click('.own button:has-text("Löschen")'); await page.waitForSelector('text=Hier erscheinen deine eigenen Übungen');
  assert.deepEqual(Object.values(await texts(page)), [{ text: 'bleibt' }]);
  assert.equal(await page.evaluate(id => Store.done[id], id), undefined);
});

test('Sicherung überträgt Texte auf ein anderes Gerät', async t => {
  const page = await open(t); await saveCopy(page, 'beispiel-essay', { title: 'Mein Aufsatz' }); await page.fill('.stage textarea', 'Mein Text');
  await go(page, '#/app/beispiel-essay'); await page.fill('.stage textarea', 'Text im Beispiel');
  await go(page, '#/meine'); const [file] = await Promise.all([page.waitForEvent('download'), page.click('text=Sicherung speichern')]), backup = await file.path();
  const other = await open(t); await go(other, '#/app/beispiel-essay'); await other.fill('.stage textarea', 'schon da');
  await go(other, '#/meine'); await other.setInputFiles('input[type=file]', { name: 'sicherung.json', mimeType: 'application/json', buffer: fs.readFileSync(backup) });
  await other.click('.own a.app-row'); await other.waitForSelector('.stage textarea');
  assert.equal(await other.inputValue('.stage textarea'), 'Mein Text');
  await go(other, '#/app/beispiel-essay'); assert.equal(await other.inputValue('.stage textarea'), 'schon da');
});

test('Speichern fordert dauerhaften Speicher an', async t => {
  const page = await open(t); await page.evaluate(() => { window.asked = 0; navigator.storage.persisted = async () => false; navigator.storage.persist = async () => { asked++; return false; }; });
  await saveCopy(page, 'beispiel-quiz'); await saveCopy(page, 'beispiel-quiz'); assert.equal(await page.evaluate(() => asked), 1);
  await go(page, '#/meine'); await page.waitForSelector('text=Zum Home-Bildschirm');
});

test('Paare: Nach dem Antippen sind die anderen Karten das Ziel, nicht der Vorrat', async t => {
  const page = await open(t); await go(page, '#/app/beispiel-pairs'); const n = await page.locator('.pool .card').count();
  await page.locator('.pool .card').first().click();
  assert.equal(await page.locator('.card.target').count(), n - 1); assert.equal(await page.locator('.pool.target').count(), 0);
  assert.equal(await page.locator('.card.target').first().evaluate(e => getComputedStyle(e).borderTopColor), 'rgb(37, 99, 184)', 'Ziele sind sichtbar markiert');
  await page.locator('.card.target').first().click(); await page.locator('.pair .card').first().click();
  assert.equal(await page.locator('.pool.target').count(), 1, 'Eine verbundene Karte darf zurück in den Vorrat');
});

test('Das Ergebnis nennt Markierungen nur, wenn es welche gibt', async t => {
  const page = await open(t); await go(page, '#/app/beispiel-pairs'); await page.click('text=Lösung prüfen');
  assert.match(await page.innerText('.result'), /0 von 6 richtig\. 6 Stellen sind noch offen\./);
  await go(page, '#/app/beispiel-cards'); await page.locator('.stage .in').first().fill('xx'); await page.click('text=Lösung prüfen');
  assert.match(await page.innerText('.result'), /Eine Stelle ist falsch und markiert, \d+ sind noch offen\./);
  assert.equal(await page.locator('.stage .in.bad').count(), 1); assert.equal(await page.locator('.stage [aria-invalid=true]').count(), 1);
});

test('Richtig und falsch stehen auch als Text da', async t => {
  const page = await open(t); await go(page, '#/app/beispiel-order'); await page.click('text=Lösung prüfen');
  await page.waitForFunction(() => document.querySelectorAll('.sort .card>.verdict').length === document.querySelectorAll('.sort li').length);
  assert.match(await page.locator('.sort').textContent(), /falsch/);
  await go(page, '#/app/beispiel-quiz'); await page.locator('.choice').first().click(); await page.click('text=Antwort prüfen');
  await page.waitForSelector('.choice.ok>.verdict'); assert.match(await page.locator('.choice.ok').first().textContent(), /richtig$/);
});

test('Die Eingabetaste speichert im Editor nicht', async t => {
  const page = await open(t); await go(page, '#/neu/quiz'); await page.fill('[data-k=title] input', 'Titel'); await page.press('[data-k=title] input', 'Enter');
  assert.equal(await page.evaluate(() => document.activeElement.closest('[data-k]').dataset.k), 'task');
  await go(page, '#/neu/pairs'); await page.locator('.entry input').first().fill('a'); await page.locator('.entry input').first().press('Enter');
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('.entry .in[type=text]')].filter(x => x.offsetParent).indexOf(document.activeElement)), 1);
  assert.equal(await page.evaluate(() => Object.keys(Store.apps).length), 0);
});

test('Ein Entwurf übersteht das Neuladen, Speichern und Verwerfen räumen ihn weg', async t => {
  const page = await open(t); await go(page, '#/neu/pairs'); await page.fill('[data-k=title] input', 'Mein Entwurf');
  await page.waitForFunction(() => Drafts.all['neu/pairs']); await page.reload(); await page.waitForSelector('.draft');
  assert.equal(await page.inputValue('[data-k=title] input'), 'Mein Entwurf');
  await page.click('text=Entwurf verwerfen'); await page.waitForSelector('.draft', { state: 'detached' }); assert.equal(await page.inputValue('[data-k=title] input'), '');
  await page.fill('[data-k=title] input', 'Tiere'); const f = page.locator('.entry .in[type=text]:visible');
  for (let i = 0; i < 4; i++) await f.nth(i).fill('k' + i);
  await page.click('text=Übung speichern'); await page.waitForSelector('.player h1'); await page.reload(); await page.waitForSelector('.player h1');
  await go(page, '#/neu/pairs'); assert.equal(await page.locator('.draft').count(), 0); assert.equal(await page.inputValue('[data-k=title] input'), '');
});

test('Fehler stehen am Feld, mit der Nummer aus dem Editor', async t => {
  const page = await open(t); await go(page, '#/neu/pairs'); await page.locator('.entry').nth(1).locator('.in[type=text]:visible').first().fill('nur links');
  await page.click('text=Übung speichern');
  assert.match(await page.innerText('.savebar'), /3 Angaben fehlen oder passen noch nicht\. Als Erstes: Gib der Übung einen Titel\./);
  assert.equal(await page.evaluate(() => document.activeElement.closest('[data-k]').dataset.k), 'title');
  assert.match(await page.locator('.entry').nth(1).innerText(), /Fülle das Feld „Karte 2“ aus/);
  await page.fill('[data-k=title] input', 'T'); await page.locator('.entry').nth(0).locator('.in[type=text]:visible').first().fill('a'); await page.locator('.entry').nth(0).locator('.in[type=text]:visible').nth(1).fill('b');
  await page.click('text=Übung speichern'); assert.match(await page.innerText('.savebar'), /Paare, Nr\. 2: Fülle das Feld „Karte 2“ aus\./);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-invalid')), 'true');
});

test('Die Werkzeugsuche kennt die Begriffe von Lehrkräften', async t => {
  const page = await open(t); assert.deepEqual(await page.evaluate(() => Object.keys(KEYWORDS).filter(k => !TYPES[k])), []); assert.deepEqual(await page.evaluate(() => STARTERS.filter(k => !TYPES[k])), []);
  await go(page, '#/neu');
  for (const [q, name] of [['Vokabeln', 'Lernkarten'], ['Memory', 'Memo'], ['Karteikarten', 'Lernkarten'], ['Zuordnung', 'Paare verbinden'], ['Zeitstrahl', 'Zahlenstrahl']]) {
    await page.fill('.toolsearch', q); assert.ok((await page.locator('.tool:visible strong').allInnerTexts()).includes(name), q);
  }
  await page.fill('.toolsearch', ''); assert.equal(await page.locator('.jump:visible').count(), 1);
});

test('Ein geteilter Link zeigt nur die Übung, Lehrkräfte finden ihre Knöpfe zugeklappt', async t => {
  const page = await open(t); const code = await page.evaluate(() => pack(slim(findApp('beispiel-groups')))); await go(page, '#/t/' + code);
  assert.equal(await page.locator('header nav').count(), 0); assert.equal(await page.locator('text=Als Vorlage verwenden').isVisible(), false);
  await page.click('text=Für Lehrkräfte'); await page.click('text=Als Vorlage verwenden'); await page.waitForSelector('form.editor'); assert.equal(await page.locator('header nav').count(), 1);
});

test('Manifest und Symbole sind vorhanden', () => {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8')), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const i of [...m.icons.map(x => x.src), 'icons/icon-180.png']) assert.ok(fs.existsSync(path.join(ROOT, i)), i);
  assert.match(html, /rel="manifest"/); assert.match(html, /rel="apple-touch-icon"/);
});
