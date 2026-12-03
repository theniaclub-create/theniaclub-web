/* THE NIA CLUB — orientačný denný príjem a makrá (Mifflin-St Jeor pre ženy).
   Čistý výpočet calc() + jednoduché rozhranie mount(el, opts). Používa ho verejná stránka
   /sk/nutrition/kalkulacka/ aj profil v NIA AI | Nutrition Concierge. */
(function (G) {
  'use strict';
  var ACT = {
    low: { f: 1.4, p: 2.0, name: 'Prevažne sedím', hint: 'Sedavá práca, cvičíš najviac raz do týždňa.' },
    mid: { f: 1.55, p: 2.5, name: 'Stredne aktívna', hint: 'Sedavá práca, ale trénuješ 2–4× týždenne alebo veľa chodíš.' },
    high: { f: 1.725, p: 3.0, name: 'Veľmi aktívna', hint: 'Práca na nohách alebo tréning 5× a viac týždenne.' }
  };
  var PROT = [2.0, 2.2, 2.5, 2.8, 3.0];   // g bielkovín na kg – rozsah THE NIA CLUB
  // cieľ – nastavenie THE NIA CLUB: redukcia −20 %, naberanie +10 %; redukcia nikdy pod pokojový výdaj ani pod 1 200 kcal
  var GOAL = { cut: { k: -0.20, name: 'Redukcia' }, keep: { k: 0, name: 'Udržiavanie' }, gain: { k: 0.10, name: 'Naberanie svalov' } };
  var CUT_MIN_PROT = 2.5, MIN_KCAL = 1200;
  var FAT_SHARE = 0.30;   // 30 % energie z tukov (EFSA: 20–35 %)
  var LIM = { age: [18, 99], height: [140, 210], weight: [40, 200] };
  var num = function (v) { var x = Number(String(v == null ? '' : v).replace(',', '.').trim()); return String(v == null ? '' : v).trim() !== '' && isFinite(x) ? x : null; };

  // {age, height, weight, activity, special} → {ok, kcal, p, f, c, bmr, tdee, factor, protPerKg, fromMacros} | {ok:false, error, field}
  function calc(i) {
    i = i || {};
    if (i.special) return { ok: false, error: 'special' };
    var a = num(i.age), h = num(i.height), w = num(i.weight), act = ACT[i.activity];
    if (a == null || a < LIM.age[0] || a > LIM.age[1]) return { ok: false, error: a != null && a < 18 ? 'minor' : 'age', field: 'age' };
    if (h == null || h < LIM.height[0] || h > LIM.height[1]) return { ok: false, error: 'height', field: 'height' };
    if (w == null || w < LIM.weight[0] || w > LIM.weight[1]) return { ok: false, error: 'weight', field: 'weight' };
    if (!act) return { ok: false, error: 'activity', field: 'activity' };
    var goal = GOAL[i.goal] ? i.goal : 'keep', G0 = GOAL[goal];
    var pk = num(i.protKg); if (pk == null || PROT.indexOf(pk) < 0) pk = act.p;
    var auto = pk === act.p, raised = false;
    if (goal === 'cut' && pk < CUT_MIN_PROT) { pk = CUT_MIN_PROT; raised = true; }
    var bmr = 10 * w + 6.25 * h - 5 * a - 161;            // Mifflin-St Jeor, ženy
    var tdee = bmr * act.f;
    var keepK = Math.round(tdee / 10) * 10, floor = Math.max(bmr, MIN_KCAL), floored = false;
    var want = tdee * (1 + G0.k);
    if (goal === 'cut' && want < floor) { want = floor; floored = true; }
    var kcal = Math.round(want / 10) * 10;
    var p = Math.round(w * pk);
    var f = Math.round(kcal * FAT_SHARE / 9);
    var c = Math.round((kcal - 4 * p - 9 * f) / 4);
    if (c < 0) return { ok: false, error: 'protein', field: 'protKg' };
    var fromMacros = 4 * p + 9 * f + 4 * c;
    return { ok: true, kcal: kcal, p: p, f: f, c: c, bmr: Math.round(bmr), tdee: Math.round(tdee), factor: act.f, protPerKg: pk, protAuto: auto && !raised, protRaised: raised, goal: goal, goalK: G0.k, keepKcal: keepK, floored: floored, fromMacros: fromMacros };
  }
  // súlad energie s makrami (4 / 9 / 4 kcal na gram)
  function check(t) {
    var k = num(t.kcal), p = num(t.p), f = num(t.f), c = num(t.c);
    if (!(k > 0 && p >= 0 && f >= 0 && c >= 0)) return null;
    var m = Math.round(4 * p + 9 * f + 4 * c);
    return { fromMacros: m, diff: m - k, ok: Math.abs(m - k) / k <= 0.05 };
  }

  // kcal z makier: 4 / 9 / 4 kcal na gram. Desatinná čiarka aj bodka, nula je platná, zaokrúhľuje sa až výsledok.
  function parseG(v) {
    var s = String(v == null ? '' : v).replace(/\s+/g, '').replace(',', '.');
    if (s === '') return { empty: true };
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return { bad: true };
    var n = Number(s); return n < 0 ? { neg: true, n: n } : { n: n };
  }
  function fromMacros(t) {
    var r = { ok: false, kcal: null, v: {}, missing: [], neg: [], bad: [] };
    ['p', 'f', 'c'].forEach(function (k) { var x = parseG(t && t[k]); if (x.empty) r.missing.push(k); else if (x.bad) r.bad.push(k); else if (x.neg) r.neg.push(k); else r.v[k] = x.n; });
    if (!r.missing.length && !r.neg.length && !r.bad.length) { r.ok = true; r.kcal = Math.round(4 * r.v.p + 9 * r.v.f + 4 * r.v.c); }
    return r;
  }
  var FERR = { neg: 'Hodnota nemôže byť záporná.', bad: 'Zadaj číslo, napr. 52,5.' };

  var ERR = {
    age: 'Zadaj vek od 18 do 99 rokov.',
    minor: 'Výpočet je určený pre dospelé. Do 18 rokov sa o svojom jedle porozprávaj s lekárom alebo nutričným terapeutom.',
    height: 'Zadaj výšku v centimetroch, od 140 do 210.',
    weight: 'Zadaj hmotnosť v kilogramoch, od 40 do 200.',
    activity: 'Vyber svoju úroveň aktivity.',
    protein: 'Pri takomto množstve bielkovín by nezostali kalórie na sacharidy. Vyber nižšie množstvo.'
  };
  var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };

  // opts: { onUse(targets) – tlačidlo „Použiť tieto hodnoty“, profileUrl – kam zadať známy cieľ, mode }
  function mount(el, opts) {
    opts = opts || {};
    var S = { mode: opts.mode || 'calc', act: 'mid' };
    el.classList.add('kc');
    el.innerHTML =
      '<div class="kc-sw" role="tablist" aria-label="Spôsob">' +
        '<button type="button" role="tab" data-kc-mode="known">Poznám svoj denný cieľ</button>' +
        '<button type="button" role="tab" data-kc-mode="calc">Chcem si ho orientačne vypočítať</button></div>' +
      '<div class="kc-p" data-kc-pane="known">' +
        '<p class="kc-lead">Zadaj makrá od trénerky, nutričného terapeuta alebo zo svojho plánu. Denný príjem v kcal vypočítam sama.</p>' +
        '<div class="kc-g3">' + [['p', 'Bielkoviny (g)'], ['f', 'Tuky (g)'], ['c', 'Sacharidy (g)']].map(function (x) { return '<label><span>' + x[1] + '</span><input inputmode="decimal" autocomplete="off" data-kk="' + x[0] + '"><small class="kc-ferr" data-kferr="' + x[0] + '"></small></label>'; }).join('') + '</div>' +
        '<p class="kc-kout" data-kc-kmsg role="status" aria-live="polite">Doplň všetky tri makrá</p>' +
        (opts.onUse ? '<button type="button" class="kc-btn" data-kc-usek>Použiť tieto hodnoty</button>' : (opts.profileUrl ? '<button type="button" class="kc-btn" data-kc-toprofk>Uložiť do môjho profilu</button><p class="kc-fine">Svoj cieľ si ulož do profilu v <a href="' + esc(opts.profileUrl) + '">NIA AI | Nutrition Concierge</a>, aby podľa neho NIA skladala jedálničky.</p>' : '')) +
      '</div>' +
      '<div class="kc-p" data-kc-pane="calc">' +
        '<p class="kc-lead">Výpočet je pre dospelé ženy. Ide o odhad – telo každej z nás je iné.</p>' +
        '<label class="kc-sp"><input type="checkbox" name="kc_special"><span>Som tehotná, dojčím, mám alebo som mala poruchu príjmu potravy, alebo mám diétu odporučenú lekárom</span></label>' +
        '<div class="kc-special" hidden><p>V takom prípade si denný cieľ nevypočítavaj sama. Použi cieľ, ktorý ti odporučil lekár alebo nutričný terapeut, a zadaj ho cez „Poznám svoj denný cieľ“.</p><button type="button" class="kc-btn gh" data-kc-mode="known">Zadať cieľ od odborníka</button></div>' +
        '<div class="kc-in"><div class="kc-g3">' +
          '<label><span>Vek (roky)</span><input name="kc_age" inputmode="numeric" autocomplete="off"></label>' +
          '<label><span>Výška (cm)</span><input name="kc_height" inputmode="numeric" autocomplete="off"></label>' +
          '<label><span>Hmotnosť (kg)</span><input name="kc_weight" inputmode="decimal" autocomplete="off"></label></div>' +
          '<fieldset class="kc-act"><legend>Aktivita počas bežného týždňa</legend>' +
            Object.keys(ACT).map(function (k) { return '<label><input type="radio" name="kc_activity" value="' + k + '"' + (k === 'mid' ? ' checked' : '') + '><span><b>' + ACT[k].name + '</b><i>' + ACT[k].hint + '</i></span></label>'; }).join('') +
            '<p class="kc-fine">Ak váhaš medzi dvoma, vyber nižšiu. Ľudia svoju aktivitu častejšie preceňujú.</p></fieldset>' +
          '<fieldset class="kc-goal"><legend>Môj cieľ</legend><div>' + Object.keys(GOAL).map(function (k) { return '<label><input type="radio" name="kc_goal" value="' + k + '"' + (k === 'keep' ? ' checked' : '') + '><span>' + GOAL[k].name + '</span></label>'; }).join('') + '</div></fieldset>' +
          '<label class="kc-pk"><span>Bielkoviny na kg hmotnosti</span><select name="kc_protKg"><option value="">Podľa aktivity (2,0 / 2,5 / 3,0 g)</option>' + PROT.map(function (x) { return '<option value="' + x + '">' + String(x.toFixed(1)).replace('.', ',') + ' g na kg</option>'; }).join('') + '</select></label>' +
          '<button type="button" class="kc-btn" data-kc-run>Vypočítať</button></div>' +
        '<p class="kc-msg err" data-kc-err role="alert"></p>' +
        '<div class="kc-res" data-kc-res hidden></div>' +
      '</div>';
    var q = function (s) { return el.querySelector(s); };
    // public page → Concierge profile: the numbers wait in this phone until she opens her profile (also after signing in or buying)
    function toProfile(t) {
      try { localStorage.setItem('nc_kc_pend', JSON.stringify({ p: t.p, f: t.f, c: t.c, kcal: t.kcal, t: Date.now() })); } catch (e) {}
      location.href = opts.profileUrl + '#profile';
    }
    function setMode(m) {
      S.mode = m;
      Array.prototype.forEach.call(el.querySelectorAll('[role=tab]'), function (b) { var on = b.getAttribute('data-kc-mode') === m; b.setAttribute('aria-selected', on); b.classList.toggle('on', on); });
      Array.prototype.forEach.call(el.querySelectorAll('[data-kc-pane]'), function (p) { p.hidden = p.getAttribute('data-kc-pane') !== m; });
    }
    function known() {
      var t = {}; Array.prototype.forEach.call(el.querySelectorAll('[data-kk]'), function (i) { t[i.getAttribute('data-kk')] = i.value; });
      var r = fromMacros(t), m = q('[data-kc-kmsg]');
      ['p', 'f', 'c'].forEach(function (k) {
        var e = r.neg.indexOf(k) >= 0 ? 'neg' : r.bad.indexOf(k) >= 0 ? 'bad' : '', i = q('[data-kk=' + k + ']');
        if (e) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid');
        q('[data-kferr=' + k + ']').textContent = e ? FERR[e] : '';
      });
      m.className = 'kc-kout' + (r.ok ? ' ok' : '');
      m.textContent = r.ok ? 'Denný príjem: ' + fmt(r.kcal) + ' kcal' : r.missing.length ? 'Doplň všetky tri makrá' : 'Oprav označenú hodnotu';
      return r.ok ? { kcal: r.kcal, p: r.v.p, f: r.v.f, c: r.v.c, ok: true } : null;
    }
    function run() {
      var f = q('[data-kc-pane=calc]'), err = q('[data-kc-err]'), res = q('[data-kc-res]'), F = function (n) { return f.querySelector('[name=kc_' + n + ']'); };
      var r = calc({ age: F('age').value, height: F('height').value, weight: F('weight').value, activity: (f.querySelector('input[name=kc_activity]:checked') || {}).value, protKg: F('protKg').value, goal: (f.querySelector('input[name=kc_goal]:checked') || {}).value, special: F('special').checked });
      Array.prototype.forEach.call(f.querySelectorAll('input,select'), function (i) { i.removeAttribute('aria-invalid'); });
      if (!r.ok) { res.hidden = true; err.textContent = ERR[r.error] || ''; if (r.field && F(r.field) && r.field !== 'activity' && F(r.field)) F(r.field).setAttribute('aria-invalid', 'true'); return; }
      err.textContent = '';
      S.last = r;
      res.hidden = false;
      res.innerHTML = '<p class="kc-eb">Tvoj orientačný denný príjem · ' + GOAL[r.goal].name.toLowerCase() + '</p><p class="kc-k"><b>' + fmt(r.fromMacros) + '</b> kcal</p>' +
        '<div class="kc-m"><div><b>' + r.p + ' g</b><span>bielkoviny</span></div><div><b>' + r.f + ' g</b><span>tuky</span></div><div><b>' + r.c + ' g</b><span>sacharidy</span></div></div>' +
        '<p class="kc-ck">Kontrola: ' + r.p + ' × 4 + ' + r.f + ' × 9 + ' + r.c + ' × 4 = ' + fmt(r.fromMacros) + ' kcal ✓</p>' +
        '<p class="kc-fine">' + (r.goal === 'cut' ? 'Je to príjem na postupné chudnutie, o 20 % menej, ako pri tvojej aktivite spáliš' + (r.floored ? ' – upravený tak, aby nešiel pod tvoj pokojový výdaj' : '') + '. Na udržanie by to bolo ' + fmt(r.keepKcal) + ' kcal.' : r.goal === 'gain' ? 'Je to príjem na naberanie svalov, o 10 % viac, ako pri tvojej aktivite spáliš. Funguje spolu so silovým tréningom. Na udržanie by to bolo ' + fmt(r.keepKcal) + ' kcal.' : 'Je to príjem na udržanie hmotnosti pri tvojej aktivite.') + ' Ak máš zdravotné ťažkosti, cieľ si over s lekárom alebo nutričným terapeutom.</p>' +
        (opts.onUse ? '<button type="button" class="kc-btn" data-kc-use>Použiť tieto hodnoty</button>' : opts.profileUrl ? '<button type="button" class="kc-btn" data-kc-toprof>Uložiť do môjho profilu</button><p class="kc-fine">Prenesie ťa do profilu v NIA AI | Nutrition Concierge s vyplnenými hodnotami. Uložíš ich jedným ťuknutím a menu sa budú riadiť nimi.</p>' : '') +
        '<details class="kc-how"><summary>Ako som to vypočítala</summary><ul>' +
          '<li>Pokojový výdaj podľa rovnice Mifflin-St Jeor pre ženy: 10 × hmotnosť + 6,25 × výška − 5 × vek − 161 = ' + fmt(r.bmr) + ' kcal.</li>' +
          '<li>Vynásobený tvojou aktivitou (× ' + String(r.factor).replace('.', ',') + ') = ' + fmt(r.tdee) + ' kcal, zaokrúhlené na desiatky.</li>' +
          (r.goal !== 'keep' ? '<li>Cieľ ' + GOAL[r.goal].name.toLowerCase() + ': ' + (r.goal === 'cut' ? '−20 %' : '+10 %') + (r.floored ? ', ale nie menej ako pokojový výdaj (a aspoň 1 200 kcal)' : '') + ' = ' + fmt(r.kcal) + ' kcal. Úprava −20 % / +10 % je nastavenie THE NIA CLUB.</li>' : '') +
          (r.fromMacros !== r.kcal ? '<li>Makrá sú zaokrúhlené na celé gramy, preto spolu dávajú ' + fmt(r.fromMacros) + ' kcal. Toto číslo vidíš hore aj v profile.</li>' : '') +
          (r.protRaised ? '<li>Pri redukcii počítame bielkoviny aspoň 2,5 g na kg, aby si si udržala svaly.</li>' : '') +
          '<li>Bielkoviny ' + r.protPerKg.toFixed(1).replace('.', ',') + ' g na kg hmotnosti' + (r.protAuto ? ' podľa tvojej aktivity' : '') + ', tuky 30 % energie, sacharidy zvyšok.</li>' +
          '<li>Bielkoviny počítame v rozsahu 2,0–3,0 g na kg – takto ich nastavujeme v THE NIA CLUB pre ženy, ktoré trénujú. Spoločnosť ISSN uvádza pre väčšinu cvičiacich 1,4–2,0 g na kg a pri chudnutí so silovým tréningom 2,3–3,1 g na kg.</li>' +
          '<li>Zdroje: Mifflin MD a kol., Am J Clin Nutr 1990;51:241–247 · Jäger R a kol., J Int Soc Sports Nutr 2017;14:20 · EFSA, referenčné hodnoty pre tuky (20–35 % energie), 2010.</li></ul></details>';
      try { res.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-kc-mode],[data-kc-use],[data-kc-usek],[data-kc-run],[data-kc-toprof],[data-kc-toprofk]'); if (!b) return;
      if (b.hasAttribute('data-kc-toprof') && S.last) { toProfile({ kcal: S.last.fromMacros, p: S.last.p, f: S.last.f, c: S.last.c }); return; }
      if (b.hasAttribute('data-kc-toprofk')) { var kk = known(); if (kk) toProfile(kk); return; }
      if (b.hasAttribute('data-kc-run')) { run(); return; }
      if (b.hasAttribute('data-kc-mode')) { setMode(b.getAttribute('data-kc-mode')); return; }
      if (b.hasAttribute('data-kc-use') && S.last && opts.onUse) opts.onUse({ kcal: S.last.fromMacros, p: S.last.p, f: S.last.f, c: S.last.c });
      if (b.hasAttribute('data-kc-usek') && opts.onUse) { var k = known(); if (k) opts.onUse(k); }
    });
    el.addEventListener('input', function (e) { if (e.target.hasAttribute('data-kk')) known(); });
    el.addEventListener('change', function (e) {
      if (e.target.getAttribute('name') === 'kc_special') { q('.kc-special').hidden = !e.target.checked; q('.kc-in').hidden = e.target.checked; q('[data-kc-res]').hidden = true; q('[data-kc-err]').textContent = ''; }
    });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.closest('[data-kc-pane=calc]') && e.target.matches('input[inputmode]')) { e.preventDefault(); run(); } });
    setMode(S.mode);
    return { setMode: setMode };
  }
  G.NiaKcal = { calc: calc, check: check, fromMacros: fromMacros, mount: mount, ACT: ACT };
})(typeof window !== 'undefined' ? window : globalThis);
