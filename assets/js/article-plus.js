/*! ManthanBites Article Plus v1
   Ek hi file se sabhi articles me: reading progress, "इस लेख में" TOC,
   Free Tools card, WhatsApp Channel card, Author card, Share buttons, "क्या यह लेख काम आया?" + WhatsApp feedback.
   Agar article me pehle se koi cheez hai to wo dobara nahi judti. */
(function () {
  'use strict';

  /* ===== Yahan se badlav kar sakte hain ===== */
  var CFG = {
    whatsapp: '919286688044',
    authorName: 'Rajni Pant',
    authorBio: 'ManthanBites Health & Nutrition Contributor। Wellness Coach & Content Creator। Nutrition, Mindful Eating और रोजमर्रा की Healthy Habits से जुड़ी सरल, उपयोगी जानकारी साझा करती हैं।',
    channelUrl: 'https://whatsapp.com/channel/0029Vb9auDaGehEKg9tXzT3p',
    authorUrl: 'author.html',
    policyUrl: 'editorial-policy.html'
  };
  /* ========================================= */

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function track(name, params) {
    try { if (typeof gtag === 'function') gtag('event', name, params); } catch (e) {}
  }

  var canon = $('link[rel="canonical"]');
  var pageUrl = (canon && canon.href) || location.href.split('#')[0];
  var h1 = $('main h1') || $('h1');
  var pageTitle = h1 ? h1.textContent.trim() : document.title;

  /* 1. Reading progress bar */
  function initProgress() {
    if ($('.reading-progress, .mbx-progress')) return;
    var wrap = el('div', 'mbx-progress');
    wrap.setAttribute('aria-hidden', 'true');
    var bar = el('span');
    wrap.appendChild(bar);
    document.body.insertBefore(wrap, document.body.firstChild);
    var busy = false;
    function update() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      bar.style.width = p + '%';
      busy = false;
    }
    window.addEventListener('scroll', function () {
      if (!busy) { busy = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* 2. "इस लेख में" TOC (sirf tab jab article me pehle se na ho) */
  function initToc() {
    var main = $('main');
    if (!main) return;
    if ($('[class*="toc"], [id*="toc"], [id*="table-of-contents"]', main)) return;
    var skip = '.mb-tools, .mb-helpful, .mb-feedback, .related, .cta-card, .article-share, .author-card, .challenge, .mb-graphic, .box, .mbx-card';
    var heads = $$('h2', main).filter(function (h) {
      var t = h.textContent;
      return !h.closest(skip) && !/यह भी पढ़ें|संबंधित/.test(t);
    });
    if (heads.length < 3) return;

    var nav = el('nav', 'mbx-toc');
    nav.setAttribute('aria-label', 'इस लेख में');
    var head = el('div', 'mbx-toc-head', '<strong>इस लेख में</strong>');
    var toggle = el('button', 'mbx-toc-toggle', 'छिपाएँ');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'true');
    head.appendChild(toggle);
    var ul = el('ul');
    ul.id = 'mbx-toc-list';
    toggle.setAttribute('aria-controls', 'mbx-toc-list');

    heads.forEach(function (h, i) {
      if (!h.id) h.id = 'mbx-sec-' + (i + 1);
      var full = h.textContent.replace(/^\s*\d+[\.\)]\s*/, '').trim();
      var txt = full.length > 38 ? full.slice(0, 38).trim() + '…' : full;
      var li = el('li');
      var a = el('a');
      a.href = '#' + h.id;
      a.textContent = txt;
      a.title = full;
      li.appendChild(a);
      ul.appendChild(li);
    });
    nav.appendChild(head);
    nav.appendChild(ul);
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      ul.hidden = open;
      toggle.textContent = open ? 'दिखाएँ' : 'छिपाएँ';
    });
    heads[0].parentNode.insertBefore(nav, heads[0]);
  }

  /* 3. Author card */
  function buildAuthor() {
    var m = $('meta[name="author"]');
    var name = (m && m.content) || CFG.authorName;
    var s = el('section', 'mbx-card');
    s.setAttribute('aria-label', 'लेखक के बारे में');
    var box = el('div', 'mbx-author');
    var av = el('div', 'mbx-avatar');
    av.setAttribute('aria-hidden', 'true');
    av.textContent = name.charAt(0).toUpperCase();
    var info = el('div');
    var h = el('h3'); h.textContent = 'लेखक के बारे में';
    var p1 = el('p'); var b = el('strong'); b.textContent = name; p1.appendChild(b);
    var p2 = el('p'); p2.textContent = CFG.authorBio;
    var p3 = el('p', '', '<a href="' + CFG.authorUrl + '">लेखक की Profile पढ़ें →</a> &nbsp;|&nbsp; <a href="' + CFG.policyUrl + '">संपादकीय नीति →</a>');
    info.appendChild(h); info.appendChild(p1); info.appendChild(p2); info.appendChild(p3);
    box.appendChild(av); box.appendChild(info);
    s.appendChild(box);
    return s;
  }

  /* 4. Share buttons */
  var ICON = {
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.34 4.97L2 22l5.25-1.38a9.9 9.9 0 0 0 4.78 1.22h.01c5.46 0 9.91-4.45 9.91-9.91A9.86 9.86 0 0 0 19.05 4.9 9.85 9.85 0 0 0 12.04 2Zm0 18.15a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.12.82.83-3.04-.2-.31a8.17 8.17 0 1 1 6.97 3.85Zm4.49-6.13c-.25-.13-1.48-.73-1.71-.81-.23-.09-.4-.13-.57.13-.17.25-.65.81-.8.98-.15.17-.3.19-.55.06-.25-.13-1.06-.39-2.02-1.24-.75-.67-1.25-1.5-1.4-1.75-.15-.25-.02-.39.11-.52.12-.11.25-.3.38-.44.13-.15.17-.25.25-.42.08-.17.04-.32-.02-.45-.06-.13-.57-1.37-.78-1.87-.2-.49-.41-.42-.57-.43h-.49c-.17 0-.44.06-.67.32-.23.25-.88.86-.88 2.1s.9 2.43 1.02 2.6c.13.17 1.77 2.71 4.29 3.8.6.26 1.07.42 1.43.54.6.19 1.15.16 1.58.1.48-.07 1.48-.61 1.69-1.2.21-.58.21-1.09.15-1.2-.06-.11-.23-.17-.48-.3Z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.56c0-.93.26-1.56 1.59-1.56h1.7V3.14C16.5 3.05 15.48 3 14.3 3c-2.48 0-4.18 1.51-4.18 4.29V9.6H7.3v3.2h2.82V21h3.38Z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.9 2H22l-6.78 7.75L23.2 22h-6.25l-4.9-7.45L5.53 22H2.4l7.25-8.29L1.8 2h6.4l4.43 6.88L18.9 2Zm-1.1 18h1.73L7.28 3.89H5.42L17.8 20Z"/></svg>',
    tg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.5 3.5 2.8 10.7c-.9.4-.9 1.1-.2 1.3l4.7 1.5 1.8 5.6c.2.6.4.8.8.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3-14.1c.3-1.2-.4-1.7-1.5-1.3Z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4"/></svg>'
  };

  function buildShare() {
    var u = encodeURIComponent(pageUrl);
    var t = encodeURIComponent(pageTitle);
    var s = el('section', 'mbx-card mbx-share');
    s.setAttribute('aria-labelledby', 'mbx-share-title');
    s.innerHTML =
      '<h2 id="mbx-share-title">इस लेख को साझा करें</h2>' +
      '<p>अगर आपको यह जानकारी उपयोगी लगी, तो इसे अपने परिवार और दोस्तों के साथ साझा करें।</p>' +
      '<div class="mbx-share-row">' +
      '<a class="mbx-share-btn" data-m="whatsapp" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' + t + '%0A' + u + '">' + ICON.wa + 'WhatsApp</a>' +
      '<a class="mbx-share-btn" data-m="facebook" target="_blank" rel="noopener noreferrer" href="https://www.facebook.com/sharer/sharer.php?u=' + u + '">' + ICON.fb + 'Facebook</a>' +
      '<a class="mbx-share-btn" data-m="x" target="_blank" rel="noopener noreferrer" href="https://twitter.com/intent/tweet?text=' + t + '&url=' + u + '">' + ICON.x + 'X</a>' +
      '<a class="mbx-share-btn" data-m="telegram" target="_blank" rel="noopener noreferrer" href="https://t.me/share/url?url=' + u + '&text=' + t + '">' + ICON.tg + 'Telegram</a>' +
      '<button type="button" class="mbx-share-btn" data-m="copy">' + ICON.copy + 'Link Copy करें</button>' +
      '<button type="button" class="mbx-share-btn" data-m="native" hidden>' + ICON.more + 'और तरीके</button>' +
      '</div><span class="mbx-share-msg" role="status" aria-live="polite"></span>';

    var msg = $('.mbx-share-msg', s);
    var nativeBtn = $('[data-m="native"]', s);
    if (navigator.share) nativeBtn.hidden = false;

    s.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]');
      if (!b) return;
      var m = b.getAttribute('data-m');
      track('share', { method: m, content_type: 'article', item_id: location.pathname });
      if (m === 'copy') {
        var done = function () { msg.textContent = 'लेख का Link Copy हो गया है।'; };
        var fail = function () { msg.textContent = 'Link Copy नहीं हो पाया। Browser से URL Copy करें।'; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(pageUrl).then(done, fail);
        } else {
          try {
            var ta = el('textarea'); ta.value = pageUrl;
            ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            var ok = document.execCommand('copy');
            document.body.removeChild(ta);
            ok ? done() : fail();
          } catch (err) { fail(); }
        }
      } else if (m === 'native') {
        navigator.share({ title: pageTitle, url: pageUrl }).catch(function () {});
      }
    });
    return s;
  }

  /* 5. "क्या यह लेख काम आया?" + WhatsApp feedback */
  function buildFeedback() {
    var s = el('section', 'mbx-card mbx-feedback');
    s.setAttribute('aria-labelledby', 'mbx-fb-title');
    s.innerHTML =
      '<h2 id="mbx-fb-title">क्या यह लेख आपके काम आया?</h2>' +
      '<div class="mbx-vote-row">' +
      '<button type="button" class="mbx-vote" data-vote="haan">👍 हाँ</button>' +
      '<button type="button" class="mbx-vote" data-vote="thoda">🙂 थोड़ा</button>' +
      '<button type="button" class="mbx-vote" data-vote="nahi">👎 नहीं</button>' +
      '</div>' +
      '<p class="mbx-vote-msg" aria-live="polite"></p>' +
      '<p class="mbx-fb-text">कोई सवाल या सुझाव है? अपना अनुभव हमसे WhatsApp पर साझा करें।</p>' +
      '<a class="mbx-btn mbx-btn-green" target="_blank" rel="noopener">WhatsApp पर सवाल या सुझाव भेजें <span aria-hidden="true">↗</span></a>' +
      '<small class="mbx-note">स्वास्थ्य या दवाइयों की व्यक्तिगत सलाह के लिए कृपया अपने डॉक्टर से पूछें।</small>';

    var wa = $('.mbx-btn', s);
    wa.href = 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(
      'नमस्ते ManthanBites, मैंने आपका यह लेख पढ़ा है: ' + pageTitle +
      '\nलेख का लिंक: ' + pageUrl + '\nमेरा सवाल / सुझाव:');

    var KEY = 'mb_helpful:' + location.pathname; /* purane votes isi key se chalte rahenge */
    var btns = $$('.mbx-vote', s);
    var msg = $('.mbx-vote-msg', s);
    var replies = {
      haan: 'धन्यवाद! 🙏 इस लेख की एक छोटी आदत आज ही आज़माइए।',
      thoda: 'धन्यवाद! 🙏 कोई बात और साफ़ समझानी हो तो नीचे WhatsApp पर बताइए।',
      nahi: 'बताने के लिए धन्यवाद। आपको क्या कमी लगी? नीचे WhatsApp पर बताइए।'
    };
    function show(v) {
      btns.forEach(function (b) {
        b.classList.toggle('is-picked', b.getAttribute('data-vote') === v);
        b.disabled = true;
      });
      msg.textContent = replies[v] || '';
    }
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (saved && replies[saved]) show(saved);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-vote');
        try { localStorage.setItem(KEY, v); } catch (e) {}
        track('article_helpful', { vote: v, article_path: location.pathname });
        show(v);
      });
    });
    return s;
  }

  /* 3b. "मुफ्त Tools" card (sabhi articles me, agar pehle se na ho) */
  var TOOLS = [
    { url: 'bmi-calculator.html', icon: '⚖️', name: 'BMI कैलकुलेटर', text: 'ऊँचाई और वज़न से अपना BMI जानें।' },
    { url: 'mindful-eating-quiz.html', icon: '🧘', name: 'Mindful Eating क्विज़', text: '10 सवालों में अपनी खाने की आदतें समझें।' },
    { url: 'habit-tracker.html', icon: '✅', name: 'Habit Tracker', text: 'रोज़ की छोटी आदतों पर टिक लगाएँ।' },
    { url: '7-day-healthy-habits-challenge.html', icon: '🗓️', name: '7 दिन का Challenge', text: 'एक हफ़्ते में छोटी, आसान शुरुआत करें।' }
  ];

  function buildTools() {
    var s = el('section', 'mbx-card mbx-tools');
    s.setAttribute('aria-labelledby', 'mbx-tools-title');
    var items = TOOLS.map(function (t) {
      return '<a class="mbx-tool" data-tool="' + t.url + '" href="' + t.url + '">' +
        '<span class="mbx-tool-icon" aria-hidden="true">' + t.icon + '</span>' +
        '<span class="mbx-tool-body"><strong>' + t.name + '</strong><small>' + t.text + '</small></span></a>';
    }).join('');
    s.innerHTML =
      '<h2 id="mbx-tools-title">अपनी आदतों को आज़माएँ: मुफ्त Tools</h2>' +
      '<p>लेख पढ़ने के बाद इन Free Tools से अपनी रोज़ की आदतों को समझें।</p>' +
      '<div class="mbx-tools-grid">' + items + '</div>';
    s.addEventListener('click', function (e) {
      var a = e.target.closest('[data-tool]');
      if (a) track('tool_click', { tool: a.getAttribute('data-tool'), article_path: location.pathname });
    });
    return s;
  }

  /* 3c. WhatsApp Channel card */
  function buildChannel() {
    var s = el('section', 'mbx-card mbx-channel');
    s.setAttribute('aria-labelledby', 'mbx-channel-title');
    s.innerHTML =
      '<h2 id="mbx-channel-title">रोज़ की छोटी सेहत-टिप्स पाएँ</h2>' +
      '<p>ManthanBites WhatsApp Channel से जुड़ें और नए लेख व आसान Healthy Habits टिप्स सीधे अपने फ़ोन में पाएँ।</p>' +
      '<a class="mbx-btn mbx-btn-green" target="_blank" rel="noopener" href="' + CFG.channelUrl + '">WhatsApp Channel से जुड़ें <span aria-hidden="true">↗</span></a>';
    s.addEventListener('click', function (e) {
      if (e.target.closest('a')) track('whatsapp_channel_click', { page_path: location.pathname, placement: 'article_end' });
    });
    return s;
  }


  /* 3d. Save article for later (local-only, no account required) */
  function buildSave() {
    var s = el('section', 'mbx-card mbx-save');
    s.setAttribute('aria-labelledby', 'mbx-save-title');
    s.innerHTML =
      '<div class="mbx-save-copy"><span class="mbx-save-icon" aria-hidden="true">🔖</span>' +
      '<div><h2 id="mbx-save-title">इस लेख को बाद में पढ़ें</h2>' +
      '<p>इसे अपनी निजी Reading List में सेव करें। आपकी सूची इसी Browser में सुरक्षित रहेगी।</p></div></div>' +
      '<div class="mbx-save-actions"><button type="button" class="mbx-save-btn" aria-pressed="false">＋ लेख सेव करें</button>' +
      '<a href="saved-articles.html" class="mbx-save-link">मेरी Reading List देखें →</a></div>' +
      '<p class="mbx-save-status" role="status" aria-live="polite"></p>';
    var btn = $('.mbx-save-btn', s), status = $('.mbx-save-status', s);
    var key = 'mb_saved_articles';
    var path = location.pathname.split('/').pop() || 'index.html';
    function read() {
      try { var v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; }
      catch (e) { return []; }
    }
    function isSaved(items) { return items.some(function (x) { return x && x.url === path; }); }
    function paint() {
      var yes = isSaved(read());
      btn.setAttribute('aria-pressed', String(yes));
      btn.classList.toggle('is-saved', yes);
      btn.textContent = yes ? '✓ Reading List में सेव है' : '＋ लेख सेव करें';
      status.textContent = yes ? 'यह लेख आपकी Reading List में है।' : '';
    }
    btn.addEventListener('click', function () {
      var items = read(), i = items.findIndex(function (x) { return x && x.url === path; });
      if (i >= 0) {
        items.splice(i, 1);
        status.textContent = 'लेख Reading List से हटा दिया गया।';
        track('article_unsave', { article_path: path });
      } else {
        items.unshift({ url: path, title: pageTitle, savedAt: new Date().toISOString() });
        items = items.slice(0, 100);
        status.textContent = 'लेख आपकी Reading List में सेव हो गया।';
        track('article_save', { article_path: path });
      }
      try { localStorage.setItem(key, JSON.stringify(items)); }
      catch (e) { status.textContent = 'Browser Storage उपलब्ध नहीं है।'; }
      paint();
    });
    paint();
    return s;
  }

  function initEndBlocks() {
    var main = $('main');
    if (!main) return;
    var host = $('article', main) || main;
    var frag = document.createDocumentFragment();
    if (!$('.mb-tools, .mbx-tools', main)) frag.appendChild(buildTools());
    if (!$('.mbx-save', main)) frag.appendChild(buildSave());
    if (!$('.mbx-channel', main)) frag.appendChild(buildChannel());
    if (!$('.author-card, .mbx-author', main)) frag.appendChild(buildAuthor());
    if (!$('.article-share, .mbx-share', main)) frag.appendChild(buildShare());
    if (!$('.mb-helpful, .mb-feedback, .mbx-feedback', main)) frag.appendChild(buildFeedback());
    if (!frag.childNodes.length) return;
    var disc = $('.disc', host);
    if (disc && disc.parentNode) disc.parentNode.insertBefore(frag, disc);
    else host.appendChild(frag);
  }

  /* 6. Chhote sudhar: image, saal */
  function initMisc() {
    $$('main img').forEach(function (img, i) {
      if (i > 0 && !img.hasAttribute('loading')) img.setAttribute('loading', 'lazy');
      img.addEventListener('error', function () {
        var f = img.closest('figure.hero-image');
        if (f) f.remove();
      });
    });
    var y = $('#year');
    if (y) y.textContent = new Date().getFullYear();
  }


  /* 7. "आपके लिए और लेख" - posts.json se apne aap 3 milte-julte article (photo ke saath) */
  function initRelated() {
    var main = $('main');
    if (!main || $('.mbx-related', main) || $('.related', main) || !window.fetch) return;
    var seg = location.pathname.split('/').pop() || 'index';
    var cur = seg.replace(/\.html$/, '');
    var base = function (u) { return String(u || '').split('#')[0].split('?')[0].split('/').pop().replace(/\.html$/, ''); };

    var STOP = ['क्या', 'कैसे', 'क्यों', 'होती', 'होता', 'होते', 'करें', 'करना', 'सही', 'गलत', 'लिए', 'आसान', 'भाषा', 'जानें', 'में', 'और', 'से', 'का', 'की', 'के', 'है', 'हैं', 'को', 'पर'];
    var words = function (t) {
      return String(t || '').toLowerCase().split(/[\s,.:;?!()“”"'‘’\-–—|\/]+/).filter(function (w) {
        return w.length >= 4 && STOP.indexOf(w) === -1;
      });
    };

    fetch('assets/data/posts.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var posts = data && data.posts;
        if (!posts || posts.length < 3) return;

        var me = posts.filter(function (p) { return base(p.url) === cur; })[0];
        var already = {};
        $$('.related a[href]', main).forEach(function (a) { already[base(a.getAttribute('href'))] = true; });

        var myWords = me ? words(me.title + ' ' + me.description) : [];
        var cands = posts.filter(function (p) {
          var b = base(p.url);
          return b !== cur && !already[b];
        });
        if (cands.length < 2) {
          cands = posts.filter(function (p) { return base(p.url) !== cur; });
        }
        cands.forEach(function (p) {
          var score = 0;
          if (me && p.category && p.category === me.category) score += 3;
          var pw = words(p.title + ' ' + p.description);
          myWords.forEach(function (w) { if (pw.indexOf(w) !== -1) score += 1; });
          p._score = score;
        });
        cands.sort(function (a, b) {
          return (b._score - a._score) || String(b.date).localeCompare(String(a.date));
        });
        var pick = cands.slice(0, 3);
        if (pick.length < 2) return;

        var sec = el('section', 'mbx-card mbx-related');
        sec.setAttribute('aria-label', 'और लेख');
        sec.appendChild(el('h2', null, 'आपके लिए और लेख'));
        var grid = el('div', 'mbx-rel-grid');
        pick.forEach(function (p) {
          var a = el('a', 'mbx-rel-item');
          a.href = p.url;
          if (p.image) {
            var img = el('img');
            img.src = p.image;
            img.alt = '';
            img.loading = 'lazy';
            img.addEventListener('error', function () { img.remove(); });
            a.appendChild(img);
          }
          var box = el('span', 'mbx-rel-text');
          if (p.category) box.appendChild(el('small', 'mbx-rel-cat')).textContent = p.category;
          var t = el('strong');
          t.textContent = p.title;
          box.appendChild(t);
          if (p.minutes) box.appendChild(el('small', 'mbx-rel-min')).textContent = p.minutes + ' मिनट पढ़ें';
          a.appendChild(box);
          a.addEventListener('click', function () { track('related_click', { to: p.url }); });
          grid.appendChild(a);
        });
        sec.appendChild(grid);

        var manual = $('.related', main);
        var host = $('article', main) || main;
        var disc = $('.disc', host);
        if (manual && manual.parentNode) manual.parentNode.insertBefore(sec, manual);
        else if (disc && disc.parentNode) disc.parentNode.insertBefore(sec, disc);
        else host.appendChild(sec);
      })
      .catch(function () {});
  }

  function run() {
    try { initProgress(); } catch (e) {}
    try { initToc(); } catch (e) {}
    try { initEndBlocks(); } catch (e) {}
    try { if ($('.mbx-share')) $$('.share-section').forEach(function (x) { x.remove(); }); } catch (e) {}
    try { initMisc(); } catch (e) {}
    try { initRelated(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
