'use strict';
/* Liest Werkzeuge und Beispiele direkt aus dem Quelltext der App. So sind neue Werkzeuge automatisch in allen Tests. */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.join(__dirname, '..', '..', '..');
const scripts = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(s => !/(editor|app)\.js$/.test(s));
const code = scripts.map(s => fs.readFileSync(path.join(ROOT, s), 'utf8').replace(/^'use strict';/, '')).join('\n');
const box = vm.createContext({ console, encodeURIComponent, URL, TextEncoder });
const reg = vm.runInContext(code + '\n;({ TYPES, SAMPLES, SAMPLE_COLS })', box);
module.exports = { ROOT, TYPES: reg.TYPES, IDS: Object.keys(reg.TYPES), SAMPLES: reg.SAMPLES, SAMPLE_COLS: reg.SAMPLE_COLS, sample: id => JSON.parse(JSON.stringify(reg.SAMPLES.find(s => s.id === 'beispiel-' + id))) };
