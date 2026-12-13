// ManthanBites: SEO automation (koi package install nahi chahiye, sirf Node.js).
// Ye script 4 kaam karta hai:
//  1) feed.xml (RSS) banata hai  -> Google/Bing/Pinterest sab naye article jaldi dekh paate hain
//  2) seo-report.md banata hai   -> har page ki SEO jaanch (title, description, canonical, schema, alt, links)
//  3) (hafte me ek baar) bahar ke links ki jaanch, taaki toote hue reference links pakde jaayein
//  4) IndexNow: naye/badle pages Bing, Yandex wagairah ko turant bata deta hai (Google IndexNow use nahi karta)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const SITE = 'https://manthanbites.github.io';
const MODE = process.argv[2] || 'all'; // all | indexnow
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const decode = (s = '') => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const SKIP = new Set(['404.html', 'dashboard.html', 'saved-articles.html']);
const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !SKIP.has(f) && !/^google[0-9a-f]+\.html$/.test(f));
const urlOf = (f) => (f === 'index.html' ? SITE + '/' : SITE + '/' + f);

function git(args) {
  try { return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch (e) { return ''; }
}

// ---------- IndexNow ----------
async function indexNow() {
  const keyFile = fs.readdirSync(ROOT).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
  if (!keyFile) { console.log('IndexNow: key file nahi mili, skip.'); return; }
  const key = keyFile.replace('.txt', '');
  const before = process.env.BEFORE_SHA && !/^0+$/.test(process.env.BEFORE_SHA) ? process.env.BEFORE_SHA : 'HEAD~1';
  const after = process.env.AFTER_SHA || 'HEAD';
  const changed = git(['diff', '--name-only', before, after]).split('\n').filter((f) => f.endsWith('.html') && pages.includes(f));
  if (!changed.length) { console.log('IndexNow: koi page nahi badla.'); return; }
  const body = { host: 'manthanbites.github.io', key, keyLocation: `${SITE}/${keyFile}`, urlList: changed.map(urlOf) };
  try {
    const r = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body),
    });
    console.log('IndexNow status:', r.status, 'URLs:', body.urlList.length);
  } catch (e) { console.log('IndexNow fail (koi baat nahi):', e.message); }
}

if (MODE === 'indexnow') { await indexNow(); process.exit(0); }

// ---------- 1) RSS feed ----------
const postsJson = JSON.parse(read('assets/data/posts.json'));
const rfc = (d) => (d ? new Date(d + 'T06:00:00Z').toUTCString() : new Date().toUTCString());
const items = postsJson.posts.map((p) => `    <item>
      <title>${esc(p.title)}</title>
      <link>${SITE}/${p.url}</link>
      <guid isPermaLink="true">${SITE}/${p.url}</guid>
      <pubDate>${rfc(p.date)}</pubDate>
      <category>${esc(p.category || 'सेहत')}</category>
      <description>${esc(p.description)}</description>
    </item>`).join('\n');
const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>ManthanBites</title>
    <link>${SITE}/</link>
    <description>Mindful Eating, Gut Health और Sustainable Weight Management पर हिंदी लेख</description>
    <language>hi-IN</language>
${items}
  </channel>
</rss>
`;
const prevFeed = fs.existsSync(path.join(ROOT, 'feed.xml')) ? read('feed.xml') : '';
if (prevFeed !== feed) fs.writeFileSync(path.join(ROOT, 'feed.xml'), feed);
console.log(`feed.xml: ${postsJson.posts.length} articles`);

// ---------- 2) SEO report ----------
const meta = (h, attr, name) => {
  for (const t of h.match(/<meta\b[^>]*>/gi) || []) {
    const a = t.match(new RegExp(attr + '\\s*=\\s*"([^"]*)"', 'i'));
    if (a && a[1].toLowerCase() === name) { const c = t.match(/content\s*=\s*"([^"]*)"/i); return c ? decode(c[1]) : ''; }
  }
  return '';
};
const ldTypes = (h) => {
  const out = [];
  for (const b of h.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const d = JSON.parse(b[1]); for (const x of Array.isArray(d) ? d : d['@graph'] || [d]) out.push(...[].concat(x['@type'] || [])); }
    catch (e) { out.push('BROKEN_JSON'); }
  }
  return out;
};
const data = {};
for (const f of pages) data[f] = read(f);
const isArticle = (f) => ldTypes(data[f]).includes('Article');
const articles = pages.filter(isArticle);

const inbound = Object.fromEntries(articles.map((f) => [f, new Set()]));
const broken = [];
const externalLinks = new Map();
for (const f of pages) {
  for (const m of data[f].matchAll(/<a\b[^>]*href="([^"]+)"/gi)) {
    let h = m[1].trim();
    if (/^https?:\/\//.test(h)) {
      if (h.startsWith(SITE)) h = h.slice(SITE.length); else { externalLinks.set(h.split('#')[0], f); continue; }
    }
    if (/^(mailto|tel|javascript|whatsapp|#)/.test(h)) continue;
    h = h.split('#')[0].split('?')[0].replace(/^\/+/, '') || 'index.html';
    if (h in inbound && h !== f) inbound[h].add(f);
    if (/\.html$/.test(h) && !fs.existsSync(path.join(ROOT, h))) broken.push(`${f} -> ${h}`);
  }
}

const sitemap = fs.existsSync(path.join(ROOT, 'sitemap.xml')) ? read('sitemap.xml') : '';
const problems = [];
const rows = [];
for (const f of pages) {
  const h = data[f];
  const issues = [];
  const title = decode((h.match(/<title>([\s\S]*?)<\/title>/i) || [, ''])[1]);
  const desc = meta(h, 'name', 'description');
  const canon = (h.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/i) || [, ''])[1];
  const robots = meta(h, 'name', 'robots');
  const noindex = /noindex/i.test(robots);
  if (!title) issues.push('title nahi hai'); else if (title.length > 70) issues.push(`title lamba (${title.length})`);
  if (!desc) issues.push('description nahi hai'); else if (desc.length < 70 || desc.length > 175) issues.push(`description ${desc.length} akshar (70-175 behtar)`);
  if (!canon) issues.push('canonical nahi hai'); else if (canon !== urlOf(f)) issues.push('canonical galat');
  const h1 = (h.match(/<h1\b/gi) || []).length;
  if (h1 !== 1) issues.push(`h1 ${h1} hain (1 hona chahiye)`);
  if (!meta(h, 'property', 'og:image')) issues.push('og:image nahi hai');
  if (!meta(h, 'property', 'og:description')) issues.push('og:description nahi hai');
  const noAlt = (h.match(/<img\b(?![^>]*\balt="[^"]+")[^>]*>/gi) || []).length;
  if (noAlt) issues.push(`${noAlt} image par alt nahi`);
  const types = ldTypes(h);
  if (types.includes('BROKEN_JSON')) issues.push('schema (JSON-LD) toota hua hai');
  if (isArticle(f)) {
    if (!types.includes('FAQPage')) issues.push('FAQ schema nahi');
    if (!types.includes('BreadcrumbList')) issues.push('Breadcrumb schema nahi');
    const n = inbound[f].size;
    if (n < 3) issues.push(`sirf ${n} articles/pages se link mila (kam se kam 3 chahiye)`);
    const words = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    if (words < 700) issues.push(`lekh chhota (${words} shabd)`);
  }
  if (!noindex && sitemap && !sitemap.includes(urlOf(f))) issues.push('sitemap.xml me nahi hai');
  rows.push({ f, issues });
  if (issues.length) problems.push({ f, issues });
}

// ---------- 3) bahar ke links (hafte me ek baar) ----------
const deadExternal = [];
if (process.env.CHECK_EXTERNAL === '1') {
  const list = [...externalLinks.entries()].filter(([u]) => !/googletagmanager|fonts\.g|whatsapp\.com|google\.com\/search/.test(u));
  const queue = [...list];
  const worker = async () => {
    while (queue.length) {
      const [u, from] = queue.pop();
      try {
        let r = await fetch(u, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Mozilla/5.0 ManthanBites-linkcheck' } });
        if (r.status === 405 || r.status === 403) r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Mozilla/5.0 ManthanBites-linkcheck' } });
        if (r.status === 404 || r.status === 410) deadExternal.push(`${from} -> ${u} (${r.status})`);
      } catch (e) { /* network ruk-ruk ke fail ho sakta hai, ise galti nahi maante */ }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}

const today = new Date().toISOString().slice(0, 10);
let md = `# SEO Report (apne aap banti hai)\n\nAakhri jaanch: ${today} | Pages: ${pages.length} | Articles: ${articles.length}\n\n`;
md += problems.length ? `## Sudhaar layak (${problems.length} pages)\n\n` + problems.map((p) => `- **${p.f}**\n${p.issues.map((i) => `  - ${i}`).join('\n')}`).join('\n') + '\n' : '## Sab theek hai\n\nKisi page me koi dikkat nahi mili.\n';
md += `\n## Toote hue internal links\n\n${broken.length ? broken.map((b) => `- ${b}`).join('\n') : 'Koi nahi.'}\n`;
if (process.env.CHECK_EXTERNAL === '1') md += `\n## Toote hue bahar ke links (404)\n\n${deadExternal.length ? deadExternal.map((b) => `- ${b}`).join('\n') : 'Koi nahi.'}\n`;
const prevMd = fs.existsSync(path.join(ROOT, 'seo-report.md')) ? read('seo-report.md') : '';
const strip = (s) => s.replace(/Aakhri jaanch: \S+/, '');
if (strip(prevMd) !== strip(md)) fs.writeFileSync(path.join(ROOT, 'seo-report.md'), md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
console.log(`SEO report: ${problems.length} pages me sudhaar layak baatein, ${broken.length} toote internal links.`);
