'use strict';
/* Rahmen, in dem jede Übung läuft: Aufgabe, Bühne, Prüfen, Ergebnis */

function mountPlayer(box, app, opt = {}) {
  let ac, round = 0;
  const key = opt.edit ? null : 'knobelwerk-text-' + (app.id || app.type + '-' + app.title); let notes = {}; try { notes = JSON.parse(key && localStorage.getItem(key)) || {}; } catch { }
  const start = () => {
    ac?.abort(); stopSound(); ac = new AbortController(); const mine = ++round;
    const type = TYPES[app.type], stage = h('div.stage', { class: 't-' + app.type }), result = h('div.result', { role: 'status', 'aria-live': 'polite' }), actions = h('div.actions');
    const ctx = {
      signal: ac.signal,
      on: (t, ev, f, o) => t.addEventListener(ev, f, { signal: ctx.signal, ...o }),
      every: (ms, f) => { const i = setInterval(f, ms); ctx.signal.addEventListener('abort', () => clearInterval(i)); return () => clearInterval(i); },
      after: (ms, f) => { const i = setTimeout(f, ms); ctx.signal.addEventListener('abort', () => clearTimeout(i)); },
      /** Knopf „Lösung prüfen“. fn liefert {ok, total}. */
      check: (fn, label = 'Lösung prüfen') => { actions.prepend(h('button.btn.main', { type: 'button', onclick: () => ctx.done(fn()) }, label)); },
      edit: opt.edit,
      /** Inhalt vollständig angesehen: zählt als erledigt, ohne Ergebnisanzeige. */
      seen: () => { if (mine === round) opt.onDone?.({ ok: 1, total: 1 }); },
      kept: k => notes[k], keep: (k, v) => { notes[k] = v; try { if (key) localStorage.setItem(key, JSON.stringify(notes)); } catch { } },
      /** Textfeld, dessen Inhalt in diesem Browser erhalten bleibt. */
      writer: (k, props) => { const t = h('textarea.in', { ...props, value: notes[k] || '' }); t.addEventListener('input', () => { notes[k] = t.value; try { if (key) localStorage.setItem(key, JSON.stringify(notes)); } catch { } }); return t; },
      clear: () => { if (result.firstChild) fill(result); },
      done: r => {
        if (mine !== round) return; const all = r.ok >= r.total, n = Math.max(1, r.total);
        const bar = h('div.score', { 'aria-hidden': 'true' }); for (let i = 0; i < Math.min(n, 40); i++) bar.append(h('i', { class: i < Math.round(r.ok / n * Math.min(n, 40)) ? 'hit' : '', style: { '--i': i } }));
        fill(result, bar, h('p', h('strong', r.text || (all ? app.success || 'Alles richtig!' : `${r.ok} von ${r.total} richtig.`)), !all && !r.text ? ' Korrigiere die markierten Stellen und prüfe noch einmal.' : ''),
          r.end && h('button.btn', { type: 'button', onclick: start }, 'Noch einmal spielen'));
        result.className = 'result on ' + (all ? 'good' : 'part'); if (all || r.end) opt.onDone?.(r);
        result.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      },
    };
    const hint = app.hint && h('p.hint', { hidden: true }, app.hint);
    fill(actions, hint && h('button.btn', { type: 'button', onclick: e => { hint.hidden = !hint.hidden; e.target.textContent = hint.hidden ? 'Tipp zeigen' : 'Tipp ausblenden'; } }, 'Tipp zeigen'),
      type.keeps ? h('button.btn', { type: 'button', onclick: () => { if (!confirm('Alle Eingaben in dieser Übung löschen?')) return; notes = {}; try { if (key) localStorage.removeItem(key); } catch { } start(); } }, 'Eingaben löschen') : !type.info && h('button.btn', { type: 'button', onclick: start }, 'Neu starten'),
      document.fullscreenEnabled && !opt.inner && h('button.btn', { type: 'button', onclick: () => document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen() }, 'Vollbild'));
    box.classList.add('player'); box.classList.toggle('inner', !!opt.inner);
    fill(box, h('div.p-head', h(opt.h || 'h1', app.title), app.task && h('p', app.task)), stage, result, hint, actions);
    try { type.play(stage, clone(app.data), ctx); } catch (e) { console.error(e); fill(stage, h('p.empty', 'Diese Übung ist unvollständig. Öffne sie im Editor und ergänze die fehlenden Angaben.')); }
  };
  start();
  return { stop: () => { round++; ac.abort(); stopSound(); } };
}

/** Karten ziehen oder antippen: erst Karte, dann Ziel. Funktioniert auch mit Tastatur. */
function dnd(root, ctx, onDrop) {
  let sel = null, drag = null, block = false;
  const skip = t => t.closest('.mini, input, select, iframe');
  const mark = id => { sel = id; root.querySelectorAll('[data-drag]').forEach(e => e.classList.toggle('sel', e.dataset.drag === id)); root.classList.toggle('picking', id != null); };
  const drop = (id, key, ev) => { mark(null); ctx.clear(); onDrop(id, key, ev); root.querySelector(`[data-drag="${id}"]`)?.focus({ preventScroll: true }); };
  ctx.on(root, 'pointerdown', e => { if (e.button || skip(e.target)) return; const el = e.target.closest('[data-drag]'); if (el && !el.dataset.locked) drag = { el, id: el.dataset.drag, x: e.clientX, y: e.clientY }; });
  ctx.on(window, 'pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.ghost && Math.hypot(dx, dy) > 6) { const r = drag.el.getBoundingClientRect(), g = drag.ghost = drag.el.cloneNode(true); g.classList.add('ghost'); g.removeAttribute('data-drag'); g.removeAttribute('data-drop'); Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transform: '' }); (document.fullscreenElement || document.body).append(g); drag.el.classList.add('lifted'); }
    if (drag.ghost) { drag.ghost.style.translate = `${dx}px ${dy}px`; root.querySelectorAll('.over').forEach(x => x.classList.remove('over')); target(e)?.classList.add('over'); }
  });
  const target = e => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]'); return t && root.contains(t) && t !== drag?.el ? t : null; };
  const end = e => { if (!drag) return; const d = drag; if (d.ghost) { const t = e.type === 'pointerup' && target(e); d.ghost.remove(); d.el.classList.remove('lifted'); root.querySelectorAll('.over').forEach(x => x.classList.remove('over')); block = true; setTimeout(() => block = false, 0); if (t) drop(d.id, t.dataset.drop, e); } drag = null; };
  ctx.on(window, 'pointerup', end); ctx.on(window, 'pointercancel', end); ctx.signal.addEventListener('abort', () => drag?.ghost?.remove());
  ctx.on(root, 'click', e => {
    if (block || skip(e.target)) return; const el = e.target.closest('[data-drag]'), dz = e.target.closest('[data-drop]');
    if (sel != null && dz && el?.dataset.drag !== sel && (!el || el === dz || dz.dataset.single != null)) return drop(sel, dz.dataset.drop, e);
    if (el && !el.dataset.locked) mark(el.dataset.drag === sel ? null : el.dataset.drag);
  });
  ctx.on(root, 'keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-drag],[data-drop]')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape') mark(null); });
}
const card = (it, id, props = {}) => h('div.card', { 'data-drag': id, tabindex: 0, role: 'button', ...props }, media(it));
const markCls = m => m === true ? 'ok' : m === false ? 'bad' : '';
