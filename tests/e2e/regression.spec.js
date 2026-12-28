'use strict';
/* Dauerhafte Tests für Fehler, die in Browser-Tests bestätigt wurden: Datenverlust, geteilte Sammlungen, Brüche, Punkte, Überbreite. */
const { test, expect } = require('./hilfe/basis');
const { IDS } = require('./hilfe/register');
const saveBtn = p => p.getByRole('button', { name: 'Übung speichern' }), checkBtn = p => p.getByRole('button', { name: 'Lösung prüfen' });
const block = (p, k) => p.locator(`section.content [data-k="${k}"]`).first(), entry = (p, k, i) => block(p, k).locator(':scope > .list > .entry, :scope > div > .entry').nth(i);
const table = (rows, cols) => Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => y && x ? `[z${y}s${x}]` : `K${y}-${x}`));
const saved = (p, id) => p.evaluate(i => Store.apps[i].data, id);
const edit = async (p, type, data) => { const id = await p.store(type, { data }); await p.go('#/bearbeiten/' + id); return id; };

test.describe('Nichts wird still abgeschnitten', () => {
  test('Tabelle bis zur Grenze füllen, speichern, neu laden, bearbeiten', async ({ app: p }) => {
    const id = await edit(p, 'filltable', { table: table(59, 19), strict: false }), t = block(p, 'table'), row = t.getByRole('button', { name: 'Zeile hinzufügen' }), col = t.getByRole('button', { name: 'Spalte hinzufügen' });
    await expect(t.locator('.limit')).toHaveCount(0); await row.click(); await expect(row).toBeDisabled(); await expect(t.locator('.limit')).toContainText('Mehr als 60 Zeilen');
    await col.click(); await expect(col).toBeDisabled(); await expect(t.locator('.limit').nth(1)).toContainText('Mehr als 20 Spalten');
    await t.getByLabel('Zeile 59, Spalte 20').fill('[ganz hinten]'); await saveBtn(p).click(); await expect(p).toHaveURL(/#\/app\//); await p.reload(); await p.waitForSelector('.stage table');
    const d = await saved(p, id); expect([d.table.length, d.table[0].length, d.table[59][19], d.table[58][18]]).toEqual([60, 20, '[ganz hinten]', '[z58s18]']);
    await p.go('#/bearbeiten/' + id); await expect(block(p, 'table').getByLabel('Zeile 59, Spalte 20')).toHaveValue('[ganz hinten]');
  });
  test('Zu große Tabelle: Import und Link behalten alles, der Editor speichert erst nach dem Kürzen', async ({ app: p }) => {
    const big = table(63, 22), app = { type: 'filltable', title: 'Groß', task: '', data: { table: big, strict: false } };
    await p.go('#/meine'); await p.locator('input[type=file][accept*=json]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ knobelwerk: 1, apps: [app] })) }); await expect(p.locator('#toast')).toHaveText('1 Übung eingelesen');
    const id = await p.evaluate(() => Object.keys(Store.apps)[0]); expect((await saved(p, id)).table).toEqual(big); expect(await p.evaluate(async a => checkApp(await unpack(await pack(a))).data.table, app)).toEqual(big);
    await p.go('#/bearbeiten/' + id); await saveBtn(p).click(); await expect(block(p, 'table').locator('.fielderr')).toContainText('höchstens 60 Zeilen und 20 Spalten'); expect((await saved(p, id)).table).toEqual(big);
  });
  test('Liste: 300 Einträge bleiben erhalten, dann ist Schluss mit Hinweis', async ({ app: p }) => {
    const id = await edit(p, 'flip', { items: Array.from({ length: 299 }, (_, i) => ({ a: 'v' + i, b: 'r' + i })) }), add = block(p, 'items').locator(':scope > .list > .add');
    await add.click(); for (const [k, v] of [['a', 'letzte'], ['b', 'Karte']]) await entry(p, 'items', 299).locator(`[data-k=${k}] input`).first().fill(v);
    await expect(add).toBeDisabled(); await expect(block(p, 'items').locator('.limit')).toContainText('Mehr als 300 Einträge'); await saveBtn(p).click(); await expect(p).toHaveURL(/#\/app\//); const d = await saved(p, id); expect(d.items.length).toBe(300); expect(d.items[299]).toEqual({ a: 'letzte', b: 'Karte' });
  });
  test('Markierungen: 300 bleiben erhalten, weitere werden mit Hinweis abgelehnt', async ({ app: p }) => {
    const id = await p.store('info'); await p.evaluate(async i => { const a = clone(Store.apps[i]); a.data.points = Array.from({ length: 300 }, (_, k) => ({ x: k % 20 * 5, y: 1 + Math.floor(k / 20) * 5, a: 'P' + k, text: '' })); await Store.put('apps', i, a); }, id);
    await p.go('#/bearbeiten/' + id); await expect(p.getByRole('button', { name: 'Markierung in der Mitte hinzufügen' })).toBeDisabled(); await expect(block(p, 'points').locator('.limit')).toContainText('300');
    await p.locator('.setpoints').evaluate(e => e.dispatchEvent(new MouseEvent('click', { bubbles: true }))); await expect(p.locator('#toast')).toContainText('Mehr als 300 Markierungen'); await saveBtn(p).click(); await expect(p).toHaveURL(/#\/app\//); expect((await saved(p, id)).points.length).toBe(300);
  });
  for (const [name, type, data, msg] of [
    ['Punkt ohne Namen', 'plot', { r: '5', items: [{ l: 'A', x: 1, y: 1 }, { l: '', x: 3, y: 4 }] }, 'Name'], ['Zahl ohne Frage', 'estimate', { items: [{ q: 'Wie hoch?', v: 5, min: 0, max: 10, unit: '' }, { q: '', v: 7, min: 0, max: 100, unit: '' }] }, 'Frage'],
    ['Tondatei ohne Text', 'dictation', { lang: 'de-DE', items: [{ t: 'Hallo du', src: '' }, { t: '', src: 'https://example.org/a.mp3' }] }, 'mindestens ein Wort'],
  ]) test(`Halb ausgefüllter Eintrag wird gemeldet statt weggelassen: ${name}`, async ({ app: p }) => { const id = await edit(p, type, data); await saveBtn(p).click(); await expect(entry(p, 'items', 1).locator('.fielderr').first()).toContainText(msg); await expect(p).toHaveURL(/bearbeiten/); expect((await saved(p, id)).items.length).toBe(2); });
  test('Ganz leere Einträge dürfen stehen bleiben', async ({ app: p }) => { const id = await edit(p, 'plot', { r: '5', items: [{ l: 'A', x: 1, y: 1 }, { l: '', x: null, y: null }] }); await saveBtn(p).click(); await expect(p).toHaveURL(/#\/app\//); expect((await saved(p, id)).items).toEqual([{ l: 'A', x: 1, y: 1 }]); });
  test('Rechenbild mit 16 mal 14 Feldern übersteht das Bearbeiten', async ({ app: p }) => { const pic = Array.from({ length: 14 }, () => '1234567123456712').join('\n'), id = await edit(p, 'pixels', { pic, op: 'mal' }); await p.locator('.pen').nth(2).click(); await p.locator('[data-p="0,0"]').click(); await saveBtn(p).click(); await expect(p).toHaveURL(/#\/app\//); expect((await saved(p, id)).pic).toBe('2' + pic.slice(1)); });
  test('Legefläche mit mehr als 80 Teilen wird gemeldet', async ({ app: p }) => { await edit(p, 'table', { image: '', items: [1, 2, 3].map(i => ({ a: 'T' + i, n: 30 })) }); await saveBtn(p).click(); await expect(block(p, 'items').locator('.fielderr').first()).toContainText('höchstens 80 Teile, gerade sind es 90'); });
});

test.describe('Gleichnamige Übungen in Sammlungen', () => {
  const area = p => p.locator('.stage textarea').first();
  /** Baut eine geteilte Sammlung. Jede Zahl steht für einen anderen Inhalt bei gleichem Titel. */
  const link = (p, nrs, c = { title: 'S', desc: '' }) => p.evaluate(([nrs, c]) => pack({ c, a: nrs.map(n => ({ ...slim(findApp('beispiel-essay')), title: 'Gleich', task: 'Aufgabe ' + n })) }), [nrs, c]);
  test('Eingaben bleiben je Übung getrennt, auch bei gleichem Inhalt, und überstehen das Neuladen', async ({ app: p }) => {
    const code = await link(p, [1, 2, 2]); for (const i of [0, 1, 2]) { await p.go(`#/t/${code}/${i}`); await expect(area(p)).toHaveValue(''); await area(p).fill('Text ' + i); }
    await p.reload(); await p.waitForSelector('.stage textarea'); for (const i of [0, 1, 2]) { await p.go(`#/t/${code}/${i}`); await expect(area(p)).toHaveValue('Text ' + i); }
  });
  test('Lernstand zählt nur für die gelöste Übung', async ({ app: p }) => {
    const code = await p.evaluate(() => { const a = { ...slim(findApp('beispiel-truefalse')), title: 'Gleich', data: { items: [{ q: 'Eins', ok: true, why: '' }] } }; return pack({ c: { title: 'S', desc: '' }, a: [a, a, { ...a, task: 'anders' }] }); });
    await p.go(`#/t/${code}/1`); await p.hit(p.getByRole('button', { name: 'Richtig', exact: true })); await expect(p.locator('.path .a-done')).toHaveCount(1); await p.reload(); await p.waitForSelector('.path .a-done'); await expect(p.locator('.path .a-done')).toHaveCount(1); await expect(p.locator('.path li').nth(1)).toContainText('Erledigt');
  });
  test('Dieselbe Übung in zwei Sammlungen ist unabhängig, die Kennung bleibt bei Änderungen an der Sammlung stabil', async ({ app: p }) => {
    const a = await link(p, [1, 2], { id: 'colA', title: 'A', desc: '' }), b = await link(p, [1, 2], { id: 'colB', title: 'A', desc: '' }), a2 = await link(p, [3, 1, 2], { id: 'colA', title: 'Neuer Name', desc: 'x' });
    await p.go(`#/t/${a}/0`); await area(p).fill('nur in A'); await p.go(`#/t/${b}/0`); await expect(area(p)).toHaveValue(''); await p.go(`#/t/${a2}/0`); await expect(area(p)).toHaveValue(''); await p.go(`#/t/${a2}/1`); await expect(area(p)).toHaveValue('nur in A');
  });
  test('Eigene Sammlung mit gleichnamigen Übungen, danach geteilt', async ({ app: p }) => {
    const ids = [await p.store('essay', { title: 'Gleich' }), await p.store('essay', { title: 'Gleich' })]; await p.evaluate(ids => Store.put('cols', 'eigene', { id: 'eigene', title: 'E', desc: '', apps: ids }), ids);
    await p.go('#/sammlung/eigene/0'); await area(p).fill('erste'); await p.go('#/sammlung/eigene/1'); await expect(area(p)).toHaveValue(''); await p.go('#/sammlung/eigene/0'); await p.hit(p.getByRole('button', { name: 'Sammlung teilen' }));
    const url = await p.getByRole('dialog').locator('textarea').first().inputValue(); await p.getByRole('button', { name: 'Fertig' }).click(); expect(await p.evaluate(async c => (await unpack(c)).c.id, url.split('#/t/')[1])).toBe('eigene');
    await p.go('#' + url.split('#')[1] + '/1'); await area(p).fill('zweite'); await p.go('#' + url.split('#')[1] + '/0'); await expect(area(p)).toHaveValue('');
  });
  test('Alter Lernstand und alte Texte ziehen genau einmal um', async ({ app: p }) => {
    const one = await link(p, [1, 1]), two = await link(p, [1, 9]);
    await p.evaluate(async c => { const a = checkApp((await unpack(c)).a[0]), k = appKey(a); localStorage.removeItem('knobelwerk-altbestand'); Notes.set(k, { alt: 1 }); await Store.put('done', k, 5); }, one); await p.reload(); await p.waitForSelector('h1');
    const state = (c, i) => p.evaluate(async ([c, i]) => { const x = await unpack(c), as = x.a.map(a => checkApp(a)), k = colKeys({ title: x.c.title, desc: x.c.desc }, as)[i]; return [Notes.get(k).alt || 0, Store.done[k] || 0]; }, [c, i]);
    for (const c of [one, two]) await p.go('#/t/' + c); expect([await state(one, 0), await state(one, 1), await state(two, 0)]).toEqual([[1, 5], [0, 0], [0, 0]]);
  });
  test('Zweimal dieselbe Übung im Lernbuch: getrennte Eingaben', async ({ app: p }) => {
    const id = await p.evaluate(async () => { const app = checkApp(slim(findApp('beispiel-essay'))), id = uid(); await Store.put('apps', id, { ...slim(findApp('beispiel-book')), id, created: 1, updated: 1, data: { chaps: [{ t: 'K', parts: [{ text: 'a', m: '', app }, { text: 'b', m: '', app }] }] } }); return id; });
    await p.go('#/app/' + id); const box = i => p.locator('.player.inner').nth(i).locator('textarea').first(); await box(0).fill('oben'); await box(1).fill('unten'); await p.reload(); await p.waitForSelector('.player.inner textarea'); await expect(box(0)).toHaveValue('oben'); await expect(box(1)).toHaveValue('unten');
  });
});

test.describe('Brüche färben', () => {
  for (const [z, n, p1, k, msg] of [
    ['1.5', '3', '2', 'z', 'Der Zähler muss eine ganze Zahl sein'], ['-1', '4', '', 'z', 'nicht kleiner als 0'], ['5', '4', '', 'z', 'nicht größer als der Nenner'], ['', '4', '', 'z', 'Fülle das Feld „Zähler“'],
    ['1', '2.5', '', 'n', 'Der Nenner muss eine ganze Zahl sein'], ['0', '0', '', 'n', 'mindestens 1'], ['1', '-4', '', 'n', 'mindestens 1'], ['1', '', '', 'n', 'Fülle das Feld „Nenner“'], ['1', '49', '', 'n', 'nur 48'],
    ['1', '2', '0', 'p', 'zwischen 1 und 48'], ['1', '2', '-4', 'p', 'zwischen 1 und 48'], ['1', '2', '49', 'p', 'zwischen 1 und 48'], ['1', '2', '2.5', 'p', 'ganze Zahl'], ['3', '4', '6', 'p', '3/4 lässt sich mit 6 Feldern nicht genau färben. Es klappt zum Beispiel mit 4 oder 8 oder 12 Feldern.'],
  ]) test(`abgelehnt: ${z || 'leer'}/${n || 'leer'} mit ${p1 || 'leer'} Feldern`, async ({ app: p }) => {
    const id = await edit(p, 'fraction', { items: [{ z: 1, n: 2, p: null }] }), e = entry(p, 'items', 0); for (const [f, v] of [['z', z], ['n', n], ['p', p1]]) await e.locator(`[data-k=${f}] input`).fill(v);
    await saveBtn(p).click(); await expect(e.locator(`[data-k=${k}] .fielderr`)).toContainText(msg); await expect(p).toHaveURL(/bearbeiten/); expect((await saved(p, id)).items).toEqual([{ z: 1, n: 2, p: null }]);
  });
  for (const [z, n, p1] of [[0, 4, null], [4, 4, null], [3, 4, 8], [1, 48, null], [2, 4, 2], [1, 2, 48], [1, 1, 1]]) test(`gespeichert und lösbar: ${z}/${n} mit ${p1 ?? 'leer'} Feldern`, async ({ app: p }) => {
    await edit(p, 'fraction', { items: [{ z: 1, n: 3, p: null }] }); for (const [f, v] of [['z', z], ['n', n], ['p', p1 ?? '']]) await entry(p, 'items', 0).locator(`[data-k=${f}] input`).fill(String(v)); await saveBtn(p).click(); await expect(p).toHaveURL(/#\/app\//);
    for (let i = 0; i < z * (p1 || n) / n; i++) await p.locator('.fracbar button').nth(i).click(); await p.hit(p.getByRole('button', { name: 'Prüfen', exact: true })); await expect(p.locator('.result')).toHaveClass(/good/);
  });
  test('Ältere lösbare Links bleiben spielbar, unlösbare nicht', async ({ app: p }) => { const ok = x => p.evaluate(x => { try { checkApp({ type: 'fraction', title: 'x', data: { items: [x] } }); return true; } catch { return false; } }, x); expect([await ok({ z: 1.5, n: 3, p: 2 }), await ok({ z: 3, n: 4, p: 6 }), await ok({ z: 1, n: 2, p: -4 })]).toEqual([true, false, false]); });
});

test.describe('Punkte eintragen', () => {
  const start = async (p, items = [{ l: 'A', x: 0, y: 0 }, { l: 'B', x: -5, y: 5 }]) => { await p.go('#/app/' + await p.store('plot', { data: { r: '5', items } })); await p.hit(p.locator('.stage summary')); };
  const put = async (p, x, y) => { await p.getByLabel('x-Wert').fill(x); await p.getByLabel('y-Wert').fill(y); await p.hit(p.getByRole('button', { name: 'Setzen' })); };
  test('Leere, gebrochene und zu große Werte setzen keinen Punkt', async ({ app: p }) => {
    await start(p); for (const [x, y, msg] of [['', '', 'Trage auch den x-Wert ein'], ['', '0', 'x-Wert'], ['0', '', 'Trage auch den y-Wert ein'], ['1.5', '2', 'x-Wert muss eine ganze Zahl'], ['2', '0.4', 'y-Wert muss eine ganze Zahl'], ['6', '0', 'zwischen −5 und 5'], ['0', '-6', 'zwischen −5 und 5']]) { await put(p, x, y); await expect(p.locator('.setmsg'), `${x}|${y}`).toContainText(msg); await expect(p.locator('.axes circle')).toHaveCount(0); }
    await p.hit(checkBtn(p)); await expect(p.locator('.result')).toContainText('0 von 2');
  });
  test('(0|0) und Randwerte gelten, wenn sie ausdrücklich dastehen', async ({ app: p }) => {
    await start(p); await put(p, '0', '0'); await expect(p.locator('.axes circle')).toHaveCount(1); await expect(p.locator('.setmsg')).toHaveText('A liegt jetzt bei (0 | 0).'); await expect(p.getByLabel('x-Wert')).toHaveValue(''); await p.hit(p.getByRole('button', { name: 'Setzen' })); await expect(p.locator('.axes circle')).toHaveCount(1);
    await put(p, '-5', '5'); await p.hit(checkBtn(p)); await expect(p.locator('.result')).toHaveClass(/good/);
  });
});

test.describe('Keine Überbreite mit langen Inhalten', () => {
  const W = 'Donaudampfschifffahrtsgesellschaftskapitaen', S = 'Dies ist ein langer Satz mit ' + W, big = table(5, 8).map((r, y) => r.map((c, x) => y && x ? c : S)), q4 = { q: S, a: S, w1: W, w2: S + ' 2', w3: W + ' 3' };
  const DATA = { filltable: { table: big, strict: false }, matchtable: { table: big }, cave: { items: [q4] }, target: { items: S + '\n' + W }, anagram: { items: [{ w: 'Schifffahrtsmuseum', q: S }] }, plan: { items: [{ w: W, t: S }, { w: '8:00', t: W }] } };
  const over = p => p.evaluate(() => { const e = document.documentElement; return [e.scrollWidth - e.clientWidth, [document.body, e].some(x => /hidden|clip/.test(getComputedStyle(x).overflowX))]; });
  for (const width of [320, 375, 390, 768, 1440]) test(`Sechs Werkzeuge bei ${width} px, Übung und Editor`, async ({ app: p }) => {
    await p.setViewportSize({ width, height: 800 }); for (const [type, data] of Object.entries(DATA)) { const id = await p.store(type, { title: W + W, task: S, data }); for (const h of ['#/app/', '#/bearbeiten/']) { await p.go(h + id); await expect(p.locator('.stage').first()).toBeAttached(); expect(await over(p), `${type} ${h}`).toEqual([0, false]); }
      if (/table/.test(type)) { await p.go('#/app/' + id); expect(await p.locator('.stage .scroll').evaluate(e => e.scrollWidth > e.clientWidth), 'Tabelle scrollt in ihrem Kasten').toBe(true); } }
  });
  test('Langer Titel sprengt bei keinem Werkzeug die Seite', async ({ app: p }) => { await p.setViewportSize({ width: 320, height: 700 }); const bad = {}; for (const t of IDS) { await p.go('#/app/' + await p.store(t, { title: W + W, task: W + W })); const [o] = await over(p); if (o) bad[t] = o; } expect(bad).toEqual({}); });
});
