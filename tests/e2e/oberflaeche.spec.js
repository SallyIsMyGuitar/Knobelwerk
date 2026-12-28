'use strict';
/* Bedienung rund um die Übungen: Suche, Rückgängig, Abschluss einer Übung, Bewegung */
const { test, expect } = require('./hilfe/basis');

test('Suche und Filter bleiben nach „Zurück“ erhalten und lassen sich zurücksetzen', async ({ app: p }) => {
  await p.go('#/entdecken'); const q = p.locator('main input[type=search]'); await q.fill('Klasse 6 Biologie'); const n = await p.locator('.app-row').count(); expect(n).toBeGreaterThan(0);
  await p.hit(p.locator('.app-row').first()); await expect(p.locator('.player')).toBeVisible(); await p.goBack(); await expect(q).toHaveValue('Klasse 6 Biologie'); await expect(p.locator('.app-row')).toHaveCount(n);
  await q.fill('gibt es nicht'); await p.hit(p.getByRole('button', { name: 'Filter zurücksetzen' })); await expect(q).toHaveValue(''); expect(await p.locator('.app-row').count()).toBeGreaterThan(90); expect(await p.evaluate(() => location.hash)).toBe('#/entdecken');
});
test('Gelöschter Eintrag im Editor lässt sich zurückholen, an derselben Stelle', async ({ app: p }) => {
  const id = await p.store('order'); await p.go('#/bearbeiten/' + id); const f = p.locator('.entry input'), before = await f.evaluateAll(e => e.map(x => x.value));
  await p.hit(p.getByRole('button', { name: 'Nr. 2 löschen' })); await expect(p.locator('.entry')).toHaveCount(before.length - 1); await p.hit(p.getByRole('button', { name: 'Rückgängig' }));
  expect(await f.evaluateAll(e => e.map(x => x.value))).toEqual(before);
});
test('Gelöste Übung bietet „Noch einmal üben“ an, eine Änderung macht „Lösung prüfen“ wieder zum Hauptknopf', async ({ app: p }) => {
  await p.go('#/app/beispiel-pairs'); const pairs = await p.evaluate(() => findApp('beispiel-pairs').data.pairs.map(x => [itemText(x.a), itemText(x.b)]));
  for (const pair of pairs) for (const t of pair) await p.hit(p.locator('.pool .card').getByText(t, { exact: true }));
  await p.hit(p.getByRole('button', { name: 'Lösung prüfen' })); await expect(p.locator('.player')).toHaveClass(/solved/); await expect(p.getByRole('button', { name: 'Paar trennen' }).first()).toBeHidden();
  const [a, b] = [p.locator('.pair .card').first(), p.locator('.pool .card').first()]; await p.hit(a); await p.hit(b); await expect(p.locator('.player')).not.toHaveClass(/solved/);
  await p.hit(p.getByRole('button', { name: 'Neu starten' })); await expect(p.locator('.pair')).toHaveCount(0);
});
test('Stäbchen der Startseite: hinlegen, zurücknehmen, Zehn legen', async ({ app: p }) => {
  const pool = n => p.locator(`.rods [data-rod="${n}"]`), slot = p.locator('.slot .rod'); await p.hit(pool(7)); await expect(slot).toHaveCount(1); await p.hit(slot.first()); await expect(slot).toHaveCount(0);
  await p.hit(pool(7)); await p.hit(pool(3)); await expect(p.locator('.say')).toContainText('7 + 3 = 10'); await p.hit(p.getByRole('button', { name: 'Noch eine Zehn legen' })); await expect(slot).toHaveCount(0);
});
test('Weniger Bewegung: Karten springen direkt an ihren Platz', async ({ app: p }) => {
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.go('#/app/beispiel-groups'); await p.hit(p.locator('.dock .card').first()); await p.locator('.zone').first().dispatchEvent('click');
  await expect(p.locator('.zone .card')).toHaveCount(1); expect(await p.evaluate(() => document.getAnimations().filter(a => a.effect.getKeyframes().some(k => k.transform && k.transform !== 'none')).length)).toBe(0);
});
test('Handy: Der Vorrat bleibt beim Sortieren in Reichweite', async ({ app: p }, info) => {
  test.skip(info.project.name !== 'chromium', 'Eine Breite in einem Browser genügt'); await p.setViewportSize({ width: 390, height: 664 }); await p.go('#/app/beispiel-groups'); await expect(p.locator('.dock')).toBeInViewport({ ratio: .9 });
});
test('Regression: Schnelles Eintragen auf dem Zahlenstrahl geht nicht daneben, weil eine Karte noch gleitet', async ({ app: p }) => {
  await p.go('#/app/beispiel-timeline'); await p.hit(p.locator('.dock .card').first());
  const grown = await p.evaluate(() => { document.querySelector('.axis').click(); const s = document.querySelector('.stage .scroll'); return s.scrollHeight - s.clientHeight; }); expect(grown).toBe(0); await expect(p.locator('.stem .card')).toHaveCount(1);
});
test('Versionsnummer steht unten auf der Seite, lokal als „Entwicklung“, bei geteilten Übungen gar nicht', async ({ app: p }) => {
  await p.go('#/'); await expect(p.locator('#foot .version')).toHaveText('Version Entwicklung');
  await p.route(u => u.pathname === '/', async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('name="version" content=""', 'name="version" content="2026.12.28-a"') }); });
  await p.reload(); await expect(p.locator('#foot .version')).toHaveText('Version 2026.12.28-a');
  await p.evaluate(() => chrome('/', true)); await expect(p.locator('#foot .version')).toHaveCount(0);
});
