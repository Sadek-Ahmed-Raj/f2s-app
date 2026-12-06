/* F2S: prayer times (Aladhan, Karachi method, Hanafi Asr). Shows a bar on top of the Study page and caches times for the home-screen widgets. */
(function () {
  var KEY = 'f2s_prayer_times_v1', NAMES = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  function z(n) { return n < 10 ? '0' + n : '' + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (_) { return {}; } }
  function loc() {
    try {
      var st = JSON.parse(localStorage.getItem('f2s_pwa_features_v1') || '{}');
      if (st && st.loc && isFinite(+st.loc.lat) && isFinite(+st.loc.lon)) return { lat: +st.loc.lat, lon: +st.loc.lon };
    } catch (_) {}
    return { lat: 23.8103, lon: 90.4125 };
  }
  function fetchTimes() {
    var c = load(), l = loc(), day = dayKey();
    if (c.day === day && Math.abs((c.lat || 0) - l.lat) < 0.01 && Math.abs((c.lon || 0) - l.lon) < 0.01) return;
    if (!navigator.onLine) return;
    var d = new Date(), ds = z(d.getDate()) + '-' + z(d.getMonth() + 1) + '-' + d.getFullYear();
    fetch('https://api.aladhan.com/v1/timings/' + ds + '?latitude=' + l.lat + '&longitude=' + l.lon + '&method=1&school=1')
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var t = j && j.data && j.data.timings; if (!t) return;
        var o = { day: day, lat: l.lat, lon: l.lon, t: {} };
        NAMES.forEach(function (n) { o.t[n] = String(t[n] || '').slice(0, 5); });
        try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) {}
        draw();
      }).catch(function () {});
  }
  function mins(s) { var a = String(s).split(':'); return (+a[0]) * 60 + (+a[1]); }
  function f12(s) { var m = mins(s), h = Math.floor(m / 60), ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return [h + ':' + z(m % 60), ap]; }
  function next() {
    var c = load(); if (!c.t) return null;
    var now = new Date(), cur = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    for (var i = 0; i < NAMES.length; i++) { var m = mins(c.t[NAMES[i]]); if (isFinite(m) && m > cur) return { i: i, name: NAMES[i], left: m - cur }; }
    var f = mins(c.t.Fajr); return isFinite(f) ? { i: 0, name: 'Fajr', left: 1440 - cur + f } : null;
  }
  function left(m) { m = Math.max(0, Math.round(m)); var h = Math.floor(m / 60); return (h ? h + 'h ' : '') + (m % 60) + 'm'; }
  function draw() {
    var page = document.getElementById('f2sStudySystemPage'); if (!page) return;
    var c = load(); if (!c.t) return;
    var bar = document.getElementById('f2sPrayerBar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'f2sPrayerBar';
      bar.style.cssText = 'margin:10px 12px;padding:12px;border-radius:18px;background:#0c1512;border:1px solid rgba(94,230,168,.2);color:#e8f3ee;box-sizing:border-box';
      page.insertBefore(bar, page.firstChild);
    } else if (bar.parentNode !== page) page.insertBefore(bar, page.firstChild);
    var nx = next(), html = '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11px"><span style="color:#5ee6a8;letter-spacing:.14em;font-weight:600">PRAYER TIMES</span><span style="color:#8fa89c">' + (nx ? nx.name + ' in ' + left(nx.left) : '') + '</span></div><div style="display:flex;gap:6px;margin-top:10px">';
    NAMES.forEach(function (n, i) {
      var on = nx && nx.i === i, t = f12(c.t[n]);
      html += '<div style="flex:1;min-width:0;text-align:center;padding:7px 2px;border-radius:12px;background:' + (on ? 'rgba(94,230,168,.14)' : 'rgba(255,255,255,.05)') + ';border:1px solid ' + (on ? '#5ee6a8' : 'transparent') + '"><div style="font-size:10px;color:#8fa89c">' + n + '</div><div style="font-size:13px;font-weight:600">' + t[0] + '</div><div style="font-size:9px;color:#8fa89c">' + t[1] + '</div></div>';
    });
    bar.innerHTML = html + '</div>';
  }
  fetchTimes(); draw();
  setInterval(function () { draw(); }, 30000);
  setInterval(fetchTimes, 600000);
  window.addEventListener('online', fetchTimes);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { fetchTimes(); draw(); } });
})();
