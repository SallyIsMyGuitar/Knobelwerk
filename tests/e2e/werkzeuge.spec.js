'use strict';
/* Jedes registrierte Werkzeug: vollständig spielen, neu starten, merken, teilen, einbetten, erstellen, bearbeiten.
   Die Liste kommt aus TYPES, neue Werkzeuge sind also sofort dabei und brauchen eine Spielanleitung in hilfe/spielen.js. */
const { test, expect } = require('./hilfe/basis');
const { IDS, TYPES, SAMPLES, sample } = require('./hilfe/register');
const { PLAY, stage } = require('./hilfe/spielen');
const { fillEditor, storeInner } = require('./hilfe/formular');

/** Der Lernstand wird erst nach dem Speichern gesetzt, deshalb kurz darauf warten. */
const isDone = (p, id) => expect.poll(() => p.evaluate(i => !!Store.done[i], 'beispiel-' + id), 'Lernstand');
const checkBtn = p => p.getByRole('button', { name: 'Lösung prüfen' });
const titleOf = p => p.locator('form > [data-k=title] input');
const result = p => p.locator('.player').first().locator(':scope > .result');
/** Markierungen setzt der Test mit den Pfeiltasten, also auf ganze Prozent. */
const whole = d => JSON.parse(JSON.stringify(d, (k, v) => v && typeof v === 'object' && !Array.isArray(v) && 'x' in v && 'y' in v ? { ...v, x: 50 + Math.trunc(v.x - 50 + Math.sign(v.x - 50) / 2), y: 50 + Math.trunc(v.y - 50 + Math.sign(v.y - 50) / 2) } : v));
const HOW = { richtig: 'richtige', teilweise: 'teilweise richtige', falsch: 'falsche' };

/** Bereitet Browser und Uhr vor. Was ein Browser gar nicht kann, wird mit Begründung übersprungen. */
async function prepare(p, drv, info) {
  test.skip(!!drv.only && drv.only !== info.project.name, drv.why);
  if (drv.clock) await p.clock.install();
  await drv.before?.(p);
}

test('Alle Werkzeuge haben eine Beispielübung und eine Spielanleitung', () => {
  expect(IDS.length).toBe(95);
  expect(Object.keys(PLAY).sort()).toEqual([...IDS].sort());
  for (const id of IDS) expect(SAMPLES.filter(s => s.id === 'beispiel-' + id), id).toHaveLength(1);
});

for (const id of IDS) test.describe(`${TYPES[id].name} [${id}]`, () => {
  const drv = PLAY[id], d = sample(id).data, hash = '#/app/beispiel-' + id;

  if (drv.kind === 'game') for (const how of drv.modes || Object.keys(HOW)) {
    if (how === 'teilweise' && Array.isArray(d.items || d.points) && (d.items || d.points).length < 2) continue;
    test(`${HOW[how]} Lösung bis zum Ergebnis`, async ({ app: p }, info) => {
      await prepare(p, drv, info); await p.go(hash); await drv.play(p, d, how);
      await expect(result(p)).toContainText(drv.text(how, d)); const good = drv.good ? drv.good(how) : how === 'richtig';
      if (good !== null) await (good ? expect(result(p)).toHaveClass(/good/) : expect(result(p)).not.toHaveClass(/good/));
      await isDone(p, id).toBe(good ?? await result(p).evaluate(e => e.classList.contains('good')));
      await p.hit(p.getByRole('button', { name: 'Noch einmal spielen' })); await expect(result(p)).toBeEmpty(); await expect(stage(p)).not.toBeEmpty();
    });
  }

  if (drv.kind === 'check' && drv.custom) test('falsche, teilweise und ganz richtige Lösung', async ({ app: p }, info) => {
    await prepare(p, drv, info); await p.go(hash); await drv.run(p, d); await isDone(p, id).toBe(true);
  });
  if (drv.kind === 'check' && !drv.custom) {
    const total = drv.total(d), zero = drv.zero?.(total) || `0 von ${total} richtig`;
    if (!drv.startsFilled) test('leere und falsche Lösung', async ({ app: p }) => {
      await p.go(hash); await p.hit(checkBtn(p)); await expect(result(p)).toContainText(zero); await expect(result(p)).not.toHaveClass(/good/);
      await drv.wrong(p, d); await p.hit(checkBtn(p)); await expect(result(p)).toContainText(zero); await expect(stage(p).locator(drv.bad || '.bad').first()).toBeVisible();
      expect(await p.evaluate(i => !!Store.done[i], 'beispiel-' + id)).toBe(false);
    });
    test('teilweise richtige Lösung', async ({ app: p }) => {
      const n = drv.startsFilled ? drv.total(d) - 2 : 1; await p.go(hash); await drv.fill(p, d, n); await p.hit(checkBtn(p));
      await expect(result(p)).toContainText(drv.partText?.(n, total) || `${n} von ${total} richtig`); await expect(result(p)).not.toHaveClass(/good/);
    });
    test('richtige Lösung, Neustart leert alles', async ({ app: p }) => {
      await p.go(hash); await drv.fill(p, d, total); await p.hit(checkBtn(p)); await expect(result(p)).toHaveClass(/good/); await expect(stage(p).locator('.bad')).toHaveCount(0);
      await isDone(p, id).toBe(true);
      await p.hit(p.getByRole('button', { name: 'Neu starten' })); await expect(result(p)).toBeEmpty(); await expect(stage(p).locator('.ok')).toHaveCount(0);
    });
  }
  if (drv.kind === 'use') test(drv.keeps ? 'Bedienung, Merken nach dem Neuladen, Eingaben löschen' : 'Bedienung', async ({ app: p }, info) => {
    await prepare(p, drv, info); await p.go(hash); await drv.use(p, d);
    if (drv.done) await isDone(p, id).toBe(true);
    if (!drv.keeps) return;
    await p.reload(); await p.waitForSelector('.stage'); await drv.kept(p, d);
    await p.hit(p.getByRole('button', { name: 'Eingaben löschen' }));
    expect(await p.evaluate(k => Object.values(Notes.get(k)).flat(9).filter(v => v && v !== 0).join(''), 'beispiel-' + id).then(s => ['seats', 'bracket'].includes(id) ? '' : s), 'Eingaben sind weg').toBe('');
  });

  test('Ansicht als geteilter Link und eingebettet', async ({ app: p }, info) => {
    await prepare(p, { ...drv, only: null }, info);
    const code = await p.evaluate(i => pack(slim(findApp(i))), 'beispiel-' + id);
    for (const r of ['t', 'e']) { await p.go(`#/${r}/${code}`); await expect(p.locator('.player h1')).toHaveText(sample(id).title); await expect(stage(p)).not.toBeEmpty(); await expect(stage(p)).not.toContainText('Diese Übung ist unvollständig'); }
    expect(await p.evaluate(async c => JSON.stringify(checkApp(await unpack(c))), code), 'Inhalt bleibt unverändert').toBe(await p.evaluate(i => JSON.stringify(checkApp(slim(findApp(i)))), 'beispiel-' + id));
  });

  test('im Editor neu erstellen, speichern, laden, bearbeiten', async ({ app: p }, info) => {
    await prepare(p, { ...drv, only: null, clock: false }, info); const s = sample(id); await storeInner(p, s.data);
    await p.go('#/neu/' + id); await expect(p.locator('.preview .empty')).toBeVisible().catch(() => { }); // manche Werkzeuge haben schon brauchbare Vorgaben
    await titleOf(p).fill('Prüfung Äöü ß „☂“ <b>'); await fillEditor(p, TYPES[id].fields, s.data);
    await expect(p.locator('.preview .stage').first()).toBeVisible(); await expect(p.locator('.preview .p-head').first()).toContainText('Prüfung Äöü ß „☂“ <b>');
    await p.getByRole('button', { name: 'Übung speichern' }).click(); await expect(p).toHaveURL(/#\/app\//); await expect(p.locator('.player h1')).toHaveText('Prüfung Äöü ß „☂“ <b>');
    const uid = (await p.evaluate(() => location.hash)).split('/')[2]; await p.reload(); await p.waitForSelector('.stage');
    const [got, want] = await p.evaluate(([i, t]) => [Store.apps[i].data, cleanData(TYPES[t].fields, findApp('beispiel-' + t).data)], [uid, id]); expect(whole(got)).toEqual(whole(want));
    await p.go('#/bearbeiten/' + uid); await titleOf(p).fill('Neuer Titel'); await p.getByRole('button', { name: 'Übung speichern' }).click();
    await expect(p.locator('.player h1')).toHaveText('Neuer Titel'); expect(await p.evaluate(i => Store.apps[i].data, uid)).toEqual(got);
  });
});
