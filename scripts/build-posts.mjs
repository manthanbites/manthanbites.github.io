// ManthanBites: article list auto-builder.
// Har article page (jisme JSON-LD "@type": "Article" ho) ko scan karke
// assets/data/posts.json banata hai, aur sitemap.xml me naye article jodta hai.
// Koi package install karne ki zarurat nahi (sirf Node.js).

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const SITE = 'https://manthanbites.github.io';
const OUT = path.join(ROOT, 'assets', 'data', 'posts.json');

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const decode = (s = '') =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
   .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

function metaContent(html, attr, name) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const a = tag.match(new RegExp(attr + '\\s*=\\s*["\']([^"\']+)["\']', 'i'));
    if (a && a[1].toLowerCase() === name.toLowerCase()) {
      const c = tag.match(/content\s*=\s*"([^"]*)"/i) || tag.match(/content\s*=\s*'([^']*)'/i);
      if (c) return decode(c[1]);
    }
  }
  return '';
}

function articleJsonLd(html) {
  const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const b of blocks) {
    try {
      const data = JSON.parse(b[1]);
      const list = Array.isArray(data) ? data : data['@graph'] || [data];
      const hit = list.find((x) => /^(Article|BlogPosting|NewsArticle)$/.test([].concat(x['@type'] || []).join()));
      if (hit) return hit;
    } catch (e) { /* ignore broken JSON-LD */ }
  }
  return null;
}

function gitAddedDate(file) {
  try {
    const out = execFileSync('git', ['log', '--diff-filter=A', '--format=%aI', '--', file],
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').filter(Boolean);
    return out.length ? out[out.length - 1] : '';
  } catch (e) { return ''; }
}

function guessCategory(text) {
  const t = text.toLowerCase();
  const rules = [
    ['पाचन और Gut', /gut|पाचन|गैस|bloating|पेट फूल|acidity|एसिडिटी/],
    ['Mindful Eating', /mindful|चबा|craving|क्रेविंग|मीठा|ध्यान से/],
    ['पानी की आदत', /पानी|hydration|paani/],
    ['संतुलित पोषण', /प्रोटीन|protein|फल|पोषण|label|लेबल|nutrition/],
    ['वज़न संतुलन', /वज़न|वजन|weight/],
    ['नींद और रूटीन', /नींद|sleep|रात|देर से|meal timing|body clock/],
    ['रोज़ की आदत', /सैर|walk|टिफिन|tiffin|चाय|chai|आदत/],
  ];
  for (const [name, re] of rules) if (re.test(t)) return name;
  return 'सेहत';
}

// articles.html ke purane cards se order, category aur padhne ka time (naye article jo wahan nahi hain, wo sabse upar maane jaate hain)
let listedOrder = [];
const cardInfo = {};
try {
  const blocks = read('articles.html').split(/<article\b/).slice(1);
  for (const b of blocks) {
    const href = (b.match(/href="([^"#?]+\.html)"/) || [])[1];
    if (!href) continue;
    listedOrder.push(href);
    const meta = (b.match(/class="article-meta"[^>]*>([\s\S]*?)<\/p>/) || [, ''])[1];
    cardInfo[href] = {
      category: decode(meta.split(/<span/i)[0].replace(/<[^>]+>/g, '')),
      minutes: +((meta.match(/(\d{1,2})\s*मिनट/) || [])[1] || 0),
    };
  }
} catch (e) { /* articles.html na mile to koi baat nahi */ }

const files = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
const posts = [];

for (const file of files) {
  const html = read(file);
  const ld = articleJsonLd(html);
  if (!ld) continue;
  if (metaContent(html, 'name', 'mb:hide') === '1') continue;

  const strip = (t) => decode(t).replace(/\s*[|\u2013\u2014-]\s*ManthanBites\s*$/i, '');
  const titleTag = (html.match(/<title>([\s\S]*?)<\/title>/i) || [, ''])[1];
  const title = strip(ld.headline || metaContent(html, 'property', 'og:title') || titleTag);
  const description = decode(metaContent(html, 'name', 'description') || ld.description || '');

  let image = metaContent(html, 'property', 'og:image') ||
    (typeof ld.image === 'string' ? ld.image : (ld.image && (ld.image.url || ld.image[0])) || '');
  image = String(image).replace(SITE + '/', '').replace(/^\//, '');

  const added = gitAddedDate(file);
  // Date ka order: article ki JSON-LD datePublished > article:published_time > GitHub par pehli baar jodne ki date.
  // Kuch na mile to khaali chhodte hain (galat date dikhane se behtar).
  const date = String(ld.datePublished || metaContent(html, 'property', 'article:published_time') || added || '').slice(0, 10);

  const card = cardInfo[file] || {};
  const category = decode(ld.articleSection || metaContent(html, 'name', 'mb:category') || '') ||
    card.category || guessCategory(title + ' ' + description);

  let minutes = 0;
  const mm = html.match(/(\d{1,2})\s*मिनट\s*(?:में\s*पढ़ें|पढ़ने)/) || html.match(/पढ़ने का समय[^0-9<]{0,25}(\d{1,2})/);
  if (mm) minutes = +mm[1];
  if (!minutes && card.minutes) minutes = card.minutes;
  if (!minutes) {
    const body = (html.match(/<main[\s\S]*?<\/main>/i) || [html])[0].replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ');
    minutes = Math.max(3, Math.round(body.split(/\s+/).filter(Boolean).length / 250));
  }

  const pos = listedOrder.indexOf(file);
  posts.push({ url: file, title, description, image, date, category, minutes, _rank: pos === -1 ? -1 : pos });
}

posts.sort((a, b) =>
  b.date.localeCompare(a.date) || a._rank - b._rank || a.url.localeCompare(b.url));
posts.forEach((p) => delete p._rank);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
const json = JSON.stringify({ updated: new Date().toISOString().slice(0, 10), count: posts.length, posts }, null, 2) + '\n';
const prev = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
// 'updated' badalne se hi har baar commit na ho, isliye sirf posts badle to likhein
const strip2 = (s) => s.replace(/"updated": "[^"]*",?\s*/, '');
if (strip2(prev) !== strip2(json)) fs.writeFileSync(OUT, json);
console.log(`posts.json: ${posts.length} articles`);

// sitemap: naye article jodein (purane ko chhedte nahi)
try {
  let sm = read('sitemap.xml');
  const today = new Date().toISOString().slice(0, 10);
  let added = 0;
  for (const p of posts) {
    if (!sm.includes(`${SITE}/${p.url}`)) {
      sm = sm.replace('</urlset>', `  <url>\n    <loc>${SITE}/${p.url}</loc>\n    <lastmod>${today}</lastmod>\n  </url>\n\n</urlset>`);
      added++;
    }
  }
  if (added) { fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sm); console.log(`sitemap.xml: ${added} naye URL jude`); }
} catch (e) { console.log('sitemap skip:', e.message); }
