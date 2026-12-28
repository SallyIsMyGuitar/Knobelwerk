'use strict';
/* Der Editor entsteht aus der Feldbeschreibung (fields) des jeweiligen Übungstyps. */

/** So viel passt in eine Übung. Dieselben Zahlen gelten für die Knöpfe im Editor und fürs Speichern. rows zählt die Überschriften mit. */
const LIMIT = { rows: 60, cols: 20, list: 300 };
const cleanItem = v => { const o = norm(v), s = k => typeof o[k] === 'string' ? o[k].trim() : ''; const r = { t: s('t'), img: safeUrl(s('img'), 'image'), aud: /^tones:/i.test(s('aud')) ? s('aud') : safeUrl(s('aud'), 'audio'), vid: ytId(s('vid')) ? s('vid') : '', say: /^[a-z]{2}-[A-Z]{2}$/.test(s('say')) ? s('say') : '', hide: o.hide ? 1 : '' };
  for (const k in r) if (!r[k]) delete r[k]; const ks = Object.keys(r); return !ks.length ? '' : ks.length === 1 && ks[0] === 't' ? r.t : r; };
/** Bringt Daten in Form, kürzt aber nie: Was zu groß ist, meldet editorProblem im Editor. */
function cleanData(fields, d) {
  const out = {};
  for (const f of fields) { const v = d[f.k];
    if (f.type === 'item') out[f.k] = cleanItem(v);
    else if (f.type === 'num') out[f.k] = v === '' || v == null || !Number.isFinite(+v) ? null : +v;
    else if (f.type === 'bool') out[f.k] = !!v;
    else if (f.type === 'select') out[f.k] = f.options.some(o => o[0] === v) ? v : f.def;
    else if (f.type === 'list' || f.type === 'points') out[f.k] = (Array.isArray(v) ? v : []).map(r => { const c = cleanData(f.fields, Object(r)); if (f.type === 'points') { c.x = Math.min(100, Math.max(0, +r?.x || 0)); c.y = Math.min(100, Math.max(0, +r?.y || 0)); } return c; }).filter(r => f.type === 'points' || !emptyRow(f.fields, r));
    else if (f.type === 'table') { const t = (Array.isArray(v) ? v : []).filter(Array.isArray), w = t.reduce((n, r) => Math.max(n, r.length), 0); out[f.k] = t.map(r => Array.from({ length: w }, (_, i) => String(r[i] ?? '').trim())).filter((r, i) => !i || r.some(Boolean)); }
    else if (f.type === 'app') { try { out[f.k] = v ? checkApp(v, true) : null; } catch { out[f.k] = null; } }
    else if (f.type === 'image') out[f.k] = safeUrl(v, 'image');
    else out[f.k] = typeof v === 'string' ? v : v == null ? '' : String(v); }
  return out;
}
const emptyRow = (fs, r) => fs.every(f => f.type === 'item' ? !hasItem(r[f.k]) : ['text', 'area'].includes(f.type) ? !squash(r[f.k]) : f.type === 'list' ? !r[f.k].length : ['image', 'app'].includes(f.type) ? !r[f.k] : f.type === 'num' && fs.every(x => ['num', 'select', 'bool'].includes(x.type)) ? r[f.k] == null : true);
/** Steht in einem Eintrag etwas, das jemand eingegeben hat? raw ist der ungekürzte Eintrag. Auswahl und Häkchen allein zählen nicht. */
const touched = (fs, raw) => fs.some(f => { const v = raw?.[f.k]; return f.type === 'num' ? v != null && v !== (f.def ?? null) : f.type === 'list' ? Array.isArray(v) && v.some(r => touched(f.fields, r)) : f.type === 'item' ? hasItem(v) : ['text', 'area', 'av', 'image', 'date'].includes(f.type) && !!squash(v); });
/** Liefert die erste Fehlermeldung oder ''. */
const validate = (fields, d) => problems(fields, d)[0]?.text || '';
/** Alle Mängel als {text, msg, path, check}: text mit Ortsangabe, msg ohne. raw sind die ungekürzten Eingaben des Editors.
    cleanData lässt leere Einträge weg, deshalb zählen Nummern und Pfade nach raw, also so, wie sie im Editor stehen.
    Einträge, denen nur das Wichtigste fehlt, etwa ein Punkt ohne Namen, werden gemeldet und nicht still weggelassen. */
function problems(fields, d, raw, where = '', path = []) {
  const out = [];
  for (const f of fields) { const v = d[f.k], add = (msg, check) => out.push({ text: where + msg, msg, path: [...path, f.k], check }), name = `„${f.label.replace(/ \(freiwillig\)/, '')}“`;
    const extra = raw && editorProblem(f, v, raw[f.k], d, name); if (extra) { add(extra); continue; }
    if (f.req && (f.type === 'item' ? !hasItem(v) : f.type === 'num' ? v == null : !squash(v))) { add(`Fülle das Feld ${name} aus.`); continue; }
    if (f.type === 'table') { if (v.length < f.minRows || (v[0]?.length || 0) < f.minCols) { add(`Die Tabelle braucht mindestens ${f.minRows} Zeilen und ${f.minCols} Spalten mit Inhalt.`); continue; } const body = v.slice(1).flat(); if (f.gaps ? !body.some(c => /^\[.+\]$/.test(c)) : !v.slice(1).some(r => r.slice(1).some(Boolean))) { add(f.gaps ? 'Setze mindestens ein Feld in eckige Klammern, damit es ausgefüllt werden muss.' : 'Fülle mindestens ein Feld rechts der ersten Spalte aus.'); continue; } }
    if (f.min && v.length < f.min) add(`${name} braucht mindestens ${f.min} ${f.min === 1 ? 'Eintrag' : 'Einträge'}.`);
    else if (f.check) { const e = f.check(v, d, !!raw); if (e) add(e, true); }
    if (f.type === 'list' || f.type === 'points') { const rows = Array.isArray(raw?.[f.k]) ? raw[f.k] : null; let kept = 0;
      const all = !rows ? v.map((r, i) => [r, i]) : rows.map((x, i) => { if (f.type === 'points') return [v[i], i]; const r = cleanData(f.fields, Object(x)); return !emptyRow(f.fields, r) ? [v[kept++], i] : touched(f.fields, x) && [r, i]; }).filter(Boolean);
      all.forEach(([r, n]) => { out.push(...problems(f.fields, r, rows?.[n], `${where}${f.label.replace(/ \(freiwillig\)/, '')}, Nr. ${n + 1}: `, [...path, f.k, n])); }); }
    if (f.k === 'max' && d.min != null && d.max != null && d.max <= d.min) add('Das Ende muss größer sein als der Anfang.'); }
  return out;
}
/** Zusätzliche Prüfungen nur im Editor. In validate dürfen sie nicht stehen, sonst ließen sich ältere Links und gespeicherte Übungen nicht mehr öffnen.
    Felder nennen dafür need (Zahl nötig), lo, hi, int (Zahlenbereich) oder guard (eigene Prüfung wie check). */
function editorProblem(f, v, raw, d, name) {
  if (f.type === 'num') {
    if (Number.isNaN(raw)) return `${name} braucht eine Zahl.`;
    if (v == null) return f.need ? `Trage bei ${name} eine Zahl ein.` : '';
    const n = x => x.toLocaleString('de-DE'); if (f.int && !Number.isInteger(v)) return `${name} braucht eine ganze Zahl.`;
    if (v < f.lo || v > f.hi) return f.hi == null ? `${name} darf nicht kleiner als ${n(f.lo)} sein.` : `${name} muss zwischen ${n(f.lo)} und ${n(f.hi)} liegen.`;
  }
  if (f.type === 'image' && squash(raw) && !v) return 'Die Bildadresse muss mit https:// beginnen.';
  if (f.type === 'av' && squash(v) && !ytId(v) && !audioUrl(v) && !safeUrl(v, 'video')) return 'Die Adresse muss mit https:// beginnen.';
  if (f.type === 'av' && f.kinds && /^data:video/i.test(v)) return 'Hier passt nur eine Tonaufnahme, kein Video.';
  if ((f.type === 'list' || f.type === 'points') && raw?.length > LIMIT.list) return `${name} darf höchstens ${LIMIT.list} Einträge haben. Teile den Inhalt auf mehrere Übungen auf.`;
  if (f.type === 'table' && (raw?.length > LIMIT.rows || raw?.some(r => r.length > LIMIT.cols))) return `Die Tabelle darf höchstens ${LIMIT.rows} Zeilen und ${LIMIT.cols} Spalten haben. Lösche etwas oder teile sie auf mehrere Übungen auf.`;
  return f.guard?.(v, d) || '';
}
const blankRow = fs => { const o = {}; for (const f of fs) o[f.k] = f.def ?? (f.type === 'list' ? Array.from({ length: Math.max(f.min || 0, 1) }, () => blankRow(f.fields)) : f.type === 'points' ? [] : f.type === 'table' ? Array.from({ length: 4 }, () => ['', '', '']) : f.type === 'bool' ? false : f.type === 'num' ? null : ''); return o; };
const blankData = fs => { const o = blankRow(fs); for (const f of fs) if (f.type === 'list') o[f.k] = Array.from({ length: f.min ? Math.max(f.min, 3) : 0 }, () => blankRow(f.fields)); return o; };

const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
/** Bilder werden verkleinert, damit Speicher und Dateien handlich bleiben. */
async function readImage(f, max = 1400) {
  if (!f.type.startsWith('image/')) throw Error('Das ist keine Bilddatei.'); const url = await readFile(f); if (f.type === 'image/svg+xml' || f.type === 'image/gif') return url;
  const im = new Image(); im.src = url; try { await im.decode(); } catch { throw Error('Dieses Bildformat kann der Browser nicht öffnen. Nimm JPG oder PNG.'); }
  const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = im.naturalWidth * s; c.height = im.naturalHeight * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .85);
}
async function readAV(f, kinds) { if (!kinds.some(k => f.type.startsWith(k + '/'))) throw Error('Dieser Dateityp passt hier nicht.'); if (f.size > 25e6) throw Error('Die Datei ist größer als 25 MB. Kürze sie oder verlinke sie.'); return readFile(f); }
const fileBtn = (label, accept, read, set) => { const i = h('input', { type: 'file', accept, onchange: async () => { try { if (i.files[0]) set(await read(i.files[0])); } catch (e) { toast(e.message || 'Die Datei konnte nicht gelesen werden.'); } i.value = ''; } }); return h('label.btn.file', label, i); };
let fid = 0;

/** Hinweis neben einem Knopf, der gesperrt ist, weil nichts mehr dazupasst. */
const fullNote = (is, text) => is && h('p.warn.limit', { role: 'status' }, text);
const listNote = n => fullNote(n >= LIMIT.list, `Mehr als ${LIMIT.list} Einträge passen nicht in eine Übung. Lege für weitere eine zweite an.`);

/** data-k verbindet das Feld mit seinem Pfad in den Daten, damit Fehlermeldungen es finden. */
function fieldUI(f, ...rest) { const el = buildField(f, ...rest); if (el) el.dataset.k = f.k; return el; }
function buildField(f, obj, root, changed, redraw) {
  const id = 'f' + ++fid, v = obj[f.k], set = x => { obj[f.k] = x; changed(); }, help = f.help && h('small.help', { id: id + 'h' }, f.help), lab = h('label', { for: id }, f.label), base = { id, 'aria-describedby': f.help ? id + 'h' : null };
  const wrap = (...k) => h('div.field', { class: 'f-' + f.type }, ...k);
  switch (f.type) {
    case 'text': return wrap(lab, h('input.in', { ...base, type: 'text', value: v ?? '', oninput: e => set(e.target.value) }), help);
    case 'num': return wrap(lab, h('input.in', { ...base, type: 'number', step: 'any', value: v ?? '', oninput: e => set(e.target.validity.badInput ? NaN : e.target.value === '' ? null : +e.target.value) }), help);
    case 'area': return wrap(lab, h('textarea.in', { ...base, rows: f.rows || 5, value: v ?? '', oninput: e => set(e.target.value) }), help);
    case 'bool': return wrap(h('label.checkbox', h('input', { type: 'checkbox', checked: !!v, onchange: e => set(e.target.checked) }), f.label), help);
    case 'select': return wrap(lab, h('select.in', { ...base, onchange: e => set(e.target.value) }, f.options.map(([a, b]) => h('option', { value: a, selected: a === v }, b))), help);
    case 'item': return itemUI(f, obj, id, changed);
    case 'pixels': { const old = pixRows(v), W = Math.max(12, ...old.map(r => r.length)), H = Math.max(10, old.length), g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => pixRows(v)[y]?.[x] || '0')); let c = '1', down = false; const pens = h('div.row', PAL.map((p, i) => h('button.pen', { type: 'button', 'aria-label': PALN[i], title: PALN[i], 'aria-pressed': i === 1, style: { background: p }, onclick: e => { c = String(i); [...pens.children].forEach(x => x.setAttribute('aria-pressed', x === e.currentTarget)); } }))); const put = b => { const [y, x] = b.dataset.p.split(',').map(Number); if (g[y][x] === c) return; g[y][x] = c; b.style.background = PAL[c]; set(g.map(r => r.join('')).join('\n')); }; const grid = h('div.pix.paint', { style: { '--n': W }, onpointerdown: e => { const b = e.target.closest('[data-p]'); if (b) { down = true; e.target.releasePointerCapture?.(e.pointerId); put(b); } }, onpointermove: e => { if (!down || !e.buttons) return down = false; const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-p]'); if (b && grid.contains(b)) put(b); }, onpointerup: () => down = false }, g.flatMap((r, y) => r.map((q, x) => h('button', { type: 'button', 'data-p': y + ',' + x, 'aria-label': `Zeile ${y + 1}, Spalte ${x + 1}`, style: { background: PAL[q] }, onclick: e => put(e.currentTarget) })))); return h('fieldset.field.f-list', h('legend', f.label), pens, grid); }
    case 'date': return wrap(lab, h('input.in', { ...base, type: 'date', value: v ?? '', oninput: e => set(e.target.value) }), help);
    case 'ref': { const s = h('select.in', { ...base, onchange: e => set(e.target.value) }), draw = () => { const cur = obj[f.k] || '', names = [...new Set((root[f.list] || []).map(r => squash(r[f.key])).filter(Boolean))]; if (cur && !names.includes(cur)) names.push(cur); fill(s, h('option', { value: '' }, f.none || 'Bitte wählen'), names.map(n => h('option', { value: n, selected: n === cur }, n))); }; s.addEventListener('focus', draw); s.addEventListener('pointerdown', () => document.activeElement !== s && draw()); draw(); return wrap(lab, s, help); }
    case 'app': { const list = allApps().filter(a => !TYPES[a.type].container), cur = v, s = h('select.in', { ...base, onchange: e => { if (e.target.value === '*') return set(cur); const a = findApp(e.target.value); set(a ? clone(slim(a)) : null); } }, h('option', { value: '' }, f.req ? 'Bitte wählen' : 'Keine Übung'), cur && h('option', { value: '*', selected: true }, `${cur.title} (eingebettet)`), list.map(a => h('option', { value: a.id }, `${a.title} (${TYPES[a.type].name})`))); return wrap(lab, s, h('small.help', 'Eigene Übungen legst du vorher an. Eingebettet wird eine Kopie. Spätere Änderungen am Original wirken sich hier nicht aus.')); }
    case 'image': { const box = h('div'); const draw = () => { const cur = obj[f.k]; fill(box, safeUrl(cur, 'image') && h('img.thumb', { src: safeUrl(cur, 'image'), alt: 'Vorschau' }), h('div.row', fileBtn(cur ? 'Anderes Bild wählen' : 'Bild hochladen', 'image/*', x => readImage(x, f.big ? 4096 : 1400), x => { set(x); draw(); redraw(); }), h('input.in', { id, type: 'url', placeholder: 'oder Bildadresse (https://…)', value: /^data:/.test(cur) ? '' : cur || '', onchange: e => { set(e.target.value.trim()); draw(); redraw(); } }))); }; draw(); return wrap(lab, box, help); }
    case 'av': { const inp = h('input.in', { ...base, type: 'text', value: /^data:/.test(v) ? 'Eigene Datei' : v || '', oninput: e => set(e.target.value.trim()) }); return wrap(lab, h('div.row', inp, fileBtn('Datei hochladen', (f.kinds || ['audio', 'video']).map(k => k + '/*').join(), x => readAV(x, f.kinds || ['audio', 'video']), x => { set(x); inp.value = 'Eigene Datei'; })), help); }
    case 'list': return listUI(f, obj, root, changed);
    case 'points': return pointsUI(f, obj, root, changed);
    case 'table': return tableUI(f, obj, changed, help);
  }
}
function itemUI(f, obj, id, changed) {
  const get = () => norm(obj[f.k]), put = p => { obj[f.k] = { ...get(), ...p }; changed(); }, extra = h('div.extras', { hidden: true }), sum = h('span.has');
  const mark = () => { const i = get(); sum.textContent = [i.img && 'Bild', i.aud && 'Ton', i.vid && 'Video', i.say && 'Vorlesen'].filter(Boolean).join(', '); };
  const draw = () => { const i = get(); mark(); fill(extra,
    h('div.row', i.img ? [h('img.thumb.s', { src: safeUrl(i.img, 'image'), alt: 'Vorschau' }), h('button.btn', { type: 'button', onclick: () => { put({ img: '' }); draw(); } }, 'Bild entfernen')] : [fileBtn('Bild hochladen', 'image/*', x => readImage(x), x => { put({ img: x }); draw(); }), h('input.in', { type: 'url', 'aria-label': 'Bildadresse', placeholder: 'oder Bildadresse (https://…)', onchange: e => { const u = safeUrl(e.target.value, 'image'); if (!u && e.target.value) return toast('Die Bildadresse muss mit https:// beginnen.'); put({ img: u }); draw(); } })]),
    h('div.row', i.aud ? [h('button.btn', { type: 'button', onclick: () => playSound(i.aud) }, 'Ton abspielen'), h('button.btn', { type: 'button', onclick: () => { put({ aud: '' }); draw(); } }, 'Ton entfernen')] : [fileBtn('Ton hochladen', 'audio/*', x => readAV(x, ['audio']), x => { put({ aud: x }); draw(); }), h('input.in', { type: 'text', 'aria-label': 'Tonadresse', placeholder: 'oder Adresse, oder Töne: tones: C4 E4 G4', onchange: e => { const x = e.target.value.trim(); if (x && !/^tones:/i.test(x) && !safeUrl(x, 'audio')) return toast('Die Tonadresse muss mit https:// beginnen.'); put({ aud: x }); draw(); } })]),
    h('div.row', h('input.in', { type: 'url', 'aria-label': 'YouTube-Adresse', placeholder: 'YouTube-Adresse', value: i.vid || '', onchange: e => { const x = e.target.value.trim(); if (x && !ytId(x)) return toast('Das ist keine YouTube-Adresse.'); put({ vid: x }); mark(); } })),
    h('div.row', h('select.in', { 'aria-label': 'Text vorlesen', onchange: e => { put({ say: e.target.value }); draw(); } }, [['', 'Text nicht vorlesen'], ['de-DE', 'Auf Deutsch vorlesen'], ['en-GB', 'Auf Englisch vorlesen'], ['fr-FR', 'Auf Französisch vorlesen'], ['es-ES', 'Auf Spanisch vorlesen'], ['it-IT', 'Auf Italienisch vorlesen'], ['tr-TR', 'Auf Türkisch vorlesen']].map(([a, b]) => h('option', { value: a, selected: a === (i.say || '') }, b))), i.say && h('label.checkbox', h('input', { type: 'checkbox', checked: !!i.hide, onchange: e => put({ hide: e.target.checked ? 1 : '' }) }), 'Text verstecken, nur hören'))); };
  const btn = h('button.btn.mini', { type: 'button', 'aria-expanded': 'false', onclick: () => { extra.hidden = !extra.hidden; btn.setAttribute('aria-expanded', !extra.hidden); if (!extra.hidden) draw(); } }, 'Bild oder Ton'); mark();
  return h('div.field.f-item', h('label', { for: id }, f.label), h('div.row', h('input.in', { id, type: 'text', value: get().t || '', oninput: e => put({ t: e.target.value }) }), btn), sum, extra, f.help && h('small.help', f.help));
}
function rowsUI(fields, row, root, changed) { const uis = fields.map(x => fieldUI(x, row, root, changed, () => uis.forEach(u => u.redraw?.()))); return uis; }
function listUI(f, obj, root, changed) {
  const box = h('div.list'), list = () => obj[f.k] ??= [], tools = i => box.querySelectorAll(':scope > .entry')[i]?.querySelectorAll(':scope > .entry-tools button');
  const draw = focus => { fill(box, list().map((r, i) => h('div.entry', { role: 'group', 'aria-label': `${f.label}, Nr. ${i + 1}` }, h('div.entry-fields', { class: 'n' + f.fields.length }, rowsUI(f.fields, r, root, changed)),
      h('div.entry-tools', h('button.btn.mini', { type: 'button', disabled: !i, 'aria-label': `Nr. ${i + 1} nach oben`, onclick: () => { list().splice(i - 1, 0, list().splice(i, 1)[0]); changed(); draw(); const t = tools(i - 1); (t[0].disabled ? t[1] : t[0]).focus({ preventScroll: true }); } }, '▲'), h('button.btn.mini', { type: 'button', 'aria-label': `Nr. ${i + 1} löschen`, onclick: () => { const [gone] = list().splice(i, 1); changed(); draw(); toast(`Nr. ${i + 1} gelöscht`, { label: 'Rückgängig', run: () => { if (!box.isConnected) return toast('Das lässt sich nicht mehr zurückholen.'); list().splice(Math.min(i, list().length), 0, gone); changed(); draw(); box.querySelectorAll(':scope > .entry')[i]?.querySelector('input,textarea,select')?.focus(); } }); (tools(Math.min(i, list().length - 1))?.[1] || box.querySelector(':scope > .add')).focus({ preventScroll: true }); } }, 'Löschen')))),
    listNote(list().length), h('button.btn.add', { type: 'button', disabled: list().length >= LIMIT.list, onclick: () => { list().push(blankRow(f.fields)); changed(); draw(true); } }, f.add)); if (focus) box.querySelectorAll(':scope > .entry')[list().length - 1]?.querySelector('input,textarea')?.focus(); };
  draw(); return h('fieldset.field.f-list', h('legend', f.label), f.help && h('small.help', f.help), box);
}
function pointsUI(f, obj, root, changed) {
  const box = h('div'); const pts = () => obj[f.k] ??= [];
  const draw = focus => { const src = safeUrl(obj[f.image], 'image'); if (!src) return fill(box, h('p.empty', 'Wähle zuerst ein Bild. Danach setzt du hier die Markierungen.')); let drag = null, moved = false;
    const img = h('img', { src, alt: 'Bild zum Markieren', draggable: 'false' }), at = e => { const r = img.getBoundingClientRect(), c = v => Math.round(Math.min(100, Math.max(0, v)) * 10) / 10; return { x: c((e.clientX - r.left) / r.width * 100), y: c((e.clientY - r.top) / r.height * 100) }; };
    const area = h('div.imgbox.setpoints', { onclick: e => { if (moved) { moved = false; return; } if (e.target.closest('.pin')) return; if (pts().length >= LIMIT.list) return toast(`Mehr als ${LIMIT.list} Markierungen passen nicht auf ein Bild.`); pts().push({ ...at(e), ...blankRow(f.fields) }); changed(); draw(true); }, onpointermove: e => { if (!drag) return; moved = true; Object.assign(drag.p, at(e)); drag.el.style.left = drag.p.x + '%'; drag.el.style.top = drag.p.y + '%'; }, onpointerup: () => { if (drag && moved) changed(); drag = null; } }, img,
      pts().map((p, i) => { const el = h('div.pin', { tabindex: 0, role: 'button', 'aria-label': `Markierung ${i + 1}, mit Pfeiltasten verschieben`, style: { left: p.x + '%', top: p.y + '%' }, onpointerdown: e => { moved = false; drag = { p, el }; area.setPointerCapture?.(e.pointerId); e.preventDefault(); }, onkeydown: e => { const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (a) { e.preventDefault(); p.x = Math.min(100, Math.max(0, p.x + a[0])); p.y = Math.min(100, Math.max(0, p.y + a[1])); el.style.left = p.x + '%'; el.style.top = p.y + '%'; changed(); } } }, String(i + 1)); return el; }));
    fill(box, h('small.help', 'Klicke ins Bild, um eine Markierung zu setzen. Zum Verschieben ziehen.'), area, pts().map((p, i) => h('div.entry', h('b.no', String(i + 1)), h('div.entry-fields', rowsUI(f.fields, p, root, changed)), h('div.entry-tools', h('button.btn.mini', { type: 'button', 'aria-label': `Markierung ${i + 1} löschen`, onclick: () => { pts().splice(i, 1); changed(); draw(); } }, 'Löschen')))),
      listNote(pts().length), h('button.btn.add', { type: 'button', disabled: pts().length >= LIMIT.list, onclick: () => { pts().push({ x: 50, y: 50, ...blankRow(f.fields) }); changed(); draw(true); } }, 'Markierung in der Mitte hinzufügen')); if (focus) [...box.querySelectorAll('.entry')].at(-1)?.querySelector('input')?.focus({ preventScroll: true }); };
  draw(); const el = h('fieldset.field.f-list', h('legend', f.label), box); el.redraw = draw; return el;
}
function tableUI(f, obj, changed, help) {
  const box = h('div'), t = () => obj[f.k]; const act = fn => () => { fn(); changed(); draw(); };
  const draw = () => fill(box, h('div.scroll', h('table.grid.edit', h('tbody', t().map((r, y) => h('tr', r.map((c, x) => h(y ? 'td' : 'th', h('input.in', { type: 'text', value: c, 'aria-label': y ? `Zeile ${y}, Spalte ${x + 1}` : `Überschrift ${x + 1}`, oninput: e => { r[x] = e.target.value; changed(); } }))), h('td.del', y > 0 && t().length > 2 && h('button.btn.mini', { type: 'button', 'aria-label': `Zeile ${y} löschen`, onclick: act(() => t().splice(y, 1)) }, 'Löschen'))))))),
    fullNote(t().length >= LIMIT.rows, `Mehr als ${LIMIT.rows} Zeilen (mit den Überschriften) passen nicht in eine Tabelle. Teile sie auf mehrere Übungen auf.`), fullNote(t()[0].length >= LIMIT.cols, `Mehr als ${LIMIT.cols} Spalten passen nicht in eine Tabelle. Teile sie auf mehrere Übungen auf.`),
    h('div.row', h('button.btn', { type: 'button', disabled: t().length >= LIMIT.rows, onclick: act(() => t().push(t()[0].map(() => ''))) }, 'Zeile hinzufügen'), h('button.btn', { type: 'button', disabled: t()[0].length >= LIMIT.cols, onclick: act(() => t().forEach(r => r.push(''))) }, 'Spalte hinzufügen'), h('button.btn', { type: 'button', disabled: t()[0].length <= 2, onclick: act(() => t().forEach(r => r.pop())) }, 'Letzte Spalte löschen')));
  draw(); return h('fieldset.field.f-list', h('legend', f.label), help, box);
}

/** Eingabetaste springt ins nächste Feld, statt das Formular abzuschicken. Gespeichert wird nur über den Knopf. */
function enterMoves(e) {
  const t = e.target; if (e.key !== 'Enter' || e.isComposing || !t.matches('input:not([type=checkbox],[type=file])')) return;
  e.preventDefault(); if (t.closest('.extras') || t.type === 'search') return t.blur();
  const all = [...e.currentTarget.querySelectorAll('input:not([type=checkbox],[type=file]),textarea,select')].filter(x => x.offsetParent && !x.closest('.extras')); all[all.indexOf(t) + 1]?.focus();
}

/** Sucht zu einem Pfad wie ['items', 1, 'q'] das Feld im Editor. */
function findField(scope, path) {
  let entry = null, el = null;
  for (const p of path) {
    if (typeof p === 'number') entry = [...el.querySelectorAll('.entry')].filter(x => x.parentElement.closest('[data-k]') === el)[p];
    else el = [...(entry || scope).querySelectorAll('[data-k]')].find(x => x.dataset.k === p && x.parentElement.closest('.entry') === entry);
    if (!el || (typeof p === 'number' && !entry)) return null;
  }
  return el;
}
/** Das Eingabefeld, in dem sich ein Mangel beheben lässt. */
function controlOf(el, p) {
  const text = [...el.querySelectorAll('input:not([type=checkbox],[type=file]),textarea,select')].filter(x => !x.closest('.extras'));
  return (p.check && el.querySelector('input[type=checkbox]')) || text.find(x => !x.value) || text[0] || el.querySelector('input,button');
}

let dirty = false;
window.addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
function editorView(main, app, isNew, draftKey = isNew ? 'neu/' + app.type : app.id) {
  const type = TYPES[app.type], prev = h('div'), msg = h('p.formerr', { role: 'alert' }), orig = clone(app); let player, timer, draftTimer, told = false; dirty = false;
  /* Ein Entwurf gilt nur, solange die Übung nicht inzwischen neuer gespeichert wurde. */
  const draft = Drafts.all[draftKey]; const restored = draft && draft.at > (app.updated || 0); if (restored) app = { ...clone(draft.app), data: { ...blankData(type.fields), ...clone(draft.app.data) } };
  const keepDraft = () => { if (!draftTimer) return; clearTimeout(draftTimer); draftTimer = null; Drafts.put(draftKey, { at: Date.now(), app: clone(app) }); };
  const onHide = () => document.visibilityState === 'hidden' && keepDraft(); document.addEventListener('visibilitychange', onHide); window.addEventListener('pagehide', keepDraft);
  const dropDraft = () => { clearTimeout(draftTimer); draftTimer = null; return Drafts.put(draftKey); };
  const snapshot = () => { const data = cleanData(type.fields, app.data); return { list: problems(type.fields, data, app.data), app: { ...app, data } }; };
  const allProblems = s => [...(squash(app.title) ? [] : [{ text: 'Gib der Übung einen Titel.', msg: 'Gib der Übung einen Titel.', path: ['title'], meta: true }]), ...s.list];
  /** Zeigt jeden Mangel direkt an seinem Feld. */
  const showProblems = list => {
    form.querySelectorAll('.fielderr').forEach(x => x.remove()); form.querySelectorAll('.invalid').forEach(x => x.classList.remove('invalid'));
    form.querySelectorAll('[aria-invalid]').forEach(x => { x.removeAttribute('aria-invalid'); const d = (x.getAttribute('aria-describedby') || '').split(' ').filter(i => i && !i.startsWith('err')).join(' '); d ? x.setAttribute('aria-describedby', d) : x.removeAttribute('aria-describedby'); });
    list.forEach((p, i) => { const el = findField(p.meta ? form : content, p.path); if (!el || el.classList.contains('invalid')) return; const c = controlOf(el, p), note = h('p.fielderr', { id: 'err' + i }, p.msg);
      el.classList.add('invalid'); const legend = el.querySelector(':scope>legend'); legend ? legend.after(note) : el.append(note); if (c) { p.control = c; c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', [c.getAttribute('aria-describedby'), note.id].filter(Boolean).join(' ')); } });
    msg.textContent = !list.length ? '' : list.length === 1 ? list[0].text : `${list.length} Angaben fehlen oder passen noch nicht. Als Erstes: ${list[0].text}`;
  };
  const preview = () => { player?.stop(); const s = snapshot(); if (told) showProblems(allProblems(s)); prev.className = ''; if (s.list.length) return fill(prev, h('p.empty', isNew && !dirty && !restored ? 'Hier siehst du deine Übung, sobald die ersten Inhalte eingetragen sind.' : s.list[0].text)); player = mountPlayer(prev, { ...s.app, title: app.title || 'Ohne Titel' }, { h: 'h2', edit: true }); };
  const changed = () => { dirty = true; msg.textContent = ''; clearTimeout(timer); timer = setTimeout(preview, 700); clearTimeout(draftTimer); draftTimer = setTimeout(keepDraft, 700); };
  const save = async e => { e.preventDefault(); const s = snapshot(), list = allProblems(s); told = list.length > 0; showProblems(list); if (told) { const c = list.find(p => p.control)?.control; c?.focus({ preventScroll: true }); c?.scrollIntoView({ block: 'center' }); return; }
    const now = Date.now(), rec = { ...slim(s.app), id: app.id || uid(), created: app.created || now, updated: now }; try { await Store.put('apps', rec.id, rec); } catch (x) { console.error(x); msg.textContent = 'Speichern hat nicht geklappt. Vielleicht ist der Browserspeicher voll oder im privaten Modus gesperrt.'; return; } await dropDraft(); dirty = false; toast(Store.broken ? NOT_KEPT : 'Gespeichert'); location.hash = '#/app/' + rec.id; };
  const meta = [{ k: 'title', type: 'text', label: 'Titel' }, { k: 'task', type: 'area', rows: 2, label: 'Aufgabenstellung' }], more = [{ k: 'subject', type: 'select', label: 'Fach', def: '', options: [['', 'Ohne Fach'], ...SUBJECTS.map(s => [s, s])] }, { k: 'level', type: 'select', label: 'Stufe', def: '', options: [['', 'Alle Stufen'], ...LEVELS.map(s => [s, s])] }, { k: 'hint', type: 'text', label: 'Tipp (freiwillig)' }, { k: 'success', type: 'text', label: 'Rückmeldung bei richtiger Lösung', help: 'Ohne Eingabe erscheint „Alles richtig!“' }];
  let uis = []; const redraw = () => uis.forEach(u => u.redraw?.());
  uis = type.fields.map(f => fieldUI(f, app.data, app.data, changed, redraw));
  const note = restored && h('div.warn.draft', { role: 'status' }, h('p', `Dein Entwurf vom ${new Date(draft.at).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} Uhr ist wieder da. Er ist noch nicht gespeichert.`), h('button.btn', { type: 'button', onclick: async () => { if (!confirm('Den Entwurf endgültig verwerfen?')) return; await dropDraft(); go(() => editorView(main, orig, isNew, draftKey)); } }, 'Entwurf verwerfen'));
  const content = h('section.content', h('h2', 'Inhalt'), uis);
  const form = h('form.editor', { onsubmit: save, onkeydown: enterMoves, novalidate: true }, h('div.type-line', pic(app.type), h('div', h('h1', isNew ? 'Übung erstellen' : 'Übung bearbeiten'), h('p', `${type.name}: ${type.desc}`))), note, meta.map(f => fieldUI(f, app, app, changed)), content, h('section', h('h2', 'Einordnung und Rückmeldung'), h('div.two', more.map(f => fieldUI(f, app, app, changed)))), h('div.savebar', h('button.btn.main', { type: 'submit' }, 'Übung speichern'), h('button.btn.to-preview', { type: 'button', onclick: () => side.scrollIntoView({ behavior: isCalm() ? 'auto' : 'smooth' }) }, 'Vorschau'), h('a.btn', { href: isNew ? '#/neu' : '#/app/' + app.id }, 'Abbrechen'), msg));
  const side = h('aside.preview', { 'aria-label': 'Vorschau' }, h('h2.sidehead', 'Vorschau'), prev); fill(main, h('div.wrap.edit-grid', form, side)); preview();
  return () => { keepDraft(); document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', keepDraft); clearTimeout(timer); player?.stop(); dirty = false; };
}
