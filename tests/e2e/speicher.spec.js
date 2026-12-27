'use strict';
/* IndexedDB, localStorage, Sicherung, Import und beschädigte Daten. Jeder Test hat ein eigenes, leeres Browserprofil. */
const fs = require('node:fs'), path = require('node:path');
const { test, expect } = require('./hilfe/basis');
const { ROOT } = require('./hilfe/register');
const ALT = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'alte-links.json'), 'utf8'));
const counts = p => p.evaluate(() => [Object.keys(Store.apps).length, Object.keys(Store.cols).length]);
async function read(p, data, msg) { await p.locator('input[type=file][accept*=json]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)) }); await expect(p.locator('#toast')).toHaveText(msg); }
async function save(p) { const [f] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Sicherung speichern' }).click()]); return JSON.parse(fs.readFileSync(await f.path(), 'utf8')); }

test('Sicherung und Wiederherstellung mit Übungen, Sammlungen, Texten und Lernstand', async ({ app: p, browser, baseURL }) => {
  const id = await p.store('notes', { title: 'Mitschrift Ä' }); await p.evaluate(async i => { Notes.set(i, { cue: 'Text Ü' }); await Store.put('done', i, 5); await Store.put('done', 'beispiel-quiz', 7); await Store.put('cols', 'c1', { id: 'c1', title: 'Samml', desc: '', apps: [i, 'beispiel-quiz'] }); }, id);
  await p.go('#/meine'); const file = await save(p); const ctx = await browser.newContext({ baseURL }), q = await ctx.newPage(); await q.goto('./#/meine'); await q.waitForSelector('h1'); await read(q, file, '1 Übung und 1 Sammlung eingelesen');
  const r = await q.evaluate(() => { const [a] = Object.values(Store.apps), [c] = Object.values(Store.cols); return { title: a.title, note: Notes.get(a.id).cue, done: Store.done[a.id], sample: Store.done['beispiel-quiz'], col: c.apps[0] === a.id && c.apps[1] }; });
  expect(r).toEqual({ title: 'Mitschrift Ä', note: 'Text Ü', done: 5, sample: 7, col: 'beispiel-quiz' }); await ctx.close();
});
test('Regression: Dieselbe Sicherung zweimal einlesen verdoppelt nichts', async ({ app: p }) => {
  await p.go('#/meine'); await read(p, ALT.sicherung, '3 Übungen und 1 Sammlung eingelesen'); expect(await counts(p)).toEqual([3, 1]); await read(p, ALT.sicherung, 'Alles aus dieser Datei ist schon vorhanden.'); expect(await counts(p)).toEqual([3, 1]);
  expect(await p.evaluate(() => Notes.get('beispiel-notes').cue)).toBe('Alter Text'); expect(await p.evaluate(() => Object.values(Store.cols)[0].apps.map(i => findApp(i).type))).toEqual(['quiz', 'cloze', 'memo']);
});
test('Zwei gleiche Übungen in einer Datei bleiben zwei', async ({ app: p }) => { const a = ALT.sicherung.apps[0]; await p.go('#/meine'); await read(p, { apps: [a, { ...a, id: 'zwei' }] }, '2 Übungen eingelesen'); });
test('Regression: Beschädigte und unvollständige Dateien', async ({ app: p }) => {
  await p.go('#/meine'); for (const t of ['kein json', '', 'null', '5', '"x"', '[]', '{"apps":']) await read(p, t, 'Das ist keine Knobelwerk-Datei.');
  await read(p, '{}', 'Die Datei enthält keine lesbaren Übungen.'); await read(p, { apps: null, cols: 'x', texts: [1], done: 3 }, 'Die Datei enthält keine lesbaren Übungen.');
  await read(p, { apps: [ALT.sicherung.apps[0], null, 7, { type: 'quiz' }, { type: 'quiz', data: { items: [] } }], cols: [null, 3, { apps: [null, 'alt0', 'constructor'] }] }, '1 Übung und 1 Sammlung eingelesen, 4 fehlerhaft'); expect(await p.evaluate(() => Object.values(Store.cols)[0].apps.length)).toBe(1);
});
test('Regression: Beschädigte Einträge im Speicher legen die Listen nicht lahm und bleiben erhalten', async ({ app: p }) => {
  await p.store('quiz', { title: 'Gesund' }); await p.evaluate(async () => { for (const [s, k, v] of [['apps', 'k1', null], ['apps', 'k2', { type: 'weg', title: 'x', data: {} }], ['apps', 'k3', { type: 'quiz' }], ['cols', 'k4', { title: 'x' }]]) await new Promise(ok => { const t = Store.db.transaction(s, 'readwrite'); t.objectStore(s).put(v, k); t.oncomplete = ok; }); });
  await p.reload(); await p.waitForSelector('h1'); for (const h of ['#/entdecken', '#/sammlungen', '#/neu', '#/sammlung-neu', '#/meine']) { await p.go(h); await expect(p.locator('h1')).not.toHaveText('Nicht gefunden'); }
  await expect(p.locator('.own')).toHaveCount(1); await expect(p.locator('.warn').filter({ hasText: '4 beschädigte Einträge' })).toBeVisible(); expect(await p.evaluate(() => new Promise(ok => { Store.db.transaction('apps').objectStore('apps').count().onsuccess = e => ok(e.target.result); }))).toBe(4);
});
test('Beschädigte Texte im localStorage stören nicht', async ({ app: p }) => { await p.evaluate(() => { localStorage.setItem('knobelwerk-text-beispiel-notes', '{kaputt'); localStorage.setItem('knobelwerk-text-beispiel-pins', '[]'); }); for (const t of ['notes', 'pins']) { await p.go('#/app/beispiel-' + t); await expect(p.locator('.stage')).not.toContainText('unvollständig'); } });
test('Regression: Voller Browserspeicher wird gemeldet', async ({ app: p }) => { await p.go('#/app/beispiel-notes'); await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('voll', 'QuotaExceededError'); }; }); await p.locator('.stage textarea').first().fill('x'); await expect(p.locator('#toast')).toContainText('Browserspeicher ist voll'); });
test('Regression: Ohne Datenbank bleibt die App benutzbar und verspricht kein Speichern', async ({ page, baseURL }) => {
  await page.addInitScript(() => { IDBFactory.prototype.open = () => { throw new DOMException('gesperrt', 'SecurityError'); }; }); await page.goto('./#/neu/timer'); await page.locator('form > [data-k=title] input').fill('Ohne Speicher'); await page.getByRole('button', { name: 'Übung speichern' }).click(); await expect(page.locator('#toast')).toContainText('speichert nichts dauerhaft'); await expect(page.locator('.player h1')).toHaveText('Ohne Speicher');
});
test('Zwei offene Fenster sehen dieselben Übungen', async ({ app: p, context }) => { const q = await context.newPage(); await q.goto('./'); await q.waitForSelector('h1'); await p.store('quiz', { title: 'Von nebenan' }); await expect.poll(() => q.evaluate(() => Object.values(Store.apps).map(a => a.title))).toEqual(['Von nebenan']); });
test('Einzelne Übung als Datei weitergeben und einlesen', async ({ app: p }) => { const id = await p.store('memo', { title: 'Für dich' }); await p.go('#/app/' + id); await p.hit(p.getByRole('button', { name: 'Teilen' })); const [f] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Als Datei speichern' }).click()]); expect(f.suggestedFilename()).toBe('fuer-dich.json'); const t = fs.readFileSync(await f.path(), 'utf8'); await p.evaluate(i => Store.put('apps', i, undefined), id); await p.go('#/meine'); await read(p, t, '1 Übung eingelesen'); });
test('Start direkt über index.html (file://)', async ({ page }) => { const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.goto('file://' + path.join(ROOT, 'index.html') + '#/app/beispiel-pairs'); await expect(page.locator('.stage .card').first()).toBeVisible(); await page.goto('file://' + path.join(ROOT, 'index.html') + '#/neu'); await expect(page.getByRole('heading', { name: /Alle 95 Werkzeuge/ })).toBeVisible(); expect(errors).toEqual([]); });
