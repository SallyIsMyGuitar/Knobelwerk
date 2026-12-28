'use strict';
/* Versionsnummer beim Veröffentlichen (.github/version.js) */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { versionFor, stamp, countToday } = require('../.github/version.js');

test('Version: Der erste Deploy des Tages hat keinen Buchstaben, danach folgen a, b, c', () => {
  const now = new Date('2026-12-28T12:00:00Z');
  assert.deepEqual([0, 1, 2, 3, 26, 27].map(n => versionFor(now, n)), ['2026.12.28', '2026.12.28-a', '2026.12.28-b', '2026.12.28-c', '2026.12.28-z', '2026.12.28-aa']);
});
test('Version: Der Tag wechselt um Mitternacht deutscher Zeit, im Sommer wie im Winter', () => {
  assert.equal(versionFor(new Date('2026-12-31T22:59:00Z'), 0), '2026.12.31'); assert.equal(versionFor(new Date('2026-12-31T23:00:00Z'), 0), '2027.01.01');
  assert.equal(versionFor(new Date('2026-07-04T21:59:00Z'), 0), '2026.07.04'); assert.equal(versionFor(new Date('2026-07-04T22:00:00Z'), 0), '2026.07.05');
});
test('Version: Gezählt werden nur erfolgreiche Deploys von heute', async () => {
  const states = { 1: ['in_progress'], 2: ['failure', 'in_progress'], 3: ['success'], 4: ['inactive', 'success'], 5: ['inactive', 'success'] };
  const list = [[1, '2026-12-28T17:00:00Z'], [2, '2026-12-28T16:00:00Z'], [3, '2026-12-28T15:00:00Z'], [4, '2026-12-27T23:10:00Z'], [5, '2026-12-27T22:50:00Z']].map(([id, created_at]) => ({ id, created_at }));
  const get = async url => url.includes('/statuses') ? states[url.split('/')[1]].map(state => ({ state })) : list;
  assert.equal(await countToday(new Date('2026-12-28T17:01:00Z'), get), 2);
});
test('Version: index.html hat den Platzhalter genau einmal', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(stamp(html, '2026.12.28-a'), /<meta name="version" content="2026\.12\.28-a">/); assert.throws(() => stamp('<html></html>', '2026.12.28'));
});
