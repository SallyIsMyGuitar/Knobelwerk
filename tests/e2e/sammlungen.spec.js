'use strict';
/* Sammlungen und Teilen-Links, einschließlich der Links aus älteren Fassungen. */
const fs = require('node:fs'), path = require('node:path');
const { test, expect } = require('./hilfe/basis');
const { IDS, TYPES, ROOT, sample } = require('./hilfe/register');
const ALT = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'alte-links.json'), 'utf8'));
const CONTAINER = IDS.filter(i => TYPES[i].container);
const broken = p => p.getByRole('heading', { name: 'Nicht gefunden' });
const packCol = (p, types) => p.evaluate(ts => { const as = ts.map(t => slim(findApp('beispiel-' + t))); return pack({ c: { title: 'Gemischt', desc: 'Test' }, a: as }); }, types);

test('Fünf Werkzeuge bauen Lernwege', () => expect(CONTAINER.sort()).toEqual(['book', 'branch', 'doors', 'map', 'slides']));

for (const id of CONTAINER) test(`Regression: ${TYPES[id].name} [${id}] öffnet sich in einer geteilten Sammlung an jeder Stelle`, async ({ app: p }) => {
  for (const at of [0, 1, 2]) { const types = ['quiz', 'pairs']; types.splice(at, 0, id); const code = await packCol(p, types);
    for (const r of ['t', 'e']) { await p.go(`#/${r}/${code}/${at}`); await expect(broken(p)).toHaveCount(0); await expect(p.locator('.player h1').first()).toHaveText(sample(id).title); await expect(p.locator('.stage').first()).toHaveClass(new RegExp('t-' + id)); } }
});
test('Regression: Alle fünf Lernwege zusammen in einer geteilten und eingebetteten Sammlung, mit Blättern', async ({ app: p }) => {
  const code = await packCol(p, CONTAINER);
  for (const r of ['t', 'e']) { await p.go(`#/${r}/${code}`); for (const [i, id] of CONTAINER.entries()) { await expect(p.locator('.stage').first()).toHaveClass(new RegExp('t-' + id)); if (i < 4) await p.hit(p.getByRole('link', { name: 'Nächste Übung' })); } }
});
test('Lernwege in Lernwegen bleiben verboten', async ({ app: p }) => {
  const r = await p.evaluate(() => { const a = slim(findApp('beispiel-slides')); a.data = { items: [{ t: 'Folie', text: '', m: '', app: slim(findApp('beispiel-book')) }] }; let direct = ''; try { checkApp(slim(findApp('beispiel-book')), true); } catch (e) { direct = e.message; } return { inner: checkApp(a).data.items[0].app, direct }; });
  expect(r.inner).toBeNull(); expect(r.direct).toContain('nicht ineinander');
});

test.describe('Ältere Links', () => {
  test('Links zu allen Werkzeugen aus der ersten Fassung öffnen sich und behalten ihre Kennung', async ({ app: p }) => {
    for (const [type, code] of Object.entries(ALT.links)) { await p.go('#/t/' + code); await expect(broken(p), type).toHaveCount(0); await expect(p.locator('.stage').first(), type).toHaveClass(new RegExp('t-' + type)); expect(await p.evaluate(async c => appKey(checkApp(await unpack(c))), code), type).toBe(ALT.keys[type]); }
  });
  test('Alte Sammlung öffnet sich', async ({ app: p }) => { await p.go('#/t/' + ALT.sammlung + '/4'); await expect(p.locator('.path li')).toHaveCount(5); await expect(p.locator('.stage')).toHaveClass(/t-target/); });
  test('Links mit Werten außerhalb der heutigen Editorgrenzen bleiben spielbar', async ({ app: p }) => {
    const code = await p.evaluate(() => { const a = slim(findApp('beispiel-dice')); a.data = { count: 99, sides: 1, faces: '' }; return pack(a); });
    await p.go('#/t/' + code); await expect(p.locator('.die')).toHaveCount(10);
  });
});

test('Beschädigte, abgeschnittene und fremde Links zeigen eine Meldung', async ({ app: p }) => {
  const code = await packCol(p, ['quiz']);
  for (const c of ['', 'abc', '%%%', code.slice(0, 40), code.slice(0, -6), await p.evaluate(() => pack(null)), await p.evaluate(() => pack({ type: 'gibtsnicht', data: {} })), await p.evaluate(() => pack({ type: 'constructor', data: {} })), await p.evaluate(() => pack({ c: {}, a: 'x' }))]) { await p.go('#/hilfe'); await p.go('#/t/' + c); await expect(broken(p), c.slice(0, 20)).toBeVisible(); }
});
test('Sonderzeichen und lange Texte überstehen den Link', async ({ app: p }) => {
  const text = 'ÄÖÜß „Zitat“ €, 😀 𝛼 e\u0301 <script>alert(1)</script> & " \\ 日本語 العربية '.repeat(90);
  const [code, len] = await p.evaluate(async t => { const a = slim(findApp('beispiel-folds')); a.title = 'Grüße 😀 <b>'; a.task = t; a.data.items = [{ t: 'Größe', text: t, m: '' }]; return [await pack(a), t.length]; }, text);
  await p.go('#/t/' + code); await expect(p.locator('.player h1')).toHaveText('Grüße 😀 <b>'); expect(await p.locator('.p-head p').evaluate(e => e.textContent.length), 'Aufgabe wird nicht abgeschnitten').toBe(len);
});
test('Teilen-Dialog liefert funktionierenden Link, Einbettung und lesbaren QR-Code', async ({ app: p }) => {
  const id = await p.store('timer', { data: { mode: 'down', mins: 5, sound: false } }); await p.go('#/app/' + id); await p.hit(p.getByRole('button', { name: 'Teilen' }));
  const dlg = p.getByRole('dialog', { name: /teilen/ }); await expect(dlg).toBeVisible(); const url = await dlg.locator('textarea').nth(0).inputValue(), html = await dlg.locator('textarea').nth(1).inputValue();
  const { readQr } = require('./hilfe/spielen'); expect(await readQr(dlg.locator('canvas'))).toBe(url); expect(html).toContain(url.replace('#/t/', '#/e/')); expect(html).toMatch(/^<iframe .*title="Zehn Minuten Stillarbeit"><\/iframe>$/);
  await dlg.getByRole('button', { name: 'Fertig' }).click(); await expect(dlg).toHaveCount(0); await p.go('#' + url.split('#')[1]); await expect(p.locator('.player h1')).toHaveText('Zehn Minuten Stillarbeit');
});
test('Meldungen sind auch über dem offenen Dialog zu sehen', async ({ app: p }) => {
  await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.copied = t; } }, configurable: true }); });
  await p.go('#/app/beispiel-quiz'); await p.hit(p.getByRole('button', { name: 'Teilen' })); await p.getByRole('button', { name: 'Link kopieren' }).click(); await expect(p.locator('dialog #toast.on')).toHaveText('Kopiert'); expect(await p.evaluate(() => window.copied)).toContain('#/t/');
  await p.getByRole('button', { name: 'Fertig' }).click(); await p.evaluate(() => toast('Noch da')); await expect(p.locator('body > #toast.on')).toHaveText('Noch da');
});
test('Eigene Sammlung: anlegen, sortieren, spielen, Lernstand, gelöschte Übung', async ({ app: p }) => {
  const a = await p.store('quiz', { title: 'Meine Eins' }), b = await p.store('pairs', { title: 'Meine Zwei' });
  await p.go('#/sammlung-neu'); await p.getByRole('button', { name: 'Sammlung speichern' }).click(); await expect(p.getByRole('alert')).toContainText('Titel'); await p.getByLabel('Titel', { exact: true }).fill('Meine Sammlung'); await p.getByRole('button', { name: 'Sammlung speichern' }).click(); await expect(p.getByRole('alert')).toContainText('mindestens eine Übung');
  for (const t of ['Meine Eins', 'Meine Zwei']) await p.locator('.pick button').filter({ hasText: t }).click(); await p.getByRole('button', { name: 'Nach oben' }).nth(1).click(); await expect(p.locator('.sort .card')).toHaveText(['Meine Zwei', 'Meine Eins']);
  await p.getByRole('button', { name: 'Sammlung speichern' }).click(); await expect(p.locator('.path li')).toHaveCount(2); await expect(p.locator('.player h1')).toHaveText('Meine Zwei');
  await p.evaluate(async ([a, b]) => { await Store.put('done', b, 1); await Store.put('apps', a, undefined); }, [a, b]); const hash = await p.evaluate(() => location.hash); await p.reload(); await p.waitForSelector('.path'); await expect(p.locator('.path li')).toHaveCount(1); await expect(p.locator('.path .a-done')).toHaveCount(1);
  await p.evaluate(b => Store.put('apps', b, undefined), b); await p.go('#/sammlungen'); await p.go(hash); await expect(p.locator('main')).toContainText('enthält keine Übungen mehr');
});
test('Regression: Seltsame Adressen führen zu „Nicht gefunden“ statt zum Absturz', async ({ app: p }) => {
  for (const h of ['#/app/constructor', '#/app/__proto__', '#/bearbeiten/toString', '#/sammlung/constructor', '#/sammlung-bearbeiten/constructor', '#/neu/constructor', '#/gibtsnicht']) { await p.go(h); await expect(broken(p), h).toBeVisible(); }
  for (const i of ['1.5', '-3', '99', 'x']) { await p.go('#/sammlung/beispiel-sammlung/' + i); await expect(p.locator('.stage'), i).not.toBeEmpty(); }
});
