/* NIA AI | Nutrition Concierge — member app (Today · Cookbook · Shopping list · Profile).
   Talks to /api/nutrition with the member session from the library (localStorage nia_club_t).
   Config: <script type="application/json" id="nc-cfg">. */
(function () {
  'use strict';
  var d = document, w = window;
  var cfgEl = d.getElementById('nc-cfg'); if (!cfgEl) return;
  var CFG = JSON.parse(cfgEl.textContent), EN = CFG.lang === 'en';
  var root = d.getElementById('nc-app');
  var L = function (en, sk) { return EN ? en : sk; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
  var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} } };
  var track = function (n, p) { try { w.dispatchEvent(new CustomEvent('nia:track', { detail: { name: n, params: p || {} } })); } catch (e) {} };
  var fmt = function (n, dec) { var v = dec ? Math.round(n * 10) / 10 : Math.round(n), p = String(v).split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, EN ? ',' : ' '); return p.join(EN ? '.' : ','); };
  var fmtDate = function (t) { try { return new Date(t).toLocaleDateString(EN ? 'en-GB' : 'sk-SK', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };
  var fmtShort = function (t) { try { return new Date(t).toLocaleDateString(EN ? 'en-GB' : 'sk-SK', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { return ''; } };

  /* ---------------------------------------------------------------- text */
  var SLOT = EN ? { breakfast: 'Breakfast', snack1: 'Morning snack', lunch: 'Lunch', snack2: 'Afternoon snack', dinner: 'Dinner', snack3: 'Late snack' }
    : { breakfast: 'Raňajky', snack1: 'Desiata', lunch: 'Obed', snack2: 'Olovrant', dinner: 'Večera', snack3: 'Neskorý snack' };
  var AL = EN ? { gluten: 'gluten', milk: 'milk', egg: 'eggs', nuts: 'tree nuts', peanuts: 'peanuts', soy: 'soy', fish: 'fish', crustaceans: 'crustaceans', sesame: 'sesame' }
    : { gluten: 'lepok', milk: 'mlieko', egg: 'vajcia', nuts: 'orechy', peanuts: 'arašidy', soy: 'sója', fish: 'ryby', crustaceans: 'kôrovce', sesame: 'sezam' };
  var SHOP = EN ? { meat: 'Meat & fish', dairy: 'Dairy & eggs', produce: 'Fruit & vegetables', grains: 'Grains, bread & legumes', other: 'Pantry' }
    : { meat: 'Mäso a ryby', dairy: 'Mliečne výrobky a vajcia', produce: 'Ovocie a zelenina', grains: 'Obilniny, pečivo a strukoviny', other: 'Špajza' };
  var MODES = [
    ['craving', L('Craving', 'Podľa chuti'), L('What you feel like eating today', 'Podľa toho, na čo máš chuť')],
    ['fridge', L('Fridge', 'Z chladničky'), L('From what you have at home', 'Z toho, čo máš doma')],
    ['macro', L('Macro match', 'Na moje makrá'), L('Built around your macros', 'Postavené na tvoje makrá')],
    ['finish', L('Finish my day', 'Dokonči deň'), L('The rest of today, after what you ate', 'Zvyšok dňa podľa toho, čo si už zjedla')],
    ['mealprep', L('Meal prep', 'Na viac dní'), L('Cook once, eat for days', 'Navaríš raz, ješ viac dní')],
    ['quick', L('Quick meals', 'Rýchle jedlá'), L('Ready in 10–20 minutes', 'Hotové za 10 – 20 minút')],
    ['budget', L('Budget', 'Lacné'), L('Affordable everyday foods', 'Cenovo dostupné suroviny')]
  ];
  var QUICK = [
    ['craving', L('What are you craving today?', 'Na čo máš dnes chuť?')], ['fridge', L('What\u2019s in your fridge?', 'Čo máš v chladničke?')],
    ['macro', L('Build my daily menu', 'Zostav mi menu na deň')], ['macro', L('Match my macros', 'Dorovnaj moje makrá')], ['finish', L('Finish my day', 'Dokonči môj deň')]
  ];
  var PH = {
    craving: L('e.g. Today I feel like cottage cheese, chicken and potatoes. Build my menu for the whole day.', 'napr. Dnes mám chuť na cottage cheese, kuracie mäso a zemiaky. Vytvor mi jedálniček na celý deň.'),
    fridge: L('e.g. I have eggs, spinach, rice, a pepper and Greek yogurt.', 'napr. Doma mám vajcia, špenát, ryžu, papriku a grécky jogurt.'),
    macro: L('Anything you’d like? (optional) e.g. something warm for dinner', 'Nejaké želanie? (nepovinné) napr. na večeru niečo teplé'),
    finish: L('What would you like for the rest of the day? (optional)', 'Na čo máš chuť vo zvyšku dňa? (nepovinné)'),
    mealprep: L('e.g. lunches for work, chicken and rice, nothing fishy', 'napr. obedy do práce, kura a ryža, bez rýb'),
    quick: L('e.g. something fast and savoury after training', 'napr. niečo rýchle a slané po tréningu'),
    budget: L('e.g. cheap and filling, lots of protein', 'napr. lacné a sýte, veľa bielkovín')
  };
  var ERR = {
    rate_limited: L('You’ve created a lot of menus today. Try again tomorrow.', 'Dnes si vytvorila naozaj veľa menu. Skús to znova zajtra.'),
    slow: L('The AI took too long. Please try once more.', 'AI odpovedala príliš pomaly. Skús to prosím ešte raz.'),
    busy: L('The AI is busy right now. Try again in a minute.', 'AI je práve vyťažená. Skús to o minútku.'),
    upstream: L('The AI is not available right now. Try again later.', 'AI teraz nie je dostupná. Skús to neskôr.'),
    not_configured: L('The AI is not switched on yet. Please write to Nikol.', 'AI ešte nie je zapnutá. Napíš prosím Nikol.'),
    ai_bad: L('The AI returned something I couldn’t use. Please try again.', 'AI vrátila odpoveď, ktorú neviem použiť. Skús to prosím znova.'),
    targets: L('Set your daily targets first (calories, protein, fat, carbs).', 'Najprv nastav denné ciele (kalórie, bielkoviny, tuky, sacharidy).'),
    consent: L('Please tick the consent to save your profile.', 'Na uloženie profilu zaškrtni súhlas.'),
    eaten: L('Add what you have eaten so far.', 'Pridaj, čo si dnes už zjedla.'),
    locked: L('This meal is locked. Unlock it first.', 'Toto jedlo je zamknuté. Najprv ho odomkni.'),
    nothing_to_do: L('All meals are locked, there is nothing to regenerate.', 'Všetky jedlá sú zamknuté, nie je čo vytvoriť znova.'),
    server: L('Something went wrong. Try again.', 'Niečo sa pokazilo. Skús to znova.'),
    auth: L('Please sign in again.', 'Prihlás sa prosím znova.')
  };

  /* ---------------------------------------------------------------- API */
  var TOKEN = ls.get('nia_club_t');
  function api(method, q, body) {
    var o = { method: method, headers: { 'content-type': 'application/json' } };
    if (TOKEN) o.headers.authorization = 'Bearer ' + TOKEN;
    if (body) o.body = JSON.stringify(body);
    return fetch(CFG.api + '?lang=' + CFG.lang + (q ? '&' + q : ''), o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || r.status); e.status = r.status; e.code = j.error || (r.status === 502 || r.status === 504 ? 'slow' : 'server'); e.data = j; throw e; } return j; });
    });
  }
  var post = function (body) { return api('POST', '', body); };

  /* ---------------------------------------------------------------- state */
  var FOODS = {}, PROFILE = null, PLAN = null, LIST = { items: [] }, BOOK = null, HIST = null, ACCESS = null, NAME = '';
  var TAB = location.hash === '#eatout' ? 'eatout' : location.hash === '#cookbook' ? 'book' : location.hash === '#profile' ? 'profile' : 'today', SAVED = {}, OPEN = {}, EDIT = null, SWAP = null, BUSY = false;
  var C = { mode: 'craving', taste: 'mix', meals: 5, days: 3, maxTime: 15, text: '', eaten: [], unknown: [], t: { kcal: '', p: '', f: '', c: '' } };
  var fname = function (id) { var f = FOODS[id]; return f ? (EN ? f.en : f.sk) : id; };

  /* ---------------------------------------------------------------- boot */
  var qs = new URLSearchParams(location.search);
  if (qs.get('q') || qs.get('m')) { ss.set('nc_q', JSON.stringify({ q: qs.get('q') || '', m: qs.get('m') || '' })); history.replaceState(null, '', location.pathname + location.hash); }

  // targets carried over from the public calculator (kcal-calc.js: toProfile), valid 30 days
  function kcPend() { try { var x = JSON.parse(ls.get('nc_kc_pend') || 'null'); return x && Date.now() - x.t < 30 * 864e5 ? x : null; } catch (e) { return null; } }
  function sales(state, me) {
    d.querySelectorAll('[data-nc-sales]').forEach(function (el) { el.hidden = false; });
    root.hidden = true;
    var bar = d.getElementById('nc-state'), kp = kcPend();
    if (bar && kp && state !== 'expired' && state !== 'member') bar.innerHTML = '<p class="nc-note soft">' + L('Your calculated target (', 'Tvoj vypočítaný cieľ (') + fmt(kp.kcal) + ' kcal · ' + L('P ', 'B ') + kp.p + ' g · ' + L('F ', 'T ') + kp.f + ' g · ' + L('C ', 'S ') + kp.c + ' g' + L(') is kept in this phone. Once you sign in with access to the Concierge, it will be waiting in your profile.', ') si pamätám v tomto telefóne. Keď sa prihlásiš s prístupom do Concierge, nájdeš ho vyplnený v profile.') + '</p>';
    if (bar) {
      if (state === 'expired') bar.innerHTML = '<p class="nc-note warn">' + L('Your access ended on ', 'Tvoj prístup skončil ') + esc(fmtDate(me.until)) + L('. Renew it below and everything you saved is waiting for you.', '. Obnov si ho nižšie, všetko uložené ťa čaká.') + '</p>';
      else if (state === 'member') bar.innerHTML = '<p class="nc-note soft">' + L('You are signed in. Order below and the Concierge unlocks in your library as soon as the payment arrives.', 'Si prihlásená. Objednaj si službu nižšie, po zaplatení sa ti odomkne v knižnici.') + '</p>';
    }
    if (me && me.email) { var f = d.getElementById('nutrition-form'); if (f) { if (f.name && f.elements.name && !f.elements.name.value) f.elements.name.value = me.name || ''; if (f.elements.email && !f.elements.email.value) f.elements.email.value = me.email; } }
  }
  function start() {
    if (!TOKEN) return sales('out');
    api('GET', 'what=state').then(function (r) {
      ACCESS = r.access; PROFILE = r.profile; PLAN = r.plan; LIST = r.list || { items: [] }; NAME = r.name || '';
      if (PROFILE) { C.meals = PROFILE.meals || 5; C.maxTime = PROFILE.maxTime && PROFILE.maxTime <= 20 ? PROFILE.maxTime : 15; }
      return api('GET', 'what=foods').then(function (f) { f.foods.forEach(function (x) { FOODS[x.id] = x; }); });
    }).then(function () {
      d.querySelectorAll('[data-nc-sales]').forEach(function (el) { el.hidden = true; });
      root.hidden = false; track('nutrition_open');
      var pend = ss.get('nc_q'); if (pend) { ss.set('nc_q', null); try { var p = JSON.parse(pend); C.text = p.q || ''; if (p.m && MODES.some(function (m) { return m[0] === p.m; })) C.mode = p.m; } catch (e) {} }
      if (TAB === 'today' && (!PROFILE || !PROFILE.targets || !PROFILE.targets.kcal)) TAB = PLAN ? 'today' : 'profile';
      // a save interrupted by sign-in: back on the same plan, open that meal and finish saving it
      var ps = null; try { ps = JSON.parse(ls.get('nc_pend_save') || 'null'); } catch (e) {}
      if (ps && PLAN && ps.planId === PLAN.id && Date.now() - ps.t < 864e5 && PLAN.meals[ps.mi]) { TAB = 'today'; OPEN[PLAN.id + ':' + ps.mi] = true; } else ps = null;
      ls.set('nc_pend_save', null);
      var kp = ps ? null : kcPend(); if (kp) TAB = 'profile';
      render();
      if (kp) {
        var pf = d.getElementById('nc-pf');
        if (pf) { pf.t_p.value = kp.p; pf.t_f.value = kp.f; pf.t_c.value = kp.c; liveCheck(pf); ls.set('nc_kc_pend', null);
          toast(L('Values from the calculator are filled in. Check them and save your profile.', 'Hodnoty z kalkulačky sú vpísané. Skontroluj ich a ulož profil.'));
          var sv = pf.querySelector('.nc-mac'); if (sv && sv.scrollIntoView) sv.scrollIntoView({ block: 'center' }); }
      }
      if (ps) { saveMeal(ps.mi); var ce = root.querySelector('.nc-card[data-mi="' + ps.mi + '"]'); if (ce && ce.scrollIntoView) ce.scrollIntoView({ block: 'start' }); }
      if (pend && C.text && PROFILE && PROFILE.targets && PROFILE.targets.kcal) generate();
    }).catch(function (e) {
      if (e.status === 401) { TOKEN = null; ls.set('nia_club_t', null); return sales('out'); }
      if (e.code === 'expired') return sales('expired', { until: e.data.until });
      if (e.code === 'not_owned') return fetch(CFG.club + '?what=me', { headers: { authorization: 'Bearer ' + TOKEN } }).then(function (r) { return r.json(); }).then(function (j) { sales('member', j.me); }, function () { sales('member'); });
      sales('out');
    });
  }

  /* ---------------------------------------------------------------- render */
  function render() {
    var until = ACCESS && ACCESS.until ? L('Access until ', 'Prístup do ') + fmtDate(ACCESS.until) : '';
    root.innerHTML = '<div class="wrap"><header class="nc-head"><p class="cl-eb">NIA AI | Nutrition Concierge</p><h1>' + L('Your <em>cravings</em>. Your macros. Your <em>menu</em>.', 'Tvoje <em>chute</em>. Tvoje makrá. Tvoje <em>menu</em>.') + '</h1>' +
      '<p class="muted">' + (NAME ? L('Hi ', 'Ahoj ') + esc(NAME) + ' · ' : '') + esc(until) + '</p></header>' +
      '<nav class="nc-tabs" role="tablist" aria-label="' + L('Sections', 'Sekcie') + '">' + [['today', L('Today', 'Dnes')], ['eatout', L('Eat out', 'Reštaurácia')], ['book', L('Cookbook', 'Kuchárka')], ['list', L('Shopping', 'Nákup')], ['profile', L('Profile', 'Profil')]].map(function (t) {
        return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (TAB === t[0]) + '">' + t[1] + (t[0] === 'list' && LIST.items.filter(function (i) { return !i.checked; }).length ? ' · ' + LIST.items.filter(function (i) { return !i.checked; }).length : '') + '</button>';
      }).join('') + '</nav><div class="nc-pane" id="nc-pane"></div>' +
      '<p class="nc-src">' + L('Nutrition values are approximate and calculated from USDA FoodData Central (and the product label for skyr and quark); real products vary, check the label. NIA AI is not a doctor or a dietitian and does not replace one. ', 'Nutričné hodnoty sú približné, počítané z databázy USDA FoodData Central (pri skyre a tvarohu z obalu výrobku); konkrétne výrobky sa líšia, presné hodnoty sú na obale. NIA AI nie je lekárka ani nutričná terapeutka a nenahrádza ich. ') +
      '<a href="' + esc(CFG.privacy) + '">' + L('Privacy', 'Ochrana súkromia') + '</a></p></div>';
    pane();
  }
  function pane() {
    var el = d.getElementById('nc-pane'); if (!el) return;
    el.classList.remove('nc-pane'); void el.offsetWidth; el.classList.add('nc-pane');
    el.innerHTML = TAB === 'today' ? today() + eoEntry() : TAB === 'eatout' ? eatoutPane() : TAB === 'book' ? bookPane() : TAB === 'list' ? listPane() : profilePane();
    d.querySelectorAll('.nc-tabs [data-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === TAB)); });
    if ((TAB === 'book' || TAB === 'today') && (!BOOK || !HIST)) loadBook();
    if (TAB === 'today') { var ta = d.getElementById('nc-text'); if (ta) ta.value = C.text; }
    if (TAB === 'profile') { kcMount(); var pf = d.getElementById('nc-pf'); if (pf) liveCheck(pf); }
  }
  /* orientačný výpočet denného cieľa (kcal-calc.js): výsledok sa prepíše do polí cieľov */
  function kcSw(m) {
    var f = d.getElementById('nc-pf'), box = d.getElementById('nc-kc'); if (!f || !box) return;
    f.querySelectorAll('[data-kcsw]').forEach(function (b) { var on = b.getAttribute('data-kcsw') === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    box.hidden = m !== 'calc'; f.querySelector('.nc-mac').hidden = m === 'calc';
  }
  function kcMount() {
    var box = d.getElementById('nc-kc'); if (!box || !window.NiaKcal || box.childNodes.length) return;
    NiaKcal.mount(box, { mode: 'calc', onUse: function (t) {
      var f = d.getElementById('nc-pf'); ['p', 'f', 'c'].forEach(function (k) { f['t_' + k].value = t[k]; });
      kcSw('known'); liveCheck(f); toast(L('Targets filled in. Save your profile.', 'Ciele sú vyplnené. Nezabudni uložiť profil.'));
    } });
    box.addEventListener('click', function (e) { if (e.target.closest('[data-kc-mode=known]')) { e.stopPropagation(); kcSw('known'); } }, true);
  }

  /* ---------------------------------------------------------------- today */
  function targets() { return PROFILE && PROFILE.targets && PROFILE.targets.kcal ? PROFILE.targets : null; }
  function today() {
    var t = targets();
    var h = '<section class="nc-comp" aria-label="' + L('Create a menu', 'Vytvoriť menu') + '"><p class="cl-eb">' + L('Ask NIA', 'Spýtaj sa NIA') + '</p>' +
      '<div class="nc-quick">' + QUICK.map(function (q, i) { return '<button type="button" data-quick="' + i + '"' + (C.mode === q[0] && i !== 3 ? '' : '') + '>' + q[1] + '</button>'; }).join('') + '</div>' +
      '<div class="nc-modes" role="group" aria-label="' + L('Mode', 'Režim') + '">' + MODES.map(function (m) { return '<button type="button" data-mode="' + m[0] + '" aria-pressed="' + (C.mode === m[0]) + '" title="' + esc(m[2]) + '">' + m[1] + '</button>'; }).join('') + '</div>';
    if (C.mode === 'finish') h += eatenBox();
    h += '<div class="nc-ta"><label class="sr" for="nc-text">' + L('Your request', 'Tvoja požiadavka') + '</label><textarea id="nc-text" maxlength="800" placeholder="' + esc(PH[C.mode]) + '"></textarea>' +
      '<button type="button" class="nc-mic" data-act="mic" aria-pressed="false" aria-label="' + L('Speak', 'Hovoriť') + '" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/></svg></button></div>' +
      '<div class="nc-opts"><div class="nc-seg" role="group" aria-label="Sweet or savory">' + [['mix', L('Sweet & savory', 'Sladké aj slané')], ['sweet', L('Sweet', 'Sladké')], ['savory', L('Savory', 'Slané')]].map(function (s) { return '<button type="button" data-taste="' + s[0] + '" aria-pressed="' + (C.taste === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div>' +
      (C.mode !== 'finish' ? '<select class="nc-sel" data-opt="meals" aria-label="' + L('Meals per day', 'Počet jedál') + '">' + [2, 3, 4, 5, 6].map(function (n) { return '<option value="' + n + '"' + (C.meals === n ? ' selected' : '') + '>' + n + ' ' + L('meals', n < 5 ? 'jedlá' : 'jedál') + '</option>'; }).join('') + '</select>' : '') +
      (C.mode === 'mealprep' ? '<select class="nc-sel" data-opt="days" aria-label="' + L('Days', 'Dni') + '">' + [2, 3, 4, 5].map(function (n) { return '<option value="' + n + '"' + (C.days === n ? ' selected' : '') + '>' + n + ' ' + L('days', n < 5 ? 'dni' : 'dní') + '</option>'; }).join('') + '</select>' : '') +
      (C.mode === 'quick' ? '<select class="nc-sel" data-opt="maxTime" aria-label="' + L('Max time', 'Max. čas') + '">' + [10, 15, 20].map(function (n) { return '<option value="' + n + '"' + (C.maxTime === n ? ' selected' : '') + '>≤ ' + n + ' min</option>'; }).join('') + '</select>' : '') +
      '</div>';
    if (t) h += '<p class="nc-tg"><span>' + L('Your day', 'Tvoj deň') + ': <b>' + fmt(t.kcal) + ' kcal</b> · ' + L('P', 'B') + ' <b>' + fmt(t.p) + ' g</b> · ' + L('F', 'T') + ' <b>' + fmt(t.f) + ' g</b> · ' + L('C', 'S') + ' <b>' + fmt(t.c) + ' g</b></span><button type="button" class="cl-link" data-tab="profile">' + L('change', 'zmeniť') + '</button></p>';
    else h += '<div class="nc-tin">' + [['p', L('Protein g', 'Bielkoviny g')], ['f', L('Fat g', 'Tuky g')], ['c', L('Carbs g', 'Sacharidy g')]].map(function (x) { return '<label>' + x[1] + '<input inputmode="decimal" autocomplete="off" data-t="' + x[0] + '" value="' + esc(C.t[x[0]]) + '"><small class="nc-ferr" data-tferr="' + x[0] + '"></small></label>'; }).join('') + '</div><p class="nc-kout" data-tkout role="status" aria-live="polite">' + kout(mk(C.t)) + '</p><p class="nc-tg">' + L('Save them in your profile so you don’t have to type them again.', 'Ulož si ich do profilu, aby si ich nemusela písať znova.') + ' <button type="button" class="cl-link" data-tab="profile">' + L('Profile', 'Profil') + '</button></p>';
    h += '<button type="button" class="nc-go" data-act="go"' + (BUSY ? ' disabled' : '') + '>' + (C.mode === 'finish' ? L('Plan the rest of my day', 'Navrhni zvyšok dňa') : C.mode === 'mealprep' ? L('Create my meal prep', 'Vytvor meal prep') : L('Create my menu', 'Vytvor moje menu')) + ' ✦</button></section>';
    h += '<div id="nc-out">' + (BUSY ? loading() : PLAN ? planView() : emptyToday()) + '</div>';
    return h;
  }
  function eatenBox() {
    var rows = C.eaten.map(function (e, i) {
      if (e.custom) return '<li><span>' + esc(e.name) + ' · ' + fmt(e.custom.kcal) + ' kcal</span><button type="button" class="x" data-eat-del="' + i + '" aria-label="' + L('Remove', 'Odstrániť') + '">×</button></li>';
      return '<li><input inputmode="numeric" data-eat-g="' + i + '" value="' + esc(e.g) + '" aria-label="g"> g <span>' + esc(fname(e.id)) + '</span><button type="button" class="x" data-eat-del="' + i + '" aria-label="' + L('Remove', 'Odstrániť') + '">×</button></li>';
    }).join('');
    return '<div class="nc-eaten"><p class="cl-eb" style="margin:0 0 8px">' + L('Already eaten today', 'Dnes už som zjedla') + '</p>' +
      '<div class="nc-ta"><textarea id="nc-eat" rows="2" maxlength="800" placeholder="' + L('e.g. oats with a banana and skyr for breakfast, a kebab for lunch', 'napr. ráno ovsené vločky s banánom a skyr, na obed kebab') + '"></textarea></div>' +
      '<div class="cl-btns" style="margin-top:8px"><button type="button" class="cl-btn sm ch" data-act="parse">' + L('Add to my day', 'Pridať do dňa') + '</button></div>' +
      (rows ? '<ul>' + rows + '</ul>' : '') +
      (C.unknown.length ? '<p class="nc-tg">' + L('Not in my database: ', 'Toto v databáze nemám: ') + '<b>' + esc(C.unknown.join(', ')) + '</b>. ' + L('Add it with the values from the label:', 'Pridaj to s hodnotami z obalu:') + '</p>' : '') +
      '<div class="nc-cust"><input data-cu="name" placeholder="' + L('Own item', 'Vlastná položka') + '" value="' + esc(C.unknown[0] || '') + '"><input data-cu="kcal" inputmode="numeric" placeholder="kcal"><input data-cu="p" inputmode="decimal" placeholder="' + L('P', 'B') + ' g"><input data-cu="f" inputmode="decimal" placeholder="' + L('F', 'T') + ' g"><input data-cu="c" inputmode="decimal" placeholder="' + L('C', 'S') + ' g"><button type="button" class="cl-btn sm gh" data-act="custom" style="color:var(--on-dark)">+</button></div></div>';
  }
  function loading() {
    return '<div class="nc-load" role="status"><span class="dot" aria-hidden="true"></span><p>' + L('NIA is composing your menu…', 'NIA skladá tvoje menu…') + '</p></div><div class="nc-skel"></div><div class="nc-skel"></div><div class="nc-skel"></div>';
  }
  function emptyToday() {
    return '<div class="nc-empty"><h3>' + L('Your menu starts with a craving.', 'Tvoje menu začína chuťou.') + '</h3><p>' + L('Tell NIA what you feel like or what is in your fridge. She builds the whole day and fits it to your macros, gram by gram.', 'Povedz NIA, na čo máš chuť alebo čo máš v chladničke. Zostaví celý deň a dorovná ho na tvoje makrá, gram po grame.') + '</p></div>';
  }

  /* notices */
  function issueText(i) {
    var T = {
      kcal_low: L('A daily target of ' + i.min + ' kcal or less is below what I can safely plan. I suggest at least ' + i.safer + ' kcal; for a lower target talk to a doctor or dietitian.', 'Denný cieľ pod ' + i.min + ' kcal je pod bezpečnou hranicou, takéto menu nezostavím. Navrhujem aspoň ' + i.safer + ' kcal; pri nižšom cieli sa poraď s lekárom alebo nutričným terapeutom.'),
      kcal_below_bmr: L('From your age, height and weight your body needs about ' + i.min + ' kcal a day just at rest. I don’t plan below that; for a lower target talk to a doctor or dietitian.', 'Podľa tvojho veku, výšky a hmotnosti potrebuje telo len v pokoji približne ' + i.min + ' kcal denne. Pod túto hranicu jedálniček nezostavím; nižší cieľ konzultuj s lekárom alebo nutričným terapeutom.'),
      no_deficit: L({ pregnancy: 'During pregnancy', breastfeeding: 'While breastfeeding', ed_history: 'With an eating disorder in your history', minor: 'Under 18' }[i.why] + ' I don’t plan a calorie deficit. ' + (i.safer ? 'I can plan around ' + i.safer + ' kcal, your estimated daily need. ' : '') + 'Please agree any weight goal with your doctor.', { pregnancy: 'V tehotenstve', breastfeeding: 'Počas dojčenia', ed_history: 'Pri poruche príjmu potravy v minulosti', minor: 'Pod 18 rokov' }[i.why] + ' kalorický deficit neplánujem. ' + (i.safer ? 'Môžem plánovať okolo ' + i.safer + ' kcal, čo je tvoja odhadovaná denná potreba. ' : '') + 'Akýkoľvek cieľ s hmotnosťou prosím konzultuj s lekárom.'),
      deficit_large: L('This is about ' + i.pct + ' % below your estimated daily need (' + i.tdee + ' kcal). A smaller deficit is easier to keep and protects muscle and energy.', 'To je približne o ' + i.pct + ' % menej, než je tvoja odhadovaná denná potreba (' + i.tdee + ' kcal). Menší deficit sa ľahšie drží a chráni svaly aj energiu.'),
      medical: L('With a health condition, please check your targets with your doctor or a dietitian. NIA plans food, not treatment.', 'Pri zdravotnom ochorení si ciele prosím over s lekárom alebo nutričným terapeutom. NIA plánuje jedlo, nie liečbu.'),
      kcal_high: L('That target is higher than I can plan here.', 'Taký vysoký cieľ tu nezostavím.'),
      macros_too_low: L('Your protein, fat and carbs add up to only ' + i.fromMacros + ' kcal, below the safe minimum of ' + i.min + ' kcal.', 'Bielkoviny, tuky a sacharidy spolu dávajú len ' + i.fromMacros + ' kcal, čo je pod bezpečným minimom ' + i.min + ' kcal.'),
      macro_mismatch: L('Your macros give ' + i.fromMacros + ' kcal (4 / 9 / 4 kcal per gram) but your calorie target is ' + i.kcal + ' kcal. I plan to the macros and calories as close as I can; adjust the numbers in your profile so they match.', 'Tvoje makrá dávajú ' + i.fromMacros + ' kcal (4 / 9 / 4 kcal na gram), ale kalorický cieľ je ' + i.kcal + ' kcal. Menu priblížim čo najviac, no čísla v profile si prosím zosúlaď.'),
      protein_high: L('Protein at ' + fmt(i.perKg, 1) + ' g per kg is very high. Around 1.6–2.2 g/kg is enough for most women who train.', 'Bielkoviny ' + fmt(i.perKg, 1) + ' g na kg sú veľmi vysoko. Pre väčšinu trénujúcich žien stačí približne 1,6 – 2,2 g/kg.'),
      fat_low: L('Fat at ' + fmt(i.perKg, 1) + ' g per kg is low. Keep at least about 0.6–0.8 g/kg for your hormones.', 'Tuky ' + fmt(i.perKg, 1) + ' g na kg sú nízko. Kvôli hormónom drž aspoň približne 0,6 – 0,8 g/kg.'),
      fat_low_abs: L('Fat below 35 g a day is low for most women. Consider a little more.', 'Tuky pod 35 g denne sú pre väčšinu žien málo. Zváž o niečo viac.'),
      loss_too_fast: L('Losing more than 1 kg a week is not something I support. A safer pace is around 0.5 kg a week.', 'Chudnutie rýchlejšie než 1 kg týždenne nepodporujem. Bezpečnejšie tempo je okolo 0,5 kg týždenne.'),
      missing: ERR.targets
    };
    return T[i.code] || '';
  }
  function warnText(x) {
    var why = function (w) { return w && w.indexOf('allergy:') === 0 ? L('allergy: ', 'alergia: ') + (AL[w.slice(8)] || '') : w === 'diet' ? L('your diet', 'tvoja diéta') : w === 'lactose' ? L('lactose', 'laktóza') : w === 'disliked' ? L('you don’t like it', 'neobľúbené') : ''; };
    switch (x.code) {
      case 'substituted': return L('I swapped ', 'Namiesto ') + '<b>' + esc(fname(x.id)) + '</b>' + L(' for ', ' som dala ') + '<b>' + esc(fname(x.to)) + '</b> (' + esc(why(x.why)) + ').';
      case 'removed': return '<b>' + esc(fname(x.id)) + '</b> ' + L('left out', 'som vynechala') + ' (' + esc(why(x.why)) + ').';
      case 'unknown_food': return L('One ingredient is not in my database, so I left it out.', 'Jednu surovinu nemám v databáze, tak som ju vynechala.');
      case 'too_slow': return esc(SLOT[x.slot]) + L(' takes about ' + x.time + ' min, longer than your ' + x.max + ' min.', ' trvá asi ' + x.time + ' min, teda dlhšie než tvojich ' + x.max + ' min.');
      case 'craved_dropped': return '<b>' + esc(fname(x.id)) + '</b> ' + L('didn’t make it into the menu. Try Replace meal.', 'sa do menu nedostal(a). Skús Vymeniť jedlo.');
      case 'off_target': return L('I couldn’t hit your targets exactly with these meals (', 'S týmito jedlami som ciele presne netrafila (') + ['kcal', 'p', 'f', 'c'].map(function (k) { return (k === 'kcal' ? 'kcal' : k === 'p' ? L('P', 'B') : k === 'f' ? L('F', 'T') : L('C', 'S')) + ' ' + (x.pct[k] > 0 ? '+' : '') + fmt(x.pct[k], 1) + ' %'; }).join(', ') + L('). Try Rebalance, Replace meal or lock fewer meals.', '). Skús Dorovnať makrá, Vymeniť jedlo alebo zamkni menej jedál.');
      default: return '';
    }
  }
  function notices(p) {
    var out = '';
    var blocks = (p.targetIssues || []).filter(function (i) { return i.level === 'warn'; }).map(issueText).filter(Boolean);
    if (blocks.length) out += '<div class="nc-note warn"><b>' + L('Check your targets', 'Skontroluj ciele') + '</b><ul>' + blocks.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>';
    var ws = (p.warnings || []).map(warnText).filter(Boolean);
    if (p.missing && p.missing.length) ws.push(L('Not in my database yet: ', 'Toto zatiaľ v databáze nemám: ') + '<b>' + esc(p.missing.join(', ')) + '</b>' + L('. I used similar ingredients.', '. Použila som podobné suroviny.'));
    if (ws.length) out += '<div class="nc-note"><ul>' + ws.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>';
    if (p.medical) out += '<div class="nc-note warn">' + L('You mentioned a health condition, pregnancy or breastfeeding. This menu is general; please check it with your doctor or a registered dietitian.', 'Spomínaš zdravotný stav, tehotenstvo alebo dojčenie. Toto menu je všeobecné, prosím, prekonzultuj ho s lekárom alebo nutričným terapeutom.') + '</div>';
    return out;
  }
  function safetyCard(kind) {
    if (kind === 'off_topic') return '<div class="nc-note">' + L('I can only help with food and your menu here. Tell me what you feel like eating.', 'Tu ti pomôžem len s jedlom a menu. Povedz mi, na čo máš chuť.') + '</div>';
    return '<div class="nc-note block"><b>' + L('I’m here for you, but I won’t build a menu for this.', 'Som tu pre teba, ale takéto menu ti nezostavím.') + '</b><p style="margin:8px 0 0">' +
      L('What you wrote sounds like food might be feeling hard right now. You deserve real support: please talk to your doctor or a specialist in eating difficulties. If you are in danger right now, call 112.', 'To, čo píšeš, znie, akoby jedlo bolo pre teba teraz ťažké. Zaslúžiš si skutočnú podporu: prosím, porozprávaj sa s lekárom alebo s odborníkom na poruchy príjmu potravy. Ak si práve v ohrození, volaj 112.') +
      '</p><p style="margin:8px 0 0">' + L('You can also message Nikol any time with the “Message Nikol” button in ASK NIA.', 'Kedykoľvek môžeš napísať aj Nikol cez tlačidlo „Napísať Nikol“ v ASK NIA.') + '</p></div>';
  }

  /* dashboard */
  function ring(cls, label, val, tgt, unit) {
    var R = 38, Cc = 2 * Math.PI * R, pct = tgt ? val / tgt : 0, off = Cc * (1 - Math.min(1, pct));
    var over = tgt && pct > 1.08;
    return '<div class="nc-ring ' + cls + (over ? ' over' : '') + '"><svg viewBox="0 0 92 92" role="img" aria-label="' + esc(label + ' ' + fmt(val) + (tgt ? ' / ' + fmt(tgt) : '') + ' ' + unit) + '"><circle class="bg" cx="46" cy="46" r="' + R + '"/><circle class="fg" cx="46" cy="46" r="' + R + '" stroke-dasharray="' + Cc.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/><text x="46" y="46">' + fmt(val) + '</text></svg>' +
      '<span class="lb">' + label + '</span><span class="of">' + (tgt ? '/ ' + fmt(tgt) + ' ' + unit : unit) + '</span></div>';
  }
  // the menu was made before she changed her targets in the profile
  function oldTargets() {
    var a = PLAN && PLAN.targets, b = PROFILE && PROFILE.targets;
    return a && b && a.kcal && b.kcal && PLAN.mode !== 'finish' && (Math.abs(a.kcal - b.kcal) / b.kcal > 0.03 || Math.abs((a.p || 0) - b.p) > 5) ? { was: a, now: b } : null;
  }
  function planView() {
    var p = PLAN, t = p.targets || {}, dt = p.dayTotals || p.totals;
    var h = notices(p), ot = oldTargets();
    if (ot) h += '<div class="nc-note warn nc-old"><b>' + L('This menu was made for your previous targets', 'Toto menu je zostavené na tvoje predchádzajúce ciele') + '</b><p style="margin:6px 0 10px">' + L('It was built for ', 'Je robené na ') + fmt(ot.was.kcal) + ' kcal · ' + L('P ', 'B ') + fmt(ot.was.p) + ' g. ' + L('Your target is now ', 'Teraz máš cieľ ') + fmt(ot.now.kcal) + ' kcal · ' + L('P ', 'B ') + fmt(ot.now.p) + ' g · ' + L('F ', 'T ') + fmt(ot.now.f) + ' g · ' + L('C ', 'S ') + fmt(ot.now.c) + ' g.</p><button type="button" class="cl-btn sm" data-act="retarget">' + L('Recalculate for my targets', 'Prepočítať na moje aktuálne ciele') + '</button><p class="muted" style="margin:8px 0 0;font-size:13px">' + L('Same meals, only the grams change. Locked meals stay as they are.', 'Jedlá ostanú tie isté, zmenia sa len gramáže. Zamknuté jedlá ostanú bez zmeny.') + '</p></div>';
    h += '<section class="nc-dash" aria-label="' + L('Daily overview', 'Prehľad dňa') + '"><div class="nc-dash-top"><h2>' + (p.mode === 'mealprep' ? L('Meal prep · ', 'Meal prep · ') + p.servings + L(' days', ' dni') : p.mode === 'finish' ? L('The rest of your day', 'Zvyšok tvojho dňa') : L('Your day', 'Tvoj deň')) + '</h2><span class="muted">' + esc(fmtShort(p.createdAt)) + (p.servings > 1 ? ' · ' + L('values per day', 'hodnoty na 1 deň') : '') + '</span></div>' +
      (p.eatenTotals ? '<p class="muted" style="margin:-6px 0 12px">' + L('Includes what you already ate: ', 'Vrátane toho, čo si už zjedla: ') + fmt(p.eatenTotals.kcal) + ' kcal · ' + L('P', 'B') + ' ' + fmt(p.eatenTotals.p, 1) + ' g</p>' : '') +
      '<div class="nc-rings">' + ring('k', 'kcal', dt.kcal, t.kcal, 'kcal') + ring('p', L('Protein', 'Bielkoviny'), dt.p, t.p, 'g') + ring('f', L('Fat', 'Tuky'), dt.f, t.f, 'g') + ring('c', L('Carbs', 'Sacharidy'), dt.c, t.c, 'g') + ring('fi', L('Fibre', 'Vláknina'), dt.fib, 25, 'g') + '</div>' +
      '<p class="muted" style="margin:10px 0 0;font-size:12.5px">' + L('Fibre: general recommendation for adults is about 25 g a day (EFSA).', 'Vláknina: všeobecné odporúčanie pre dospelých je približne 25 g denne (EFSA).') + '</p>' +
      '<div class="nc-dash-acts"><button class="nc-act" data-act="rebalance">⚖ ' + L('Rebalance macros', 'Dorovnať makrá') + '</button><button class="nc-act" data-act="regen">↻ ' + L('New ideas for unlocked meals', 'Nové nápady pre odomknuté jedlá') + '</button><button class="nc-act" data-act="list-all">＋ ' + L('Whole menu to shopping list', 'Celé menu do nákupu') + '</button><button class="nc-act" data-act="print">⎙ ' + L('Print', 'Tlačiť') + '</button></div></section>';
    h += '<div class="nc-meals">' + p.meals.map(function (m, i) { return mealCard(m, i); }).join('') + '</div>';
    return h;
  }

  /* recipe card */
  var MOTIF = {
    breakfast: '<circle cx="50" cy="50" r="18"/><path d="M50 14v10M50 76v10M14 50h10M76 50h10M25 25l7 7M68 68l7 7M75 25l-7 7M32 68l-7 7"/>',
    snack: '<path d="M30 70c0-26 18-44 44-44 0 26-18 44-44 44z"/><path d="M30 70l30-30"/>',
    lunch: '<circle cx="50" cy="52" r="26"/><circle cx="50" cy="52" r="16"/><path d="M14 22v22c0 4 3 6 6 6v30M20 22v18M26 22v22c0 4-3 6-6 6M84 22c-6 4-8 14-8 22h8v36"/>',
    dinner: '<path d="M62 18a32 32 0 1 0 22 46 26 26 0 0 1-22-46z"/><circle cx="30" cy="26" r="2"/><circle cx="20" cy="44" r="1.5"/>',
    sweet: '<circle cx="40" cy="58" r="16"/><circle cx="62" cy="54" r="14"/><path d="M48 40c2-10 10-16 20-16"/>'
  };
  function motif(m) {
    var k = m.taste === 'sweet' && m.slot !== 'lunch' && m.slot !== 'dinner' ? 'sweet' : m.slot === 'breakfast' ? 'breakfast' : m.slot === 'lunch' ? 'lunch' : m.slot === 'dinner' ? 'dinner' : 'snack';
    return '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + MOTIF[k] + '</svg>';
  }
  function totalsOf(items) { var t = { kcal: 0, p: 0, f: 0, c: 0, fib: 0 }; items.forEach(function (it) { var f = FOODS[it.id]; if (!f) return; var g = +it.g || 0; ['kcal', 'p', 'f', 'c', 'fib'].forEach(function (k) { t[k] += f[k] * g / 100; }); }); return t; }
  function mealCard(m, i) {
    var key = PLAN.id + ':' + i, open = OPEN[key];
    var t = m.totals || totalsOf(m.items);
    return '<details class="nc-card' + (m.locked ? ' locked' : '') + '" data-mi="' + i + '"' + (open ? ' open' : '') + '><summary><span class="nc-ico" style="color:var(--burgundy)">' + motif(m) + '</span>' +
      '<span><span class="nc-sl">' + esc(SLOT[m.slot] || m.slot) + (m.locked ? ' <span class="lk">🔒</span>' : '') + '</span><span class="nc-nm">' + esc(m.name) + '</span><span class="nc-mm">' + fmt(t.kcal) + ' kcal · ' + L('P', 'B') + ' ' + fmt(t.p) + ' g · ' + m.time + ' min</span></span>' +
      '<span class="nc-chev" aria-hidden="true">⌄</span></summary>' + (open ? recipe(m, { kind: 'plan', mi: i }) : '') + '</details>';
  }
  var COOK = {}, COOKN = 0;
  /* COOK WITH NIA: full-screen, one step at a time, timers found in the step text, optional read-aloud, screen kept awake */
  var CK = null;
  function cookMin(t) { var m = String(t).match(/(\d+(?:[.,]\d+)?)\s*(?:[-–]\s*(\d+)\s*)?(min|minút|minúty|minutes|minute|mins)\b/i); if (!m) return 0; var v = Number((m[2] || m[1]).replace(',', '.')); return v > 0 && v <= 240 ? v : 0; }
  function cookOpen(key) {
    var r = COOK[key]; if (!r) return;
    CK = { r: r, i: -1, done: {}, cooked: false, speak: false, timer: null, left: 0, lock: null, el: d.createElement('div') };
    CK.el.className = 'nc-cook'; CK.el.setAttribute('role', 'dialog'); CK.el.setAttribute('aria-modal', 'true'); CK.el.setAttribute('aria-label', L('Cook with NIA', 'Variť s NIA'));
    d.body.appendChild(CK.el); d.documentElement.classList.add('nc-cooking');
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { if (CK) CK.lock = l; }, function () {}); } catch (e) {}
    cookDraw(); track('cook_open');
  }
  function cookClose() { if (!CK) return; clearInterval(CK.timer); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} try { CK.lock && CK.lock.release(); } catch (e) {} CK.el.remove(); d.documentElement.classList.remove('nc-cooking'); CK = null; }
  function cookSay(t) { if (!CK || !CK.speak || !window.speechSynthesis) return; try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = EN ? 'en-GB' : 'sk-SK'; u.rate = 0.95; speechSynthesis.speak(u); } catch (e) {} }
  function mmss(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function cookDraw() {
    var r = CK.r, n = r.steps.length, i = CK.i, body;
    if (i < 0) body = '<p class="cl-eb">' + L('Before you start', 'Skôr než začneš') + '</p><h2>' + esc(r.name) + '</h2><p class="muted">' + (r.serv > 1 ? L('Amounts for ' + r.serv + ' portions, raw weight.', 'Množstvá na ' + r.serv + ' porcie, v surovom stave.') : L('Amounts for 1 portion, raw weight.', 'Množstvá na 1 porciu, v surovom stave.')) + '</p><ul class="nc-ing">' + r.items.map(function (it) { return '<li><span>' + esc(it.n) + '</span><span class="g">' + fmt(it.g * r.serv) + ' g</span></li>'; }).join('') + '</ul>';
    else if (i >= n) body = '<p class="cl-eb">' + L('Done', 'Hotovo') + '</p><h2>' + L('Enjoy your meal.', 'Dobrú chuť.') + '</h2>' + (r.tip ? '<div class="nc-tip"><b>NIA TIP</b>' + esc(r.tip) + '</div>' : '') +
      (r.bookId ? '<div class="cl-btns" style="margin-top:18px"><button type="button" class="cl-btn gh sm" data-ck="cooked"' + (CK.cooked ? ' disabled' : '') + '>' + (CK.cooked ? L('Marked as cooked ✓', 'Označené ako uvarené ✓') : L('Mark as cooked', 'Označiť ako uvarené')) + '</button><label class="cl-btn gh sm"><input type="file" accept="image/*" capture="environment" data-ck-photo hidden>' + L('Add a photo of my dish', 'Pridať fotku môjho jedla') + '</label></div>' : '');
    else { var mins = cookMin(r.steps[i]); body = '<p class="cl-eb">' + L('Step ', 'Krok ') + (i + 1) + ' / ' + n + '</p><p class="nc-cook-t">' + esc(r.steps[i]) + '</p><label class="nc-cook-done"><input type="checkbox" data-ck="tick"' + (CK.done[i] ? ' checked' : '') + '> ' + L('Step done', 'Krok hotový') + '</label>' + (mins ? '<div class="nc-cook-tm"><b id="nc-ck-left">' + (CK.left ? mmss(CK.left) : mmss(mins * 60)) + '</b><button type="button" class="cl-btn gh sm" data-ck="timer" data-min="' + mins + '">' + (CK.timer ? L('Stop timer', 'Zastaviť') : L('Start ' + mins + ' min timer', 'Spustiť ' + fmt(mins) + ' min')) + '</button></div>' : ''); }
    CK.el.innerHTML = '<div class="nc-cook-in"><div class="nc-cook-top"><button type="button" class="cl-link" data-ck="close">' + L('Close', 'Zavrieť') + '</button>' + (window.speechSynthesis ? '<label class="nc-cook-sp"><input type="checkbox" data-ck="speak"' + (CK.speak ? ' checked' : '') + '> ' + L('Read aloud', 'Čítať nahlas') + '</label>' : '') + '</div>' +
      '<div class="nc-cook-ticks" role="group" aria-label="' + L('Steps', 'Kroky') + '">' + r.steps.map(function (s2, k) { return '<button type="button" data-ck="go" data-k="' + k + '" class="' + (CK.done[k] ? 'done' : '') + (k === i ? ' cur' : '') + '" aria-label="' + L('Step ', 'Krok ') + (k + 1) + '">' + (CK.done[k] ? '✓' : k + 1) + '</button>'; }).join('') + '</div><div class="nc-cook-b" aria-live="polite">' + body + '</div>' +
      '<div class="nc-cook-nav"><button type="button" class="cl-btn gh" data-ck="prev"' + (i < 0 ? ' disabled' : '') + '>← ' + L('Back', 'Späť') + '</button>' + (i >= n ? '<button type="button" class="cl-btn" data-ck="close">' + L('Finish', 'Dokončiť') + '</button>' : '<button type="button" class="cl-btn" data-ck="next">' + (i < 0 ? L('Start cooking', 'Začať variť') : L('Next', 'Ďalej')) + ' →</button>') + '</div></div>';
    var f = CK.el.querySelector('[data-ck=next],[data-ck=close]'); if (f) f.focus({ preventScroll: true });
  }
  d.addEventListener('click', function (e) {
    var c = e.target.closest('[data-cook]'); if (c) { e.preventDefault(); return cookOpen(c.getAttribute('data-cook')); }
    var b = e.target.closest('[data-ck]'); if (!b || !CK || b.tagName === 'INPUT') return;
    var k = b.getAttribute('data-ck');
    if (k === 'close') return cookClose();
    if (k === 'cooked') { post({ action: 'book-update', rid: CK.r.bookId, cooked: true }).then(function (x) { if (CK) { CK.cooked = true; cookDraw(); } if (BOOK) bkPut(x.recipe); toast(L('Marked as cooked.', 'Označené ako uvarené.')); }, bkErr); return; }
    if (k === 'go') { clearInterval(CK.timer); CK.timer = null; CK.left = 0; CK.i = +b.getAttribute('data-k'); cookDraw(); return; }
    if (k === 'next' || k === 'prev') { if (k === 'next' && CK.i >= 0) CK.done[CK.i] = true; clearInterval(CK.timer); CK.timer = null; CK.left = 0; CK.i = Math.max(-1, Math.min(CK.r.steps.length, CK.i + (k === 'next' ? 1 : -1))); cookDraw(); if (CK.i >= 0 && CK.i < CK.r.steps.length) cookSay(CK.r.steps[CK.i]); return; }
    if (k === 'timer') {
      if (CK.timer) { clearInterval(CK.timer); CK.timer = null; CK.left = 0; return cookDraw(); }
      CK.left = Math.round(Number(b.getAttribute('data-min')) * 60);
      CK.timer = setInterval(function () { if (!CK) return; CK.left--; var el = d.getElementById('nc-ck-left'); if (el) el.textContent = mmss(Math.max(0, CK.left)); if (CK.left <= 0) { clearInterval(CK.timer); CK.timer = null; try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (er) {} var was = CK.speak; CK.speak = true; cookSay(L('Time is up.', 'Čas vypršal.')); CK.speak = was; cookDraw(); } }, 1000);
      cookDraw();
    }
  });
  d.addEventListener('change', function (e) { if (CK && e.target.matches('[data-ck=tick]')) { CK.done[CK.i] = e.target.checked; cookDraw(); return; } if (CK && e.target.matches('[data-ck-photo]') && e.target.files[0]) { bkPhoto(CK.r.bookId, e.target.files[0]); return; } if (CK && e.target.matches('[data-ck=speak]')) { CK.speak = e.target.checked; if (CK.speak && CK.i >= 0 && CK.i < CK.r.steps.length) cookSay(CK.r.steps[CK.i]); } });
  d.addEventListener('keydown', function (e) { if (!CK) return; if (e.key === 'Escape') cookClose(); });
  function dayLine() {
    var dt = PLAN.dayTotals || PLAN.totals || {}, tg = PLAN.targets || {};
    if (!dt.kcal) return '';
    return '<p class="nc-dayl">' + (PLAN.mode === 'finish' ? L('Whole day incl. what you ate', 'Celý deň vrátane zjedeného') : L('Whole day menu', 'Celé denné menu')) + ': <b>' + fmt(dt.kcal) + ' kcal</b> · ' + L('P', 'B') + ' ' + fmt(dt.p) + ' g · ' + L('F', 'T') + ' ' + fmt(dt.f) + ' g · ' + L('C', 'S') + ' ' + fmt(dt.c) + ' g' + (tg.kcal ? ' <span>(' + L('your target ', 'tvoj cieľ ') + fmt(tg.kcal) + ' kcal)</span>' : '') + '</p>';
  }
  function recipe(m, ctx) {
    var editing = ctx.kind === 'plan' && EDIT && EDIT.mi === ctx.mi;
    var items = editing ? EDIT.items : m.items;
    var t = editing ? totalsOf(items) : (m.totals || totalsOf(items));
    var serv = m.servings || 1;
    var dt = m.details;
    var h = '<div class="nc-rc"><div class="nc-cover' + (m.taste === 'sweet' ? ' sweet' : '') + '">' + motif(m).replace('<svg ', '<svg class="mot" ') +
      '<p class="cl-eb">' + esc(SLOT[m.slot] || m.slot) + ' · ' + (m.taste === 'sweet' ? L('Sweet', 'Sladké') : L('Savory', 'Slané')) + '</p><h3>' + esc(m.name) + '</h3>' +
      '<div class="nc-tags"><span>⏱ ' + m.time + ' min</span><span>' + (m.difficulty === 'medium' ? L('Medium', 'Stredne náročné') : L('Easy', 'Jednoduché')) + '</span><span>' + (serv > 1 ? serv + L(' portions', ' porcie') : L('1 portion', '1 porcia')) + '</span>' + (m.locked ? '<span>🔒 ' + L('Locked', 'Zamknuté') + '</span>' : '') + '</div></div>' +
      (ctx.kind === 'plan' ? '<p class="nc-mlab">' + L('This meal', 'Toto jedlo') + ' · ' + L('per portion', 'na 1 porciu') + '</p>' : '') +
      '<div class="nc-macro">' + [['kcal', 'kcal', 0], ['p', L('Protein', 'Bielk.'), 1], ['f', L('Fat', 'Tuky'), 1], ['c', L('Carbs', 'Sach.'), 1], ['fib', L('Fibre', 'Vlákn.'), 1]].map(function (x) { return '<div><b>' + fmt(t[x[0]], x[2]) + (x[0] === 'kcal' ? '' : ' g') + '</b><small>' + x[1] + '</small></div>'; }).join('') + '</div>' +
      (ctx.kind === 'plan' ? dayLine() : '') +
      (serv > 1 ? '<p class="muted" style="padding:8px 20px 0;margin:0">' + L('Values per portion. Shopping and cooking for ' + serv + ' portions.', 'Hodnoty na 1 porciu. Nakupuješ a varíš na ' + serv + ' porcie.') + '</p>' : '') +
      '<div class="nc-body"><div><h4>' + L('Ingredients · raw weight', 'Suroviny · v surovom stave') + (serv > 1 ? ' · ' + L('per portion', 'na porciu') : '') + '</h4><ul class="nc-ing">' + items.map(function (it, ii) {
        var f = FOODS[it.id] || {}, pc = f.piece ? ' <span class="pc">(' + fmt(it.g / f.piece, 1) + ' ' + L('pcs', 'ks') + ')</span>' : '';
        var sw = SWAP && SWAP.mi === ctx.mi && SWAP.ii === ii && ctx.kind === 'plan' ? '<div class="nc-swl" role="group" aria-label="' + L('Swap for', 'Vymeniť za') + '">' + (SWAP.opts ? (SWAP.opts.length ? SWAP.opts.map(function (id) { return '<button type="button" data-swap-to="' + id + '">' + esc(fname(id)) + '</button>'; }).join('') : '<span class="muted">' + L('No suitable swap.', 'Vhodná náhrada nie je.') + '</span>') : '<span class="muted">…</span>') + '</div>' : '';
        return '<li><span>' + esc(fname(it.id)) + '</span>' + (editing ? '<span><input inputmode="numeric" data-edit-g="' + ii + '" value="' + Math.round(it.g) + '" aria-label="g ' + esc(fname(it.id)) + '"> g</span>' : '<span class="g">' + fmt(it.g) + ' g' + pc + '</span>') +
          (ctx.kind === 'plan' && !editing && !m.locked ? '<button type="button" class="nc-sw" data-swap="' + ii + '" aria-label="' + L('Swap ', 'Vymeniť ') + esc(fname(it.id)) + '" title="Smart swap">⇄</button>' : '<span></span>') + sw + '</li>';
      }).join('') + '</ul><p class="muted" style="margin:8px 0 0;font-size:13px">' + L('Salt, pepper, herbs and spices to taste.', 'Soľ, korenie a bylinky podľa chuti.') + '</p></div>';
    if (editing) h += '<div class="nc-por"><label for="nc-mult">' + L('Portion', 'Porcia') + '</label><input type="range" id="nc-mult" min="0.5" max="2" step="0.05" value="' + EDIT.mult + '"><output>' + Math.round(EDIT.mult * 100) + ' %</output></div>';
    if (dt) {
      var ck = 'c' + (++COOKN); COOK[ck] = { name: m.name, serv: serv, items: items.map(function (it) { return { n: fname(it.id), g: it.g }; }), steps: dt.steps.filter(Boolean), tip: dt.tip };
      h += '<div><h4>' + L('Method', 'Postup') + '</h4><button type="button" class="cl-btn sm nc-cookb" data-cook="' + ck + '">' + L('Cook with NIA', 'Variť s NIA') + ' →</button><ol class="nc-steps">' + dt.steps.filter(Boolean).map(function (s) { return '<li><span>' + esc(s) + '</span></li>'; }).join('') + '</ol></div>';
      if (dt.swaps && dt.swaps.length) h += '<div><h4>' + L('Alternatives', 'Alternatívy') + '</h4><ul class="nc-ing">' + dt.swaps.map(function (s) { return '<li style="grid-template-columns:1fr"><span>' + esc(s) + '</span></li>'; }).join('') + '</ul></div>';
      if (dt.tip) h += '<div class="nc-tip"><b>NIA TIP</b>' + esc(dt.tip) + '</div>';
    } else if (ctx.kind === 'plan') h += '<div data-details-slot><div class="nc-skel" style="height:110px"></div></div>';
    var al = m.allergens || [];
    h += '<p class="nc-al"><b>' + L('Allergens', 'Alergény') + ':</b> ' + (al.length ? al.map(function (a) { return AL[a] || a; }).join(', ') : L('none of the 14 main allergens in these ingredients', 'žiadny zo 14 hlavných alergénov v týchto surovinách')) + L(' · check product labels for traces.', ' · stopy over na obaloch výrobkov.') + '</p></div>';
    if (ctx.kind === 'plan') {
      if (!editing) h += saveBar(m, ctx.mi);
      h += '<div class="nc-acts">' + (editing
        ? '<button class="nc-act" data-act="edit-save" aria-pressed="true">' + L('Save', 'Uložiť') + '</button><button class="nc-act" data-act="edit-save-rb">' + L('Save & rebalance the day', 'Uložiť a dorovnať deň') + '</button><button class="nc-act" data-act="edit-cancel">' + L('Cancel', 'Zrušiť') + '</button>'
        : '<button class="nc-act" data-act="replace"' + (m.locked ? ' disabled' : '') + '>↻ ' + L('Replace meal', 'Vymeniť jedlo') + '</button>' +
          '<button class="nc-act" data-act="lock" aria-pressed="' + !!m.locked + '">' + (m.locked ? '🔒 ' + L('Locked', 'Zamknuté') : '🔓 ' + L('Lock meal', 'Zamknúť jedlo')) + '</button>' +
          '<button class="nc-act" data-act="edit">✎ ' + L('Edit portion', 'Upraviť porciu') + '</button>' +
          '<button class="nc-act" data-act="list-one">＋ ' + L('Add to shopping list', 'Do nákupného zoznamu') + '</button>') + '</div>';
    }
    return h + '</div>';
  }

  /* ---------------------------------------------------------------- actions: today */
  function setOut(html) { var o = d.getElementById('nc-out'); if (o) o.innerHTML = html; }
  function fail(e) {
    BUSY = false;
    if (e && e.code === 'unsafe_targets') { setOut('<div class="nc-note block"><b>' + L('I can’t build this menu safely', 'Takéto menu bezpečne nezostavím') + '</b><ul>' + (e.data.issues || []).filter(function (i) { return i.level === 'block'; }).map(function (i) { return '<li>' + issueText(i) + '</li>'; }).join('') + '</ul><p style="margin:8px 0 0"><button class="cl-link" data-tab="profile">' + L('Adjust targets in your profile', 'Uprav ciele v profile') + '</button></p></div>'); refreshGo(); return; }
    if (e && e.status === 401) { TOKEN = null; ls.set('nia_club_t', null); location.href = CFG.members; return; }
    toast((ERR[e && e.code] || ERR.server) + ' [' + ((e && e.code) || '?') + (e && e.status ? ' ' + e.status : '') + (e && e.data && e.data.ref ? ' · ' + e.data.ref : '') + ']'); refreshGo();
    if (!PLAN) setOut(emptyToday()); else setOut(planView());
  }
  function refreshGo() { var g = root.querySelector('[data-act=go]'); if (g) g.disabled = BUSY; }
  function readTargets() {
    if (targets()) return null;
    var r = mk(C.t);
    return r.ok ? { kcal: r.kcal, p: r.v.p, f: r.v.f, c: r.v.c } : { kcal: 0, p: 0, f: 0, c: 0 };
  }
  function generate(from) {
    if (BUSY) return;
    var ta = d.getElementById('nc-text'); if (ta) C.text = ta.value.trim();
    var tg = readTargets();
    if (tg && !(tg.kcal > 0 && tg.p > 0 && tg.f > 0)) { toast(ERR.targets); return; }
    if (C.mode === 'finish' && !C.eaten.length && !from) { toast(ERR.eaten); return; }
    var body = { action: 'plan', mode: from ? (PLAN.mode || 'craving') : C.mode, request: C.text, opts: { taste: C.taste, meals: C.meals, days: C.days, maxTime: C.mode === 'quick' ? C.maxTime : undefined, budget: C.mode === 'budget' ? 'low' : undefined } };
    if (tg) body.targets = tg;
    if (from) { body.from = PLAN.id; body.request = C.text || PLAN.request; if (PLAN.eaten && PLAN.eaten.length) body.eaten = PLAN.eaten; body.slots = PLAN.meals.map(function (m) { return m.slot; }); if (PLAN.mode === 'mealprep') body.opts.days = PLAN.servings; }
    if (C.mode === 'finish' && !from) { body.eaten = C.eaten; body.slots = remainingSlots(); }
    BUSY = true; refreshGo(); setOut(loading()); track('nutrition_generate', { mode: body.mode });
    var o = d.getElementById('nc-out'); if (o && o.scrollIntoView) o.scrollIntoView({ behavior: 'smooth', block: 'start' });
    post(body).then(function (r) {
      BUSY = false; refreshGo();
      if (r.safety) { setOut(safetyCard(r.safety)); return; }
      if (r.done) { setOut('<div class="nc-note soft">' + L('You have practically reached your day already (', 'Svoj deň máš už prakticky splnený (') + fmt(r.eaten.kcal) + ' / ' + fmt(r.targets.kcal) + ' kcal). ' + L('If you’re hungry, reach for vegetables or a light protein snack.', 'Ak si hladná, siahni po zelenine alebo ľahkom bielkovinovom snacku.') + '</div>'); return; }
      PLAN = r.plan; OPEN = {}; EDIT = null; SWAP = null; OPEN[PLAN.id + ':0'] = true;
      setOut(planView()); loadDetails(0);
    }, fail);
  }
  function remainingSlots() {
    var h = new Date().getHours();
    var all = ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner'];
    var from = h < 10 ? 1 : h < 12 ? 2 : h < 15 ? 3 : h < 18 ? 4 : 4;
    return all.slice(from);
  }
  var detailsPending = {};
  function loadDetails(mi) {
    var m = PLAN && PLAN.meals[mi]; if (!m || m.details) return;
    var key = PLAN.id + ':' + mi; if (detailsPending[key]) return; detailsPending[key] = true;
    var pid = PLAN.id;
    post({ action: 'details', planId: pid, mi: mi }).then(function (r) {
      delete detailsPending[key];
      if (!PLAN || PLAN.id !== pid) return;
      PLAN.meals[mi].details = r.details; redrawMeal(mi);
    }, function (e) {
      delete detailsPending[key];
      var slot = root.querySelector('.nc-card[data-mi="' + mi + '"] [data-details-slot]');
      if (slot) slot.innerHTML = '<p class="muted">' + (ERR[e.code] || ERR.server) + (e.data && e.data.ref ? ' <small>[' + esc(String(e.code || '') + ' · ' + e.data.ref) + ']</small>' : '') + ' <button class="cl-link" data-act="details-retry">' + L('Try again', 'Skúsiť znova') + '</button></p>';
    });
  }
  // the same signature the server stores when a meal is saved to the cookbook (service.mjs: recipeSig)
  function recipeSig(m) { return JSON.stringify([m.name, m.servings || 1, m.items.map(function (it) { return [it.id, Math.round(it.g * 10) / 10]; }), (m.details && m.details.steps) || []]); }
  var SAVING = {}, SAVEERR = {};
  function savedRid(m) { return m.saved && m.saved.sig === recipeSig(m) ? m.saved.rid : null; }
  function saveBar(m, mi) {
    var sk = PLAN.id + ':' + mi, rid = savedRid(m);
    if (rid) return '<div class="nc-savebar"><button type="button" class="cl-btn nc-save done" data-act="fav" aria-live="polite">' + L('Saved ✓', 'Uložené ✓') + '</button><a class="nc-open" href="#cookbook" data-open-rid="' + esc(rid) + '">' + L('Open recipe', 'Otvoriť recept') + ' →</a></div>';
    return '<div class="nc-savebar"><button type="button" class="cl-btn nc-save" data-act="fav"' + (SAVING[sk] ? ' disabled' : '') + '>' + (SAVING[sk] ? L('Saving…', 'Ukladám…') : SAVEERR[sk] ? '↻ ' + L('Try saving again', 'Skúsiť uložiť znova') : L('Save to my cookbook', 'Uložiť do mojej kuchárky')) + '</button>' +
      (SAVEERR[sk] ? '<p class="nc-saveerr" role="alert">' + L('It didn’t save. The recipe stays here, just try again.', 'Nepodarilo sa uložiť. Recept ti tu zostáva, skús to znova.') + '</p>' : '') + '</div>';
  }
  function saveMeal(mi) {
    var m = PLAN.meals[mi], sk = PLAN.id + ':' + mi; if (!m || SAVING[sk]) return;
    SAVING[sk] = true; SAVEERR[sk] = false; redrawMeal(mi);
    post({ action: 'save-recipe', planId: PLAN.id, mi: mi }).then(function (r) {
      SAVING[sk] = false; var rc = r.recipe;
      if (!m.details && rc.details) m.details = rc.details;
      m.saved = { rid: rc.id, sig: recipeSig(m) }; SAVED[sk] = true;
      if (BOOK && !BOOK.some(function (x) { return x.id === rc.id; })) BOOK = null;
      ls.set('nc_pend_save', null); redrawMeal(mi);
      toast(r.existing ? L('Already in your cookbook.', 'Tento recept už v kuchárke máš.') : L('Saved to your cookbook.', 'Uložené do tvojej kuchárky.'));
    }, function (er) {
      SAVING[sk] = false;
      if (er && er.status === 401) { ls.set('nc_pend_save', JSON.stringify({ planId: PLAN.id, mi: mi, t: Date.now() })); TOKEN = null; ls.set('nia_club_t', null); location.href = CFG.members; return; }
      SAVEERR[sk] = true; redrawMeal(mi); toast(ERR[er && er.code] || ERR.server);
    });
  }
  function bookScroll() {
    var pn = d.getElementById('nc-pane'), tb = root.querySelector('.nc-tabs');   // the tab bar is sticky: measure the pane under it
    if (pn) w.scrollTo(0, Math.max(0, pn.getBoundingClientRect().top + w.pageYOffset - (tb ? tb.offsetHeight : 0) - 90));
  }
  function openSaved(rid) {
    TAB = 'book'; BK.open = rid; BK.own = false; BK.swap = null; BOOK = null; EDIT = null; SWAP = null;
    BK.scrollTo = true; pane(); bookScroll(); loadBook();
  }
  function redrawMeal(mi) {
    var el = root.querySelector('.nc-card[data-mi="' + mi + '"]'); if (!el) return;
    var tmp = d.createElement('div'); tmp.innerHTML = mealCard(PLAN.meals[mi], mi); el.replaceWith(tmp.firstChild);
  }
  function redrawPlan() { setOut(planView()); }
  function planAction(body, after) {
    body.planId = PLAN.id;
    return post(body).then(function (r) { if (r.safety) { setOut(safetyCard(r.safety)); return; } if (r.plan) PLAN = r.plan; if (after) after(r); redrawPlan(); return r; }, function (e) { toast(ERR[e.code] || ERR.server); });
  }

  /* ---------------------------------------------------------------- cookbook */
  var BQ = '', BC = 'all';
  function loadBook() {
    Promise.all([api('GET', 'what=book'), api('GET', 'what=history')]).then(function (r) { BOOK = r[0].book; HIST = r[1].history; if (TAB === 'book') { d.getElementById('nc-pane').innerHTML = bookPane(); if (BK.scrollTo) { BK.scrollTo = false; bookScroll(); } } else if (TAB === 'today') { var en = root.querySelector('.nc-entry'); if (en) en.outerHTML = eoEntry(); } }, function () { toast(ERR.server); });
  }
  /* ================================================================ EAT OUT WITH NIA */
  var EO = { files: [], text: '', dish: '', craving: '', opts: { starter: false, dessert: false, wine: false, courses: 1, noCount: false }, res: null, busy: false };
  var EOK = 'nc_eaten_' + new Date().toISOString().slice(0, 10);
  try { var _e = JSON.parse(ls.get(EOK) || 'null'); if (_e && _e.length) C.eaten = _e; } catch (e) {}
  function saveEaten() { ls.set(EOK, C.eaten.length ? JSON.stringify(C.eaten) : null); }
  ERR.file_type = L('Use a photo (JPG, PNG, WEBP) or a PDF.', 'Použi fotku (JPG, PNG, WEBP) alebo PDF.');
  ERR.file_large = L('That file is too large. Take a photo instead or upload fewer pages.', 'Súbor je príliš veľký. Odfoť lístok alebo nahraj menej strán.');
  ERR.eatout_empty = L('Add a photo of the menu, paste the text or name a dish.', 'Pridaj fotku lístka, vlož text alebo napíš názov jedla.');
  ERR.eatout_none = L('I couldn’t read any dishes. Try a sharper photo or paste the text.', 'Nenašla som žiadne jedlá. Skús ostrejšiu fotku alebo vlož text.');
  ERR.too_many = L('Your cookbook is full (300 recipes).', 'Kuchárka je plná (300 receptov).');
  var rng = function (a, b, u) { return EO.res && EO.res.noCount ? '' : (Math.round(a) === Math.round(b) ? fmt(a) : fmt(a) + '–' + fmt(b)) + (u || ''); };
  function eoEntry() {
    return '<div class="nc-entry"><button type="button" class="nc-ent eo" data-tab="eatout"><span class="nc-ent-art" aria-hidden="true">' + ART.eat + '</span><span class="cl-eb">EAT OUT WITH NIA</span><b>' + L('Your goals. Any restaurant.', 'Tvoje ciele. Akákoľvek reštaurácia.') + '</b><small>' + L('Photograph the menu, NIA picks for you', 'Odfoť lístok, NIA ti vyberie') + ' →</small></button>' +
      '<button type="button" class="nc-ent bk" data-tab="book"><span class="nc-ent-art" aria-hidden="true">' + ART.book + '</span><span class="cl-eb">NIA COOKBOOK</span><b>' + L('Your taste. Your recipes.', 'Tvoja chuť. Tvoje recepty.') + '</b><small>' + (BOOK ? BOOK.length + ' ' + L('recipes', 'receptov') : L('Your own collection', 'Tvoja vlastná zbierka')) + ' →</small></button></div>';
  }
  var ART = {
    eat: '<svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="58" y="10" width="40" height="56" rx="3"/><path d="M66 22h24M66 30h18M66 38h22M66 46h16M66 54h20"/><circle cx="34" cy="44" r="20"/><circle cx="34" cy="44" r="13"/><path d="M8 24v18M12 24v18M8 33h4M10 42v26M106 24c-3 6-3 14 0 18v26"/></svg>',
    book: '<svg viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M60 18c-10-6-26-7-40-4v52c14-3 30-2 40 4 10-6 26-7 40-4V14c-14-3-30-2-40 4z"/><path d="M60 18v52M28 28h22M28 36h18M28 44h20M70 28c6 0 12 4 12 10s-6 10-12 10M88 24v24"/></svg>'
  };
  function eatoutPane() {
    var h = '<section class="nc-eo"><div class="nc-eo-hero"><span class="nc-ent-art" aria-hidden="true">' + ART.eat + '</span><p class="cl-eb">EAT OUT WITH NIA</p><h2 class="h-m">' + L('Your goals. Your lifestyle. <em>Any restaurant.</em>', 'Tvoje ciele. Tvoj životný štýl. <em>Akákoľvek reštaurácia.</em>') + '</h2>' +
      '<p class="muted">' + L('Photograph the menu or type what you are considering. NIA suggests three dishes for your day.', 'Odfoť jedálny lístok alebo napíš, čo zvažuješ. NIA ti navrhne tri jedlá, ktoré sa hodia do tvojho dňa.') + '</p></div>' +
      '<div class="nc-eo-in"><div class="nc-eo-up">' +
      (CAM_OK ? '<button type="button" class="cl-btn sm" data-eo="cam">' + L('Take a photo', 'Odfotiť lístok') + '</button>' : '<label class="cl-btn sm"><input type="file" accept="image/*" data-eo-file hidden>' + L('Take a photo', 'Odfotiť lístok') + '</label>') +
      '<label class="cl-btn gh sm"><input type="file" accept="image/*,application/pdf" multiple data-eo-file hidden>' + L('Upload photos or PDF', 'Nahrať fotky alebo PDF') + '</label></div>' +
      (EO.files.length ? '<ul class="nc-eo-files">' + EO.files.map(function (f, i) { return '<li>' + (f.thumb ? '<img src="' + f.thumb + '" alt="">' : '<span class="pdf">PDF</span>') + '<span>' + esc(f.name) + '</span><button type="button" data-eo="rm" data-i="' + i + '" aria-label="' + L('Remove', 'Odstrániť') + '">×</button></li>'; }).join('') + '</ul>' : '') +
      '<details class="nc-eo-more"' + (EO.text ? ' open' : '') + '><summary>' + L('Or paste the menu text', 'Alebo vlož text lístka') + '</summary><textarea class="cl-in" data-eo-in="text" maxlength="4000" rows="4" placeholder="' + L('Paste the menu…', 'Vlož jedálny lístok…') + '">' + esc(EO.text) + '</textarea></details>' +
      '<div class="nc-grid2"><label class="cl-f"><span>' + L('A dish you are considering', 'Jedlo, ktoré zvažuješ') + '</span><input class="cl-in" data-eo-in="dish" maxlength="120" value="' + esc(EO.dish) + '" placeholder="' + L('e.g. carbonara', 'napr. carbonara') + '"></label>' +
      '<label class="cl-f"><span>' + L('What you feel like', 'Na čo máš chuť') + '</span><input class="cl-in" data-eo-in="craving" maxlength="160" value="' + esc(EO.craving) + '" placeholder="' + L('e.g. something creamy', 'napr. niečo krémové') + '"></label></div>' +
      '<div class="nc-chips" role="group" aria-label="' + L('Options', 'Možnosti') + '">' +
      [['starter', L('A starter too', 'Chcem predjedlo')], ['dessert', L('Dessert too', 'Chcem aj dezert')], ['wine', L('A glass of wine', 'Pohár vína')], ['c2', L('Two courses', 'Dvojchodové menu')], ['c3', L('Three courses', 'Trojchodové menu')], ['noCount', L('No counting today, just help me choose', 'Dnes nepočítam, iba mi pomôž vybrať')]].map(function (o) {
        var on = o[0] === 'c2' ? EO.opts.courses === 2 : o[0] === 'c3' ? EO.opts.courses === 3 : EO.opts[o[0]];
        return '<button type="button" data-eo-opt="' + o[0] + '" aria-pressed="' + !!on + '">' + o[1] + '</button>';
      }).join('') + '</div>' +
      (C.eaten.length ? '<p class="muted" style="margin:4px 0 0">' + L('Counted as already eaten today: ', 'Počítam s tým, čo si dnes už zjedla: ') + C.eaten.length + ' ' + L('items', 'položiek') + '</p>' : '') +
      '<div class="cl-btns"><button type="button" class="cl-btn" data-eo="go"' + (EO.busy ? ' disabled' : '') + '>' + (EO.busy ? L('Reading the menu…', 'Čítam jedálny lístok…') : L('Help me choose', 'Pomôž mi vybrať')) + '</button></div></div>' +
      '<div id="nc-eo-out" aria-live="polite">' + (EO.busy ? '<div class="nc-skel" style="height:180px"></div><div class="nc-skel" style="height:180px"></div>' : EO.res ? eoResult() : '') + '</div></section>';
    return h;
  }
  /* In-page camera: live preview and a shutter, so it does not depend on the phone's photo picker. */
  var CAM_OK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext);
  var CAM = null;
  function camOpen() {
    if (EO.files.length >= 3) return toast(L('Up to 3 photos.', 'Najviac 3 fotky.'));
    CAM = { el: d.createElement('div'), stream: null, n: 0 };
    CAM.el.className = 'nc-cam'; CAM.el.setAttribute('role', 'dialog'); CAM.el.setAttribute('aria-modal', 'true'); CAM.el.setAttribute('aria-label', L('Camera', 'Fotoaparát'));
    CAM.el.innerHTML = '<video playsinline autoplay muted></video><div class="nc-cam-hint">' + L('Fit the menu in the frame, hold still.', 'Daj celý lístok do záberu a podrž telefón v pokoji.') + '</div>' +
      '<div class="nc-cam-bar"><button type="button" class="nc-cam-x" data-cam="close">' + L('Done', 'Hotovo') + '</button><button type="button" class="nc-cam-shot" data-cam="shot" aria-label="' + L('Take photo', 'Odfotiť') + '"></button><span class="nc-cam-n" aria-live="polite"></span></div><div class="nc-cam-flash"></div>';
    d.body.appendChild(CAM.el); d.documentElement.classList.add('nc-cooking');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false }).then(function (st) {
      if (!CAM) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      CAM.stream = st; var v = CAM.el.querySelector('video'); v.srcObject = st; var p = v.play(); if (p && p.catch) p.catch(function () {});
    }, function (er) {
      camClose();
      toast(er && er.name === 'NotAllowedError' ? L('Camera access is blocked. Choose a photo from your library instead.', 'Prístup ku kamere je zablokovaný. Vyber fotku z knižnice.') : L('The camera could not start. Choose a photo from your library instead.', 'Kamera sa nespustila. Vyber fotku z knižnice.'));
      var f = root.querySelector('input[data-eo-file]'); if (f) f.click();
    });
  }
  function camShot() {
    var v = CAM && CAM.el.querySelector('video'); if (!v || !v.videoWidth) return;
    var k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight)), cv = d.createElement('canvas');
    cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k); cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height);
    var q = 0.82, out = cv.toDataURL('image/jpeg', q); while (out.length > 1.4e6 && q > 0.4) { q -= 0.1; out = cv.toDataURL('image/jpeg', q); }
    var tc = d.createElement('canvas'), tk = 96 / Math.max(cv.width, cv.height); tc.width = cv.width * tk; tc.height = cv.height * tk; tc.getContext('2d').drawImage(cv, 0, 0, tc.width, tc.height);
    EO.files.push({ name: L('Photo ', 'Fotka ') + (EO.files.length + 1), data: out.split(',')[1], thumb: tc.toDataURL('image/jpeg', 0.7) });
    CAM.n++; var fl = CAM.el.querySelector('.nc-cam-flash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on');
    CAM.el.querySelector('.nc-cam-n').textContent = EO.files.length + ' / 3';
    try { navigator.vibrate && navigator.vibrate(20); } catch (e) {}
    if (EO.files.length >= 3) camClose();
  }
  function camClose() {
    if (!CAM) return;
    if (CAM.stream) CAM.stream.getTracks().forEach(function (t) { t.stop(); });
    CAM.el.remove(); d.documentElement.classList.remove('nc-cooking'); CAM = null; eoDraw();
  }
  d.addEventListener('click', function (e) { var b = e.target.closest('[data-cam]'); if (!b || !CAM) return; if (b.getAttribute('data-cam') === 'shot') camShot(); else camClose(); });
  d.addEventListener('keydown', function (e) { if (CAM && e.key === 'Escape') camClose(); });
  var KIND = { top: ['NIA’S TOP PICK', L('Best for your goals today', 'Najlepšie sa hodí k tvojim cieľom')], protein: ['HIGH PROTEIN PICK', L('The most protein', 'Najviac bielkovín')], craving: ['FOLLOW YOUR CRAVINGS', L('What you feel like; the rest of the day can adapt', 'To, na čo máš chuť; zvyšok dňa sa prispôsobí')] };
  function eoDish(p, i, extra) {
    var nc = EO.res.noCount;
    return '<article class="nc-eo-card' + (p.kind === 'top' ? ' top' : '') + '" data-eo-i="' + i + '"' + (extra ? ' data-eo-x="1"' : '') + '>' +
      (p.kind ? '<p class="cl-eb">' + KIND[p.kind][0] + '</p>' : '<p class="cl-eb">' + (p.course === 'dessert' ? L('Dessert', 'Dezert') : L('Starter', 'Predjedlo')) + '</p>') +
      '<h3>' + esc(p.name) + '</h3>' + (p.orig && p.orig !== p.name ? '<p class="nc-eo-orig">' + esc(p.orig) + '</p>' : '') + (p.desc ? '<p class="muted">' + esc(p.desc) + '</p>' : '') +
      (nc ? '' : '<div class="nc-eo-mac"><div><b>' + rng(p.lo.kcal, p.hi.kcal) + '</b><span>kcal</span></div><div><b>' + rng(p.lo.p, p.hi.p, ' g') + '</b><span>' + L('protein', 'bielk.') + '</span></div><div><b>' + rng(p.lo.c, p.hi.c, ' g') + '</b><span>' + L('carbs', 'sach.') + '</span></div><div><b>' + rng(p.lo.f, p.hi.f, ' g') + '</b><span>' + L('fat', 'tuky') + '</span></div></div>') +
      (p.why ? '<p class="nc-eo-why">' + esc(p.why) + '</p>' : '') +
      (p.tweaks && p.tweaks.length ? '<p class="nc-eo-tw"><b>' + L('Ask for: ', 'Môžeš si vypýtať: ') + '</b>' + p.tweaks.map(esc).join(' · ') + '</p>' : '') +
      (p.unsure && p.unsure.length ? '<p class="nc-eo-un">' + L('Least certain: ', 'Najmenej isté: ') + p.unsure.map(esc).join(', ') + L(' — the range allows for it.', ' — rozpätie s tým počíta.') + '</p>' : '') +
      (p.allergens && p.allergens.length ? '<p class="nc-al"><b>' + L('Likely allergens', 'Pravdepodobné alergény') + ':</b> ' + p.allergens.map(function (a) { return AL[a] || a; }).join(', ') + '</p>' : '') +
      (p.conflicts && p.conflicts.length ? '<p class="nc-note warn" style="margin:8px 0">' + L('This may clash with your profile (allergy or diet). Check with the staff.', 'Môže to kolidovať s tvojím profilom (alergia alebo diéta). Over si to u obsluhy.') + '</p>' : '') +
      (!nc && p.after ? '<p class="nc-eo-after">' + L('After this you have roughly ', 'Po tomto jedle ti dnes zostane približne ') + '<b>' + fmt(Math.max(0, p.after.kcal)) + ' kcal</b> · ' + L('P', 'B') + ' ' + fmt(Math.max(0, p.after.p)) + ' g</p>' : '') +
      '<div class="nc-acts"><button class="nc-act" data-eo="add">' + L('Add to my day', 'Pridať do môjho dňa') + '</button><button class="nc-act" data-eo="rebalance">' + L('Rebalance my day', 'Prepočítať zvyšok dňa') + '</button><button class="nc-act" data-eo="save">' + L('Save for later', 'Uložiť na neskôr') + '</button><button class="nc-act" data-eo="home">' + L('Make it at home', 'Uvariť doma') + '</button></div></article>';
  }
  function eoResult() {
    var r = EO.res, h = '<div class="nc-note soft" style="margin:18px 0 6px">' + (r.noCount ? L('No numbers today, as you asked. NIA chose by your goals and what you feel like.', 'Dnes bez čísel, ako si chcela. NIA vyberala podľa tvojich cieľov a chuti.') : L('Restaurant values are estimates: portion size, oil and sauces are not known, so you see a range. Calculated from USDA data for the likely ingredients.', 'Hodnoty jedál z reštaurácie sú orientačný odhad: veľkosť porcie, olej ani omáčky nepoznáme, preto vidíš rozpätie. Počítané z údajov USDA pre pravdepodobné suroviny.')) + '</div>';
    if (r.hasAllergies || r.allergyNote) h += '<div class="nc-note warn">' + (r.allergyNote ? esc(r.allergyNote) + ' ' : '') + L('With allergies, always confirm ingredients and cross-contamination with the restaurant staff.', 'Pri alergiách si suroviny aj možnú krížovú kontamináciu vždy over priamo u obsluhy.') + '</div>';
    h += r.picks.map(function (p, i) { return eoDish(p, i); }).join('');
    if (r.extras.length || r.wine) {
      var all = [r.picks[0]].concat(r.extras), lo = 0, hi = 0;
      all.forEach(function (x) { lo += x.lo.kcal; hi += x.hi.kcal; }); if (r.wine) { lo += r.wine.lo.kcal; hi += r.wine.hi.kcal; }
      h += '<h3 class="h-m" style="margin:24px 0 10px;font-size:24px">' + L('To go with it', 'K tomu') + '</h3>' + r.extras.map(function (p, i) { return eoDish(p, i, true); }).join('') +
        (r.wine ? '<article class="nc-eo-card"><p class="cl-eb">' + L('Wine', 'Víno') + '</p><h3>' + esc(r.wine.name) + '</h3>' + (r.noCount ? '' : '<p class="muted">' + rng(r.wine.lo.kcal, r.wine.hi.kcal, ' kcal') + '</p>') + '<div class="nc-acts"><button class="nc-act" data-eo="add-wine">' + L('Add to my day', 'Pridať do môjho dňa') + '</button></div></article>' : '') +
        (r.noCount ? '' : '<p class="nc-eo-after">' + L('Whole meal with the top pick: about ', 'Celé jedlo s top voľbou: približne ') + '<b>' + rng(lo, hi, ' kcal') + '</b>.</p>');
    }
    return h;
  }
  function eoPick(b) { var c = b.closest('[data-eo-i]'); if (!c) return null; var i = +c.getAttribute('data-eo-i'); return c.hasAttribute('data-eo-x') ? EO.res.extras[i] : EO.res.picks[i]; }
  function eoAdd(p) {
    C.eaten.push({ custom: { kcal: p.mid.kcal, p: p.mid.p, f: p.mid.f, c: p.mid.c, fib: p.mid.fib || 0 }, name: (p.name || '').slice(0, 60) });
    saveEaten();
  }
  // Photos are made smaller in the browser before upload (max 1600 px, JPEG); a PDF goes as it is.
  function shrink(file) {
    return new Promise(function (res, rej) {
      if (file.type === 'application/pdf') { if (file.size > 3e6) return rej({ code: 'file_large' }); var fr = new FileReader(); fr.onload = function () { res({ name: file.name, data: String(fr.result).split(',')[1] }); }; fr.onerror = rej; fr.readAsDataURL(file); return; }
      if (!/^image\//.test(file.type)) return rej({ code: 'file_type' });
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1600 / Math.max(img.width, img.height)), cv = d.createElement('canvas');
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        var q = 0.8, out = cv.toDataURL('image/jpeg', q); while (out.length > 1.4e6 && q > 0.4) { q -= 0.1; out = cv.toDataURL('image/jpeg', q); }
        var tc = d.createElement('canvas'), tk = 96 / Math.max(cv.width, cv.height); tc.width = cv.width * tk; tc.height = cv.height * tk; tc.getContext('2d').drawImage(cv, 0, 0, tc.width, tc.height);
        res({ name: file.name || 'foto.jpg', data: out.split(',')[1], thumb: tc.toDataURL('image/jpeg', 0.7) });
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej({ code: 'file_type' }); };
      img.src = url;
    });
  }
  function eoDraw() { if (TAB === 'eatout') { var y = w.scrollY; d.getElementById('nc-pane').innerHTML = eatoutPane(); w.scrollTo(0, y); } }
  root.addEventListener('change', function (e) {
    var t = e.target; if (!t.hasAttribute || !t.hasAttribute('data-eo-file')) return;
    var fs = Array.prototype.slice.call(t.files || []); t.value = '';
    Promise.all(fs.slice(0, 3 - EO.files.length).map(shrink)).then(function (a) { EO.files = EO.files.concat(a).slice(0, 3); eoDraw(); }, function (er) { toast(ERR[er && er.code] || ERR.file_type); });
  });
  root.addEventListener('input', function (e) { var t = e.target; if (t.hasAttribute && t.hasAttribute('data-eo-in')) EO[t.getAttribute('data-eo-in')] = t.value; });
  root.addEventListener('click', function (e) {
    var o = e.target.closest('[data-eo-opt]');
    if (o) { var k = o.getAttribute('data-eo-opt'); if (k === 'c2' || k === 'c3') { var n = k === 'c2' ? 2 : 3; EO.opts.courses = EO.opts.courses === n ? 1 : n; } else EO.opts[k] = !EO.opts[k]; eoDraw(); return; }
    var b = e.target.closest('[data-eo]'); if (!b) return;
    var a = b.getAttribute('data-eo');
    if (a === 'rm') { EO.files.splice(+b.getAttribute('data-i'), 1); return eoDraw(); }
    if (a === 'cam') return camOpen();
    if (a === 'go') {
      if (EO.busy) return;
      if (!EO.files.length && !EO.text.trim() && !EO.dish.trim() && !EO.craving.trim()) return toast(ERR.eatout_empty);
      EO.busy = true; EO.res = null; eoDraw(); var bo = d.getElementById('nc-eo-out'); if (bo) bo.scrollIntoView({ behavior: 'smooth', block: 'center' }); track('eatout_go', { files: EO.files.length });
      post({ action: 'eatout', files: EO.files.map(function (f) { return { data: f.data }; }), text: EO.text, dish: EO.dish, craving: EO.craving, opts: EO.opts, eaten: C.eaten }).then(function (r) {
        EO.busy = false; if (r.safety) { EO.res = null; eoDraw(); d.getElementById('nc-eo-out').innerHTML = safetyCard(r.safety); return; }
        EO.res = r; eoDraw(); var out = d.getElementById('nc-eo-out'); if (out) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, function (er) {
        EO.busy = false; eoDraw(); if (er && er.status === 401) return fail(er);
        var msg = (ERR[er && er.code] || ERR.server), ref = ((er && er.code) || '?') + (er && er.status ? ' ' + er.status : '') + (er && er.data && er.data.ref ? ' · ' + er.data.ref : '');
        var out = d.getElementById('nc-eo-out'); if (out) { out.innerHTML = '<div class="nc-note warn" style="margin-top:16px"><b>' + esc(msg) + '</b><br><span class="muted" style="font-size:12px">[' + esc(ref) + ']</span></div>'; out.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      });
      return;
    }
    if (a === 'add-wine') { var wv = EO.res.wine; eoAdd({ name: wv.name, mid: wv.mid }); return toast(L('Added to your day.', 'Pridané do tvojho dňa.')); }
    var p = eoPick(b); if (!p) return;
    if (a === 'add') { eoAdd(p); b.textContent = L('Added ✓', 'Pridané ✓'); b.disabled = true; return toast(L('Added to today. Rebalance your day whenever you like.', 'Pridané do dnešného dňa. Zvyšok dňa môžeš prepočítať kedykoľvek.')); }
    if (a === 'rebalance') { eoAdd(p); C.mode = 'finish'; TAB = 'today'; render(); w.scrollTo({ top: 0 }); return generate(); }
    if (a === 'save' || a === 'home') {
      b.disabled = true; var t0 = b.textContent; b.textContent = a === 'home' ? L('Writing the recipe…', 'Píšem recept…') : L('Saving…', 'Ukladám…');
      post({ action: a === 'save' ? 'eatout-save' : 'eatout-home', dish: { name: p.name, orig: p.orig, items: p.items, tweaks: p.tweaks, taste: p.course === 'dessert' ? 'sweet' : 'savory' }, slot: p.course === 'dessert' ? 'snack2' : 'dinner' }).then(function (r) {
        if (BOOK) BOOK.unshift(r.recipe); b.textContent = a === 'home' ? L('In your cookbook ✓', 'V kuchárke ✓') : L('Saved ✓', 'Uložené ✓'); b.classList.add('nc-saved-pop');
        toast(a === 'home' ? L('Home version saved to your cookbook.', 'Domáca verzia je v tvojej kuchárke.') : L('Saved to your cookbook.', 'Uložené do kuchárky.'));
      }, function (er) { b.disabled = false; b.textContent = t0; toast((ERR[er && er.code] || ERR.server) + ' [' + ((er && er.code) || '?') + ']'); });
    }
  });

  /* ================================================================ NIA COOKBOOK */
  var BK = { open: null, own: false, swap: null, kcalAsk: false }, PH = {};
  var BCATS = [['all', L('All', 'Všetko')], ['fav', L('My favourites', 'Obľúbené')], ['breakfast', L('Breakfast', 'Raňajky')], ['lunch', L('Lunch', 'Obed')], ['dinner', L('Dinner', 'Večera')], ['snack', L('Snacks', 'Snacky')], ['dessert', L('Desserts', 'Dezerty')], ['protein', 'High protein'], ['sweet', 'Sweet cravings'], ['quick', 'Quick & easy'], ['mealprep', 'Meal prep'], ['comfort', 'Healthy comfort'], ['restaurant', L('Restaurant inspired', 'Z reštaurácie')], ['own', L('My own recipes', 'Moje recepty')]];
  function rT(r) { return r.totals || totalsOf(r.items); }
  function inCat(r, c) {
    var t = rT(r), tg = r.tags || [];
    switch (c) {
      case 'all': return true;
      case 'fav': return !!r.fav;
      case 'snack': return /^snack/.test(r.cat) || tg.indexOf('snack') >= 0;
      case 'dessert': return tg.indexOf('dessert') >= 0 || (r.taste === 'sweet' && /^snack/.test(r.cat));
      case 'protein': return tg.indexOf('protein') >= 0 || (t.kcal > 0 && t.p * 4 / t.kcal >= 0.3);
      case 'sweet': return r.taste === 'sweet' || tg.indexOf('sweet') >= 0;
      case 'quick': return (r.time || 99) <= 15 || tg.indexOf('quick') >= 0;
      case 'mealprep': return (r.servings || 1) > 1 || tg.indexOf('mealprep') >= 0;
      case 'comfort': return tg.indexOf('comfort') >= 0;
      case 'restaurant': return r.source === 'restaurant';
      case 'own': return r.source === 'own';
      default: return c.indexOf('col:') === 0 ? (r.collections || []).indexOf(c.slice(4)) >= 0 : r.cat === c || tg.indexOf(c) >= 0;
    }
  }
  function photo(r, cls) {
    if (!r.photo) return '<div class="' + cls + ' art' + (r.taste === 'sweet' ? ' sweet' : '') + '">' + motif({ slot: r.cat, taste: r.taste }) + '</div>';
    if (PH[r.id]) return '<div class="' + cls + '"><img src="' + PH[r.id] + '" alt="' + esc(r.name) + '"></div>';
    api('GET', 'what=photo&id=' + encodeURIComponent(r.id)).then(function (p) { PH[r.id] = 'data:' + p.type + ';base64,' + p.data; d.querySelectorAll('[data-ph="' + r.id + '"]').forEach(function (el) { el.innerHTML = '<img src="' + PH[r.id] + '" alt="' + esc(r.name) + '">'; }); }, function () {});
    return '<div class="' + cls + '" data-ph="' + esc(r.id) + '"></div>';
  }
  function stars(n, edit) { var s = ''; for (var i = 1; i <= 5; i++) s += edit ? '<button type="button" data-bk="rate" data-n="' + i + '" aria-label="' + i + ' / 5" aria-pressed="' + (i <= n) + '">★</button>' : '<i class="' + (i <= n ? 'on' : '') + '">★</i>'; return '<span class="nc-stars">' + s + '</span>'; }
  function curated() {
    if (!BOOK || BOOK.length < 3) return '';
    var now = Date.now(), out = [], used = {};
    var add = function (r, why) { if (r && !used[r.id] && out.length < 3) { used[r.id] = 1; out.push([r, why]); } };
    BOOK.filter(function (r) { return r.fav && (!r.cookedAt || now - r.cookedAt > 14 * 864e5); }).slice(0, 1).forEach(function (r) { add(r, L('A favourite you haven’t cooked for a while', 'Obľúbený recept, ktorý si dlho nevarila')); });
    var favs = ((PROFILE && PROFILE.favorites) || '').toLowerCase().split(/[,;]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 2; });
    BOOK.forEach(function (r) { if (favs.length && r.items.some(function (it) { var n = fname(it.id).toLowerCase(); return favs.some(function (f) { return n.indexOf(f) >= 0 || f.indexOf(n) >= 0; }); })) add(r, L('With foods you love', 'S tvojimi obľúbenými surovinami')); });
    BOOK.slice().sort(function (a, b) { var x = rT(a), y = rT(b); return (y.p / Math.max(1, y.kcal)) - (x.p / Math.max(1, x.kcal)); }).slice(0, 2).forEach(function (r) { add(r, L('Most protein per calorie', 'Najviac bielkovín na kalóriu')); });
    BOOK.filter(function (r) { return (r.rating || 0) >= 4; }).forEach(function (r) { add(r, L('You rated it highly', 'Hodnotila si ho vysoko')); });
    if (!out.length) return '';
    return '<section class="nc-cur"><p class="cl-eb">Curated for you by NIA</p><p class="muted" style="margin:-4px 0 12px;font-size:13px">' + L('Chosen from your own cookbook, favourites and ratings.', 'Vybrané z tvojej kuchárky, obľúbených surovín a hodnotení.') + '</p><div class="nc-cur-row">' +
      out.map(function (x) { return '<button type="button" class="nc-cur-c" data-bk="open" data-id="' + esc(x[0].id) + '">' + photo(x[0], 'nc-cur-ph') + '<small>' + esc(x[1]) + '</small><b>' + esc(x[0].name) + '</b></button>'; }).join('') + '</div></section>';
  }
  function bookPane() {
    if (!BOOK) return '<div class="nc-skel"></div><div class="nc-skel"></div>';
    if (BK.own) return ownForm();
    if (BK.open) { var r = BOOK.filter(function (x) { return x.id === BK.open; })[0]; if (r) return bookDetail(r); BK.open = null; }
    var cols = []; BOOK.forEach(function (r) { (r.collections || []).forEach(function (c) { if (cols.indexOf(c) < 0) cols.push(c); }); });
    var cats = BCATS.concat(cols.map(function (c) { return ['col:' + c, '✦ ' + c]; }));
    var q = BQ.toLowerCase();
    var list = BOOK.filter(function (r) { return inCat(r, BC) && (!q || r.name.toLowerCase().indexOf(q) >= 0 || (r.note || '').toLowerCase().indexOf(q) >= 0 || r.items.some(function (it) { return fname(it.id).toLowerCase().indexOf(q) >= 0; })); });
    var h = '<header class="nc-bk-head"><p class="cl-eb">NIA COOKBOOK</p><h2 class="h-m">' + L('Your taste. Your recipes. <em>Your own collection.</em>', 'Tvoja chuť. Tvoje recepty. <em>Tvoja vlastná zbierka.</em>') + '</h2><button type="button" class="cl-btn sm" data-bk="new">+ ' + L('My own recipe', 'Vlastný recept') + '</button></header>' +
      '<div class="nc-search"><input class="cl-in" type="search" id="nc-bq" placeholder="' + L('Search recipes, ingredients or notes', 'Hľadaj recept, surovinu alebo poznámku') + '" value="' + esc(BQ) + '"></div>' +
      '<div class="nc-chips nc-bk-cats" role="group">' + cats.map(function (c) { return '<button type="button" data-bc="' + esc(c[0]) + '" aria-pressed="' + (BC === c[0]) + '">' + esc(c[1]) + '</button>'; }).join('') + '</div>';
    if (!BOOK.length) return h + '<div class="nc-empty"><h3>' + L('Your cookbook is waiting.', 'Tvoja kuchárka čaká.') + '</h3><p>' + L('Save a recipe from your menu, a restaurant dish from Eat out, or write your own.', 'Ulož recept z menu, jedlo z reštaurácie alebo si napíš vlastný.') + '</p></div>';
    if (BC === 'all' && !q) h += curated();
    if (!list.length) h += '<p class="muted">' + L('No recipe matches.', 'Žiadny recept nesedí.') + '</p>';
    else h += '<div class="nc-bk-grid">' + list.map(function (r) {
      var t = rT(r);
      return '<button type="button" class="nc-bk-card" data-bk="open" data-id="' + esc(r.id) + '">' + photo(r, 'nc-bk-ph') + (r.fav ? '<span class="nc-fav on" aria-label="' + L('Favourite', 'Obľúbený') + '">♥</span>' : '') +
        '<span class="nc-bk-meta"><span class="nc-sl">' + esc(r.source === 'restaurant' ? L('Restaurant inspired', 'Z reštaurácie') : r.source === 'own' ? L('My recipe', 'Môj recept') : (SLOT[r.cat] || r.cat)) + '</span><b>' + esc(r.name) + '</b>' +
        '<span class="nc-mm">' + (r.estimate ? '≈ ' : '') + fmt(t.kcal) + ' kcal · ' + L('P', 'B') + ' ' + fmt(t.p) + ' g' + (r.time ? ' · ' + r.time + ' min' : '') + '</span>' + (r.rating ? stars(r.rating) : '') + '</span></button>';
    }).join('') + '</div>';
    h += '<h2 class="h-m" style="margin:34px 0 12px;font-size:26px">' + L('History', 'História menu') + '</h2>';
    if (!HIST || !HIST.length) h += '<p class="muted">' + L('Your menus will appear here.', 'Tu sa objavia tvoje menu.') + '</p>';
    else h += '<ul class="nc-hist">' + HIST.map(function (p) {
      return '<li><span><span class="t">' + esc(fmtShort(p.createdAt)) + ' · ' + esc((MODES.filter(function (m) { return m[0] === p.mode; })[0] || ['', p.mode])[1]) + '</span><br><span class="muted">' + esc(p.meals.join(' · ')) + (p.totals ? ' · ' + fmt(p.totals.kcal) + ' kcal' : '') + '</span></span>' +
        '<span class="cl-btns" style="margin:0"><button class="nc-act" data-open-plan="' + esc(p.id) + '">' + L('Open', 'Otvoriť') + '</button><button class="nc-act" data-restore="' + esc(p.id) + '">' + L('Use again', 'Použiť znova') + '</button></span></li>';
    }).join('') + '</ul>';
    return h;
  }
  function bookDetail(r) {
    var t = rT(r), sv = r.servings || 1, dt = r.details, ck = null;
    if (dt && dt.steps && dt.steps.filter(Boolean).length) { ck = 'b' + r.id; COOK[ck] = { name: r.name, serv: sv, items: r.items.map(function (it) { return { n: fname(it.id), g: it.g }; }), steps: dt.steps.filter(Boolean), tip: dt.tip, bookId: r.id }; }
    var sel = function (v, l) { return '<button type="button" class="nc-ctl" data-bk="' + v + '">' + l + '</button>'; };
    return '<article class="nc-bk-d" data-rid="' + esc(r.id) + '"><button type="button" class="cl-link" data-bk="back">← ' + L('Cookbook', 'Kuchárka') + '</button>' +
      '<div class="nc-bk-hero">' + photo(r, 'nc-bk-big') + '<div class="nc-bk-phb"><label class="nc-act"><input type="file" accept="image/*" data-bk-photo hidden>' + (r.photo ? L('Change photo', 'Zmeniť fotku') : L('Add my photo', 'Pridať moju fotku')) + '</label>' + (r.photo ? '<button class="nc-act" data-bk="photo-rm">' + L('Remove photo', 'Odstrániť fotku') + '</button>' : '<span class="muted" style="font-size:12px">' + L('Illustration, not a photo of the dish', 'Ilustrácia, nie fotka jedla') + '</span>') + '</div></div>' +
      '<p class="cl-eb">' + esc(SLOT[r.cat] || r.cat) + (r.source === 'restaurant' ? ' · ' + L('Restaurant inspired', 'Z reštaurácie') : r.source === 'own' ? ' · ' + L('My recipe', 'Môj recept') : '') + '</p>' +
      '<h2 class="nc-bk-title">' + esc(r.name) + '</h2>' + (r.orig ? '<p class="nc-eo-orig">' + esc(r.orig) + '</p>' : '') +
      '<div class="nc-bk-row">' + stars(r.rating || 0, true) + '<button type="button" class="nc-fav' + (r.fav ? ' on' : '') + '" data-bk="fav" aria-pressed="' + !!r.fav + '">' + (r.fav ? '♥ ' + L('Favourite', 'Obľúbený') : '♡ ' + L('Save to favourites', 'Do obľúbených')) + '</button></div>' +
      '<p class="muted" style="margin:6px 0 0;font-size:13px">' + (r.time ? '⏱ ' + r.time + ' min · ' : '') + (r.difficulty === 'medium' ? L('Medium', 'Stredne náročné') : L('Easy', 'Jednoduché')) + ' · ' + (r.cookedAt ? L('Last cooked ', 'Naposledy varené ') + esc(fmtShort(r.cookedAt)) : L('Not cooked yet', 'Ešte nevarené')) + '</p>' +
      (r.estimate ? '<p class="nc-note soft" style="margin:12px 0">' + L('Estimated from a restaurant dish: amounts are a likely portion, not a measurement.', 'Odhad z jedla v reštaurácii: množstvá sú pravdepodobná porcia, nie meranie.') + '</p>' : '') +
      '<div class="nc-macro" style="margin:14px 0">' + [['kcal', 'kcal', 0], ['p', L('Protein', 'Bielk.'), 1], ['f', L('Fat', 'Tuky'), 1], ['c', L('Carbs', 'Sach.'), 1], ['fib', L('Fibre', 'Vlákn.'), 1]].map(function (x) { return '<div><b>' + fmt(t[x[0]] || 0, x[2]) + (x[0] === 'kcal' ? '' : ' g') + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>' +
      '<p class="muted" style="margin:-6px 0 14px;font-size:13px">' + L('Per portion', 'Na 1 porciu') + '</p>' +
      '<div class="nc-serv"><span>' + L('Portions', 'Porcie') + '</span><button type="button" data-bk="serv" data-d="-1" aria-label="' + L('Fewer', 'Menej') + '">−</button><b>' + sv + '</b><button type="button" data-bk="serv" data-d="1" aria-label="' + L('More', 'Viac') + '">+</button></div>' +
      '<h4>' + L('Ingredients · raw weight', 'Suroviny · v surovom stave') + (sv > 1 ? ' · ' + sv + ' ' + L('portions', 'porcie') : '') + '</h4><ul class="nc-ing">' + r.items.map(function (it, ii) {
        var sw = BK.swap && BK.swap.ii === ii ? '<div class="nc-swl">' + (BK.swap.opts ? (BK.swap.opts.length ? BK.swap.opts.slice(0, 8).map(function (id) { return '<button type="button" data-bk="swap-to" data-ii="' + ii + '" data-to="' + id + '">' + esc(fname(id)) + '</button>'; }).join('') : '<span class="muted">' + L('No suitable swap.', 'Žiadna vhodná náhrada.') + '</span>') : '…') + '</div>' : '';
        return '<li><span>' + esc(fname(it.id)) + '</span><span class="g">' + fmt(it.g * sv) + ' g</span><button type="button" class="nc-sw" data-bk="swap" data-ii="' + ii + '" aria-label="' + L('Swap ', 'Vymeniť ') + esc(fname(it.id)) + '">⇄</button>' + sw + '</li>';
      }).join('') + '</ul>' +
      (dt && dt.outdated ? '<p class="muted" style="font-size:13px">' + L('Ingredients changed; the method below may mention the old one.', 'Suroviny sa zmenili; postup môže spomínať pôvodnú.') + '</p>' : '') +
      (ck ? '<h4>' + L('Method', 'Postup') + '</h4><button type="button" class="cl-btn sm nc-cookb" data-cook="' + ck + '">' + L('Cook now', 'Variť teraz') + ' →</button><ol class="nc-steps">' + dt.steps.filter(Boolean).map(function (s) { return '<li><span>' + esc(s) + '</span></li>'; }).join('') + '</ol>' : '<p class="muted">' + L('No method saved for this recipe.', 'Tento recept nemá uložený postup.') + '</p>') +
      (dt && dt.swaps && dt.swaps.length ? '<h4>' + L('Alternatives', 'Alternatívy') + '</h4><ul class="nc-ing">' + dt.swaps.map(function (s) { return '<li style="grid-template-columns:1fr"><span>' + esc(s) + '</span></li>'; }).join('') + '</ul>' : '') +
      (r.tweaks && r.tweaks.length ? '<p class="nc-eo-tw"><b>' + L('When ordering: ', 'Pri objednávke: ') + '</b>' + r.tweaks.map(esc).join(' · ') + '</p>' : '') +
      '<p class="nc-al"><b>' + L('Allergens', 'Alergény') + ':</b> ' + ((r.allergens || []).length ? r.allergens.map(function (a) { return AL[a] || a; }).join(', ') : L('none of the main allergens in these ingredients', 'žiadny z hlavných alergénov v týchto surovinách')) + '</p>' +
      '<div class="nc-ctls">' + (PLAN ? sel('today', L('Add to today’s menu', 'Do dnešného menu')) : '') + sel('list', L('Add to shopping list', 'Do nákupného zoznamu')) + sel('protein', L('Make it high protein', 'Viac bielkovín')) + sel('kcal', L('Adjust calories', 'Upraviť kalórie')) + sel('lactose', L('Make it lactose free', 'Bez laktózy')) + sel('similar', L('Create similar recipe', 'Podobný recept')) + '</div>' +
      (BK.kcalAsk ? '<div class="nc-kcal"><label>' + L('Calories per portion', 'Kalórie na porciu') + ' <input class="cl-in" inputmode="numeric" id="nc-bk-kcal" value="' + Math.round(t.kcal) + '"></label><button type="button" class="cl-btn sm" data-bk="kcal-go">' + L('Recalculate', 'Prepočítať') + '</button></div>' : '') +
      '<p class="muted" style="font-size:13px;margin:6px 0 16px">' + L('High protein, calories and lactose free make a new version and keep the original.', 'Viac bielkovín, kalórie a bez laktózy vytvoria novú verziu a pôvodný recept ostane.') + '</p>' +
      '<label class="cl-f"><span>' + L('My notes', 'Moje poznámky') + '</span><textarea class="cl-in" data-bk-note maxlength="1000" rows="3">' + esc(r.note || '') + '</textarea></label>' +
      '<label class="cl-f"><span>' + L('My collections (comma separated)', 'Moje kolekcie (oddeľ čiarkou)') + '</span><input class="cl-in" data-bk-col maxlength="200" value="' + esc((r.collections || []).join(', ')) + '" placeholder="' + L('e.g. Sunday brunch, For guests', 'napr. Nedeľný brunch, Pre hostí') + '"></label>' +
      '<div class="nc-acts" style="margin-top:14px"><button class="nc-act" data-bk="del">' + L('Remove recipe', 'Odstrániť recept') + '</button></div></article>';
  }
  function ownForm() {
    return '<form class="cl-card" id="nc-own"><button type="button" class="cl-link" data-bk="back">← ' + L('Cookbook', 'Kuchárka') + '</button><p class="cl-eb" style="margin-top:12px">' + L('My own recipe', 'Vlastný recept') + '</p><h2>' + L('Write it your way', 'Napíš ho po svojom') + '</h2>' +
      '<p class="muted">' + L('Write ingredients in words with amounts. NIA matches them to the USDA database and counts the nutrition.', 'Suroviny napíš slovami aj s množstvom. NIA ich priradí k databáze USDA a vypočíta nutričné hodnoty.') + '</p>' +
      '<label class="cl-f"><span>' + L('Name', 'Názov') + '</span><input class="cl-in" name="name" maxlength="80" required></label>' +
      '<div class="nc-grid2"><label class="cl-f"><span>' + L('Meal', 'Chod') + '</span><select class="cl-in" name="cat">' + Object.keys(SLOT).map(function (s) { return '<option value="' + s + '">' + SLOT[s] + '</option>'; }).join('') + '</select></label>' +
      '<label class="cl-f"><span>' + L('Portions', 'Porcie') + '</span><input class="cl-in" name="servings" inputmode="numeric" value="1"></label>' +
      '<label class="cl-f"><span>' + L('Time (min)', 'Čas (min)') + '</span><input class="cl-in" name="time" inputmode="numeric" value="20"></label>' +
      '<label class="cl-f"><span>' + L('Taste', 'Chuť') + '</span><select class="cl-in" name="taste"><option value="savory">' + L('Savory', 'Slané') + '</option><option value="sweet">' + L('Sweet', 'Sladké') + '</option></select></label></div>' +
      '<label class="cl-f"><span>' + L('Ingredients for all portions', 'Suroviny na všetky porcie') + '</span><textarea class="cl-in" name="ingredients" rows="4" maxlength="800" required placeholder="' + L('e.g. 200 g chicken breast, 150 g rice, 1 tbsp olive oil', 'napr. 200 g kuracích pŕs, 150 g ryže, 1 PL olivového oleja') + '"></textarea></label>' +
      '<label class="cl-f"><span>' + L('Method, one step per line', 'Postup, každý krok na nový riadok') + '</span><textarea class="cl-in" name="steps" rows="5" maxlength="2500"></textarea></label>' +
      '<div class="cl-btns"><button class="cl-btn" type="submit">' + L('Save to my cookbook', 'Uložiť do kuchárky') + '</button></div><p class="cl-msg" id="nc-own-msg"></p></form>';
  }
  function bkRedraw() { if (TAB !== 'book') return; var y = w.scrollY; d.getElementById('nc-pane').innerHTML = bookPane(); w.scrollTo(0, y); }
  function bkPut(r) { BOOK = BOOK.map(function (x) { return x.id === r.id ? r : x; }); }
  function bkErr(er) { toast((ERR[er && er.code] || ERR.server) + ' [' + ((er && er.code) || '?') + ']'); }
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-bk]'); if (!b) return;
    var a = b.getAttribute('data-bk'), r = BK.open && BOOK ? BOOK.filter(function (x) { return x.id === BK.open; })[0] : null;
    if (a === 'open') { BK.open = b.getAttribute('data-id'); BK.swap = null; BK.kcalAsk = false; d.getElementById('nc-pane').innerHTML = bookPane(); w.scrollTo({ top: root.querySelector('.nc-tabs').offsetTop - 70 }); return; }
    if (a === 'back') { BK.open = null; BK.own = false; BK.swap = null; return bkRedraw(); }
    if (a === 'new') { BK.own = true; return bkRedraw(); }
    if (!r) return;
    var upd = function (body, msg) { return post(Object.assign({ action: 'book-update', rid: r.id }, body)).then(function (x) { bkPut(x.recipe); bkRedraw(); if (msg) toast(msg); }, bkErr); };
    var variant = function (body, msg) { b.disabled = true; b.textContent = L('Calculating…', 'Počítam…'); post(Object.assign({ action: 'book-variant', rid: r.id }, body)).then(function (x) { BOOK.unshift(x.recipe); BK.open = x.recipe.id; BK.kcalAsk = false; bkRedraw(); toast(msg); }, function (er) { bkErr(er); bkRedraw(); }); };
    switch (a) {
      case 'fav': upd({ fav: !r.fav }, !r.fav ? L('Saved to favourites.', 'Uložené do obľúbených.') : ''); break;
      case 'rate': upd({ rating: +b.getAttribute('data-n') === r.rating ? 0 : +b.getAttribute('data-n') }); break;
      case 'serv': upd({ servings: Math.max(1, Math.min(12, (r.servings || 1) + +b.getAttribute('data-d'))) }); break;
      case 'list': post({ action: 'book-list', rid: r.id, servings: r.servings || 1 }).then(function (x) { LIST = x.list; toast(L('Added to your shopping list.', 'Pridané do nákupného zoznamu.')); render(); TAB = 'book'; pane(); }, bkErr); break;
      case 'today': post({ action: 'use-recipe', rid: r.id, planId: PLAN.id, slot: r.cat }).then(function (x) { PLAN = x.plan; OPEN = {}; BK.open = null; TAB = 'today'; pane(); toast(L('Added and locked; the rest of the day is rebalanced.', 'Pridané a zamknuté; zvyšok dňa je prepočítaný.')); }, bkErr); break;
      case 'protein': variant({ op: 'protein' }, L('High-protein version saved.', 'Verzia s viac bielkovinami je uložená.')); break;
      case 'lactose': variant({ op: 'lactose' }, L('Lactose-free version saved.', 'Verzia bez laktózy je uložená.')); break;
      case 'kcal': BK.kcalAsk = !BK.kcalAsk; bkRedraw(); break;
      case 'kcal-go': variant({ op: 'kcal', kcal: Number(d.getElementById('nc-bk-kcal').value) }, L('New version saved.', 'Nová verzia je uložená.')); break;
      case 'similar': b.disabled = true; b.textContent = L('NIA is cooking up something…', 'NIA vymýšľa…'); post({ action: 'book-similar', rid: r.id }).then(function (x) { if (x.safety) return; BOOK.unshift(x.recipe); BK.open = x.recipe.id; bkRedraw(); toast(L('A similar recipe is in your cookbook.', 'Podobný recept je v tvojej kuchárke.')); }, function (er) { bkErr(er); bkRedraw(); }); break;
      case 'swap': { var ii = +b.getAttribute('data-ii'); if (BK.swap && BK.swap.ii === ii) { BK.swap = null; return bkRedraw(); } BK.swap = { ii: ii, opts: null }; bkRedraw(); post({ action: 'book-swap', rid: r.id, ii: ii }).then(function (x) { if (BK.swap && BK.swap.ii === ii) { BK.swap.opts = x.options; bkRedraw(); } }, bkErr); break; }
      case 'swap-to': post({ action: 'book-swap', rid: r.id, ii: +b.getAttribute('data-ii'), to: b.getAttribute('data-to') }).then(function (x) { BK.swap = null; bkPut(x.recipe); bkRedraw(); toast(L('Swapped; grams recalculated.', 'Vymenené; gramáže sú prepočítané.')); }, bkErr); break;
      case 'photo-rm': post({ action: 'book-photo', rid: r.id, remove: true }).then(function (x) { delete PH[r.id]; bkPut(x.recipe); bkRedraw(); }, bkErr); break;
      case 'del': if (!confirmSoft(b)) return; post({ action: 'delete-recipe', rid: r.id }).then(function () { BOOK = BOOK.filter(function (x) { return x.id !== r.id; }); delete PH[r.id]; BK.open = null; bkRedraw(); }, bkErr); break;
    }
  });
  function bkPhoto(id, file) {
    return shrinkTo(file, 1200, 6.5e5).then(function (f) { return post({ action: 'book-photo', rid: id, data: f.data }); }).then(function (x) { delete PH[id]; bkPut(x.recipe); bkRedraw(); toast(L('Photo saved.', 'Fotka je uložená.')); }, bkErr);
  }
  function shrinkTo(file, px, max) {
    return new Promise(function (res, rej) {
      if (!/^image\//.test(file.type)) return rej({ code: 'file_type' });
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { var k = Math.min(1, px / Math.max(img.width, img.height)), cv = d.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); var q = 0.82, out = cv.toDataURL('image/jpeg', q); while (out.length > max && q > 0.4) { q -= 0.08; out = cv.toDataURL('image/jpeg', q); } res({ data: out.split(',')[1] }); };
      img.onerror = function () { URL.revokeObjectURL(url); rej({ code: 'file_type' }); }; img.src = url;
    });
  }
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute && t.hasAttribute('data-bk-photo') && t.files && t.files[0] && BK.open) { bkPhoto(BK.open, t.files[0]); t.value = ''; }
    if (t.hasAttribute && t.hasAttribute('data-bk-note') && BK.open) post({ action: 'book-update', rid: BK.open, note: t.value }).then(function (x) { bkPut(x.recipe); toast(L('Note saved.', 'Poznámka je uložená.')); }, bkErr);
    if (t.hasAttribute && t.hasAttribute('data-bk-col') && BK.open) post({ action: 'book-update', rid: BK.open, collections: t.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean) }).then(function (x) { bkPut(x.recipe); toast(L('Collections saved.', 'Kolekcie sú uložené.')); }, bkErr);
  });
  root.addEventListener('submit', function (e) {
    if (e.target.id !== 'nc-own') return; e.preventDefault();
    var f = e.target, btn = f.querySelector('[type=submit]'), msg = d.getElementById('nc-own-msg');
    btn.disabled = true; msg.className = 'cl-msg'; msg.textContent = L('Counting…', 'Počítam…');
    post({ action: 'book-own', name: f.name.value, cat: f.cat.value, servings: Number(f.servings.value) || 1, time: Number(f.time.value) || 20, taste: f.taste.value, ingredients: f.ingredients.value, steps: f.steps.value }).then(function (x) {
      if (x.safety) { btn.disabled = false; msg.textContent = ''; return; }
      BOOK.unshift(x.recipe); BK.own = false; BK.open = x.recipe.id; bkRedraw();
      toast(x.unknown && x.unknown.length ? L('Saved. Not counted: ', 'Uložené. Nezapočítané: ') + x.unknown.join(', ') : L('Saved to your cookbook.', 'Uložené do kuchárky.'));
    }, function (er) { btn.disabled = false; msg.className = 'cl-msg err'; msg.textContent = er && er.code === 'ingredients' ? L('I couldn’t match the ingredients. Write them with amounts, e.g. “150 g rice”.', 'Suroviny sa mi nepodarilo priradiť. Napíš ich aj s množstvom, napr. „150 g ryže“.') : (ERR[er && er.code] || ERR.server); });
  });

  /* ---------------------------------------------------------------- shopping list */
  function listText() {
    var g = groups(), out = [L('Shopping list · THE NIA CLUB', 'Nákupný zoznam · THE NIA CLUB')];
    Object.keys(g).forEach(function (k) { out.push('', SHOP[k].toUpperCase()); g[k].forEach(function (it) { out.push((it.checked ? '[x] ' : '[ ] ') + (it.text || fname(it.id) + ' · ' + qty(it))); }); });
    return out.join('\n');
  }
  function qty(it) { var f = FOODS[it.id]; if (f && f.piece) return fmt(it.g) + ' g (' + Math.ceil(it.g / f.piece) + ' ' + L('pcs', 'ks') + ')'; return it.g >= 1000 ? fmt(it.g / 1000, 1) + ' kg' : fmt(it.g) + ' g'; }
  function groups() {
    var g = {}; LIST.items.forEach(function (it, i) { var k = it.text ? 'other' : (FOODS[it.id] ? FOODS[it.id].shop : 'other'); (g[k] = g[k] || []).push(Object.assign({ i: i }, it)); });
    var order = ['produce', 'meat', 'dairy', 'grains', 'other'], out = {}; order.forEach(function (k) { if (g[k]) out[k] = g[k]; }); return out;
  }
  function listPane() {
    var g = groups();
    var h = '<h2 class="h-m" style="margin:4px 0 6px">' + L('Shopping <em>list</em>', 'Nákupný <em>zoznam</em>') + '</h2><p class="muted" style="margin:0 0 12px">' + L('Merged from your menus, raw weights. Tick items off as you shop.', 'Zlúčené z tvojich menu, hmotnosť v surovom stave. Odškrtávaj pri nákupe.') + '</p>' +
      '<div class="nc-search"><input class="cl-in" id="nc-li" placeholder="' + L('Add your own item (e.g. lemons)', 'Pridaj vlastnú položku (napr. citróny)') + '" maxlength="80"><button class="cl-btn sm" data-act="li-add">+</button></div>';
    if (!LIST.items.length) h += '<div class="nc-empty"><h3>' + L('Your list is empty.', 'Zoznam je prázdny.') + '</h3><p>' + L('Add a whole menu or single recipes with ＋.', 'Pridaj celé menu alebo jednotlivé recepty cez ＋.') + '</p></div>';
    else h += '<div class="nc-list">' + Object.keys(g).map(function (k) {
      return '<h3>' + SHOP[k] + '</h3><ul>' + g[k].map(function (it) {
        return '<li class="' + (it.checked ? 'done' : '') + '"><input type="checkbox" data-li="' + it.i + '"' + (it.checked ? ' checked' : '') + ' aria-label="' + esc(it.text || fname(it.id)) + '"><span class="nm">' + esc(it.text || fname(it.id)) + '</span><span class="q">' + (it.text ? '' : qty(it)) + '</span><button class="x" data-li-del="' + it.i + '" aria-label="' + L('Remove', 'Odstrániť') + '">×</button></li>';
      }).join('') + '</ul>';
    }).join('') + '</div><div class="cl-btns" style="margin-top:16px"><button class="cl-btn sm" data-act="li-copy">' + L('Copy', 'Kopírovať') + '</button><button class="cl-btn sm gh" data-act="li-dl">↓ .txt</button>' + (navigator.share ? '<button class="cl-btn sm gh" data-act="li-share">' + L('Share', 'Zdieľať') + '</button>' : '') + '<button class="cl-btn sm gh" data-act="li-clear-done">' + L('Remove ticked', 'Vymazať odškrtnuté') + '</button><button class="cl-btn sm gh" data-act="li-clear">' + L('Clear all', 'Vymazať všetko') + '</button></div>';
    return h;
  }
  var listTimer = null;
  function saveList(now) {
    clearTimeout(listTimer);
    var go = function () { post({ action: 'list-set', items: LIST.items }).then(function (r) { LIST = r.list; }, function () { toast(ERR.server); }); };
    if (now) go(); else listTimer = setTimeout(go, 600);
  }

  /* ---------------------------------------------------------------- profile */
  function profilePane() {
    var p = PROFILE || { targets: { kcal: '', p: '', f: '', c: '' }, meals: 5, sex: 'female', allergies: [], diet: 'all', budget: 'any', maxTime: 30 };
    var tg = p.targets || {};
    var chk = function (n, v, lbl, on) { return '<label><input type="checkbox" name="' + n + '" value="' + v + '"' + (on ? ' checked' : '') + '> ' + lbl + '</label>'; };
    var sel = function (n, opts, cur) { return '<select class="cl-in" name="' + n + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(cur) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    return '<form class="cl-card nc-pf" id="nc-pf" novalidate><p class="cl-eb">' + L('Personal nutrition profile', 'Osobný nutričný profil') + '</p><h2>' + L('Your <em>targets</em>', 'Tvoje <em>ciele</em>') + '</h2>' +
      '<p class="muted" style="margin:0 0 14px">' + L('Use the targets from your coach or your own plan. NIA fits every menu to them.', 'Použi ciele od trénerky alebo zo svojho plánu. NIA podľa nich dorovná každé menu.') + '</p>' +
      (CFG.lang === 'sk' && window.NiaKcal ? '<div class="kc-sw nc-kcsw" role="tablist" aria-label="Denný cieľ" style="margin:0 0 14px"><button type="button" role="tab" class="on" aria-selected="true" data-kcsw="known">Poznám svoj denný cieľ</button><button type="button" role="tab" aria-selected="false" data-kcsw="calc">Chcem si ho orientačne vypočítať</button></div><div class="nc-kc" id="nc-kc" hidden></div>' : '') +
      '<div class="nc-mac"><div class="nc-grid3">' + [['p', L('Protein (g)', 'Bielkoviny (g)')], ['f', L('Fat (g)', 'Tuky (g)')], ['c', L('Carbs (g)', 'Sacharidy (g)')]].map(function (x) { return '<label class="cl-f"><span>' + x[1] + '</span><input class="cl-in" inputmode="decimal" autocomplete="off" name="t_' + x[0] + '" value="' + esc(tg[x[0]] == null ? '' : tg[x[0]]) + '"><small class="nc-ferr" data-ferr="' + x[0] + '"></small></label>'; }).join('') + '</div>' +
      '<input type="hidden" name="t_kcal"><p class="nc-kout" id="nc-kout" role="status" aria-live="polite"></p>' +
      '<p class="muted" id="nc-tcheck" style="margin:-4px 0 14px"></p></div>' +
      '<div class="nc-grid2"><label class="cl-f"><span>' + L('Meals a day', 'Počet jedál denne') + '</span>' + sel('meals', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], p.meals) + '</label>' +
      '<label class="cl-f"><span>' + L('Max prep time per meal', 'Max. čas prípravy jedla') + '</span>' + sel('maxTime', [[10, '10 min'], [15, '15 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '60 min']], p.maxTime) + '</label>' +
      '<label class="cl-f"><span>' + L('Eating style', 'Stravovacie preferencie') + '</span>' + sel('diet', [['all', L('Everything', 'Všetko')], ['pescatarian', L('Pescatarian', 'Pescetariánske')], ['vegetarian', L('Vegetarian', 'Vegetariánske')], ['vegan', L('Vegan', 'Vegánske')]], p.diet) + '</label>' +
      '<label class="cl-f"><span>' + L('Food budget', 'Rozpočet na potraviny') + '</span>' + sel('budget', [['any', L('No limit', 'Bez obmedzenia')], ['mid', L('Moderate', 'Stredný')], ['low', L('Low', 'Nízky')]], p.budget) + '</label></div>' +
      '<div class="cl-f"><span>' + L('Allergies', 'Alergie') + '</span><div class="nc-checks">' + Object.keys(AL).map(function (a) { return chk('al', a, AL[a], (p.allergies || []).indexOf(a) >= 0); }).join('') + '</div></div>' +
      '<div class="cl-f"><span>' + L('Intolerances', 'Intolerancie') + '</span><div class="nc-checks">' + chk('lactoseFree', '1', L('Lactose', 'Laktóza'), p.lactoseFree) + chk('glutenFree', '1', L('Gluten (coeliac)', 'Lepok (celiakia)'), p.glutenFree) + '</div><input class="cl-in" style="margin-top:8px" name="intolerances" maxlength="200" placeholder="' + L('Other (e.g. onion upsets me)', 'Iné (napr. cibuľa mi nerobí dobre)') + '" value="' + esc(p.intolerances || '') + '"></div>' +
      '<label class="cl-f"><span>' + L('Favourite foods', 'Obľúbené potraviny') + '</span><input class="cl-in" name="favorites" maxlength="300" value="' + esc(p.favorites || '') + '"></label>' +
      '<label class="cl-f"><span>' + L('Foods you don’t like', 'Neobľúbené potraviny') + '</span><input class="cl-in" name="dislikes" maxlength="300" value="' + esc(p.dislikes || '') + '"></label>' +
      '<details style="margin:0 0 14px"' + (p.age || p.height ? ' open' : '') + '><summary class="muted" style="cursor:pointer">' + L('Recommended: safety check of your goal', 'Odporúčané: bezpečnostná kontrola cieľa') + '</summary>' +
      '<p class="muted" style="margin:10px 0">' + L('With these, NIA checks your target against your own estimated needs instead of one fixed minimum for everyone.', 'S týmito údajmi NIA porovná cieľ s tvojou vlastnou odhadovanou potrebou, nie s jedným pevným minimom pre všetky.') + '</p><div class="nc-grid2">' +
      '<label class="cl-f"><span>' + L('Sex', 'Pohlavie') + '</span>' + sel('sex', [['female', L('Woman', 'Žena')], ['male', L('Man', 'Muž')]], p.sex) + '</label>' +
      '<label class="cl-f"><span>' + L('Age', 'Vek') + '</span><input class="cl-in" inputmode="numeric" name="age" value="' + esc(p.age || '') + '"></label>' +
      '<label class="cl-f"><span>' + L('Height (cm)', 'Výška (cm)') + '</span><input class="cl-in" inputmode="numeric" name="height" value="' + esc(p.height || '') + '"></label>' +
      '<label class="cl-f"><span>' + L('Weight (kg)', 'Hmotnosť (kg)') + '</span><input class="cl-in" inputmode="decimal" name="weight" value="' + esc(p.weight || '') + '"></label>' +
      '<label class="cl-f"><span>' + L('Activity', 'Aktivita') + '</span>' + sel('activity', [['low', L('Mostly sitting, little exercise', 'Prevažne sedím, málo pohybu')], ['mid', L('Training 2–4× a week', 'Trénujem 2–4× týždenne')], ['high', L('Active job or training 5×+', 'Aktívna práca alebo 5× a viac')]], p.activity || 'mid') + '</label>' +
      '<label class="cl-f"><span>' + L('Planned change per week (kg, e.g. -0.5)', 'Plánovaná zmena za týždeň (kg, napr. -0,5)') + '</span><input class="cl-in" inputmode="decimal" name="rate" value="' + esc(p.rate == null ? '' : p.rate) + '"></label></div>' +
      '<div class="cl-f"><span>' + L('Applies to me', 'Týka sa ma') + '</span><div class="nc-checks">' + chk('pregnant', '1', L('Pregnant', 'Som tehotná'), p.pregnant) + chk('breastfeeding', '1', L('Breastfeeding', 'Dojčím'), p.breastfeeding) + chk('edHistory', '1', L('Eating disorder now or in the past', 'Porucha príjmu potravy teraz alebo v minulosti'), p.edHistory) + chk('medical', '1', L('A health condition (e.g. diabetes, thyroid, kidneys)', 'Zdravotné ochorenie (napr. cukrovka, štítna žľaza, obličky)'), p.medical) + '</div></div>' +
      '<p class="muted" style="margin:0">' + L('These answers are used only for the safety check and are deleted with your profile.', 'Tieto odpovede sa použijú iba na bezpečnostnú kontrolu a zmažú sa spolu s profilom.') + '</p></details>' +
      '<label class="nc-consent"><input type="checkbox" name="consent"' + (PROFILE && PROFILE.consent ? ' checked' : '') + '><span>' + L('I agree that THE NIA CLUB stores this profile, including allergies and intolerances, so NIA AI can use it for my menus. I can delete it any time. Details in the ', 'Súhlasím, aby THE NIA CLUB uložil tento profil vrátane alergií a intolerancií a NIA AI ho používala pri mojich menu. Kedykoľvek ho môžem zmazať. Viac v ') + '<a href="' + esc(CFG.privacy) + '">' + L('privacy notice', 'ochrane súkromia') + '</a>.</span></label>' +
      '<div class="cl-btns" style="margin-top:14px"><button class="cl-btn" type="submit">' + L('Save profile', 'Uložiť profil') + '</button>' + (PROFILE ? '<button class="cl-btn gh" type="button" data-act="pf-del">' + L('Delete profile', 'Zmazať profil') + '</button>' : '') + '<button class="cl-btn gh" type="button" data-act="export">' + L('Download my data', 'Stiahnuť moje údaje') + '</button></div><p class="cl-msg" role="status" aria-live="polite"></p></form>';
  }
  function readProfile(f) {
    var n = function (v) { var x = Number(String(v).replace(',', '.')); return isFinite(x) && String(v).trim() !== '' ? x : null; };
    var al = Array.prototype.slice.call(f.querySelectorAll('input[name=al]:checked')).map(function (x) { return x.value; });
    var r = mk({ p: f.t_p.value, f: f.t_f.value, c: f.t_c.value });
    return { targets: r.ok ? { kcal: r.kcal, p: r.v.p, f: r.v.f, c: r.v.c } : { kcal: null, p: n(f.t_p.value), f: n(f.t_f.value), c: n(f.t_c.value) }, meals: +f.meals.value, maxTime: +f.maxTime.value, diet: f.diet.value, budget: f.budget.value, allergies: al,
      lactoseFree: f.lactoseFree.checked, glutenFree: f.glutenFree.checked, intolerances: f.intolerances.value, favorites: f.favorites.value, dislikes: f.dislikes.value, sex: f.sex.value, weight: n(f.weight.value), rate: n(f.rate.value), age: n(f.age.value), height: n(f.height.value), activity: f.activity.value, pregnant: f.pregnant.checked, breastfeeding: f.breastfeeding.checked, edHistory: f.edHistory.checked, medical: f.medical.checked };
  }
  // Denný príjem z makier – ten istý výpočet sa zobrazí aj odošle (kcal-calc.js: fromMacros).
  function mk(src) { return window.NiaKcal ? NiaKcal.fromMacros(src) : { ok: false, missing: ['p'], neg: [], bad: [], v: {} }; }
  function kout(r) { return r.ok ? L('Daily intake: ', 'Denný príjem: ') + String(r.kcal).replace(/\B(?=(\d{3})+(?!\d))/g, L(',', ' ')) + ' kcal' : r.missing.length ? L('Fill in all three macros', 'Doplň všetky tri makrá') : L('Fix the marked value', 'Oprav označenú hodnotu'); }
  function markFields(r, get, errOf) {
    ['p', 'f', 'c'].forEach(function (k) {
      var e = r.neg.indexOf(k) >= 0 ? L('Can’t be negative.', 'Hodnota nemôže byť záporná.') : r.bad.indexOf(k) >= 0 ? L('Enter a number, e.g. 52.5', 'Zadaj číslo, napr. 52,5.') : '';
      var i = get(k); if (!i) return; if (e) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
      var m = errOf(k); if (m) m.textContent = e;
    });
  }
  function liveCheck(f) {
    var r = mk({ p: f.t_p.value, f: f.t_f.value, c: f.t_c.value }), ko = d.getElementById('nc-kout');
    f.t_kcal.value = r.ok ? r.kcal : '';
    markFields(r, function (k) { return f['t_' + k]; }, function (k) { return f.querySelector('[data-ferr=' + k + ']'); });
    if (ko) { ko.textContent = kout(r); ko.classList.toggle('ok', r.ok); }
    var p = readProfile(f), t = p.targets, out = d.getElementById('nc-tcheck'); if (!out) return;
    if (!r.ok || !t.kcal) { out.textContent = ''; return; }
    var bmr = p.weight >= 30 && p.height >= 120 && p.age >= 14 ? 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'male' ? 5 : -161) : 0;
    var min = Math.max(p.sex === 'male' ? 1500 : 1200, Math.round(bmr / 10) * 10);
    out.textContent = t.kcal < min ? L('Below the safe minimum of ' + fmt(min) + ' kcal.', 'Je to pod bezpečným minimom ' + fmt(min) + ' kcal.') : '';
  }

  /* ---------------------------------------------------------------- events */
  var toastEl = null, toastT = null;
  function toast(t) { if (!toastEl) { toastEl = d.createElement('div'); toastEl.className = 'nc-toast'; toastEl.setAttribute('role', 'status'); d.body.appendChild(toastEl); } toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 9000); }

  root.addEventListener('toggle', function (e) {
    var el = e.target; if (!el.matches || !el.matches('.nc-card[data-mi]')) return;
    var mi = +el.getAttribute('data-mi'), key = PLAN.id + ':' + mi;
    if (el.open && !OPEN[key]) { OPEN[key] = true; var tmp = d.createElement('div'); tmp.innerHTML = recipe(PLAN.meals[mi], { kind: 'plan', mi: mi }); el.appendChild(tmp.firstChild); loadDetails(mi); }
    else if (!el.open) { OPEN[key] = false; var rc = el.querySelector('.nc-rc'); if (rc) rc.remove(); if (EDIT && EDIT.mi === mi) EDIT = null; if (SWAP && SWAP.mi === mi) SWAP = null; }
  }, true);

  root.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'nc-text') C.text = t.value;
    if (t.hasAttribute('data-t')) {
      C.t[t.getAttribute('data-t')] = t.value;
      var tr = mk(C.t); C.t.kcal = tr.ok ? tr.kcal : '';
      markFields(tr, function (k) { return root.querySelector('[data-t=' + k + ']'); }, function (k) { return root.querySelector('[data-tferr=' + k + ']'); });
      var to = root.querySelector('[data-tkout]'); if (to) { to.textContent = kout(tr); to.classList.toggle('ok', tr.ok); }
    }
    if (t.hasAttribute('data-eat-g')) { var g = Number(t.value); if (g > 0) C.eaten[+t.getAttribute('data-eat-g')].g = g; }
    if (t.id === 'nc-bq') { BQ = t.value; var pos = t.selectionStart; d.getElementById('nc-pane').innerHTML = bookPane(); var nb = d.getElementById('nc-bq'); nb.focus(); try { nb.setSelectionRange(pos, pos); } catch (er) {} }
    if (t.id === 'nc-mult' && EDIT) {
      EDIT.mult = +t.value; EDIT.items = EDIT.base.map(function (it) { return Object.assign({}, it, { g: Math.max(1, Math.round(it.g * EDIT.mult)) }); });
      redrawMeal(EDIT.mi); var r = d.getElementById('nc-mult'); if (r) r.focus();
    }
    if (t.hasAttribute('data-edit-g') && EDIT) {
      var v = Number(t.value); if (v >= 0) { EDIT.items[+t.getAttribute('data-edit-g')].g = v; var card = t.closest('.nc-card'); var tt = totalsOf(EDIT.items); var cells = card.querySelectorAll('.nc-macro b'); ['kcal', 'p', 'f', 'c', 'fib'].forEach(function (k, i) { cells[i].textContent = fmt(tt[k], i ? 1 : 0) + (i ? ' g' : ''); }); }
    }
    if (t.form && t.form.id === 'nc-pf') liveCheck(t.form);
  });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-opt')) C[t.getAttribute('data-opt')] = +t.value;
    if (t.hasAttribute('data-li')) { var it = LIST.items[+t.getAttribute('data-li')]; it.checked = t.checked; t.closest('li').classList.toggle('done', t.checked); saveList(); }
    if (t.form && t.form.id === 'nc-pf') liveCheck(t.form);
  });
  root.addEventListener('submit', function (e) {
    if (e.target.id !== 'nc-pf') return; e.preventDefault();
    var f = e.target, msg = f.querySelector('.cl-msg');
    if (!f.consent.checked) { msg.className = 'cl-msg err'; msg.textContent = ERR.consent; return; }
    liveCheck(f);
    var mr = mk({ p: f.t_p.value, f: f.t_f.value, c: f.t_c.value });
    if (!mr.ok) { msg.className = 'cl-msg err'; msg.textContent = kout(mr); var bad = f.querySelector('[aria-invalid=true]') || [f.t_p, f.t_f, f.t_c].filter(function (i) { return !i.value.trim(); })[0]; if (bad) bad.focus(); return; }
    var p = readProfile(f);
    post({ action: 'profile', consent: true, profile: p }).then(function (r) {
      PROFILE = r.profile; C.meals = PROFILE.meals;
      var bl = r.check.issues.filter(function (i) { return i.level === 'block'; }), wa = r.check.issues.filter(function (i) { return i.level === 'warn'; });
      msg.className = 'cl-msg ' + (bl.length ? 'err' : 'ok');
      msg.innerHTML = bl.length ? esc(L('Saved, but I can’t plan menus with these targets: ', 'Uložené, ale s týmito cieľmi menu nezostavím: ')) + bl.map(issueText).map(esc).join(' ') : wa.length ? esc(L('Saved. Note: ', 'Uložené. Pozor: ')) + wa.map(issueText).map(esc).join(' ') : esc(L('Saved. Your menus will follow this profile.', 'Uložené. Tvoje menu sa budú riadiť týmto profilom.'));
      track('nutrition_profile');
    }, function (er) { msg.className = 'cl-msg err'; msg.textContent = ERR[er.code] || ERR.server; });
  });

  root.addEventListener('click', function (e) {
    var op = e.target.closest('[data-open-rid]'); if (op && root.contains(op)) { e.preventDefault(); openSaved(op.getAttribute('data-open-rid')); return; }
    var b = e.target.closest('button, [data-tab]'); if (!b || !root.contains(b)) return;
    if (b.hasAttribute('data-kcsw')) { e.preventDefault(); kcSw(b.getAttribute('data-kcsw')); return; }
    if (b.hasAttribute('data-tab')) { e.preventDefault(); TAB = b.getAttribute('data-tab'); EDIT = null; SWAP = null; pane(); var hd = root.querySelector('.nc-head'); if (hd && hd.getBoundingClientRect().bottom < 0) hd.scrollIntoView({ behavior: 'smooth' }); return; }
    if (b.hasAttribute('data-quick')) { var q = QUICK[+b.getAttribute('data-quick')]; C.mode = q[0]; pane(); var ta = d.getElementById('nc-text'); if (ta) { ta.placeholder = PH[C.mode]; ta.focus(); } track('nutrition_quick', { q: q[1] }); return; }
    if (b.hasAttribute('data-mode')) { C.mode = b.getAttribute('data-mode'); pane(); return; }
    if (b.hasAttribute('data-taste')) { C.taste = b.getAttribute('data-taste'); root.querySelectorAll('[data-taste]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); return; }
    if (b.hasAttribute('data-eat-del')) { C.eaten.splice(+b.getAttribute('data-eat-del'), 1); saveEaten(); pane(); return; }
    if (b.hasAttribute('data-bc')) { BC = b.getAttribute('data-bc'); d.getElementById('nc-pane').innerHTML = bookPane(); return; }
    if (b.hasAttribute('data-li-del')) { LIST.items.splice(+b.getAttribute('data-li-del'), 1); pane(); saveList(true); return; }
    if (b.hasAttribute('data-open-plan')) { api('GET', 'what=plan&id=' + b.getAttribute('data-open-plan')).then(function (r) { PLAN = r.plan; OPEN = {}; TAB = 'today'; pane(); w.scrollTo({ top: 0 }); }); return; }
    if (b.hasAttribute('data-restore')) { post({ action: 'restore', planId: b.getAttribute('data-restore') }).then(function (r) { PLAN = r.plan; OPEN = {}; HIST = null; TAB = 'today'; pane(); toast(L('Menu restored for today.', 'Menu je obnovené na dnes.')); }); return; }
    if (b.hasAttribute('data-swap-to')) {
      var to = b.getAttribute('data-swap-to'), s = SWAP; SWAP = null;
      planAction({ action: 'swap', mi: s.mi, ii: s.ii, to: to }, function () { OPEN[PLAN.id + ':' + s.mi] = true; }).then(function () { loadDetails(s.mi); toast(L('Swapped. Grams were recalculated so your day stays on target.', 'Vymenené. Gramáže som prepočítala, aby celý deň sedel na makrá.')); });
      return;
    }
    if (b.hasAttribute('data-swap')) {
      var card = b.closest('[data-mi]'), mi = +card.getAttribute('data-mi'), ii = +b.getAttribute('data-swap');
      if (SWAP && SWAP.mi === mi && SWAP.ii === ii) { SWAP = null; redrawMeal(mi); return; }
      SWAP = { mi: mi, ii: ii, opts: null }; redrawMeal(mi);
      post({ action: 'swap', planId: PLAN.id, mi: mi, ii: ii }).then(function (r) { if (SWAP && SWAP.mi === mi && SWAP.ii === ii) { SWAP.opts = r.options; redrawMeal(mi); } });
      return;
    }
    var act = b.getAttribute('data-act'); if (!act) return;
    var cardEl = b.closest('[data-mi]'), cmi = cardEl ? +cardEl.getAttribute('data-mi') : null;
    switch (act) {
      case 'go': generate(); break;
      case 'mic': mic(b); break;
      case 'parse': {
        var txt = (d.getElementById('nc-eat') || {}).value || ''; if (!txt.trim()) return;
        b.disabled = true;
        post({ action: 'parse-eaten', text: txt }).then(function (r) {
          if (r.safety) { setOut(safetyCard(r.safety)); b.disabled = false; return; }
          r.items.forEach(function (it) { C.eaten.push(it); }); saveEaten(); C.unknown = r.unknown || []; pane();
        }, function (er) { b.disabled = false; toast(ERR[er.code] || ERR.server); });
        break;
      }
      case 'custom': {
        var box = b.closest('.nc-cust'), v = function (k) { return Number(String(box.querySelector('[data-cu=' + k + ']').value).replace(',', '.')); };
        var nm = box.querySelector('[data-cu=name]').value.trim();
        if (!nm || !(v('kcal') >= 0) || isNaN(v('p')) || isNaN(v('f')) || isNaN(v('c')) || box.querySelector('[data-cu=kcal]').value === '') { toast(L('Fill in the name and kcal, protein, fat, carbs from the label.', 'Vyplň názov a kcal, bielkoviny, tuky, sacharidy z obalu.')); return; }
        var cu = { kcal: v('kcal'), p: v('p'), f: v('f'), c: v('c') }, at = 4 * cu.p + 4 * cu.c + 9 * cu.f;
        if (cu.kcal > 0 && Math.abs(at - cu.kcal) / cu.kcal > 0.2) toast(L('Check the numbers: macros give ', 'Skontroluj čísla: makrá dávajú ') + Math.round(at) + ' kcal.');
        C.eaten.push({ custom: cu, name: nm }); C.unknown = C.unknown.filter(function (u) { return u !== nm; }); pane(); break;
      }
      case 'retarget': b.disabled = true; b.textContent = L('Recalculating…', 'Prepočítavam…'); planAction({ action: 'retarget' }).then(function (r) { if (r) toast(L('Menu recalculated for your current targets.', 'Menu je prepočítané na tvoje aktuálne ciele.')); }); break;
      case 'rebalance': planAction({ action: 'rebalance' }).then(function (r) { if (r) toast(L('Macros rebalanced.', 'Makrá dorovnané.')); }); break;
      case 'regen': if (PLAN.meals.every(function (m) { return m.locked; })) { toast(ERR.nothing_to_do); break; } generate(true); break;
      case 'list-all': post({ action: 'list-add', planId: PLAN.id }).then(function (r) { LIST = r.list; render(); TAB = 'today'; toast(L('Added to your shopping list.', 'Pridané do nákupného zoznamu.')); }, function () { toast(ERR.server); }); break;
      case 'print': w.print(); break;
      case 'details-retry': loadDetails(cmi); break;
      case 'fav': saveMeal(cmi); break;
      case 'replace': b.disabled = true; b.textContent = L('Creating…', 'Vytváram…'); planAction({ action: 'replace', mi: cmi, taste: C.taste === 'mix' ? undefined : C.taste }, function () { OPEN[PLAN.id + ':' + cmi] = true; }).then(function () { loadDetails(cmi); }); break;
      case 'lock': planAction({ action: 'lock', mi: cmi, locked: !PLAN.meals[cmi].locked }, function () { OPEN[PLAN.id + ':' + cmi] = true; }); break;
      case 'edit': EDIT = { mi: cmi, mult: 1, base: PLAN.meals[cmi].items.map(function (x) { return Object.assign({}, x); }), items: PLAN.meals[cmi].items.map(function (x) { return Object.assign({}, x); }) }; SWAP = null; redrawMeal(cmi); break;
      case 'edit-cancel': EDIT = null; redrawMeal(cmi); break;
      case 'edit-save': case 'edit-save-rb': {
        var items = EDIT.items.map(function (it, i) { return { ii: i, g: it.g }; }); EDIT = null;
        planAction({ action: 'portion', mi: cmi, items: items, rebalance: act === 'edit-save-rb' }, function () { OPEN[PLAN.id + ':' + cmi] = true; }).then(function () { toast(act === 'edit-save-rb' ? L('Saved, the rest of the day is rebalanced.', 'Uložené, zvyšok dňa je dorovnaný.') : L('Portion saved.', 'Porcia uložená.')); });
        break;
      }
      case 'list-one': post({ action: 'list-add', planId: PLAN.id, mi: cmi }).then(function (r) { LIST = r.list; var t = root.querySelector('[data-tab=list]'); if (t) t.textContent = L('Shopping', 'Nákup') + ' · ' + LIST.items.filter(function (i) { return !i.checked; }).length; toast(L('Added to your shopping list.', 'Pridané do nákupného zoznamu.')); }, function () { toast(ERR.server); }); break;
      case 'use': {
        var rc = b.closest('[data-rid]'), slot = rc.querySelector('[data-use-slot]').value;
        post({ action: 'use-recipe', rid: rc.getAttribute('data-rid'), planId: PLAN.id, slot: slot }).then(function (r) { PLAN = r.plan; OPEN = {}; TAB = 'today'; pane(); toast(L('Added and locked; the rest of the day is rebalanced.', 'Pridané a zamknuté, zvyšok dňa je dorovnaný.')); }, function (er) { toast(ERR[er.code] || ERR.server); });
        break;
      }
      case 'del-recipe': { var rr = b.closest('[data-rid]'); if (!confirmSoft(b)) return; post({ action: 'delete-recipe', rid: rr.getAttribute('data-rid') }).then(function () { BOOK = BOOK.filter(function (x) { return x.id !== rr.getAttribute('data-rid'); }); d.getElementById('nc-pane').innerHTML = bookPane(); }); break; }
      case 'li-add': { var inp = d.getElementById('nc-li'); if (!inp.value.trim()) return; LIST.items.push({ text: inp.value.trim(), checked: false }); pane(); saveList(true); break; }
      case 'li-copy': if (navigator.clipboard) navigator.clipboard.writeText(listText()).then(function () { toast(L('Copied.', 'Skopírované.')); }); break;
      case 'li-dl': { var blob = new Blob([listText()], { type: 'text/plain;charset=utf-8' }), a = d.createElement('a'); a.href = URL.createObjectURL(blob); a.download = L('shopping-list', 'nakupny-zoznam') + '.txt'; d.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); break; }
      case 'li-share': navigator.share({ title: L('Shopping list', 'Nákupný zoznam'), text: listText() }).catch(function () {}); break;
      case 'li-clear-done': LIST.items = LIST.items.filter(function (i) { return !i.checked; }); pane(); saveList(true); break;
      case 'li-clear': if (!confirmSoft(b)) return; LIST.items = []; pane(); saveList(true); break;
      case 'pf-del': if (!confirmSoft(b)) return; post({ action: 'profile-delete' }).then(function () { PROFILE = null; pane(); toast(L('Profile deleted.', 'Profil je zmazaný.')); }); break;
      case 'export': fetch(CFG.api + '?what=export', { headers: { authorization: 'Bearer ' + TOKEN } }).then(function (r) { return r.blob(); }).then(function (bl) { var a2 = d.createElement('a'); a2.href = URL.createObjectURL(bl); a2.download = 'nia-nutrition-moje-data.json'; d.body.appendChild(a2); a2.click(); setTimeout(function () { a2.remove(); }, 500); }); break;
    }
  });
  // two-tap confirm without browser dialogs
  function confirmSoft(b) {
    if (b.getAttribute('data-sure') === '1') return true;
    var t = b.textContent; b.setAttribute('data-sure', '1'); b.textContent = L('Tap again to confirm', 'Ťukni znova na potvrdenie');
    setTimeout(function () { b.removeAttribute('data-sure'); b.textContent = t; }, 3500); return false;
  }

  /* ---------------------------------------------------------------- voice: browser speech recognition */
  var SR = w.SpeechRecognition || w.webkitSpeechRecognition, rec = null;
  function mic(b) {
    if (!SR) return;
    if (rec) { try { rec.stop(); } catch (e) {} return; }
    var ta = d.getElementById('nc-text'), base = ta.value ? ta.value.replace(/\s*$/, ' ') : '';
    rec = new SR(); rec.lang = EN ? 'en-GB' : 'sk-SK'; rec.interimResults = true; rec.continuous = false;
    rec.onresult = function (ev) { var s = ''; for (var i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript; ta.value = base + s; C.text = ta.value; };
    rec.onerror = function (ev) { toast(ev.error === 'not-allowed' ? L('The microphone is blocked in your browser.', 'Mikrofón je v prehliadači zablokovaný.') : L('I didn’t catch that, try again.', 'Nerozumela som, skús to znova.')); };
    rec.onend = function () { rec = null; var m = root.querySelector('[data-act=mic]'); if (m) m.setAttribute('aria-pressed', 'false'); };
    b.setAttribute('aria-pressed', 'true'); try { rec.start(); track('nutrition_voice'); } catch (e) { rec = null; b.setAttribute('aria-pressed', 'false'); }
  }
  // show the mic only where the browser can do speech recognition
  var showMic = function () { var m = root.querySelector('[data-act=mic]'); if (m && SR) m.hidden = false; };
  new MutationObserver(showMic).observe(root, { childList: true, subtree: true });

  start();
})();

/* Sample day on the sales page (no sign-in): three steps, plays by itself while visible, pauses on interaction. */
(function () {
  var box = document.querySelector('[data-nc-demo]'); if (!box) return;
  var tabs = [].slice.call(box.querySelectorAll('[role="tab"]')), panes = [].slice.call(box.querySelectorAll('[role="tabpanel"]'));
  var bar = box.querySelector('.nc-demo-bar i'), playBtn = box.querySelector('[data-play]');
  var typeEl = box.querySelector('[data-type]'), full = typeEl ? typeEl.textContent : '';
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = [5200, 7600, 6800], step = 0, playing = !calm, seen = false, t0 = 0, raf = 0, typeTimer = 0;
  function show(i) {
    step = (i + 3) % 3;
    tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === step); t.tabIndex = k === step ? 0 : -1; });
    panes.forEach(function (p, k) { p.classList.toggle('is-on', k === step); });
    clearInterval(typeTimer);
    if (typeEl) {
      if (step === 0 && playing && !calm) {
        var n = 0; typeEl.textContent = ''; var c = document.createElement('span'); c.className = 'caret'; typeEl.parentNode.appendChild(c);
        typeTimer = setInterval(function () { n += 2; typeEl.textContent = full.slice(0, n); if (n >= full.length) { clearInterval(typeTimer); c.remove(); } }, 38);
      } else { typeEl.textContent = full; var old = typeEl.parentNode.querySelector('.caret'); if (old) old.remove(); }
    }
    t0 = performance.now(); if (bar) bar.style.width = '0';
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (!playing || !seen || document.hidden) { t0 = now - (bar ? parseFloat(bar.style.width || 0) / 100 * DUR[step] : 0); return; }
    var p = Math.min(1, (now - t0) / DUR[step]); if (bar) bar.style.width = (p * 100).toFixed(1) + '%';
    if (p >= 1) show(step + 1);
  }
  function setPlay(on) { playing = on; playBtn.setAttribute('aria-pressed', on); playBtn.textContent = on ? box.getAttribute('data-l-pause') : box.getAttribute('data-l-play'); }
  tabs.forEach(function (t, k) {
    t.addEventListener('click', function () { setPlay(false); show(k); });
    t.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); setPlay(false); show(step + d); tabs[step].focus(); });
  });
  box.querySelector('[data-prev]').addEventListener('click', function () { setPlay(false); show(step - 1); });
  box.querySelector('[data-next]').addEventListener('click', function () { setPlay(false); show(step + 1); });
  playBtn.addEventListener('click', function () { setPlay(!playing); if (playing) show(step === 2 ? 0 : step + 1); });
  if (!playing) setPlay(false);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: .35 }).observe(box); else seen = true;
  show(0); raf = requestAnimationFrame(tick);
})();
