'use strict';
/* Schreiben */
addType('cards', { name: 'Karten beantworten', group: 'schreiben', desc: 'Zu jeder Karte eine freie Antwort eintippen.', pic: '4,5,22,46,0,3 29,5,22,46,0,3 54,5,22,46,0,3 8,10,14,18,2 33,10,14,18,5 58,10,14,18,3 8,36,14,8,1 33,36,14,8,1 58,36,14,8,1',
  fields: [{ k: 'strict', type: 'bool', label: 'Groß- und Kleinschreibung beachten' }, { k: 'items', type: 'list', label: 'Karten', add: 'Karte hinzufügen', min: 1, fields: [{ k: 'q', type: 'item', label: 'Karte', req: true }, { k: 'a', type: 'text', label: 'Antwort', help: 'Mehrere erlaubte Antworten mit | trennen', req: true, guard: altGuard }] }],
  play(root, d, ctx) {
    const items = shuffle(d.items), ins = items.map(x => blank(ctx, itemText(x.q)));
    fill(root, h('div.answer-cards', items.map((x, i) => h('label.acard', media(x.q), ins[i])))); ctx.check(() => checkInputs(ins, items.map(x => x.a), d.strict));
  } });
function blank(ctx, label, size) { const i = h('input.in', { type: 'text', 'aria-label': 'Antwort: ' + label, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }); if (size) i.size = size; i.addEventListener('input', () => { i.classList.remove('ok', 'bad'); ctx.clear(); }); return i; }
function checkInputs(ins, sol, strict) { let ok = 0, open = 0; ins.forEach((x, i) => { x.classList.remove('ok', 'bad'); if (!squash(x.value)) return open++; const g = matches(x.value, sol[i], strict); x.classList.add(g ? 'ok' : 'bad'); if (g) ok++; }); return { ok, total: ins.length, bad: ins.length - ok - open, open }; }
/** Zerlegt "Text [Lösung|Variante] Text" in Text- und Lückenstücke. */
const parseGaps = s => String(s).split(/(\[[^\[\]\n]+\])/).filter(x => x !== '').map(x => /^\[.+\]$/.test(x) ? { gap: x.slice(1, -1) } : { text: x });

addType('cloze', { name: 'Lückentext', group: 'schreiben', desc: 'Fehlende Wörter eintippen, auswählen oder einsetzen.', pic: '6,8,30,7,0 40,8,16,7,2 60,8,14,7,0 6,22,14,7,0 24,22,20,7,9 48,22,26,7,0 6,36,40,7,0 50,36,18,7,3',
  fields: [{ k: 'text', type: 'area', label: 'Text', req: true, rows: 8, help: 'Setze die Lösungen in eckige Klammern: Der Rhein ist ein [Fluss]. Mehrere erlaubte Lösungen: [Fluss|Strom].', check: t => parseGaps(t).some(p => p.gap) ? '' : 'Setze mindestens ein Wort in eckige Klammern, damit eine Lücke entsteht.', guard: t => parseGaps(t).some(p => p.gap && !firstOf(p.gap)) ? 'In jeder Lücke muss mindestens eine Antwort stehen.' : '' }, { k: 'mode', type: 'select', label: 'Lücken füllen durch', def: 'type', options: [['type', 'Eintippen'], ['select', 'Auswählen aus einer Liste'], ['drag', 'Einsetzen von Wortkarten']] }, { k: 'extra', type: 'text', label: 'Zusätzliche falsche Wörter', help: 'Mit | trennen. Gilt für Auswahlliste und Wortkarten' }, { k: 'strict', type: 'bool', label: 'Groß- und Kleinschreibung beachten' }],
  play(root, d, ctx) {
    const parts = parseGaps(d.text), gaps = parts.filter(p => p.gap), extra = String(d.extra || '').split('|').map(squash).filter(Boolean); let n = 0;
    if (d.mode === 'drag') { const cards = {}; gaps.forEach((g, i) => cards['w' + i] = firstOf(g.gap)); extra.forEach((x, i) => cards['x' + i] = x);
      return assign(root, ctx, { cards, single: true, total: gaps.length, correct: (id, k) => matches(cards[id], gaps[+k.slice(1)].gap, true), layout: z => { let j = 0; return h('div.cloze', parts.map(p => { if (!p.gap) return p.text; const k = 'l' + j++; return h('span.gap', { role: 'group', 'data-drop': k, 'data-single': true, tabindex: 0, 'aria-label': 'Lücke ' + j }, z(k)); })); } }); }
    const words = [...new Set([...gaps.map(g => firstOf(g.gap)), ...extra])].sort((a, b) => a.localeCompare(b, 'de')), ins = [];
    fill(root, h('div.cloze', parts.map(p => { if (!p.gap) return p.text; n++; const i = d.mode === 'select' ? h('select.in', { 'aria-label': 'Lücke ' + n, onchange: () => { i.classList.remove('ok', 'bad'); ctx.clear(); } }, h('option', { value: '' }, '…'), words.map(w => h('option', { value: w }, w))) : blank(ctx, 'Lücke ' + n, Math.max(5, firstOf(p.gap).length + 1)); ins.push(i); return i; })));
    ctx.check(() => checkInputs(ins, gaps.map(g => g.gap), d.strict));
  } });

addType('filltable', { name: 'Tabelle ausfüllen', group: 'schreiben', desc: 'Leere Felder einer Tabelle ergänzen.', pic: '6,6,20,10,6 30,6,20,10,6 54,6,20,10,6 6,20,20,10,0 30,20,20,10,1 54,20,20,10,0 6,34,20,10,0 30,34,20,10,0 54,34,20,10,1',
  fields: [{ k: 'table', type: 'table', label: 'Tabelle', minRows: 2, minCols: 2, gaps: true, help: 'Die erste Zeile sind die Überschriften. Felder in eckigen Klammern müssen ausgefüllt werden: [bin].', guard: v => v.flat().some(c => /^\[.+\]$/.test(c) && !firstOf(c.slice(1, -1))) ? 'In jeder Lücke muss mindestens eine Antwort stehen.' : '' }, { k: 'strict', type: 'bool', label: 'Groß- und Kleinschreibung beachten' }],
  play(root, d, ctx) {
    const [head, ...rows] = d.table, ins = [], sol = [];
    const cell = (c, r, x) => { const m = squash(c).match(/^\[(.+)\]$/); if (!m) return c; const i = blank(ctx, `${r[0].replace(/[\[\]]/g, '') || 'Zeile'}, ${head[x]}`, 10); ins.push(i); sol.push(m[1]); return i; };
    fill(root, h('div.scroll', h('table.grid', h('thead', h('tr', head.map(t => h('th', { scope: 'col' }, t)))), h('tbody', rows.map(r => h('tr', r.map((c, x) => h(x ? 'td' : 'th', x ? null : { scope: 'row' }, cell(c, r, x)))))))));
    ctx.check(() => checkInputs(ins, sol, d.strict));
  } });
