// ManthanBites: har Somvaar ka "is hafte ka article" Issue banane ki taiyari.
// scripts/topics.txt me se pehla aisa topic chunta hai jiski .html file abhi repository me nahi hai.
// Natija: issue-title.txt aur issue-body.md likhta hai. Agar koi topic bacha nahi to SKIP likhta hai.
// Koi package install nahi chahiye (sirf Node.js).

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE = 'https://manthanbites.github.io';

const lines = fs.existsSync(path.join(ROOT, 'scripts/topics.txt'))
  ? fs.readFileSync(path.join(ROOT, 'scripts/topics.txt'), 'utf8').split('\n') : [];
const topics = lines.map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => {
  const [slug, title, keyword] = l.split('|').map((x) => (x || '').trim());
  return { slug, title, keyword };
}).filter((t) => t.slug && t.title);

const pending = topics.filter((t) => !fs.existsSync(path.join(ROOT, `${t.slug}.html`)));
const out = (name, text) => fs.writeFileSync(path.join(ROOT, name), text);

if (!pending.length) {
  out('issue-title.txt', 'SKIP');
  console.log('Koi naya topic nahi bacha. scripts/topics.txt me naye topics jodein.');
  process.exit(0);
}

const t = pending[0];
const published = fs.existsSync(path.join(ROOT, 'assets/data/posts.json'))
  ? (JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/posts.json'), 'utf8')).count || 0) : 0;

out('issue-title.txt', `इस हफ़्ते का लेख: ${t.title}`);
out('issue-body.md', `## इस हफ़्ते का topic

**${t.title}**

- Mukhya keyword: \`${t.keyword || '-'}\`
- File ka naam: \`${t.slug}.html\`
- Abhi tak chhape lekh: ${published} | Bache hue topics: ${pending.length}

## Checklist (ek-ek karke tick karein)

- [ ] Claude se lekh likhwaya (neeche ka prompt use karein)
- [ ] Lekh me kam se kam 2 bharose layak sandarbh (PubMed, WHO, ICMR-NIN, FSSAI) joda, aur check kiya ki wo daave ko sach me support karte hain
- [ ] Pehle dikhne wale hisse me seedha jawab likha (lekh ke upar 2–3 line ka summary)
- [ ] Disclaimer, "doctor se salah lein" wali line, lekhak ka naam aur editorial policy link hai
- [ ] Ek photo ready hai (JPG, 1200 px chaudi) aur \`assets/img/articles/\` me daali
- [ ] \`${t.slug}.html\` GitHub par upload ki
- [ ] Actions me hara ✅ aaya (trust-report.md aur seo-report.md me ⚠️ nahi)
- [ ] Google Search Console me URL dalkar **Request indexing** dabaya: ${SITE}/${t.slug}.html
- [ ] \`share-kit.md\` se WhatsApp Channel par message bheja
- [ ] Pinterest aur ek Short/Reel banaya (share-kit.md me hook aur points hain)

## Claude ke liye prompt (copy-paste karein)

\`\`\`
Mere health blog ManthanBites ke liye ek Hindi article likho.
Topic: ${t.title}
Keyword: ${t.keyword || t.title}
Niyam: seedhi, saral Hindi; shuru me 2–3 line ka seedha jawab; chhote H2 headings; koi bhi ilaaj, guarantee ya "pakka theek hoga" jaisa daava nahi;
akhir me FAQ (3 sawal), kam se kam 2 bharose layak sandarbh (PubMed/WHO/ICMR-NIN) asli link ke saath,
doctor/dietitian se salah wali line, aur "yeh sirf shaikshik jaankari hai" wala disclaimer.
Main apni site ka ek purana article (jaise nashta-chhodna-sahi-ya-galat.html) saath me bhej raha hoon. Naya article bilkul usi HTML banawat me banao, taaki header, footer aur styling same rahe.
\`\`\`

_Ye Issue apne aap banta hai. Article upload hone ke baad is Issue ko band kar dein._
`);
console.log(`Agla topic: ${t.slug} (${pending.length} topics bache)`);
