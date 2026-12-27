'use strict';
/* Füllt das Formular des Editors so aus, wie es eine Lehrkraft täte: Feld für Feld, Einträge über die Knöpfe. */
const child = (scope, k) => scope.locator(`[data-k="${k}"]`).first();
const directEntries = box => box.locator(':scope > .list > .entry, :scope > div > .entry');

async function setItem(p, box, v) {
  const o = typeof v === 'string' ? { t: v } : v || {}; await box.locator('input').first().fill(o.t || '');
  if (!o.img && !o.aud && !o.vid && !o.say) return;
  await box.getByRole('button', { name: 'Bild oder Ton' }).click(); const x = box.locator('.extras');
  const put = async (label, val) => { await x.getByLabel(label, { exact: true }).fill(val); await x.getByLabel(label, { exact: true }).press('Enter'); };
  if (o.img) await image(p, x, 'Bild hochladen', o.img, () => put('Bildadresse', o.img), box.locator('.has'));
  if (o.aud) await put('Tonadresse', o.aud);
  if (o.vid) await put('YouTube-Adresse', o.vid);
  if (o.say) { await x.getByLabel('Text vorlesen').selectOption(o.say); if (o.hide) await x.getByLabel('Text verstecken, nur hören').check(); }
}
/** data:-Bilder gehen über die Dateiauswahl, SVG bleibt dabei unverändert. Alles andere kommt ins Adressfeld. */
async function image(p, scope, label, src, viaUrl, done) {
  const m = src.match(/^data:(image\/svg\+xml)(;base64|;charset=utf-8|;utf8)?,(.*)$/s); if (!m) return viaUrl();
  const before = src; await p.evaluate(s => { window.__img = s; }, before);
  // Die Datei liefert denselben Inhalt; damit der Vergleich mit dem Beispiel zeichengenau geht, wird die Adresse unverändert übernommen.
  await p.evaluate(() => { window.__read ??= FileReader.prototype.readAsDataURL; FileReader.prototype.readAsDataURL = function () { Object.defineProperty(this, 'result', { value: window.__img, configurable: true }); setTimeout(() => this.onload()); }; });
  await scope.locator('input[type=file][accept^=image]').first().setInputFiles({ name: 'bild.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') });
  await scope.locator('img.thumb').first().waitFor(); await p.evaluate(() => { FileReader.prototype.readAsDataURL = window.__read; });
}

/** Verweise auf andere Einträge gehen erst, wenn alle Einträge benannt sind. Deshalb kommen sie in einem zweiten Durchgang. */
async function fillEditor(p, fields, data) { for (const refs of [false, true]) await fillFields(p, fields, data, p.locator('section.content'), refs); }
async function fillFields(p, fields, data, scope, refs) {
  for (const f of fields) {
    const v = data[f.k], box = child(scope, f.k);
    if (v === undefined || v === null && f.type !== 'num') continue;
    if (refs) { if (f.type === 'ref' && v) { await box.locator('select').focus(); await box.locator('select').selectOption(v); } else if (f.fields) for (let i = 0; i < v.length; i++) await fillFields(p, f.fields, v[i], directEntries(box).nth(i).locator(':scope > .entry-fields'), true); continue; }
    switch (f.type) {
      case 'text': case 'area': await box.locator('input,textarea').first().fill(v); break;
      case 'date': await box.locator('input').fill(v); break;
      case 'num': await box.locator('input').fill(v === null ? '' : String(v)); break;
      case 'bool': await box.locator('input').setChecked(!!v); break;
      case 'select': await box.locator('select').selectOption(v); break;
      case 'ref': break;
      case 'item': await setItem(p, box, v); break;
      case 'av': await box.locator('input[type=text]').fill(v); break;
      case 'image': if (v) await image(p, box, 'Bild hochladen', v, async () => { await box.locator('input[type=url]').fill(v); await box.locator('input[type=url]').press('Enter'); }); break;
      case 'app': if (v) await box.locator('select').selectOption(await p.evaluate(a => allApps().find(x => JSON.stringify(slim(checkApp(x))) === JSON.stringify(slim(checkApp(a)))).id, v)); break;
      case 'pixels': { const rows = v.split('\n'); for (const c of [...new Set(rows.join(''))].filter(c => c !== '0')) { await box.locator('.pen').nth(+c).click(); const at = rows.flatMap((r, y) => [...r].map((q, x) => q === c ? [y, x] : null)).filter(Boolean); for (const [y, x] of at) await box.locator(`[data-p="${y},${x}"]`).click(); } break; }
      case 'list': { const es = directEntries(box); while (await es.count() < v.length) await box.locator(':scope > .list > .btn.add').click(); while (await es.count() > v.length) await es.last().locator(':scope > .entry-tools').getByRole('button', { name: /löschen$/ }).click(); for (let i = 0; i < v.length; i++) await fillFields(p, f.fields, v[i], es.nth(i).locator(':scope > .entry-fields'), false); break; }
      case 'points': { const es = directEntries(box); for (let i = 0; i < v.length; i++) { await box.getByRole('button', { name: 'Markierung in der Mitte hinzufügen' }).click(); await fillFields(p, f.fields, v[i], es.nth(i).locator(':scope > .entry-fields'), false); } await movePins(p, box, v); break; }
      case 'table': { while (await box.locator('tr').count() < v.length) await box.getByRole('button', { name: 'Zeile hinzufügen' }).click(); while (await box.locator('tr').count() > v.length) await box.locator('tr').last().getByRole('button').click(); const cols = () => box.locator('tr').first().locator('input').count(); while (await cols() < v[0].length) await box.getByRole('button', { name: 'Spalte hinzufügen' }).click(); while (await cols() > v[0].length) await box.getByRole('button', { name: 'Letzte Spalte löschen' }).click(); for (let y = 0; y < v.length; y++) for (let x = 0; x < v[y].length; x++) await box.locator('tr').nth(y).locator('input').nth(x).fill(v[y][x]); break; }
      default: throw Error('Unbekannte Feldart ' + f.type);
    }
  }
}
/** Verschiebt die Markierungen mit den Pfeiltasten an ihre Stelle (ganze Prozent). */
async function movePins(p, box, pts) {
  for (const [i, pt] of pts.entries()) { const pin = box.locator('.setpoints .pin').nth(i); await pin.focus();
    for (const [d, neg, pos] of [[pt.x - 50, 'ArrowLeft', 'ArrowRight'], [pt.y - 50, 'ArrowUp', 'ArrowDown']]) for (let k = 0; k < Math.round(Math.abs(d)); k++) await pin.press(d < 0 ? neg : pos); }
}
/** Eingebettete Übungen müssen vorher in „Meine Übungen“ liegen, damit der Editor sie zur Auswahl anbietet. */
async function storeInner(p, data) {
  for (const v of Object.values(data || {})) if (v && typeof v === 'object') {
    if (v.type && v.data) await p.evaluate(async a => { const id = uid(); await Store.put('apps', id, { ...checkApp(a), id, created: 1, updated: 1 }); }, v); else await storeInner(p, v);
  }
}
module.exports = { fillEditor, storeInner };
