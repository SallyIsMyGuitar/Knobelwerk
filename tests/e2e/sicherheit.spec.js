'use strict';
/* Fremde Daten dürfen nie zu ausführbarem Code werden: Import, bereits gespeicherte Eingaben, eingebettete Übungen und h(). */
const { test, expect } = require('./hilfe/basis');

const EVIL = { ONFOCUS: 'window.PWN=1', tabindex: '0', autofocus: 'true' };
const NOTE = { id: 'a', c: 0, t: { t: EVIL } };
const FILE = { knobelwerk: 1, apps: [{ id: 'x1', type: 'pins', title: 'Test', data: { cols: 'Ideen\nFragen' } }], texts: { x1: { c: [NOTE] } } };

const read = async (p, data, msg) => { await p.go('#/meine'); await p.locator('input[type=file][accept*=json]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) }); await expect(p.locator('#toast')).toHaveText(msg); };
const idOf = (p, title) => p.evaluate(t => Object.values(Store.apps).find(a => a.title === t).id, title);
const raw = (p, key, val) => p.evaluate(([k, v]) => localStorage.setItem('knobelwerk-text-' + k, JSON.stringify(v)), [key, val]);
/** Öffnet die Übung frisch, so wie nach einem Neustart des Browsers. */
const fresh = async (p, id) => { await p.go('#/app/' + id); await p.reload(); await p.waitForSelector('.stage > *'); };
/** Auf der Seite steht kein Event-Handler als Attribut, und nichts wurde ausgeführt. */
const clean = async (p, why) => {
  await p.waitForTimeout(150); // autofocus wirkt erst beim nächsten Zeichnen
  expect(await p.evaluate(() => { document.querySelectorAll('.stage [tabindex]').forEach(e => e.focus()); return { run: window.PWN ?? null, attrs: [...main.querySelectorAll('*')].flatMap(e => e.getAttributeNames()).filter(n => /^on/i.test(n)) }; }), why).toEqual({ run: null, attrs: [] });
  await expect(p.locator('.stage').first(), why).not.toContainText('unvollständig');
};

test.describe('Schadcode in Eingaben', () => {
  test('Regression: Importdatei führt beim Öffnen keinen Code aus', async ({ app: p }) => {
    await read(p, FILE, '1 Übung eingelesen'); const id = await idOf(p, 'Test'); await p.go('#/app/' + id); await expect(p.locator('.stage .zone')).toHaveCount(2); await clean(p);
    await expect(p.locator('.stage .card')).toHaveCount(0); expect(JSON.stringify(await p.evaluate(() => ({ ...localStorage })))).not.toContain('PWN');
  });
  test('Regression: schon gespeicherte schädliche Eingaben bleiben wirkungslos', async ({ app: p }) => {
    await raw(p, 'beispiel-pins', { c: [NOTE, { id: 'b', t: 'Guter Zettel', c: 0 }] }); await fresh(p, 'beispiel-pins'); await clean(p);
    await expect(p.locator('.stage .card')).toHaveText([/Guter Zettel/]); expect(await p.evaluate(() => localStorage.getItem('knobelwerk-text-beispiel-pins'))).not.toContain('PWN');
  });
  test('Regression: auch in einer eingebetteten Übung, gespeichert und importiert', async ({ app: p }) => {
    const { app, inner } = await p.evaluate(() => { const app = checkApp(slim(findApp('beispiel-pins'))); return { app, inner: appKey(app) }; });
    const book = { id: 'b1', type: 'book', title: 'Buch', data: { chaps: [{ t: 'K', parts: [{ text: 'a', app }] }] } };
    await read(p, { knobelwerk: 1, apps: [book], texts: { ['b1/' + inner]: { c: [NOTE, { id: 'b', t: 'Innen', c: 0 }] } } }, '1 Übung eingelesen');
    const id = await idOf(p, 'Buch'), key = id + '/' + inner; expect(await p.evaluate(k => Notes.get(k), key)).toEqual({ c: [{ id: 'b', t: 'Innen', c: 0 }] });
    await fresh(p, id); await clean(p, 'importiert'); await expect(p.locator('.player.inner .card')).toHaveText([/Innen/]);
    await p.go('#/'); await raw(p, key, { c: [NOTE] }); await fresh(p, id); await clean(p, 'gespeichert'); await expect(p.locator('.player.inner .card')).toHaveCount(0);
  });
  test('Texte zu geteilten Übungen werden beim Einlesen geprüft, obwohl die Übung unbekannt ist', async ({ app: p }) => {
    await read(p, { knobelwerk: 1, texts: { 'geteilt-abc': { c: [NOTE], cue: 'Guter Text', fremd: EVIL, seats: [EVIL, 'Ana'] }, 'geteilt-leer': { fremd: 1 } } }, 'Eingegebene Texte eingelesen');
    expect(await p.evaluate(() => Notes.all())).toEqual({ 'geteilt-abc': { c: [], cue: 'Guter Text', seats: [null, 'Ana'] } });
  });
});

/** Gültige Eingaben, wie die App sie seit der ersten Fassung schreibt. see prüft, dass sie auch angezeigt werden. */
const text = (...vs) => async p => { for (const [i, v] of vs.entries()) await expect(p.locator('.stage textarea').nth(i)).toHaveValue(v); };
const GOOD = {
  seats: { data: { names: 'Ana\nBen\nCem', cols: 2, gang: 0 }, notes: { seats: ['Cem', null, 'Ana', 'Ben'] }, see: async p => { await expect(p.locator('.seat')).toHaveText(['Cem', '', 'Ana', 'Ben']); } },
  plan: { data: { items: [{ w: '', t: 'A' }, { w: '', t: 'B' }, { w: '', t: 'C' }] }, notes: { done: [2, 0] }, see: async p => { expect(await p.locator('.todo input').evaluateAll(a => a.map(x => x.checked))).toEqual([true, false, true]); } },
  scores: { data: { names: 'Rot\nBlau', step: 1 }, notes: { p: [2.5, -3] }, see: async p => { await expect(p.locator('.tally output')).toHaveText(['2,5', '−3']); } },
  poll: { data: { q: 'Ja?', opts: 'Ja\nNein', hide: false }, notes: { v: [3, 1] }, see: async p => { await expect(p.locator('.poll output')).toHaveText(['3 (75 %)', '1 (25 %)']); } },
  target: { data: { items: 'Eins\nZwei' }, notes: { pts: [[10.5, -20], [0, 100]] }, see: async p => { await expect(p.locator('.stage')).toContainText('2 Punkte gesetzt.'); await expect(p.locator('.aimsvg circle')).toHaveCount(6); } },
  pins: { data: { cols: 'Ideen\nFragen' }, notes: { c: [{ id: 'mabc12xyz', t: 'Erster <b>Zettel</b>', c: 0 }, { id: 'mabc13xyz', t: 'Zweiter', c: 1 }] }, see: async p => { await expect(p.locator('.zone').nth(0).locator('.txt')).toHaveText('Erster <b>Zettel</b>'); await expect(p.locator('.zone').nth(1).locator('.txt')).toHaveText('Zweiter'); } },
  placemat: { data: { q: 'Thema', n: 2 }, notes: { p0: 'eins', p1: 'zwei', m: 'Mitte' }, see: text('eins', 'zwei', 'Mitte') },
  bracket: { data: { names: 'Ana\nBen\nCem' }, notes: { r: [['Ana', null, 'Ben', 'Cem'], ['Ana', 'Cem'], ['Cem']] }, see: async p => { await expect(p.locator('.cup > div').nth(0).locator('button')).toHaveText(['Ana', 'Freilos', 'Ben', 'Cem']); await expect(p.locator('.cup > div').nth(2).locator('button')).toHaveText('Cem'); } },
  sketch: { data: { image: '' }, notes: { s: [{ c: '#D43D2B', w: 36, p: [[600, 375], [-4, 760]] }, { c: '#16302B', w: 6, p: [[10, 10]] }] }, see: async p => { expect(await p.locator('canvas').evaluate(c => [...c.getContext('2d').getImageData(600, 375, 1, 1).data])).toEqual([212, 61, 43, 255]); } },
  notes: { notes: { cue: 'Stichwort', note: 'Zeile 1\nZeile 2', sum: '' }, see: text('Stichwort', 'Zeile 1\nZeile 2', '') },
  protocol: { data: { pages: [{ title: 'Teil', help: '', fs: [{ l: 'Frage', long: true }, { l: 'Zwei', long: true }] }] }, notes: { p0_0: 'Antwort', p0_1: 'Mehr', p3_2: 'aus einem gelöschten Abschnitt' }, see: text('Antwort', 'Mehr') },
  essay: { notes: { text: 'Mein Text' }, see: text('Mein Text') },
  blueprint: { notes: { t0: 'Anfang', t1: 'Mitte' }, see: text('Anfang', 'Mitte') },
  table: { data: { image: '', items: [{ a: 'A', n: 2 }] }, notes: { pos: { '0_0': [2, 98], '0_1': [33.3, 40] } }, see: async p => { expect(await p.locator('.felt .card').evaluateAll(a => a.map(e => [e.style.left, e.style.top]))).toEqual([['2%', '98%'], ['33.3%', '40%']]); } },
};

/** Unbrauchbare Werte an jeder Stelle, an der eine Übung Eingaben liest. */
const JUNK = [EVIL, [EVIL], [[EVIL]], [[[EVIL]]], { '0_0': EVIL }, { '0_0': [EVIL, EVIL] }, [{ id: EVIL, t: 'x', c: 0 }], [{ id: '"]', t: 'x', c: 0 }], [{ c: EVIL, w: EVIL, p: EVIL }], [{ c: '#000000', w: 6, p: [[EVIL, 1]] }], 'x', 7, true, null, [null], [[null]], { length: 5 }];
test.describe('Falsche Form', () => {
  test('Jedes Werkzeug mit Eingaben nennt die Form seiner Schlüssel', async ({ app: p }) => {
    expect(await p.evaluate(() => Object.values(TYPES).filter(t => t.keeps && !(Object.keys(t.keeps).length && Object.values(t.keeps).every(f => typeof f === 'function'))).map(t => t.id))).toEqual([]);
    /* Was eine Übung liest oder schreibt, ohne die Form zu nennen, ginge beim nächsten Öffnen verloren. */
    expect(await p.evaluate(() => { const bad = []; for (const a of SAMPLES) { const box = document.createElement('div'), t = TYPES[a.type]; if (!t.keeps) { if (/ctx\.(kept|keep|writer)\(/.test(t.play)) bad.push(a.type); continue; } mountPlayer(box, a).stop(); const own = Notes.get(a.id); if (Object.keys(own).some(k => !Object.hasOwn(t.keeps, noteSlot(k)))) bad.push(a.type); } return bad; })).toEqual([]);
  });
  for (const id of Object.keys(GOOD)) test(`Unbrauchbare Werte überall: ${id}`, async ({ app: p }) => {
    const keys = await p.evaluate(t => Object.keys(TYPES[t].keeps).map(k => k.replace(/#/g, '0')), id);
    for (const junk of JUNK) { await p.go('#/'); await raw(p, 'beispiel-' + id, Object.fromEntries(keys.map(k => [k, junk]))); await p.go('#/app/beispiel-' + id); await clean(p, JSON.stringify(junk)); }
  });
  test('Turnierplan: verschachtelte Namen und falsche Rundenzahl führen zu neuer Auslosung', async ({ app: p }) => {
    const id = await p.store('bracket', { data: { names: 'Ana\nBen\nCem\nDua' } }), names = p.locator('.cup > div:first-child button');
    for (const r of [[[['Ana'], ['Ben'], ['Cem'], ['Dua']], ['', ''], ['']], [['Ana', 'Ben', 'Cem', 'Dua'], [EVIL, ''], ['']], [['Ana', 'Ben', 'Cem', 'Dua'], ['']], [['Ana', 'Ben', 'Cem', 'Dua']]]) {
      await p.go('#/'); await raw(p, id, { r }); await p.go('#/app/' + id); await clean(p, JSON.stringify(r)); expect((await names.allTextContents()).sort()).toEqual(['Ana', 'Ben', 'Cem', 'Dua']); await expect(p.locator('.cup > div')).toHaveCount(3); await expect(p.locator('.cup .won')).toHaveCount(0);
    }
  });
  test('Sitzplan: verschachtelte Namen und Objekte führen zum Ausgangsplan', async ({ app: p }) => {
    const id = await p.store('seats', { data: { names: 'Ana\nBen\nCem', cols: 2, gang: 0 } });
    for (const seats of [[['Ben'], ['Ana'], ['Cem'], null], ['Ben', 'Ana', EVIL, null], [{ t: 'Ben' }, 'Ana', 'Cem', null]]) { await p.go('#/'); await raw(p, id, { seats }); await p.go('#/app/' + id); await clean(p, JSON.stringify(seats)); await expect(p.locator('.seat .card')).toHaveText(['Ana', 'Ben', 'Cem']); }
  });
});

test.describe('Gültige Eingaben bleiben erhalten', () => {
  test('Für jedes Werkzeug mit Eingaben gibt es ein Beispiel', async ({ app: p }) => { expect(await p.evaluate(() => Object.values(TYPES).filter(t => t.keeps).map(t => t.id).sort())).toEqual(Object.keys(GOOD).sort()); });
  for (const [type, { data, notes, see }] of Object.entries(GOOD)) test(`Lernstand und Sicherung: ${type}`, async ({ app: p }) => {
    const id = await p.store(type, { title: 'Alt', ...(data && { data }) }); await raw(p, id, notes); await fresh(p, id); await see(p); expect(await p.evaluate(i => Notes.get(i), id), 'nach dem Öffnen unverändert').toEqual(notes);
    const app = await p.evaluate(i => ({ ...slim(Store.apps[i]), id: 'alt1' }), id); await p.evaluate(async i => { await Store.put('apps', i, undefined); localStorage.clear(); }, id);
    await read(p, { knobelwerk: 1, apps: [app], cols: [], texts: { alt1: notes }, done: { alt1: 5 } }, '1 Übung eingelesen'); const neu = await idOf(p, 'Alt');
    expect(await p.evaluate(i => Notes.get(i), neu), 'nach dem Einlesen unverändert').toEqual(notes); await fresh(p, neu); await see(p);
  });
  test('Eingaben zu einem alten Teilen-Link', async ({ app: p }) => {
    const [code, key] = await p.evaluate(async () => { const a = checkApp(slim(findApp('beispiel-pins'))); return [await pack(a), appKey(a)]; }); await raw(p, key, GOOD.pins.notes);
    await p.go('#/t/' + code); await expect(p.locator('.stage .card .txt')).toHaveText(['Erster <b>Zettel</b>', 'Zweiter']); expect(await p.evaluate(k => Notes.get(k), key)).toEqual(GOOD.pins.notes);
  });
});

test('h() setzt Attribute mit „on“ nie, in keiner Schreibweise, und bindet nur Funktionen', async ({ app: p }) => {
  expect(await p.evaluate(() => { const names = ['onclick', 'ONCLICK', 'OnClick', 'oNfocus', 'on'], els = names.flatMap(n => ['window.PWN=1', { a: 1 }, true, 5].map(v => h('button', { [n]: v }))); els.forEach(e => { document.body.append(e); e.focus(); e.click(); e.remove(); }); return [els.flatMap(e => e.getAttributeNames()), window.PWN ?? null]; })).toEqual([[], null]);
  expect(await p.evaluate(() => { let n = 0; for (const k of ['onclick', 'ONCLICK']) { const e = h('button', { [k]: () => n++ }); e.click(); if (e.getAttributeNames().length) n = NaN; } return n; })).toBe(2);
});
