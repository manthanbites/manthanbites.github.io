/* ManthanBites: naye lekh apne-aap dikhane wala code.
   assets/data/posts.json (jo GitHub Action khud banata hai) padhkar
   - home page par sabse naye 6 lekh,
   - articles.html par jo lekh list me nahi hain wo,
   - lekhon ki ginti
   dikhata hai. Agar file na mile to page me pehle se likhe cards hi dikhte rahenge. */
(function () {
  "use strict";
  var HOME_LIMIT = 6;
  var MONTHS = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

  var homeGrid = document.getElementById("mb-latest-grid");
  var listGrid = document.getElementById("mb-article-grid");
  var counters = document.querySelectorAll("[data-posts-count]");
  var heroLatest = document.getElementById("mb-hero-latest");
  if (!homeGrid && !listGrid && !counters.length && !heroLatest) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function nice(date) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date || "");
    if (!m) return "";
    return +m[3] + " " + MONTHS[+m[2] - 1] + " " + m[1];
  }
  function isNew(date) {
    var t = Date.parse(date || "");
    return !isNaN(t) && Date.now() - t < 7 * 86400000 && Date.now() >= t - 86400000;
  }
  function imgTag(p) {
    if (!p.image) return "";
    return '<img class="article-photo" src="' + esc(p.image.replace(/^assets\/img\/articles\/(.+)\.jpg$/, "assets/img/$1.webp")) + '" onerror="this.onerror=null;this.setAttribute(\'src\',\'' + esc(p.image) + '\')" alt="' + esc(p.title) + '" width="1200" height="675" loading="lazy" decoding="async">';
  }

  function homeCard(p) {
    var when = nice(p.date);
    return '<article class="article-card">' +
      '<a class="article-art" href="' + esc(p.url) + '" aria-label="' + esc(p.title) + '" tabindex="-1">' +
      (isNew(p.date) ? '<span class="mb-new">नया</span>' : "") + imgTag(p) + "</a>" +
      '<div class="article-body">' +
      '<p class="article-meta"><b class="mb-pill">' + esc(p.category) + "</b>" +
      (when ? '<time datetime="' + esc(p.date) + '">' + when + "</time>" : "") +
      "<small>" + esc(p.minutes) + " मिनट</small></p>" +
      '<h3><a href="' + esc(p.url) + '">' + esc(p.title) + "</a></h3>" +
      "<p>" + esc(p.description) + "</p>" +
      '<a class="read-link" href="' + esc(p.url) + '">लेख पढ़ें</a></div></article>';
  }

  function listCard(p) {
    return '<article class="article-card" data-keywords="' + esc((p.category + " " + p.title).toLowerCase()) + '">' +
      '<a class="article-art art-bite" href="' + esc(p.url) + '" aria-label="' + esc(p.title) + '">' +
      '<span class="art-label">' + esc(p.category) + "</span>" + imgTag(p) + "</a>" +
      '<div class="article-body">' +
      '<p class="article-meta">' + esc(p.category) + " <span>•</span> " + esc(p.minutes) + " मिनट में पढ़ें</p>" +
      '<h3><a href="' + esc(p.url) + '">' + esc(p.title) + "</a></h3>" +
      "<p>" + esc(p.description) + "</p>" +
      '<a class="read-link" href="' + esc(p.url) + '">लेख पढ़ें</a></div></article>';
  }

  fetch("assets/data/posts.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error("posts.json"); return r.json(); })
    .then(function (data) {
      var posts = (data && data.posts) || [];
      if (!posts.length) return;

      for (var i = 0; i < counters.length; i++) counters[i].textContent = posts.length;

      if (heroLatest) {
        var top = posts[0];
        heroLatest.href = top.url;
        heroLatest.querySelector("span").textContent = top.title;
        heroLatest.hidden = false;
      }

      if (homeGrid) {
        homeGrid.innerHTML = posts.slice(0, HOME_LIMIT).map(homeCard).join("");
      }

      if (listGrid) {
        var have = {};
        listGrid.querySelectorAll(".article-card a[href]").forEach(function (a) {
          have[a.getAttribute("href")] = true;
        });
        var fresh = posts.filter(function (p) { return !have[p.url]; });
        if (fresh.length) {
          listGrid.insertAdjacentHTML("afterbegin", fresh.map(listCard).join(""));
        }
        document.dispatchEvent(new CustomEvent("mb:posts-ready"));
      }
    })
    .catch(function () { /* file na mile to purane cards waise hi rahenge */ });
})();
