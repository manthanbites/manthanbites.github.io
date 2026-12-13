// ManthanBites: site ki speed ki hafte wali report.
// Do kaam karti hai:
//   node scripts/speed-report.mjs urls    -> jaanchne wale pages ki list banati hai (home, articles, sabse naye 2 lekh)
//   node scripts/speed-report.mjs report  -> Lighthouse ke natije padhkar speed-report.md banati hai
// Koi package install nahi chahiye (sirf Node.js).

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE = 'https://manthanbites.github.io';
const LH_DIR = path.join(ROOT, '.lighthouseci');
const HISTORY = path.join(ROOT, 'assets', 'data', 'speed-history.json');
const mode = process.argv[2] || 'report';

// ---------- 1) kaun se pages jaanchne hain ----------
if (mode === 'urls') {
  let posts = [];
  try { posts = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/posts.json'), 'utf8')).posts || []; } catch { /* ignore */ }
  const list = [`${SITE}/`, `${SITE}/articles.html`, ...posts.slice(0, 2).map((p) => `${SITE}/${p.url}`)];
  const out = process.env.GITHUB_OUTPUT;
  const text = `list<<EOF\n${list.join('\n')}\nEOF\n`;
  if (out) fs.appendFileSync(out, text); else console.log(text);
  process.exit(0);
}

// ---------- 2) report ----------
const HINTS = {
  'render-blocking-resources': 'Page dikhne se pehle kuch CSS/JS files ruki hui hain. Kam CSS files jodne se page jaldi dikhega.',
  'unused-css-rules': 'Bahut saari CSS aisi hai jo is page par kaam hi nahi aa rahi. CSS files ko jodkar chhota karna chahiye.',
  'unused-javascript': 'Kuch JavaScript is page par use nahi ho raha.',
  'uses-optimized-images': 'Kuch images ko aur chhota kiya ja sakta hai.',
  'uses-responsive-images': 'Mobile par zarurat se badi image aa rahi hai.',
  'offscreen-images': 'Jo images abhi screen par nahi hain unhe baad me load karna chahiye (lazy loading).',
  'modern-image-formats': 'WebP/AVIF jaise naye format se images chhoti ho sakti hain.',
  'uses-text-compression': 'Text files compress nahi ho rahi (GitHub Pages me aam taur par apne aap hota hai).',
  'server-response-time': 'Server ka pehla jawab dheema hai.',
  'unminified-css': 'CSS ko "minify" (chhota) kiya ja sakta hai.',
  'unminified-javascript': 'JavaScript ko "minify" (chhota) kiya ja sakta hai.',
  'font-display': 'Font load hone tak text dikhna band ho sakta hai.',
  'total-byte-weight': 'Page ka kul size bahut bada hai.',
  'unused-css': 'Bahut saari CSS use nahi ho rahi.',
};

if (!fs.existsSync(LH_DIR)) { console.log('.lighthouseci nahi mila, report skip.'); process.exit(0); }
const lhrs = fs.readdirSync(LH_DIR).filter((f) => /^lhr-.*\.json$/.test(f)).map((f) => {
  try { return JSON.parse(fs.readFileSync(path.join(LH_DIR, f), 'utf8')); } catch { return null; }
}).filter((x) => x && x.categories && x.audits);
if (!lhrs.length) { console.log('Lighthouse ka koi natija nahi mila, report skip.'); process.exit(0); }

// har URL ke liye beech wala (median) run
const byUrl = new Map();
for (const r of lhrs) {
  const u = r.finalDisplayedUrl || r.finalUrl || r.requestedUrl;
  if (!byUrl.has(u)) byUrl.set(u, []);
  byUrl.get(u).push(r);
}
const score = (r, k) => Math.round(((r.categories[k] || {}).score || 0) * 100);
const median = (arr) => arr.slice().sort((a, b) => score(a, 'performance') - score(b, 'performance'))[Math.floor(arr.length / 2)];
const num = (r, id) => (r.audits[id] && r.audits[id].numericValue) || 0;
const sec = (ms) => `${(ms / 1000).toFixed(1)} s`;
const mb = (b) => `${(b / 1048576).toFixed(2)} MB`;
const icon = (s) => (s >= 90 ? '🟢' : s >= 50 ? '🟠' : '🔴');

const history = fs.existsSync(HISTORY) ? JSON.parse(fs.readFileSync(HISTORY, 'utf8')) : [];
const prev = history.length ? history[history.length - 1].pages || {} : {};
const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const snap = {};

let md = '# Speed Report (mobile, apne aap banti hai)\n\n';
md += `Aakhri jaanch: ${today} | Pages: ${byUrl.size}\n\n`;
md += 'Score 90+ 🟢 achha, 50–89 🟠 theek, 50 se neeche 🔴 dheema. Ye test ek dheeme mobile phone aur 4G par hota hai, isliye asli visitors ko aksar isse achha milta hai.\n\n';
md += '| Page | Speed | Accessibility | Best Practices | SEO | Pichhle hafte se |\n|---|---|---|---|---|---|\n';

const details = [];
for (const [u, runs] of byUrl) {
  const r = median(runs);
  const s = { perf: score(r, 'performance'), a11y: score(r, 'accessibility'), bp: score(r, 'best-practices'), seo: score(r, 'seo') };
  snap[u] = s;
  const old = prev[u];
  const d = old ? s.perf - old.perf : null;
  const delta = d === null ? 'pehli baar' : d === 0 ? 'same' : d > 0 ? `+${d} ⬆️` : `${d} ⬇️`;
  const name = u.replace(SITE, '').replace(/^\//, '') || 'home (/)';
  md += `| ${name} | ${icon(s.perf)} ${s.perf} | ${s.a11y} | ${s.bp} | ${s.seo} | ${delta} |\n`;

  const opps = Object.entries(r.audits)
    .filter(([, a]) => a.details && a.details.type === 'opportunity' && (a.details.overallSavingsMs || 0) > 100)
    .sort((x, y) => y[1].details.overallSavingsMs - x[1].details.overallSavingsMs)
    .slice(0, 3);
  let t = `### ${name}\n\n`;
  t += `- Pehla content dikhne me: ${sec(num(r, 'first-contentful-paint'))}\n`;
  t += `- Sabse bada hissa dikhne me (LCP): ${sec(num(r, 'largest-contentful-paint'))} ${num(r, 'largest-contentful-paint') <= 2500 ? '✅' : '⚠️ (2.5 s se kam chahiye)'}\n`;
  t += `- Page hilna/kudna (CLS): ${num(r, 'cumulative-layout-shift').toFixed(3)} ${num(r, 'cumulative-layout-shift') <= 0.1 ? '✅' : '⚠️ (0.1 se kam chahiye)'}\n`;
  t += `- Click par jawab ruk-ruk kar (TBT): ${Math.round(num(r, 'total-blocking-time'))} ms ${num(r, 'total-blocking-time') <= 200 ? '✅' : '⚠️'}\n`;
  t += `- Page ka kul size: ${mb(num(r, 'total-byte-weight'))}\n`;
  if (opps.length) {
    t += '\nSabse zyada fayda dene wale sudhar:\n';
    for (const [id, a] of opps) t += `- ${a.title} (lagbhag ${sec(a.details.overallSavingsMs)} bach sakta hai)${HINTS[id] ? `: ${HINTS[id]}` : ''}\n`;
  }
  details.push(t);
}
md += '\n## Detail\n\n' + details.join('\n');

fs.writeFileSync(path.join(ROOT, 'speed-report.md'), md);

// itihaas (aakhri 12 hafte)
history.push({ date: today, pages: snap });
fs.mkdirSync(path.dirname(HISTORY), { recursive: true });
fs.writeFileSync(HISTORY, JSON.stringify(history.slice(-12), null, 2) + '\n');
console.log(`speed-report.md ban gayi (${byUrl.size} pages)`);
