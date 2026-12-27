'use strict';
/* Editor: Pflichtfelder, Grenzen, Listen, Vorschau, Schutz vor Datenverlust. */
const { test, expect } = require('./hilfe/basis');
const { IDS, TYPES } = require('./hilfe/register');
const title = p => p.locator('form > [data-k=title] input'), saveBtn = p => p.getByRole('button', { name: 'Übung speichern' }), field = (p, path) => { let l = p.locator('section.content'); for (const k of path) l = typeof k === 'number' ? l.locator(':scope > .list > .entry, :scope > div > .entry').nth(k) : l.locator(`[data-k="${k}"]`).first(); return l; };
/** Öffnet eine gespeicherte Übung mit den geänderten Beispieldaten im Editor. */
const open = async (p, type, change) => { const id = await p.evaluate(async ([t, f]) => { const id = uid(), a = clone(slim(findApp('beispiel-' + t))); (0, eval)('(' + f + ')')(a.data); await Store.put('apps', id, { ...a, id, created: 1, updated: 1 }); return id; }, [type, (change || (() => { })).toString()]); await p.go('#/bearbeiten/' + id); return id; };
/** Alle Zahlenfelder mit ihren Grenzen, auch in verschachtelten Listen. */
const nums = (fs, at = []) => fs.flatMap(f => f.type === 'num' ? [[...at, f]] : f.fields ? nums(f.fields, [...at, f]) : []);

test('Leere Übung lässt sich bei keinem Werkzeug speichern, die Meldung nennt den Titel', async ({ app: p }) => {
  test.setTimeout(120_000); for (const id of IDS) { await p.go('#/neu/' + id); await saveBtn(p).click(); await expect(p.getByRole('alert'), id).toContainText('Titel'); await expect(title(p), id).toBeFocused(); expect(await p.evaluate(() => Object.keys(Store.apps).length)).toBe(0); await p.evaluate(() => { dirty = false; }); }
});
test('Regression: Zahlen außerhalb der Grenzen werden im Editor abgelehnt, für jedes Werkzeug mit Zahlenfeld', async ({ app: p }) => {
  let n = 0; for (const id of IDS) for (const at of nums(TYPES[id].fields)) { const f = at.at(-1); if (f.lo == null) continue; n++; await open(p, id); const path = at.flatMap((x, i) => i < at.length - 1 ? [x.k, 0] : [x.k]), inp = field(p, path).locator('input');
    for (const v of [f.lo - 1, f.hi != null && f.hi + 1].filter(v => v !== false)) { await inp.fill(String(v)); await saveBtn(p).click(); await expect(field(p, path).locator('.fielderr'), `${id}.${f.k} = ${v}`).toBeVisible(); await expect(inp).toHaveAttribute('aria-invalid', 'true'); } await p.evaluate(() => { dirty = false; }); }
  expect(n).toBeGreaterThan(20);
});
for (const [name, type, change, msg] of [
  ['Wert neben der Zahlenachse', 'timeline', d => { d.items[0].v = d.max + 50; }, 'liegt nicht auf der Achse'],
  ['Achse ohne Ende', 'timeline', d => { d.max = null; }, 'Trage bei „Ende der Achse“'],
  ['Ende vor dem Anfang', 'timeline', d => { d.max = d.min - 1; }, 'Ende muss größer sein'],
  ['Regler ohne Ende', 'estimate', d => { d.items[0].max = null; }, 'Regler bis'],
  ['Antwort nur aus |', 'typequiz', d => { d.items[0].a = '|'; }, 'mindestens eine Antwort'],
  ['Karte nur aus |', 'cards', d => { d.items[0].a = ' | '; }, 'mindestens eine Antwort'],
  ['Lücke nur aus |', 'cloze', d => { d.text = 'Der [|] bellt.'; }, 'In jeder Lücke'],
  ['Tabellenlücke nur aus |', 'filltable', d => { d.table[1][1] = '[|]'; }, 'In jeder Lücke'],
  ['Diktat nur aus Satzzeichen', 'dictation', d => { d.items[0].t = '!?'; }, 'mindestens ein Wort'],
  ['Text ohne Wörter', 'fade', d => { d.text = '...'; }, 'mindestens ein Wort'],
  ['Bildadresse ohne https', 'imagemap', d => { d.image = 'bild.png'; }, 'https://'],
  ['Filmadresse ohne https', 'film', d => { d.src = 'film.mp4'; }, 'https://'],
  ['Negative Felderzahl', 'fraction', d => { d.items[0].p = -4; }, 'Felder im Stab'],
  ['Mehr als 300 Einträge', 'flip', d => { d.items = Array.from({ length: 301 }, (_, i) => ({ a: 'v' + i, b: 'r' + i })); }, 'höchstens 300'],
  ['Zu große Tabelle', 'filltable', d => { d.table = Array.from({ length: 61 }, (_, i) => ['a' + i, '[b]']); }, 'höchstens 60 Zeilen'],
  ['Quiz ohne richtige Antwort', 'quiz', d => { d.items[0].answers.forEach(a => a.ok = false); }, 'als richtig'],
  ['Entscheidung ins Leere', 'branch', d => { d.nodes[0].go[0].to = 'Nirgendwo'; }, 'gibt es nicht mehr'],
  ['Doppelte Stationsnamen', 'branch', d => { d.nodes[1].name = d.nodes[0].name; }, 'doppelt'],
  ['Zu wenige Bingo-Aufgaben', 'bingo', d => { d.n = '4'; }, 'mindestens 16'],
  ['Uhrzeit 25:00', 'clock', d => { d.items[0].t = '25:00'; }, '14:30'],
]) test('Nicht spielbar, also nicht speicherbar: ' + name, async ({ app: p }) => { await open(p, type, change); await saveBtn(p).click(); await expect(p.locator('.fielderr').filter({ hasText: msg }).first()).toBeVisible(); await expect(p).toHaveURL(/bearbeiten/); });

test('Regression: Unlesbare Zahl wird gemeldet statt still verworfen', async ({ app: p, browserName }) => {
  await open(p, 'timeline'); await field(p, ['tol']).locator('input').fill(''); await field(p, ['tol']).locator('input').pressSequentially('3-'); test.skip(!await field(p, ['tol']).locator('input').evaluate(e => e.validity.badInput), browserName + ' nimmt das Zeichen nicht an'); await saveBtn(p).click(); await expect(field(p, ['tol']).locator('.fielderr')).toContainText('braucht eine Zahl');
});
test('Dezimalzahlen und negative Zahlen', async ({ app: p }) => { const id = await open(p, 'timeline'); for (const [k, v] of [['min', '-2.5'], ['max', '7.5'], ['step', '0.5'], ['tol', '0.25']]) await field(p, [k]).locator('input').fill(v); const n = await p.evaluate(i => Store.apps[i].data.items.length, id); for (let i = 0; i < n; i++) await field(p, ['items', i, 'v']).locator('input').fill(String(i / 2 - 1.5)); await saveBtn(p).click(); await expect(p).toHaveURL(/#\/app/); expect(await p.evaluate(i => { const d = Store.apps[i].data; return [d.min, d.max, d.step, d.tol, d.items[0].v]; }, id)).toEqual([-2.5, 7.5, .5, .25, -1.5]); await expect(p.locator('.tick small').first()).toHaveText(/-2,5/); });
test('Einträge hinzufügen, sortieren, löschen, der Fokus bleibt in der Liste', async ({ app: p }) => {
  await open(p, 'order', d => { d.items = ['Eins', 'Zwei', 'Drei', 'Vier'].map(a => ({ a })); }); const val = () => p.locator('[data-k=items] .f-item > .row > input').evaluateAll(e => e.map(x => x.value));
  await p.getByRole('button', { name: 'Nr. 3 nach oben' }).click(); expect(await val()).toEqual(['Eins', 'Drei', 'Zwei', 'Vier']); await expect(p.getByRole('button', { name: 'Nr. 2 nach oben' })).toBeFocused();
  await p.getByRole('button', { name: 'Nr. 1 löschen' }).click(); expect(await val()).toEqual(['Drei', 'Zwei', 'Vier']); await expect(p.getByRole('button', { name: 'Nr. 1 löschen' })).toBeFocused(); await p.getByRole('button', { name: 'Karte hinzufügen' }).click(); await expect(field(p, ['items', 3, 'a']).locator('input').first()).toBeFocused(); await p.keyboard.type('Neu 😀'); await saveBtn(p).click(); await expect(p.locator('.sort li')).toHaveCount(4);
});
test('Vorschau folgt den Eingaben und zeigt Mängel', async ({ app: p }) => { await open(p, 'climb'); await field(p, ['items', 0, 'q']).locator('input').first().fill('Ganz neue Frage?'); await expect(p.locator('.preview .q').first()).toHaveText('Ganz neue Frage?'); await field(p, ['items', 0, 'q']).locator('input').first().fill(''); await expect(p.locator('.preview .empty')).toContainText('Fülle das Feld'); });
test('Vorschau verändert weder Texte noch Lernstand', async ({ app: p }) => { const id = await open(p, 'notes'); await p.locator('.preview textarea').first().fill('Nur Vorschau'); expect(await p.evaluate(i => [Notes.keys().length, !!Store.done[i]], id)).toEqual([0, false]); });
test('Verlassen mit ungespeicherten Änderungen fragt nach und behält den Entwurf', async ({ app: p }) => { let asked = 0; p.on('dialog', () => asked++); await open(p, 'quiz'); await title(p).fill('Geändert'); await p.evaluate(() => { location.hash = '#/hilfe'; }); await expect(p.locator('h1')).toHaveText('Hilfe und Datenschutz'); expect(asked).toBe(1); await p.goBack(); await expect(title(p)).toHaveValue('Geändert'); await expect(p.locator('.draft')).toBeVisible(); });
test('Bild hochladen: wird verkleinert, falsche Dateien werden abgelehnt', async ({ app: p }) => {
  await p.go('#/neu/jigsaw'); const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 3000; c.height = 1500; c.getContext('2d').fillRect(0, 0, 3000, 1500); return c.toDataURL('image/png').split(',')[1]; }), inp = field(p, ['image']).locator('input[type=file]');
  await inp.setInputFiles({ name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('x') }); await expect(p.locator('#toast')).toContainText('keine Bilddatei'); await inp.setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('kaputt') }); await expect(p.locator('#toast')).toContainText('Bildformat');
  await inp.setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }); await expect.poll(() => field(p, ['image']).locator('img.thumb').evaluate(e => e.naturalWidth)).toBe(1400);
});
test('Ton und Video: Töne, Datei, falscher Typ', async ({ app: p }) => {
  await p.go('#/neu/dictation'); const f = field(p, ['items', 0, 'src']); await f.locator('input[type=file]').setInputFiles({ name: 'v.mp4', mimeType: 'video/mp4', buffer: Buffer.from('x') }); await expect(p.locator('#toast')).toContainText('passt hier nicht'); await f.locator('input[type=file]').setInputFiles({ name: 't.wav', mimeType: 'audio/wav', buffer: Buffer.from('x') }); await expect(f.locator('input[type=text]')).toHaveValue('Eigene Datei');
});
test('Fertige Medien im Inhaltsfeld: Bild, Ton, YouTube und Vorlesen', async ({ app: p }) => {
  await open(p, 'flip', d => { d.items = [{ a: { t: 'Hund', aud: 'tones: C4 E4', vid: 'https://youtu.be/abcdefghijk', say: 'en-GB' }, b: 'dog' }]; }); await expect(field(p, ['items', 0, 'a']).locator('.has')).toHaveText('Ton, Video, Vorlesen'); await saveBtn(p).click(); const c = p.locator('.fcard .plain'); await expect(c.getByRole('button', { name: 'Ton abspielen' })).toBeVisible(); await expect(c.getByRole('button', { name: 'Video von YouTube laden' })).toBeVisible(); await expect(p.locator('iframe'), 'YouTube lädt erst nach Klick').toHaveCount(0);
});
for (const [type, make, sel] of [['crossword', n => ({ items: Array.from({ length: n }, (_, i) => ({ w: 'WORT' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26] + 'EISENBAHN'.slice(i % 5) + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(i / 26)], q: 'Hinweis ' + i })) }), '.cell'], ['search', n => ({ diag: true, items: Array.from({ length: n }, (_, i) => ({ w: 'SUCH' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26] + 'ABCDEFGHIJ'[Math.floor(i / 26)], q: '' })) }), '.ws button'], ['pairs', n => ({ pairs: Array.from({ length: n }, (_, i) => ({ a: 'links ' + i, b: 'rechts ' + i })), extra: [] }), '.card'], ['quiz', n => ({ shuffle: true, items: Array.from({ length: n }, (_, i) => ({ q: 'Frage ' + i + ' lang '.repeat(60), answers: [{ a: 'ja', ok: true }, { a: 'nein', ok: false }] })) }), '.choice'], ['wall', n => ({ items: Array.from({ length: n }, (_, i) => ({ t: 'Karte ' + i, text: 'Text '.repeat(80), tags: '' })) }), '.info']])
  test(`Umfangreiche Daten: ${TYPES[type].name} mit 100 Einträgen startet zügig`, async ({ app: p }) => { const id = await p.store(type, { data: make(100) }), ms = await p.evaluate(async h => { const t = performance.now(); location.hash = h; await new Promise(ok => addEventListener('hashchange', ok, { once: true })); return performance.now() - t; }, '#/app/' + id); await expect(p.locator('.stage ' + sel).first()).toBeVisible(); expect(ms).toBeLessThan(6000); });
