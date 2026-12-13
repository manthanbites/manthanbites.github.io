// ManthanBites: Share Kit builder.
// Har article ke liye WhatsApp message, Pinterest title/description aur Short ka hook + points
// apne aap banata hai aur share-kit.md me likh deta hai. Koi package install nahi chahiye.

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE = 'https://manthanbites.github.io';
const CHANNEL = 'https://whatsapp.com/channel/0029Vb9auDaGehEKg9tXzT3p';

const posts = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/posts.json'), 'utf8')).posts || [];

const clean = (s = '') =>
  s.replace(/<[^>]+>/g, ' ')
   .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
   .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
   .replace(/\s+/g, ' ').trim();

const cut = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).trim() + '…');

function headings(file) {
  try {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const main = html.match(/<main[\s\S]*?<\/main>/i)?.[0] || html;
    const list = [...main.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)]
      .map((m) => clean(m[1]))
      .filter((t) => t && t.length > 6 && t.length < 90 && !/इस लेख में|निष्कर्ष|संदर्भ|अक्सर पूछे|FAQ|डिस्क्लेमर|ध्यान दें/i.test(t));
    return list.slice(0, 3);
  } catch {
    return [];
  }
}

const hashtags = '#ManthanBites #HealthyHabits #MindfulEating #DesiDiet #HealthTips';

let out = '# Share Kit (apne aap banti hai)\n\n';
out += 'Har article ke liye ready WhatsApp message, Pinterest text aur Short ka hook. Bas copy-paste karein.\n\n';
out += `Aakhri update: ${new Date().toISOString().slice(0, 10)} | Articles: ${posts.length}\n\n---\n\n`;

for (const p of posts) {
  const link = `${SITE}/${p.url}`;
  const pts = headings(p.url);
  const ptsText = pts.length ? pts.map((t) => `• ${t}`).join('\n') : '';
  const desc = clean(p.description || '');

  out += `## ${p.title}\n\n`;
  out += `Link: ${link}\nCategory: ${p.category || '-'} | Date: ${p.date || '-'}\n\n`;

  out += '### 1) WhatsApp Channel message\n\n```\n';
  out += `📖 नया लेख: ${p.title}\n\n${cut(desc, 160)}\n\n`;
  if (ptsText) out += `इसमें पढ़ें:\n${ptsText}\n\n`;
  out += `👉 पूरा लेख पढ़ें: ${link}\n\n`;
  out += `🔔 ऐसे और लेख पाने के लिए हमारा चैनल फ़ॉलो करें:\n${CHANNEL}\n`;
  out += '```\n\n';

  out += '### 2) Pinterest\n\n```\n';
  out += `Title: ${cut(p.title, 100)}\n`;
  out += `Description: ${cut(desc, 400)} ${hashtags}\n`;
  out += `Link: ${link}\n`;
  out += '```\n\n';

  out += '### 3) YouTube Short / Reel ka hook aur points\n\n```\n';
  out += `Hook (pehli line): ${p.title}\n`;
  if (pts.length) out += `Points:\n${pts.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n`;
  out += `Aakhri line: पूरा लेख पढ़ने के लिए link description में है।\n`;
  out += `Caption: ${cut(p.title, 80)} ${hashtags}\n`;
  out += '```\n\n---\n\n';
}

fs.writeFileSync(path.join(ROOT, 'share-kit.md'), out);
console.log(`share-kit.md ban gayi (${posts.length} articles)`);
