// ManthanBites: article list auto-builder.
// Har article page (jisme JSON-LD "@type": "Article" ho) ko scan karke
// assets/data/posts.json banata hai, aur sitemap.xml me naye article jodta hai.
// Koi package install karne ki zarurat nahi (sirf Node.js).

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

/* WebP copy tabhi use karo jab file sach mein maujood ho */
function lightImage(src) {
  const webp = src.replace(/^assets\/img\/articles\/(.+)\.jpg$/, 'assets/img/$1.webp');
  return webp !== src && fs.existsSync(webp) ? webp : src;
}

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

  // Card ki photo: pehle article ki asli saaf photo (JSON-LD image), warna og:image.
  // (og:image par share card hota hai jisme title likha hota hai, wo homepage card me nahi dikhana.)
  const clean = (v) => String(v || '').replace(SITE + '/', '').replace(/^\//, '');
  const ldImg = Array.isArray(ld.image) ? ld.image[0] : ld.image;
  const ldImgUrl = clean(typeof ldImg === 'string' ? ldImg : (ldImg && ldImg.url) || '');
  const isShareCard = (v) => /assets\/img\/share\//.test(v);
  let image = '';
  if (ldImgUrl && !isShareCard(ldImgUrl) && fs.existsSync(path.join(ROOT, ldImgUrl))) image = ldImgUrl;
  if (!image) image = clean(metaContent(html, 'property', 'og:image'));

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

// sitemap: poora sitemap.xml har baar apne aap naye sire se banta hai.
// - Har indexable page (articles, tools, about, contact...) jud jaata hai
// - lastmod = us file ke GitHub par aakhri badlav ki asli date (sahi lastmod Google ko crawl me madad karta hai)
// - noindex pages (404, dashboard, reading list), Google verification file sitemap me nahi aate
try {
  const gitLastDate = (file) => {
    try {
      const out = execFileSync('git', ['log', '-1', '--format=%aI', '--', file],
        { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (out) return out.slice(0, 10);
    } catch (e) { /* git na mile to neeche wala tareeka */ }
    return fs.statSync(path.join(ROOT, file)).mtime.toISOString().slice(0, 10);
  };

  const skip = new Set(['404.html']);
  const pages = [];
  for (const f of files) {
    if (skip.has(f) || /^google[0-9a-z]+\.html$/i.test(f)) continue;
    const html = read(f);
    if (/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) continue;
    // Article ho to uski schema wali dateModified (update-dates.mjs ki rakhi tareekh) lo, warna GitHub ki aakhri badlav date
    const ldHit = articleJsonLd(html);
    const ldMod = ldHit && String(ldHit.dateModified || '').slice(0, 10);
    pages.push({ file: f, lastmod: /^\d{4}-\d{2}-\d{2}$/.test(ldMod || '') ? ldMod : gitLastDate(f) });
  }

  const postFiles = new Set(posts.map((p) => p.url));
  const newestPost = pages.filter((p) => postFiles.has(p.file)).map((p) => p.lastmod).sort().pop() || '';
  const lastmodOf = (p) => (['index.html', 'articles.html'].includes(p.file) && newestPost > p.lastmod) ? newestPost : p.lastmod;

  const rank = (p) => p.file === 'index.html' ? 0 : p.file === 'articles.html' ? 1 : postFiles.has(p.file) ? 2 : 3;
  pages.sort((a, b) => rank(a) - rank(b) || lastmodOf(b).localeCompare(lastmodOf(a)) || a.file.localeCompare(b.file));

  const urlOf = (f) => f === 'index.html' ? `${SITE}/` : `${SITE}/${f}`;
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    pages.map((p) => `  <url>\n    <loc>${urlOf(p.file)}</loc>\n    <lastmod>${lastmodOf(p)}</lastmod>\n  </url>`).join('\n') +
    '\n</urlset>\n';

  const old = fs.existsSync(path.join(ROOT, 'sitemap.xml')) ? read('sitemap.xml') : '';
  if (old !== xml) { fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml); console.log(`sitemap.xml: ${pages.length} URL, update ho gaya`); }
  else console.log('sitemap.xml: koi badlav nahi');
} catch (e) { console.log('sitemap skip:', e.message); }

// ===== Static cards: naye lekh seedhe index.html aur articles.html ke code me likhna =====
// (taaki Google aur dusre bots ko JavaScript ke bina bhi sab lekh aur unke link dikhen)
try {
  const MONTHS = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nice = (d) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || '');
    return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : '';
  };
  const img = (p) => p.image
    ? `<img class="article-photo" src="${esc(lightImage(p.image))}" alt="${esc(p.title)}" width="1200" height="675" loading="lazy" decoding="async">`
    : '';
  const body = (p, meta) => `<div class="article-body"><p class="article-meta">${meta}</p>` +
    `<h3><a href="${esc(p.url)}">${esc(p.title)}</a></h3><p>${esc(p.description)}</p>` +
    `<a class="read-link" href="${esc(p.url)}">लेख पढ़ें</a></div></article>`;
  const homeCard = (p) => `<article class="article-card"><a class="article-art" href="${esc(p.url)}" aria-label="${esc(p.title)}" tabindex="-1">${img(p)}</a>` +
    body(p, `<b class="mb-pill">${esc(p.category)}</b>` +
      (p.date ? `<time datetime="${esc(p.date)}">${nice(p.date)}</time>` : '') + `<small>${p.minutes} मिनट</small>`);
  const listCard = (p) => `<article class="article-card" data-keywords="${esc((p.category + ' ' + p.title).toLowerCase())}">` +
    `<a class="article-art art-bite" href="${esc(p.url)}" aria-label="${esc(p.title)}"><span class="art-label">${esc(p.category)}</span>${img(p)}</a>` +
    body(p, `${esc(p.category)} <span>•</span> ${p.minutes} मिनट में पढ़ें`);

  // kisi <div id="..."> ke andar ka shuru aur ant dhoondhna
  const inner = (html, id) => {
    const open = new RegExp(`<div\\b[^>]*id="${id}"[^>]*>`).exec(html);
    if (!open) return null;
    const start = open.index + open[0].length;
    const re = /<div\b|<\/div>/g;
    re.lastIndex = start;
    let depth = 1, m;
    while ((m = re.exec(html))) {
      depth += m[0] === '</div>' ? -1 : 1;
      if (depth === 0) return { start, end: m.index };
    }
    return null;
  };
  const counts = (html) => html
    .replace(/(<(\w+)[^>]*\sdata-posts-count[^>]*>)\d*(<\/\2>)/g, `$1${posts.length}$3`)
    .replace(/\d+(?= सरल हिंदी लेख)/g, String(posts.length));
  const save = (file, html, before) => {
    if (html !== before) { fs.writeFileSync(path.join(ROOT, file), html); console.log(`${file}: cards update ho gaye`); }
  };

  if (posts.length) {
    const home = read('index.html');
    let h = home;
    const g = inner(h, 'mb-latest-grid');
    if (g) h = h.slice(0, g.start) + '\n' + posts.slice(0, 6).map(homeCard).join('\n') + '\n      ' + h.slice(g.end);
    // Hero ka "naya lekh" button pehle se likha ho, taaki page load hote samay neeche na khisake
    const top = posts[0];
    h = h.replace(/<a class="mb-hero-latest"[^>]*>[\s\S]*?<\/a>/, () =>
      `<a class="mb-hero-latest" id="mb-hero-latest" href="${esc(top.url)}"><b>नया लेख</b><span>${esc(top.title)}</span></a>`);
    // Hero ki halki (WebP) photo, agar upload ho chuki hai
    const hero = 'assets/img/articles/dheere-thali-hero.webp';
    if (fs.existsSync(path.join(ROOT, hero))) {
      h = h.replace(/(<link rel="preload" as="image" href=")assets\/img\/articles\/dheere-thali-top\.jpg"/, `$1${hero}"`)
        .replace(/<img src="assets\/img\/articles\/dheere-thali-top\.jpg"([^>]*?)width="1000" height="562"/, `<img src="${hero}"$1width="562" height="562"`);
    }
    // Neeche wale hisse ki CSS page ko na roke
    h = h.replace(/<link rel="stylesheet" href="(assets\/css\/trust\.css[^"]*)">/,
      `<link rel="stylesheet" href="$1" media="print" onload="this.media='all'">`);
    save('index.html', counts(h), home);

    const list = read('articles.html');
    let a = list.replace(/\n?<!-- mb-auto-start -->[\s\S]*?<!-- mb-auto-end -->/, '');
    const g2 = inner(a, 'mb-article-grid');
    if (g2) {
      const current = a.slice(g2.start, g2.end);
      const missing = posts.filter((p) => !current.includes(`href="${p.url}"`));
      if (missing.length) {
        a = a.slice(0, g2.start) + '\n<!-- mb-auto-start -->\n' + missing.map(listCard).join('\n') + '\n<!-- mb-auto-end -->' + a.slice(g2.start);
      }
    }
    // Card ke liye chhoti WebP photo (assets/img/thumbs), aur pehli 1 photo turant load
    let n = 0;
    a = a.replace(/<img\b[^>]*class="article-photo"[^>]*>/g, (tag) => {
      tag = tag.replace(/src="assets\/img\/(?!thumbs\/)(?:[^"]*\/)?([^"\/?]+)\.(?:jpe?g|png|webp)(?:\?[^"]*)?"/, (all, name) => {
        const t = [`assets/img/thumbs/${name}.webp`, `assets/img/${name}.webp`]
          .find((f) => fs.existsSync(path.join(ROOT, f)));
        return t ? `src="${t}"` : all;
      });
      return tag.replace(/ loading="(?:lazy|eager)"| fetchpriority="high"/g, '')
        .replace('<img', n++ < 1 ? '<img loading="eager" fetchpriority="high"' : '<img loading="lazy"');
    });
    a = a.replace(/(<strong>)\d+(<\/strong> उपयोगी लेख)/, `$1${posts.length}$2`);
    save('articles.html', counts(a), list);
  }
} catch (e) { console.log('static cards skip:', e.message); }

// ===== Milte-julte lekhon ko aapas me jodna ("यह भी पढ़ें" box) =====
try {
  const PAIRS = [
    [['balanced-thali-kaise-banaye.html', 'थाली में रोटी, दाल और सब्ज़ी कितनी लें?'],
     ['santulit-bharatiya-thali-kaise-banayein.html', 'संतुलित भारतीय थाली कैसे बनाएँ?']],
    [['fal-khane-ka-sahi-samay.html', 'रोज़ कितना फल खाना चाहिए?'],
     ['phal-khane-ka-sahi-samay.html', 'फल खाने का सही समय क्या है?']],
    [['bar-bar-meetha-khane-ka-man-kyon-karta-hai.html', 'मीठे की craving आए तो अभी क्या करें?'],
     ['mithe-ki-craving-kyun-hoti-hai.html', 'मीठा खाने की इच्छा क्यों होती है?']],
    [['vegetarian-protein-kaise-badhaye.html', 'शाकाहारी भोजन में Protein कैसे बढ़ाएँ?'],
     ['indian-diet-protein-gap.html', 'रोटी-दाल खाने पर भी Protein कम क्यों रह सकता है?']],
  ];
  const exists = (f) => fs.existsSync(path.join(ROOT, f));
  for (const [a, b] of PAIRS) {
    for (const [[file], [other, label]] of [[a, b], [b, a]]) {
      if (!exists(file) || !exists(other)) continue;
      const original = read(file);
      // pehle purana box hatao; partner ka link page me pehle se ho to naya box mat lagao
      const before = original.replace(/<!-- mb-related -->[\s\S]*?<\/aside>\n?/g, '');
      if (before.includes(`href="${other}"`)) {
        if (before !== original) fs.writeFileSync(path.join(ROOT, file), before);
        continue;
      }
      if (original.includes('<!-- mb-related -->')) continue;
      const box = `<!-- mb-related --><aside style="margin:32px 0;padding:18px 20px;border-left:4px solid #d8bd8e;border-radius:12px;background:rgba(216,189,142,.14)">` +
        `<strong>यह भी पढ़ें:</strong> <a href="${other}">${label}</a></aside>\n`;
      const tag = before.includes('</article>') ? '</article>' : '</main>';
      const i = before.lastIndexOf(tag);
      if (i < 0) continue;
      fs.writeFileSync(path.join(ROOT, file), before.slice(0, i) + box + before.slice(i));
      console.log(`${file}: "यह भी पढ़ें" link joda gaya`);
    }
  }
} catch (e) { console.log('related links skip:', e.message); }

// ===== Lambe titles ko chhota karna (sirf <title>, lekh ki heading aur URL wahi) =====
try {
  const TITLES = {
    'time-restricted-eating-research-kya-kehti-hai.html': 'Time-Restricted Eating (TRE) क्या है? नया Research',
    'balanced-thali-kaise-banaye.html': 'थाली में कितनी रोटी, दाल, सब्जी? ICMR Portion गाइड',
    'bar-bar-meetha-khane-ka-man-kyon-karta-hai.html': 'मीठे की Craving आए तो क्या करें? 10 मिनट का प्लान',
    'fal-khane-ka-sahi-samay.html': 'रोज कितना फल खाना चाहिए? आसान गाइड',
    'vegetarian-protein-kaise-badhaye.html': 'शाकाहारी Protein कैसे बढ़ाएं? सस्ते भारतीय विकल्प',
    'bachchon-ko-khana-khilate-samay-mobile-dene-ke-nuksan.html': 'बच्चों को खाते समय मोबाइल: नुकसान और 7 विकल्प',
    'khana-khate-samay-phone-dekhne-ki-aadat-kaise-chhodein.html': 'खाते समय फोन की आदत कैसे छोड़ें? 7 तरीके',
    'khana-khate-samay-tv-dekhna-theek-hai-ya-nahi.html': 'खाते समय TV देखना ठीक है? शोध और सुझाव',
    'mindful-eating-kya-hai-dhyan-se-khane-ke-7-tarike.html': 'Mindful Eating क्या है? 7 आसान तरीके',
    'mobile-dekhte-hue-khane-se-motapa-badhta-hai-kya.html': 'मोबाइल देखते हुए खाना और मोटापा: शोध',
    'mobile-dekhte-hue-khane-se-pachan-gas-bloating.html': 'मोबाइल देखते हुए खाना: क्या गैस और अपच होती है?'
  };
  for (const [file, title] of Object.entries(TITLES)) {
    if (!fs.existsSync(path.join(ROOT, file))) continue;
    const before = read(file);
    const after = before.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${title} | ManthanBites</title>`);
    if (after !== before) { fs.writeFileSync(path.join(ROOT, file), after); console.log(`${file}: title chhota kiya`); }
  }
} catch (e) { console.log('titles skip:', e.message); }

// ===== Label Checker: homepage aur label wale lekh se link =====
try {
  if (fs.existsSync(path.join(ROOT, 'label-checker.html'))) {
    const home = read('index.html');
    if (!home.includes('href="label-checker.html"')) {
      const card = '<a class="topic-card" href="label-checker.html">\n          <h3>🥄 चीनी Label Checker</h3>\n          <p>पैकेट में कितने चम्मच चीनी है, पता करें।</p>\n          <span class="card-link">अभी आज़माएँ</span>\n        </a>\n\n        ';
      const next = home.replace('<a class="topic-card" href="thali-builder.html">', (m) => card + m);
      if (next !== home) fs.writeFileSync(path.join(ROOT, 'index.html'), next);
    }
    const art = 'packaged-food-label-kaise-padhein.html';
    const before = read(art);
    const i = before.lastIndexOf('</article>');
    if (!before.includes('href="label-checker.html"') && i > 0) {
      const box = '<p><strong>खुद जाँचें:</strong> <a href="label-checker.html">पैकेट में कितने चम्मच चीनी है?</a></p>\n';
      fs.writeFileSync(path.join(ROOT, art), before.slice(0, i) + box + before.slice(i));
    }
  }
} catch (e) { console.log('label checker link skip:', e.message); }

// ===== Phone-Free Timer: homepage aur phone wale lekh se link =====
try {
  if (fs.existsSync(path.join(ROOT, 'phone-free-timer.html'))) {
    const home = read('index.html');
    if (!home.includes('href="phone-free-timer.html"')) {
      const card = '<a class="topic-card" href="phone-free-timer.html">\n          <h3>⏱️ Phone-Free खाना Timer</h3>\n          <p>बिना स्क्रीन के आराम से खाना खाइए।</p>\n          <span class="card-link">अभी आज़माएँ</span>\n        </a>\n\n        ';
      const next = home.replace('<a class="topic-card" href="thali-builder.html">', (m) => card + m);
      if (next !== home) fs.writeFileSync(path.join(ROOT, 'index.html'), next);
    }
    const art = 'khana-khate-samay-phone-dekhne-ki-aadat-kaise-chhodein.html';
    const before = read(art);
    const i = before.lastIndexOf(before.includes('</article>') ? '</article>' : '</main>');
    if (!before.includes('href="phone-free-timer.html"') && i > 0) {
      const box = '<p><strong>आज ही आज़माएँ:</strong> <a href="phone-free-timer.html">Phone-Free खाना Timer</a></p>\n';
      fs.writeFileSync(path.join(ROOT, art), before.slice(0, i) + box + before.slice(i));
    }
  }
} catch (e) { console.log('timer link skip:', e.message); }

// ===== Kamar–Height Calculator: homepage card =====
try {
  if (fs.existsSync(path.join(ROOT, 'waist-height-calculator.html'))) {
    const home = read('index.html');
    if (!home.includes('href="waist-height-calculator.html"')) {
      const card = '<a class="topic-card" href="waist-height-calculator.html">\n          <h3>📏 कमर–लंबाई Ratio</h3>\n          <p>पेट के आसपास की चर्बी का आसान अंदाज़ा।</p>\n          <span class="card-link">अभी आज़माएँ</span>\n        </a>\n\n        ';
      const next = home.replace('<a class="topic-card" href="thali-builder.html">', (m) => card + m);
      if (next !== home) fs.writeFileSync(path.join(ROOT, 'index.html'), next);
    }
  }
} catch (e) { console.log('waist link skip:', e.message); }

// ===== Protein Ginti: homepage card =====
try {
  if (fs.existsSync(path.join(ROOT, 'protein-counter.html'))) {
    const home = read('index.html');
    if (!home.includes('href="protein-counter.html"')) {
      const card = '<a class="topic-card" href="protein-counter.html">\n          <h3>🫘 Protein गिनती</h3>\n          <p>आज के खाने में अंदाज़न Protein देखें।</p>\n          <span class="card-link">अभी आज़माएँ</span>\n        </a>\n\n        ';
      const next = home.replace('<a class="topic-card" href="thali-builder.html">', (m) => card + m);
      if (next !== home) fs.writeFileSync(path.join(ROOT, 'index.html'), next);
    }
  }
} catch (e) { console.log('protein link skip:', e.message); }

// ===== Premium Tools section (homepage) =====
try {
  const I = {
    gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>',
    plate: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 7v10"/>',
    pack: '<path d="M7 3h10l-1 4 2 14H6L8 7z"/><path d="M9.5 12h5M9.5 16h5"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    tape: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 8v3M11 8v4M15 8v3M18 8v4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    bean: '<path d="M8 4c6-2 13 4 11 11s-10 7-10 2 1-4-2-6-3-6 1-7z"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
    check: '<path d="M4 7l2 2 4-4M13 7h7M4 16l2 2 4-4M13 16h7"/>',
    cal: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4"/>',
    chart: '<path d="M5 20V12M12 20V5M19 20v-5M3 20h18"/>'
  };
  const TOOLS = [
    ['bmi-calculator', 'gauge', 'BMI कैलकुलेटर', 'भारतीय मानकों से अपना BMI जानें।'],
    ['waist-height-calculator', 'tape', 'कमर–लंबाई Ratio', 'पेट के आसपास की चर्बी का अंदाज़ा।'],
    ['thali-builder', 'plate', 'अपनी थाली बनाइए', 'देखें थाली में क्या जोड़ सकते हैं।'],
    ['protein-counter', 'bean', 'Protein गिनती', 'आज के खाने का अंदाज़न Protein।'],
    ['label-checker', 'pack', 'चीनी Label Checker', 'पैकेट में कितने चम्मच चीनी है।'],
    ['phone-free-timer', 'timer', 'Phone-Free खाना Timer', 'बिना स्क्रीन के आराम से खाइए।'],
    ['mindful-eating-quiz', 'quiz', 'Mindful Eating क्विज़', '10 सवालों में अपनी आदत समझें।'],
    ['sleep-habit-checker', 'moon', 'नींद की आदत Checker', 'नींद और रात के खाने का अंतर जाँचें।'],
    ['habit-tracker', 'check', 'Habit Tracker', 'रोज़ की आदतों पर टिक लगाएँ।'],
    ['7-day-healthy-habits-challenge', 'cal', '7 दिन का Challenge', 'एक हफ़्ता, 7 छोटी आदतें।'],
    ['dashboard', 'chart', 'मेरा Wellness Dashboard', 'अपने लक्ष्य और साप्ताहिक प्रगति एक जगह देखें।']
  ];
  const icon = (k) => `<span class="mbt-i"><svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg></span>`;
  const cards = TOOLS.filter(([f]) => fs.existsSync(path.join(ROOT, f + '.html'))).map(([f, k, t, d]) =>
    `<a class="mbt-c${f === 'dashboard' ? ' mbt-wide' : ''}" href="${f}.html">${icon(k)}<span class="mbt-t"><strong>${t}</strong><small>${d}</small></span><span class="mbt-go">खोलें</span></a>`);
  const css = `<style>
.mbt{display:flex;flex-wrap:wrap;justify-content:center;gap:16px}
.mbt-c{flex:0 0 calc((100% - 64px)/5);box-sizing:border-box;display:flex;flex-direction:column;gap:14px;padding:22px 18px 18px;border-radius:18px;background:#fff;border:1px solid #e6dfcf;color:#173f35;text-decoration:none;transition:border-color .2s,box-shadow .2s}
.mbt-c:hover,.mbt-c:focus-visible{border-color:#c99a3b;box-shadow:0 14px 30px -18px rgba(23,63,53,.45)}
.mbt-c:focus-visible{outline:3px solid #e5a823;outline-offset:2px}
.mbt-i{flex:none;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:#173f35;box-shadow:0 0 0 4px #fff,0 0 0 5px #d8bd8e;margin:4px}
.mbt-i svg{width:28px;height:28px;fill:none;stroke:#f3d79a;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.mbt-t{flex:1;display:flex;flex-direction:column;gap:6px}.mbt-t strong{font-size:17px;line-height:1.4}.mbt-t small{font-size:14px;line-height:1.6;color:#5d6d66}
.mbt-go{font-size:14px;font-weight:700;color:#8a6410;border-top:1px solid #eee7d8;padding-top:12px}
.mbt-c.mbt-wide{flex-basis:100%;flex-direction:row;align-items:center;background:#173f35;border-color:#173f35;color:#fff;padding:22px 26px}
.mbt-wide .mbt-i{background:#f3d79a;box-shadow:none}.mbt-wide .mbt-i svg{stroke:#173f35}.mbt-wide small{color:#d5e2dc}.mbt-wide .mbt-go{color:#f3d79a;border:0;padding:0}
:root[data-theme="dark"] .mbt-c,[data-theme="dark"] .mbt-c{background:#132b24;border-color:#2c473e;color:#f1ede2}
[data-theme="dark"] .mbt-c small{color:#b7c8c0}[data-theme="dark"] .mbt-go{color:#f3d79a;border-color:#2c473e}[data-theme="dark"] .mbt-i{box-shadow:0 0 0 4px #132b24,0 0 0 5px #8d7444}
@media(max-width:1000px){.mbt-c{flex-basis:calc((100% - 32px)/3)}}
@media(max-width:700px){.mbt{gap:12px}.mbt-c{flex-basis:calc((100% - 12px)/2);padding:16px 14px;gap:10px}.mbt-t strong{font-size:15px}.mbt-t small{font-size:13px}.mbt-c.mbt-wide{flex-direction:column;align-items:flex-start}}
</style>`;
  const home = read('index.html');
  const open = /<div class="(?:topic-grid tools-grid|mbt tools-grid|mbt)">/.exec(home);
  if (open) {
    const re = /<div\b|<\/div>/g;
    re.lastIndex = open.index + open[0].length;
    let depth = 1, m;
    while (depth && (m = re.exec(home))) depth += m[0] === '</div>' ? -1 : 1;
    if (!depth) {
      const before = home.slice(0, open.index).replace(/<!-- mbt-css -->[\s\S]*?<!-- \/mbt-css -->\n?/, '');
      const next = before + `<!-- mbt-css -->${css}<!-- /mbt-css -->\n<div class="mbt">\n${cards.join('\n')}\n</div>` + home.slice(re.lastIndex);
      if (next !== home) fs.writeFileSync(path.join(ROOT, 'index.html'), next);
    }
  }
} catch (e) { console.log('tools section skip:', e.message); }

// ===== Homepage safai: dohrav hatana aur Tools ki sahi ginti =====
try {
  const home = read('index.html');
  let h = home
    .replace(/[ \t]*<!-- WOW: aaj ki aadat -->\s*<section class="container">\s*<div class="wow-habit">[\s\S]*?<\/section>\n?/, '')
    .replace(/[ \t]*<!-- QUIZ BAND -->\s*<section class="container">\s*<div class="mb-quiz-band">[\s\S]*?<\/section>\n?/, '')
    .replace(/[ \t]*<div class="t-stats"[^>]*>(?:\s*<div class="t-stat">[\s\S]*?<\/div>)+\s*<\/div>\n?/, '');
  const n = (h.match(/class="mbt-c[ "]/g) || []).length;
  if (n) h = h.replace(/<b data-count="\d+">\d+<\/b>(<span>मुफ्त Tools<\/span>)/, `<b data-count="${n}">${n}</b>$1`);
  if (h !== home) { fs.writeFileSync(path.join(ROOT, 'index.html'), h); console.log('index.html: safai ho gayi'); }
} catch (e) { console.log('cleanup skip:', e.message); }

// ===== Homepage ke hisson ke beech ki khali jagah kam karna =====
try {
  const home = read('index.html');
  if (!home.includes('id="mb-spacing"')) {
    const css = `<style id="mb-spacing">
body main>section.section,body main>section.mb-trust,body main>section.mb-reader-section,body main>section.feature-band{padding-top:48px!important;padding-bottom:48px!important;margin-top:0!important;margin-bottom:0!important}
body main>section.mb-reader-section{padding-top:24px!important}
@media(max-width:700px){body main>section.section,body main>section.mb-trust,body main>section.mb-reader-section,body main>section.feature-band{padding-top:30px!important;padding-bottom:30px!important}}
</style>\n`;
    fs.writeFileSync(path.join(ROOT, 'index.html'), home.replace('</body>', () => css + '</body>'));
  }
} catch (e) { console.log('spacing skip:', e.message); }
