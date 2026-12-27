'use strict';
/* Rätseln und Spielen */
const letters = w => squash(w).toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Legt Wörter so, dass sich möglichst viele kreuzen. Übrige Wörter kommen in eigene Zeilen darunter. */
function buildCrossword(words) {
  let best = null; const t0 = performance.now(); // Bei sehr vielen Wörtern genügen weniger Versuche, sonst steht die Seite still.
  for (let run = 0; run < 80 && (!run || performance.now() - t0 < 500); run++) {
    const g = new Map(), key = (x, y) => x + ',' + y, put = []; let cross = 0; const rest = shuffle(words.map((w, i) => ({ w, i }))).sort((a, b) => b.w.length - a.w.length + (Math.random() - .5) * 3);
    const lay = (o, x, y, dir) => { [...o.w].forEach((c, k) => g.set(key(x + (dir ? 0 : k), y + (dir ? k : 0)), c)); put.push({ ...o, x, y, dir }); };
    const score = (w, x, y, dir) => { const dx = dir ? 0 : 1, dy = dir ? 1 : 0; let s = 0; if (g.has(key(x - dx, y - dy)) || g.has(key(x + dx * w.length, y + dy * w.length))) return 0;
      for (let k = 0; k < w.length; k++) { const cx = x + dx * k, cy = y + dy * k, c = g.get(key(cx, cy)); if (c) { if (c !== w[k]) return 0; s++; } else if (g.has(key(cx + dy, cy + dx)) || g.has(key(cx - dy, cy - dx))) return 0; } return s; };
    lay(rest.shift(), 0, 0, 0); let stuck = 0;
    while (rest.length && stuck < rest.length) { const o = rest.shift(); let top = null; for (const [k, c] of g) { const [x, y] = k.split(',').map(Number); [...o.w].forEach((l, j) => { if (l !== c) return; for (const dir of [0, 1]) { const px = x - (dir ? 0 : j), py = y - (dir ? j : 0), s = score(o.w, px, py, dir); if (s && (!top || s + Math.random() * .5 > top.s)) top = { s, px, py, dir }; } }); }
      if (top && top.s < o.w.length) { lay(o, top.px, top.py, top.dir); cross += top.s; stuck = 0; } else { rest.push(o); stuck++; } }
    let ys = [...g.keys()].map(k => +k.split(',')[1]), xs = [...g.keys()].map(k => +k.split(',')[0]); const left = rest.length; rest.forEach(o => { const y = Math.max(...ys) + 2; lay(o, Math.min(...xs), y, 0); ys.push(y); });
    xs = [...g.keys()].map(k => +k.split(',')[0]); ys = [...g.keys()].map(k => +k.split(',')[1]); const x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0 + 1, H = Math.max(...ys) - y0 + 1, val = cross * 3 - left * 50 - Math.max(W, H) * 1.5 - W * .3;
    if (!best || val > best.val) best = { val, W, H, words: put.map(p => ({ ...p, x: p.x - x0, y: p.y - y0 })) };
  }
  let n = 0; const nums = {}; best.words.sort((a, b) => a.y - b.y || a.x - b.x || a.dir - b.dir).forEach(p => { const k = p.x + ',' + p.y; p.n = nums[k] ??= ++n; }); return best;
}
addType('crossword', { name: 'Kreuzworträtsel', group: 'spielen', desc: 'Wörter und Hinweise eingeben, das Gitter entsteht von selbst.', pic: '6,20,11,11,4 19,20,11,11,4 32,20,11,11,5 45,20,11,11,4 58,20,11,11,4 32,7,11,11,4 32,33,11,11,4 32,46,11,9,4',
  fields: [{ k: 'items', type: 'list', label: 'Wörter', add: 'Wort hinzufügen', min: 2, fields: [{ k: 'w', type: 'text', label: 'Lösungswort', req: true, check: w => letters(w).length > 1 ? '' : 'Lösungswörter brauchen mindestens zwei Buchstaben.' }, { k: 'q', type: 'item', label: 'Hinweis', req: true }] }],
  play(root, d, ctx) {
    const cw = buildCrossword(d.items.map(x => letters(x.w))), cells = {}; let cur = cw.words[0], tab = null; const K = (x, y) => x + ',' + y, posOf = (w, k) => K(w.x + (w.dir ? 0 : k), w.y + (w.dir ? k : 0));
    cw.words.forEach(w => [...w.w].forEach((c, k) => { const p = posOf(w, k), o = cells[p] ??= { c, ws: [] }; o.ws.push([w, k]); if (!k) o.n = w.n; }));
    const line = h('p.clue-now', { 'aria-live': 'polite' }); const show = () => { Object.values(cells).forEach(o => o.i.parentNode.classList.toggle('inword', o.ws.some(([w]) => w === cur))); fill(line, h('b', `${cur.n} ${cur.dir ? 'senkrecht' : 'waagerecht'}: `), media(d.items[cur.i].q)); root.querySelectorAll('.clues button').forEach(b => b.setAttribute('aria-current', b.dataset.k === cur.n + '/' + cur.dir)); };
    const goTo = (w, k) => { cur = w; cells[posOf(w, k)]?.i.focus(); show(); }, idx = o => o.ws.find(([w]) => w === cur)?.[1];
    const grid = h('div.cw', { style: { '--w': cw.W } });
    for (let y = 0; y < cw.H; y++) for (let x = 0; x < cw.W; x++) { const o = cells[K(x, y)]; if (!o) continue; const [w0] = o.ws[0];
      o.i = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': `Zeile ${y + 1}, Spalte ${x + 1}`, onfocus: () => { if (!o.ws.some(([w]) => w === cur)) cur = w0; show(); o.i.select(); }, onclick: () => { if (tab === o && o.ws.length > 1) { cur = o.ws.find(([w]) => w !== cur)[0]; show(); } tab = o; },
        oninput: () => { const v = letters(o.i.value).slice(-1); o.i.value = v; o.i.parentNode.classList.remove('ok', 'bad'); ctx.clear(); if (v) { tab = null; const k = idx(o); if (k + 1 < cur.w.length) cells[posOf(cur, k + 1)].i.focus(); } },
        onkeydown: e => { const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (a) { e.preventDefault(); const t = cells[K(x + a[0], y + a[1])]; if (t) { const w = t.ws.find(([w]) => w.dir === (a[1] ? 1 : 0)); if (w) cur = w[0]; t.i.focus(); } } if (e.key === 'Backspace' && !o.i.value) { const k = idx(o); if (k) { e.preventDefault(); const p = cells[posOf(cur, k - 1)].i; p.value = ''; p.focus(); } } } });
      grid.append(h('div.cell', { style: { 'grid-column': x + 1, 'grid-row': y + 1 } }, o.n && h('small', String(o.n)), o.i)); }
    const list = dir => { const l = cw.words.filter(w => w.dir === dir); return l.length > 0 && h('div', h('h3', dir ? 'Senkrecht' : 'Waagerecht'), h('ul', l.map(w => h('li', h('button', { type: 'button', 'data-k': w.n + '/' + w.dir, onclick: () => goTo(w, 0) }, h('b', w.n + ' '), itemText(d.items[w.i].q), ` (${w.w.length})`))))); };
    fill(root, line, h('div.cw-wrap', h('div.scroll', grid), h('div.clues', list(0), list(1)))); show();
    ctx.check(() => { let ok = 0, bad = 0; Object.values(cells).forEach(o => { o.i.parentNode.classList.remove('ok', 'bad'); if (o.i.value) o.i.parentNode.classList.add(o.i.value === o.c ? 'ok' : 'bad'); }); cw.words.forEach(w => { if ([...w.w].every((c, k) => cells[posOf(w, k)].i.value === c)) ok++; else if ([...w.w].some((c, k) => { const v = cells[posOf(w, k)].i.value; return v && v !== c; })) bad++; }); return { ok, total: cw.words.length, bad, open: cw.words.length - ok - bad }; });
  } });

function buildSearch(words, diag) {
  const dirs = diag ? [[1, 0], [0, 1], [1, 1], [1, -1]] : [[1, 0], [0, 1]], sum = words.reduce((s, w) => s + w.length, 0); let n = Math.max(...words.map(w => w.length), Math.ceil(Math.sqrt(sum * 1.9)), 6);
  for (; ; n++) for (let t = 0; t < 30; t++) { const g = Array.from({ length: n }, () => Array(n).fill('')), put = []; let ok = true;
    for (const w of [...words].sort((a, b) => b.length - a.length)) { let done = false; for (let k = 0; k < 150 && !done; k++) { const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)], x = Math.floor(Math.random() * n), y = Math.floor(Math.random() * n), ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1); if (ex >= n || ey >= n || ey < 0) continue; if ([...w].every((c, i) => { const v = g[y + dy * i][x + dx * i]; return !v || v === c; })) { [...w].forEach((c, i) => g[y + dy * i][x + dx * i] = c); put.push({ w, x, y, ex, ey }); done = true; } } if (!done) { ok = false; break; } }
    if (ok) { const pool = 'ENISRATDHULCGMOBWFKZPV'; g.forEach(r => r.forEach((c, i) => { if (!c) r[i] = pool[Math.floor(Math.random() * pool.length)]; })); return { g, put, n }; } }
}
addType('search', { name: 'Wortsuche', group: 'spielen', desc: 'Versteckte Wörter in einem Buchstabenfeld finden.', pic: '6,4,9,9,0 18,4,9,9,0 30,4,9,9,0 42,4,9,9,0 54,4,9,9,0 6,16,57,9,5,4 6,28,9,9,0 18,28,9,9,0 30,28,9,9,0 42,28,9,9,0 54,28,9,9,0 6,40,33,9,3,4 42,40,9,9,0 54,40,9,9,0',
  fields: [{ k: 'diag', type: 'bool', label: 'Wörter auch schräg verstecken' }, { k: 'items', type: 'list', label: 'Wörter', add: 'Wort hinzufügen', min: 1, fields: [{ k: 'w', type: 'text', label: 'Verstecktes Wort', req: true, check: w => letters(w).length < 2 ? 'Versteckte Wörter brauchen mindestens zwei Buchstaben.' : letters(w).length > 16 ? 'Versteckte Wörter dürfen höchstens 16 Buchstaben haben.' : '' }, { k: 'q', type: 'item', label: 'Hinweis', help: 'Leer lassen, um das Wort selbst zu zeigen' }] }],
  play(root, d, ctx) {
    const items = d.items.map(x => ({ w: letters(x.w), q: x.q, found: false })).filter((x, i, a) => a.findIndex(y => y.w === x.w) === i), { g, n } = buildSearch(items.map(x => x.w), d.diag); let from = null, count = 0, down = false, moved = false;
    const cells = g.flatMap((r, y) => r.map((c, x) => h('button', { type: 'button', 'data-x': x, 'data-y': y, 'aria-label': `${c}, Zeile ${y + 1}, Spalte ${x + 1}` }, c))), at = (x, y) => cells[y * n + x], grid = h('div.ws', { style: { '--n': n } }, cells), info = h('p.note', { 'aria-live': 'polite' }, 'Ziehe über ein Wort oder tippe den ersten und letzten Buchstaben an.');
    const list = h('ul.wordlist', items.map(x => x.li = h('li', hasItem(x.q) ? media(x.q) : x.w)));
    const path = (a, b) => { let dx = b[0] - a[0], dy = b[1] - a[1]; if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return []; const l = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx); dy = Math.sign(dy); return Array.from({ length: l + 1 }, (_, i) => at(a[0] + dx * i, a[1] + dy * i)); };
    const hi = p => cells.forEach(c => c.classList.toggle('on', p.includes(c))), xy = c => [+c.dataset.x, +c.dataset.y];
    const finish = to => { const p = path(from, to), s = p.map(c => c.textContent).join(''), r = [...s].reverse().join(''), x = items.find(x => !x.found && (x.w === s || x.w === r)); from = null; hi([]); if (!x) { if (p.length > 1) info.textContent = 'Das ist keines der gesuchten Wörter.'; return; }
      x.found = true; const col = ROD[[5, 3, 10, 2, 4, 9][count % 6]]; p.forEach(c => { c.classList.add('found'); c.style.setProperty('--rod', col); }); x.li.classList.add('found'); if (hasItem(x.q)) x.li.append(h('b', ' ' + x.w)); info.textContent = `${x.w} gefunden!`; if (++count === items.length) ctx.done({ ok: count, total: count, end: true }); };
    const cellAt = e => { const c = document.elementFromPoint(e.clientX, e.clientY); return cells.includes(c) ? c : null; };
    ctx.on(grid, 'pointerdown', e => { const c = cellAt(e); if (!c || e.button) return; e.target.releasePointerCapture?.(e.pointerId); down = true; moved = false; if (!from) { from = xy(c); hi([c]); down = 'first'; } });
    ctx.on(window, 'pointermove', e => { if (!down || !from) return; const c = cellAt(e); if (c && c !== at(...from)) { moved = true; const p = path(from, xy(c)); if (p.length) hi(p); } });
    ctx.on(window, 'pointerup', e => { if (!down) return; const c = cellAt(e), first = down === 'first'; down = false; if (!from) return; if (moved || !first) { if (c) finish(xy(c)); else { from = null; hi([]); } } });
    ctx.on(window, 'pointercancel', () => { down = false; from = null; hi([]); });
    ctx.on(grid, 'keydown', e => { const c = e.target; if (!cells.includes(c)) return; const [x, y] = xy(c), a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (a) { e.preventDefault(); const nx = x + a[0], ny = y + a[1]; if (nx >= 0 && ny >= 0 && nx < n && ny < n) at(nx, ny).focus(); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!from) { from = [x, y]; hi([c]); } else finish([x, y]); } });
    fill(root, info, h('div.cw-wrap', grid, list));
  } });

addType('spot', { name: 'Stelle finden', group: 'spielen', desc: 'Gesuchte Orte direkt im Bild oder auf der Karte antippen.', pic: '6,4,68,48,0,3 14,12,26,20,3 46,24,20,20,9 25,14,14,14,2,7 29,18,6,6,1,3',
  fields: [{ k: 'image', type: 'image', label: 'Bild oder Karte', req: true }, { k: 'tol', type: 'num', label: 'Erlaubter Abstand in Prozent der Bildbreite', def: 5, lo: 1, hi: 50 }, { k: 'points', type: 'points', image: 'image', label: 'Gesuchte Stellen', min: 1, fields: [{ k: 'a', type: 'item', label: 'Was soll gefunden werden?', req: true }] }],
  play(root, d, ctx) {
    const qs = shuffle(d.points); let i = 0, hit = 0, wait = false, cx = 50, cy = 50; const q = h('div.q', { 'aria-live': 'polite' }), st = h('div'), fb = h('p.note', { 'aria-live': 'polite' }, 'Tippe auf die gesuchte Stelle.'), dots = h('div'), aim = h('i.aim', { hidden: true }), img = h('img', { src: safeUrl(d.image, 'image'), alt: 'Bild, in dem Stellen gesucht werden', draggable: 'false' });
    const nx = h('button.btn.main', { type: 'button', hidden: true, onclick: () => { i++; ask(); box.focus({ preventScroll: true }); } }, 'Nächste Stelle'), ask = () => { wait = false; nx.hidden = true; fill(dots); fill(st, h('p.steps', `Stelle ${i + 1} von ${qs.length}`)); fill(q, media(qs[i].a)); fb.textContent = 'Tippe auf die gesuchte Stelle.'; };
    const guess = (x, y) => { if (wait) return; wait = true; const p = qs[i], r = img.getBoundingClientRect(), dist = Math.hypot(x - p.x, (y - p.y) * r.height / r.width), ok = dist <= (d.tol || 5); if (ok) hit++; fill(dots, h('i.dot.truth', { style: { left: p.x + '%', top: p.y + '%', '--r': 2 * (d.tol || 5) + '%' } }), h('i.dot', { class: ok ? 'hit' : 'miss', style: { left: x + '%', top: y + '%' } }));
      fb.textContent = ok ? 'Getroffen!' : 'Daneben. Der grüne Kreis zeigt die richtige Stelle.'; if (i + 1 < qs.length) nx.hidden = false; else ctx.done({ ok: hit, total: qs.length, end: true, text: hit === qs.length ? '' : `${hit} von ${qs.length} Stellen gefunden.` }); };
    const box = h('div.imgbox.spotbox', { tabindex: 0, role: 'application', 'aria-label': 'Bild. Mit Pfeiltasten zielen, mit Eingabetaste bestätigen.', onclick: e => { const r = img.getBoundingClientRect(); aim.hidden = true; guess((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); }, onkeydown: e => { const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = e.shiftKey ? 5 : 1; if (a) { e.preventDefault(); cx = Math.min(100, Math.max(0, cx + a[0] * s)); cy = Math.min(100, Math.max(0, cy + a[1] * s)); aim.hidden = false; aim.style.left = cx + '%'; aim.style.top = cy + '%'; } if (e.key === 'Enter') { e.preventDefault(); guess(cx, cy); } } }, img, dots, aim);
    fill(root, h('div.ask', st, q), box, h('div.ask', fb, nx)); ask();
  } });

addType('guess', { name: 'Wort erraten', group: 'spielen', desc: 'Buchstaben raten, bevor der Turm aus Stäben abgetragen ist.', pic: '20,44,40,8,10 24,34,32,8,6 28,24,24,8,2 32,14,16,8,4 36,5,8,7,5',
  fields: [{ k: 'lives', type: 'num', label: 'Erlaubte Fehlversuche', def: 8, lo: 1, hi: 10, int: true }, { k: 'items', type: 'list', label: 'Wörter', add: 'Wort hinzufügen', min: 1, fields: [{ k: 'w', type: 'text', label: 'Gesuchtes Wort', req: true, check: w => letters(w) ? '' : 'Das gesuchte Wort braucht mindestens einen Buchstaben.' }, { k: 'q', type: 'item', label: 'Hinweis' }] }],
  play(root, d, ctx) {
    const ws = shuffle(d.items), max = Math.min(10, Math.max(1, Math.round(d.lives) || 8)); let i = 0, hit = 0, key = () => { };
    const next = () => { const W = squash(ws[i].w).replace(/ß/g, 'ẞ').toUpperCase(), used = new Set(), extra = [...new Set([...W].filter(c => /[\p{L}\p{N}]/u.test(c) && !/[A-ZÄÖÜẞ]/.test(c)))]; let miss = 0, over = false;
      const word = h('p.guess', { 'aria-live': 'polite' }), tower = h('div.tower', { role: 'img' }), fb = h('p.note', { 'aria-live': 'polite' }), keys = h('div.keys', [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜẞ', ...extra].map(c => h('button', { type: 'button', 'data-c': c, onclick: () => key(c) }, c)));
      const draw = () => { fill(word, [...W].map(c => { const s = /[\p{L}\p{N}]/u.test(c), v = used.has(c); return h('span', { class: !s ? 'sep' : !v && over ? 'miss' : '' }, !s ? c : v || over ? c : '\u00a0'); })); fill(tower, Array.from({ length: max }, (_, j) => h('i', { class: j < miss ? 'gone' : '', style: { width: 28 + (j + 1) / max * 72 + '%', '--rod': ROD[[5, 4, 2, 6, 10, 9, 3, 8][j % 8]] } }))); tower.setAttribute('aria-label', `Noch ${max - miss} Fehlversuche`); };
      key = c => { const b = keys.querySelector(`[data-c="${CSS.escape(c)}"]`); if (over || !b || used.has(c)) return; used.add(c); b.disabled = true; if (W.includes(c)) b.classList.add('ok'); else { miss++; b.classList.add('bad'); }
        const won = [...W].every(c => !/[\p{L}\p{N}]/u.test(c) || used.has(c)); if (won || miss >= max) { over = true; if (won) hit++; fb.textContent = won ? 'Erraten!' : 'Der Turm ist abgetragen. Das Wort steht jetzt da.'; i++; if (i < ws.length) { const b = h('button.btn.main', { type: 'button', onclick: next }, 'Nächstes Wort'); fb.after(b); b.focus(); } else ctx.done({ ok: hit, total: ws.length, end: true, text: hit === ws.length ? '' : `${hit} von ${ws.length} Wörtern erraten.` }); } draw(); };
      draw(); fill(root, h('div.guess-wrap', h('div.ask', h('p.steps', `Wort ${i + 1} von ${ws.length}`), hasItem(ws[i].q) && h('div.q', media(ws[i].q)), word, fb), tower), keys); };
    ctx.on(document, 'keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || !root.isConnected) return; key(e.key === 'ß' ? 'ẞ' : e.key.toUpperCase()); });
    next();
  } });

addType('memo', { name: 'Memo', group: 'spielen', desc: 'Verdeckte Karten umdrehen und Paare finden.', pic: '6,6,15,20,4 24,6,15,20,5 42,6,15,20,4 60,6,15,20,4 6,30,15,20,4 24,30,15,20,4 42,30,15,20,5 60,30,15,20,4',
  fields: [{ k: 'pairs', type: 'list', label: 'Paare', add: 'Paar hinzufügen', min: 2, fields: [{ k: 'a', type: 'item', label: 'Karte 1', req: true }, { k: 'b', type: 'item', label: 'Karte 2', help: 'Leer lassen für zwei gleiche Karten' }] }],
  play(root, d, ctx) {
    const cs = shuffle(d.pairs.flatMap(p => [p.a, hasItem(p.b) ? p.b : p.a]).map(it => ({ it, me: itemKey(it) })));
    /* Noch nicht gefundene Paare. Kommt eine Karte in mehreren Paaren vor, zählt jede passende, und jedes Paar genau einmal. So geht das Spiel immer auf. */
    const todo = d.pairs.map(p => [itemKey(p.a), itemKey(hasItem(p.b) ? p.b : p.a)]), take = (x, y) => { const i = todo.findIndex(([a, b]) => (a === x && b === y) || (a === y && b === x)); if (i >= 0) todo.splice(i, 1); return i >= 0; };
    let open = [], moves = 0, found = 0, t = 0; const info = h('p.note', { 'aria-live': 'polite' }, 'Decke zwei Karten auf.');
    const hide = () => { open.forEach(c => { c.el.classList.remove('open'); c.el.setAttribute('aria-label', 'Verdeckte Karte'); }); open = []; };
    const flip = c => { if (c.done || open.includes(c)) return; if (open.length === 2) { hide(); t++; } open.push(c); c.el.classList.add('open'); c.el.setAttribute('aria-label', itemText(c.it)); const it = norm(c.it); if (it.aud) playSound(it.aud); else if (it.say) speak(it.t, it.say);
      if (open.length < 2) return; moves++; const [a, b] = open; if (take(a.me, b.me)) { a.done = b.done = true; [a, b].forEach(x => x.el.classList.add('done')); open = []; info.textContent = 'Ein Paar!'; if (++found === cs.length / 2) ctx.done({ ok: 1, total: 1, end: true, text: `Alle Paare in ${moves} Zügen gefunden.` }); } else { info.textContent = `${moves} ${moves === 1 ? 'Zug' : 'Züge'} bisher.`; const my = ++t; ctx.after(1500, () => { if (my === t) hide(); }); } };
    fill(root, info, h('div.memo', cs.map(c => c.el = h('div.mcard', { tabindex: 0, role: 'button', 'aria-label': 'Verdeckte Karte', onclick: () => flip(c), onkeydown: e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(c); } } }, h('div.back'), h('div.front', media(c.it))))));
  } });
