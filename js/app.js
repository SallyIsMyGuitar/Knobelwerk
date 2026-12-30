'use strict';
/* Seiten und Navigation */
const main = document.getElementById('main'); let leave = null, lastHash = location.hash, routeNo = 0;
/** Adresse, Name, Kurzform für schmale Anzeigen */
const NAV = [['#/entdecken', 'Übungen entdecken', 'Entdecken'], ['#/neu', 'Übung erstellen', 'Erstellen'], ['#/sammlungen', 'Sammlungen', 'Sammlungen'], ['#/meine', 'Meine Übungen', 'Meine']];
/** Leer heißt: nicht über GitHub Pages veröffentlicht. */
const VERSION = document.querySelector('meta[name=version]')?.content || 'Entwicklung';
const logoMark = () => h('span.mark', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
const logo = () => h('a.logo', { href: '#/' }, logoMark(), 'Knobelwerk');
const allApps = () => [...Object.values(Store.apps).sort((a, b) => b.updated - a.updated), ...SAMPLES];
const search = (q = '') => { const i = h('input.in', { type: 'search', placeholder: 'Übungen suchen', 'aria-label': 'Übungen suchen', value: q }); return h('form.search', { role: 'search', onsubmit: e => { e.preventDefault(); location.hash = '#/entdecken?q=' + encodeURIComponent(i.value); } }, i, h('button.btn.main', { type: 'submit' }, 'Suchen')); };

/** quiet: Ansicht für geteilte Links, nur mit Logo. Wer die Übung lösen soll, braucht hier kein Menü. */
function chrome(path, quiet) {
  document.body.classList.toggle('is-quiet', !!quiet);
  const isOn = u => path === u.slice(1) || path.startsWith(u.slice(1) + '/') || path.startsWith(u.slice(1) + '?');
  fill(document.getElementById('top'), h('header.top', h('div.wrap', quiet ? h('span.logo', logoMark(), 'Knobelwerk') : logo(), !quiet && h('nav', { 'aria-label': 'Hauptmenü' }, NAV.map(([u, t, s]) => h('a', { href: u, 'aria-current': isOn(u) ? 'page' : null }, h('span.long', t), h('span.short', { 'aria-hidden': 'true' }, s)))))));
  fill(document.getElementById('foot'), h('footer.foot', h('div.wrap', h('p', quiet ? 'Knobelwerk kommt ohne Konto, Werbung und Tracking aus.' : 'Deine Übungen liegen nur in diesem Browser. Es gibt kein Konto, keine Werbung und kein Tracking.'), h('a', { href: '#/hilfe' }, 'Hilfe und Datenschutz'), !quiet && h('p.version', 'Version ', VERSION))));
}
const appRow = a => h('a.app-row', { href: '#/app/' + a.id }, pic(a.type), h('span.a-main', h('strong', a.title), h('span', a.task || TYPES[a.type].desc)), h('span.a-meta', h('span', TYPES[a.type].name), a.subject && h('span', a.subject), a.level && h('span', a.level)), Store.done[a.id] && h('span.a-done', 'Erledigt'));

/* ---------- Startseite mit Stäbchenaufgabe ---------- */
function rodGame() {
  const lens = [7, 2, 5, 4, 1, 8, 3, 6, 9]; let used = [], solved = new Set(); const slot = h('div.slot'), say = h('p.say', { 'aria-live': 'polite' }), pool = h('div.rods'), again = h('button.btn', { type: 'button', hidden: true, onclick: () => { used = []; glide(game, draw, { key: 'data-rod' }); pool.querySelector('button:not(:disabled)')?.focus(); } }, 'Noch eine Zehn legen');
  const rod = (n, on, i) => h('button.rod', { type: 'button', 'data-rod': n, style: { '--n': n, '--rod': ROD[n], '--i': i || 0 }, class: n === 1 || n === 5 || n === 3 ? 'light' : '', 'aria-label': `Stab ${n}`, onclick: on }, h('span', String(n)));
  const draw = note => { const sum = used.reduce((a, b) => a + b, 0); fill(slot, used.map((n, i) => rod(n, () => { if (sum === 10) return; used = used.filter(x => x !== n); glide(game, draw, { key: 'data-rod', moved: n }); }, i)));
    fill(pool, lens.map(n => { const b = rod(n, () => { if (sum + n > 10) return draw(`Der Stab ${n} ist zu lang. Es fehlen nur noch ${10 - sum}.`); used.push(n); glide(game, draw, { key: 'data-rod', moved: n }); pool.querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); }); if (used.includes(n)) { b.disabled = true; b.classList.add('taken'); b.removeAttribute('data-rod'); } else if (sum === 10) b.disabled = true; return b; }));
    if (sum === 10) { solved.add([...used].sort().join('+')); say.textContent = `${used.join(' + ')} = 10. ${solved.size > 1 ? `Schon ${solved.size} verschiedene Wege gefunden!` : 'Passt genau!'}`; again.hidden = false; slot.classList.add('full'); slot.style.setProperty('--k', used.length); } else { again.hidden = true; slot.classList.remove('full'); say.textContent = note || (sum ? `${used.join(' + ')} = ${sum}. Es fehlen noch ${10 - sum}.` : 'Lege Stäbe aneinander, bis sie so lang sind wie die Zehn.'); } };
  const game = h('div.rodgame', { role: 'group', 'aria-label': 'Aufgabe zum Ausprobieren' }, h('div.ten', { style: { '--rod': ROD[10] } }, h('span', '10')), slot, h('div.under', say, again), pool); draw(); return game;
}
/** Werkzeuge, mit denen man ohne Vorwissen anfangen kann. */
const STARTERS = ['quiz', 'pairs', 'cloze', 'groups', 'flip', 'memo', 'order', 'crossword'];
const toolCard = t => h('div.tool', h('a.tool-main', { href: '#/neu/' + t.id }, pic(t.id), h('strong', t.name), h('span', t.desc)), h('a.try', { href: '#/app/beispiel-' + t.id, 'aria-label': `Beispiel ansehen: ${t.name}` }, 'Beispiel ansehen'));
const toolGroups = (tag = 'h3') => GROUPS.map(g => h('section.tgroup', { 'data-g': g.id, style: { '--rod': g.color } }, h(tag, { tabindex: -1 }, g.name), h('div.tools', Object.values(TYPES).filter(t => t.group === g.id).map(toolCard))));
function home() {
  fill(main, h('section.hero', h('div.wrap', h('div.hero-text', h('h1', 'Übungen, die man anfassen kann.'), h('p', 'Such dir eine Übung aus oder bau in wenigen Minuten eine eigene. Mit ' + Object.keys(TYPES).length + ' Werkzeugen, vom Lückentext bis zum 360-Grad-Rundgang.'), h('div.row', h('a.btn.main', { href: '#/neu' }, 'Übung erstellen'), h('a.btn', { href: '#/entdecken' }, 'Übungen entdecken'))), rodGame())),
    h('section.wrap', h('h2', 'Zum Ausprobieren'), h('div.app-list', ['race', 'climb', 'crossword', 'film', 'uncover'].map(t => appRow(findApp('beispiel-' + t)))), h('p', h('a', { href: '#/entdecken' }, 'Alle Übungen ansehen'))),
    h('section.wrap', h('h2', 'Womit möchtest du üben lassen?'), h('div.tools.four', STARTERS.map(id => toolCard(TYPES[id]))), h('p', h('a', { href: '#/neu' }, `Alle ${Object.keys(TYPES).length} Werkzeuge ansehen`))));
}
/** „Klasse 5 bis 7“ soll auch bei der Suche nach „Klasse 6“ erscheinen. */
const gradesIn = level => { const [, a, b] = String(level || '').match(/(\d+) bis (\d+)/) || []; return a ? Array.from({ length: b - a + 1 }, (_, i) => +a + i).join(' ') : ''; };
function discover(params) {
  const st = { q: params.get('q') || '', s: params.get('fach') || '', l: params.get('stufe') || '', t: params.get('werkzeug') || '' }, out = h('div.app-list'), count = h('p.note', { 'aria-live': 'polite' });
  /* Suche und Filter stehen in der Adresse, damit „Zurück“ aus einer Übung wieder zur selben Liste führt. */
  const remember = () => { const p = new URLSearchParams(Object.entries({ q: st.q, fach: st.s, stufe: st.l, werkzeug: st.t }).filter(x => x[1])).toString(); lastHash = '#/entdecken' + (p && '?' + p); history.replaceState(null, '', lastHash); };
  const reset = h('button.btn', { type: 'button', onclick: () => { remember(Object.assign(st, { q: '', s: '', l: '', t: '' })); discover(new URLSearchParams()); main.querySelector('input[type=search]').focus(); } }, 'Filter zurücksetzen');
  const draw = () => { const words = st.q.toLowerCase().split(/\s+/).filter(Boolean), r = allApps().filter(a => (!st.s || a.subject === st.s) && (!st.l || a.level === st.l) && (!st.t || a.type === st.t) && words.every(w => `${a.title} ${a.task} ${a.subject} ${a.level} ${gradesIn(a.level)} ${TYPES[a.type].name}`.toLowerCase().includes(w)));
    count.textContent = r.length === 1 ? '1 Übung' : `${r.length} Übungen`; fill(out, r.length ? r.map(appRow) : [h('p.empty', 'Dazu gibt es noch keine Übung. Setze die Filter zurück oder ', h('a', { href: '#/neu' }, 'erstelle selbst eine'), '.'), reset]); };
  const sel = (k, label, opts) => h('label', label, h('select.in', { onchange: e => { st[k] = e.target.value; remember(); draw(); } }, h('option', { value: '' }, 'Alle'), opts.map(([a, b]) => h('option', { value: a, selected: a === st[k] }, b))));
  fill(main, h('div.wrap.page', h('h1', 'Übungen entdecken'), h('div.filters', h('label.grow', 'Suche', h('input.in', { type: 'search', value: st.q, placeholder: 'zum Beispiel Verben', oninput: e => { st.q = e.target.value; remember(); draw(); } })), sel('s', 'Fach', SUBJECTS.map(s => [s, s])), sel('l', 'Stufe', LEVELS.map(s => [s, s])), sel('t', 'Werkzeug', Object.values(TYPES).map(t => [t.id, t.name]))), count, out)); draw();
}
function chooser() {
  const gs = toolGroups('h2'), no = h('p.empty', { hidden: true }, 'Kein Werkzeug gefunden. Versuche ein anderes Wort.'), last = [...new Set(Object.values(Store.apps).sort((a, b) => b.updated - a.updated).map(a => a.type))].slice(0, 4);
  const quick = (name, ids) => h('section.tgroup', { style: { '--rod': ROD[10] } }, h('h2', name), h('div.tools.four', ids.map(id => toolCard(TYPES[id]))));
  const jump = h('nav.jump', { 'aria-label': 'Zu einer Gruppe springen' }, gs.map((g, i) => h('button.btn.mini', { type: 'button', style: { '--rod': GROUPS[i].color }, onclick: () => { g.scrollIntoView({ behavior: isCalm() ? 'auto' : 'smooth' }); g.querySelector('h2').focus({ preventScroll: true }); } }, GROUPS[i].name)));
  const start = h('div', last.length > 0 && quick('Zuletzt verwendet', last), quick('Gut für den Anfang', STARTERS), h('h2.alltools', `Alle ${Object.keys(TYPES).length} Werkzeuge`), jump);
  gs.at(-1).classList.add('aside'); gs.at(-1).querySelector('h2').after(h('p.note', 'Helfer für die Stunde. Das sind keine Übungen zum Lösen.'));
  const filter = e => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0; start.hidden = w.length > 0;
    gs.forEach((g, i) => { let k = 0; const ts = Object.values(TYPES).filter(t => t.group === GROUPS[i].id); g.querySelectorAll('.tool').forEach((el, j) => { const t = ts[j], hay = `${t.name} ${t.desc} ${GROUPS[i].name} ${KEYWORDS[t.id] || ''}`.toLowerCase(); el.hidden = !w.every(x => hay.includes(x)); if (!el.hidden) k++; }); g.hidden = !k; n += k; }); no.hidden = n > 0; };
  fill(main, h('div.wrap.page', h('h1', 'Übung erstellen'), h('p.lead', 'Wähle ein Werkzeug. Die Inhalte trägst du im nächsten Schritt ein und siehst dabei sofort die Vorschau.'), h('input.in.toolsearch', { type: 'search', placeholder: 'Werkzeug suchen, zum Beispiel Vokabeln oder Bild', 'aria-label': 'Werkzeug suchen', oninput: filter }), start, gs, no));
}

/** Meldung statt „Gespeichert“, wenn der Browser keine Datenbank erlaubt. */
const NOT_KEPT = 'Dieser Browser speichert nichts dauerhaft. Sichere die Übung über „Teilen“ als Datei.';

/* ---------- Teilen ---------- */
const isLocal = () => location.protocol === 'file:' || /^(localhost|127\.|\[::1\])/.test(location.hostname);
async function shareDialog(title, payload, file) {
  let code = ''; try { code = await pack(payload); } catch (e) { console.warn(e); } // Ohne CompressionStream bleibt der Weg über die Datei.
  const base = location.href.split('#')[0], url = base + '#/t/' + code, long = url.length > 8000, qr = code && url.length <= 1500 ? qrCanvas(url) : null; const d = h('dialog.dialog', { 'aria-labelledby': 'share-title' });
  const copy = (label, text, cls = '') => h('button.btn', { class: cls, type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(text); toast('Kopiert'); } catch { toast('Kopieren nicht möglich. Markiere den Text und kopiere ihn selbst.'); } } }, label);
  const embed = `<iframe src="${base}#/e/${code}" width="100%" height="600" style="border:0" allowfullscreen title="${title.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"></iframe>`;
  fill(d, h('h2', { id: 'share-title' }, `„${title}“ teilen`), isLocal() && h('p.warn', 'Knobelwerk läuft gerade nur auf diesem Computer. Link, QR-Code und Einbettung funktionieren für andere erst, wenn der Ordner auf einem Webserver liegt. Als Datei kannst du die Übung sofort weitergeben.'),
    !code ? h('p', 'Dieser Browser kann keine Links erzeugen. Aktualisiere ihn oder gib die Übung als Datei weiter.') : long ? h('p', 'Diese Übung enthält Bilder oder Töne und ist für einen Link zu groß. Gib sie als Datei weiter.') : [h('label', 'Link', h('textarea.in', { rows: 3, readonly: true, onfocus: e => e.target.select() }, url)), copy('Link kopieren', url, 'main'), qr ? h('div.qrbox', qr) : h('p.note', 'Für einen gut lesbaren QR-Code ist der Inhalt zu umfangreich.'), h('label', 'Code zum Einbetten in eine Webseite oder Lernplattform', h('textarea.in', { rows: 3, readonly: true, onfocus: e => e.target.select() }, embed)), copy('Code kopieren', embed)],
    h('div.row.end', h('button.btn', { type: 'button', onclick: () => download(fileName(title) + '.json', JSON.stringify(file)) }, 'Als Datei speichern'), h('button.btn', { type: 'button', onclick: () => d.close() }, 'Fertig')));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
const appFile = a => ({ knobelwerk: 1, apps: [slim(a)] }), colPack = c => { const as = c.apps.map(findApp).filter(Boolean); return { c: { id: c.id, title: c.title, desc: c.desc }, a: as.map(slim) }; };

function appView(a, o = {}) {
  const box = h('div'), own = !!Store.apps[a.id]; const p = mountPlayer(box, a, { onDone: async r => { if (a.id && r.ok >= r.total) { try { await Store.put('done', a.id, Date.now()); } catch { } o.solved?.(); } } });
  if (o.embed) { fill(main, h('div.embed', box)); return p.stop; }
  /* Wer einen geteilten Link öffnet, soll üben. Teilen und Übernehmen stehen deshalb zugeklappt darunter. */
  const teacher = row => o.shared ? h('details.teacher', h('summary.btn', 'Für Lehrkräfte'), row) : row;
  const copy = () => { const c = { ...clone(slim(a)), title: a.title + (o.shared ? '' : ' (Kopie)') }; chrome('/neu'); go(() => editorView(main, c, true, 'vorlage/' + appKey(a))); };
  fill(main, h('div.wrap.page', o.before, box, h('div.under-app', h('p', [TYPES[a.type].name, a.subject, a.level].filter(Boolean).join(', ')), teacher(h('div.row', own && h('a.btn', { href: '#/bearbeiten/' + a.id }, 'Bearbeiten'), h('button.btn', { type: 'button', onclick: () => shareDialog(a.title, slim(a), appFile(a)) }, o.before ? 'Diese Übung teilen' : 'Teilen'),
    o.shared && h('button.btn', { type: 'button', onclick: async () => { const id = uid(); await Store.put('apps', id, { ...slim(a), id, created: Date.now(), updated: Date.now() }); toast(Store.broken ? NOT_KEPT : 'In „Meine Übungen“ gespeichert'); location.hash = '#/app/' + id; } }, 'In meine Übungen übernehmen'), h('button.btn', { type: 'button', onclick: copy }, 'Als Vorlage verwenden'), o.shared && h('a.btn', { href: '#/' }, 'Knobelwerk öffnen')))), o.after)); return p.stop;
}
function go(fn) { leave?.(); leave = fn() || null; window.scrollTo(0, 0); }

/* ---------- Sammlungen ---------- */
function colsView() { const cs = [...Object.values(Store.cols), ...SAMPLE_COLS]; fill(main, h('div.wrap.page', h('div.headline', h('h1', 'Sammlungen'), h('a.btn.main', { href: '#/sammlung-neu' }, 'Sammlung erstellen')), h('p.lead', 'Eine Sammlung fasst mehrere Übungen zu einem Lernweg zusammen.'), h('div.col-list', cs.map(c => { const as = c.apps.map(findApp).filter(Boolean), done = as.filter(a => Store.done[a.id]).length; return h('a.col', { href: '#/sammlung/' + c.id }, h('strong', c.title), h('span', c.desc), progress(as.length, done), h('span', `${done} von ${as.length} erledigt`)); })))); }
const progress = (n, done, cur = -1) => h('span.score.small', { 'aria-hidden': 'true' }, Array.from({ length: Math.max(1, n) }, (_, i) => h('i', { class: (i < done ? 'hit' : '') + (i === cur ? ' cur' : '') })));
function colView(c, apps, idx, link, extra) {
  if (!apps.length) return fill(main, h('div.wrap.page', h('h1', c.title), h('p.empty', 'Diese Sammlung enthält keine Übungen mehr.'), extra)); idx = Math.min(apps.length - 1, Math.max(0, Math.trunc(idx) || 0)); const keys = colKeys(c, apps), solved = i => Store.done[keys[i]];
  const tabs = h('ol.path'), draw = () => fill(tabs, apps.map((a, i) => h('li', h('a', { href: link(i), 'aria-current': i === idx ? 'step' : null, class: solved(i) ? 'done' : '' }, h('b', String(i + 1)), a.title, solved(i) && h('span.a-done', 'Erledigt'))))); draw();
  return appView({ ...apps[idx], id: keys[idx] }, { solved: draw, shared: !apps[idx].id, before: h('div.col-head', h('h1.small', c.title), c.desc && h('p', c.desc), tabs), after: h('div.row.end', idx > 0 && h('a.btn', { href: link(idx - 1) }, 'Vorherige Übung'), idx < apps.length - 1 && h('a.btn.main', { href: link(idx + 1) }, 'Nächste Übung'), extra) });
}
function colEditor(c) {
  c = clone(c); const list = h('div'), pool = h('div.pick'), msg = h('p.formerr', { role: 'alert' }); let q = '';
  const draw = () => { const mv = (i, d) => { c.apps.splice(i + d, 0, c.apps.splice(i, 1)[0]); dirty = true; draw(); const b = list.querySelectorAll('li')[i + d].querySelectorAll('button'), t = b[d < 0 ? 0 : 1]; (t.disabled ? b[d < 0 ? 1 : 0] : t).focus({ preventScroll: true }); };
    fill(list, c.apps.length ? h('ol.sort', c.apps.map((id, i) => { const a = findApp(id); return a && h('li', h('span.no', String(i + 1)), h('span.card.flat', a.title), h('span.updown', h('button.btn.mini', { type: 'button', disabled: !i, 'aria-label': 'Nach oben', onclick: () => mv(i, -1) }, '▲'), h('button.btn.mini', { type: 'button', disabled: i === c.apps.length - 1, 'aria-label': 'Nach unten', onclick: () => mv(i, 1) }, '▼'), h('button.btn.mini', { type: 'button', onclick: () => { c.apps.splice(i, 1); dirty = true; draw(); (list.querySelectorAll('li')[Math.min(i, c.apps.length - 1)]?.querySelector('button:last-child') || pool.querySelector('button'))?.focus({ preventScroll: true }); } }, 'Entfernen'))); })) : h('p.empty', 'Füge unten Übungen hinzu.'));
    fill(pool, allApps().filter(a => !c.apps.includes(a.id) && a.title.toLowerCase().includes(q)).map(a => h('button', { type: 'button', onclick: e => { c.apps.push(a.id); dirty = true; const at = [...pool.children].indexOf(e.currentTarget); draw(); (pool.children[at] || pool.lastElementChild)?.focus({ preventScroll: true }); } }, pic(a.type), h('span', h('strong', a.title), h('small', TYPES[a.type].name)), h('b', 'Hinzufügen')))); };
  c.apps = c.apps.filter(findApp); draw(); const ch = () => dirty = true;
  fill(main, h('form.wrap.page.editor', { onkeydown: enterMoves, onsubmit: async e => { e.preventDefault(); if (!squash(c.title)) return msg.textContent = 'Gib der Sammlung einen Titel.'; if (!c.apps.length) return msg.textContent = 'Füge mindestens eine Übung hinzu.'; c.id ??= uid(); try { await Store.put('cols', c.id, c); } catch { return msg.textContent = 'Speichern hat nicht geklappt.'; } dirty = false; toast(Store.broken ? NOT_KEPT : 'Gespeichert'); location.hash = '#/sammlung/' + c.id; } }, h('h1', c.id ? 'Sammlung bearbeiten' : 'Sammlung erstellen'), fieldUI({ k: 'title', type: 'text', label: 'Titel' }, c, c, ch), fieldUI({ k: 'desc', type: 'text', label: 'Beschreibung' }, c, c, ch), h('h2', 'Übungen in der Sammlung'), list, h('h2', 'Übung hinzufügen'), h('input.in', { type: 'search', 'aria-label': 'Übungen filtern', placeholder: 'Übungen filtern', oninput: e => { q = e.target.value.toLowerCase(); draw(); } }), pool, h('div.savebar', h('button.btn.main', { type: 'submit' }, 'Sammlung speichern'), h('a.btn', { href: '#/sammlungen' }, 'Abbrechen'), msg))); return () => { dirty = false; };
}

/* ---------- Meine Übungen ---------- */
/** Texte aus einer Sicherung übernehmen. map ordnet alten Übungs-ids die neuen zu. Vorhandene Texte bleiben stehen, Unbrauchbares fällt weg. */
function importNotes(texts, map) {
  if (!Notes.valid(texts)) return 0;
  const have = new Set(Notes.keys()); let n = 0;
  for (const [key, raw] of Object.entries(texts)) {
    const [id, ...rest] = key.split('/'), to = Object.hasOwn(map, id) ? map[id] : /^(beispiel|geteilt)-/.test(id) ? id : null, k = to && [to, ...rest].join('/');
    if (!k || have.has(k)) continue; const val = cleanNotes(raw, rest.length ? null : findApp(to)?.type);
    if (Object.keys(val).length && Notes.set(k, val)) n++;
  }
  return n;
}
/** Liest eine Übungsdatei oder Sicherung ein und liefert die Meldung dazu. Was es hier schon genauso gibt, wird nicht verdoppelt. */
async function importFile(text) {
  const had = Old.now(); let j; try { j = JSON.parse(text); } catch { } if (!j || typeof j !== 'object' || Array.isArray(j)) return 'Das ist keine Knobelwerk-Datei.';
  const list = v => Array.isArray(v) ? v : [], now = Date.now(), map = Object.create(null); let n = 0, bad = 0, same = 0, full = false;
  /* Jede vorhandene Übung kann nur einmal als Doppel gelten. Zwei gleiche Übungen in der Datei bleiben also zwei. */
  const content = a => JSON.stringify(slim(a)), have = Object.values(Store.apps).map(a => [content(a), a.id]);
  for (const a of list(j.apps)) {
    let x; try { x = checkApp(a); } catch (e) { console.warn(e); bad++; continue; }
    const i = have.findIndex(([c]) => c === content(x)); let id = i >= 0 ? have.splice(i, 1)[0][1] : null;
    if (id) same++; else { id = uid(); try { await Store.put('apps', id, { ...x, id, created: now, updated: now }); n++; } catch (e) { console.warn(e); full = true; break; } }
    if (typeof a.id === 'string') map[a.id] = id;
  }
  const colKey = c => JSON.stringify([c.title, c.desc, c.apps]), known = new Set(Object.values(Store.cols).map(colKey)); let cols = 0;
  if (!full) for (const c of list(j.cols)) {
    const apps = list(c?.apps).map(i => map[i] || (SAMPLES.some(s => s.id === i) ? i : null)).filter(Boolean); if (!apps.length) continue;
    const id = uid(), x = { id, title: String(c.title || 'Sammlung'), desc: String(c.desc || ''), apps }; if (known.has(colKey(x))) continue;
    try { await Store.put('cols', id, x); cols++; } catch (e) { console.warn(e); full = true; break; }
  }
  if (j.done && typeof j.done === 'object') for (const [k, at] of Object.entries(j.done)) { const id = map[k] || (/^(beispiel|geteilt)-/.test(k) ? k : null); if (id && Number.isFinite(at) && !Store.done[id]) try { await Store.put('done', id, at); } catch { } }
  const texts = importNotes(j.texts, map); Old.set([...Old.list(), ...Old.now().filter(k => !had.includes(k) && (!Array.isArray(j.old) || j.old.includes(k)))]);
  const word = (k, one, many) => `${k} ${k === 1 ? one : many}`;
  const parts = [n && word(n, 'Übung', 'Übungen'), cols && word(cols, 'Sammlung', 'Sammlungen')].filter(Boolean).join(' und ');
  if (full) return `Der Browserspeicher ist voll.${parts ? ` Nur ${parts} eingelesen.` : ' Es wurde nichts eingelesen.'}`;
  if (parts) return `${parts} eingelesen${same ? `, ${same} schon vorhanden` : ''}${bad ? `, ${bad} fehlerhaft` : ''}`;
  if (texts) return 'Eingegebene Texte eingelesen'; if (same) return 'Alles aus dieser Datei ist schon vorhanden.';
  return 'Die Datei enthält keine lesbaren Übungen.';
}
/** Hinweis, solange der Browser die Daten von sich aus löschen darf. */
function storageNote() {
  const p = h('p.warn', { hidden: true }, 'Dieser Browser kann gespeicherte Daten löschen, wenn du Knobelwerk länger nicht öffnest. Auf iPad und iPhone hilft: in Safari „Teilen“ und dann „Zum Home-Bildschirm“ wählen und Knobelwerk von dort starten. Speichere vorher eine Sicherung und lies sie dort wieder ein.');
  isPersisted().then(ok => p.hidden = ok); return p;
}
function mine() {
  const as = Object.values(Store.apps).sort((a, b) => b.updated - a.updated), cs = Object.values(Store.cols);
  const del = (s, x) => h('button.btn', { type: 'button', onclick: async () => { if (!confirm(`„${x.title}“ endgültig löschen?${s === 'apps' ? ' Eingegebene Texte und der Lernstand dieser Übung werden mitgelöscht.' : ''} Das lässt sich nicht rückgängig machen.`)) return; await Store.put(s, x.id, undefined); if (s === 'apps') { Notes.remove(x.id); Drafts.put(x.id); await Store.put('done', x.id, undefined); } toast('Gelöscht'); mine(); } }, 'Löschen');
  const imp = fileBtn('Datei einlesen', '.json,application/json', f => f.text(), async t => { toast(await importFile(t)); mine(); });
  fill(main, h('div.wrap.page', h('div.headline', h('h1', 'Meine Übungen'), h('a.btn.main', { href: '#/neu' }, 'Übung erstellen')), Store.broken && h('p.warn', 'Dieser Browser erlaubt gerade kein Speichern. Verlasse den privaten Modus, damit Übungen erhalten bleiben.'), Store.damaged > 0 && h('p.warn', `${Store.damaged === 1 ? 'Ein beschädigter Eintrag wird' : Store.damaged + ' beschädigte Einträge werden'} nicht angezeigt. Lies eine Sicherung ein, falls dir etwas fehlt.`),
    as.length ? h('div.app-list', as.map(a => h('div.own', appRow(a), h('div.row', h('a.btn', { href: '#/bearbeiten/' + a.id }, 'Bearbeiten'), h('button.btn', { type: 'button', onclick: () => shareDialog(a.title, slim(a), appFile(a)) }, 'Teilen'), del('apps', a))))) : h('p.empty', 'Hier erscheinen deine eigenen Übungen. ', h('a', { href: '#/neu' }, 'Erstelle die erste'), ' oder lies eine Datei ein.'),
    cs.length > 0 && [h('h2', 'Meine Sammlungen'), h('div.app-list', cs.map(c => h('div.own', h('a.app-row', { href: '#/sammlung/' + c.id }, h('span.a-main', h('strong', c.title), h('span', c.desc))), h('div.row', h('a.btn', { href: '#/sammlung-bearbeiten/' + c.id }, 'Bearbeiten'), del('cols', c)))))],
    h('h2', 'Sichern und übertragen'), h('p', 'Alles liegt nur in diesem Browser. Speichere ab und zu eine Sicherung, vor allem bevor du Browserdaten löschst oder das Gerät wechselst. Die Sicherung enthält auch alle Texte, die in diesem Browser in Übungen eingegeben wurden. Zum Weitergeben einzelner Übungen nimm „Teilen“.'), !Store.broken && storageNote(), h('div.row', h('button.btn', { type: 'button', disabled: !as.length && !cs.length && !Notes.keys().length, onclick: () => download('knobelwerk-sicherung.json', JSON.stringify({ knobelwerk: 1, apps: as, cols: cs, texts: Notes.all(), done: { ...Store.done }, old: Old.list() })) }, 'Sicherung speichern'), imp)));
}
const helpPage = () => fill(main, h('div.wrap.page.prose', h('h1', 'Hilfe und Datenschutz'), h('h2', 'Karten bewegen'), h('p', 'Karten kannst du ziehen. Oder du tippst erst die Karte an und dann das Ziel. Mit der Tastatur geht es über Tabulator und Eingabetaste.'), h('h2', 'Bild, Ton und Vorlesen'), h('p', 'Fast jedes Feld im Editor hat den Knopf „Bild oder Ton“. Dort lädst du Dateien hoch, verlinkst ein YouTube-Video oder lässt den Text vorlesen. Eigene Tonfolgen schreibst du als „tones: C4 E4 G4“.'), h('h2', 'Mehrere richtige Antworten'), h('p', 'Trenne erlaubte Schreibweisen mit einem senkrechten Strich, zum Beispiel „Fluss|Strom“.'), h('h2', 'Teilen'), h('p', 'Der Inhalt einer Übung steckt vollständig im Link. Wer den Link hat, kann die Übung spielen, und auch die Lösungen lassen sich daraus auslesen. Für Prüfungen ist das nicht geeignet.'), h('h2', 'Welche Daten gespeichert werden'), h('p', 'Übungen, Sammlungen, Lernstand und angefangene Entwürfe speichert Knobelwerk nur in deinem Browser. Daten gehen erst dann an andere Anbieter, wenn eine Übung verlinkte Bilder oder Dateien enthält oder du ein YouTube-Video startest. Zum Vorlesen nutzt Knobelwerk die Sprachausgabe deines Browsers. Je nach Stimme wird der Text dafür an den Anbieter des Browsers übertragen. Dasselbe gilt für die Spracherkennung in „Sprich die Antwort“. Tonaufnahmen, Fragebögen und geschriebene Texte bleiben auf deinem Gerät.')));
const missing = (t = 'Diese Seite gibt es nicht.') => fill(main, h('div.wrap.page', h('h1', 'Nicht gefunden'), h('p', t), h('a.btn.main', { href: '#/entdecken' }, 'Übungen entdecken')));

async function route() {
  if (location.hash === lastHash && leave) return; if (dirty && !confirm('Deine Änderungen sind noch nicht gespeichert. Trotzdem verlassen?')) { history.replaceState(null, '', lastHash || '#/'); return; }
  const no = ++routeNo; lastHash = location.hash; leave?.(); leave = null; document.querySelectorAll('dialog').forEach(d => d.remove()); const path = location.hash.slice(1) || '/', [p, qs] = path.split('?'), [, a, b, c] = p.split('/'); const embed = a === 'e'; if (!embed) chrome(path, a === 't'); document.body.classList.toggle('is-embed', embed); let out;
  if (!a) home(); else if (a === 'entdecken') discover(new URLSearchParams(qs)); else if (a === 'neu') { if (!b) chooser(); else if (Object.hasOwn(TYPES, b)) out = editorView(main, { type: b, title: '', task: '', subject: '', level: '', hint: '', success: '', data: blankData(TYPES[b].fields) }, true); else missing(); }
  else if (a === 'bearbeiten') { const x = Store.apps[b]; x ? out = editorView(main, { ...clone(x), data: { ...blankData(TYPES[x.type].fields), ...clone(x.data) } }) : missing('Diese Übung ist in diesem Browser nicht gespeichert.'); }
  else if (a === 'app') { const x = findApp(b); x ? out = appView(x) : missing('Diese Übung ist in diesem Browser nicht gespeichert.'); }
  else if (a === 'sammlungen') colsView(); else if (a === 'sammlung-neu') out = colEditor({ title: '', desc: '', apps: [] }); else if (a === 'sammlung-bearbeiten' && Store.cols[b]) out = colEditor(Store.cols[b]);
  else if (a === 'sammlung') { const x = findCol(b); if (x) out = colView(x, x.apps.map(findApp).filter(Boolean), +c, i => `#/sammlung/${b}/${i}`, [Store.cols[b] && h('a.btn', { href: '#/sammlung-bearbeiten/' + b }, 'Sammlung bearbeiten'), h('button.btn', { type: 'button', onclick: () => { const k = colPack(x), apps = x.apps.map(findApp).filter(Boolean); shareDialog(x.title, k, { knobelwerk: 1, apps: apps.map(y => ({ ...slim(y), id: y.id })), cols: [{ title: x.title, desc: x.desc, apps: apps.map(y => y.id) }] }); } }, 'Sammlung teilen')]); else missing('Diese Sammlung ist in diesem Browser nicht gespeichert.'); }
  else if (a === 't' || a === 'e') { try { const x = await unpack(b); if (no !== routeNo) return; if (x.c) { const as = x.a.map(a => checkApp(a)), col = { id: /^[\w-]{1,64}$/.test(x.c.id) ? x.c.id : '', title: String(x.c.title || 'Sammlung'), desc: String(x.c.desc || '') }; await Old.adopt(as, colKeys(col, as)); if (no !== routeNo) return; out = colView(col, as, +c, i => `#/${a}/${b}/${i}`); } else out = appView(checkApp(x), { shared: true, embed }); } catch (e) { console.warn(e); if (no === routeNo) missing(!window.DecompressionStream ? 'Dieser Browser ist zu alt für geteilte Links. Aktualisiere ihn oder nimm einen anderen.' : 'Der Link ist unvollständig oder beschädigt. Kopiere ihn noch einmal ganz.'); } }
  else if (a === 'meine') mine(); else if (a === 'hilfe') helpPage(); else missing();
  leave = out || (() => { }); document.title = (main.querySelector('h1')?.textContent && a ? main.querySelector('h1').textContent + ' – ' : '') + 'Knobelwerk'; window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
Promise.all([Store.init(), Drafts.init()]).then(() => { Old.init(); if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) keepStorage(); leave = null; route(); });
