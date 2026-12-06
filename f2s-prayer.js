/* F2S: prayer times in the Tasks tab (start-end range + alarm per waqt) with a settings sheet. Aladhan monthly calendar, cached offline. */
(function () {
  var NAMES = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  var SK = 'f2s_prayer_settings_v1', CK = 'f2s_prayer_cal_v1', TK = 'f2s_prayer_times_v1';
  var CITIES = [['Dhaka', 23.8103, 90.4125], ['Chattogram', 22.3569, 91.7832], ['Rajshahi', 24.3745, 88.6042], ['Khulna', 22.8456, 89.5403], ['Barishal', 22.701, 90.3535], ['Sylhet', 24.8949, 91.8687], ['Rangpur', 25.7439, 89.2752], ['Mymensingh', 24.7471, 90.4203], ['Kishoreganj', 24.426, 90.7766], ['Gazipur', 24.0023, 90.4264], ['Narayanganj', 23.6238, 90.5], ['Cumilla', 23.4607, 91.1809], ["Cox's Bazar", 21.4272, 92.0058], ['Bogura', 24.8465, 89.3773], ['Jashore', 23.1664, 89.2081], ['Dinajpur', 25.6217, 88.6354], ['Tangail', 24.2513, 89.9167], ['Faridpur', 23.607, 89.8429], ['Narsingdi', 23.9193, 90.7176], ['Noakhali', 22.8696, 91.0995], ['Feni', 23.0159, 91.3976], ['Brahmanbaria', 23.9608, 91.1115], ['Pabna', 24.0064, 89.2372], ['Kushtia', 23.9013, 89.1205], ['Netrokona', 24.87, 90.7279]];
  var METHODS = [[1, 'University of Islamic Sciences, Karachi'], [3, 'Muslim World League'], [2, 'ISNA (North America)'], [4, 'Umm al-Qura, Makkah'], [5, 'Egyptian General Authority']];
  var LEADS = [[0, 'At the start of the waqt'], [5, '5 minutes before'], [10, '10 minutes before'], [15, '15 minutes before'], [30, '30 minutes before']];
  var DEF = { city: 'Dhaka', lat: 23.8103, lon: 90.4125, method: 1, school: 1, lead: 0, alarms: {} };
  function z(n) { return n < 10 ? '0' + n : '' + n; }
  function J(k, d) { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (_) { return d; } }
  function W(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  function settings() {
    var s = J(SK, null);
    if (!s) {
      s = JSON.parse(JSON.stringify(DEF));
      var f = J('f2s_pwa_features_v1', {});
      if (f && f.loc && isFinite(+f.loc.lat) && isFinite(+f.loc.lon)) { s.lat = +f.loc.lat; s.lon = +f.loc.lon; s.city = 'My location'; }
    }
    s.alarms = s.alarms || {}; return s;
  }
  function sig(s) { return [s.lat.toFixed(3), s.lon.toFixed(3), s.method, s.school].join('|'); }
  function mkey(y, m) { return y + '-' + z(m); }
  function dayT(d) {
    var cal = J(CK, {}), s = settings(); if (cal.sig !== sig(s)) return null;
    var arr = (cal.months || {})[mkey(d.getFullYear(), d.getMonth() + 1)]; return arr ? arr[d.getDate() - 1] || null : null;
  }
  function fetchMonth(y, m, done) {
    var s = settings(), cal = J(CK, {});
    if (cal.sig !== sig(s)) cal = { sig: sig(s), months: {} };
    if (cal.months[mkey(y, m)]) return done && done();
    if (!navigator.onLine) return done && done();
    fetch('https://api.aladhan.com/v1/calendar/' + y + '/' + m + '?latitude=' + s.lat + '&longitude=' + s.lon + '&method=' + s.method + '&school=' + s.school)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.data) return;
        cal.months[mkey(y, m)] = j.data.map(function (x) {
          var t = x.timings, o = {}; NAMES.concat(['Sunrise']).forEach(function (n) { o[n] = String(t[n] || '').slice(0, 5); }); return o;
        });
        W(CK, cal);
      }).catch(function () {}).then(function () { done && done(); });
  }
  function ensure() {
    var d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1;
    fetchMonth(y, m, function () {
      var go = function () { publish(); draw(); schedule(); };
      if (d.getDate() >= 24) { var n = new Date(y, m, 1); fetchMonth(n.getFullYear(), n.getMonth() + 1, go); } else go();
    });
  }
  function publish() {
    var t = dayT(new Date()); if (!t) return;
    var o = { day: y_m_d(new Date()), t: {} }; NAMES.concat(['Sunrise']).forEach(function (n) { o.t[n] = t[n]; }); W(TK, o);
  }
  function y_m_d(d) { return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  function mins(s) { var a = String(s).split(':'); return (+a[0]) * 60 + (+a[1]); }
  function f12(s) { var m = mins(s), h = Math.floor(m / 60), ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + ':' + z(m % 60) + ' ' + ap; }
  function ranges() {
    var t = dayT(new Date()); if (!t) return null;
    var tm = dayT(new Date(Date.now() + 864e5)) || t;
    return [['Fajr', t.Fajr, t.Sunrise], ['Dhuhr', t.Dhuhr, t.Asr], ['Asr', t.Asr, t.Maghrib], ['Maghrib', t.Maghrib, t.Isha], ['Isha', t.Isha, tm.Fajr]];
  }
  function leftTxt(m) { m = Math.max(0, Math.round(m)); var h = Math.floor(m / 60); return (h ? h + 'h ' : '') + (m % 60) + 'm'; }
  var BELL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
  var GEAR = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  function draw() {
    var panel = document.querySelector('[data-study-panel="tasks"] .f2ss-checkin-panel'); if (!panel) return;
    var box = document.getElementById('f2sPrayerSection');
    if (!box) {
      box = document.createElement('div'); box.id = 'f2sPrayerSection'; box.className = 'f2ss-checkin-section';
      box.style.cssText = 'padding:14px;border-radius:18px;background:#0c1512;border:1px solid rgba(94,230,168,.2);margin-bottom:14px';
      var first = panel.querySelector('.f2ss-checkin-section'); panel.insertBefore(box, first || panel.firstChild);
      box.addEventListener('click', function (e) {
        var g = e.target.closest('[data-pr-gear]'); if (g) return openSettings();
        var b = e.target.closest('[data-pr-alarm]'); if (b) toggleAlarm(b.getAttribute('data-pr-alarm'));
      });
    }
    var s = settings(), r = ranges(), now = new Date(), cur = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    var h = '<div style="display:flex;align-items:center;justify-content:space-between"><div><div style="color:#5ee6a8;font-size:11px;letter-spacing:.14em;font-weight:600">PRAYER TIMES</div><div style="color:#8fa89c;font-size:12px;margin-top:2px">' + s.city + '</div></div><button type="button" data-pr-gear aria-label="Prayer settings" style="width:38px;height:38px;border-radius:50%;border:1px solid rgba(94,230,168,.3);background:rgba(94,230,168,.08);color:#5ee6a8;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer">' + GEAR + '</button></div>';
    if (!r) { h += '<div style="color:#8fa89c;font-size:13px;padding:14px 0">Prayer times load when you are online.</div>'; box.innerHTML = h; return; }
    var activeI = -1, leftM = 0;
    r.forEach(function (x, i) {
      var a = mins(x[1]), b = mins(x[2]); if (i === 4 && b < a) b += 1440;
      var c = cur; if (i === 4 && cur < a && cur < b - 1440) c += 1440;
      if (c >= a && c < b) { activeI = i; leftM = b - c; }
    });
    r.forEach(function (x, i) {
      var on = !!s.alarms[x[0]], act = i === activeI;
      h += '<div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid rgba(255,255,255,.07)"><span style="width:10px;height:10px;border-radius:50%;flex:none;background:' + (act ? '#5ee6a8' : 'rgba(255,255,255,.25)') + ';box-shadow:' + (act ? '0 0 0 4px rgba(94,230,168,.18)' : 'none') + '"></span><div style="flex:1;min-width:0"><div style="color:' + (act ? '#5ee6a8' : '#e8f3ee') + ';font-size:15px;font-weight:600">' + x[0] + '</div>' + (act ? '<div style="color:#8fa89c;font-size:11px">' + leftTxt(leftM) + ' left</div>' : '') + '</div><div style="color:#e8f3ee;font-size:13px;white-space:nowrap">' + f12(x[1]) + ' – ' + f12(x[2]) + '</div><button type="button" data-pr-alarm="' + x[0] + '" aria-label="Alarm for ' + x[0] + '" style="width:38px;height:38px;border-radius:50%;border:none;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;background:' + (on ? '#5ee6a8' : 'rgba(255,255,255,.08)') + ';color:' + (on ? '#0c1512' : '#9fb3a8') + '">' + BELL + '</button></div>';
    });
    box.innerHTML = h;
  }
  function toast(t) {
    var d = document.createElement('div'); d.textContent = t;
    d.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#12261d;color:#e8f3ee;border:1px solid rgba(94,230,168,.3);padding:10px 16px;border-radius:14px;font-size:13px;z-index:2147483000';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2400);
  }
  function toggleAlarm(n) {
    var s = settings(); s.alarms[n] = !s.alarms[n]; W(SK, s); draw(); schedule();
    toast(s.alarms[n] ? n + ' alarm on' : n + ' alarm off');
  }
  function openSettings() {
    var s = settings(), old = document.getElementById('f2sPrayerSheet'); if (old) old.remove();
    var o = document.createElement('div'); o.id = 'f2sPrayerSheet';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:2147482000;display:flex;align-items:flex-end;justify-content:center';
    var sel = 'width:100%;padding:12px;border-radius:12px;background:#12261d;color:#e8f3ee;border:1px solid rgba(94,230,168,.25);font-size:14px;margin:6px 0 14px';
    var lab = 'color:#8fa89c;font-size:11px;letter-spacing:.1em';
    var cityOpts = CITIES.map(function (c) { return '<option value="' + c[0] + '"' + (s.city === c[0] ? ' selected' : '') + '>' + c[0] + '</option>'; }).join('') + '<option value="__gps"' + (s.city === 'My location' ? ' selected' : '') + '>My location (GPS)</option>';
    o.innerHTML = '<div style="width:100%;max-width:520px;max-height:88vh;overflow:auto;background:#0c1512;border-radius:24px 24px 0 0;padding:20px;color:#e8f3ee;box-sizing:border-box"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><b style="font-size:17px">Prayer settings</b><button type="button" id="prX" aria-label="Close" style="background:none;border:none;color:#8fa89c;font-size:22px;cursor:pointer">✕</button></div>' +
      '<div style="' + lab + '">LOCATION</div><select id="prCity" style="' + sel + '">' + cityOpts + '</select><div id="prGpsMsg" style="color:#8fa89c;font-size:12px;margin:-8px 0 14px"></div>' +
      '<div style="' + lab + '">CALCULATION METHOD</div><select id="prMethod" style="' + sel + '">' + METHODS.map(function (m) { return '<option value="' + m[0] + '"' + (+s.method === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select>' +
      '<div style="' + lab + '">ASR CALCULATION</div><select id="prSchool" style="' + sel + '"><option value="1"' + (+s.school === 1 ? ' selected' : '') + '>Hanafi (later Asr)</option><option value="0"' + (+s.school === 0 ? ' selected' : '') + '>Shafi, Maliki, Hanbali</option></select>' +
      '<div style="' + lab + '">ALARM TIME</div><select id="prLead" style="' + sel + '">' + LEADS.map(function (m) { return '<option value="' + m[0] + '"' + (+s.lead === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select>' +
      '<div style="' + lab + ';margin-bottom:8px">ALARMS</div><div style="display:flex;gap:8px;margin-bottom:6px"><button type="button" id="prAll" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(94,230,168,.3);background:rgba(94,230,168,.08);color:#5ee6a8;font-size:13px;cursor:pointer">All on</button><button type="button" id="prNone" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:transparent;color:#9fb3a8;font-size:13px;cursor:pointer">All off</button></div>' +
      '<div style="color:#8fa89c;font-size:12px;margin:8px 0 16px">Alarms ring even when the app is closed on the Android app. In the browser they work only while F2S is open.</div>' +
      '<button type="button" id="prSave" style="width:100%;padding:14px;border-radius:14px;border:none;background:#5ee6a8;color:#0c1512;font-size:15px;font-weight:600;cursor:pointer">Save</button></div>';
    document.body.appendChild(o);
    var gps = null, q = function (id) { return o.querySelector('#' + id); };
    o.addEventListener('click', function (e) { if (e.target === o || e.target.id === 'prX') o.remove(); });
    q('prAll').onclick = function () { var x = settings(); NAMES.forEach(function (n) { x.alarms[n] = true; }); W(SK, x); draw(); schedule(); toast('All alarms on'); };
    q('prNone').onclick = function () { var x = settings(); x.alarms = {}; W(SK, x); draw(); schedule(); toast('All alarms off'); };
    q('prCity').onchange = function () {
      if (this.value !== '__gps') return;
      q('prGpsMsg').textContent = 'Getting your location…';
      if (!navigator.geolocation) { q('prGpsMsg').textContent = 'Location is not available on this device.'; return; }
      navigator.geolocation.getCurrentPosition(function (p) { gps = { lat: p.coords.latitude, lon: p.coords.longitude }; q('prGpsMsg').textContent = 'Location found.'; }, function () { q('prGpsMsg').textContent = 'Could not get location. Allow location access or pick a city.'; }, { timeout: 15000 });
    };
    q('prSave').onclick = function () {
      var x = settings(), c = q('prCity').value;
      if (c === '__gps') { if (gps) { x.city = 'My location'; x.lat = gps.lat; x.lon = gps.lon; } }
      else { var f = CITIES.filter(function (k) { return k[0] === c; })[0]; if (f) { x.city = f[0]; x.lat = f[1]; x.lon = f[2]; } }
      x.method = +q('prMethod').value; x.school = +q('prSchool').value; x.lead = +q('prLead').value;
      W(SK, x); o.remove(); toast('Prayer settings saved'); ensure();
    };
  }
  /* alarms */
  var timers = [];
  function schedule() {
    var s = settings(), items = [], now = Date.now();
    for (var k = 0; k < 7; k++) {
      var d = new Date(Date.now() + k * 864e5), t = dayT(d); if (!t) continue;
      NAMES.forEach(function (n, i) {
        if (!s.alarms[n] || !t[n]) return;
        var m = mins(t[n]) - (+s.lead || 0), at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0).getTime() + m * 60000;
        if (at > now + 5000) items.push({ id: +(y_m_d(d).replace(/-/g, '').slice(2)) * 10 + i, at: at, title: n + ' time', body: (+s.lead ? n + ' starts in ' + s.lead + ' minutes. ' : 'It is time for ' + n + '. ') + 'Hasten to prayer, in shaa Allah.' });
      });
    }
    var P = window.__f2sTimerPlugin;
    if (P && P.prayerAlarms) { try { P.prayerAlarms({ items: items }); } catch (_) {} return; }
    timers.forEach(clearTimeout); timers = [];
    items.slice(0, 3).forEach(function (it) {
      var ms = it.at - Date.now(); if (ms <= 0 || ms > 2147000000) return;
      timers.push(setTimeout(function () {
        try { if (navigator.serviceWorker) navigator.serviceWorker.ready.then(function (r) { r.showNotification(it.title, { body: it.body, icon: './icon-192.png', requireInteraction: true, vibrate: [200, 100, 200] }); }); } catch (_) {}
      }, ms));
    });
  }
  ensure(); draw();
  setInterval(draw, 30000);
  setInterval(function () { if (!document.getElementById('f2sPrayerSection')) draw(); }, 2000);
  setInterval(ensure, 6 * 3600 * 1000);
  window.addEventListener('online', ensure);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { ensure(); draw(); } });
})();
