/*! ManthanBites Engage Plus v1: daily tip, check-in streak, counters, related articles, WhatsApp nudge, back-to-top */
(function () {
  'use strict';
  var d = document, A = [{"u": "khane-ke-baad-sair-kitni-der-aur-kab.html", "i": "assets/img/articles/khane-ke-baad-sair.jpg", "l": "रोज़ की आदत", "t": "खाने के बाद सैर: कितनी देर और कब?"}, {"u": "khane-ke-baad-bloating-kyun-hoti-hai.html", "i": "assets/img/articles/bloating-khichdi.jpg", "l": "पाचन और Gut", "t": "खाने के बाद पेट फूलना और गैस क्यों होती है?"}, {"u": "raat-ko-late-khana-sahi-ya-galat.html", "i": "assets/img/articles/raat-dinner-lamp.jpg", "l": "रोज़ की आदत", "t": "रात को देर से खाना: क्या सच में समस्या है?"}, {"u": "mithe-ki-craving-kyun-hoti-hai.html", "i": "assets/img/articles/mithe-jamun-fruit.jpg", "l": "Mindful Eating", "t": "मीठा खाने की इच्छा क्यों होती है?"}, {"u": "office-tiffin-mein-kya-rakhein.html", "i": "assets/img/articles/office-tiffin-desk.jpg", "l": "रोज़ की आदत", "t": "ऑफिस टिफिन में क्या रखें?"}, {"u": "chai-ke-saath-kya-dhyan-rakhein.html", "i": "assets/img/articles/chai-makhana.jpg", "l": "रोज़ की सेहत", "t": "चाय पीते हैं? इन 4 बातों का रखें ध्यान"}, {"u": "dheere-chabakar-khane-ki-aadat.html", "i": "assets/img/articles/dheere-hero.jpg", "l": "Mindful Eating", "t": "धीरे चबाकर खाने की आदत"}, {"u": "paani-peene-ka-sahi-tarika.html", "i": "assets/img/articles/paani-bottle-copper.jpg", "l": "पानी की आदत", "t": "पानी पीने का सही तरीका"}, {"u": "bina-stress-ke-weight-balance.html", "i": "assets/img/articles/bina-stress-poha-chai.jpg", "l": "वज़न संतुलन", "t": "बिना तनाव वज़न संतुलित कैसे रखें?"}, {"u": "packaged-food-label-kaise-padhein.html", "i": "assets/img/articles/packaged-label-hands.jpg", "l": "खानपान जागरूकता", "t": "Packaged Food का Label कैसे पढ़ें?"}, {"u": "indian-diet-protein-gap.html", "i": "assets/img/articles/protein-spread.jpg", "l": "भारतीय पोषण", "t": "रोटी-दाल खाते हैं, फिर भी Protein कम हो सकता है?"}, {"u": "meal-timing-gut-health-body-clock.html", "i": "assets/img/articles/meal-timing-day.jpg", "l": "Gut और Body Clock", "t": "खाने का समय और Gut Health"}, {"u": "diet-and-sleep-quality.html", "i": "assets/img/articles/diet-sleep-khichdi.jpg", "l": "नींद और पोषण", "t": "नींद और खान-पान का रिश्ता"}, {"u": "khana-khate-samay-mobile-dekhne-se-kya-hota-hai.html", "i": "assets/img/articles/phone-free-khana.jpg", "l": "सेहत", "t": "खाना खाते समय मोबाइल देखने से क्या होता है?"}, {"u": "phal-khane-ka-sahi-samay.html", "i": "assets/img/articles/mithe-jamun-fruit.jpg", "l": "संतुलित पोषण", "t": "फल खाने का सही समय क्या है? खाली पेट, भोजन के बाद या रात में?"}];
  var CH = 'https://whatsapp.com/channel/0029Vb9auDaGehEKg9tXzT3p', SITE = 'https://manthanbites.github.io/';
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function track(n, p) { try { if (typeof gtag === 'function') gtag('event', n, p || {}); } catch (e) {} }
  function ld(k, f) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch (e) { return f; } }
  function sv(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function ymd(t) { var x = new Date(t); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); }
  var file = location.pathname.split('/').pop() || 'index.html';
  var isHome = file === 'index.html';
  var cur = -1; A.forEach(function (a, i) { if (a.u === file) cur = i; });
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hdr = $('.site-header'), toast = null, bar = null;

  /* ---- back to top + scroll bar + header shrink ---- */
  var up = d.createElement('button');
  up.type = 'button'; up.className = 'mb-top'; up.setAttribute('aria-label', 'ऊपर जाएँ'); up.textContent = '↑';
  up.onclick = function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); };
  d.body.appendChild(up);
  if (isHome) { bar = d.createElement('div'); bar.className = 'mb-topbar'; d.body.appendChild(bar); }
  var tick = false;
  function onScroll() {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      tick = false;
      var y = window.scrollY || 0, h = d.documentElement.scrollHeight - window.innerHeight, r = h > 0 ? y / h : 0;
      if (hdr) hdr.classList.toggle('mb-scrolled', y > 40);
      if (bar) bar.style.width = (r * 100) + '%';
      up.classList.toggle('mb-show', y > 600);
      if (r > 0.4) showToast();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- WhatsApp Channel nudge (7 din me ek baar) ---- */
  function showToast() {
    if (toast || !(isHome || cur > -1 || file === 'articles.html')) return;
    if (Date.now() - ld('mb_toast', 0) < 6048e5) return;
    toast = d.createElement('div'); toast.className = 'mb-toast'; toast.setAttribute('role', 'dialog');
    toast.innerHTML = '<button type="button" class="mb-toast-x" aria-label="बंद करें">×</button>' +
      '<p><b>रोज़ की सेहत-टिप सीधे फ़ोन में</b><br>ManthanBites WhatsApp Channel से मुफ्त जुड़ें।</p>' +
      '<a class="mb-btn" href="' + CH + '" target="_blank" rel="noopener">Channel से जुड़ें</a>';
    d.body.appendChild(toast);
    track('channel_toast_shown');
    $('.mb-toast-x', toast).onclick = function () { sv('mb_toast', Date.now()); toast.remove(); };
    $('a', toast).onclick = function () { sv('mb_toast', Date.now() + 31536e6); track('channel_toast_click'); };
  }
  setTimeout(showToast, 40000);

  /* ---- scroll reveal (sirf homepage) ---- */
  if (isHome && 'IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('mb-in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    $$('.section-heading,.topic-card,.article-card,.feature-layout,.tips-card,.faq details,.community-card,.mb-card,.mb-quiz-band').forEach(function (n) {
      n.classList.add('mb-reveal'); io.observe(n);
    });
  }

  /* ---- counters ---- */
  if ('IntersectionObserver' in window && !reduce) {
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        var el = e.target, n = +el.getAttribute('data-count'), st = performance.now();
        (function f(now) {
          var p = Math.min(1, (now - st) / 1100);
          el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(f);
        })(st);
      });
    }, { threshold: 0.5 });
    $$('[data-count]').forEach(function (n) { co.observe(n); });
  }

  /* ---- aaj ki tip ---- */
  var T = [
    'पहला निवाला लेने से पहले 3 गहरी साँसें लें। भूख और पेट भरने के संकेत समझना आसान हो जाता है।',
    'हर निवाले के बाद चम्मच या हाथ थाली पर रख दें। खाने की रफ़्तार अपने-आप धीमी होगी।',
    'खाने के बाद 10 मिनट की हल्की सैर करें। यह पाचन को सहारा देने वाली आसान आदत है।',
    'सुबह उठकर एक गिलास पानी पिएँ, और दिन भर थोड़ा-थोड़ा पानी पीते रहें।',
    'खाते समय फ़ोन और टीवी बंद रखें। खाने का स्वाद और पेट भरने का एहसास बेहतर समझ आता है।',
    'पैकेट वाला खाना लेते समय पीछे का Label पढ़ें: चीनी, सोडियम और सामग्री पर नज़र डालें।',
    'हर मुख्य भोजन में दाल, दही, चना या पनीर जैसा कोई प्रोटीन स्रोत शामिल करने की कोशिश करें।',
    'रात का खाना हल्का रखें और सोने से कुछ घंटे पहले खा लें।',
    'मीठा खाने का मन हो तो खुद को रोकने की जगह छोटी मात्रा में, ध्यान से, बैठकर खाएँ।',
    'थाली का आधा हिस्सा सब्ज़ी और फल से भरने की कोशिश करें।',
    'भूख जैसा लगे तो पहले एक गिलास पानी लें और 10 मिनट रुकें। फिर तय करें।',
    'एक बार में एक ही नई आदत अपनाएँ। छोटे कदम लंबे समय तक टिकते हैं।',
    'ऑफिस टिफ़िन में घर की रोटी-सब्ज़ी के साथ एक फल या सलाद रखें।',
    'चाय के साथ बिस्कुट की जगह मखाना या भुना चना आज़माएँ।'
  ];
  var tipEl = $('#mb-tip-text');
  if (tipEl) {
    var base = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), off = 0;
    var share = $('#mb-tip-share');
    var paint = function () {
      var t = T[(base + off) % T.length];
      tipEl.textContent = t;
      share.href = 'https://wa.me/?text=' + encodeURIComponent('आज की सेहतमंद टिप:\n' + t + '\n\nऔर पढ़ें: ' + SITE);
    };
    paint();
    $('#mb-tip-next').onclick = function () { off++; paint(); track('tip_next'); };
    share.addEventListener('click', function () { track('tip_share'); });
  }

  /* ---- daily check-in + streak ---- */
  var H = ['धीरे चबाकर खाया', 'पानी सही तरीके से पिया', 'खाने के बाद हल्की सैर की', 'खाते समय फ़ोन/टीवी बंद रखा', 'रात का खाना हल्का रखा'];
  var M = ['हर टिक एक छोटा कदम है। आज कौन-सी आदत निभाई?', 'अच्छी शुरुआत! एक और आदत जोड़ सकते हैं।', 'बढ़िया! आप सही रास्ते पर हैं।', 'शानदार! आधी से ज़्यादा आदतें पूरी।', 'लगभग पूरा! बस एक आदत बाकी।', 'वाह! आज की सारी आदतें पूरी हुईं। 🎉'];
  var list = $('#mb-ci-list');
  if (list) {
    var key = 'mb_checkin', data = ld(key, {}), today = ymd(Date.now());
    var st = data[today] || [0, 0, 0, 0, 0];
    var has = function (t) { var a = data[ymd(t)]; return !!(a && a.some(Boolean)); };
    var streak = function () { var n = 0, t = Date.now(); if (!has(t)) t -= 864e5; while (has(t)) { n++; t -= 864e5; } return n; };
    var render = function () {
      var n = st.reduce(function (a, b) { return a + b; }, 0), s = streak();
      $('#mb-bar-fill').style.width = (n * 20) + '%';
      $('#mb-streak').textContent = s > 0 ? '🔥 ' + s + ' दिन की स्ट्रीक' : 'आज से शुरू करें';
      $('#mb-ci-msg').textContent = M[n];
    };
    H.forEach(function (h, i) {
      var li = d.createElement('li'), lb = d.createElement('label'), cb = d.createElement('input'), sp = d.createElement('span');
      cb.type = 'checkbox'; cb.checked = !!st[i]; sp.textContent = h;
      lb.appendChild(cb); lb.appendChild(sp); li.appendChild(lb); list.appendChild(li);
      cb.addEventListener('change', function () {
        st[i] = cb.checked ? 1 : 0; data[today] = st;
        var ks = Object.keys(data).sort(); while (ks.length > 60) delete data[ks.shift()];
        sv(key, data); render(); track('checkin_toggle', { done: cb.checked ? 1 : 0 });
      });
    });
    render();
  }

  /* ---- "यह भी पढ़ें" (articles ke end me): posts.json se apne aap, pehle wahi category ---- */
  function buildRelated(list) {
    return; /* dohrav hataya: "aur lekh" ab sirf ek jagah dikhta hai */
    var idx = -1; list.forEach(function (a, i) { if (a.u === file) idx = i; });
    if (idx < 0) return;
    if (cur < 0) cur = idx;
    var me = list[idx];
    var others = list.filter(function (a) { return a.u !== file; });
    var same = others.filter(function (a) { return a.l === me.l; });
    var rest = others.filter(function (a) { return a.l !== me.l; });
    var pick = same.concat(rest).slice(0, 3), rel = '';
    pick.forEach(function (a) {
      rel += '<a class="mb-rel-card" href="' + a.u + '"><img src="' + a.i + '" alt="" loading="lazy" width="1200" height="675"><span>' + a.l + '</span><b>' + a.t + '</b></a>';
    });
    var old = $('.mb-related'); if (old && old.parentNode) old.parentNode.removeChild(old);
    var sec = d.createElement('section'); sec.className = 'mb-related';
    sec.innerHTML = '<div class="mb-related-in"><h2>यह भी पढ़ें</h2><div class="mb-rel-grid">' + rel + '</div></div>';
    var f = $('.site-footer') || $('footer');
    if (f && f.parentNode) f.parentNode.insertBefore(sec, f); else d.body.appendChild(sec);
  }
  if (cur > -1) buildRelated(A);
  try {
    fetch('assets/data/posts.json?v=' + Date.now()).then(function (r) { return r.json(); }).then(function (j) {
      var list = (j.posts || j || []).map(function (p) { return { u: p.url, i: p.image, l: p.category, t: p.title }; });
      if (list.length) buildRelated(list);
    }).catch(function () {});
  } catch (e) {}
})();
