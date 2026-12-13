// ManthanBites: "Last updated" tareekh apne aap.
// Kaam: har article ke asli TEXT ka fingerprint (hash) yaad rakhta hai.
//  - Agar article ka text badla hai  -> aaj ki tareekh dateModified, schema aur dikhne wali "अपडेट" line me lag jaati hai.
//  - Agar sirf design/CSS/script badli -> tareekh nahi badalti (jhoothi "updated" nahi dikhti).
// Pehli baar chalne par kuch nahi badalta, bas fingerprint yaad karta hai
// (dikhne wali tareekh ko schema ki dateModified se milata hai; jahan tareekh nahi hai wahan jodta hai).
// Koi package install nahi chahiye (sirf Node.js).

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const STATE = path.join(ROOT, 'assets', 'data', 'content-hashes.json');

const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];

const todayIST = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const fmt = (iso, lang) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${(lang === 'hi' ? HI : EN)[m - 1]} ${y}`;
};

const DATE = '\\d{1,2}\\s+[A-Za-z\\u0900-\\u097F]+\\s+\\d{4}';

function isArticle(html) {
  const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const b of blocks) {
    try {
      const data = JSON.parse(b[1]);
      const list = Array.isArray(data) ? data : data['@graph'] || [data];
      if (list.some((x) => /^(Article|BlogPosting|NewsArticle)$/.test([].concat(x['@type'] || []).join()))) return true;
    } catch (e) { /* toota hua JSON-LD ignore */ }
  }
  return false;
}

function fingerprint(html) {
  const main = html.match(/<main[\s\S]*<\/main>/i)?.[0] || html;
  const text = main
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<div class="related"[\s\S]*?<\/div>/gi, ' ')
    .replace(/<p class="mbx-updated"[\s\S]*?<\/p>/gi, ' ')
    .replace(new RegExp('(Updated|अपडेट)\\s*:\\s*(<time[^>]*>)?\\s*' + DATE, 'g'), ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return crypto.createHash('sha1').update(text).digest('hex');
}

function currentModified(html) {
  const m = html.match(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})/) || html.match(/"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : '';
}

function applyDate(html, iso) {
  let out = html;

  // 1) Schema + meta
  out = out.replace(/("dateModified"\s*:\s*")[^"]*(")/g, `$1${iso}$2`);
  out = out.replace(/(<meta[^>]*property=["']article:modified_time["'][^>]*content=["'])[^"']*(["'])/gi, `$1${iso}$2`);

  // 2) Dikhne wali tareekh (alag-alag likhne ke tareeke)
  let found = false;
  const lang = (label) => (label === 'Updated' ? 'en' : 'hi');

  // <time datetime="..">Updated: 12 December 2026</time>
  out = out.replace(new RegExp('<time\\b[^>]*datetime="[^"]*"[^>]*>\\s*(Updated|अपडेट)\\s*:\\s*' + DATE + '\\s*</time>', 'g'),
    (m, label) => { found = true; return `<time datetime="${iso}">${label}: ${fmt(iso, lang(label))}</time>`; });

  // अपडेट: <time datetime="..">27 नवंबर 2026</time>
  out = out.replace(new RegExp('(Updated|अपडेट)(\\s*:\\s*)<time\\b[^>]*datetime="[^"]*"[^>]*>\\s*' + DATE + '\\s*</time>', 'g'),
    (m, label, sep) => { found = true; return `${label}${sep}<time datetime="${iso}">${fmt(iso, lang(label))}</time>`; });

  // simple text: अपडेट: 11 दिसंबर 2026  /  Updated: 28 November 2026
  out = out.replace(new RegExp('(Updated|अपडेट)(\\s*:\\s*)' + DATE, 'g'),
    (m, label, sep) => { found = true; return `${label}${sep}${fmt(iso, lang(label))}`; });

  // 3) Agar kahin dikhne wali tareekh nahi mili, to heading/byline ke baad ek chhoti line jodein
  if (!found) {
    const line = `<p class="mbx-updated" style="margin:6px 0 16px;font-size:14px;opacity:.85">अपडेट: <time datetime="${iso}">${fmt(iso, 'hi')}</time></p>`;
    const h1End = out.search(/<\/h1>/i);
    if (h1End !== -1) {
      const afterH1 = h1End + 5;
      const rest = out.slice(afterH1);
      const by = rest.match(/^\s*<p[^>]*class="[^"]*byline[^"]*"[\s\S]*?<\/p>/i);
      const at = afterH1 + (by ? by[0].length : 0);
      out = out.slice(0, at) + '\n  ' + line + out.slice(at);
    }
  }
  return out;
}

const state = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
const first = !Object.keys(state).length;
const today = todayIST();
const files = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
let touched = 0;

for (const f of files) {
  const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (!isArticle(html)) continue;

  const hash = fingerprint(html);
  const ld = currentModified(html);
  const rec = state[f];
  let modified;

  if (!rec) {
    modified = ld || today;                       // pehli baar: jo tareekh pehle se hai wahi
  } else if (rec.hash !== hash) {
    modified = today;                             // text badla -> aaj ki tareekh
    console.log(`  text badla: ${f} -> ${today}`);
  } else {
    modified = ld && ld > rec.modified ? ld : rec.modified;   // koi badlav nahi (haath se nayi date likhi ho to wo maani jaayegi)
  }

  state[f] = { hash, modified };
  const next = applyDate(html, modified);
  if (next !== html) { fs.writeFileSync(path.join(ROOT, f), next); touched++; console.log(`  tareekh theek ki: ${f} (${modified})`); }
}

// purani entries hata do (jo file ab nahi hai)
for (const k of Object.keys(state)) if (!files.includes(k)) delete state[k];

fs.mkdirSync(path.dirname(STATE), { recursive: true });
const out = JSON.stringify(state, null, 2) + '\n';
if (!fs.existsSync(STATE) || fs.readFileSync(STATE, 'utf8') !== out) fs.writeFileSync(STATE, out);
console.log(`update-dates: ${Object.keys(state).length} articles, ${touched} file(s) me tareekh badli${first ? ' (pehli baar: fingerprint yaad kiye)' : ''}`);
