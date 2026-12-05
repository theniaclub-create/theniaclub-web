/* THE NIA CLUB — member area (sign-in, library, Glute Architecture workout mode, readiness, report)
   and the order status page. Config: <script type="application/json" id="club-cfg">. */
(function () {
  'use strict';
  var cfgEl = document.getElementById('club-cfg'); if (!cfgEl) return;
  var CFG = JSON.parse(cfgEl.textContent), EN = CFG.lang === 'en', root = document.getElementById('club');
  var DEMO = !!CFG.demo;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
  var track = function (n, p) { try { window.dispatchEvent(new CustomEvent('nia:track', { detail: { name: n, params: p || {} } })); } catch (e) {} };
  var L = function (en, sk) { return EN ? en : sk; };
  var fmtN = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, EN ? ',' : ' '); };
  var fmtKg = function (n) { return n == null ? '–' : String(n).replace('.', ','); };
  var DKEY = function () { return 'nia_club_draft:' + ((typeof ME !== 'undefined' && ME && (ME.id || ME.email)) || ''); };
  var fmtDate = function (t) { try { return new Date(t).toLocaleDateString(EN ? 'en-GB' : 'sk-SK', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } };
  var h = function (html, keep) { root.innerHTML = html; if (!keep) window.scrollTo(0, 0); };
  var $ = function (s, el) { return (el || root).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); };

  /* ---------------------------------------------------------------- API (or in-browser demo in preview) */
  var TOKEN = ls.get('nia_club_t');
  function api(method, q, body, keep) {
    if (DEMO) return demoApi(method, q, body);
    var o = { method: method, headers: { 'content-type': 'application/json' } };
    if (keep) o.keepalive = true;   // still sent when the phone locks or the tab closes
    if (TOKEN) o.headers.authorization = 'Bearer ' + TOKEN;
    if (body) o.body = JSON.stringify(body);
    return fetch(CFG.api + (q ? '?' + q : ''), o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || r.status); e.status = r.status; e.code = j.error; throw e; } return j; });
    });
  }
  var demo = null;
  function demoApi(method, q, b) {
    if (!demo) demo = { me: { name: 'Lucia', email: 'lucia@example.com', lang: CFG.lang, consent: {}, library: [{ id: 'glute-architecture', title: 'BOOTYCARTEL — Glute Architecture', program: true, files: [{ id: 'sk', label: 'PDF (SK)' }] }, { id: 'booty-plan', title: EN ? 'Booty plan for January' : 'Booty plán na január', program: false, files: [{ id: 'sk', label: 'PDF (SK)' }, { id: 'en', label: 'PDF (EN)' }] }] }, w: {}, r: [] };
    var ok = function (v) { return new Promise(function (res) { setTimeout(function () { res(JSON.parse(JSON.stringify(v))); }, 150); }); };
    var what = (q || '').replace(/^what=/, '').split('&')[0];
    if (method === 'GET') {
      if (what === 'program') return ok({ program: CFG.demo.program });
      if (what === 'workouts') return ok({ workouts: Object.keys(demo.w).map(function (k) { return demo.w[k]; }) });
      if (what === 'report') return ok({ report: demoReport(), name: demo.me.name });
      if (what === 'dash') return ok(demoDash());
      return ok({ me: demo.me });
    }
    if (b.action === 'login' || b.action === 'link') return ok({ token: 'demo', me: demo.me });
    if (b.action === 'recover') return ok({ ok: true, mail: true });
    if (b.action === 'workout') { var w = b.workout; w.id = w.id || ('d' + Date.now()); w.doneAt = w.done ? (w.doneAt || Date.now()) : null; demo.w[w.id] = w; return ok({ workout: w }); }
    if (b.action === 'readiness') { var r = scoreDemo(b.answers); demo.r.push(r); return ok({ check: r }); }
    if (b.action === 'prefs') { demo.prefs = { hideNums: !!b.hideNums, track: !!b.track, trackers: b.trackers || [], weekGoal: b.weekGoal || 3 }; if (!b.track) demo.logs = {}; return ok(demoDash()); }
    if (b.action === 'brief-adjust') { demo.adj = b.mode || null; return ok(demoDash()); }
    if (b.action === 'log') { demo.logs = demo.logs || {}; demo.logs[b.date] = Object.assign({ date: b.date }, b.values); return ok({ log: demo.logs[b.date] }); }
    if (b.action === 'download') return Promise.reject(Object.assign(new Error('demo'), { code: 'demo' }));
    return ok({ ok: true, me: demo.me });
  }
  function demoDash() {
    var ws = Object.keys(demo.w).map(function (k) { return demo.w[k]; }), done = ws.filter(function (w) { return w.done; }), seen = {};
    done.forEach(function (w) { seen[w.week + w.day] = 1; });
    var next = null; for (var wk = 1; wk <= 4 && !next; wk++) ['A', 'B', 'C'].forEach(function (d) { if (!next && !seen[wk + d]) next = { week: wk, day: d }; });
    var pr = demo.prefs || { hideNums: false, track: false, trackers: ['water', 'sleep', 'mood'], weekGoal: 3 }, out = { prefs: pr, program: { done: done.length, planned: 12, week7: done.length, next: next, open: null, ready: demo.r.length ? demo.r[demo.r.length - 1].result : null }, nutrition: { targets: { kcal: 1800, p: 130, f: 60, c: 185 } }, adjust: demo.adj || null };
    out.brief = { train: demo.adj === 'rest' ? { code: 'rest_chosen' } : next ? { code: demo.adj === 'light' ? 'light' : 'train', day: next.day, week: next.week } : { code: 'program_done' }, food: { code: 'plan_needed', p: 130 }, care: [], why: [{ code: 'week', v: done.length, goal: pr.weekGoal || 3 }].concat(demo.adj ? [{ code: 'adjust', v: demo.adj }] : []) };
    if (pr.track) { out.logs = []; for (var i = 6; i >= 0; i--) { var dd = localDay(Date.now() - i * 864e5); out.logs.push((demo.logs || {})[dd] || { date: dd }); } }
    return out;
  }
  function scoreDemo(a) { var ks = ['sleep', 'energy', 'soreness', 'stress', 'motivation'], s = 0; ks.forEach(function (k) { s += a[k]; }); s /= 5; return { score: Math.round(s * 10) / 10, pain: !!a.pain, ill: !!a.ill, result: a.pain || a.ill ? 'recovery' : s >= 3.6 ? 'ready' : s >= 2.6 ? 'adjust' : 'recovery', at: Date.now() }; }
  function demoReport() {
    var ws = Object.keys(demo.w).map(function (k) { return demo.w[k]; }).filter(function (w) { return w.done; });
    var pw = { 1: 0, 2: 0, 3: 0, 4: 0 }, ex = {}, sets = 0;
    ws.forEach(function (w) { pw[w.week]++; Object.keys(w.sets).forEach(function (c) { var d = w.sets[c].filter(function (s) { return s.done; }); sets += d.length; if (!d.length) return; var e = ex[c] || (ex[c] = { code: c, name: exName(c), sessions: 0, first: null, top: null, last: null, rir: null }); e.sessions++; d.forEach(function (s) { if (s.kg == null) return; var v = { kg: s.kg, reps: s.reps, at: w.doneAt }; if (!e.first) e.first = v; if (!e.top || s.kg > e.top.kg) e.top = v; e.last = v; }); }); });
    var rc = { ready: 0, adjust: 0, recovery: 0 }; demo.r.forEach(function (r) { rc[r.result]++; });
    return { workouts: ws.length, planned: 12, setsDone: sets, perWeek: pw, exercises: Object.keys(ex).map(function (k) { return ex[k]; }), readiness: rc, checks: demo.r.length, notes: [], firstAt: ws.length ? ws[0].doneAt : null, lastAt: null };
  }

  /* ---------------------------------------------------------------- order status page */
  if (CFG.page === 'order') return orderPage();
  function orderPage() {
    var m = /o=([A-Za-z0-9_-]+)&k=([A-Za-z0-9_-]+)/.exec(location.hash), timer = null;
    if (!m && !DEMO) { h('<div class="cl-card"><h2>' + L('Order not found', 'Objednávku som nenašla') + '</h2><p class="muted">' + L('Open the link from your order e-mail, or write to theniaclub@gmail.com.', 'Otvor odkaz z e-mailu s objednávkou alebo napíš na theniaclub@gmail.com.') + '</p></div>'); return; }
    function load() {
      var p = DEMO ? Promise.resolve(CFG.demo.order) : fetch('/api/shop?order=' + m[1] + '&key=' + m[2]).then(function (r) { if (!r.ok) throw r.status; return r.json(); });
      p.then(function (r) { fails = 0; render(r); }, function (st) {
        // a missing order will not appear later: stop asking. Network or server trouble: keep the last view and retry more slowly.
        if (st === 404 || st === 403) { stop = true; clearTimeout(timer); h('<div class="cl-card"><h2>' + L('Order not found', 'Objednávku som nenašla') + '</h2><p class="muted">' + L('Open the link from your order e-mail, or write to theniaclub@gmail.com.', 'Otvor odkaz z e-mailu s objednávkou alebo napíš na theniaclub@gmail.com.') + '</p></div>'); return; }
        fails++; if (!root.querySelector('.cl-eb')) h('<div class="cl-card"><h2>' + L('Connection problem', 'Problém so spojením') + '</h2><p class="muted">' + L('I will try again in a moment. Your order is safe.', 'O chvíľu to skúsim znova. Tvoja objednávka je v poriadku.') + '</p></div>');
      });
    }
    function render(r) {
      var o = r.order, st = o.status, amt = EN ? '€' + o.amount : o.amount.replace('.', ',') + ' €';
      if (st === 'paid' && r.link) { stop = true; clearTimeout(timer); ls.set('nia_club_t', null); location.href = CFG.members + '#link=' + r.link; return; }
      if (st === 'paid' || st === 'cancelled') { stop = true; clearTimeout(timer); }
      var badge = st === 'paid' ? '<span class="cl-badge pd">' + L('Paid', 'Zaplatené') + '</span>' : st === 'cancelled' ? '<span class="cl-badge cx">' + L('Cancelled', 'Zrušená') + '</span>' : '<span class="cl-badge aw"><span class="cl-spin"></span> ' + L('Awaiting payment', 'Čaká na platbu') + '</span>';
      var html = '<p class="cl-eb">' + L('Order', 'Objednávka') + ' ' + esc(o.vs || '') + '</p><h1>' + esc(o.title) + '</h1><p>' + badge + '</p>';
      if (st === 'awaiting' && r.pay) {
        var p = r.pay;
        html += '<div class="cl-card" style="margin-top:18px"><div class="cl-pay"><div class="qr">' + p.qr + '<p class="muted" style="text-align:center;margin:6px 0 0">PAY by square</p></div><dl class="cl-dl">' +
          row(L('Amount', 'Suma'), amt) + row('IBAN', esc(p.iban) + ' <button type="button" class="cl-link" data-copy="' + esc(p.ibanRaw) + '">' + L('Copy', 'Kopírovať') + '</button>') +
          row(L('Reference (VS)', 'Variabilný symbol'), esc(p.vs) + ' <button type="button" class="cl-link" data-copy="' + esc(p.vs) + '">' + L('Copy', 'Kopírovať') + '</button>') +
          row(L('Recipient', 'Príjemca'), esc(p.recipient)) + row(L('Message', 'Správa pre príjemcu'), esc(p.note)) + row('BIC', esc(p.bic)) + '</dl></div></div>' +
          '<div class="cl-card"><h3>' + L('What happens next', 'Čo bude ďalej') + '</h3><p class="muted">' + L('Scan the QR code in your banking app. As soon as the payment is confirmed you get an e-mail with access to your library. If you keep this page open, it signs you in by itself.', 'QR kód naskenuj v appke svojej banky. Hneď ako je platba potvrdená, príde ti e-mail s prístupom do knižnice. Ak necháš túto stránku otvorenú, prihlási ťa sama.') + '</p></div>';
      } else if (st === 'awaiting' && o.method === 'stripe') {
        html += '<div class="cl-card" style="margin-top:18px"><h3>' + L('Confirming your card payment', 'Overujem platbu kartou') + '</h3><p class="muted">' + L('This usually takes a few seconds. Keep this page open, it signs you in to your library by itself.', 'Zvyčajne to trvá pár sekúnd. Nechaj túto stránku otvorenú, do knižnice ťa prihlási sama.') + '</p></div>';
      } else if (st === 'paid') {
        html += '<div class="cl-card unlock fresh" style="margin-top:18px"><p class="ul-badge"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path class="sh" d="M5.5 7V5a2.5 2.5 0 0 1 5 0"/></svg>' + L('Unlocked', 'Odomknuté') + '</p><p>' + L('Your payment is confirmed. Sign in to your library with the link or code from your e-mail.', 'Platba je potvrdená. Do knižnice sa prihlásiš odkazom alebo kódom z e-mailu.') + '</p><div class="cl-btns"><a class="cl-btn" href="' + esc(CFG.members) + '">' + L('Open my library', 'Otvoriť knižnicu') + '</a></div></div>';
      }
      h(html);
    }
    function row(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
    root.addEventListener('click', function (e) { var b = e.target.closest('[data-copy]'); if (!b) return; var v = b.getAttribute('data-copy'); if (navigator.clipboard) navigator.clipboard.writeText(v).then(function () { var t = b.textContent; b.textContent = L('Copied', 'Skopírované'); setTimeout(function () { b.textContent = t; }, 1800); }); });
    var stop = false, fails = 0;
    load(); if (!DEMO) { var n = 0, t0 = Date.now(); (function tick() { if (stop || Date.now() - t0 > 30 * 60e3) return; timer = setTimeout(function () { n++; if (!document.hidden && !stop) load(); tick(); }, fails ? Math.min(60000, 10000 * fails) : n < 24 ? 5000 : 20000); })(); }
  }

  /* ---------------------------------------------------------------- members */
  var ME = null, PROG = null, WORKOUTS = [];
  function exName(code) { if (!PROG) return code; for (var i = 0; i < PROG.days.length; i++) for (var j = 0; j < PROG.days[i].exercises.length; j++) { var e = PROG.days[i].exercises[j]; if (e.code === code) return e.name; if (e.alternative && e.alternative.code === code) return e.alternative.name; } return code; }
  function owns(id) { return ME && ME.library.some(function (p) { return p.id === id; }); }

  function start() {
    var lm = /link=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (lm) {
      history.replaceState(null, '', location.pathname);
      h('<p class="muted">' + L('Signing you in…', 'Prihlasujem…') + '</p>');
      api('POST', '', { action: 'link', token: lm[1] }).then(signedIn, function () { loginView(L('This sign-in link has expired or was already used. Sign in with your code, or request a new link.', 'Tento odkaz už vypršal alebo bol použitý. Prihlás sa kódom alebo si vyžiadaj nový odkaz.')); });
      return;
    }
    if (!TOKEN && !DEMO) return loginView();
    api('GET', 'what=me').then(function (r) { ME = r.me; home(); }, function (e) {
      // only a rejected session signs you out; a network or server hiccup keeps you signed in
      if (e && e.status === 401) { TOKEN = null; ls.set('nia_club_t', null); return loginView(); }
      h('<div class="cl-card"><h2>' + L('Your library is taking a moment', 'Knižnica sa práve nenačítala') + '</h2><p class="muted">' + L('This is a temporary connection problem; nothing is lost. Try again in a moment.', 'Ide o dočasný problém so spojením, nič sa nestratilo. Skús to o chvíľu znova.') + '</p><div class="cl-btns"><button class="cl-btn" onclick="location.reload()">' + L('Try again', 'Skúsiť znova') + '</button></div></div>');
    });
  }
  function signedIn(r) { TOKEN = r.token; ls.set('nia_club_t', r.token); ME = r.me; track('club_login'); home(); }

  function loginView(msg) {
    h('<p class="cl-eb">THE NIA CLUB · ' + L('Members', 'Členská zóna') + '</p><h1>' + L('Your <em>library</em>.', 'Tvoja <em>knižnica</em>.') + '</h1>' +
      '<p class="lead">' + L('Sign in with your e-mail and the personal code from your access e-mail.', 'Prihlás sa e-mailom a osobným kódom, ktorý ti prišiel v e-maile s prístupom.') + '</p>' +
      '<form class="cl-card" id="cl-login" novalidate><label class="cl-f"><span>E-mail</span><input class="cl-in" type="email" name="email" autocomplete="email" required></label>' +
      '<label class="cl-f"><span>' + L('Access code', 'Prístupový kód') + '</span><input class="cl-in cl-code" name="code" placeholder="NIA-XXXX-XXXX" autocomplete="one-time-code" autocapitalize="characters" required></label>' +
      '<div class="cl-btns"><button class="cl-btn" type="submit">' + L('Sign in', 'Prihlásiť sa') + '</button></div><p class="cl-msg' + (msg ? ' err' : '') + '" role="status" aria-live="polite">' + esc(msg || '') + '</p></form>' +
      '<form class="cl-card" id="cl-rec" novalidate><h3>' + L('Lost your code?', 'Stratila si kód?') + '</h3><p class="muted">' + L('Enter your e-mail and I will send you a sign-in link (valid 30 minutes).', 'Zadaj e-mail a pošlem ti prihlasovací odkaz (platí 30 minút).') + '</p>' +
      '<div class="cl-row"><input class="cl-in" style="flex:1;min-width:200px" type="email" name="email" autocomplete="email" required aria-label="E-mail"><button class="cl-btn gh" type="submit">' + L('Send link', 'Poslať odkaz') + '</button></div><p class="cl-msg" role="status" aria-live="polite"></p></form>' +
      '<p class="muted">' + L('Not a member yet?', 'Ešte nemáš prístup?') + ' <a href="' + esc(CFG.shop) + '">' + L('See the ebooks', 'Pozri si ebooky') + '</a></p>');
    $('#cl-login').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, msg = $('.cl-msg', f), b = $('button', f);
      if (!f.email.value || !f.code.value) { msg.className = 'cl-msg err'; msg.textContent = L('Fill in both fields.', 'Vyplň obe polia.'); return; }
      b.disabled = true; msg.textContent = '';
      api('POST', '', { action: 'login', email: f.email.value, code: f.code.value }).then(signedIn, function (er) {
        b.disabled = false; msg.className = 'cl-msg err';
        msg.textContent = er.code === 'locked' ? L('Too many attempts. Try again tomorrow or request a sign-in link.', 'Príliš veľa pokusov. Skús to zajtra alebo si vyžiadaj prihlasovací odkaz.') : L('E-mail or code does not match.', 'E-mail alebo kód nesedí.');
      });
    });
    $('#cl-rec').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, msg = $('.cl-msg', f);
      if (!f.email.value) return;
      api('POST', '', { action: 'recover', email: f.email.value }).then(function (r) {
        msg.className = 'cl-msg ok';
        msg.textContent = r.mail ? L('If the address has access, a sign-in link is on its way. Check spam too.', 'Ak má adresa prístup, prihlasovací odkaz je na ceste. Pozri aj spam.') : L('Write to theniaclub@gmail.com and I will send you a new code.', 'Napíš na theniaclub@gmail.com a pošlem ti nový kód.');
      }, function () { msg.className = 'cl-msg err'; msg.textContent = L('Something went wrong. Try again later.', 'Niečo sa pokazilo. Skús to neskôr.'); });
    });
  }

  function top(back) {
    return '<div class="cl-top cl-noprint">' + (back ? '<button class="cl-back" data-go="home">← ' + L('Library', 'Knižnica') + '</button>' : '<span></span>') +
      '<button class="cl-link" data-go="logout">' + L('Sign out', 'Odhlásiť sa') + '</button></div>';
  }

  function home() {
    var lib = ME.library || [];
    var html = top(false) + '<p class="cl-eb">MY NIA · ' + esc(todayLabel()) + '</p><h1>' + greet() + (ME.name ? ', ' + esc(ME.name) : '') + '.</h1>' +
      memberCard() +
      '<div id="cl-dash" class="cl-dash" aria-live="polite"><p class="muted">' + L('Loading your day…', 'Načítavam tvoj deň…') + '</p></div>' +
      '<h2 class="cl-sec">' + L('My <em>library</em>', 'Moja <em>knižnica</em>') + '</h2>';
    if (!lib.length) html += '<div class="cl-card"><p>' + L('Your library is empty.', 'Tvoja knižnica je zatiaľ prázdna.') + ' <a href="' + esc(CFG.shop) + '">' + L('See the ebooks', 'Pozri si ebooky') + '</a></p></div>';
    var ga = lib.filter(function (p) { return p.program; })[0];
    if (ga) html += '<div class="cl-card dk" id="cl-prog"><p class="cl-eb">Glute Architecture · ' + L('Interactive program', 'Interaktívny program') + '</p><h2 style="color:var(--on-dark)">' + L('Your <em>training</em>', 'Tvoj <em>tréning</em>') + '</h2><p class="muted">' + L('Loading…', 'Načítavam…') + '</p></div>';
    html += '<div class="cl-lib">' + lib.map(function (p) {
      if (p.service) {
        var live = !p.until || p.until > Date.now();
        return '<div class="cl-card cl-prod dk"><div><p class="cl-eb">NIA AI · ' + L('Online service', 'Online služba') + '</p><h3 style="color:var(--on-dark)">' + esc(p.title) + '</h3><p class="muted">' + (live ? L('Access until ', 'Prístup do ') : L('Access ended ', 'Prístup skončil ')) + esc(fmtDate(p.until)) + '</p></div><div class="cl-btns">' +
          '<a class="cl-btn ch sm" href="' + esc((p.urls && p.urls[EN ? 'en' : 'sk']) || p.url) + '">' + (live ? L('Open', 'Otvoriť') : L('Renew', 'Obnoviť')) + ' →</a></div></div>';
      }
      var fresh = p.at && Date.now() - p.at < 48 * 3600e3;
      if (p.program) return '<div class="cl-card cl-prod cl-ga' + (fresh ? ' unlock fresh' : '') + '"><div><p class="cl-eb">' + L('Program', 'Program') + ' · PDF</p><h3>' + esc(p.title) + '</h3></div><div class="cl-btns"><span id="cl-ga-go"><button class="cl-btn" disabled>' + L('Loading…', 'Načítavam…') + '</button></span>' +
        p.files.map(function (f) { return '<button class="cl-btn gh sm" data-dl="' + esc(p.id) + '" data-file="' + esc(f.id) + '">↓ ' + esc(f.label) + '</button>'; }).join('') + '</div></div>';
      return '<div class="cl-card cl-prod' + (fresh ? ' unlock fresh' : '') + '"><div>' + (fresh ? '<p class="ul-badge"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5"/><path class="sh" d="M5.5 7V5a2.5 2.5 0 0 1 5 0"/></svg>' + L('Unlocked', 'Odomknuté') + '</p>' : '') + '<p class="cl-eb">E-book</p><h3>' + esc(p.title) + '</h3></div><div class="cl-btns">' +
        p.files.map(function (f) { return '<button class="cl-btn sm" data-dl="' + esc(p.id) + '" data-file="' + esc(f.id) + '">↓ ' + esc(f.label) + '</button>'; }).join('') + '</div></div>';
    }).join('') + '</div>';
    if (!owns('glute-architecture') && CFG.gaUrl) html += '<div class="cl-card"><p class="cl-eb">' + L('New', 'Novinka') + '</p><h3>BOOTYCARTEL — Glute Architecture</h3><p class="muted">' + L('The advanced 4-week glute system with interactive workouts, a readiness check and your own report.', 'Pokročilý 4-týždňový systém na zadok s interaktívnymi tréningami, kontrolou pripravenosti a tvojím reportom.') + '</p><div class="cl-btns"><a class="cl-btn gh" href="' + esc(CFG.gaUrl) + '">' + L('Learn more', 'Viac o programe') + '</a></div></div>';
    html += '<details class="cl-card cl-noprint"><summary style="cursor:pointer;font-weight:600">' + L('My data and account', 'Moje údaje a účet') + '</summary><div style="margin-top:14px">' +
      '<p class="muted">' + L('Signed in as', 'Prihlásená ako') + ' ' + esc(ME.email) + '</p>' +
      '<div class="cl-btns" style="margin-bottom:10px"><button class="cl-btn gh sm" data-go="dash-settings">' + L('MY NIA settings', 'Nastavenia MY NIA') + '</button></div>' +
      '<div class="cl-btns"><button class="cl-btn gh sm" data-go="export">' + L('Download my data', 'Stiahnuť moje údaje') + '</button><button class="cl-btn gh sm" data-go="delete">' + L('Delete my account', 'Zmazať môj účet') + '</button></div>' +
      '<p class="muted" style="margin-top:12px">' + L('Deleting removes your account, access code and training data for good. Paid orders stay in my accounting records as the law requires.', 'Zmazaním natrvalo odstrániš účet, prístupový kód aj tréningové údaje. Zaplatené objednávky ostávajú v mojom účtovníctve, ako vyžaduje zákon.') + '</p></div></details>';
    h(html);
    loadDash();
    if (ga) loadProgram().then(function () {
      progCard();
      var o = ls.get('nia_club_inwo') ? openWo() : null;   // she left from inside a workout (locked the phone, closed the tab): straight back in
      if (o) { WEEK = o.week; openWorkout(o.day, o); }
    }, function () { $('#cl-prog .muted').textContent = L('Could not load the program. Refresh the page.', 'Program sa nepodarilo načítať. Obnov stránku.'); });
  }
  /* ---------------------------------------------------------------- MY NIA dashboard */
  var DASH = null, DASH_ANIM = false;
  var TRK = {
    water: { en: 'Water', sk: 'Voda', unitEn: 'glasses', unitSk: 'pohárov', max: 20, step: 1 },
    steps: { en: 'Steps', sk: 'Kroky', unitEn: 'steps', unitSk: 'krokov', max: 100000, step: 1000 },
    sleep: { en: 'Sleep', sk: 'Spánok', unitEn: 'hours', unitSk: 'hodín', max: 16, step: 0.5 },
    mood: { en: 'Mood', sk: 'Nálada', max: 5, step: 1 },
    weight: { en: 'Body weight', sk: 'Hmotnosť', unitEn: 'kg', unitSk: 'kg', max: 250, step: 0.1 }
  };
  var MOODS = ['😣', '😕', '😐', '🙂', '😄'];
  function memberCard() {
    var lib = ME.library || [], first = lib.reduce(function (m, p) { return p.at && (!m || p.at < m) ? p.at : m; }, ME.since || 0);
    var since = ''; try { since = first ? new Date(first).toLocaleDateString(EN ? 'en-GB' : 'sk-SK', { month: 'long', year: 'numeric' }) : ''; } catch (e) {}
    var seen = false; try { seen = sessionStorage.getItem('nia_mc') === '1'; sessionStorage.setItem('nia_mc', '1'); } catch (e) {}
    return '<div class="member-card' + (seen ? '' : ' reveal') + '" aria-label="' + L('Member card', 'Členská karta') + '"><div class="mc-top"><span>THE NIA CLUB</span><span>' + L('Member', 'Členka') + '</span></div>' +
      '<div><p class="mc-name">' + esc(ME.name || '') + '</p><p class="mc-meta">' + (since ? L('Member since ', 'Členka od ') + esc(since) + ' · ' : '') + lib.length + ' ' + (EN ? (lib.length === 1 ? 'product' : 'products') : lib.length === 1 ? 'produkt' : lib.length < 5 ? 'produkty' : 'produktov') + '</p></div></div>';
  }
  function greet() {
    var hr = new Date().getHours();
    return hr < 4 ? L('Good evening', 'Dobrý večer') : hr < 11 ? L('Good morning', 'Dobré ráno') : hr < 18 ? L('Good afternoon', 'Pekný deň') : L('Good evening', 'Dobrý večer');
  }
  function localDay(t) { var d = t ? new Date(t) : new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function todayLabel() { try { return new Date().toLocaleDateString(EN ? 'en-GB' : 'sk-SK', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return ''; } }
  function lib(id) { return (ME.library || []).filter(function (p) { return p.id === id; })[0]; }
  function loadDash() {
    return api('GET', 'what=dash&day=' + localDay()).then(function (d) { DASH = d; dashRender(); }, function () {
      var el = $('#cl-dash'); if (el) el.innerHTML = '<p class="muted">' + L('Your overview did not load. Your library below works as usual.', 'Prehľad sa nenačítal. Knižnica nižšie funguje ako zvyčajne.') + '</p>';
    });
  }
  function todayLog() { var t = localDay(); return (DASH.logs || []).filter(function (l) { return l.date === t; })[0] || { date: t }; }
  function dashRender() {
    var el = $('#cl-dash'); if (!el || !DASH) return;
    var P = DASH.program, N = DASH.nutrition, pr = DASH.prefs, cards = [];
    cards.push(briefCard());
    if (P) {
      var nx = P.open || P.next, label = nx ? L('Workout ', 'Tréning ') + nx.day + ' · ' + L('week ', 'týždeň ') + nx.week : '';
      var ready = P.ready ? { ready: L('ready to train', 'pripravená na tréning'), adjust: L('lighter day', 'ľahší deň'), recovery: L('recovery day', 'deň na regeneráciu') }[P.ready] : null;
      cards.push('<div class="cl-card dk cl-dc"><p class="cl-eb">TRAIN · Glute Architecture</p><h3 style="color:var(--on-dark)">' + (P.open ? L('Continue where you stopped', 'Pokračuj, kde si skončila') : nx ? L('Your next workout', 'Tvoj ďalší tréning') : L('Program complete', 'Program máš dokončený')) + '</h3>' +
        '<p class="muted">' + (nx ? esc(label) + ' · ' : '') + P.done + ' ' + L('of', 'z') + ' ' + P.planned + ' ' + L('workouts done', 'tréningov hotových') + '</p>' + weekGoal(P, pr) +
        '<div class="cl-progress"><svg class="ring" viewBox="0 0 76 76" role="progressbar" aria-valuemin="0" aria-valuemax="' + P.planned + '" aria-valuenow="' + P.done + '" aria-label="' + L('Program progress', 'Postup v programe') + '" style="--p:' + (P.done / P.planned).toFixed(3) + '"><circle class="rt" cx="38" cy="38" r="32"/><circle class="rp" cx="38" cy="38" r="32"/></svg><div class="cl-progress-t"><b data-count="' + P.done + '">' + P.done + '</b><span>/ ' + P.planned + ' ' + L('workouts', 'tréningov') + '</span></div></div>' +
        '<div class="cl-btns">' + (P.open ? '<button class="cl-btn ch sm" data-dresume="' + esc(P.open.id) + '">' + L('Continue', 'Pokračovať') + ' →</button>' : nx ? '<button class="cl-btn ch sm" data-next="' + nx.week + nx.day + '">' + L('Start', 'Začať') + ' →</button>' : '<button class="cl-btn ch sm" data-go="report">' + L('My report', 'Môj report') + '</button>') +
        (ready ? '<span class="cl-pill">' + L('Today: ', 'Dnes: ') + esc(ready) + '</span>' : '<button class="cl-btn gh sm" data-go="ready">' + L('Readiness check', 'Kontrola pripravenosti') + '</button>') + '</div></div>');
    }
    if (N) {
      var nl = lib('nutrition-concierge'), url = nl && ((nl.urls && nl.urls[EN ? 'en' : 'sk']) || nl.url), live = nl && (!nl.until || nl.until > Date.now()), t = N.targets;
      cards.push('<div class="cl-card cl-dc"><p class="cl-eb">NOURISH · Nutrition Concierge</p><h3>' + L('Your nutrition', 'Tvoja výživa') + '</h3>' +
        (!t ? '<p class="muted">' + L('Set your targets once and the concierge plans your day around them.', 'Raz si nastav ciele a asistentka ti podľa nich naplánuje deň.') + '</p>'
          : pr.hideNums ? '<p class="muted">' + L('Your targets are set. Numbers are hidden, as you asked.', 'Ciele máš nastavené. Čísla sú skryté, ako si chcela.') + '</p>'
          : '<dl class="cl-macros"><div><dt>kcal</dt><dd data-count="' + t.kcal + '">' + t.kcal + '</dd></div><div><dt>' + L('Protein', 'Bielkoviny') + '</dt><dd data-count="' + t.p + '" data-suf=" g">' + t.p + ' g</dd></div><div><dt>' + L('Carbs', 'Sacharidy') + '</dt><dd data-count="' + t.c + '" data-suf=" g">' + t.c + ' g</dd></div><div><dt>' + L('Fat', 'Tuky') + '</dt><dd data-count="' + t.f + '" data-suf=" g">' + t.f + ' g</dd></div></dl>') +
        (url ? '<div class="cl-btns"><a class="cl-btn sm" href="' + esc(url) + '">' + (live ? (t ? L('Plan my day', 'Naplánovať deň') : L('Set targets', 'Nastaviť ciele')) : L('Renew', 'Obnoviť')) + ' →</a></div>' : '') + '</div>');
    }
    cards.push(trackCard());
    cards.push('<p class="cl-dset"><button class="cl-link" data-go="dash-settings">' + L('MY NIA settings: tracking, hidden numbers', 'Nastavenia MY NIA: sledovanie, skrytie čísel') + '</button></p>');
    el.innerHTML = cards.join('');
    if (!DASH_ANIM) { DASH_ANIM = true; if (window.NIA_COUNT) window.NIA_COUNT(el); }
    requestAnimationFrame(function () { el.querySelectorAll('.ring').forEach(function (r) { r.classList.add('on'); }); });
  }
  /* YOUR DAILY BRIEFING — sentences from the server's structured, data-based briefing */
  function briefCard() {
    var B = DASH.brief || {}, hr = new Date().getHours(), pr = DASH.prefs, hide = pr.hideNums, adj = DASH.adjust, lines = [];
    var tr = B.train, fd = B.food, wk = function (t) { return L('workout ', 'tréning ') + t.day + (t.week ? ' · ' + L('week ', 'týždeň ') + t.week : ''); };
    var T = {
      train: function (t) { return L('Today is for ' + wk(t) + '. Take your time and keep good technique.', 'Dnes je na rade ' + wk(t) + '. Bez zhonu a s dobrou technikou.'); },
      continue: function (t) { return L('Finish the ' + wk(t) + ' you started; your sets are saved.', 'Dokonči rozrobený ' + wk(t) + ', série máš uložené.'); },
      light: function (t) { return L(wk(t) + ', lighter: lower the weight so you keep 3–4 reps in reserve.', wk(t).charAt(0).toUpperCase() + wk(t).slice(1) + ' v ľahšej verzii: uber z váhy, nech ti ostanú 3 – 4 opakovania v zálohe.'); },
      continue_light: function (t) { return L('Finish ' + wk(t) + ' gently, lighter than planned.', 'Dokonči ' + wk(t) + ' zľahka, s menšou váhou ako v pláne.'); },
      recover: function () { return L('Recovery day: a walk, gentle mobility and good food count as training too.', 'Deň na regeneráciu: prechádzka, jemná mobilita a dobré jedlo sú tiež tréning.'); },
      rest_chosen: function () { return L('A rest day, as you chose. Enjoy it without guilt.', 'Deň oddychu, ako si si zvolila. Užívaj si ho bez výčitiek.'); },
      done_today: function () { return L('Today’s workout is done. Now food, water and rest.', 'Dnešný tréning máš za sebou. Teraz jedlo, voda a oddych.'); },
      goal_met: function () { return L('Your weekly goal is met. Any movement you enjoy is enough today.', 'Týždenný cieľ máš splnený. Dnes stačí pohyb, ktorý ti robí radosť.'); },
      program_done: function () { return L('You finished the whole program. Your report is waiting.', 'Celý program máš dokončený. Čaká ťa tvoj report.'); },
      move: function () { return L('Move in a way that feels good today: a walk counts.', 'Dnes sa hýb tak, ako ti je dobre: aj prechádzka sa počíta.'); }
    };
    if (tr && T[tr.code]) lines.push(['TRAIN', T[tr.code](tr)]);
    if (fd && fd.code === 'plan_old') lines.push(['NOURISH', hide ? L('Today’s menu was made for your previous targets. Recalculate it in the Nutrition Concierge.', 'Dnešné menu je zostavené na tvoje predchádzajúce ciele. Prepočítaj ho v Nutrition Concierge.') : L('Today’s menu was made for your previous target (' + fmtN(fd.was) + ' kcal). Your target is now ' + fmtN(fd.now) + ' kcal and ' + fd.p + ' g protein, so recalculate the menu.', 'Dnešné menu je zostavené na tvoj predchádzajúci cieľ (' + fmtN(fd.was) + ' kcal). Teraz máš cieľ ' + fmtN(fd.now) + ' kcal a ' + fd.p + ' g bielkovín, tak si menu prepočítaj.')]);
    else if (fd) lines.push(['NOURISH', fd.code === 'plan_ready' ? (hide ? L('Your menu for today is ready (' + fd.meals + ' meals).', 'Menu na dnes máš pripravené (' + fd.meals + ' jedál).') : L('Your menu is ready: ' + fd.meals + ' meals, about ' + fmtN(fd.kcal) + ' kcal and ' + fd.p + ' g protein.', 'Menu na dnes máš pripravené: ' + fd.meals + ' jedál, približne ' + fmtN(fd.kcal) + ' kcal a ' + fd.p + ' g bielkovín.'))
      : fd.code === 'plan_needed' ? (hide ? L('Plan today’s meals with NIA.', 'Naplánuj si dnešné jedlá s NIA.') : L('Plan today’s meals; aim for about ' + fd.p + ' g of protein.', 'Naplánuj si dnešné jedlá; cieľ bielkovín je približne ' + fd.p + ' g.')) : L('Set your nutrition targets once and NIA plans your days.', 'Raz si nastav výživové ciele a NIA ti bude plánovať dni.')]);
    (B.care || []).forEach(function (c) {
      if (c.code === 'sleep_short') lines.push(['RESET', L('You logged ' + String(c.v) + ' h of sleep. An earlier night tonight would help.', 'Zaznamenala si ' + String(c.v).replace('.', ',') + ' h spánku. Dnes skôr do postele.')]);
      if (c.code === 'mood_low') lines.push(['RESET', L('A heavier day. Be kind to yourself; a short walk or a few slow breaths can help.', 'Ťažší deň. Buď k sebe láskavá; pomôže krátka prechádzka alebo pár pomalých nádychov.')]);
    });
    if (hr >= 18) lines.push(['EVENING', L('Evening: a glass of water, a short stretch and screens away 30 minutes before sleep.', 'Večer: pohár vody, krátky strečing a 30 minút pred spánkom bez obrazovky.')]);
    var WHY = { ready: function (w) { return L('readiness check: ', 'kontrola pripravenosti: ') + ({ ready: L('ready', 'pripravená'), adjust: L('lighter day', 'ľahší deň'), recovery: L('recovery', 'regenerácia') })[w.v]; }, last: function (w) { return w.v === 0 ? L('trained today', 'tréning dnes') : L('last workout ', 'posledný tréning pred ') + w.v + L(' days ago', ' dňami'); }, week: function (w) { return w.v + ' / ' + w.goal + L(' this week', ' tento týždeň'); }, adjust: function (w) { return L('your choice: ', 'tvoja voľba: ') + ({ light: L('lighter day', 'ľahší deň'), rest: L('rest', 'oddych'), more: L('more energy', 'viac energie') })[w.v]; }, sleep: function (w) { return L('sleep ', 'spánok ') + String(w.v).replace('.', EN ? '.' : ',') + ' h'; }, mood: function () { return L('mood logged', 'zapísaná nálada'); }, water: function (w) { return L('water ', 'voda ') + w.v; } };
    var why = (B.why || []).map(function (w) { return WHY[w.code] ? WHY[w.code](w) : ''; }).filter(Boolean);
    var opt = function (m, l) { return '<button type="button" class="cl-chip" data-adj="' + m + '" aria-pressed="' + (adj === m) + '">' + l + '</button>'; };
    return '<section class="cl-brief"><p class="cl-eb">' + L('Your daily briefing', 'Your daily briefing · tvoj deň') + '</p>' +
      '<ul class="cl-brief-l">' + lines.map(function (x) { return '<li><span>' + x[0] + '</span><p>' + esc(x[1]) + '</p></li>'; }).join('') + '</ul>' +
      (why.length ? '<p class="cl-brief-why">' + L('Based on: ', 'Na základe: ') + esc(why.join(' · ')) + '</p>' : '') +
      (DASH.program ? '<div class="cl-brief-adj" role="group" aria-label="' + L('Adjust today', 'Upraviť dnešok') + '"><span>' + L('Adjust today:', 'Upraviť dnešok:') + '</span>' + opt('light', L('Lighter day', 'Ľahší deň')) + opt('rest', L('Rest day', 'Oddych')) + opt('more', L('More energy', 'Viac energie')) + '</div>' : '') +
      '<p class="cl-brief-note">' + L('Suggestions from your own entries, not medical advice.', 'Návrhy z tvojich vlastných záznamov, nie zdravotná rada.') + '</p></section>';
  }
  function weekGoal(P, pr) {
    var g = pr.weekGoal || 3, n = Math.min(P.week7, 7), dots = '';
    for (var i = 0; i < Math.max(g, n); i++) dots += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    return '<div class="cl-goal"><span>' + L('Weekly goal', 'Týždenný cieľ') + ': ' + Math.min(n, g) + ' ' + L('of', 'z') + ' ' + g + ' ' + L('workouts in the last 7 days', 'tréningov za posledných 7 dní') + '</span><div class="cl-goal-d" aria-hidden="true">' + dots + '</div></div>';
  }
  function focus() {
    var P = DASH.program, N = DASH.nutrition, g = (DASH.prefs.weekGoal || 3);
    if (P && P.ready === 'recovery') return L('Recovery today: a walk, gentle mobility and an early night count too.', 'Dnes regenerácia: prechádzka, jemná mobilita a skorší spánok sa tiež počítajú.');
    if (P && P.open) return L('Finish workout ' + P.open.day + ' you started. Your sets are saved.', 'Dokonči rozrobený tréning ' + P.open.day + '. Tvoje série sú uložené.');
    if (P && P.next && P.week7 < g) return L('Workout ' + P.next.day + ' is next. Start when it suits your day.', 'Na rade je tréning ' + P.next.day + '. Začni, keď sa ti to hodí.');
    if (P && P.week7 >= g) return L('You reached your weekly goal. Today any movement you enjoy is enough.', 'Týždenný cieľ máš splnený. Dnes stačí pohyb, ktorý ti robí dobre.');
    if (N && N.targets) return L('Plan today\'s meals and the shopping list follows.', 'Naplánuj si dnešné jedlá, nákupný zoznam sa vytvorí sám.');
    return L('Pick one small thing for today: a workout, a meal plan or a walk.', 'Vyber si dnes jednu malú vec: tréning, jedálniček alebo prechádzku.');
  }
  function trackCard() {
    var pr = DASH.prefs;
    if (!pr.track) return '<div class="cl-card cl-dc"><p class="cl-eb">' + L('Optional', 'Voliteľné') + '</p><h3>' + L('Track your day', 'Sleduj svoj deň') + '</h3><p class="muted">' +
      L('Water, sleep, steps or mood, only what you choose. It stays in your account, you can download it and switching it off deletes it.', 'Voda, spánok, kroky alebo nálada, iba to, čo si vyberieš. Ostáva v tvojom účte, môžeš si to stiahnuť a vypnutím sa záznamy zmažú.') +
      '</p><div class="cl-btns"><button class="cl-btn gh sm" data-go="dash-settings">' + L('Turn on', 'Zapnúť') + '</button></div></div>';
    var log = todayLog(), rows = pr.trackers.map(function (k) {
      var T = TRK[k], v = log[k];
      if (k === 'weight') return '<div class="cl-trk"><span>' + L(T.en, T.sk) + '</span><div class="cl-step">' + (pr.hideNums && v != null ? '<small>' + L('saved', 'zapísané') + '</small>' : '') + '<input class="cl-num" type="text" inputmode="decimal" maxlength="5" data-wlog value="' + (v == null || pr.hideNums ? '' : String(v).replace('.', ',')) + '" placeholder="' + (pr.hideNums && v != null ? '•••' : '–') + '" aria-label="' + L('Body weight in kg', 'Hmotnosť v kg') + '"><small>kg</small></div></div>';
      if (k === 'mood') return '<div class="cl-trk"><span>' + L(T.en, T.sk) + '</span><div class="cl-moods" role="group" aria-label="' + L(T.en, T.sk) + '">' + MOODS.map(function (m, i) { return '<button data-log="mood" data-val="' + (i + 1) + '" aria-pressed="' + (v === i + 1) + '" aria-label="' + (i + 1) + ' / 5">' + m + '</button>'; }).join('') + '</div></div>';
      return '<div class="cl-trk"><span>' + L(T.en, T.sk) + '</span><div class="cl-step"><button data-log="' + k + '" data-d="-1" aria-label="' + L('Less', 'Menej') + '">−</button>' + (v == null ? '<b class="nil">0</b>' : '<b>' + String(v).replace('.', ',') + '</b>') + '<small>' + L(T.unitEn, T.unitSk) + '</small><button data-log="' + k + '" data-d="1" aria-label="' + L('More', 'Viac') + '">+</button></div></div>';
    }).join('');
    var week = (DASH.logs || []).map(function (l) { var any = pr.trackers.some(function (k) { return l[k] != null; }); return '<i class="' + (any ? 'on' : '') + '" title="' + esc(l.date) + '"></i>'; }).join('');
    return '<div class="cl-card cl-dc"><p class="cl-eb">' + L('Today', 'Dnes') + '</p><h3>' + L('Your day', 'Tvoj deň') + '</h3>' + (rows || '<p class="muted">' + L('Pick what to track in the settings.', 'V nastaveniach si vyber, čo chceš sledovať.') + '</p>') +
      '<div class="cl-week" aria-label="' + L('Days with a record in the last 7 days', 'Dni so záznamom za posledných 7 dní') + '">' + week + '</div><p class="muted" id="cl-trk-msg" style="min-height:1.2em;margin:6px 0 0"></p></div>';
  }
  var logT = null;
  function logStep(k, d, val, clear) {
    var log = todayLog(), T = TRK[k];
    if (clear) { delete log[k]; return saveLog(log, k); }
    var cur = log[k], lo = k === 'mood' ? 1 : 0, v;
    if (val != null) v = val;
    else if (cur == null) v = k === 'sleep' ? 7 : d > 0 ? T.step : 0;
    else v = Math.max(lo, Math.min(T.max, Math.round((cur + d * T.step) * 2) / 2));
    log[k] = v; if (!DASH.logs) DASH.logs = []; if (DASH.logs.indexOf(log) < 0) { DASH.logs = DASH.logs.filter(function (l) { return l.date !== log.date; }); DASH.logs.push(log); }
    var y = window.scrollY; dashRender(); window.scrollTo(0, y);
    saveLog(log);
  }
  function saveLog(log, cleared) {
    clearTimeout(logT);
    logT = setTimeout(function () {
      var values = {}; DASH.prefs.trackers.forEach(function (x) { if (log[x] != null) values[x] = log[x]; }); if (cleared) values[cleared] = null;
      api('POST', '', { action: 'log', date: log.date, values: values }).then(function () { var m = $('#cl-trk-msg'); if (m) m.textContent = L('Saved', 'Uložené'); },
        function () { var m = $('#cl-trk-msg'); if (m) m.textContent = L('Not saved, try again.', 'Neuložené, skús znova.'); });
    }, 600);
  }
  function settingsView() {
    var pr = (DASH && DASH.prefs) || { hideNums: false, track: false, trackers: ['water', 'sleep', 'mood'] };
    h(top(true) + '<p class="cl-eb">MY NIA</p><h1>' + L('Your <em>settings</em>', 'Tvoje <em>nastavenia</em>') + '</h1>' +
      '<form class="cl-card" id="cl-set"><h3>' + L('Numbers', 'Čísla') + '</h3><label class="cl-chk"><input type="checkbox" name="hideNums"' + (pr.hideNums ? ' checked' : '') + '> ' + L('Hide calories, macros and body weight on my overview', 'Skryť kalórie, makrá a hmotnosť v mojom prehľade') + '</label>' +
      '<h3 style="margin-top:20px">' + L('Weekly goal', 'Týždenný cieľ') + '</h3><label class="cl-chk">' + L('Workouts per week', 'Tréningov za týždeň') + ' <select name="weekGoal">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<option' + ((pr.weekGoal || 3) === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
      '<h3 style="margin-top:20px">' + L('Daily tracking', 'Denné sledovanie') + '</h3><label class="cl-chk"><input type="checkbox" name="track"' + (pr.track ? ' checked' : '') + '> ' + L('I agree that THE NIA CLUB stores what I log (water, sleep, steps, mood, body weight) in my account so I can see my week.', 'Súhlasím, aby THE NIA CLUB ukladal to, čo zaznamenám (voda, spánok, kroky, nálada, hmotnosť), v mojom účte, aby som videla svoj týždeň.') + '</label>' +
      '<fieldset class="cl-fs"><legend class="muted">' + L('What to track', 'Čo sledovať') + '</legend>' + ['water', 'sleep', 'steps', 'mood', 'weight'].map(function (k) { return '<label class="cl-chk"><input type="checkbox" name="trk" value="' + k + '"' + (pr.trackers.indexOf(k) >= 0 ? ' checked' : '') + '> ' + L(TRK[k].en, TRK[k].sk) + '</label>'; }).join('') + '</fieldset>' +
      '<p class="muted">' + L('Turning tracking off deletes everything you logged. This is not a medical tool.', 'Vypnutím sledovania sa zmaže všetko, čo si zaznamenala. Nie je to zdravotnícka pomôcka.') + '</p>' +
      '<div class="cl-btns"><button class="cl-btn" type="submit">' + L('Save', 'Uložiť') + '</button></div><p class="cl-msg" id="cl-set-msg"></p></form>');
    $('#cl-set').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, track = f.track.checked;
      if (pr.track && !track && !window.confirm(L('Turning tracking off deletes your logs. Continue?', 'Vypnutím sledovania sa zmažú tvoje záznamy. Pokračovať?'))) return;
      var trk = $$('input[name=trk]', f).filter(function (i) { return i.checked; }).map(function (i) { return i.value; });
      api('POST', '', { action: 'prefs', day: localDay(), weekGoal: Number(f.weekGoal.value), hideNums: f.hideNums.checked, track: track, trackers: trk }).then(function (d) { DASH = d; track && trackOn(); home(); },
        function () { var m = $('#cl-set-msg'); m.className = 'cl-msg err'; m.textContent = L('Not saved, try again.', 'Neuložené, skús znova.'); });
    });
  }
  function trackOn() { track('mynia_tracking_on'); }
  function startNext(code) {
    var go = function () { WEEK = Number(code.charAt(0)); ls.set('nia_club_week', String(WEEK)); openWorkout(code.charAt(1)); };
    return PROG && WORKOUTS ? go() : loadProgram().then(go);
  }

  function loadProgram() {
    if (PROG) return Promise.all([Promise.resolve(), refreshWorkouts()]);
    return Promise.all([api('GET', 'what=program&id=glute-architecture').then(function (r) { PROG = r.program; }), refreshWorkouts()]);
  }
  function refreshWorkouts() { return api('GET', 'what=workouts').then(function (r) { WORKOUTS = r.workouts || []; }); }

  var WEEK = Number(ls.get('nia_club_week')) || 1;
  // the workout she should open now: the one in progress (on this phone or saved), else the first one not done
  function openWo() {
    var dr = null; try { dr = JSON.parse(ls.get(DKEY()) || 'null'); } catch (e) {}
    var sv = WORKOUTS.filter(function (w) { return !w.done; }).sort(function (a, b) { return (b.savedAt || 0) - (a.savedAt || 0); })[0];
    if (dr && !dr.done && dr.day && Object.keys(dr.sets || {}).some(function (k) { return dr.sets[k].some(function (x) { return x.done || x.reps != null || x.kg != null; }); })) {
      var srv = dr.id && WORKOUTS.filter(function (w) { return w.id === dr.id; })[0];
      if (srv && srv.done) { ls.set(DKEY(), null); dr = null; } else if (!sv || !srv || (dr.localAt || 0) >= (srv.savedAt || 0)) return dr;
    }
    return sv || null;
  }
  function nextWo() {
    var done = {}; WORKOUTS.forEach(function (w) { if (w.done) done[w.week + w.day] = 1; });
    for (var wk = 1; wk <= PROG.weeks.length; wk++) for (var i = 0; i < PROG.days.length; i++) if (!done[wk + PROG.days[i].key]) return { week: wk, day: PROG.days[i].key };
    return null;
  }
  function goBtn(cls) {
    var o = openWo(), nx = nextWo();
    if (o) return '<button class="cl-btn ' + cls + '" data-wo-continue>' + L('Continue workout', 'Pokračovať v tréningu') + ' →</button><span class="cl-go-sub">' + L('Workout ', 'Tréning ') + esc(o.day) + ' · T' + o.week + '</span>';
    if (nx) return '<button class="cl-btn ' + cls + '" data-next="' + nx.week + nx.day + '">' + L('Start workout', 'Začať tréning') + ' →</button><span class="cl-go-sub">' + L('Workout ', 'Tréning ') + nx.day + ' · T' + nx.week + '</span>';
    return '<button class="cl-btn gh ' + cls + '" data-go="report">' + L('My report', 'Môj report') + '</button>';
  }
  function progCard() {
    var g = $('#cl-ga-go'); if (g) g.innerHTML = goBtn('');
    var c = $('#cl-prog'); if (!c) return;
    var wk = PROG.weeks[WEEK - 1];
    var doneSet = {}; WORKOUTS.forEach(function (w) { if (w.done) doneSet[w.week + w.day] = w; });
    var open = WORKOUTS.filter(function (w) { return !w.done; })[0];
    c.innerHTML = '<p class="cl-eb">Glute Architecture · ' + L('Interactive program', 'Interaktívny program') + '</p><h2 style="color:var(--on-dark)">' + 'Tvoj <em>tréning</em>' + '</h2>' +
      '<div class="cl-weeks" role="group" aria-label="Týždeň">' + PROG.weeks.map(function (w) { return '<button class="cl-wk" data-week="' + w.n + '" aria-pressed="' + (w.n === WEEK) + '">T' + w.n + ' · ' + esc(w.name) + '</button>'; }).join('') + '</div>' +
      '<p class="muted" style="margin:12px 0 0">RIR ' + esc(wk.rir) + (wk.rirMachine !== wk.rir ? ' (stroje ' + esc(wk.rirMachine) + ')' : '') + ' · ' + esc(wk.note) + '</p>' +
      '<div class="cl-tiles">' + PROG.days.map(function (d) {
        var dn = doneSet[WEEK + d.key];
        return '<button class="cl-tile' + (dn ? ' done' : '') + '" data-day="' + d.key + '"><b>' + d.key + '</b><span>' + esc(d.title) + '</span><small>' + (dn ? '✓ Hotovo ' + fmtDate(dn.doneAt) : esc(d.when)) + '</small></button>';
      }).join('') + '</div>' +
      '<div class="cl-btns cl-go" style="margin-top:14px">' + goBtn('ch') + '</div>' +
      '<div class="cl-btns" style="margin-top:14px"><button class="cl-btn ch" data-go="ready">Kontrola pripravenosti</button><button class="cl-btn gh" data-go="report">Môj report</button></div>';
  }

  /* ---------------------------------------------------------------- workout mode */
  var W = null, IDX = 0, saveT = null, REST = null;
  function lastSets(code, exceptId) {
    var best = null;
    WORKOUTS.forEach(function (w) { if (w.id === exceptId || !w.done || !w.sets[code]) return; var d = w.sets[code].filter(function (s) { return s.done; }); if (d.length && (!best || w.doneAt > best.at)) best = { at: w.doneAt, sets: d }; });
    return best;
  }
  // "Minule · 3. 12. · 60 kg × 10, 10, 8": the last finished workout with this exercise; a hint only, never saved as today's
  function prevText(prev, bw) {
    var d = new Date(prev.at), dt = d.getDate() + '. ' + (d.getMonth() + 1) + '.', parts = [], cur = null;
    prev.sets.forEach(function (x) {
      var k = x.kg == null || (bw && !x.kg) ? null : x.kg, r = x.reps == null ? '–' : x.reps;
      if (cur && cur.kg === k) cur.reps.push(r); else { cur = { kg: k, reps: [r] }; parts.push(cur); }
    });
    return L('Last time', 'Minule') + ' · ' + dt + ' · ' + parts.map(function (p) { return (p.kg == null ? (bw ? '' : '– kg × ') : fmtKg(p.kg) + ' kg × ') + p.reps.join(', ') + (p.kg == null && bw ? ' ' + L('reps', 'opak.') : ''); }).join(' · ');
  }
  function isBw(e) { return !!(e.progress && /bez záťaže/i.test(e.progress.equip || '')); }
  /* photo for a swapped exercise: its own photo when the book has one (code in brackets), otherwise the closest movement, marked as similar */
  var SWAP_PH = { 'Hip thrust na Smithovom stroji': 'L01', 'Stroj na hip thrust': 'L01', 'Hip thrust s gumou': 'L01',
    'Výpad vzad z vyvýšenia na Smithovom stroji': 'L02', 'RDL na Smithovom stroji': 'L03', 'RDL s jednoručkami': 'L06',
    'Unožovanie v sede s mini gumou': 'L04', 'Bulharský drep na Smithovom stroji': 'L05', 'Jednonohý RDL s oporou o stenu': 'L06',
    'RDL s jednoručkami (oboma nohami)': 'L06', 'Pull-through na kladke': 'L07', 'Unožovanie v ľahu na boku s mini gumou': 'L08',
    'B-postavenie na Smithovom stroji': 'L09', 'Výstup na lavičku podobnej výšky': 'L10', 'Stroj na zanožovanie': 'L11',
    'Zanožovanie v kľaku s mini gumou': 'L11', 'Glute bridge s mini gumou': 'L12' };
  function swapPhoto(e, sw, shown) {
    if (!sw || shown !== e) return { src: shown.photo, similar: false };
    var m = /\((L\d{2})\)\s*$/.exec(sw); if (m) return { src: '/assets/ga/' + m[1] + '.jpg', similar: false };
    var c = SWAP_PH[sw]; return c ? { src: '/assets/ga/' + c + '.jpg', similar: true } : { src: e.photo, similar: true };
  }
  function dayOf(key) { return PROG.days.filter(function (d) { return d.key === key; })[0]; }
  function newId() { var a = new Uint8Array(9); (window.crypto || window.msCrypto).getRandomValues(a); return btoa(String.fromCharCode.apply(null, a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function openWorkout(dayKey, existing) {
    if (existing) {
      var dr0 = null; try { dr0 = JSON.parse(ls.get(DKEY()) || 'null'); } catch (e) {}
      var same = dr0 && existing.id && dr0.id === existing.id;
      W = JSON.parse(JSON.stringify(same && (dr0.localAt || 0) >= (existing.savedAt || 0) ? dr0 : existing));
      if (same && dr0.idx != null) W.idx = dr0.idx;   // back on the exercise she was at
    } else {
      var draft = null; try { draft = JSON.parse(ls.get(DKEY()) || 'null'); } catch (e) {}
      if (draft && draft.day === dayKey && draft.week === WEEK && !draft.done) W = draft;
      else W = { id: newId(), day: dayKey, week: WEEK, sets: {}, swaps: {}, notes: {}, done: false, startedAt: Date.now() };
    }
    if (!W.id) W.id = newId();   // one id from the first tap: every save, and a double tap on Finish, lands on the same record
    var d = dayOf(W.day);
    d.exercises.forEach(function (e) {
      if (W.sets[e.code]) return;
      var n = e.sets[String(W.week)] || 1, prev = lastSets(e.code, W.id), arr = [];
      for (var i = 0; i < n; i++) { var p = prev && prev.sets[Math.min(i, prev.sets.length - 1)]; arr.push({ kg: null, reps: null, rir: null, done: false, ph: p ? { kg: p.kg, reps: p.reps } : null }); }
      W.sets[e.code] = arr;
    });
    IDX = W.idx != null ? W.idx : -1; ls.set('nia_club_inwo', '1'); track('club_workout_open', { day: W.day, week: W.week }); renderWorkout();
  }
  function persist(now, keep) {
    W.localAt = Date.now(); W.idx = IDX;
    ls.set(DKEY(), JSON.stringify(W));
    clearTimeout(saveT);
    var go = function () {
      var payload = JSON.parse(JSON.stringify(W)); delete payload.localAt; delete payload.idx; Object.keys(payload.sets).forEach(function (k) { payload.sets[k].forEach(function (s) { delete s.ph; }); });
      return api('POST', '', { action: 'workout', workout: payload }, keep).then(function (r) { W.id = r.workout.id; W.doneAt = r.workout.doneAt; ls.set(DKEY(), JSON.stringify(W)); var st = $('#cl-saved'); if (st) st.textContent = L('Saved', 'Uložené'); return r; },
        function (er) { var st = $('#cl-saved'); if (st) st.textContent = L('Saved in this phone, will sync', 'Uložené v telefóne, odošlem neskôr'); throw er; });
    };
    if (now) return go();
    saveT = setTimeout(function () { go().catch(function () {}); }, 800);
  }
  // locking the iPhone or closing the tab: keep the draft here and send it right away
  function flush() { if (W && !W.done && document.querySelector('.cl-sets, .cl-dots')) persist(true, true).catch(function () {}); }
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  function rxText(e) {
    var wk = PROG.weeks[W.week - 1], n = (W.sets[e.code] || []).length;
    return '<div class="cl-rx"><span><b>' + n + '×</b> ' + esc(e.reps) + ' opak.</span><span>RIR <b>' + esc(e.machine ? wk.rirMachine : wk.rir) + '</b></span><span>Pauza <b>' + (e.rest >= 60 ? String(Math.round(e.rest / 6) / 10).replace('.', ',') + ' min' : e.rest + ' s') + '</b></span></div>';
  }
  function renderWorkout(keep) {
    var d = dayOf(W.day), ex = d.exercises, wk = PROG.weeks[W.week - 1];
    var dots = '<div class="cl-dots" role="tablist"><button data-idx="-1" aria-current="' + (IDX === -1) + '" title="Rozcvička">R</button>' + ex.map(function (e, i) {
      var all = (W.sets[e.code] || []).every(function (s) { return s.done; });
      return '<button data-idx="' + i + '" aria-current="' + (IDX === i) + '" class="' + (all ? 'ok' : '') + '">' + (i + 1) + '</button>';
    }).join('') + '<button data-idx="' + ex.length + '" aria-current="' + (IDX === ex.length) + '" title="Koniec">✓</button></div>';
    var head = '<div class="cl-top cl-noprint"><button class="cl-back" data-go="home">← Knižnica</button><span class="muted" id="cl-saved"></span></div>' +
      '<p class="cl-eb">' + esc(d.when.split('·')[0]) + '· T' + W.week + ' ' + esc(wk.name) + '</p><h1>' + esc(d.title) + '</h1>' + dots;
    var body = '';
    if (IDX === -1) {
      body = '<div class="cl-card"><p class="cl-eb">Rozcvička · 8 minút</p><h2>Zahrej <em>zadok</em></h2><p class="muted">' + esc(d.why) + '</p><ol style="padding-left:20px;margin:14px 0">' +
        PROG.warmup.map(function (w) { return '<li style="margin:0 0 10px"><b>' + esc(w.name) + '</b> · ' + esc(w.dose) + '<br><span class="muted">' + esc(w.text) + '</span></li>'; }).join('') + '</ol>' +
        '<p class="cl-tech">' + esc(PROG.warmupTip) + '</p><div class="cl-nav"><span></span><button class="cl-btn" data-idx="0">Prvý cvik →</button></div></div>' +
        '<p class="muted">' + esc(PROG.safety) + '</p>';
    } else if (IDX < ex.length) {
      var e = ex[IDX], sw = W.swaps[e.code], prev = lastSets(e.code, W.id), tech = e.techniques && e.techniques[String(W.week)];
      var shown = sw && e.alternative && sw === e.alternative.name ? e.alternative : e;
      var ph = swapPhoto(e, sw, shown);
      body = '<article class="cl-card cl-ex"><div class="ph"><img src="' + esc(ph.src) + '" alt="' + esc(sw || shown.name) + '" loading="lazy">' + (ph.similar ? '<span class="cl-ph-note">' + L('Similar movement', 'Podobný pohyb') + '</span>' : '') + '</div><div class="bd">' +
        '<p class="cl-eb">Cvik ' + (IDX + 1) + ' z ' + ex.length + (sw ? ' · náhrada' : '') + '</p><h2>' + esc(sw || e.name) + '</h2>' + rxText(e) +
        (tech ? '<p class="cl-tech"><b>Technika tento týždeň:</b> ' + esc(tech) + '</p>' : '') +
        (prev ? '<p class="cl-prev">' + esc(prevText(prev, isBw(shown))) + '</p>' : '<p class="cl-prev first">' + L('First time with this exercise: write down what you do today.', 'Prvýkrát s týmto cvikom: zapíš si, čo dnes zvládneš.') + '</p>') +
        '<table class="cl-sets"><thead><tr><th></th><th>' + (isBw(shown) ? 'kg <small>' + L('optional', 'nepovinné') + '</small>' : 'kg') + '</th><th>Opak.</th><th>RIR</th><th class="ck"><span class="sr">Hotovo</span></th></tr></thead><tbody>' +
        W.sets[e.code].map(function (s, i) {
          return '<tr><td>' + (i + 1) + '</td><td><input inputmode="decimal" data-s="' + i + '" data-k="kg" value="' + (s.kg == null ? '' : fmtKg(s.kg)) + '" placeholder="' + (s.ph && s.ph.kg != null ? fmtKg(s.ph.kg) : isBw(shown) ? '–' : '') + '" aria-label="Séria ' + (i + 1) + ' kg"></td>' +
            '<td><input inputmode="numeric" data-s="' + i + '" data-k="reps" value="' + (s.reps == null ? '' : s.reps) + '" placeholder="' + (s.ph && s.ph.reps != null ? s.ph.reps : esc(e.reps.split('–')[0])) + '" aria-label="Séria ' + (i + 1) + ' opakovania"></td>' +
            '<td><input inputmode="numeric" data-s="' + i + '" data-k="rir" value="' + (s.rir == null ? '' : s.rir) + '" aria-label="Séria ' + (i + 1) + ' RIR"></td>' +
            '<td class="ck"><button class="cl-chk" data-done="' + i + '" aria-pressed="' + s.done + '" aria-label="Séria ' + (i + 1) + ' hotová">✓</button></td></tr>';
        }).join('') + '</tbody></table>' +
        '<div class="cl-btns"><button class="cl-btn gh sm" data-addset>+ séria</button>' + (e.swap || e.alternative ? '<button class="cl-btn gh sm" data-swapopen>Stroj obsadený? Náhrada</button>' : '') + '</div>' +
        '<div id="cl-swap" hidden></div>' +
        '<div class="cl-dna">' +
          dna('FEEL IT · Čo máš cítiť', '<p>' + esc(e.cue) + '</p>', true) +
          dna('FIX IT · Časté chyby', e.mistakes.length ? '<ul>' + e.mistakes.map(function (m) { return '<li><b>' + esc(m.mistake) + '</b><br><span class="muted">Spoznáš to: ' + esc(m.spot) + '</span><br>Oprava: ' + esc(m.fix) + '</li>'; }).join('') + '</ul>' : '<p class="muted">Pozri techniku v e-booku.</p>') +
          dna('PROGRESS IT · Kedy pridať', '<p>Keď všetky série zvládneš na hornej hranici opakovaní pri cieľovom RIR, nabudúce pridaj: <b>' + esc(e.progress.add) + '</b>.</p><p class="muted">' + esc(e.progress.else) + '</p>') +
          dna("NIA'S SECRET", '<p>' + esc(e.secret) + '</p>', false, 'sec') +
        '</div>' +
        '<label class="cl-f"><span>Poznámka k cviku</span><textarea class="cl-ta" data-note="' + esc(e.code) + '" maxlength="600" placeholder="Napr. ako sa to cítilo, nastavenie stroja…">' + esc(W.notes[e.code] || '') + '</textarea></label>' +
        '<div class="cl-nav"><button class="cl-btn gh" data-idx="' + (IDX - 1) + '">←</button><button class="cl-btn" data-idx="' + (IDX + 1) + '">' + (IDX + 1 < ex.length ? 'Ďalší cvik →' : 'Dokončiť →') + '</button></div></div></article>';
    } else {
      var tot = 0, dn = 0; ex.forEach(function (e) { (W.sets[e.code] || []).forEach(function (s) { tot++; if (s.done) dn++; }); });
      body = '<div class="cl-card"><p class="cl-eb">Koniec tréningu</p><h2>' + (W.done ? 'Tréning je <em>uložený</em>.' : 'Hotovo? <em>Ulož</em> tréning.') + '</h2><p class="muted">Odškrtnuté série: ' + dn + ' z ' + tot + '.</p>' +
        '<label class="cl-f"><span>Poznámka k tréningu</span><textarea class="cl-ta" data-note="_" maxlength="600" placeholder="Energia, spánok, čo išlo dobre…">' + esc(W.notes._ || '') + '</textarea></label>' +
        '<div class="cl-btns">' + (W.done ? '<button class="cl-btn" data-go="home">Späť do knižnice</button><button class="cl-btn gh" data-go="report">Môj report</button>' : '<button class="cl-btn" data-finish>' + L('Finish workout', 'Dokončiť tréning') + '</button>') + '</div></div>';
    }
    h(head + body, keep);
    if (W.id || W.done) { var st = $('#cl-saved'); if (st) st.textContent = 'Uložené'; }
  }
  function dna(t, inner, open, cls) { return '<details class="' + (cls || '') + '"' + (open ? ' open' : '') + '><summary>' + t + '</summary><div class="in">' + inner + '</div></details>'; }
  function curEx() { var d = dayOf(W.day); return IDX >= 0 && IDX < d.exercises.length ? d.exercises[IDX] : null; }
  function startRest(sec) {
    stopRest(); var end = Date.now() + sec * 1000, el = document.createElement('div');
    el.className = 'cl-timer'; el.setAttribute('role', 'timer');
    el.innerHTML = '<span>Pauza</span><b></b><button data-rest="+15">+15 s</button><button data-rest="stop">Preskočiť</button>';
    document.body.appendChild(el);
    var tick = function () { var s = Math.max(0, Math.round((end - Date.now()) / 1000)); $('b', el).textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (!s) { try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} $('span', el).textContent = 'Ďalšia séria'; clearInterval(REST.t); setTimeout(stopRest, 4000); } };
    REST = { el: el, t: setInterval(tick, 500), add: function (n) { end += n * 1000; tick(); } }; document.body.classList.add('cl-resting'); tick();
  }
  function stopRest() { document.body.classList.remove('cl-resting'); if (REST) { clearInterval(REST.t); REST.el.remove(); REST = null; } }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-rest]'); if (!b || !REST) return; if (b.getAttribute('data-rest') === 'stop') stopRest(); else REST.add(15); });

  /* ---------------------------------------------------------------- readiness */
  var RQ = [
    ['sleep', 'Ako si spala?', ['Veľmi zle', 'Zle', 'Okej', 'Dobre', 'Výborne']],
    ['energy', 'Koľko máš energie?', ['Žiadnu', 'Málo', 'Bežne', 'Dosť', 'Veľa']],
    ['soreness', 'Ako sú na tom svaly?', ['Veľmi stuhnuté', 'Stuhnuté', 'Trochu', 'Skoro nič', 'Úplne v pohode']],
    ['stress', 'Aký máš dnes stres?', ['Obrovský', 'Veľký', 'Stredný', 'Malý', 'Žiadny']],
    ['motivation', 'Ako sa ti chce trénovať?', ['Vôbec', 'Málo', 'Neutrálne', 'Chce', 'Veľmi']],
  ];
  function readyView() {
    var A = {};
    var html = top(true) + '<p class="cl-eb">Training Readiness Check</p><h1>Ako si na tom <em>dnes</em>?</h1><p class="lead">Päť rýchlych otázok pred tréningom. Výsledok ti povie, či ísť naplno, ubrať, alebo dať telu oddych.</p><div class="cl-card" id="cl-rq">' +
      RQ.map(function (q) { return '<div class="cl-q"><p>' + q[1] + '</p><div class="cl-scale" data-q="' + q[0] + '">' + q[2].map(function (l, i) { return '<button type="button" data-v="' + (i + 1) + '" aria-pressed="false"><b>' + (i + 1) + '</b>' + l + '</button>'; }).join('') + '</div></div>'; }).join('') +
      '<div class="cl-q"><p>Máš bolesť, ktorá nie je bežná svalová únava? (ostrá, v kĺbe, v chrbte, alebo mení pohyb)</p><div class="cl-yn" data-q="pain"><button type="button" data-v="0" aria-pressed="false">Nie</button><button type="button" data-v="1" aria-pressed="false">Áno</button></div></div>' +
      '<div class="cl-q"><p>Si chorá alebo máš teplotu?</p><div class="cl-yn" data-q="ill"><button type="button" data-v="0" aria-pressed="false">Nie</button><button type="button" data-v="1" aria-pressed="false">Áno</button></div></div>' +
      '<button class="cl-btn" id="cl-rgo" disabled>Vyhodnotiť</button></div>';
    h(html);
    $('#cl-rq').addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]'); if (!b) return; var g = b.parentNode, k = g.getAttribute('data-q');
      $$('[data-v]', g).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); A[k] = Number(b.getAttribute('data-v'));
      $('#cl-rgo').disabled = !(RQ.every(function (q) { return A[q[0]]; }) && A.pain != null && A.ill != null);
    });
    $('#cl-rgo').addEventListener('click', function () {
      this.disabled = true;
      api('POST', '', { action: 'readiness', answers: { sleep: A.sleep, energy: A.energy, soreness: A.soreness, stress: A.stress, motivation: A.motivation, pain: !!A.pain, ill: !!A.ill } }).then(function (r) { track('club_readiness', { result: r.check.result }); readyResult(r.check); }, function () { $('#cl-rgo').disabled = false; });
    });
  }
  function readyResult(c) {
    var R = {
      ready: ['READY TO TRAIN', 'Choď <em>do toho</em>.', ['Trénuj podľa plánu a týždňa, v ktorom si.', 'Drž cieľové RIR, nie viac. Aj dobrý deň nie je dôvod ísť do zlyhania všade.']],
      adjust: ['ADJUST INTENSITY', 'Trénuj, ale <em>uber</em>.', ['Pri každom cviku urob o jednu pracovnú sériu menej.', 'Nechaj si o 1 až 2 opakovania viac v zásobe (RIR +1 až 2).', 'Ak sa po rozcvičke cítiš lepšie, pokojne pokračuj podľa plánu.']],
      recovery: ['CONSIDER RECOVERY', 'Dnes daj telu <em>oddych</em>.', ['Namiesto tréningu skús prechádzku alebo ľahké uvoľnenie.', 'Tréning presuň na zajtra alebo pozajtra, týždeň sa dá posunúť.']],
    }[c.result];
    var extra = c.pain ? '<p style="margin-top:12px"><b>Bolesť nie je únava.</b> Netrénuj cez bolesť. Ak neprejde alebo sa vracia, choď k lekárovi alebo fyzioterapeutovi. Nedokážem posúdiť, čo ju spôsobuje.</p>'
      : c.ill ? '<p style="margin-top:12px"><b>Keď si chorá, telo potrebuje energiu na uzdravenie.</b> Vráť sa k tréningu, keď sa budeš cítiť dobre.</p>' : '';
    h(top(true) + '<div class="cl-res ' + c.result + '"><p class="cl-eb">Training Readiness · ' + esc(String(c.score).replace('.', ',')) + ' / 5</p><p style="font:600 13px/1 var(--body);letter-spacing:.16em">' + R[0] + '</p><h2>' + R[1] + '</h2><ul>' + R[2].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' + extra + '</div>' +
      '<p class="muted">Kontrola pripravenosti je pomôcka podľa toho, ako sa cítiš. Nie je to zdravotné vyšetrenie ani diagnóza.</p><div class="cl-btns"><button class="cl-btn" data-go="home">Späť na tréningy</button></div>');
  }

  /* ---------------------------------------------------------------- report */
  function reportView() {
    h(top(true) + '<p class="muted">Načítavam…</p>');
    Promise.all([PROG ? 0 : api('GET', 'what=program&id=glute-architecture').then(function (r) { PROG = r.program; }), api('GET', 'what=report')]).then(function (x) {
      var r = x[1].report, max = Math.max(3, r.perWeek[1], r.perWeek[2], r.perWeek[3], r.perWeek[4]);
      var html = top(true) + '<p class="cl-eb">Your Glute Report · Glute Architecture</p><h1>Tvoj <em>report</em>' + (x[1].name ? ', ' + esc(x[1].name) : '') + '</h1>' +
        '<p class="lead">Všetko tu pochádza z tréningov, ktoré si si zapísala. Nič neodhadujem a nič nedomýšľam.</p>' +
        '<div class="cl-stats"><div class="cl-stat"><b>' + r.workouts + '<small style="font-size:16px;color:var(--ink-soft)"> / ' + r.planned + '</small></b><span>dokončených tréningov</span></div><div class="cl-stat"><b>' + r.setsDone + '</b><span>odškrtnutých sérií</span></div><div class="cl-stat"><b>' + r.checks + '</b><span>kontrol pripravenosti</span></div></div>' +
        '<div class="cl-card"><h3>Tréningy po týždňoch</h3><div class="cl-bars" aria-hidden="true">' + [1, 2, 3, 4].map(function (w) { return '<div><i style="height:' + Math.round(r.perWeek[w] / max * 100) + '%"></i></div>'; }).join('') + '</div><div class="cl-bars-l">' + [1, 2, 3, 4].map(function (w) { return '<span>T' + w + ' · ' + r.perWeek[w] + '/3</span>'; }).join('') + '</div></div>';
      if (r.exercises.length) {
        html += '<div class="cl-card"><h3>Tvoje váhy</h3><p class="muted">Najlepšia séria = najvyššia váha, pri rovnakej váhe viac opakovaní.</p><div class="cl-tblw"><table class="cl-tbl"><thead><tr><th>Cvik</th><th>Prvý zápis</th><th>Najlepšia séria</th><th>Tréningy</th><th>Ø RIR</th></tr></thead><tbody>' +
          r.exercises.map(function (e) { var f = function (s) { return s ? fmtKg(s.kg) + ' kg × ' + s.reps : '–'; }; return '<tr><td>' + esc(e.name) + '</td><td>' + f(e.first) + '</td><td><b>' + f(e.top) + '</b></td><td>' + e.sessions + '</td><td>' + (e.rir == null ? '–' : String(e.rir).replace('.', ',')) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
      } else html += '<div class="cl-card"><p>Zatiaľ tu nie sú žiadne dokončené tréningy. Po prvom uloženom tréningu sa tu ukážu tvoje váhy.</p></div>';
      var rc = r.readiness;
      if (r.checks) html += '<div class="cl-card"><h3>Pripravenosť</h3><p>Ready to train: <b>' + (rc.ready || 0) + '×</b> · Adjust intensity: <b>' + (rc.adjust || 0) + '×</b> · Consider recovery: <b>' + (rc.recovery || 0) + '×</b></p></div>';
      if (r.notes && r.notes.length) html += '<div class="cl-card"><h3>Tvoje poznámky</h3>' + r.notes.slice(-10).reverse().map(function (n) { return '<p style="margin:0 0 10px"><span class="muted">' + fmtDate(n.at) + ' · ' + esc(n.day) + ' T' + n.week + (n.name ? ' · ' + esc(n.name) : '') + '</span><br>' + esc(n.text) + '</p>'; }).join('') + '</div>';
      html += '<div class="cl-card"><h3>Čo ďalej</h3><ul style="padding-left:18px;margin:0">' + PROG.next.map(function (n) { return '<li style="margin:0 0 8px"><b>' + esc(n.name) + '</b> · ' + esc(n.when) + '<br><span class="muted">' + esc(n.how) + '</span></li>'; }).join('') + '</ul></div>' +
        '<div class="cl-btns cl-noprint"><button class="cl-btn gh" data-go="print">Uložiť ako PDF / tlačiť</button></div>';
      h(html); track('club_report');
    }, function () { h(top(true) + '<p class="cl-msg err">Report sa nepodarilo načítať.</p>'); });
  }

  /* ---------------------------------------------------------------- events */
  function setVal(inp) {
    var e = curEx(); if (!e) return; var s = W.sets[e.code][Number(inp.getAttribute('data-s'))], k = inp.getAttribute('data-k');
    var v = inp.value.replace(',', '.').trim(), n = v === '' ? null : Number(v);
    s[k] = n == null || !isFinite(n) || n < 0 ? null : n; persist();
  }
  root.addEventListener('change', function (e) {
    var t = e.target; if (!t.matches || !t.matches('[data-wlog]')) return;
    var v = t.value === '' ? null : Number(String(t.value).replace(',', '.'));
    if (v != null && !(v >= 30 && v <= 250)) { var m = $('#cl-trk-msg'); if (m) m.textContent = L('Enter a weight between 30 and 250 kg.', 'Zadaj hmotnosť od 30 do 250 kg.'); return; }
    logStep('weight', 0, v == null ? null : Math.round(v * 10) / 10, v == null);
  });
  root.addEventListener('input', function (e) {
    var t = e.target;
    if (t.matches('[data-k]')) setVal(t);
    else if (t.matches('[data-note]')) { W.notes[t.getAttribute('data-note')] = t.value.slice(0, 600); persist(); }
  });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button,[data-go]'); if (!b) return;
    var go = b.getAttribute('data-go');
    if (go === 'home') { stopRest(); if (W && !W.done) persist(true).catch(function () {}); W = null; ls.set('nia_club_inwo', null); return home(); }
    if (go === 'logout') { api('POST', '', { action: 'logout' }).catch(function () {}); TOKEN = null; ls.set('nia_club_t', null); ls.set(DKEY(), null); ME = null; PROG = null; return loginView(); }
    if (go === 'ready') return readyView();
    if (go === 'dash-settings') return settingsView();
    if (b.hasAttribute('data-adj')) { var m = b.getAttribute('data-adj'); return api('POST', '', { action: 'brief-adjust', day: localDay(), mode: DASH.adjust === m ? null : m }).then(function (d) { DASH = d; var y = window.scrollY; dashRender(); window.scrollTo(0, y); }, function () {}); }
    if (b.hasAttribute('data-log')) { var lk = b.getAttribute('data-log'); return logStep(lk, Number(b.getAttribute('data-d') || 0), b.hasAttribute('data-val') ? Number(b.getAttribute('data-val')) : null); }
    if (b.hasAttribute('data-next')) return startNext(b.getAttribute('data-next'));
    if (b.hasAttribute('data-dresume')) return (PROG && WORKOUTS ? Promise.resolve() : loadProgram()).then(function () { var o = openWo(); if (o) { WEEK = o.week; openWorkout(o.day, o); } });
    if (go === 'report') { stopRest(); return reportView(); }
    if (go === 'print') return window.print();
    if (go === 'export') {
      if (DEMO) return alertMsg(b, 'V náhľade sa údaje nesťahujú.');
      return fetch(CFG.api + '?what=export', { headers: { authorization: 'Bearer ' + TOKEN } }).then(function (r) { return r.blob(); }).then(function (bl) { var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'theniaclub-moje-data.json'; document.body.appendChild(a); a.click(); a.remove(); });
    }
    if (go === 'delete') {
      var word = EN ? 'DELETE' : 'ZMAZAT';
      var typed = window.prompt(L('This deletes your account and training data for good. Type ' + word + ' to confirm.', 'Týmto natrvalo zmažeš účet aj tréningové údaje. Na potvrdenie napíš ' + word + '.'));
      if (typed !== word) return;
      return api('POST', '', { action: 'delete', confirm: word }).then(function () { TOKEN = null; ls.set('nia_club_t', null); ls.set(DKEY(), null); h('<div class="cl-card"><h2>' + L('Your account is deleted.', 'Tvoj účet je zmazaný.') + '</h2></div>'); });
    }
    if (b.hasAttribute('data-dl')) {
      b.disabled = true;
      return api('POST', '', { action: 'download', product: b.getAttribute('data-dl'), file: b.getAttribute('data-file') }).then(function (r) { b.disabled = false; track('club_download'); location.href = r.url; },
        function (er) { b.disabled = false; alertMsg(b, er.code === 'demo' ? 'V náhľade sa PDF nesťahuje.' : L('Download failed, try again.', 'Stiahnutie zlyhalo, skús znova.')); });
    }
    if (b.hasAttribute('data-week')) { WEEK = Number(b.getAttribute('data-week')); ls.set('nia_club_week', String(WEEK)); return progCard(); }
    if (b.hasAttribute('data-day')) return openWorkout(b.getAttribute('data-day'));
    if (b.hasAttribute('data-wo-continue')) { var o = openWo(); if (!o) return progCard(); WEEK = o.week; return openWorkout(o.day, o); }
    if (b.hasAttribute('data-resume')) { var id = b.getAttribute('data-resume'); return openWorkout(null, WORKOUTS.filter(function (w) { return w.id === id; })[0]); }
    if (!W) return;
    if (b.hasAttribute('data-idx')) { var d = dayOf(W.day); IDX = Math.max(-1, Math.min(d.exercises.length, Number(b.getAttribute('data-idx')))); W.idx = IDX; if (!W.done) ls.set(DKEY(), JSON.stringify(W)); return renderWorkout(); }
    var ex = curEx();
    if (b.hasAttribute('data-done') && ex) {
      var si = Number(b.getAttribute('data-done')), s = W.sets[ex.code][si], bw = isBw(W.swaps[ex.code] && ex.alternative && W.swaps[ex.code] === ex.alternative.name ? ex.alternative : ex);
      if (!s.done && (s.reps == null || (!bw && s.kg == null))) {
        var miss = $('.cl-sets [data-s="' + si + '"][data-k="' + (!bw && s.kg == null ? 'kg' : 'reps') + '"]'); if (miss) { miss.focus(); miss.setAttribute('aria-invalid', 'true'); }
        alertMsg(b.closest('table'), !bw && s.kg == null ? L('Enter the weight you used.', 'Zapíš váhu, ktorú si použila.') : L('Enter how many reps you did.', 'Zapíš, koľko opakovaní si spravila.'));
        return;
      }
      s.done = !s.done; persist(); renderWorkout(true);
      var last = W.sets[ex.code].every(function (x) { return x.done; });
      if (s.done && !last) { startRest(ex.rest); var nx = $('.cl-sets [data-s="' + (si + 1) + '"][data-k="' + (bw ? 'reps' : 'kg') + '"]'); if (nx) { nx.focus({ preventScroll: true }); nx.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
      return;
    }
    if (b.hasAttribute('data-addset') && ex) { if (W.sets[ex.code].length < 8) W.sets[ex.code].push({ kg: null, reps: null, rir: null, done: false }); persist(); return renderWorkout(true); }
    if (b.hasAttribute('data-swapopen') && ex) {
      var box = $('#cl-swap'); box.hidden = !box.hidden; if (box.hidden) return;
      var opts = []; if (ex.alternative) opts.push(ex.alternative.name); if (ex.swap) opts = opts.concat(ex.swap.options);
      box.innerHTML = '<div class="cl-card" style="margin:12px 0;background:var(--ivory)"><p class="muted">' + (ex.swap ? 'Zachová: ' + esc(ex.swap.keeps) : '') + '</p><div class="cl-btns">' +
        opts.map(function (o) { return '<button class="cl-btn gh sm" data-swap="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + (W.swaps[ex.code] ? '<button class="cl-btn sm" data-swap="">Pôvodný cvik</button>' : '') + '</div></div>';
      return;
    }
    if (b.hasAttribute('data-swap') && ex) { var v = b.getAttribute('data-swap'); if (v) W.swaps[ex.code] = v; else delete W.swaps[ex.code]; persist(); return renderWorkout(); }
    if (b.hasAttribute('data-finish')) {
      if (W.finishing) return;
      W.finishing = true; W.done = true; b.disabled = true; b.textContent = L('Saving…', 'Ukladám…'); stopRest();
      persist(true).then(function () { W.finishing = false; ls.set(DKEY(), null); ls.set('nia_club_inwo', null); return refreshWorkouts(); }).then(function () { track('club_workout_done', { day: W.day, week: W.week }); renderWorkout(); },
        function () { W.finishing = false; W.done = false; ls.set(DKEY(), JSON.stringify(W)); renderWorkout(); alertMsg($('.cl-card .cl-btns') || b, L('Not saved yet. Your sets are safe in this phone, try again.', 'Zatiaľ neuložené. Série máš v telefóne, skús to znova.')); });
    }
  });
  function alertMsg(el, t) { var p = document.createElement('p'); p.className = 'cl-msg err'; p.textContent = t; el.parentNode.appendChild(p); setTimeout(function () { p.remove(); }, 3500); }

  start();
})();
