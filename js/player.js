'use strict';
/* Rahmen, in dem jede Übung läuft: Aufgabe, Bühne, Prüfen, Ergebnis */

function mountPlayer(box, app, opt = {}) {
  let ac, round = 0, full = false;
  const key = opt.edit ? null : opt.key || appKey(app); let notes = key ? cleanNotes(Notes.get(key), app.type) : {};
  const save = () => { if (!key) return; const ok = Notes.set(key, notes); if (!ok && !full) toast('Der Browserspeicher ist voll. Was du jetzt eingibst, geht beim Neuladen verloren.'); full = !ok; };
  const start = () => {
    const held = box.contains(document.activeElement); ac?.abort(); stopSound(); ac = new AbortController(); const mine = ++round;
    const type = TYPES[app.type], stage = h('div.stage', { class: 't-' + app.type }), result = h('div.result', { role: 'status', 'aria-live': 'polite' }), actions = h('div.actions');
    const reopen = () => box.classList.remove('solved'); reopen();
    const ctx = {
      signal: ac.signal,
      on: (t, ev, f, o) => t.addEventListener(ev, f, { signal: ctx.signal, ...o }),
      /** Aufräumen beim Neustart oder Verlassen. Die Rückgabe räumt schon vorher auf und hinterlässt keinen Listener. */
      cleanup: f => { const off = () => { ctx.signal.removeEventListener('abort', off); f(); }; ctx.signal.addEventListener('abort', off); return off; },
      every: (ms, f) => { const i = setInterval(f, ms); return ctx.cleanup(() => clearInterval(i)); },
      after: (ms, f) => { const off = ctx.cleanup(() => clearTimeout(i)), i = setTimeout(() => { off(); f(); }, ms); },
      /** Knopf „Lösung prüfen“. fn liefert {ok, total} und, wenn die Übung es weiß, bad (falsch und markiert) und open (noch leer). */
      check: (fn, label = 'Lösung prüfen') => { actions.prepend(h('button.btn.main', { type: 'button', onclick: () => ctx.done(fn()) }, label)); },
      edit: opt.edit, key,
      /** Kennung einer eingebetteten Übung. Steckt dieselbe mehrfach in diesem Lernweg, bekommt jede weitere eine Nummer. */
      subKey: a => { const k = appKey(a), n = inner.filter(x => appKey(x) === k).indexOf(a); return `${key}/${k}${n > 0 ? '~' + (n + 1) : ''}`; },
      /** Inhalt vollständig angesehen: zählt als erledigt, ohne Ergebnisanzeige. */
      seen: () => { if (mine === round) opt.onDone?.({ ok: 1, total: 1 }); },
      /** Gespeicherte Eingaben, schon auf die Form aus keeps geprüft */
      kept: k => notes[k], keep: (k, v) => { notes[k] = v; save(); },
      /** Textfeld, dessen Inhalt in diesem Browser erhalten bleibt. */
      writer: (k, props) => { const t = h('textarea.in', { ...props, value: notes[k] || '' }); t.addEventListener('input', () => { notes[k] = t.value; save(); }); return t; },
      clear: () => { stage.classList.remove('judged'); reopen(); if (result.firstChild) fill(result); },
      done: r => {
        if (mine !== round) return; const all = r.ok >= r.total, n = Math.max(1, r.total);
        const bar = h('div.score', { 'aria-hidden': 'true' }); for (let i = 0; i < Math.min(n, 40); i++) bar.append(h('i', { class: i < Math.round(r.ok / n * Math.min(n, 40)) ? 'hit' : '', style: { '--i': i } }));
        fill(result, bar, h('p', h('strong', r.text || (all ? app.success || 'Alles richtig!' : `${r.ok} von ${r.total} richtig.`)), !all && !r.text ? ' ' + whatNext(r) : ''),
          r.end ? h('button.btn', { type: 'button', onclick: start }, 'Noch einmal spielen') : all && !type.keeps && h('button.btn', { type: 'button', onclick: start }, 'Noch einmal üben'));
        /* Gelöst: „Lösung prüfen“ ist nicht mehr der nächste Schritt und tritt zurück, bis wieder etwas geändert wird. */
        stage.classList.add('judged'); box.classList.toggle('solved', all);
        result.className = 'result on ' + (all ? 'good' : !r.text && r.bad === 0 ? 'open' : 'part'); if (all || r.end) opt.onDone?.(r);
        result.scrollIntoView({ block: 'nearest', behavior: isCalm() ? 'auto' : 'smooth' });
      },
    };
    const hint = app.hint && h('p.hint', { hidden: true }, app.hint);
    fill(actions, hint && h('button.btn', { type: 'button', onclick: e => { hint.hidden = !hint.hidden; e.target.textContent = hint.hidden ? 'Tipp zeigen' : 'Tipp ausblenden'; } }, 'Tipp zeigen'),
      type.keeps ? h('button.btn', { type: 'button', onclick: () => { if (!confirm('Alle Eingaben in dieser Übung löschen?')) return; notes = {}; if (key) Notes.remove(key); start(); } }, 'Eingaben löschen') : !type.info && h('button.btn', { type: 'button', onclick: start }, 'Neu starten'),
      document.fullscreenEnabled && !opt.inner && h('button.btn', { type: 'button', onclick: () => document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen().catch(() => toast('Vollbild ist hier nicht möglich.')) }, 'Vollbild'));
    /* Verschwindet das Element mit dem Fokus, etwa nach „Weiter“, geht es bei der neuen Frage weiter statt am Seitenanfang. Wurde die Bühne nur neu gezeichnet, bleibt der Fokus auf demselben Knopf. */
    let last = null; ctx.on(stage, 'focusin', e => last = e.target);
    const keepFocus = () => { if (!last || last.isConnected || document.activeElement !== document.body) return; const name = el => el.tagName + (el.getAttribute('aria-label') || el.textContent), same = [...stage.querySelectorAll(last.tagName)].filter(x => name(x) === name(last) && !x.disabled && x.offsetParent); last = null; if (same.length === 1) return same[0].focus({ preventScroll: true }); const t = ['.q', 'h3', '.ask'].map(s => stage.querySelector(s)).find(x => x?.offsetParent) || stage; t.tabIndex = -1; t.focus({ preventScroll: true }); };
    const marks = new MutationObserver(() => { showMarks(stage); keepFocus(); }); marks.observe(stage, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); ctx.signal.addEventListener('abort', () => marks.disconnect());
    box.classList.add('player'); box.classList.toggle('inner', !!opt.inner);
    fill(box, h('div.p-head', h(opt.h || 'h1', app.title), app.task && h('p', app.task)), stage, result, hint, actions);
    const data = clone(app.data), inner = []; if (type.container) (function find(v) { if (!v || typeof v !== 'object') return; if (v.type && v.data) inner.push(v); else Object.values(v).forEach(find); })(data);
    try { type.play(stage, data, ctx); } catch (e) { console.error(e); fill(stage, h('p.empty', 'Diese Übung ist unvollständig. Öffne sie im Editor und ergänze die fehlenden Angaben.')); }
    ctx.on(stage, 'input', reopen);
    /* Antippen statt Ziehen sieht man den Karten nicht an. Der Hinweis steht so lange da, bis jemand eine Karte gelegt hat, und fehlt dann ab der nächsten Übung. So verrutscht beim Ablegen nichts. */
    if (!cardsKnown && stage.querySelector('.card[data-drag]') && !opt.edit && !type.info) stage.before(h('p.note', 'Karten kannst du ziehen. Oder du tippst erst die Karte an und dann das Ziel.'));
    if (held && document.activeElement === document.body) { stage.tabIndex = -1; stage.focus({ preventScroll: true }); }
  };
  start();
  return { stop: () => { round++; ac.abort(); stopSound(); } };
}

/** Sagt nach dem Prüfen, was falsch und was noch offen ist. Von Markierungen ist nur die Rede, wenn es welche gibt. */
function whatNext({ bad = 0, open = 0 }) {
  const wrong = bad === 1 ? 'Eine Stelle ist falsch und markiert' : bad ? `${bad} Stellen sind falsch und markiert` : '';
  const empty = open === 1 ? (bad ? 'eine ist noch offen' : 'Eine Stelle ist noch offen') : open ? (bad ? `${open} sind noch offen` : `${open} Stellen sind noch offen`) : '';
  return [wrong, empty].filter(Boolean).join(', ') + (bad || open ? '.' : 'Prüfe noch einmal, was fehlt.');
}
/** Richtig und falsch nie nur über die Farbe zeigen: Karten und Antworten bekommen Haken oder Kreuz samt Text für Screenreader, Eingabefelder aria-invalid. */
function showMarks(stage) {
  for (const [cls, word] of [['ok', 'richtig'], ['bad', 'falsch']])
    stage.querySelectorAll(`.card.${cls}, .pair.${cls}>.card:nth-child(2), .sort li.${cls}>.card, .choice.${cls}`).forEach(el => {
      if (el.querySelector(':scope>.verdict')) return;
      el.append(h('span.verdict', { class: cls }, h('span.sr', word)));
      if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', `${el.getAttribute('aria-label')} (${word})`);
    });
  stage.querySelectorAll('.in, .cell input').forEach(el => { const m = el.matches('.in') ? el : el.parentNode; if (m.classList.contains('bad')) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); });
}

/** Karten ziehen oder antippen: erst Karte, dann Ziel. Funktioniert auch mit Tastatur. */
let cardsKnown = false;
function dnd(root, ctx, onDrop) {
  let sel = null, drag = null, block = false;
  const skip = t => t.closest('.mini, input, select, iframe');
  const mark = id => { sel = id; root.querySelectorAll('[data-drag]').forEach(e => e.classList.toggle('sel', e.dataset.drag === id)); 
    root.classList.toggle('picking', id != null);
    /* Als Ziel gilt alles, wo Ablegen etwas ändert: nicht die Karte selbst und nicht das Feld, in dem sie schon liegt. */
    const el = id != null && root.querySelector(`[data-drag="${id}"]`), home = el && el.parentElement.closest('[data-drop]');
    root.querySelectorAll('[data-drop]').forEach(z => z.classList.toggle('target', !!el && z !== el && (z !== home || z.dataset.free != null) && !(z.matches('.pair .card')))); };
  const drop = (id, key, ev, from) => { mark(null); cardsKnown = true; glide(root, () => { ctx.clear(); onDrop(id, key, ev); }, { moved: id, from }); root.querySelector(`[data-drag="${id}"]`)?.focus({ preventScroll: true }); };
  ctx.on(root, 'pointerdown', e => { if (e.button || skip(e.target)) return; const el = e.target.closest('[data-drag]'); if (el && el.dataset.locked == null) drag = { el, id: el.dataset.drag, x: e.clientX, y: e.clientY }; });
  ctx.on(window, 'pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.ghost && Math.hypot(dx, dy) > 6) { const r = drag.el.getBoundingClientRect(), g = drag.ghost = drag.el.cloneNode(true); g.classList.add('ghost'); g.removeAttribute('data-drag'); g.removeAttribute('data-drop'); Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transform: '' }); (document.fullscreenElement || document.body).append(g); drag.el.classList.add('lifted'); }
    if (drag.ghost) { drag.ghost.style.translate = `${dx}px ${dy}px`; root.querySelectorAll('.over').forEach(x => x.classList.remove('over')); target(e)?.classList.add('over'); }
  });
  const target = e => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]'); return t && root.contains(t) && t !== drag?.el ? t : null; };
  const end = e => { if (!drag) return; const d = drag; if (d.ghost) { const t = e.type === 'pointerup' && target(e), at = d.ghost.getBoundingClientRect(); d.ghost.remove(); d.el.classList.remove('lifted'); root.querySelectorAll('.over').forEach(x => x.classList.remove('over')); block = true; setTimeout(() => block = false, 0); if (t) drop(d.id, t.dataset.drop, e, at); else glide(root, () => { }, { moved: d.id, from: at }); } drag = null; };
  ctx.on(window, 'pointerup', end); ctx.on(window, 'pointercancel', end); ctx.signal.addEventListener('abort', () => drag?.ghost?.remove());
  ctx.on(root, 'click', e => {
    if (block || skip(e.target)) return; const el = e.target.closest('[data-drag]'), dz = e.target.closest('[data-drop]');
    if (sel != null && dz && el?.dataset.drag !== sel && (!el || el === dz || dz.dataset.single != null)) return drop(sel, dz.dataset.drop, e);
    if (el && el.dataset.locked == null) mark(el.dataset.drag === sel ? null : el.dataset.drag);
  });
  ctx.on(root, 'keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-drag],[data-drop]')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape') mark(null); });
}
const card = (it, id, props = {}) => h('div.card', { 'data-drag': id, tabindex: 0, role: 'button', ...props }, media(it));
const markCls = m => m === true ? 'ok' : m === false ? 'bad' : '';
