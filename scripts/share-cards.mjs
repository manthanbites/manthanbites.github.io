// ManthanBites: har article ka share card (WhatsApp / Facebook / Pinterest preview).
// Article ki apni photo ke upar title likhkar 1200x630 ki image banata hai:
//   assets/img/share/og-<article-ka-naam>.jpg
// Phir article HTML ke og:image aur twitter:image us card par laga deta hai.
// - Card tabhi dobara banta hai jab title ya photo badle.
// - Kisi article ko isse bachana ho to us HTML me ye line daal dein:   <!-- share-card: off -->
// - Agar server par Hindi font nahi mila, to kuch nahi karta (toote hue akshar wali image nahi banti).
// Ye script `sharp` package use karti hai; workflow use khud install karta hai.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

let sharp;
try { sharp = (await import('sharp')).default; }
catch { console.log('sharp install nahi hai, share cards skip.'); process.exit(0); }

const ROOT = process.cwd();
const SITE = 'https://manthanbites.github.io';
const OUT_DIR = path.join(ROOT, 'assets', 'img', 'share');
const STATE = path.join(ROOT, 'assets', 'data', 'share-card-hashes.json');
const TEMPLATE = 'v1';                       // design badalne par isko v2 kar dein, to sab cards dobara banenge
const W = 1200, H = 630;
const FONT = 'Noto Sans Devanagari';
const BRAND = 'ManthanBites';
const AUTHOR = 'रजनी पंत';

// ---- Hindi font hai ya nahi ----
function hasHindiFont() {
  if (process.env.FORCE_NO_FONT) return false;
  try { return execFileSync('fc-list', [':lang=hi', 'family'], { encoding: 'utf8' }).trim().length > 0; }
  catch { return false; }
}
if (!hasHindiFont()) {
  console.log('Hindi (Devanagari) font nahi mila, isliye share cards nahi banaye. (Workflow me fonts-noto-core install hona chahiye.)');
  process.exit(0);
}

const sha = (b) => crypto.createHash('sha1').update(b).digest('hex');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const state = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};

const posts = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/posts.json'), 'utf8')).posts || [];
fs.mkdirSync(OUT_DIR, { recursive: true });

async function textImg(markup, font, width) {
  return sharp({ text: { text: markup, font, width, rgba: true, wrap: 'word' } }).png().toBuffer();
}

async function makeCard(post, imgBuf) {
  // 1) photo (ya photo na ho to hara background), 1200x630
  const base = imgBuf
    ? sharp(imgBuf).resize(W, H, { fit: 'cover', position: 'centre' })
    : sharp({ create: { width: W, height: H, channels: 3, background: '#173f35' } });

  // 2) neeche ka gehra parda, taaki safed title saaf padhi jaaye
  const veil = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#06201a" stop-opacity="0.35"/>
      <stop offset="0.38" stop-color="#06201a" stop-opacity="0.15"/>
      <stop offset="1" stop-color="#06201a" stop-opacity="0.94"/>
    </linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    <rect x="0" y="${H - 10}" width="${W}" height="10" fill="#4e9470"/>
  </svg>`);

  // 3) title: lamba ho to font chhota karke max 3 line me
  const PAD = 64, TW = W - PAD * 2;
  let title = null;
  for (const size of [58, 52, 46, 41]) {
    const t = await textImg(`<span foreground="#ffffff" font_weight="bold">${esc(post.title)}</span>`, `${FONT} ${size}`, TW);
    const m = await sharp(t).metadata();
    title = { buf: t, h: m.height };
    if (m.height <= size * 1.9 * 3) break;
  }

  // 4) brand (upar-baayein) aur lekhak (title ke neeche)
  const brand = await textImg(`<span foreground="#ffffff" font_weight="bold">${BRAND}</span>`, `${FONT} 30`, 400);
  const bm = await sharp(brand).metadata();
  const pill = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${bm.width + 44}" height="${bm.height + 22}">
    <rect width="100%" height="100%" rx="${Math.round((bm.height + 22) / 2)}" fill="#0f2c24" fill-opacity="0.82"/></svg>`);
  const author = await textImg(`<span foreground="#cfe9dc">${esc(AUTHOR)} · सेहत की छोटी आदतें</span>`, `${FONT} 27`, TW);
  const am = await sharp(author).metadata();

  const authorTop = H - 40 - am.height;
  const titleTop = Math.max(110, authorTop - 16 - title.h);

  return base.composite([
    { input: veil, left: 0, top: 0 },
    { input: pill, left: PAD, top: 44 },
    { input: brand, left: PAD + 22, top: 44 + 11 },
    { input: title.buf, left: PAD, top: titleTop },
    { input: author, left: PAD, top: authorTop },
  ]).jpeg({ quality: 84, progressive: true, mozjpeg: true }).toBuffer();
}

// ---- meta tag badalne ka chhota madadgaar ----
function setMeta(html, attr, name, value) {
  let hit = false;
  const out = html.replace(/<meta\b[^>]*>/gi, (tag) => {
    const a = tag.match(new RegExp(`\\b${attr}\\s*=\\s*["']${name}["']`, 'i'));
    if (!a) return tag;
    hit = true;
    return tag.replace(/(\bcontent\s*=\s*)(["'])[^"']*\2/i, `$1"${value}"`);
  });
  return { html: out, hit };
}

let made = 0, rewired = 0;
for (const p of posts) {
  const slug = p.url.replace(/\.html$/, '');
  const page = path.join(ROOT, p.url);
  if (!fs.existsSync(page)) continue;
  let html = fs.readFileSync(page, 'utf8');
  if (/<!--\s*share-card:\s*off\s*-->/i.test(html)) continue;

  const imgPath = p.image ? path.join(ROOT, p.image) : '';
  const imgBuf = imgPath && fs.existsSync(imgPath) ? fs.readFileSync(imgPath) : null;
  const key = sha(`${TEMPLATE}|${p.title}|${imgBuf ? sha(imgBuf) : 'none'}`);
  const out = path.join(OUT_DIR, `og-${slug}.jpg`);

  if (state[slug] !== key || !fs.existsSync(out)) {
    try {
      fs.writeFileSync(out, await makeCard(p, imgBuf));
      state[slug] = key; made++;
      console.log(`  card bana: assets/img/share/og-${slug}.jpg`);
    } catch (e) { console.log(`  card nahi bana (${slug}): ${e.message}`); continue; }
  }

  // article HTML me og:image / twitter:image us card par
  const url = `${SITE}/assets/img/share/og-${slug}.jpg`;
  let next = html, any = false;
  for (const [attr, name, val] of [['property', 'og:image', url], ['name', 'twitter:image', url], ['property', 'og:image:width', '1200'], ['property', 'og:image:height', '630'], ['property', 'og:image:type', 'image/jpeg']]) {
    const r = setMeta(next, attr, name, val);
    next = r.html; any = any || r.hit;
  }
  if (next !== html) { fs.writeFileSync(page, next); rewired++; }
}

for (const k of Object.keys(state)) if (!posts.some((p) => p.url.replace(/\.html$/, '') === k)) delete state[k];
fs.mkdirSync(path.dirname(STATE), { recursive: true });
const json = JSON.stringify(state, null, 2) + '\n';
if (!fs.existsSync(STATE) || fs.readFileSync(STATE, 'utf8') !== json) fs.writeFileSync(STATE, json);
console.log(`share-cards: ${made} card bane, ${rewired} article ke og:image badle`);
