/* THE CHRISTMAS CLUB — advent calendar (24 gifts, 1–24 Dec, unlocked by the server clock).
   Also used by /admin/christmas/ for previews: window.XCRender(blocks, lang) renders a gift's content. */
(function () {
  'use strict';
  var d = document, w = window;
  var CFG = w.XC || {};
  var LANG = CFG.lang === 'en' ? 'en' : 'sk';
  var RM = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var TX = {
    sk: {
      join: 'Vstúpiť do klubu zadarmo', joinH: 'Vstúp do <em>The Christmas Club</em>', joinP: 'Registrácia je zadarmo. Tvoje otvorené darčeky si uložíme, aby si sa k nim mohla vrátiť na ktoromkoľvek zariadení.',
      name: 'Meno', email: 'E-mail', consent: 'Súhlasím so spracovaním mena a e-mailu na účely The Christmas Club podľa <a href="{p}">ochrany súkromia</a>.',
      news: 'Chcem dostávať novinky a ponuky od THE NIA CLUB (nepovinné).', go: 'Vstúpiť', haveAcc: 'Už som členka – prihlásiť sa', newAcc: 'Som tu prvýkrát – registrácia',
      login: 'Prihlásiť sa', loginP: 'Zadaj e-mail, s ktorým si sa registrovala.',
      errEmail: 'Skontroluj, prosím, e-mail.', errName: 'Napíš, prosím, svoje meno.', errConsent: 'Bez súhlasu ťa nemôžeme zaregistrovať.', errNF: 'Tento e-mail nepoznáme. Zaregistruj sa, prosím.', errRate: 'Príliš veľa pokusov. Skús to neskôr.', err: 'Niečo sa nepodarilo. Skús to, prosím, znova.',
      hi: 'Vitaj späť, {n}', progress: '{x}/24 darčekov odomknutých', next: 'Ďalší darček o', starts: 'Kalendár sa otvorí o', allOpen: 'Všetkých 24 darčekov je odomknutých. K darčekom sa môžeš vracať do {d}.', closed: 'The Christmas Club 2026 sa skončil. Ďakujeme, že si bola s nami. 🤍',
      h: 'hod', m: 'min', s: 'sek', dd: 'dní',
      gift: 'Darček', today: 'Dnes', locked: 'Uzamknuté – otvorí sa {d}. decembra', open: 'Otvoriť', opened: 'Otvorené',
      tapOpen: 'Ťukni a rozviaž mašľu', skip: 'Preskočiť animáciu', close: 'Zavrieť', share: 'Zdieľať do Stories', shareFile: 'Uložiť obrázok', shareTxt: 'Môj darček č. {n} z The Christmas Club 🤍',
      push: 'Pripomínať mi nové darčeky', pushOn: 'Pripomienky sú zapnuté', pushOff: 'Vypnúť pripomienky', pushNo: 'Tento prehliadač pripomienky nepodporuje.', pushIos: 'Na iPhone: ťukni na Zdieľať → Pridať na plochu, otvor web z plochy a zapni pripomienky tam.', pushDenied: 'Pripomienky sú v prehliadači zablokované. Povoľ ich v nastaveniach.', pushHint: 'Každé ráno ti pošleme jemné upozornenie, že je pripravený nový darček.',
      logout: 'Odhlásiť sa', forget: 'Vymazať moje údaje', forgetQ: 'Naozaj vymazať účet a otvorené darčeky?', yes: 'Áno, vymazať', no: 'Nie',
      grand: 'Veľký darček', quizScore: 'Správne odpovede: {x} z {n}', right: 'Správne!', wrong: 'Nie celkom.', copy: 'Skopírovať kód', copied: 'Skopírované ✓', valid: 'Platí do: {d}',
      time: 'Čas', serves: 'Porcie', ingr: 'Suroviny', steps: 'Postup', video: 'Pozrieť video', pdf: 'Stiahnuť PDF', ask: 'Spýtať sa ASK NIA',
      demo: 'Náhľad: simulovaný dátum {d}. Na živom webe sa darčeky odomykajú podľa skutočného času.',
      tag: '24 dní. 24 darčekov. Silnejšia ty.', from: 'theniaclub.com/sk/christmas',
    },
    en: {
      join: 'Join the club for free', joinH: 'Join <em>The Christmas Club</em>', joinP: 'Joining is free. We save the gifts you open so you can come back to them on any device.',
      name: 'Name', email: 'Email', consent: 'I agree to my name and email being processed for The Christmas Club as described in the <a href="{p}">privacy policy</a>.',
      news: 'I’d like news and offers from THE NIA CLUB (optional).', go: 'Join', haveAcc: 'Already a member – sign in', newAcc: 'First time here – join',
      login: 'Sign in', loginP: 'Enter the email you joined with.',
      errEmail: 'Please check your email.', errName: 'Please enter your name.', errConsent: 'We can’t register you without your consent.', errNF: 'We don’t know this email yet. Please join first.', errRate: 'Too many attempts. Please try later.', err: 'Something went wrong. Please try again.',
      hi: 'Welcome back, {n}', progress: '{x}/24 gifts unlocked', next: 'Next gift in', starts: 'The calendar opens in', allOpen: 'All 24 gifts are unlocked. You can come back to them until {d}.', closed: 'The Christmas Club 2026 has ended. Thank you for being with us. 🤍',
      h: 'hrs', m: 'min', s: 'sec', dd: 'days',
      gift: 'Gift', today: 'Today', locked: 'Locked – opens on {d} December', open: 'Open', opened: 'Opened',
      tapOpen: 'Tap to untie the ribbon', skip: 'Skip animation', close: 'Close', share: 'Share to Stories', shareFile: 'Save image', shareTxt: 'My gift no. {n} from The Christmas Club 🤍',
      push: 'Remind me about new gifts', pushOn: 'Reminders are on', pushOff: 'Turn reminders off', pushNo: 'This browser doesn’t support reminders.', pushIos: 'On iPhone: tap Share → Add to Home Screen, open the site from your home screen and turn on reminders there.', pushDenied: 'Reminders are blocked in your browser settings.', pushHint: 'Every morning we’ll send a gentle note that a new gift is waiting.',
      logout: 'Sign out', forget: 'Delete my data', forgetQ: 'Really delete your account and opened gifts?', yes: 'Yes, delete', no: 'No',
      grand: 'The Grand Gift', quizScore: 'Correct answers: {x} of {n}', right: 'Correct!', wrong: 'Not quite.', copy: 'Copy code', copied: 'Copied ✓', valid: 'Valid until: {d}',
      time: 'Time', serves: 'Serves', ingr: 'Ingredients', steps: 'Method', video: 'Watch the video', pdf: 'Download PDF', ask: 'Ask ASK NIA',
      demo: 'Preview: simulated date {d}. On the live site gifts unlock by the real time.',
      tag: '24 Days. 24 Gifts. One Stronger You.', from: 'theniaclub.com/christmas',
    },
  };
  var t = function (k, v) { var s = (TX[LANG] || TX.sk)[k] || k; if (v) for (var x in v) s = s.split('{' + x + '}').join(v[x]); return s; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(„])_(.+?)_(?=$|[\s.,!?;:)“])/g, '$1<i>$2</i>'); }
  var FILE = CFG.fileBase || '/api/xmas-file/';
  function safeUrl(u) { u = String(u || ''); if (/^\/(?!\/)/.test(u)) return (CFG.linkPrefix || '') + u; return /^https:\/\//i.test(u) ? u : ''; }
  function src(b) { return b.asset ? FILE + b.asset : safeUrl(b.url); }

  /* ---------------------------------------------------------------- content renderer */
  function md(text) {
    var out = '', list = null, para = [];
    function flushP() { if (para.length) { out += '<p>' + para.map(inline).join('<br>') + '</p>'; para = []; } }
    function flushL() { if (list) { out += '</' + list + '>'; list = null; } }
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var l = raw.trim(), m;
      if (!l) { flushP(); flushL(); return; }
      if ((m = /^#{2,3}\s+(.*)$/.exec(l))) { flushP(); flushL(); out += '<h3>' + inline(m[1]) + '</h3>'; return; }
      if ((m = /^- \[( |x)\]\s+(.*)$/i.exec(l))) { flushP(); if (list !== 'ul class="xc-check"') { flushL(); out += '<ul class="xc-check">'; list = 'ul'; list = 'ul class="xc-check"'; }
        out += '<li><label><input type="checkbox"' + (m[1] !== ' ' ? ' checked' : '') + '><span>' + inline(m[2]) + '</span></label></li>'; return; }
      if ((m = /^[-•]\s+(.*)$/.exec(l))) { flushP(); if (list !== 'ul') { flushL(); out += '<ul>'; list = 'ul'; } out += '<li>' + inline(m[1]) + '</li>'; return; }
      if ((m = /^\d+[.)]\s+(.*)$/.exec(l))) { flushP(); if (list !== 'ol') { flushL(); out += '<ol>'; list = 'ol'; } out += '<li>' + inline(m[1]) + '</li>'; return; }
      flushL(); para.push(l);
    });
    flushP(); flushL();
    return out.replace(/<\/ul class="xc-check">/g, '</ul>');
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function videoEmbed(u) {
    var m;
    if ((m = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/.exec(u))) return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0&playsinline=1';
    if ((m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u))) return 'https://player.vimeo.com/video/' + m[1];
    return '';
  }
  var R = {
    text: function (b) { return '<div class="xc-md">' + md(b.text) + '</div>'; },
    note: function (b, o) { return o && o.admin ? '<div class="xc-note">✎ ' + esc(b.text) + '</div>' : ''; },
    image: function (b) { var s = src(b); return s ? '<figure class="xc-img"><img src="' + esc(s) + '" alt="' + esc(b.alt) + '" loading="lazy">' + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>' : ''; },
    video: function (b) {
      var s = src(b); if (!s) return '';
      var cap = b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '';
      if (b.asset) return '<figure class="xc-vid"><video src="' + esc(s) + '#t=0.1" controls playsinline preload="metadata"></video>' + cap + '</figure>';
      var e = videoEmbed(s);
      if (e) return '<figure class="xc-vid xc-embed"><iframe src="' + esc(e) + '" title="Video" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>' + cap + '</figure>';
      return '<p><a class="xc-btn line" href="' + esc(s) + '" target="_blank" rel="noopener">▶ ' + esc(b.caption || t('video')) + '</a></p>';
    },
    pdf: function (b) { var s = src(b); return s ? '<p><a class="xc-btn" href="' + esc(s) + (b.asset ? '?dl=1' : '') + '" target="_blank" rel="noopener" download><span>↓ ' + esc(b.label || t('pdf')) + '</span></a></p>' : ''; },
    recipe: function (b) {
      var meta = (b.time ? '<span><small>' + t('time') + '</small>' + esc(b.time) + '</span>' : '') + (b.serves ? '<span><small>' + t('serves') + '</small>' + esc(b.serves) + '</span>' : '');
      return '<div class="xc-card xc-recipe">' + (b.title ? '<h3 class="xc-ct">' + esc(b.title) + '</h3>' : '') + (meta ? '<div class="xc-meta">' + meta + '</div>' : '') +
        '<h4>' + t('ingr') + '</h4><ul>' + lines(b.ingredients).map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</ul>' +
        '<h4>' + t('steps') + '</h4><ol>' + lines(b.steps).map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</ol>' +
        (b.note ? '<p class="xc-fine">' + inline(b.note) + '</p>' : '') + '</div>';
    },
    workout: function (b) {
      var rows = lines(b.exercises).map(function (x, i) {
        var p = x.split('|').map(function (y) { return y.trim(); });
        return '<li><span class="xc-wn">' + String(i + 1).padStart(2, '0') + '</span><div><b>' + esc(p[0]) + '</b>' + (p[2] ? '<small>' + esc(p[2]) + '</small>' : '') + '</div>' + (p[1] ? '<em>' + esc(p[1]) + '</em>' : '') + '</li>';
      }).join('');
      return '<div class="xc-card xc-workout">' + (b.title ? '<h3 class="xc-ct">' + esc(b.title) + '</h3>' : '') + (b.note ? '<p class="xc-fine">' + inline(b.note) + '</p>' : '') + '<ol class="xc-ex">' + rows + '</ol></div>';
    },
    quiz: function (b) {
      var qs = (b.questions || []).map(function (q, i) {
        return '<li class="xc-q" data-c="' + (q.correct | 0) + '"><p class="xc-qq"><span>' + (i + 1) + '.</span> ' + esc(q.q) + '</p><div class="xc-opts">' +
          q.options.map(function (o, j) { return '<button type="button" data-i="' + j + '">' + esc(o) + '</button>'; }).join('') +
          '</div><p class="xc-why" hidden>' + esc(q.why || '') + '</p></li>';
      }).join('');
      return '<div class="xc-card xc-quiz"><ol>' + qs + '</ol><p class="xc-score" hidden></p></div>';
    },
    code: function (b) {
      return '<div class="xc-code"><small>' + esc(b.text || '') + '</small><div class="xc-coupon"><b>' + esc(b.code) + '</b><button type="button" class="xc-copy" data-code="' + esc(b.code) + '">' + t('copy') + '</button></div>' +
        (b.until ? '<small class="xc-until">' + t('valid', { d: esc(b.until) }) + '</small>' : '') + '</div>';
    },
    link: function (b) { var s = safeUrl(b.url); return s ? '<p><a class="xc-btn" href="' + esc(s) + '"' + (/^https:/.test(s) ? ' target="_blank" rel="noopener"' : '') + '><span>' + esc(b.label || s) + '</span><span class="ar">→</span></a></p>' : ''; },
    ask: function (b) { return '<p><button type="button" class="xc-btn ask" data-ask-nia="' + esc(b.starter || '') + '"><span>✦ ' + esc(b.label || t('ask')) + '</span></button></p>'; },
  };
  function renderBlocks(blocks, lang, opts) {
    var keep = LANG; if (lang) LANG = lang;
    var h = (blocks || []).map(function (b) { return R[b.type] ? R[b.type](b, opts) : ''; }).join('');
    LANG = keep; return h;
  }
  function wireContent(root) {
    root.addEventListener('click', function (e) {
      var o = e.target.closest('.xc-opts button');
      if (o) {
        var q = o.closest('.xc-q'); if (q.classList.contains('done')) return;
        var c = +q.getAttribute('data-c'), i = +o.getAttribute('data-i');
        q.classList.add('done', i === c ? 'ok' : 'no');
        q.querySelectorAll('button').forEach(function (b, j) { if (j === c) b.classList.add('right'); if (j === i && i !== c) b.classList.add('wrong'); b.disabled = true; });
        var why = q.querySelector('.xc-why'); why.hidden = false; why.innerHTML = '<b>' + (i === c ? t('right') : t('wrong')) + '</b> ' + why.innerHTML;
        var all = q.parentNode.querySelectorAll('.xc-q'), done = q.parentNode.querySelectorAll('.xc-q.done');
        if (all.length === done.length) { var sc = q.closest('.xc-quiz').querySelector('.xc-score'); sc.hidden = false; sc.textContent = t('quizScore', { x: q.parentNode.querySelectorAll('.xc-q.ok').length, n: all.length }); }
        return;
      }
      var cp = e.target.closest('.xc-copy');
      if (cp) { var code = cp.getAttribute('data-code'); (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(function () { cp.textContent = t('copied'); setTimeout(function () { cp.textContent = t('copy'); }, 1800); }, function () {}); }
    });
  }
  w.XCRender = function (blocks, lang, opts) { return renderBlocks(blocks, lang, opts); };
  w.XCWire = wireContent;

  var root = d.querySelector('[data-xc]');
  if (!root) return;

  /* ---------------------------------------------------------------- layout & boxes */
  // [day, row, col] in a 4-column grid; day 24 spans 2×2; 0 = ornament tile
  var LAYOUT = [[1, 0, 0], [14, 0, 1], [8, 0, 2], [19, 0, 3], [6, 1, 0], [22, 1, 1], [3, 1, 2], [11, 1, 3], [24, 2, 0], [17, 2, 2], [9, 2, 3], [5, 3, 2], [13, 3, 3],
    [21, 4, 0], [2, 4, 1], [16, 4, 2], [10, 4, 3], [7, 5, 0], [20, 5, 1], [12, 5, 2], [0, 5, 3], [4, 6, 0], [23, 6, 1], [18, 6, 2], [15, 6, 3]];
  var THEMES = ['burgundy', 'ivory', 'gold', 'pearl'];
  var themeOf = {};
  LAYOUT.forEach(function (x) { themeOf[x[0]] = x[0] === 24 ? 'grand' : THEMES[(x[2] + 2 * x[1]) % 4]; });
  var BOW = '<svg class="xb-bow" viewBox="0 0 120 70" aria-hidden="true"><g class="xb-tl"><path d="M58 40 C44 52 34 62 22 68 L30 58 L20 56 C32 52 44 46 54 38Z"/></g><g class="xb-tr"><path d="M62 40 C76 52 86 62 98 68 L90 58 L100 56 C88 52 76 46 66 38Z"/></g>' +
    '<g class="xb-ll"><path d="M58 36 C40 40 14 38 10 22 C7 10 22 2 36 10 C46 16 54 26 58 34Z"/><path class="xb-in" d="M54 32 C42 28 26 24 20 18 C30 14 44 22 54 32Z"/></g>' +
    '<g class="xb-lr"><path d="M62 36 C80 40 106 38 110 22 C113 10 98 2 84 10 C74 16 66 26 62 34Z"/><path class="xb-in" d="M66 32 C78 28 94 24 100 18 C90 14 76 22 66 32Z"/></g>' +
    '<rect class="xb-knot" x="52" y="28" width="16" height="15" rx="5"/></svg>';
  function boxHTML(n, theme) {
    return '<span class="xb xb-' + theme + '"><span class="xb-glow"></span><span class="xb-body"></span><span class="xb-lid"></span>' +
      '<span class="xb-rv"></span><span class="xb-rh"></span>' + BOW +
      '<span class="xb-tag"><i></i>' + (n === 24 ? '<em>' + n + '</em><small>' + esc(t('grand')) + '</small>' : '<em>' + n + '</em>') + '</span></span>';
  }

  /* ---------------------------------------------------------------- state & API */
  var TOKEN = (function () { try { return localStorage.getItem('xc_token') || ''; } catch (e) { return ''; } })();
  function setToken(v) { TOKEN = v || ''; try { v ? localStorage.setItem('xc_token', v) : localStorage.removeItem('xc_token'); } catch (e) {} }
  var S = { clock: null, days: [], user: null, base: 0, perf: 0 };
  var DEMO = CFG.demo || null;
  if (DEMO) { var qd = /[?&]demo=(\d{4}-\d{2}-\d{2})/.exec(location.search); if (qd) DEMO.now = qd[1] + 'T09:00:00+01:00'; }

  function serverNow() { return S.base + (performance.now() - S.perf); }

  // preview build: same API, answered in the page (simulated date, nothing stored on a server)
  function demoApi(method, body) {
    var C = DEMO.content, now = Date.parse(DEMO.now) + (performance.now() - (DEMO._p0 || (DEMO._p0 = performance.now())));
    var startMs = Date.parse(C.campaign.start + 'T00:00:00+01:00'), dayN = Math.floor((now - startMs) / 864e5) + 1;
    var unlocked = Math.max(0, Math.min(24, dayN));
    var clock = { now: now, phase: dayN < 1 ? 'before' : dayN <= 24 ? 'live' : 'after', unlocked: unlocked, next: dayN < 24 ? startMs + Math.max(dayN, 0) * 864e5 : null, end: C.campaign.end };
    var u = null; try { u = JSON.parse(localStorage.getItem('xc_demo_user') || 'null'); } catch (e) {}
    function pick(n) { var x = C.days[n] || {}; var g = (x[LANG] && x[LANG].title) ? x[LANG] : x.sk; return g || { title: '', blocks: [] }; }
    function save() { try { localStorage.setItem('xc_demo_user', JSON.stringify(u)); } catch (e) {} }
    return new Promise(function (res) {
      setTimeout(function () {
        if (method === 'GET') return res({ clock: clock, days: Array.from({ length: 24 }, function (_, i) { var n = i + 1; return n <= unlocked ? { n: n, unlocked: true, title: pick(n).title } : { n: n, unlocked: false }; }), user: TOKEN && u ? u : null });
        if (body.action === 'register' || body.action === 'login') { if (!u) u = { name: (body.name || 'Kráska').split(' ')[0], opened: [], push: false }; save(); return res({ token: 'demo', user: u }); }
        if (body.action === 'open') { var n = body.day; if (n > unlocked) return res({ _status: 423 }); if (u.opened.indexOf(n) < 0) u.opened.push(n); save();
          var g = pick(n); return res({ gift: { n: n, title: g.title, subtitle: g.subtitle, blocks: (g.blocks || []).filter(function (b) { return b.type !== 'note'; }) }, user: u }); }
        if (body.action === 'push') { u.push = true; save(); return res({ ok: true, user: u }); }
        if (body.action === 'unpush') { u.push = false; save(); return res({ ok: true, user: u }); }
        if (body.action === 'forget') { u = null; try { localStorage.removeItem('xc_demo_user'); } catch (e) {} return res({ ok: true }); }
        res({});
      }, 160);
    });
  }
  function api(method, body) {
    if (DEMO) return demoApi(method, body || {});
    var opt = { method: method, headers: { 'content-type': 'application/json' }, cache: 'no-store' };
    if (TOKEN) opt.headers.authorization = 'Bearer ' + TOKEN;
    if (body) opt.body = JSON.stringify(Object.assign({ lang: LANG }, body));
    return fetch(CFG.api + (method === 'GET' ? '?lang=' + LANG : ''), opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; });
    });
  }

  /* ---------------------------------------------------------------- DOM */
  var grid = root.querySelector('.xc-grid'), statusEl = root.querySelector('.xc-status'), toolsEl = root.querySelector('.xc-tools');
  var joinEl = root.querySelector('.xc-join'), modal = d.querySelector('.xc-modal');

  function drawGrid() {
    var byN = {}; S.days.forEach(function (x) { byN[x.n] = x; });
    var today = S.clock && S.clock.phase === 'live' ? S.clock.unlocked : 0;
    var opened = (S.user && S.user.opened) || [];
    grid.innerHTML = LAYOUT.map(function (x) {
      var n = x[0], pos = 'grid-row:' + (x[1] + 1) + (n === 24 ? ' / span 2' : '') + ';grid-column:' + (x[2] + 1) + (n === 24 ? ' / span 2' : '');
      if (!n) return '<div class="xc-orn" style="' + pos + '" aria-hidden="true"><span>N</span><small>2026</small></div>';
      var info = byN[n] || { n: n, unlocked: false };
      var cls = 'xc-tile' + (n === 24 ? ' xc-grand' : '') + (info.unlocked ? ' is-avail' : ' is-locked') + (opened.indexOf(n) >= 0 ? ' is-open' : '') + (n === today ? ' is-today' : '');
      var label = t('gift') + ' ' + n + ', ' + (info.unlocked ? (opened.indexOf(n) >= 0 ? t('opened') + ': ' + (info.title || '') : t('open')) : t('locked', { d: n }));
      return '<button type="button" class="' + cls + '" style="' + pos + '" data-n="' + n + '" aria-label="' + esc(label) + '"' + (info.unlocked ? '' : ' aria-disabled="true"') + '>' +
        boxHTML(n, themeOf[n]) + (n === today ? '<span class="xc-today">' + t('today') + '</span>' : '') +
        (opened.indexOf(n) >= 0 && info.title ? '<span class="xc-ttl">' + esc(info.title) + '</span>' : '') +
        (info.unlocked ? '' : '<span class="xc-lock" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>') + '</button>';
    }).join('');
  }

  function pearls(x) {
    var h = ''; for (var i = 1; i <= 24; i++) h += '<i class="' + (i <= x ? 'on' : '') + '"></i>';
    return '<span class="xc-pearls" aria-hidden="true">' + h + '</span>';
  }
  var cdEl = null;
  function drawStatus() {
    var k = S.clock; if (!k) return;
    var opened = S.user ? S.user.opened.length : 0;
    var h = '';
    if (S.user) h += '<p class="xc-hi">' + esc(t('hi', { n: S.user.name || '' })) + '</p>';
    if (k.phase === 'closed') h += '<p class="xc-msg">' + t('closed') + '</p>';
    else {
      h += '<div class="xc-prog">' + pearls(opened) + '<p><b>' + esc(t('progress', { x: opened })) + '</b></p></div>';
      if (k.next) h += '<div class="xc-cd" role="timer" aria-live="off"><small>' + (k.phase === 'before' ? t('starts') : t('next')) + '</small><div class="xc-cdv"></div></div>';
      else if (k.phase === 'after' || k.unlocked === 24) h += '<p class="xc-msg">' + esc(t('allOpen', { d: fmtEnd(k.end) })) + '</p>';
    }
    if (DEMO) h += '<p class="xc-demo">' + esc(t('demo', { d: new Date(Date.parse(DEMO.now)).toLocaleDateString(LANG === 'sk' ? 'sk-SK' : 'en-GB', { day: 'numeric', month: 'long' }) })) + '</p>';
    statusEl.innerHTML = h;
    cdEl = statusEl.querySelector('.xc-cdv');
    tick();
  }
  function fmtEnd(s) { try { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(LANG === 'sk' ? 'sk-SK' : 'en-GB', { day: 'numeric', month: 'long' }); } catch (e) { return s; } }
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var refetching = false;
  function tick() {
    if (!cdEl || !S.clock || !S.clock.next) return;
    var ms = S.clock.next - serverNow();
    if (ms <= 0) { cdEl.innerHTML = '<span><b>00</b><small>' + t('s') + '</small></span>'; if (!refetching) { refetching = true; setTimeout(function () { load().then(function () { refetching = false; }); }, 1200); } return; }
    var s = Math.floor(ms / 1000), dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
    cdEl.innerHTML = (dd ? '<span><b>' + dd + '</b><small>' + t('dd') + '</small></span>' : '') + '<span><b>' + pad(hh) + '</b><small>' + t('h') + '</small></span><span><b>' + pad(mm) + '</b><small>' + t('m') + '</small></span><span><b>' + pad(ss) + '</b><small>' + t('s') + '</small></span>';
  }
  setInterval(tick, 1000);

  function drawTools() {
    if (!S.user) { toolsEl.innerHTML = ''; root.classList.remove('is-member'); return; }
    root.classList.add('is-member');
    var p = pushState();
    toolsEl.innerHTML =
      '<div class="xc-push">' + (p === 'on' ? '<p class="xc-on">🔔 ' + t('pushOn') + '</p><button type="button" class="xc-link" data-act="unpush">' + t('pushOff') + '</button>'
        : p === 'ios' ? '<p class="xc-fine">' + t('pushIos') + '</p>' : p === 'no' ? '<p class="xc-fine">' + t('pushNo') + '</p>' : p === 'denied' ? '<p class="xc-fine">' + t('pushDenied') + '</p>'
        : '<button type="button" class="xc-btn line" data-act="push"><span>🔔 ' + t('push') + '</span></button><p class="xc-fine">' + t('pushHint') + '</p>') + '</div>' +
      '<p class="xc-acc"><button type="button" class="xc-link" data-act="logout">' + t('logout') + '</button> · <button type="button" class="xc-link" data-act="forget">' + t('forget') + '</button></p><p class="xc-forget" hidden>' + t('forgetQ') + ' <button type="button" class="xc-link" data-act="forget-yes">' + t('yes') + '</button> · <button type="button" class="xc-link" data-act="forget-no">' + t('no') + '</button></p>';
  }
  function pushState() {
    var standalone = (w.matchMedia && w.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (DEMO) return S.user.push ? 'on' : 'off';
    if (!('serviceWorker' in navigator) || !('PushManager' in w) || !('Notification' in w)) return ios && !standalone ? 'ios' : 'no';
    if (Notification.permission === 'denied') return 'denied';
    return S.user.push ? 'on' : 'off';
  }
  function b64ToU8(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); var raw = atob(s + '==='.slice((s.length + 3) % 4)); var a = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i); return a; }
  function enablePush() {
    if (DEMO) return api('POST', { action: 'push' }).then(function (j) { S.user = j.user; drawTools(); });
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { drawTools(); return; }
      return Promise.all([navigator.serviceWorker.register('/sw.js').then(function () { return navigator.serviceWorker.ready; }), fetch(CFG.api + '?vapid=1').then(function (r) { return r.json(); })])
        .then(function (x) { return x[0].pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(x[1].key) }); })
        .then(function (sub) { return api('POST', { action: 'push', sub: sub.toJSON() }); })
        .then(function (j) { if (j.user) S.user = j.user; drawTools(); track('xmas_push_on'); });
    }).catch(function () { drawTools(); });
  }
  function disablePush() {
    var p = DEMO ? Promise.resolve(null) : navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); }).then(function (s) { if (s) { var e = s.endpoint; return s.unsubscribe().then(function () { return e; }); } return null; });
    p.then(function (endpoint) { return api('POST', { action: 'unpush', endpoint: endpoint || undefined }); }).then(function (j) { if (j.user) S.user = j.user; drawTools(); }, function () {});
  }
  toolsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act');
    if (a === 'push') { b.disabled = true; enablePush(); }
    if (a === 'unpush') disablePush();
    if (a === 'logout') { setToken(''); S.user = null; render(); }
    if (a === 'forget') toolsEl.querySelector('.xc-forget').hidden = false;
    if (a === 'forget-no') toolsEl.querySelector('.xc-forget').hidden = true;
    if (a === 'forget-yes') api('POST', { action: 'forget' }).then(function () { setToken(''); S.user = null; render(); });
  });

  /* ---------------------------------------------------------------- join / sign in */
  var joinMode = 'join';
  function drawJoin() {
    if (S.user || (S.clock && S.clock.phase === 'closed')) { joinEl.hidden = true; return; }
    joinEl.hidden = false;
    var pr = CFG.privacy || '#';
    joinEl.innerHTML = '<div class="xc-jcard"><span class="xc-jbow" aria-hidden="true">' + BOW + '</span>' +
      '<h2>' + (joinMode === 'join' ? t('joinH') : t('login')) + '</h2><p class="xc-jp">' + (joinMode === 'join' ? t('joinP') : t('loginP')) + '</p>' +
      '<form class="xc-form" novalidate>' + (joinMode === 'join' ? '<label><span>' + t('name') + '</span><input name="name" autocomplete="given-name" required maxlength="80"></label>' : '') +
      '<label><span>' + t('email') + '</span><input name="email" type="email" autocomplete="email" inputmode="email" required maxlength="200"></label>' +
      (joinMode === 'join' ? '<label class="xc-chk"><input type="checkbox" name="consent" required><span>' + t('consent', { p: esc(pr) }) + '</span></label><label class="xc-chk"><input type="checkbox" name="news"><span>' + t('news') + '</span></label>' : '') +
      '<button class="xc-btn gold" type="submit"><span>' + (joinMode === 'join' ? t('go') : t('login')) + '</span><span class="ar">→</span></button><p class="xc-err" role="alert"></p></form>' +
      '<button type="button" class="xc-link xc-sw">' + (joinMode === 'join' ? t('haveAcc') : t('newAcc')) + '</button></div>';
  }
  joinEl.addEventListener('click', function (e) { if (e.target.closest('.xc-sw')) { joinMode = joinMode === 'join' ? 'login' : 'join'; drawJoin(); var i = joinEl.querySelector('input'); if (i) i.focus(); } });
  joinEl.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, err = f.querySelector('.xc-err'), btn = f.querySelector('button[type=submit]');
    var body = { action: joinMode === 'join' ? 'register' : 'login', email: f.email.value.trim() };
    if (joinMode === 'join') { body.name = f.name.value.trim(); body.consent = f.consent.checked; body.news = f.news.checked;
      if (!body.name) { err.textContent = t('errName'); return; } if (!body.consent) { err.textContent = t('errConsent'); return; } }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.email)) { err.textContent = t('errEmail'); return; }
    btn.disabled = true; err.textContent = '';
    api('POST', body).then(function (j) {
      btn.disabled = false;
      if (j.token) { setToken(j.token); S.user = j.user; render(); track(joinMode === 'join' ? 'xmas_register' : 'xmas_login');
        if (pendingOpen) { var n = pendingOpen; pendingOpen = 0; openGift(n); } else grid.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); return; }
      err.textContent = j.error === 'not_found' ? t('errNF') : j.error === 'email' ? t('errEmail') : j.error === 'rate' ? t('errRate') : t('err');
    }, function () { btn.disabled = false; err.textContent = t('err'); });
  });

  /* ---------------------------------------------------------------- opening a gift */
  var pendingOpen = 0, current = null, fx = null;
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('.xc-tile'); if (!b) return;
    var n = +b.getAttribute('data-n');
    if (b.classList.contains('is-locked')) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return; }
    if (!S.user) { pendingOpen = n; joinMode = 'join'; drawJoin(); joinEl.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); var i = joinEl.querySelector('input'); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 400); return; }
    openGift(n);
  });

  var stage = modal.querySelector('.xc-stage'), sheet = modal.querySelector('.xc-sheet'), body = modal.querySelector('.xc-body'), hint = modal.querySelector('.xc-hint');
  var lastFocus = null;
  function showModal() {
    lastFocus = d.activeElement; modal.hidden = false; d.documentElement.classList.add('xc-noscroll');
    requestAnimationFrame(function () { modal.classList.add('on'); });
    setTimeout(function () { modal.querySelector('.xc-x').focus({ preventScroll: true }); }, 50);
  }
  function closeModal() {
    modal.classList.remove('on', 'reveal', 'anim'); d.documentElement.classList.remove('xc-noscroll');
    stopFx();
    var v = modal.querySelectorAll('video,iframe'); v.forEach(function (x) { if (x.pause) x.pause(); else x.src = x.src; });
    setTimeout(function () { modal.hidden = true; stage.innerHTML = ''; body.innerHTML = ''; }, 350);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    current = null;
  }
  modal.querySelector('.xc-x').addEventListener('click', closeModal);
  modal.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  modal.addEventListener('click', function (e) { if (e.target === modal || e.target.classList.contains('xc-shade')) closeModal(); });

  function openGift(n) {
    var first = !(S.user.opened.indexOf(n) >= 0);
    current = { n: n };
    stage.innerHTML = boxHTML(n, themeOf[n]);
    stage.className = 'xc-stage' + (n === 24 ? ' grand' : '');
    body.innerHTML = '';
    modal.classList.remove('reveal', 'untie', 'lift', 'anim');
    modal.classList.toggle('first', first);
    hint.textContent = first ? t('tapOpen') : '';
    showModal();
    var req = api('POST', { action: 'open', day: n });
    if (!first || RM) {
      req.then(function (j) { fill(j); modal.classList.add('reveal'); });
      return;
    }
    // first opening: wait for a tap on the box (or play automatically after a moment)
    var started = false;
    function play() {
      if (started) return; started = true; hint.textContent = '';
      modal.classList.add('anim', 'untie');
      setTimeout(function () { modal.classList.add('lift'); burst(n === 24); }, 900);
      Promise.all([req, new Promise(function (r) { setTimeout(r, 2100); })]).then(function (x) { fill(x[0]); modal.classList.add('reveal'); });
    }
    stage.onclick = play;
    stage.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } };
    stage.tabIndex = 0;
    setTimeout(play, 2600);
    track('xmas_open_' + n);
  }
  function fill(j) {
    if (!j || !j.gift) { body.innerHTML = '<p class="xc-err">' + (j && j._status === 423 ? esc(t('locked', { d: current && current.n })) : t('err')) + '</p>'; return; }
    if (j.user) { S.user = j.user; drawGrid(); drawStatus(); }
    var g = j.gift;
    body.innerHTML = '<p class="xc-geb">' + t('gift') + ' ' + g.n + ' / 24</p><h2 class="xc-gt">' + esc(g.title) + '</h2>' + (g.subtitle ? '<p class="xc-gs">' + esc(g.subtitle) + '</p>' : '') +
      '<div class="xc-gc">' + renderBlocks(g.blocks) + '</div>' +
      '<div class="xc-gf"><button type="button" class="xc-btn gold xc-share"><span>' + t('share') + '</span></button><button type="button" class="xc-btn line xc-close2"><span>' + t('close') + '</span></button></div>';
    current.gift = g;
    sheet.scrollTop = 0;
  }
  body.addEventListener('click', function (e) {
    if (e.target.closest('.xc-close2')) closeModal();
    if (e.target.closest('.xc-share') && current && current.gift) shareGift(current.gift, e.target.closest('.xc-share'));
    if (e.target.closest('[data-ask-nia]')) setTimeout(closeModal, 50);
  });
  wireContent(body);

  /* gold particles */
  function stopFx() { if (fx) { cancelAnimationFrame(fx.raf); fx.cv.remove(); fx = null; } }
  function burst(grand) {
    stopFx(); if (RM) return;
    var cv = d.createElement('canvas'); cv.className = 'xc-fx'; modal.appendChild(cv);
    var dpr = Math.min(2, w.devicePixelRatio || 1), W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
    var ctx = cv.getContext('2d'), r = stage.getBoundingClientRect(), cx = (r.left + r.width / 2) * dpr, cy = (r.top + r.height * .3) * dpr;
    var cols = ['#F6E7C1', '#D9C3A0', '#C9A96E', '#FFF6E0', '#B89A6E'], P = [];
    for (var i = 0; i < (grand ? 190 : 120); i++) {
      var a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.5, sp = (3 + Math.random() * (grand ? 11 : 8)) * dpr;
      P.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: (1 + Math.random() * 2.6) * dpr, c: cols[i % cols.length], l: 1, d: .008 + Math.random() * .012, star: Math.random() < .25 });
    }
    fx = { cv: cv, raf: 0 };
    (function frame() {
      ctx.clearRect(0, 0, W, H); var alive = 0;
      P.forEach(function (p) {
        if (p.l <= 0) return; alive++;
        p.x += p.vx; p.y += p.vy; p.vy += .16 * dpr; p.vx *= .985; p.l -= p.d;
        ctx.globalAlpha = Math.max(0, p.l); ctx.fillStyle = p.c;
        if (p.star) { ctx.beginPath(); var s = p.s * 2.2; ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s * .25, p.y); ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s * .25, p.y); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x, p.y + s * .25); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x, p.y - s * .25); ctx.closePath(); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill(); }
      });
      if (alive && fx) fx.raf = requestAnimationFrame(frame); else stopFx();
    })();
  }

  /* ---------------------------------------------------------------- share to Instagram Stories */
  function wrapText(ctx, text, maxW) {
    var words = String(text).split(/\s+/), out = [], line = '';
    words.forEach(function (wd) { var x = line ? line + ' ' + wd : wd; if (ctx.measureText(x).width > maxW && line) { out.push(line); line = wd; } else line = x; });
    if (line) out.push(line); return out;
  }
  function storyImage(g) {
    var cs = getComputedStyle(d.documentElement), disp = (cs.getPropertyValue('--display') || 'Georgia').trim(), bodyF = (cs.getPropertyValue('--body') || 'sans-serif').trim();
    return Promise.all([d.fonts.load('400 120px ' + disp), d.fonts.load('italic 400 120px ' + disp), d.fonts.load('500 30px ' + bodyF)].map(function (p) { return p.catch(function () {}); })).then(function () {
      var cv = d.createElement('canvas'); cv.width = 1080; cv.height = 1920; var c = cv.getContext('2d');
      var bg = c.createRadialGradient(540, 760, 80, 540, 900, 1250); bg.addColorStop(0, '#7A1628'); bg.addColorStop(.55, '#3A0E17'); bg.addColorStop(1, '#0E0B0A');
      c.fillStyle = bg; c.fillRect(0, 0, 1080, 1920);
      for (var i = 0; i < 140; i++) { c.globalAlpha = .15 + Math.random() * .5; c.fillStyle = '#F6F0E6'; c.beginPath(); c.arc(Math.random() * 1080, Math.random() * 1920, Math.random() * 3 + .6, 0, 6.283); c.fill(); }
      c.globalAlpha = 1; c.strokeStyle = 'rgba(217,195,160,.55)'; c.lineWidth = 2; c.strokeRect(54, 54, 972, 1812); c.strokeStyle = 'rgba(217,195,160,.25)'; c.strokeRect(70, 70, 940, 1780);
      c.textAlign = 'center'; c.fillStyle = '#D9C3A0';
      c.font = '500 26px ' + bodyF; if ('letterSpacing' in c) c.letterSpacing = '12px';
      c.fillText('THE NIA CLUB', 540, 250);
      c.font = '400 76px ' + disp; if ('letterSpacing' in c) c.letterSpacing = '4px'; c.fillStyle = '#F6F0E6';
      c.fillText('THE CHRISTMAS CLUB', 540, 360);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      // gift box
      var bx = 370, by = 600, bw = 340, bh = 290, lidH = 70;
      c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 40; c.shadowOffsetY = 18;
      var gold = c.createLinearGradient(bx, by, bx + bw, by + bh); gold.addColorStop(0, '#F6E8C8'); gold.addColorStop(.4, '#D9BC86'); gold.addColorStop(.7, '#B8955E'); gold.addColorStop(1, '#E9D3A3');
      c.fillStyle = gold; c.fillRect(bx, by + lidH - 6, bw, bh - lidH + 6); c.restore();
      var lid = c.createLinearGradient(bx, by, bx + bw, by + lidH); lid.addColorStop(0, '#FCF2DC'); lid.addColorStop(.6, '#E0C48F'); lid.addColorStop(1, '#C09C62');
      c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 14; c.shadowOffsetY = 8; c.fillStyle = lid; c.fillRect(bx - 20, by, bw + 40, lidH); c.restore();
      var rib = c.createLinearGradient(540 - 28, 0, 540 + 28, 0); rib.addColorStop(0, '#5A0F1C'); rib.addColorStop(.35, '#C2405C'); rib.addColorStop(.6, '#8A1E30'); rib.addColorStop(1, '#5A0F1C');
      c.fillStyle = rib; c.fillRect(540 - 28, by, 56, bh);
      var ribh = c.createLinearGradient(0, by + 170, 0, by + 218); ribh.addColorStop(0, '#5A0F1C'); ribh.addColorStop(.35, '#C2405C'); ribh.addColorStop(.6, '#8A1E30'); ribh.addColorStop(1, '#5A0F1C');
      c.fillStyle = ribh; c.fillRect(bx, by + 170, bw, 48);
      var bow = c.createLinearGradient(420, by - 120, 660, by + 20); bow.addColorStop(0, '#C2405C'); bow.addColorStop(.5, '#7A1628'); bow.addColorStop(1, '#A62A44');
      c.fillStyle = bow;
      c.beginPath(); c.moveTo(540, by + 8); c.bezierCurveTo(470, by - 130, 360, by - 90, 392, by - 20); c.bezierCurveTo(420, by + 30, 500, by + 20, 540, by + 8); c.fill();
      c.beginPath(); c.moveTo(540, by + 8); c.bezierCurveTo(610, by - 130, 720, by - 90, 688, by - 20); c.bezierCurveTo(660, by + 30, 580, by + 20, 540, by + 8); c.fill();
      c.beginPath(); c.moveTo(530, by + 14); c.lineTo(470, by + 120); c.lineTo(500, by + 112); c.lineTo(510, by + 140); c.lineTo(546, by + 20); c.fill();
      c.beginPath(); c.moveTo(550, by + 14); c.lineTo(610, by + 120); c.lineTo(580, by + 112); c.lineTo(570, by + 140); c.lineTo(534, by + 20); c.fill();
      c.beginPath(); c.ellipse(540, by + 6, 24, 20, 0, 0, 6.283); c.fill();
      c.strokeStyle = 'rgba(255,246,224,.35)'; c.lineWidth = 1.5; c.strokeRect(bx - 20, by, bw + 40, lidH); c.strokeRect(bx, by + lidH, bw, bh - lidH);
      // texts
      c.fillStyle = '#D9C3A0'; c.font = 'italic 400 92px ' + disp;
      c.fillText((LANG === 'sk' ? 'Darček č. ' : 'Gift no. ') + g.n, 540, 1060);
      c.fillStyle = '#F6F0E6'; c.font = '400 68px ' + disp;
      wrapText(c, g.title, 820).slice(0, 3).forEach(function (l, i) { c.fillText(l, 540, 1180 + i * 84); });
      c.fillStyle = 'rgba(217,195,160,.8)'; c.fillRect(500, 1470, 80, 2);
      c.fillStyle = '#F3EADD'; c.font = 'italic 400 44px ' + disp; c.fillText(t('tag'), 540, 1560);
      c.fillStyle = '#D9C3A0'; c.font = '500 28px ' + bodyF; if ('letterSpacing' in c) c.letterSpacing = '6px'; c.fillText(t('from').toUpperCase(), 540, 1650);
      return new Promise(function (res) { cv.toBlob(res, 'image/png'); });
    });
  }
  function shareGift(g, btn) {
    btn.disabled = true;
    storyImage(g).then(function (blob) {
      btn.disabled = false;
      var file = new File([blob], 'christmas-club-' + g.n + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], text: t('shareTxt', { n: g.n }) }).then(function () { track('xmas_share_' + g.n); }, function () {});
      }
      var a = d.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; d.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); track('xmas_share_dl_' + g.n);
    }, function () { btn.disabled = false; });
  }

  /* ---------------------------------------------------------------- snow */
  (function snow() {
    if (RM) return;
    var cv = root.querySelector('.xc-snow'); if (!cv) return;
    var ctx = cv.getContext('2d'), F = [], W, H, dpr = Math.min(2, w.devicePixelRatio || 1), run = true;
    function size() { W = cv.width = cv.offsetWidth * dpr; H = cv.height = cv.offsetHeight * dpr; }
    size(); w.addEventListener('resize', size);
    var count = Math.round(Math.min(90, (cv.offsetWidth * cv.offsetHeight) / 14000));
    for (var i = 0; i < count; i++) F.push({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.8 + .5) * dpr, v: (Math.random() * .35 + .15) * dpr, s: Math.random() * 6.28, a: Math.random() * .5 + .25 });
    d.addEventListener('visibilitychange', function () { run = !d.hidden; if (run) loop(); });
    function loop() {
      if (!run) return;
      ctx.clearRect(0, 0, W, H);
      F.forEach(function (f) { f.y += f.v; f.s += .01; f.x += Math.sin(f.s) * .3 * dpr; if (f.y > H) { f.y = -5; f.x = Math.random() * W; }
        ctx.globalAlpha = f.a; ctx.fillStyle = '#FBF5EA'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill(); });
      requestAnimationFrame(loop);
    }
    loop();
  })();

  /* ---------------------------------------------------------------- boot */
  function track(ev) { try { if (w.plausible) w.plausible(ev); } catch (e) {} }
  function render() { drawGrid(); drawStatus(); drawTools(); drawJoin(); }
  function load() {
    var p0 = performance.now();
    return api('GET').then(function (j) {
      if (!j || !j.clock) throw new Error('bad');
      S.clock = j.clock; S.days = j.days || []; S.base = j.clock.now + (performance.now() - p0) / 2; S.perf = performance.now();
      if (TOKEN && !j.user) setToken('');
      S.user = j.user;
      root.classList.add('ready'); render();
    }).catch(function () { statusEl.innerHTML = '<p class="xc-msg">' + t('err') + '</p>'; });
  }
  d.addEventListener('visibilitychange', function () { if (!d.hidden && S.clock) load(); });
  drawGrid();
  load();
})();
