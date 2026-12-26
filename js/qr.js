'use strict';
/* QR-Code (Byte-Modus, Fehlerkorrektur L) nach ISO/IEC 18004, ohne fremde Bibliothek */
function qrMatrix(text) {
  const ECC = [7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
  const BLK = [1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25];
  const data = new TextEncoder().encode(text);
  const raw = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r >> 3; };
  let v = 1, cap;
  for (; ; v++) { if (v > 40) return null; cap = raw(v) - ECC[v - 1] * BLK[v - 1]; if (4 + (v < 10 ? 8 : 16) + data.length * 8 <= cap * 8) break; }
  const bits = [], push = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); };
  push(4, 4); push(data.length, v < 10 ? 8 : 16); data.forEach(b => push(b, 8)); push(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0xEC; cw.length < cap; p ^= 0xEC ^ 0x11) cw.push(p);
  const mul = (a, b) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (b >>> i & 1) * a; } return z; };
  const ec = ECC[v - 1], nb = BLK[v - 1], gen = new Array(ec).fill(0); gen[ec - 1] = 1;
  for (let i = 0, root = 1; i < ec; i++) { for (let j = 0; j < ec; j++) { gen[j] = mul(gen[j], root); if (j + 1 < ec) gen[j] ^= gen[j + 1]; } root = mul(root, 2); }
  const total = raw(v), short = nb - total % nb, sl = Math.floor(total / nb), blocks = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = cw.slice(k, k += sl - ec + (i < short ? 0 : 1)), rem = new Array(ec).fill(0);
    for (const b of d) { const f = b ^ rem.shift(); rem.push(0); gen.forEach((g, j) => rem[j] ^= mul(g, f)); } blocks.push([d, rem]); }
  const out = []; for (let i = 0; i <= sl - ec; i++) blocks.forEach(([d]) => { if (i < d.length) out.push(d[i]); }); for (let i = 0; i < ec; i++) blocks.forEach(([, r]) => out.push(r[i]));
  const n = v * 4 + 17, m = Array.from({ length: n }, () => new Array(n).fill(false)), fn = m.map(r => [...r]);
  const set = (x, y, d) => { m[y][x] = !!d; fn[y][x] = true; };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
  if (v > 1) { const na = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2, pos = [6]; for (let p = n - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    pos.forEach((a, i) => pos.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); })); }
  const format = mask => { const d = 1 << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537; const b = (d << 10 | r) ^ 0x5412, g = i => b >>> i & 1;
    for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, g(i)); set(8, n - 8, 1); };
  format(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1F25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, b >>> i & 1); set(c, a, b >>> i & 1); } }
  let k = 0; for (let r = n - 1; r >= 1; r -= 2) { if (r === 6) r = 5; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = r - j, y = (r + 1 & 2) === 0 ? n - 1 - i : i; if (!fn[y][x] && k < out.length * 8) { m[y][x] = !!(out[k >>> 3] >>> 7 - (k & 7) & 1); k++; } } }
  const M = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const flip = f => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fn[y][x] && f(x, y) === 0) m[y][x] = !m[y][x]; };
  const score = () => { let s = 0, dark = 0; for (let a = 0; a < n; a++) for (const get of [i => m[a][i], i => m[i][a]]) { let run = 0, last = null; for (let i = 0; i < n; i++) { const c = get(i); if (c === last) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else { run = 1; last = c; } } }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (m[y][x]) dark++; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; } return s + Math.floor(Math.abs(dark * 20 / n / n - 10)) * 10; };
  let best = 0, bs = Infinity; M.forEach((f, i) => { flip(f); format(i); const s = score(); if (s < bs) { bs = s; best = i; } flip(f); });
  flip(M[best]); format(best); return m;
}
function qrCanvas(text) {
  const m = qrMatrix(text); if (!m) return null; const s = Math.max(3, Math.ceil(480 / (m.length + 8))), c = h('canvas.qr', { role: 'img', 'aria-label': 'QR-Code zum Link' }); c.width = c.height = (m.length + 8) * s;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; m.forEach((r, y) => r.forEach((d, x) => d && g.fillRect((x + 4) * s, (y + 4) * s, s, s))); return c;
}
