'use strict';
/* Zuordnen und Ordnen */

addType('pairs', { name: 'Paare verbinden', group: 'zuordnen', desc: 'Zwei Karten gehören zusammen: Text, Bild oder Ton.', pic: '6,8,22,14,2 30,8,22,14,3 6,32,22,14,4 52,32,22,14,5',
  fields: [{ k: 'pairs', type: 'list', label: 'Paare', add: 'Paar hinzufügen', min: 2, fields: [{ k: 'a', type: 'item', label: 'Karte 1', req: true }, { k: 'b', type: 'item', label: 'Karte 2', req: true }] },
    { k: 'extra', type: 'list', label: 'Karten ohne Partner (freiwillig)', add: 'Karte hinzufügen', min: 0, fields: [{ k: 'a', type: 'item', label: 'Karte', req: true }] }],
  play(root, d, ctx) {
    const C = {}; d.pairs.forEach((p, i) => { C['a' + i] = p.a; C['b' + i] = p.b; }); (d.extra || []).forEach((x, i) => C['x' + i] = x.a);
    const order = shuffle(Object.keys(C)), links = []; let marks = new Map();
    const good = (x, y) => d.pairs.some(p => (itemKey(p.a) === itemKey(C[x]) && itemKey(p.b) === itemKey(C[y])) || (itemKey(p.b) === itemKey(C[x]) && itemKey(p.a) === itemKey(C[y])));
    const free = id => { const i = links.findIndex(l => l.includes(id)); if (i >= 0) { marks.delete(links[i]); links.splice(i, 1); } };
    const mk = id => card(C[id], id, { 'data-drop': id });
    const draw = () => { const used = links.flat(); fill(root,
      links.length > 0 && h('div.linked', links.map(l => h('div.pair', { class: markCls(marks.get(l)) }, mk(l[0]), mk(l[1]), h('button.btn.mini', { type: 'button', 'aria-label': 'Paar trennen', onclick: () => { free(l[0]); ctx.clear(); draw(); } }, 'Trennen')))),
      h('div.pool', { 'data-drop': 'pool' }, order.filter(id => !used.includes(id)).map(mk), used.length === order.length && h('p.empty', 'Alle Karten sind verbunden.'))); };
    dnd(root, ctx, (a, b) => { free(a); if (b !== 'pool' && a !== b) { free(b); links.push([a, b]); } draw(); });
    ctx.check(() => { let ok = 0; links.forEach(l => { const g = good(...l); marks.set(l, g); if (g) ok++; }); draw(); const bad = links.length - ok; return { ok: Math.max(0, ok - links.filter(l => l.some(x => x[0] === 'x')).length), total: d.pairs.length, bad, open: Math.max(0, d.pairs.length - links.length) }; });
    draw();
  } });

/* Gemeinsame Mechanik: Karten aus einem Vorrat auf Ziele verteilen */
function assign(root, ctx, { cards, layout, correct, total, single }) {
  const at = {}, marks = {}, order = shuffle(Object.keys(cards));
  const mk = id => { const c = card(cards[id], id); const m = markCls(marks[id]); if (m) c.classList.add(m); return c; };
  const inZone = key => order.filter(id => at[id] === key).map(mk);
  const draw = () => { const rest = order.filter(id => at[id] == null); fill(root, layout(inZone), h('div.pool.dock', { role: 'group', 'data-drop': '', tabindex: 0, 'aria-label': 'Vorrat' }, rest.length ? rest.map(mk) : h('p.empty', 'Alle Karten sind verteilt.'))); };
  dnd(root, ctx, (id, key) => { if (single && key) order.forEach(o => { if (at[o] === key) { delete at[o]; delete marks[o]; } }); if (key) at[id] = key; else delete at[id]; delete marks[id]; draw(); });
  ctx.check(() => { let ok = 0; order.forEach(id => { delete marks[id]; if (at[id] != null) { marks[id] = correct(id, at[id]); if (marks[id]) ok++; } }); draw(); const n = total ?? order.length, set = order.filter(id => at[id] != null).length; return { ok, total: n, bad: set - ok, open: Math.max(0, n - set) }; });
  draw();
}

addType('groups', { name: 'In Gruppen sortieren', group: 'zuordnen', desc: 'Karten in zwei oder mehr Gruppen einordnen.', pic: '4,6,34,44,0,3 42,6,34,44,0,3 9,12,24,9,2 9,25,16,9,2 47,12,14,9,9 47,25,24,9,9 47,38,18,7,9',
  fields: [{ k: 'groups', type: 'list', label: 'Gruppen', add: 'Gruppe hinzufügen', min: 2, fields: [{ k: 'name', type: 'item', label: 'Name der Gruppe', req: true }, { k: 'items', type: 'list', label: 'Karten in dieser Gruppe', add: 'Karte hinzufügen', min: 1, fields: [{ k: 'a', type: 'item', label: 'Karte', req: true }] }] }],
  play(root, d, ctx) {
    const cards = {}; d.groups.forEach((g, i) => g.items.forEach((x, j) => cards[`g${i}_${j}`] = x.a));
    assign(root, ctx, { cards, correct: (id, k) => d.groups[+k.slice(1)].items.some(x => itemKey(x.a) === itemKey(cards[id])),
      layout: z => h('div.zones', d.groups.map((g, i) => h('section.zone', { 'data-drop': 'z' + i, tabindex: 0, style: { '--rod': ROD[[2, 9, 6, 4, 10, 8, 3][i % 7]] } }, h('h3', media(g.name)), h('div.pool', z('z' + i))))) });
  } });

addType('imagemap', { name: 'Bild beschriften', group: 'zuordnen', desc: 'Begriffe den richtigen Stellen auf einem Bild zuordnen.', pic: '6,4,68,48,0,3 16,30,22,16,3 44,20,22,26,6 20,20,9,9,2,5 50,10,9,9,2,5',
  fields: [{ k: 'image', type: 'image', label: 'Bild', req: true }, { k: 'points', type: 'points', image: 'image', label: 'Markierungen', min: 2, fields: [{ k: 'a', type: 'item', label: 'Beschriftung', req: true }] }],
  play(root, d, ctx) {
    const cards = {}; d.points.forEach((p, i) => cards['p' + i] = p.a);
    assign(root, ctx, { cards, single: true, correct: (id, k) => itemKey(d.points[+k.slice(1)].a) === itemKey(cards[id]),
      layout: z => h('div.imgbox', h('img', { src: safeUrl(d.image, 'image'), alt: 'Bild zum Beschriften', draggable: 'false' }), d.points.map((p, i) => { const c = z('n' + i); return h('div.pin', { role: 'group', 'data-drop': 'n' + i, 'data-single': true, tabindex: 0, 'aria-label': 'Stelle ' + (i + 1), class: c.length ? 'full' : '', style: { left: p.x + '%', top: p.y + '%' } }, c.length ? c : String(i + 1)); })) });
  } });

addType('matchtable', { name: 'Tabelle ordnen', group: 'zuordnen', desc: 'Durcheinandergeratene Felder an ihren Platz in der Tabelle bringen.', pic: '6,6,20,10,7 30,6,20,10,7 54,6,20,10,7 6,20,20,10,5 30,20,20,10,0 54,20,20,10,3 6,34,20,10,5 30,34,20,10,4 54,34,20,10,0',
  fields: [{ k: 'table', type: 'table', label: 'Tabelle', help: 'Die erste Zeile sind die Überschriften. Die erste Spalte steht fest, alle anderen Felder werden gemischt.', minRows: 2, minCols: 2 }],
  play(root, d, ctx) {
    const [head, ...rows] = d.table, cards = {}; rows.forEach((r, y) => r.forEach((c, x) => { if (x && squash(c)) cards[`c${y}_${x}`] = c; }));
    assign(root, ctx, { cards, single: true, correct: (id, k) => { const [y, x] = k.slice(1).split('_'); return squash(rows[y][x]) === squash(cards[id]); },
      layout: z => h('div.scroll', h('table.grid', h('thead', h('tr', head.map(t => h('th', { scope: 'col' }, t)))), h('tbody', rows.map((r, y) => h('tr', r.map((c, x) => !x ? h('th', { scope: 'row' }, c) : squash(c) ? h('td.slot', { 'data-drop': `s${y}_${x}`, 'data-single': true, tabindex: 0, 'aria-label': `${r[0]}, ${head[x]}` }, z(`s${y}_${x}`)) : h('td'))))))) });
  } });

addType('uncover', { name: 'Bild aufdecken', group: 'zuordnen', desc: 'Felder der richtigen Gruppe zuordnen und so ein Bild freilegen.', pic: '6,4,68,48,10,3 6,4,22,15,9 29,4,22,15,9 6,20,22,15,9 52,20,22,15,9 29,36,22,16,9 52,36,22,16,9',
  fields: [{ k: 'image', type: 'image', label: 'Verstecktes Bild', req: true }, { k: 'groups', type: 'list', label: 'Gruppen', add: 'Gruppe hinzufügen', min: 2, fields: [{ k: 'name', type: 'text', label: 'Name der Gruppe', req: true }, { k: 'items', type: 'area', label: 'Begriffe, einer pro Zeile', req: true }] }],
  play(root, d, ctx) {
    const tiles = shuffle(d.groups.flatMap((g, i) => g.items.split('\n').map(squash).filter(Boolean).map(t => ({ t, g: i })))); let cur = 0, miss = 0, open = 0;
    const cols = Math.max(2, Math.ceil(Math.sqrt(tiles.length * 1.2))), info = h('p.note');
    const tabs = h('div.seg', { role: 'group', 'aria-label': 'Gruppe wählen' }), say = m => info.textContent = m || `Wähle eine Gruppe und decke alle Felder auf, die dazu passen.`;
    const setCur = i => { cur = i; [...tabs.children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); };
    d.groups.forEach((g, i) => tabs.append(h('button.btn', { type: 'button', onclick: () => setCur(i) }, g.name)));
    const board = h('div.cover', { style: { '--cols': cols } }, h('img', { src: safeUrl(d.image, 'image'), alt: 'Verstecktes Bild' }), h('div.tiles', tiles.map(t => h('button.tile', { type: 'button', onclick: e => { const b = e.currentTarget;
      if (d.groups[cur].items.split('\n').some(x => squash(x) === t.t)) { b.classList.add('gone'); b.disabled = true; open++; say(`„${t.t}“ passt zu ${d.groups[cur].name}.`); if (open === tiles.length) ctx.done({ ok: 1, total: 1, end: true, text: miss ? `Bild freigelegt, mit ${miss} ${miss === 1 ? 'Fehlversuch' : 'Fehlversuchen'}.` : 'Bild ohne Fehler freigelegt!' }); }
      else { miss++; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); say(`„${t.t}“ gehört nicht zu ${d.groups[cur].name}.`); } } }, t.t))));
    fill(root, tabs, info, board); setCur(0); say();
  } });

addType('timeline', { name: 'Zahlenstrahl', group: 'ordnen', desc: 'Ereignisse, Zahlen oder Größen auf einer Achse eintragen.', pic: '4,38,72,4,7 10,34,3,12,7 32,34,3,12,7 54,34,3,12,7 70,34,3,12,7 14,8,18,12,2 38,20,18,10,10 56,6,18,12,3',
  fields: [{ k: 'min', type: 'num', label: 'Anfang der Achse', def: 0, need: true }, { k: 'max', type: 'num', label: 'Ende der Achse', def: 100, need: true }, { k: 'step', type: 'num', label: 'Abstand der Teilstriche', def: 10, lo: 0 }, { k: 'tol', type: 'num', label: 'Erlaubte Abweichung', def: 2, lo: 0 }, { k: 'unit', type: 'text', label: 'Einheit (freiwillig)' },
    { k: 'items', type: 'list', label: 'Einträge', add: 'Eintrag hinzufügen', min: 2, guard: (v, d) => { const x = v.find(x => x.v != null && d.min != null && d.max != null && (x.v < d.min || x.v > d.max)); return x ? `Der Wert ${x.v.toLocaleString('de-DE')} liegt nicht auf der Achse. Verlängere die Achse oder ändere den Wert.` : ''; }, fields: [{ k: 'a', type: 'item', label: 'Karte', req: true }, { k: 'v', type: 'num', label: 'Richtiger Wert', req: true }] }],
  play(root, d, ctx) {
    const { min, max } = d, span = max - min; if (!(span > 0)) throw Error('Achse'); const at = {}, marks = {}, order = shuffle(d.items.map((_, i) => 'e' + i)), cards = Object.fromEntries(d.items.map((x, i) => ['e' + i, x.a]));
    const dec = Math.max(0, ...d.items.map(x => (String(x.v).split('.')[1] || '').length)), prec = span <= 5 && !dec ? 2 : dec, unit = d.unit ? ' ' + d.unit : ''; const year = min >= 1000 && max <= 2200 && !dec;
    const fmt = v => (year ? String(v) : v.toLocaleString('de-DE', { maximumFractionDigits: 4 })) + unit; const round = v => Math.min(max, Math.max(min, +v.toFixed(prec)));
    const n = Math.min(40, Math.floor(span / (d.step > 0 ? d.step : span) + 1e-9)), step = span / (d.step > 0 ? d.step : span) > 40 ? span / 10 : (d.step > 0 ? d.step : span);
    const mk = (id, on) => { const c = card(cards[id], id); const m = markCls(marks[id]); if (m) c.classList.add(m); if (on) { c.setAttribute('aria-label', `${itemText(cards[id])}, steht bei ${fmt(at[id])}. Mit Pfeiltasten verschieben.`); c.append(h('b.val', fmt(at[id]))); ctx.on(c, 'keydown', e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); at[id] = round(at[id] + s * (e.shiftKey ? step : Math.max(10 ** -prec, +(span / 200).toFixed(prec)))); delete marks[id]; ctx.clear(); draw(); root.querySelector(`[data-drag="${id}"]`)?.focus({ preventScroll: true }); } }); } return c; };
    const draw = () => { const placed = order.filter(i => at[i] != null).sort((a, b) => at[a] - at[b]), ends = []; const keep = root.querySelector('.scroll')?.scrollLeft || 0;
      const ev = placed.map(id => { const x = (at[id] - min) / span * 100; let l = ends.findIndex(e => x - e > 17); if (l < 0) l = ends.length; ends[l] = x; return h('div.stem', { style: { left: x + '%', '--lane': l } }, mk(id, true)); });
      fill(root, h('div.scroll', h('div.axis', { role: 'group', 'data-drop': 'axis', 'data-free': true, tabindex: 0, 'aria-label': 'Achse', style: { '--lanes': Math.max(2, ends.length) } }, h('div.line', Array.from({ length: n + 1 }, (_, i) => h('span.tick', { style: { left: i * step / span * 100 + '%' } }, n <= 12 || i % Math.ceil(n / 10) === 0 ? h('small', fmt(+(min + i * step).toFixed(6))) : null)), ev))),
        h('div.pool.dock', { role: 'group', 'data-drop': '', 'aria-label': 'Vorrat' }, order.filter(i => at[i] == null).map(i => mk(i)), placed.length === order.length && h('p.empty', 'Alle Karten sind eingetragen. Zum Verschieben ziehen oder Pfeiltasten benutzen.')));
      root.querySelector('.scroll').scrollLeft = keep; };
    dnd(root, ctx, (id, key, ev) => { delete marks[id]; if (!key) delete at[id]; else { const r = root.querySelector('.line').getBoundingClientRect(); at[id] = round(ev && ev.clientX ? min + (ev.clientX - r.left) / r.width * span : (min + max) / 2); } draw(); });
    ctx.check(() => { let ok = 0; order.forEach(id => { if (at[id] == null) return; marks[id] = Math.abs(at[id] - d.items[+id.slice(1)].v) <= (d.tol || 0) + 1e-9; if (marks[id]) ok++; }); draw(); const set = order.filter(id => at[id] != null).length; return { ok, total: order.length, bad: set - ok, open: order.length - set }; });
    draw();
  } });

addType('order', { name: 'Reihenfolge', group: 'ordnen', desc: 'Karten in die richtige Abfolge bringen.', pic: '6,6,20,9,2 6,18,34,9,4 6,30,50,9,6 6,42,68,9,10',
  fields: [{ k: 'items', type: 'list', label: 'Karten in richtiger Reihenfolge', add: 'Karte hinzufügen', min: 3, fields: [{ k: 'a', type: 'item', label: 'Karte', req: true }] }],
  play(root, d, ctx) {
    const cards = d.items.map(x => x.a); let o = shuffleHard(cards.map((_, i) => i)), marks = null;
    const move = (from, to) => { if (to < 0 || to >= o.length) return; const [x] = o.splice(from, 1); o.splice(to, 0, x); marks = null; ctx.clear(); draw(); };
    const step = (from, to) => { glide(root, () => move(from, to), { moved: 'o' + o[from] }); const [up, down] = root.querySelectorAll('.sort li')[to].querySelectorAll('.updown button'), b = to < from ? up : down; (b.disabled ? (b === up ? down : up) : b).focus({ preventScroll: true }); };
    const draw = () => fill(root, h('ol.sort', o.map((c, i) => { const id = 'o' + c, m = marks && markCls(marks[i]);
      return h('li', { class: m || '' }, h('span.no', String(i + 1)), card(cards[c], id, { 'data-drop': id }), h('span.updown', h('button.btn.mini', { type: 'button', disabled: !i, 'aria-label': 'Nach oben', onclick: () => step(i, i - 1) }, '▲'), h('button.btn.mini', { type: 'button', disabled: i === o.length - 1, 'aria-label': 'Nach unten', onclick: () => step(i, i + 1) }, '▼'))); })));
    dnd(root, ctx, (a, b) => { if (b) move(o.indexOf(+a.slice(1)), o.indexOf(+b.slice(1))); });
    ctx.check(() => { marks = o.map((c, i) => itemKey(cards[c]) === itemKey(cards[i])); draw(); const ok = marks.filter(Boolean).length; return { ok, total: o.length, bad: o.length - ok }; });
    draw();
  } });

addType('estimate', { name: 'Schätzfrage', group: 'ordnen', desc: 'Werte mit dem Regler schätzen. Je näher dran, desto mehr Punkte.', pic: '4,30,72,5,0 4,30,44,5,10 42,22,12,20,7,3 10,8,8,8,3 60,8,14,8,2',
  fields: [{ k: 'items', type: 'list', label: 'Fragen', add: 'Frage hinzufügen', min: 1, fields: [{ k: 'q', type: 'item', label: 'Frage', req: true }, { k: 'v', type: 'num', label: 'Richtiger Wert', req: true }, { k: 'min', type: 'num', label: 'Regler von', def: 0, need: true }, { k: 'max', type: 'num', label: 'Regler bis', def: 100, need: true }, { k: 'unit', type: 'text', label: 'Einheit' }] }],
  play(root, d, ctx) {
    let i = 0, pts = 0; const f = (x, u) => x.toLocaleString('de-DE', { maximumFractionDigits: 3 }) + (u ? ' ' + u : '');
    const next = () => { const q = d.items[i], lo = Math.min(q.min ?? 0, q.v), top = Math.max(q.max ?? 100, q.v), hi = top > lo ? top : lo + 10, whole = [q.v, lo, hi].every(Number.isInteger) && hi - lo >= 10;
      const out = h('output.big'), r = h('input', { type: 'range', min: lo, max: hi, step: whole ? 1 : (hi - lo) / 500, 'aria-label': 'Schätzwert' }); r.value = (lo + hi) / 2; const upd = () => out.textContent = f(+r.value, q.unit); r.addEventListener('input', upd); upd();
      const fb = h('p.note', { 'aria-live': 'polite' }), wrap = h('div.range', r); const go = h('button.btn.main', { type: 'button', onclick: () => { const off = Math.abs(r.value - q.v) / (hi - lo), p = off < .005 ? 100 : Math.max(0, Math.round(100 - off * 250)); pts += p; r.disabled = true;
        wrap.append(h('i.truth', { style: { left: `calc(${(q.v - lo) / (hi - lo)} * (100% - 28px) + 14px)` } })); fb.textContent = `Richtig ist ${f(q.v, q.unit)}. Das gibt ${p} von 100 Punkten.`; i++;
        go.replaceWith(i < d.items.length ? nx : ''); if (i >= d.items.length) ctx.done({ ok: Math.round(pts / 10), total: d.items.length * 10, end: true, text: `${pts} von ${d.items.length * 100} Punkten.` }); else nx.focus(); } }, 'Schätzung abgeben');
      const nx = h('button.btn.main', { type: 'button', onclick: next }, 'Nächste Frage');
      fill(root, h('div.ask', steps(i, d.items.length), h('div.q', media(q.q)), out, wrap, h('div.ends', h('span', f(lo, q.unit)), h('span', f(hi, q.unit))), fb, go)); };
    next();
  } });
const steps = (i, n) => h('p.steps', `Frage ${i + 1} von ${n}`);
