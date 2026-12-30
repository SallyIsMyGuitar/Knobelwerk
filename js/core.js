'use strict';
/* Gemeinsame Helfer: DOM, Inhalte (Text/Bild/Ton), Speicher, Teilen-Links */

const ROD = {1:'#F4F1E8',2:'#D43D2B',3:'#8CC63F',4:'#8A4FA3',5:'#F5C518',6:'#1E7B4F',7:'#2B2F36',8:'#8A5A3C',9:'#2563B8',10:'#F08A24'};

/** h('div.klasse', {attr}, ...kinder): Texte werden immer als Text eingesetzt, nie als HTML.
    Attribute mit „on“ gibt es in keiner Schreibweise, sie binden nur Funktionen. So wird aus fremden Daten nie ausführbarer Code. */
function h(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props != null && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (/^on/i.test(k)) { if (typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v); }
    else if (k === 'style' && typeof v === 'object') for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b);
    else if (k === 'class') el.className += ' ' + v;
    else if (['value', 'checked', 'disabled', 'selected'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = c => { if (Array.isArray(c)) c.forEach(add); else if (c != null && c !== false) el.append(c); };
  add(kids);
  return el;
}
const fill = (el, ...kids) => { el.replaceChildren(...kids.flat(9).filter(k => k != null && k !== false)); return el; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clone = o => JSON.parse(JSON.stringify(o));
function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Mischt so, dass die Ausgangsreihenfolge nicht zufällig stehen bleibt. */
function shuffleHard(a) { if (a.length < 2) return [...a]; let s, n = 0; do s = shuffle(a); while (n++ < 20 && s.every((x, i) => x === a[i])); return s; }
let toastTimer, toastEl;
/** Bewegung ist im System abgeschaltet. */
const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Führt change aus und lässt alle Karten von ihrem alten an ihren neuen Platz gleiten. key benennt das Attribut, an dem ein Element nach dem Neuzeichnen
    wiedererkannt wird. moved ist die Karte, um die es geht: Sie liegt beim Gleiten oben. from gibt für sie einen anderen Startpunkt vor, etwa die Stelle,
    an der sie losgelassen wurde. Rutscht eine andere Karte in eine neue Zeile, blendet sie dort ein, statt quer über alle anderen zu fliegen. */
function glide(root, change, { key = 'data-drag', moved, from } = {}) {
  if (isCalm() || !root.animate) return change();
  const all = () => root.querySelectorAll(`[${key}]`), was = new Map([...all()].map(el => [el.getAttribute(key), el.getBoundingClientRect()]));
  change();
  /* Erst alles messen, dann alles bewegen: So rechnet der Browser das Layout nur einmal neu. */
  [...all()].map(el => { const id = el.getAttribute(key), own = id === String(moved), a = (own && from) || was.get(id), b = el.getBoundingClientRect(); return a && b.width && [el, a.left - b.left, a.top - b.top, own, b, el.closest('.scroll')?.getBoundingClientRect()]; })
    .filter(m => m && Math.hypot(m[1], m[2]) > 2)
    .forEach(([el, x, y, own, r, box]) => {
      /* Käme die Karte von außerhalb in einen scrollbaren Bereich, würde sie dort abgeschnitten und der Bereich kurz höher. Sie setzt sich dann nur kurz ab. */
      if (box && (r.top + y < box.top || r.bottom + y > box.bottom)) y = -8, x = 0;
      if (!own && Math.abs(x) > 160 && Math.abs(y) > 20) return el.animate([{ opacity: .2 }, { opacity: 1 }], { duration: 160 });
      el.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'translate(0,0)' }], { duration: 240, easing: 'cubic-bezier(.16,1,.3,1)', composite: 'add' });
      /* Unterwegs darf sie keine Tipper abfangen, die dem Ziel darunter gelten. */
      if (own) { const top = { zIndex: 4, pointerEvents: 'none' }; el.animate([top, top], 240); }
    });
}
/** Kurze Meldung, auf Wunsch mit einem Knopf {label, run}, zum Beispiel „Rückgängig“. Im Vollbild und bei offenem Dialog liegt nur dessen Inhalt oben, deshalb zieht sie dorthin um. */
function toast(msg, act) { const t = toastEl ??= document.getElementById('toast'), host = [...document.querySelectorAll('dialog[open]')].at(-1) || document.fullscreenElement || document.body; if (t.parentNode !== host) host.append(t); fill(t, msg, act && h('button', { type: 'button', onclick: () => { t.classList.remove('on'); act.run(); } }, act.label)); t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), act ? 8000 : 3200); }

/* ---------- Antworten vergleichen ---------- */
const squash = s => String(s ?? '').normalize('NFC').trim().replace(/\s+/g, ' ').replace(/[’‘]/g, "'");
/** Punkt oder Leerzeichen vor genau drei Ziffern trennt wie im Deutschen Tausender: 1.000 ist tausend, 0.125 bleibt eine Dezimalzahl. */
const ungroup = s => /^[-+−]?[1-9]\d{0,2}([. ])\d{3}(\1\d{3})*(,\d+)?$/.test(s) ? s.replace(/[. ]/g, '') : s;
const asNum = s => { s = ungroup(s); return /^[-+−]?\d+([.,]\d+)?$/.test(s) ? parseFloat(s.replace('−', '-').replace(',', '.')) : NaN; };
/** solutions: "went|has gone": senkrechter Strich trennt erlaubte Antworten. */
function matches(input, solutions, strict) {
  const a = squash(input); if (!a) return false;
  return String(solutions).split('|').some(s => { const b = squash(s);
    return a === b || (!strict && a.toLowerCase() === b.toLowerCase()) || asNum(a) === asNum(b); });
}
const firstOf = s => String(s).split('|').map(squash).find(Boolean) || '';
/** Für Felder mit mehreren Lösungen: „|“ allein ist keine Antwort. */
const altGuard = s => squash(s) && !firstOf(s) ? 'Trage mindestens eine Antwort ein.' : '';

/* ---------- Inhalte: {t, img, aud, vid, say, hide} oder einfacher Text ---------- */
const norm = it => it == null ? { t: '' } : typeof it === 'object' ? it : { t: String(it) };
const hasItem = it => { it = norm(it); return !!(squash(it.t) || it.img || it.aud || it.vid); };
const itemKey = it => { it = norm(it); return [squash(it.t), it.img || '', it.aud || '', it.vid || ''].join('\u0001'); };
const itemText = it => squash(norm(it).t) || (norm(it).img ? 'Bild' : norm(it).aud ? 'Ton' : norm(it).vid ? 'Film' : '');
const safeUrl = (u, kind) => { u = String(u || '').trim(); return /^https?:\/\//i.test(u) || new RegExp('^data:' + kind + '/', 'i').test(u) ? u : ''; };
function ytId(u) { const m = String(u || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/); return m ? m[1] : null; }

/** "tones:C4 E4 G4" wird im Browser zu einer WAV-Datei. H steht wie im Deutschen für das englische B. */
const toneCache = {};
function toneUrl(spec) {
  if (toneCache[spec]) return toneCache[spec];
  const st = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11, B: 11 }, rate = 16000, len = 0.9;
  const notes = spec.slice(6).trim().split(/[\s,]+/).slice(0, 120);
  const n = Math.floor(rate * len), pcm = new Int16Array(n * notes.length);
  notes.forEach((s, k) => {
    const m = s.toUpperCase().match(/^([A-H])(#?)(\d?)$/); if (!m) return;
    const f = 440 * 2 ** ((st[m[1]] + (m[2] ? 1 : 0) + 12 * ((m[3] || 4) - 4) - 9) / 12);
    for (let i = 0; i < n; i++) { const t = i / rate, env = Math.min(1, t * 60) * Math.exp(-3 * t) * Math.min(1, (len - t) * 40);
      pcm[k * n + i] = 11000 * env * (Math.sin(2 * Math.PI * f * t) + .35 * Math.sin(4 * Math.PI * f * t) + .15 * Math.sin(6 * Math.PI * f * t)); }
  });
  const b = new DataView(new ArrayBuffer(44)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); b.setUint32(4, 36 + pcm.byteLength, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, pcm.byteLength, true);
  return toneCache[spec] = URL.createObjectURL(new Blob([b, pcm], { type: 'audio/wav' }));
}
const audioUrl = a => /^tones:/i.test(a || '') ? toneUrl(a) : safeUrl(a, 'audio');
let nowPlaying;
function stopSound() { nowPlaying?.pause(); nowPlaying = null; window.speechSynthesis?.cancel(); }
function playSound(a, rate = 1) { const u = audioUrl(a); if (!u) return toast('Der Ton lässt sich nicht abspielen. Prüfe die Adresse.'); stopSound(); nowPlaying = new Audio(u); nowPlaying.playbackRate = rate; nowPlaying.play().catch(() => toast('Der Ton lässt sich nicht abspielen. Prüfe die Adresse.')); }
function speak(text, lang, rate = 1) {
  if (!window.speechSynthesis) return toast('Dieser Browser kann nicht vorlesen.');
  stopSound(); const u = new SpeechSynthesisUtterance(text); u.lang = lang || 'de-DE'; u.rate = rate;
  const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith(u.lang.slice(0, 2))); if (v) u.voice = v;
  speechSynthesis.speak(u);
}
const soundIcon = () => { const s = h('span.snd', { 'aria-hidden': 'true' }); return s; };
/** YouTube wird erst nach einem Klick geladen, vorher fließen keine Daten. */
function ytBox(id, onload) {
  const box = h('div.yt');
  box.append(h('button.btn.mini', { type: 'button', onclick: e => { e.stopPropagation();
    const f = h('iframe', { src: `https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&rel=0&origin=${encodeURIComponent(location.origin)}`, allow: 'autoplay; encrypted-media; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin', title: 'YouTube-Video' });
    fill(box, f); onload?.(f); } }, 'Video von YouTube laden'), h('small', 'Dabei werden Daten an YouTube übertragen.'));
  return box;
}
function media(it) {
  it = norm(it); const out = h('span.item'); const img = safeUrl(it.img, 'image');
  if (img) out.append(h('img', { src: img, alt: it.t || 'Bild zur Aufgabe', draggable: 'false' }));
  if (it.vid && ytId(it.vid)) out.append(ytBox(ytId(it.vid)));
  if (it.aud && audioUrl(it.aud)) out.append(h('button.btn.mini', { type: 'button', 'aria-label': 'Ton abspielen', onclick: e => { e.stopPropagation(); playSound(it.aud); } }, soundIcon(), 'Anhören'));
  if (it.say && it.t) out.append(h('button.btn.mini', { type: 'button', 'aria-label': 'Vorlesen', onclick: e => { e.stopPropagation(); speak(it.t, it.say); } }, soundIcon(), 'Vorlesen'));
  if (squash(it.t) && !(it.hide && it.say)) out.append(h('span.txt', it.t));
  return out;
}

/* ---------- Speicher: IndexedDB, damit auch Bilder Platz haben ---------- */
const Store = {
  /* Ohne Prototyp, damit Kennungen aus der Adresszeile wie „constructor“ nichts finden. */
  apps: Object.create(null), cols: Object.create(null), done: Object.create(null), db: null, damaged: 0,
  /** Beschädigte Einträge bleiben in der Datenbank, werden aber nicht angezeigt. Sonst käme die ganze Liste nicht zustande. */
  usable: { apps: a => !!a && Object.hasOwn(TYPES, a.type) && !!a.data && typeof a.data === 'object' && typeof a.title === 'string', cols: c => !!c && Array.isArray(c.apps) && typeof c.title === 'string', done: () => true },
  async init() {
    try {
      this.db = await new Promise((ok, no) => { const r = indexedDB.open('knobelwerk', 1);
        r.onupgradeneeded = () => ['apps', 'cols', 'done'].forEach(s => r.result.createObjectStore(s)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      await this.load();
      const bc = window.BroadcastChannel && new BroadcastChannel('knobelwerk'); this.bc = bc; if (bc) bc.onmessage = () => this.load();
    } catch (e) { console.warn(e); this.broken = true; }
  },
  async load() {
    let damaged = 0;
    for (const s of ['apps', 'cols', 'done']) { const os = this.db.transaction(s).objectStore(s), o = Object.create(null);
      const q = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      const [k, v] = await Promise.all([q(os.getAllKeys()), q(os.getAll())]); k.forEach((x, i) => { if (this.usable[s](v[i])) o[x] = v[i]; else damaged++; }); this[s] = o; }
    this.damaged = damaged;
  },
  async put(s, id, val) {
    if (this.db) await new Promise((ok, no) => { const t = this.db.transaction(s, 'readwrite'); val === undefined ? t.objectStore(s).delete(id) : t.objectStore(s).put(val, id);
      t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
    if (s !== 'done' && val !== undefined) keepStorage();
    if (val === undefined) delete this[s][id]; else this[s][id] = val;
    this.bc?.postMessage(1);
  },
};
/** Bittet den Browser, die Daten nicht von sich aus zu löschen. Safari stimmt vor allem für Apps auf dem Home-Bildschirm zu. */
let askedPersist = false;
async function keepStorage() {
  if (askedPersist) return; askedPersist = true;
  try { if (!await navigator.storage.persisted()) await navigator.storage.persist(); } catch { }
}
const isPersisted = async () => { try { return await navigator.storage.persisted(); } catch { return false; } };

/* ---------- Entwürfe aus dem Editor: eigene Datenbank, damit der Speicher der Übungen unverändert bleibt ---------- */
const Drafts = {
  all: {}, db: null,
  async init() {
    try {
      this.db = await new Promise((ok, no) => { const r = indexedDB.open('knobelwerk-entwuerfe', 1); r.onupgradeneeded = () => r.result.createObjectStore('drafts'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      const os = this.db.transaction('drafts').objectStore('drafts'), q = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      const [k, v] = await Promise.all([q(os.getAllKeys()), q(os.getAll())]); k.forEach((x, i) => this.all[x] = v[i]);
    } catch (e) { console.warn(e); }
  },
  /** Liefert false, wenn der Browser den Entwurf nicht festhalten kann. */
  async put(key, val) {
    if (val === undefined) delete this.all[key]; else this.all[key] = val;
    if (!this.db) return false;
    try { await new Promise((ok, no) => { const t = this.db.transaction('drafts', 'readwrite'), s = t.objectStore('drafts'); val === undefined ? s.delete(key) : s.put(val, key); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); return true; } catch (e) { console.warn(e); return false; }
  },
};

/* ---------- Eingegebene Texte: je Übung ein Eintrag im localStorage ---------- */
const Notes = {
  pre: 'knobelwerk-text-',
  valid: v => !!v && typeof v === 'object' && !Array.isArray(v),
  get(key) { try { const v = JSON.parse(localStorage.getItem(this.pre + key)); return this.valid(v) ? v : {}; } catch { return {}; } },
  set(key, val) { try { localStorage.setItem(this.pre + key, JSON.stringify(val)); return true; } catch { return false; } },
  keys() { try { return Object.keys(localStorage).filter(k => k.startsWith(this.pre)).map(k => k.slice(this.pre.length)); } catch { return []; } },
  all() { return Object.fromEntries(this.keys().map(k => [k, this.get(k)])); },
  /** Löscht die Texte einer Übung und aller darin eingebetteten Übungen. */
  remove(key) { this.keys().filter(k => k === key || k.startsWith(key + '/')).forEach(k => localStorage.removeItem(this.pre + k)); },
};
/** Formen für gespeicherte Eingaben. Sie können aus fremden Dateien stammen, deshalb kommt nur durch, was die Übungen selbst schreiben.
    Jede Form liefert den bereinigten Wert oder undefined, wenn er nicht zu gebrauchen ist. Werkzeuge nennen sie in keeps, je Schlüssel eine. */
const Keep = {
  text: v => typeof v === 'string' ? v : undefined,
  /** Zahl zwischen lo und hi, sonst undefined */
  num: (lo = -Infinity, hi = Infinity) => v => Number.isFinite(v) && v >= lo && v <= hi ? v : undefined,
  int: v => Number.isInteger(v) && v >= 0 ? v : undefined,
  /** Liste, in der Unbrauchbares wegfällt */
  list: f => v => Array.isArray(v) ? v.map(x => f(x)).filter(x => x !== undefined) : undefined,
  /** Liste mit festen Plätzen: Unbrauchbares wird durch none ersetzt, alle anderen behalten ihren Platz. */
  slots: (f, none) => v => Array.isArray(v) ? v.map(x => f(x) ?? none) : undefined,
  /** Punkt [x, y] */
  point: (lo, hi) => { const f = Keep.num(lo, hi); return v => Array.isArray(v) && v.length === 2 && v.every(x => f(x) !== undefined) ? [...v] : undefined; },
};
/** Schlüssel ohne Nummern: p0_1 und p2_0 haben beide die Form p#_#. */
const noteSlot = k => k.replace(/\d+/g, '#');
/** Behält von gespeicherten Eingaben nur bekannte Schlüssel in der erwarteten Form. Ohne type, etwa bei Texten zu geteilten Übungen, genügt die Form irgendeines Werkzeugs. Beim Öffnen wird dann noch einmal genau geprüft. */
function cleanNotes(notes, type) {
  const out = {}, all = type ? [TYPES[type]] : Object.values(TYPES);
  if (Notes.valid(notes)) for (const [k, v] of Object.entries(notes)) { const slot = noteSlot(k);
    for (const t of all) { const val = t.keeps && Object.hasOwn(t.keeps, slot) ? t.keeps[slot](v) : undefined; if (val !== undefined) { out[k] = val; break; } } }
  return out;
}
const findApp = id => Store.apps[id] || SAMPLES.find(a => a.id === id);
const findCol = id => Store.cols[id] || SAMPLE_COLS.find(c => c.id === id);

/* ---------- Teilen: Der Inhalt steckt komprimiert im Link ---------- */
async function pipe(bytes, stream, max) {
  const rd = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (max && n > max) throw Error('zu groß'); parts.push(value); }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
async function pack(obj) {
  const b = await pipe(new TextEncoder().encode(JSON.stringify(obj)), new CompressionStream('deflate-raw')); let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function unpack(s) {
  if (!window.DecompressionStream) throw Error('Browser zu alt');
  const b = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(await pipe(b, new DecompressionStream('deflate-raw'), 40e6)));
}
const slim = a => ({ type: a.type, title: a.title, task: a.task, subject: a.subject, level: a.level, success: a.success, hint: a.hint, data: a.data });
/** 53-Bit-Streuwert (cyrb53), nur zum Unterscheiden von Inhalten. */
function hash(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
/** Kennung einer Übung. Ohne eigene id (geteilt oder eingebettet) entscheidet der gesamte Inhalt, nicht nur der Titel. */
const appKey = a => a.id || 'geteilt-' + hash(JSON.stringify(slim(a)));
/** Kennungen aller Übungen einer Sammlung. Eigene Übungen behalten ihre id. In geteilten Sammlungen zählen die Sammlung, der Inhalt und,
    wenn dieselbe Übung mehrfach vorkommt, die wievielte sie ist. Ältere Links haben keine id der Sammlung, dort steht der ganze Inhalt dafür. */
function colKeys(c, apps) {
  const base = c.id || hash(JSON.stringify([c.title, c.desc, apps.map(slim)])), count = {};
  return apps.map(a => { if (a.id) return a.id; const k = appKey(a); count[k] = (count[k] || 0) + 1; return 'geteilt-' + hash([base, k, count[k]].join('|')); });
}
/** Lernstand und Texte aus der Zeit, als geteilte Sammlungen nur den Inhalt der Übung als Kennung hatten. Die erste Sammlung mit dieser Übung übernimmt sie, danach gelten sie als vergeben. */
const Old = {
  slot: 'knobelwerk-altbestand',
  now: () => [...new Set([...Object.keys(Store.done), ...Notes.keys().map(k => k.split('/')[0])])].filter(k => k.startsWith('geteilt-')),
  list() { try { const v = JSON.parse(localStorage.getItem(this.slot)); return Array.isArray(v) ? v : []; } catch { return []; } },
  set(v) { try { localStorage.setItem(this.slot, JSON.stringify([...new Set(v)])); } catch { } },
  /** Beim ersten Start dieser Fassung festhalten, was schon da ist. */
  init() { try { if (localStorage.getItem(this.slot) == null) this.set(this.now()); } catch { } },
  async adopt(apps, keys) {
    for (const [i, a] of apps.entries()) { const from = appKey(a), to = keys[i], left = this.list(); if (a.id || !left.includes(from)) continue; this.set(left.filter(k => k !== from));
      for (const k of Notes.keys()) if (k === from || k.startsWith(from + '/')) { const t = to + k.slice(from.length); if (!Notes.keys().includes(t)) Notes.set(t, Notes.get(k)); }
      if (Store.done[from] && !Store.done[to]) try { await Store.put('done', to, Store.done[from]); } catch (e) { console.warn(e); } }
  },
};
/** Fremde Daten (Link oder Datei) auf bekannte Felder und Typen begrenzen. */
function checkApp(a, inner) {
  if (inner && Object.hasOwn(TYPES, a?.type) && TYPES[a.type].container) throw Error('Lernwege lassen sich nicht ineinander einbetten');
  if (!a || !Object.hasOwn(TYPES, a.type) || typeof a.data !== 'object' || !a.data) throw Error('Unbekannte Übung');
  const s = k => typeof a[k] === 'string' ? a[k] : '';
  const data = cleanData(TYPES[a.type].fields, a.data), err = validate(TYPES[a.type].fields, data);
  if (err) throw Error(err);
  return { type: a.type, title: s('title') || 'Ohne Titel', task: s('task'), subject: s('subject'), level: s('level'), success: s('success'), hint: s('hint'), data };
}
function download(name, text, mime = 'application/json') { const u = URL.createObjectURL(new Blob([text], { type: mime })); const a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
const fileName = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'uebung';

/* ---------- Registrierung der Übungstypen ---------- */
const TYPES = {};
const GROUPS = [
  { id: 'zuordnen', name: 'Zuordnen', color: ROD[2] }, { id: 'ordnen', name: 'Ordnen und Schätzen', color: ROD[10] },
  { id: 'fragen', name: 'Fragen beantworten', color: ROD[9] }, { id: 'schreiben', name: 'Schreiben', color: ROD[6] }, { id: 'spielen', name: 'Rätseln und Spielen', color: ROD[4] },
  { id: 'hoeren', name: 'Hören und Sprechen', color: ROD[5] }, { id: 'zeigen', name: 'Darstellen und Erkunden', color: ROD[3] }, { id: 'wege', name: 'Lernwege bauen', color: ROD[8] },
  { id: 'mathe', name: 'Rechnen und Zeichnen', color: ROD[2] }, { id: 'klasse', name: 'Im Klassenzimmer', color: ROD[7] }];
/** pic: "x,y,breite,höhe,farbnummer[,rundung]" je Stab, Zeichenfläche 80×56 */
const addType = (id, def) => { TYPES[id] = { id, ...def }; };
function pic(id) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 80 56'); s.setAttribute('class', 'pic'); s.setAttribute('aria-hidden', 'true');
  for (const p of TYPES[id].pic.split(' ')) { const [x, y, w, hh, c, r] = p.split(',').map(Number), e = document.createElementNS(NS, 'rect');
    Object.entries({ x, y, width: w, height: hh, rx: r || 1.5, fill: c === 0 ? '#C9D8D2' : ROD[c] }).forEach(([k, v]) => e.setAttribute(k, v)); if (c === 1) e.setAttribute('stroke', '#9DB5AC'); s.append(e); }
  return s;
}
