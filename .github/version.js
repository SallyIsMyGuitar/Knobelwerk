'use strict';
/* Vergibt die Versionsnummer beim Veröffentlichen und trägt sie in index.html ein. Aufruf in workflows/deploy.yml.
   Erster Deploy des Tages: 2026.12.28, danach 2026.12.28-a, 2026.12.28-b … Der Tag gilt nach deutscher Zeit. */
const fs = require('node:fs'), path = require('node:path');
const LEER = '<meta name="version" content="">';

const day = date => { const p = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date).map(x => [x.type, x.value])); return `${p.year}.${p.month}.${p.day}`; };
/** 0 → '', 1 → '-a', 26 → '-z', 27 → '-aa' */
const suffix = n => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(97 + (n - 1) % 26) + s; return s && '-' + s; };
/** earlier: Anzahl der Deploys, die heute schon erfolgreich waren */
const versionFor = (now, earlier) => day(now) + suffix(earlier);
const stamp = (html, version) => { if (html.split(LEER).length !== 2) throw new Error(`index.html braucht genau einmal ${LEER}`); return html.replace(LEER, `<meta name="version" content="${version}">`); };

/** Zählt die Deploys von heute bei GitHub. Fehlgeschlagene und noch laufende zählen nicht. */
async function countToday(now, get) {
  let n = 0;
  for (let page = 1; ; page++) {
    const list = await get(`deployments?environment=github-pages&per_page=100&page=${page}`), today = list.filter(d => day(new Date(d.created_at)) === day(now));
    for (const d of today) if ((await get(`deployments/${d.id}/statuses?per_page=100`)).some(s => s.state === 'success')) n++;
    if (list.length < 100 || today.length < list.length) return n;
  }
}

async function main() {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_TOKEN } = process.env, now = new Date(), file = path.join(__dirname, '..', 'index.html');
  const get = async url => { const r = await fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/${url}`, { headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error(`GitHub antwortet mit ${r.status} auf ${url}`); return r.json(); };
  const version = versionFor(now, await countToday(now, get));
  fs.writeFileSync(file, stamp(fs.readFileSync(file, 'utf8'), version)); console.log(`Version ${version}`);
}
module.exports = { versionFor, stamp, countToday };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
