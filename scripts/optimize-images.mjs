// ManthanBites: badi images apne aap chhoti.
// Kaam: assets/img ke andar jo JPG/PNG image BADI hai (150 KB se zyada ya 1200 px se chaudi),
// use usi naam aur usi format me chhota kar deta hai (isliye article ke HTML me kuch nahi badalna padta).
// - Jo images pehle se chhoti hain (150 KB tak, 1200 px tak) unhe chhua nahi jaata.
// - Ek image sirf ek baar compress hoti hai (dobara-dobara compress karne se quality bigadti hai).
// - og-... naam wali (WhatsApp/Google share image) files ko kabhi nahi chhua jaata.
// - Purani badi file GitHub ki history me surakshit rehti hai.
// Ye script `sharp` naam ka package use karti hai; workflow use khud install kar leta hai.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

let sharp;
try { sharp = (await import('sharp')).default; }
catch { console.log('sharp install nahi hai, image optimize skip.'); process.exit(0); }

const ROOT = process.cwd();
const DIR = path.join(ROOT, 'assets', 'img');
const STATE = path.join(ROOT, 'assets', 'data', 'image-hashes.json');

const MAX_WIDTH = 1200;          // isse chaudi image 1200 px par laayi jaati hai
const BIG_BYTES = 150 * 1024;    // isse badi file hi chhuyi jaati hai
const MIN_SAVING = 0.10;         // kam se kam 10% bachat ho tabhi file badalti hai
const JPG_QUALITY = 80;

const sha = (buf) => crypto.createHash('sha1').update(buf).digest('hex');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const kb = (n) => `${Math.round(n / 1024)} KB`;

if (!fs.existsSync(DIR)) { console.log('assets/img nahi mila'); process.exit(0); }

const state = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {};
const files = walk(DIR).filter((f) => /\.(jpe?g|png)$/i.test(f) && !/^og-/i.test(path.basename(f)));
let changed = 0, saved = 0;

for (const f of files) {
  const rel = path.relative(ROOT, f).split(path.sep).join('/');
  const buf = fs.readFileSync(f);
  const h = sha(buf);
  if (state[rel] === h) continue;                       // pehle se dekhi/optimize ho chuki

  let meta;
  try { meta = await sharp(buf).metadata(); } catch { console.log(`  padh nahi paya: ${rel}`); continue; }

  const big = buf.length > BIG_BYTES || (meta.width || 0) > MAX_WIDTH;
  if (!big) { state[rel] = h; continue; }               // chhoti image: jaisi hai waisi

  let pipe = sharp(buf).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true });
  pipe = /\.png$/i.test(f)
    ? pipe.png({ compressionLevel: 9, effort: 10 })
    : pipe.jpeg({ quality: JPG_QUALITY, progressive: true, mozjpeg: true });
  const out = await pipe.toBuffer();

  const resized = (meta.width || 0) > MAX_WIDTH;
  if (out.length < buf.length * (1 - MIN_SAVING) || (resized && out.length < buf.length)) {
    fs.writeFileSync(f, out);
    state[rel] = sha(out);
    changed++; saved += buf.length - out.length;
    console.log(`  chhoti ki: ${rel}  ${kb(buf.length)} -> ${kb(out.length)}`);
  } else {
    state[rel] = h;
  }
  if (/\.png$/i.test(f) && Math.min(out.length, buf.length) > 300 * 1024) {
    console.log(`  DHYAN: ${rel} PNG hai aur ab bhi ${kb(Math.min(out.length, buf.length))} ki hai. Photo ke liye JPG behtar rehta hai.`);
  }
}

for (const k of Object.keys(state)) if (!fs.existsSync(path.join(ROOT, k))) delete state[k];
fs.mkdirSync(path.dirname(STATE), { recursive: true });
const json = JSON.stringify(state, null, 2) + '\n';
if (!fs.existsSync(STATE) || fs.readFileSync(STATE, 'utf8') !== json) fs.writeFileSync(STATE, json);
console.log(`optimize-images: ${files.length} images dekhi, ${changed} chhoti ki, ${kb(saved)} bachaye`);
