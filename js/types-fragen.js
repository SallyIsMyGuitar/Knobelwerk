'use strict';
/* Fragen beantworten */
const Q4 = [{ k: 'q', type: 'item', label: 'Frage', req: true }, { k: 'a', type: 'text', label: 'Richtige Antwort', req: true }, { k: 'w1', type: 'text', label: 'Falsche Antwort 1', req: true }, { k: 'w2', type: 'text', label: 'Falsche Antwort 2' }, { k: 'w3', type: 'text', label: 'Falsche Antwort 3' }];
const choices = q => shuffle([q.a, q.w1, q.w2, q.w3].filter(x => squash(x)).map((t, i) => ({ t, ok: i === 0 })));

addType('quiz', { name: 'Auswahlquiz', group: 'fragen', desc: 'Fragen mit einer oder mehreren richtigen Antworten.', pic: '6,5,68,9,9 6,20,9,9,3 19,20,44,9,0 6,32,9,9,0 19,32,50,9,0 6,44,9,9,3 19,44,36,9,0',
  fields: [{ k: 'shuffle', type: 'bool', label: 'Fragen mischen', def: true }, { k: 'items', type: 'list', label: 'Fragen', add: 'Frage hinzufügen', min: 1, fields: [{ k: 'q', type: 'item', label: 'Frage', req: true }, { k: 'answers', type: 'list', label: 'Antworten', add: 'Antwort hinzufügen', min: 2, check: a => a.some(x => x.ok) ? '' : 'Markiere bei jeder Frage mindestens eine Antwort als richtig.', fields: [{ k: 'a', type: 'item', label: 'Antwort', req: true }, { k: 'ok', type: 'bool', label: 'richtig' }] }] }],
  play(root, d, ctx) {
    const qs = d.shuffle ? shuffle(d.items) : d.items; let i = 0, hit = 0;
    const next = () => { const q = qs[i], multi = q.answers.filter(a => a.ok).length > 1, ans = shuffle(q.answers), pick = new Set(), fb = h('p.note', { 'aria-live': 'polite' }, multi ? 'Mehrere Antworten sind richtig.' : '');
      const bs = ans.map((a, j) => h('div.choice', { role: multi ? 'checkbox' : 'radio', 'aria-checked': 'false', tabindex: 0, onkeydown: e => { if (e.target === e.currentTarget && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.currentTarget.click(); } }, onclick: () => { if (go.dataset.done) return; if (!multi) pick.clear(); pick.has(j) ? pick.delete(j) : pick.add(j); bs.forEach((b, x) => b.setAttribute('aria-checked', pick.has(x))); go.disabled = !pick.size; } }, media(a.a)));
      const go = h('button.btn.main', { type: 'button', disabled: true, onclick: () => { if (go.dataset.done) return next(); go.dataset.done = 1; const ok = ans.every((a, j) => !!a.ok === pick.has(j)); if (ok) hit++;
        bs.forEach((b, j) => { if (ans[j].ok) b.classList.add('ok'); else if (pick.has(j)) b.classList.add('bad'); }); fb.textContent = ok ? 'Richtig!' : 'Nicht ganz. Die richtige Lösung ist grün markiert.'; i++;
        if (i < qs.length) go.textContent = 'Nächste Frage'; else { go.remove(); ctx.done({ ok: hit, total: qs.length, end: true, text: hit === qs.length ? '' : `${hit} von ${qs.length} Fragen richtig.` }); } } }, 'Antwort prüfen');
      fill(root, h('div.ask', steps(i, qs.length), h('div.q', media(q.q)), h('div.choices', { role: multi ? 'group' : 'radiogroup', 'aria-label': 'Antworten' }, bs), fb, go)); };
    next();
  } });

addType('typequiz', { name: 'Antwortquiz', group: 'fragen', desc: 'Fragen beantworten, indem man die Lösung eintippt.', pic: '6,5,68,9,9 6,22,68,14,0,3 11,26,30,6,7 44,25,2,8,2 52,42,22,9,6',
  fields: [{ k: 'strict', type: 'bool', label: 'Groß- und Kleinschreibung beachten' }, { k: 'items', type: 'list', label: 'Fragen', add: 'Frage hinzufügen', min: 1, fields: [{ k: 'q', type: 'item', label: 'Frage', req: true }, { k: 'a', type: 'text', label: 'Antwort', help: 'Mehrere erlaubte Antworten mit | trennen', req: true, guard: altGuard }] }],
  play(root, d, ctx) {
    const qs = shuffle(d.items); let i = 0, hit = 0;
    const next = () => { const q = qs[i], inp = h('input.in', { type: 'text', 'aria-label': 'Deine Antwort', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), fb = h('p.note', { 'aria-live': 'polite' }); let done = false;
      const go = h('button.btn.main', { type: 'submit' }, 'Antwort prüfen');
      fill(root, h('form.ask', { onsubmit: e => { e.preventDefault(); if (done) return next(); if (!squash(inp.value)) return inp.focus(); done = true; const ok = matches(inp.value, q.a, d.strict); if (ok) hit++; inp.classList.add(ok ? 'ok' : 'bad'); inp.readOnly = true; fb.textContent = ok ? 'Richtig!' : `Richtig wäre: ${firstOf(q.a)}`; i++;
        if (i < qs.length) { go.textContent = 'Nächste Frage'; go.focus(); } else { go.remove(); ctx.done({ ok: hit, total: qs.length, end: true, text: hit === qs.length ? '' : `${hit} von ${qs.length} Fragen richtig.` }); } } }, steps(i, qs.length), h('div.q', media(q.q)), inp, fb, go)); if (i) inp.focus(); };
    next();
  } });

addType('film', { name: 'Film und Ton mit Fragen', group: 'fragen', desc: 'Ein Video oder eine Aufnahme hält an und stellt Fragen.', pic: '6,4,68,36,7,3 34,13,5,18,5 41,17,5,10,5 6,45,68,5,0 6,45,30,5,2 34,42,6,11,10,2',
  fields: [{ k: 'src', type: 'av', label: 'Video oder Aufnahme', req: true, help: 'YouTube-Adresse, Adresse einer Audio- oder Videodatei, eigene Datei oder Töne wie „tones: C4 E4 G4“' }, { k: 'items', type: 'list', label: 'Einblendungen', add: 'Einblendung hinzufügen', min: 1, fields: [{ k: 't', type: 'num', label: 'Zeitpunkt in Sekunden', req: true, def: 0, lo: 0 }, { k: 'q', type: 'item', label: 'Hinweis oder Frage', req: true }, { k: 'a', type: 'text', label: 'Antwort', help: 'Leer lassen, wenn nur ein Hinweis erscheinen soll', guard: altGuard }, { k: 'w', type: 'text', label: 'Falsche Antworten', help: 'Mit | trennen. Leer lassen, wenn die Antwort eingetippt werden soll' }] }],
  play(root, d, ctx) {
    const items = d.items.map(x => ({ ...x, seen: false })).sort((a, b) => a.t - b.t), asks = items.filter(x => squash(x.a)).length, over = h('div.over-q'), wrap = h('div.film'), yt = ytId(d.src); let hit = 0, open = false, time = () => 0, pause, go;
    const track = h('ol.marks', items.map(x => h('li', `${Math.floor(x.t / 60)}:${String(Math.floor(x.t % 60)).padStart(2, '0')}`))), note = h('p.note', { 'aria-live': 'polite' }, 'Starte die Wiedergabe. Sie hält bei jeder Einblendung an.');
    const show = x => { open = true; x.seen = true; pause(); const fb = h('p.note', { 'aria-live': 'polite' });
      const close = () => { fill(over); over.classList.remove('on'); open = false; track.children[items.indexOf(x)].classList.add('seen'); if (items.every(y => y.seen)) ctx.done({ ok: hit, total: asks, end: true, text: asks ? `${hit} von ${asks} Fragen richtig.` : 'Alle Einblendungen gesehen.' }); go(); };
      const cont = h('button.btn.main', { type: 'button', onclick: close }, 'Weiter'); const judge = ok => { if (ok) hit++; fb.textContent = ok ? 'Richtig!' : `Richtig wäre: ${firstOf(x.a)}`; body.querySelectorAll('button,input').forEach(b => b.disabled = true); body.append(cont); cont.focus(); };
      const wrong = String(x.w || '').split('|').map(squash).filter(Boolean); let body;
      if (!squash(x.a)) body = h('div', cont); else if (wrong.length) body = h('div.choices', shuffle([firstOf(x.a), ...wrong]).map(t => h('button.choice', { type: 'button', onclick: e => { const ok = t === firstOf(x.a); e.currentTarget.classList.add(ok ? 'ok' : 'bad'); judge(ok); } }, t)));
      else { const inp = h('input.in', { type: 'text', 'aria-label': 'Deine Antwort' }); body = h('form', { onsubmit: e => { e.preventDefault(); if (squash(inp.value)) judge(matches(inp.value, x.a)); } }, inp, h('button.btn.main', { type: 'submit' }, 'Antwort prüfen')); }
      fill(over, h('div.q', media(x.q)), body, fb); over.classList.add('on'); over.querySelector('button,input')?.focus(); };
    if (yt) { let f, t = 0, live = false; const cmd = func => f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), 'https://www.youtube-nocookie.com'); time = () => t; pause = () => cmd('pauseVideo'); go = () => cmd('playVideo');
      wrap.append(ytBox(yt, x => { f = x; const stop = ctx.every(400, () => live ? stop() : f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), 'https://www.youtube-nocookie.com')); }));
      ctx.on(window, 'message', e => { if (e.origin !== 'https://www.youtube-nocookie.com' || e.source !== f?.contentWindow) return; try { const m = JSON.parse(e.data); live = true; if (typeof m.info?.currentTime === 'number') t = m.info.currentTime; } catch { } }); }
    else { const isA = /^tones:/i.test(d.src) || /^data:audio/i.test(d.src) || /\.(mp3|wav|ogg|m4a|aac|flac)(\?|$)/i.test(d.src), u = isA ? audioUrl(d.src) : safeUrl(d.src, 'video'); const el = h(isA ? 'audio' : 'video', { src: u, controls: true, playsinline: true, preload: 'metadata' });
      el.addEventListener('error', () => note.textContent = 'Die Datei lässt sich nicht abspielen. Prüfe die Adresse im Editor.'); time = () => el.currentTime; pause = () => el.pause(); go = () => { if (!el.ended && el.currentTime < (el.duration || 1e9) - .05) el.play().catch(() => { }); }; ctx.signal.addEventListener('abort', () => el.pause());
      ctx.on(el, 'ended', () => { const x = items.find(x => !x.seen); if (x && !open) show(x); }); wrap.append(el); }
    ctx.every(150, () => { if (open) return; const n = items.find(x => !x.seen && time() >= x.t && (time() > 0)); if (n) show(n); });
    fill(root, wrap, over, note, track);
  } });

addType('climb', { name: 'Gipfelquiz', group: 'fragen', desc: 'Von Frage zu Frage höher steigen. Zwei Lager sichern den Weg.', pic: '6,44,16,8,3 20,36,16,16,6 34,26,16,26,9 48,14,14,38,4 62,6,4,46,8 66,6,10,7,2',
  fields: [{ k: 'items', type: 'list', label: 'Fragen, von leicht nach schwer', add: 'Frage hinzufügen', min: 3, fields: Q4 }],
  play(root, d, ctx) {
    const n = d.items.length, camps = [Math.floor(n / 3), Math.floor(2 * n / 3)].filter((x, i, a) => x > 0 && a.indexOf(x) === i); let i = 0; const help = { half: true, rope: true };
    const safe = () => Math.max(0, ...camps.filter(c => c <= i));
    const next = () => { const q = d.items[i], ans = choices(q), fb = h('p.note', { 'aria-live': 'polite' }); let over = false, rope = false;
      const end = (h2, t) => { over = true; ctx.done({ ok: h2, total: n, end: true, text: t }); };
      const bs = ans.map(a => h('button.choice', { type: 'button', onclick: e => { if (over) return; const b = e.currentTarget;
        if (a.ok) { over = true; b.classList.add('ok'); i++; hill(); if (i === n) end(n, 'Gipfel erreicht! Alle Fragen richtig.'); else { fb.textContent = camps.includes(i) ? 'Richtig! Du hast ein Lager erreicht, tiefer fällst du nicht mehr.' : 'Richtig!'; const g = h('button.btn.main', { type: 'button', onclick: next }, 'Weiter aufsteigen'); fb.after(g); g.focus(); } }
        else { b.classList.add('bad'); b.disabled = true; if (rope) { rope = false; fb.textContent = 'Das Seil hat gehalten. Du darfst noch einmal wählen.'; } else { bs[ans.findIndex(x => x.ok)].classList.add('ok'); const s = safe(); hs.textContent = ''; i = s; hill(); end(s, s ? `Abgerutscht bis zum Lager auf Stufe ${s}.` : 'Abgerutscht bis ins Tal.'); } } } }, a.t));
      const jk = (k, label, f) => h('button.btn', { type: 'button', disabled: !help[k], onclick: e => { if (over) return; help[k] = false; e.target.disabled = true; f(); } }, label);
      const hs = h('div.helps', jk('half', 'Halbieren', () => shuffle(ans.map((a, j) => a.ok ? -1 : j).filter(j => j >= 0 && !bs[j].disabled)).slice(0, Math.floor(ans.length / 2)).forEach(j => { bs[j].disabled = true; bs[j].classList.add('off'); })), jk('rope', 'Sicherungsseil', () => { rope = true; fb.textContent = 'Du bist gesichert: Eine falsche Antwort zählt bei dieser Frage nicht.'; }));
      const mt = h('ol.hill', { 'aria-label': 'Aufstieg' }), hill = () => fill(mt, d.items.map((_, j) => h('li', { class: (j < i ? 'past ' : j === i ? 'now ' : '') + (camps.includes(j + 1) ? 'camp' : ''), style: { '--h': (j + 1) / n } }, h('span', camps.includes(j + 1) ? 'Lager' : j === n - 1 ? 'Gipfel' : String(j + 1))))); hill();
      fill(root, mt, h('div.ask', steps(i, n), h('div.q', media(q.q)), h('div.choices', bs), fb, hs)); };
    next();
  } });

addType('race', { name: 'Bootsrennen', group: 'fragen', desc: 'Richtige Antworten treiben das Boot an, gegen den Computer oder zu zweit.', pic: '4,24,72,3,9 4,50,72,3,9 34,15,22,7,2,3 43,4,3,11,8 46,5,9,8,5 14,41,22,7,6,3 23,30,3,11,8 26,31,9,8,1',
  fields: [{ k: 'mode', type: 'select', label: 'Gegner', def: 'cpu', options: [['cpu', 'Computer'], ['two', 'Zwei Personen an einem Gerät']] }, { k: 'pace', type: 'select', label: 'Tempo des Computers', def: '9', options: [['14', 'gemütlich'], ['9', 'mittel'], ['5', 'flott']] }, { k: 'goal', type: 'num', label: 'Richtige Antworten bis ins Ziel', def: 8, lo: 2, hi: 30, int: true }, { k: 'items', type: 'list', label: 'Fragen', add: 'Frage hinzufügen', min: 3, fields: Q4 }],
  play(root, d, ctx) {
    const goal = Math.min(30, Math.max(2, Math.round(d.goal || 8))), two = d.mode === 'two', pos = [0, 0], names = two ? ['Rot', 'Grün'] : ['Du', 'Computer']; let deck = [], turn = 0, over = false, tries = 0;
    const lanes = names.map((nm, i) => { const boat = h('div.boat', { class: 'b' + i }, h('i.sail'), h('i.hull')); return { el: h('div.lane', h('span', nm), h('div.water', boat)), boat }; }), box = h('div.ask');
    const row = () => lanes.forEach((l, i) => { l.boat.style.setProperty('--p', pos[i] / goal); l.el.classList.toggle('turn', two && i === turn); });
    const win = i => { over = true; stop?.(); fill(box); ctx.done({ ok: two || i === 0 ? goal : pos[0], total: goal, end: true, text: two ? `${names[i]} gewinnt das Rennen!` : i === 0 ? `Gewonnen, mit ${tries} Antworten!` : 'Der Computer war schneller. Versuch es noch einmal!' }); };
    const step = i => { if (over) return; pos[i]++; row(); if (pos[i] >= goal) win(i); };
    const ask = () => { if (over) return; if (!deck.length) deck = shuffle(d.items); const q = deck.pop(); let done = false; const fb = h('p.note', { 'aria-live': 'polite' }), ans = choices(q);
      const bs = ans.map(a => h('button.choice', { type: 'button', onclick: e => { if (done || over) return; done = true; tries++; e.currentTarget.classList.add(a.ok ? 'ok' : 'bad'); bs[ans.findIndex(x => x.ok)].classList.add('ok'); fb.textContent = a.ok ? 'Richtig, volle Fahrt!' : `Flaute. Richtig wäre: ${q.a}`; if (a.ok) step(turn); if (over) return; ctx.after(a.ok ? 700 : 2000, () => { if (two) turn = 1 - turn; row(); ask(); }); } }, a.t));
      fill(box, two && h('p.steps', `${names[turn]} ist dran`), h('div.q', media(q.q)), h('div.choices', bs), fb); };
    let stop; row(); fill(box, h('p.q', two ? 'Beantwortet abwechselnd Fragen. Wer zuerst im Ziel ist, gewinnt.' : 'Sei schneller im Ziel als der Computer.'), h('button.btn.main', { type: 'button', onclick: () => { ask(); if (!two) stop = ctx.every((+d.pace || 9) * 1000, () => step(1)); } }, 'Rennen starten'));
    fill(root, h('div.race', lanes.map(l => l.el)), box);
  } });
