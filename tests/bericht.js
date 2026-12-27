'use strict';
/* Baut aus Playwright-Ergebnissen die Werkzeugtabelle für TESTBERICHT.md.
   Aufruf: node tests/bericht.js ergebnis1.json [ergebnis2.json …]
   Gezählt werden die Prüfungen aus werkzeuge.spec.js, die zu genau einem Werkzeug gehören. */
const fs = require('fs'), { IDS, TYPES } = require('./e2e/hilfe/register');
const ORDER = ['chromium', 'firefox', 'webkit', 'android', 'ipad', 'iphone'];
/** Was auch ein bestandener Test nicht beweist, weil Gerät oder fremder Dienst ersetzt wurden. */
const NEEDS = {
  record: 'Mikrofon nur künstlich', noise: 'Mikrofon nur künstlich', speakup: 'Spracherkennung nur mit getippter Antwort',
  dictation: 'Sprachausgabe nur simuliert', embed: 'fremde Seite durch Platzhalter ersetzt', film: 'YouTube-Zeitsteuerung nicht mit echtem Film',
};
const per = {}, all = {};
const walk = (s, path) => {
  for (const x of s.specs || []) for (const t of x.tests) {
    const P = t.projectName, k = t.status === 'expected' ? 'ok' : t.status === 'skipped' ? 'skip' : 'bad'; (all[P] ??= { ok: 0, skip: 0, bad: 0 })[k]++;
    const id = path.map(n => n.match(/\[([a-z0-9]+)\]$/i)?.[1]).find(Boolean); if (id) ((per[id] ??= {})[P] ??= { ok: 0, skip: 0, bad: 0 })[k]++;
  }
  for (const y of s.suites || []) walk(y, [...path, y.title]);
};
for (const f of process.argv.slice(2)) for (const s of JSON.parse(fs.readFileSync(f, 'utf8')).suites) walk(s, []);
const ps = ORDER.filter(p => all[p]), cell = c => !c ? '⚪' : c.bad ? `❌ ${c.ok}/${c.ok + c.bad}` : c.skip ? `${c.ok}, ${c.skip} ausgelassen` : String(c.ok);
const state = id => { const cs = ps.map(p => per[id]?.[p]); if (!cs.some(Boolean)) return '⚪'; if (cs.some(c => c?.bad)) return '❌'; return NEEDS[id] || cs.some(c => !c || c.skip) ? '🟡' : '✅'; };
const count = {}; for (const id of IDS) count[state(id)] = (count[state(id)] || 0) + 1;
console.log(`| Lauf | Bestanden | Fehlgeschlagen | Ausgelassen |\n|---|---|---|---|\n${ps.map(p => `| ${p} | ${all[p].ok} | ${all[p].bad} | ${all[p].skip} |`).join('\n')}\n`);
console.log(`Stand der ${IDS.length} Werkzeuge: ${Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', ')}\n`);
console.log(`| Nr. | Werkzeug | Kennung | Status | ${ps.join(' | ')} | Einschränkung |\n|---|---|---|---|${ps.map(() => '---|').join('')}---|`);
IDS.forEach((id, i) => console.log(`| ${i + 1} | ${TYPES[id].name} | \`${id}\` | ${state(id)} | ${ps.map(p => cell(per[id]?.[p])).join(' | ')} | ${NEEDS[id] || ''} |`));
