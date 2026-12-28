'use strict';
/* Darstellung auf acht Breiten und Barrierefreiheit nach WCAG 2.2 AA (automatisch prüfbarer Teil). */
const AxeBuilder = require('@axe-core/playwright').default;
const { test, expect } = require('./hilfe/basis');
const { IDS, SAMPLE_COLS } = require('./hilfe/register');
const WIDTHS = [320, 375, 390, 768, 1024, 1280, 1440, 1920], PAGES = ['#/', '#/entdecken', '#/neu', '#/sammlungen', '#/sammlung-neu', '#/sammlung/' + SAMPLE_COLS[0].id, '#/meine', '#/hilfe'];
const desktop = info => test.skip(!['chromium', 'firefox', 'webkit'].includes(info.project.name), 'Breiten werden in den Desktop-Browsern durchgemessen');

/** Misst im Browser: Überbreite der Seite, abgeschnittene Bedienelemente, zu kleine Ziele (WCAG 2.5.8: 24 px, oder genug Abstand). */
const measure = p => p.evaluate(() => {
  const out = [], W = document.documentElement.clientWidth, name = e => `${e.tagName}.${e.className} „${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)}“`;
  const over = document.documentElement.scrollWidth - W; if (over > 0) out.push(`Seite ${over} px zu breit, Verdacht: ${[...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > W || (e.scrollWidth > e.clientWidth + 1 && e.clientWidth)).slice(0, 12).map(e => `${e.tagName}.${e.className.baseVal ?? e.className} ${Math.round(e.getBoundingClientRect().right)} ${e.scrollWidth}/${e.clientWidth}`).join(', ')}`);
  const clips = e => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
  const ctl = [...document.querySelectorAll('#top a, #foot a, main button, main a, main input, main select, main textarea, main summary, main [role=button], main [role=radio], main [role=checkbox]')].filter(e => e.offsetParent && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !(e.type === 'file') && !(e.closest('.rod.taken')));
  const box = ctl.map(e => [e, (e.matches('input[type=checkbox],input[type=radio]') ? e.closest('label') || e : e).getBoundingClientRect()]);
  for (const [e, r] of box) {
    if (!clips(e) && (r.right > W + 1 || r.left < -1)) out.push(`${name(e)} ragt aus dem Bild`);
    if (!e.disabled && !(e.tagName === 'A' && getComputedStyle(e).display === 'inline') && Math.min(r.width, r.height) < 23.5) out.push(`${name(e)} ist nur ${Math.round(r.width)}×${Math.round(r.height)} px groß`);
  }
  return [...new Set(out)].slice(0, 8);
});

for (const w of WIDTHS) {
  test(`Alle Beispiele und Seiten bei ${w} px`, async ({ app: p }, info) => { desktop(info); test.setTimeout(120_000); await p.setViewportSize({ width: w, height: w < 700 ? 720 : 900 }); const bad = {}; for (const h of [...PAGES, ...IDS.map(i => '#/app/beispiel-' + i)]) { await p.go(h); const r = await measure(p); if (r.length) bad[h] = r; } expect(bad).toEqual({}); });
  test(`Editor aller Werkzeuge bei ${w} px`, async ({ app: p }, info) => { desktop(info); test.setTimeout(120_000); await p.setViewportSize({ width: w, height: w < 700 ? 720 : 900 }); const bad = {}; for (const i of IDS) { await p.go('#/neu/' + i); const r = await measure(p); if (r.length) bad[i] = r; } expect(bad).toEqual({}); });
}
test('Alle Beispiele auf diesem Gerät: keine Überbreite, keine zu kleinen Ziele', async ({ app: p }) => { test.setTimeout(120_000); const bad = {}; for (const h of [...PAGES, ...IDS.map(i => '#/app/beispiel-' + i)]) { await p.go(h); const r = await measure(p); if (r.length) bad[h] = r; } expect(bad).toEqual({}); });

/* Zwei Stellen, an denen der sichtbare Text mit Absicht nicht im Namen steht: Verdeckte Memokarten dürfen ihren Inhalt nicht verraten,
   und beim Kantenpuzzle nennt der Name jede Kante mit ihrer Seite. */
const NAMED_ON_PURPOSE = /mcard|data-drag=.e\d/;
const axe = async (p, scope) => { const b = new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']); if (scope) b.include(scope); return (await b.analyze()).violations.map(v => v.id === 'label-content-name-mismatch' ? { ...v, nodes: v.nodes.filter(n => !NAMED_ON_PURPOSE.test(n.target.join())) } : v).filter(v => v.nodes.length).map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')} – ${v.nodes[0].failureSummary.split('\n')[1]?.trim()}`); };
const chunks = (a, n) => Array.from({ length: n }, (_, i) => a.filter((_, k) => k % n === i));
test('axe: Seiten', async ({ app: p }) => { const bad = {}; for (const h of PAGES) { await p.go(h); const r = await axe(p); if (r.length) bad[h] = r; } expect(bad).toEqual({}); });
for (const [n, ids] of chunks(IDS, 4).entries()) {
  test(`axe: Beispiele, Teil ${n + 1}`, async ({ app: p }) => { test.setTimeout(150_000); const bad = {}; for (const i of ids) { await p.go('#/app/beispiel-' + i); const r = await axe(p, '.player'); if (r.length) bad[i] = r; } expect(bad).toEqual({}); });
  test(`axe: Editor, Teil ${n + 1}`, async ({ app: p }, info) => { desktop(info); test.setTimeout(150_000); const bad = {}; for (const i of ids) { await p.go('#/neu/' + i); const r = await axe(p, '.editor'); if (r.length) bad[i] = r; } expect(bad).toEqual({}); });
}
test('Ränder von Eingabefeldern und Auswahlflächen haben mindestens 3:1 Kontrast', async ({ app: p }) => {
  const ratio = () => p.evaluate(() => { const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }; return [...document.querySelectorAll('.in, .choice, .keys button')].map(e => { let bg = e.parentElement; while (bg && /, 0\)|transparent/.test(getComputedStyle(bg).backgroundColor)) bg = bg.parentElement; const a = lum(getComputedStyle(e).borderTopColor), b = lum(bg ? getComputedStyle(bg).backgroundColor : 'rgb(255,255,255)'); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }); });
  for (const h of ['#/neu/quiz', '#/app/beispiel-quiz', '#/app/beispiel-guess', '#/app/beispiel-cards']) { await p.go(h); const r = await ratio(); expect(r.length).toBeGreaterThan(0); expect(Math.min(...r), h).toBeGreaterThanOrEqual(3); }
});
test('Vergrößerter Text (200 %) sprengt die Seite nicht', async ({ app: p }, info) => { desktop(info); await p.setViewportSize({ width: 1280, height: 900 }); await p.addStyleTag({ content: 'html{font-size:200%}' }); const bad = {}; for (const h of [...PAGES, ...IDS.map(i => '#/app/beispiel-' + i)]) { await p.go(h); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) bad[h] = o; } expect(bad).toEqual({}); });
