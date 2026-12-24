// ManthanBites: Health-site bharosa (trust) jaanch.
// Har article me dekhta hai: lekhak, editorial policy link, vaigyanik sandarbh (references), disclaimer,
// doctor se salah ka zikr, aur aise shabd jo "pakka ilaaj / guarantee" jaise bade daave jaise lagte hain.
// Natija trust-report.md me likhta hai. Ye script kabhi workflow ko fail nahi karti.
// Dhyan: ye sirf ek madadgaar jaanch hai. Kya likhna theek hai, ye aap (insaan) hi tay karte hain.
// Koi package install nahi chahiye (sirf Node.js).

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const decode = (s = '') => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');

// Bharose layak sources (naya source jodna ho to yahan naam likh dein)
const TRUSTED = [
  'pubmed.ncbi.nlm.nih.gov', 'ncbi.nlm.nih.gov', 'nih.gov', 'who.int', 'healthychildren.org', 'cdc.gov', 'nhs.uk', 'bmj.com',
  'thelancet.com', 'nature.com', 'jamanetwork.com', 'doi.org', 'mayoclinic.org', 'health.harvard.edu',
  'harvard.edu', 'sciencedirect.com', 'springer.com', 'wiley.com', 'frontiersin.org', 'nutrition.org',
  'heart.org', 'diabetes.org', 'cochranelibrary.com', 'plos.org', 'oup.com', 'tandfonline.com',
  'diabetes.org.uk', 'nice.org.uk', 'bda.uk.com', 'fao.org', 'fssai.gov.in', 'icmr.gov.in', 'nin.res.in', 'mohfw.gov.in', 'nhp.gov.in', 'eatrightindia.gov.in',
];
const SKIP_HOSTS = ['whatsapp.com', 'wa.me', 'facebook.com', 'twitter.com', 'x.com', 'instagram.com', 'youtube.com',
  'youtu.be', 'pinterest.com', 'linkedin.com', 'telegram.me', 't.me', 'google.com', 'googletagmanager.com',
  'fonts.googleapis.com', 'fonts.gstatic.com', 'schema.org', 'w3.org', 'github.com', 'github.io'];

const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const isTrusted = (h) => TRUSTED.some((t) => h === t || h.endsWith('.' + t)) || /\.(gov|edu)(\.[a-z]{2})?$/.test(h) || /\.(gov|nic|ac)\.in$/.test(h);

// Bade daave jaise lagne wale shabd (har ek ke saath samjhane wali baat)
const CLAIMS = [
  [/100\s*%|सौ\s*प्रतिशत/, '"100%" jaisa daava'],
  [/गारंटी|guarantee/i, '"guarantee" jaisa shabd'],
  [/चमत्कार|miracle/i, '"chamatkar" jaisa shabd'],
  [/(पक्का|ज़रूर|जरूर|अवश्य)\s*(ही\s*)?(घट|कम|ठीक|दूर)/, '"pakka ghatega/theek hoga" jaisa daava'],
  [/(ठीक|खत्म|ख़त्म|दूर|गायब)\s*हो\s*(जाए|जाएगा|जाएगी|जाते|जाती)/, '"theek ho jaayega" jaisa daava'],
  [/(जड़\s*से|हमेशा\s*के\s*लिए)\s*(ख़?त्म|ठीक|दूर)/, '"jad se khatam" jaisa daava'],
  [/इलाज|\bcure[sd]?\b/i, '"ilaaj/cure" shabd'],
  [/\d+\s*(किलो|kg)\s*(तक\s*)?(वज़न\s*|वजन\s*)?(घट|कम)|(वज़न|वजन)\s*(घट|कम)\w*\s*\d+\s*(किलो|kg)/i, 'kilo ghatane ka numeric daava'],
];
const SAFE_SENT = /नहीं|न\s*कि|\bमत\b|ज़रूरी\s*नहीं|विकल्प\s*नहीं|not a substitute|दावा\s*नहीं|गारंटी\s*नहीं|इलाज\s*नहीं|इलाज\s*का\s*विकल्प|कोई\s*इलाज|बिना\s*डॉक्टर|डॉक्टर\s*की\s*सलाह/i;

const files = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
const rows = [];

for (const f of files) {
  const html = read(f);
  const ldBlocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  let art = null;
  for (const b of ldBlocks) {
    try {
      const d = JSON.parse(b[1]);
      const hit = (Array.isArray(d) ? d : d['@graph'] || [d]).find((x) => /^(Article|BlogPosting|NewsArticle)$/.test([].concat(x['@type'] || []).join()));
      if (hit) { art = hit; break; }
    } catch { /* ignore */ }
  }
  if (!art) continue;

  const main = html.match(/<main[\s\S]*<\/main>/i)?.[0] || html;
  const text = decode(main.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

  // 1) Lekhak
  const authorName = (art.author && (art.author.name || (Array.isArray(art.author) && art.author[0]?.name))) || '';
  const authorOk = !!authorName && text.includes(authorName);

  // 2) Editorial policy
  const policyOk = /editorial-policy\.html/.test(main);

  // 3) Sandarbh
  const links = [...main.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"/gi)].map((m) => m[1]);
  const extLinks = [...new Set(links.map((u) => u.split('#')[0]))].filter((u) => {
    const h = hostOf(u);
    return h && !SKIP_HOSTS.some((x) => h === x || h.endsWith('.' + x));
  });
  const trusted = extLinks.filter((u) => isTrusted(hostOf(u)));            // bharose layak alag-alag links
  const other = [...new Set(extLinks.filter((u) => !isTrusted(hostOf(u))).map(hostOf))];
  const hasRefHeading = /<h[23][^>]*>[^<]*(संदर्भ|References|Reference|Sources|स्रोत)/i.test(main)
    || /(संदर्भ|References|Sources)\s*(\([^)]*\))?\s*[:：]/i.test(text);

  // 4) Disclaimer + doctor
  const discOk = /(सामान्य|General)[^।.]{0,60}(शैक्षिक|शैक्षणिक|Educational)/i.test(text)
    || /(Medical|चिकित्सा|मेडिकल)[^।.]{0,40}(सलाह|Advice)[^।.]{0,30}(विकल्प\s*नहीं|नहीं)/i.test(text);
  const doctorOk = /डॉक्टर|चिकित्सक|Doctor|डाइटीशियन|Dietitian|Physician|स्वास्थ्य\s*विशेषज्ञ|योग्य\s*विशेषज्ञ|Healthcare\s*Professional|Health\s*Professional|हेल्थकेयर|Nutritionist|न्यूट्रिशनिस्ट|Dietician/i.test(text);

  // 5) Bade daave
  const body = text.split(/(?:Scientific References|References|संदर्भ)\s/)[0];
  // jis vakya me "nahi / na ki" hai (jaise "guarantee nahi hai"), wo zimmedaar vakya hai, use nahi pakadte
  const sentences = body.split(/[।\.\?!]\s|\n/).map((s) => s.trim()).filter((s) => s.length > 8);
  const claims = [];
  for (const s of sentences) {
    if (SAFE_SENT.test(s)) continue;
    for (const [re, why] of CLAIMS) {
      if (re.test(s)) { claims.push({ why, s: s.length > 110 ? s.slice(0, 110) + '…' : s }); break; }
    }
  }

  rows.push({ f, authorName, authorOk, policyOk, hasRefHeading, trusted, other, discOk, doctorOk, claims });
}

const ok = (b) => (b ? '✅' : '⚠️');
let md = '# Health Trust Report (apne aap banti hai)\n\n';
md += `Aakhri jaanch: ${new Date().toISOString().slice(0, 10)} | Articles: ${rows.length}\n\n`;
md += 'Ye jaanch sirf yaad dilati hai. Ye nahi bata sakti ki sandarbh daave ko sach me support karte hain ya nahi, wo aap dekhein.\n\n';
md += '| Article | Lekhak | Policy link | Sandarbh (bharose layak) | Disclaimer | Doctor salah | Bade daave |\n|---|---|---|---|---|---|---|\n';
for (const r of rows) {
  const refCell = `${ok(r.hasRefHeading && r.trusted.length >= 2)} ${r.trusted.length}`;
  md += `| ${r.f.replace('.html', '')} | ${ok(r.authorOk)} | ${ok(r.policyOk)} | ${refCell} | ${ok(r.discOk)} | ${ok(r.doctorOk)} | ${r.claims.length ? '⚠️ ' + r.claims.length : '✅'} |\n`;
}

const todo = [];
for (const r of rows) {
  const t = [];
  if (!r.authorOk) t.push('lekhak ka naam article ke andar dikhta nahi / schema se mel nahi khata');
  if (!r.policyOk) t.push('editorial-policy.html ka link nahi hai');
  if (!r.hasRefHeading) t.push('"References / संदर्भ" wala heading nahi mila');
  if (r.trusted.length < 2) t.push(`sirf ${r.trusted.length} bharose layak sandarbh link (kam se kam 2 chahiye)`);
  if (!r.discOk) t.push('disclaimer ("ye medical salah ka vikalp nahi") nahi mila');
  if (!r.doctorOk) t.push('"doctor/visheshagya se salah lein" ka zikr nahi mila');
  if (r.other.length) t.push(`gair-suchi wale sandarbh (aap khud dekh lein): ${r.other.join(', ')}`);
  for (const c of r.claims) t.push(`daave ki jaanch (${c.why}): "${c.s}"`);
  if (t.length) todo.push(`### ${r.f}\n${t.map((x) => `- ${x}`).join('\n')}\n`);
}
md += '\n## Kya dekhna hai\n\n';
md += todo.length ? todo.join('\n') : 'Sab theek hai, kuch dekhne layak nahi mila.\n';

fs.writeFileSync(path.join(ROOT, 'trust-report.md'), md);
console.log(`trust-report.md ban gayi: ${rows.length} articles, ${todo.length} me dekhne layak baatein`);
