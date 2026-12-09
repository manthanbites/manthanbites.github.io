/* ManthanBites Premium Homepage — personal metrics from this browser only */
(function () {
  "use strict";
  function read(key, fallback) {
    try {
      var value = JSON.parse(localStorage.getItem(key) || "null");
      return value == null ? fallback : value;
    } catch (e) { return fallback; }
  }
  function dateKey(date) {
    var d = new Date(date);
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function init() {
    var habitsEl = document.getElementById("mb-home-habits");
    if (!habitsEl) return;
    var checkins = read("mb_checkin", {});
    var today = dateKey(Date.now());
    var todayData = Array.isArray(checkins[today]) ? checkins[today] : [];
    var completed = todayData.reduce(function (sum, value) { return sum + (value ? 1 : 0); }, 0);
    var saved = read("mb_saved_articles", []);
    if (!Array.isArray(saved)) saved = [];
    var hasCheckin = function (stamp) {
      var data = checkins[dateKey(stamp)];
      return Array.isArray(data) && data.some(Boolean);
    };
    var streak = 0, cursor = Date.now();
    if (!hasCheckin(cursor)) cursor -= 86400000;
    while (hasCheckin(cursor) && streak < 365) {
      streak++;
      cursor -= 86400000;
    }
    var percent = Math.round((completed / 5) * 100);
    habitsEl.textContent = completed + "/5";
    document.getElementById("mb-home-streak").textContent = String(streak);
    document.getElementById("mb-home-saved").textContent = String(saved.length);
    document.getElementById("mb-home-percent").textContent = percent + "%";
    document.getElementById("mb-home-progress").style.width = percent + "%";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.addEventListener("pageshow", init);
})();
