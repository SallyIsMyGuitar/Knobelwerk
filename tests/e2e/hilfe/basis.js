'use strict';
/* Gemeinsame Grundlage: jede Prüfung startet in einem eigenen Browserprofil und scheitert bei Fehlern in der Konsole. */
const base = require('@playwright/test');
const { expect } = base;

/** Meldungen, die nicht aus der App stammen, sondern aus der Testumgebung. */
const HARMLESS = [/Permissions policy violation/i, /preloaded using link preload/i];

const test = base.test.extend({
  /** Seite der App. page.go wechselt die Ansicht, page.hit klickt oder tippt je nach Gerät. */
  app: async ({ page, isMobile, hasTouch }, use, info) => {
    const errors = []; page.touch = !!(isMobile || hasTouch);
    page.on('pageerror', e => errors.push('Ausnahme: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !HARMLESS.some(r => r.test(m.text()))) errors.push('Konsole: ' + m.text()); });
    page.on('dialog', d => d.accept().catch(() => { }));
    page.errors = errors;
    page.hit = l => page.touch ? l.tap() : l.click();
    page.go = async hash => {
      await page.evaluate(async h => {
        if (location.hash !== h) { const changed = new Promise(ok => addEventListener('hashchange', ok, { once: true })); location.hash = h; await changed; }
        while (leave === null) await new Promise(ok => setTimeout(ok, 5));
      }, hash);
    };
    /** Legt eine Übung direkt im Speicher ab und liefert ihre id. */
    page.store = async (type, change = {}) => page.evaluate(async ([t, c]) => { const id = uid(); await Store.put('apps', id, { ...clone(slim(findApp('beispiel-' + t))), ...c, id, created: 1, updated: 1 }); return id; }, [type, change]);
    await page.goto('./'); await page.waitForSelector('h1');
    await use(page);
    if (info.status === info.expectedStatus) expect(errors, 'Fehler in der Browserkonsole').toEqual([]);
  },
});

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Element, dessen Text genau passt (Leerraum egal). */
const exact = (loc, text) => loc.filter({ hasText: new RegExp('^\\s*' + esc(text).replace(/\s+/g, '\\s+') + '\\s*$') });
/** Text eines Inhaltsfelds, das Text oder ein Objekt mit Bild und Ton sein kann. */
const itemText = v => typeof v === 'string' ? v : v?.t || '';
const letters = w => w.normalize('NFC').toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
const firstOf = s => s.split('|')[0].trim();

module.exports = { test, expect, exact, esc, itemText, letters, firstOf };
