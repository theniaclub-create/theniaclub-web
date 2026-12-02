/* ASK NIA ✦ — personal AI fitness concierge of THE NIA CLUB
   Talks to /api/ask-nia (Netlify Function, key stays on the server). In the preview build it only shows sample answers. */
(function () {
  'use strict';
  var d = document, w = window;
  var LIVE = /(^|\.)theniaclub\.(com|sk)$|\.netlify\.app$/.test(location.hostname);
  var SK = (d.documentElement.lang || 'en').indexOf('sk') === 0;
  var LANG = SK ? 'sk' : 'en';
  var MAXLEN = 1500;

  /* site root (works for pretty URLs in production and index.html links in the preview) */
  var ROOT = (function () {
    var m = d.querySelector('link[rel=manifest]');
    try { return m ? new URL('..', m.href).href : location.origin + '/'; } catch (e) { return '/'; }
  })();
  function href(path) {
    if (LIVE) return path;
    var p = path.replace(/^\//, ''), hash = '';
    var i = p.indexOf('#'); if (i >= 0) { hash = p.slice(i); p = p.slice(0, i); }
    return ROOT + p + (p === '' || /\/$/.test(p) ? 'index.html' : '') + hash;
  }

  var TX = SK ? {
    fab: 'ASK NIA', fabLabel: 'Otvoriť ASK NIA, AI asistentku THE NIA CLUB',
    sub: 'Tvoja osobná AI fitness concierge', close: 'Zavrieť', reset: 'Nový rozhovor',
    welcome: 'Ahoj, kráska! 🤍 Som ASK NIA, tvoja osobná AI asistentka THE NIA CLUB. Čo dnes spolu vyriešime?',
    chips: ['Chcem začať s online coachingom', 'Pomôž mi vybrať tréningový program', 'Mám otázku o tréningu', 'Chcem si formovať zadok', 'Mám otázku k objednávke', 'Chcem sa dozvedieť viac o Nikol'],
    mic: 'Hovoriť (beta)', micStop: 'Zastaviť nahrávanie', listening: 'Počúvam… hovor', speakOn: 'Čítať odpovede nahlas (beta)', speakOff: 'Vypnúť čítanie nahlas',
    micDenied: 'Mikrofón je zablokovaný. Povoľ ho v nastaveniach prehliadača, alebo mi napíš 🤍', micFail: 'Nerozumela som, skús to prosím znova alebo napíš.',
    voiceNote: 'Hlasový režim (beta): reč prepisuje na text tvoj prehliadač (napr. Google alebo Apple). Viac v <a href="{p}">ochrane súkromia</a>.',
    cornersTitle: 'Kútiky ASK NIA', modeOn: 'Kútik', modeOff: 'Zavrieť kútik',
    corners: [
      ['program', '🧭', 'Find My Program', 'Pár otázok a odporúčim ti ten pravý program', 'Pomôž mi nájsť program, ktorý mi sedí.'],
      ['science', '🍑', 'Booty Science', 'Ako naozaj rastú sedacie svaly', 'Vysvetli mi, ako fungujú a rastú sedacie svaly.'],
      ['exercise', '🏋️', 'Exercise Library', 'Technika cvikov krok za krokom', 'Chcem sa naučiť správnu techniku cviku.'],
      ['kitchen', '🥗', 'Nia’s Kitchen', 'Recepty s bielkovinami + kcal a makrá na 100 g', 'Daj mi recept s dostatkom bielkovín aj s kcal a makrami na 100 g.'],
      ['mindset', '✨', 'Mindset Corner', 'Motivácia, disciplína a sebavedomie', 'Potrebujem nakopnúť motiváciu a disciplínu.'],
      ['nutrition', '🍽️', 'NIA AI | Nutrition Concierge', 'Jedálniček podľa chutí, chladničky a tvojich makier', '']
    ],
    ph: 'Napíš svoju otázku…', send: 'Odoslať', msgLabel: 'Tvoja správa',
    noteTitle: 'Skôr než začneme',
    note: 'Píšeš s <b>AI asistentkou</b> THE NIA CLUB, nie priamo s Nikol. Odpovede sú orientačné a nenahrádzajú lekára ani fyzioterapeuta. Prosím, nepíš sem zdravotné ani iné citlivé údaje. Správy spracúva AI služba Anthropic; rozhovor neukladáme. Viac v <a href="{p}">ochrane súkromia</a>.',
    agree: 'Rozumiem, začnime', foot: 'AI asistentka · môže sa pomýliť', contact: 'Napísať Nikol',
    youLabel: 'Ty', botLabel: 'ASK NIA',
    errRate: 'Dnes sme si toho napísali naozaj veľa 🤍 Daj mi chvíľku pauzu a skús to o pár minút, alebo napíš priamo Nikol.',
    errBusy: 'Teraz sa mi nedarí odpovedať. Skús to o chvíľu, alebo napíš priamo Nikol — tlačidlo „Napísať Nikol“ je hneď nižšie.',
    errLong: 'Táto správa je na mňa pridlhá. Skús ju prosím skrátiť (najviac 1 500 znakov).',
    previewFree: 'Toto je náhľad webu, takže tu ešte neodpovedám naostro. Skutočná AI sa zapne po zverejnení na theniaclub.com. Vyskúšaj zatiaľ rýchle možnosti.',
    previewTag: 'Ukážka odpovede v náhľade',
    cTitle: 'Správa pre Nikol', cLead: 'Nikol číta každú správu sama a odpíše ti osobne na e-mail.',
    cName: 'Tvoje meno', cEmail: 'E-mail', cMsg: 'Správa', cAttach: 'Priložiť tento rozhovor s ASK NIA',
    cConsent: 'Súhlasím so spracovaním údajov na vybavenie mojej správy podľa <a href="{p}">ochrany súkromia</a>.',
    cSend: 'Odoslať Nikol', cBack: '← Späť do chatu', cOk: 'Ďakujem 🤍 Správa je u Nikol, ozve sa ti osobne na e-mail.',
    cErr: 'Správu sa nepodarilo odoslať. Skús to znova alebo napíš na theniaclub@gmail.com.', cPreview: 'Náhľad: na živom webe sa správa odošle Nikol.'
  } : {
    fab: 'ASK NIA', fabLabel: 'Open ASK NIA, the AI assistant of THE NIA CLUB',
    sub: 'Your personal AI fitness concierge', close: 'Close', reset: 'New conversation',
    welcome: 'Hi, gorgeous! 🤍 I’m ASK NIA, the personal AI assistant of THE NIA CLUB. What shall we sort out today?',
    chips: ['I want to start online coaching', 'Help me choose a training programme', 'I have a training question', 'I want to shape my glutes', 'I have a question about my order', 'Tell me more about Nikol'],
    mic: 'Speak (beta)', micStop: 'Stop recording', listening: 'Listening… speak now', speakOn: 'Read answers aloud (beta)', speakOff: 'Stop reading aloud',
    micDenied: 'The microphone is blocked. Allow it in your browser settings, or just type to me 🤍', micFail: 'I didn’t catch that, please try again or type.',
    voiceNote: 'Voice mode (beta): your browser turns speech into text (e.g. Google or Apple). More in the <a href="{p}">privacy notice</a>.',
    cornersTitle: 'ASK NIA corners', modeOn: 'Corner', modeOff: 'Close corner',
    corners: [
      ['program', '🧭', 'Find My Program', 'A few questions and I’ll match you with the right programme', 'Help me find the programme that fits me.'],
      ['science', '🍑', 'Booty Science', 'How glutes really grow', 'Explain how the glutes work and grow.'],
      ['exercise', '🏋️', 'Exercise Library', 'Exercise technique step by step', 'I want to learn the right technique for an exercise.'],
      ['kitchen', '🥗', 'Nia’s Kitchen', 'Protein-rich recipes + kcal & macros per 100 g', 'Give me a protein-rich recipe with kcal and macros per 100 g.'],
      ['mindset', '✨', 'Mindset Corner', 'Motivation, discipline and confidence', 'I need a boost of motivation and discipline.'],
      ['nutrition', '🍽️', 'NIA AI | Nutrition Concierge', 'A day of meals from your cravings, fridge and macros', '']
    ],
    ph: 'Type your question…', send: 'Send', msgLabel: 'Your message',
    noteTitle: 'Before we start',
    note: 'You are chatting with the <b>AI assistant</b> of THE NIA CLUB, not with Nikol herself. Answers are general guidance and don’t replace a doctor or physio. Please don’t share health or other sensitive details here. Messages are processed by the AI service Anthropic; we don’t store the conversation. More in the <a href="{p}">privacy notice</a>.',
    agree: 'Got it, let’s start', foot: 'AI assistant · can make mistakes', contact: 'Message Nikol',
    youLabel: 'You', botLabel: 'ASK NIA',
    errRate: 'We’ve talked a lot today 🤍 Give me a short break and try again in a few minutes, or message Nikol directly.',
    errBusy: 'I can’t answer right now. Please try again in a moment, or message Nikol directly with the “Message Nikol” button below.',
    errLong: 'That message is a bit too long for me. Please shorten it (max 1,500 characters).',
    previewFree: 'This is a preview of the site, so I’m not answering live yet. The real AI switches on once the site is published on theniaclub.com. Try the quick options for now.',
    previewTag: 'Sample answer in the preview',
    cTitle: 'Message to Nikol', cLead: 'Nikol reads every message herself and will reply personally by email.',
    cName: 'Your name', cEmail: 'Email', cMsg: 'Message', cAttach: 'Attach this ASK NIA conversation',
    cConsent: 'I agree to the processing of my details to answer my message, as described in the <a href="{p}">privacy notice</a>.',
    cSend: 'Send to Nikol', cBack: '← Back to chat', cOk: 'Thank you 🤍 Your message is with Nikol; she will reply personally by email.',
    cErr: 'The message could not be sent. Please try again or email theniaclub@gmail.com.', cPreview: 'Preview: on the live site this goes to Nikol.'
  };
  var P = function (p) { return SK ? '/sk/' + p : '/' + p; };

  /* sample answers for the preview build only (facts taken from the site) */
  var DEMO = SK ? [
    'Online coaching je kompletné vedenie s Nikol: tréningový plán, jedálniček, odporúčania k suplementácii a pravidelné foto alebo video kontroly. Začína na 2 mesiacoch za **199 €**, rok vychádza najvýhodnejšie (799 €).\n\nStačí vyplniť krátku prihlášku a Nikol sa ti osobne ozve do 24 hodín: [Prihláška](' + P('apply/') + ')\n\nAký je teraz tvoj hlavný cieľ — postava, sila, alebo celkový reštart?',
    'Rada ti pomôžem vybrať. Povedz mi dve veci:\n- trénuješ v posilňovni, alebo doma?\n- chceš osobné vedenie a kontroly, alebo ti stačí plán, s ktorým pôjdeš sama?\n\nPodľa toho ti odporučím BootyCartel Program, plán na mieru alebo online coaching.',
    'Jasné, pýtaj sa — technika, rozcvička, koľkokrát týždenne, ako pridávať váhu… Ak riešiš bolesť, zranenie alebo obdobie po pôrode, tam je prvý krok lekár alebo fyzioterapeut. Na čo sa chceš pozrieť?',
    'Na zadok má Nikol dve cesty:\n- **BootyCartel Program** (69 €) — individuálny plán na rast a tvarovanie zadku, doma alebo v posilňovni, trénuješ samostatne. [Pozrieť program](' + P('bootycartel/') + ')\n- Ebook Booty plán na január (22,90 €) — 4 týždne, 33 cvikov s fotkami. [Ebook](' + P('booty-plan/') + ')\n\nChceš skôr plán na mieru, alebo hotový 4-týždňový program?',
    'K objednávkam a platbám nemám prístup, takže stav konkrétnej objednávky ti nepoviem. Napíš priamo Nikol cez tlačidlo „Napísať Nikol“ nižšie alebo na theniaclub@gmail.com a ozve sa ti osobne.\n\nPri ebooku sa platobné údaje zobrazia hneď po objednávke a PDF príde e-mailom po prijatí platby.',
    'Nikol Klimová, vo fitness svete Nia, trénuje ženy 11 rokov, osobne v Bratislave aj online. Je zakladateľkou BootyCartel, NiaFitTeam a THE NIA CLUB a špecializuje sa na ženské proporcie a sedacie svaly. Každú prihlášku číta sama. [Viac o Nikol](' + P('meet-nikol/') + ')'
  ] : [
    'Online coaching is full guidance with Nikol: a training plan, a meal plan, supplement advice and regular photo or video check-ins. It starts at 2 months for **199 €**; a full year is the best value (799 €).\n\nFill in the short application and Nikol replies personally within 24 hours: [Apply](' + P('apply/') + ')\n\nWhat is your main goal right now: shape, strength or a full reset?',
    'Happy to help you choose. Tell me two things:\n- do you train at the gym or at home?\n- do you want personal guidance and check-ins, or a plan you follow on your own?\n\nThen I can point you to the BootyCartel Program, a custom plan or online coaching.',
    'Of course, ask away: technique, warm-up, how often to train, how to add weight… If you are dealing with pain, an injury or the postpartum period, the first step is a doctor or physio. What would you like to look at?',
    'For glutes Nikol has two routes:\n- **BootyCartel Program** (69 €): a custom plan to grow and shape your glutes, at home or at the gym, training on your own. [See the programme](' + P('bootycartel/') + ')\n- Ebook Booty plan for January (22,90 €): 4 weeks, 33 exercises with photos. [Ebook](' + P('booty-plan/') + ')\n\nWould you prefer a custom plan or a ready 4-week programme?',
    'I don’t have access to orders or payments, so I can’t check a specific order. Message Nikol with the “Message Nikol” button below or at theniaclub@gmail.com and she will reply personally.\n\nFor the ebook, payment details appear right after ordering and the PDF arrives by email once the payment is in.',
    'Nikol Klimová, known in fitness as Nia, has coached women for 11 years, in person in Bratislava and online. She founded BootyCartel, NiaFitTeam and THE NIA CLUB and specialises in female proportions and glute development. She reads every application herself. [More about Nikol](' + P('meet-nikol/') + ')'
  ];

  var DEMO_C = SK ? {
    program: 'Poďme na to 🤍 Prvá otázka: **aký je tvoj hlavný cieľ?**\n- tvarovanie a rast zadku\n- celková postava\n- sila a kondícia\n- reštart po pauze\n\nPotom sa spýtam ešte na pár vecí (doma či posilňovňa, skúsenosti, čas) a odporučím ti jeden program, ktorý ti bude sedieť.',
    science: 'Sedacie svaly tvoria tri svaly: **veľký** (dáva tvar a silu pri vystieraní bedra), **stredný** a **malý** (stabilita panvy a „bočný“ tvar).\n\nRastú vďaka niekoľkým veciam spolu:\n- **progresívne preťaženie** — postupne pridávať váhu alebo opakovania\n- plný rozsah pohybu a kontrola\n- 2–3 tréningy zadku týždenne\n- dosť bielkovín, energie a spánku\n- trpezlivosť — zmeny sa počítajú v mesiacoch\n\nGenetika a tvar panvy sú u každej iné, a to je v poriadku. Čo ťa zaujíma viac?',
    exercise: 'Jasné! Ktorý cvik ťa zaujíma? Napríklad hip thrust, rumunský mŕtvy ťah, bulharský drep alebo abdukcie.\n\nVysvetlím ti východiskovú polohu, pohyb, dýchanie, najčastejšie chyby aj ľahšiu a ťažšiu verziu. Fotky 33 cvikov nájdeš v ebooku [Booty plán](' + P('booty-plan/') + ').',
    kitchen: 'Tu je nápad na rýchly obed 🥗\n\n**Kuracie fajitas bowl**\n- 150 g kuracích pŕs\n- 60 g ryže (suchej)\n- 100 g papriky, 50 g cibule\n- 60 g čiernej fazule (scedenej)\n- 40 g avokáda\n- 50 g gréckeho jogurtu 0 %\n- 5 g olivového oleja\n\nKura s paprikou a cibuľou opeč na oleji s fajitas korením, podávaj na ryži s fazuľou, avokádom a lyžicou jogurtu.\n\nNa 100 g: 129 kcal · bielkoviny 9,9 g · sacharidy 15,0 g · tuky 3,1 g\nCelé jedlo (cca 515 g): 664 kcal · bielkoviny 50,8 g · sacharidy 77,5 g · tuky 16,1 g\n\nHodnoty sú orientačné, líšia sa podľa konkrétnych produktov. Ak by si chcela jedálniček na mieru, ten pripraví Nikol v [jedálnom pláne](' + P('coaching/') + ').',
    mindset: 'Motivácia príde a odíde — preto stavaj na **malých krokoch**, ktoré urobíš aj v horší deň:\n- naplánuj si tréningy do kalendára ako stretnutie\n- keď nemáš chuť, sprav len rozcvičku — často ostaneš\n- po vynechaní nič „nedobiehaj“, jednoducho pokračuj ďalším tréningom\n- sleduj, čo zvládneš, nielen číslo na váhe\n\nČo ťa teraz najviac brzdí? 🤍\n\n_Mindset kútik nie je psychoterapia._'
  } : {
    program: 'Let’s do it 🤍 First question: **what is your main goal?**\n- shaping and growing your glutes\n- overall shape\n- strength and fitness\n- a fresh start after a break\n\nThen I’ll ask a few more things (home or gym, experience, time) and recommend one programme that fits you.',
    science: 'Your glutes are three muscles: **gluteus maximus** (shape and power when you extend the hip), **medius** and **minimus** (pelvic stability and the “side” shape).\n\nThey grow from several things together:\n- **progressive overload**: gradually adding weight or reps\n- full range of motion and control\n- 2–3 glute sessions a week\n- enough protein, energy and sleep\n- patience: changes are counted in months\n\nGenetics and pelvis shape differ for everyone, and that’s fine. What would you like to dig into?',
    exercise: 'Sure! Which exercise? For example hip thrust, Romanian deadlift, Bulgarian split squat or abductions.\n\nI’ll explain the setup, the movement, breathing, common mistakes and an easier and harder version. Photos of 33 exercises are in the [Booty plan ebook](' + P('booty-plan/') + ').',
    kitchen: 'Here’s a quick lunch idea 🥗\n\n**Chicken fajita bowl**\n- 150 g chicken breast\n- 60 g rice (dry)\n- 100 g pepper, 50 g onion\n- 60 g black beans (drained)\n- 40 g avocado\n- 50 g 0% Greek yoghurt\n- 5 g olive oil\n\nPan-fry the chicken with pepper and onion in the oil with fajita spice, serve on rice with beans, avocado and a spoon of yoghurt.\n\nPer 100 g: 129 kcal · protein 9.9 g · carbs 15.0 g · fat 3.1 g\nWhole meal (approx. 515 g): 664 kcal · protein 50.8 g · carbs 77.5 g · fat 16.1 g\n\nValues are approximate and vary by product. If you want a personal meal plan, Nikol creates one in a [custom meal plan](' + P('coaching/') + ').',
    mindset: 'Motivation comes and goes, so build on **small steps** you can do even on a bad day:\n- put workouts in your calendar like a meeting\n- if you don’t feel like it, just do the warm-up; you’ll often stay\n- after a missed session don’t “make up” for it, just carry on\n- track what you manage, not only the number on the scale\n\nWhat’s holding you back most right now? 🤍\n\n_The Mindset corner is not psychotherapy._'
  };

  function track(n, p) { try { w.niaTrack && w.niaTrack(n, p || {}); } catch (e) {} }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* tiny, safe markdown: paragraphs, "- " lists, **bold**, [text](link) for internal pages, Instagram and mailto only */
  function safeHref(u) {
    if (/^\/(?!\/)[\w\-\/#.]*$/.test(u)) return { h: href(u), ext: false };
    if (/^https:\/\/(www\.)?instagram\.com\/[\w.\-\/]*$/.test(u)) return { h: u, ext: true };
    if (/^mailto:[\w.+\-]+@[\w.\-]+$/.test(u)) return { h: u, ext: false };
    return null;
  }
  function inline(t) {
    t = esc(t);
    t = t.replace(/\[([^\]\n]{1,140})\]\(([^)\s]{1,300})\)/g, function (m, label, u) {
      var s = safeHref(u.replace(/&amp;/g, '&'));
      return s ? '<a href="' + esc(s.h) + '"' + (s.ext ? ' target="_blank" rel="noopener"' : '') + ' data-an-link>' + label + '</a>' : label;
    });
    t = t.replace(/\*\*([^*\n]{1,200})\*\*/g, '<strong>$1</strong>');
    t = t.replace(/(^|\s)_([^_\n]{1,200})_(?=\s|$|[.,!?])/g, '$1<em>$2</em>');
    return t;
  }
  function md(text) {
    var out = '', list = null;
    text.replace(/\r/g, '').split('\n').forEach(function (line) {
      var m = line.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)$/);
      if (m) { if (!list) { list = []; } list.push('<li>' + inline(m[1]) + '</li>'); return; }
      if (list) { out += '<ul>' + list.join('') + '</ul>'; list = null; }
      if (line.trim()) out += '<p>' + inline(line.trim()) + '</p>';
    });
    if (list) out += '<ul>' + list.join('') + '</ul>';
    return out;
  }

  /* ---------- state ---------- */
  var log = [];
  try { log = JSON.parse(ss('nia_ask_log') || '[]'); if (!Array.isArray(log)) log = []; } catch (e) { log = []; }
  function save() { ss('nia_ask_log', JSON.stringify(log.slice(-30))); }
  var MODES = TX.corners.map(function (c) { return c[0]; });
  var mode = ss('nia_ask_mode'); if (MODES.indexOf(mode) < 0) mode = '';
  var busy = false;
  var orb = function (st) { if (w.NIA_ORB) w.NIA_ORB(st); };   /* the orb shows what the assistant is really doing */

  /* ---------- markup ---------- */
  var privacy = href(P('privacy/'));
  var fab = d.createElement('button');
  fab.type = 'button'; fab.className = 'an-fab'; fab.setAttribute('aria-label', TX.fabLabel); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'ask-nia');
  fab.innerHTML = '<span class="an-fab-t">' + TX.fab + '</span><span class="an-star" aria-hidden="true">✦</span>';

  var box = d.createElement('div');
  box.id = 'ask-nia'; box.className = 'an'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'ASK NIA'); box.hidden = true;
  box.innerHTML =
    '<div class="an-head">' +
      '<div class="an-id"><span class="an-mono nia-orb" aria-hidden="true"><i></i></span><div><h2 class="an-title">ASK NIA <span aria-hidden="true">✦</span></h2><p class="an-sub">' + TX.sub + '</p></div></div>' +
      '<div class="an-tools"><button type="button" class="an-ico an-spk" hidden aria-pressed="false" title="' + TX.speakOn + '" aria-label="' + TX.speakOn + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="w" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg></button><button type="button" class="an-ico an-reset" title="' + TX.reset + '" aria-label="' + TX.reset + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg></button>' +
      '<button type="button" class="an-ico an-x" aria-label="' + TX.close + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
    '</div>' +
    '<div class="an-body">' +
      '<div class="an-log" role="log" aria-live="polite" aria-relevant="additions"></div>' +
      '<div class="an-gate" hidden><p class="an-gate-t">' + TX.noteTitle + '</p><p>' + TX.note.replace('{p}', privacy) + '</p><button type="button" class="an-agree">' + TX.agree + '</button></div>' +
      '<form class="an-contact" hidden novalidate>' +
        '<button type="button" class="an-back">' + TX.cBack + '</button>' +
        '<p class="an-gate-t">' + TX.cTitle + '</p><p class="an-lead">' + TX.cLead + '</p>' +
        '<label>' + TX.cName + ' *<input name="meno" required autocomplete="name" maxlength="120"></label>' +
        '<label>' + TX.cEmail + ' *<input name="email" type="email" required autocomplete="email" maxlength="160"></label>' +
        '<label>' + TX.cMsg + ' *<textarea name="sprava" required maxlength="3000" rows="4"></textarea></label>' +
        '<label class="an-chk"><input type="checkbox" name="attach" checked><span>' + TX.cAttach + '</span></label>' +
        '<label class="an-chk"><input type="checkbox" name="suhlas" required><span>' + TX.cConsent.replace('{p}', privacy) + '</span></label>' +
        '<p class="an-hp" aria-hidden="true"><input name="bot-field" tabindex="-1" autocomplete="off"></p>' +
        '<button type="submit" class="an-csend">' + TX.cSend + '</button><p class="an-cnote" role="status" aria-live="polite"></p>' +
      '</form>' +
    '</div>' +
    '<div class="an-foot">' +
      '<p class="an-mode" hidden><span class="an-mode-t"></span><button type="button" class="an-mode-x" aria-label="' + TX.modeOff + '">×</button></p>' +
      '<form class="an-form"><label class="sr" for="an-in">' + TX.msgLabel + '</label>' +
        '<textarea id="an-in" rows="1" maxlength="' + MAXLEN + '" placeholder="' + TX.ph + '" enterkeyhint="send"></textarea>' +
        '<button type="button" class="an-mic" hidden aria-pressed="false" title="' + TX.mic + '" aria-label="' + TX.mic + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/></svg></button>' +
        '<button type="submit" class="an-send" aria-label="' + TX.send + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button></form>' +
      '<p class="an-vnote" hidden>' + TX.voiceNote.replace('{p}', privacy) + '</p>' +
      '<p class="an-meta"><span>' + TX.foot + '</span><button type="button" class="an-to-nikol">' + TX.contact + ' →</button></p>' +
    '</div>';

  d.body.appendChild(fab); d.body.appendChild(box);
  var $ = function (s) { return box.querySelector(s); };
  var elLog = $('.an-log'), gate = $('.an-gate'), cform = $('.an-contact'), form = $('.an-form'), input = $('#an-in'), sendBtn = $('.an-send'), foot = $('.an-foot');
  setTimeout(function () { fab.classList.add('in'); }, 900);
  if (log.length) fab.classList.add('has');

  /* ---------- rendering ---------- */
  function bubble(role, html, extraCls) {
    var el = d.createElement('div');
    el.className = 'an-msg ' + (role === 'user' ? 'an-u' : 'an-b') + (extraCls ? ' ' + extraCls : '');
    el.innerHTML = '<span class="sr">' + (role === 'user' ? TX.youLabel : TX.botLabel) + ': </span><div class="an-txt">' + html + '</div>';
    elLog.appendChild(el); scroll(); return el;
  }
  function chips() {
    var wrap = d.createElement('div'); wrap.className = 'an-chips';
    TX.chips.forEach(function (c, i) {
      var b = d.createElement('button'); b.type = 'button'; b.textContent = c;
      b.addEventListener('click', function () { track('ask_nia_chip', { chip: i }); ask(c, i); });
      wrap.appendChild(b);
    });
    elLog.appendChild(wrap); scroll();
  }
  function corners() {
    var wrap = d.createElement('div'); wrap.className = 'an-corners'; wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', TX.cornersTitle);
    TX.corners.forEach(function (c) {
      var b = d.createElement('button'); b.type = 'button'; b.className = 'an-corner' + (c[0] === mode ? ' on' : '');
      b.innerHTML = '<span class="an-c-ico" aria-hidden="true">' + c[1] + '</span><span class="an-c-n">' + esc(c[2]) + '</span><span class="an-c-d">' + esc(c[3]) + '</span>';
      b.addEventListener('click', function () { if (busy) return; setMode(c[0]); track('ask_nia_corner', { corner: c[0] }); if (c[0] === 'nutrition') nutritionIntro(); else ask(c[4], null, c[0]); });
      wrap.appendChild(b);
    });
    elLog.appendChild(wrap);
  }
  function setMode(m) {
    mode = MODES.indexOf(m) >= 0 ? m : ''; ss('nia_ask_mode', mode || null);
    var bar = $('.an-mode'), c = TX.corners[MODES.indexOf(mode)];
    bar.hidden = !c; if (c) $('.an-mode-t').textContent = TX.modeOn + ': ' + c[2];
    Array.prototype.forEach.call(elLog.querySelectorAll('.an-corner'), function (el, i) { el.classList.toggle('on', TX.corners[i][0] === mode); });
  }
  function scroll() { elLog.scrollTop = elLog.scrollHeight; }
  function renderAll() {
    elLog.innerHTML = '';
    bubble('assistant', md(TX.welcome), 'an-welcome');
    corners();
    chips();
    log.forEach(function (m) { bubble(m.role, m.role === 'user' ? '<p>' + esc(m.content).replace(/\n/g, '<br>') + '</p>' : md(m.content)); });
  }
  function typing() {
    var el = bubble('assistant', '<span class="an-dots" aria-hidden="true"><i></i><i></i><i></i></span>', 'an-typing'); return el;
  }

  /* ---------- open / close ---------- */
  var lastFocus = null;
  function open() {
    lastFocus = d.activeElement;
    box.hidden = false; requestAnimationFrame(function () { box.classList.add('on'); });
    fab.setAttribute('aria-expanded', 'true'); fab.classList.add('hide'); d.documentElement.classList.add('an-open');
    if (!elLog.childElementCount) renderAll();
    var ok = ls('nia_ask_ok') === '1';
    gate.hidden = ok; elLog.hidden = !ok; foot.hidden = !ok; cform.hidden = true;
    setTimeout(function () { (ok ? input : $('.an-agree')).focus({ preventScroll: true }); scroll(); }, 60);
    track('ask_nia_open');
  }
  function close() {
    stopSpeak(); if (listening && rec) { try { rec.abort(); } catch (e) {} }
    box.classList.remove('on'); fab.setAttribute('aria-expanded', 'false'); fab.classList.remove('hide'); d.documentElement.classList.remove('an-open');
    setTimeout(function () { box.hidden = true; }, 280);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); else fab.focus();
  }
  fab.addEventListener('click', open);
  $('.an-x').addEventListener('click', close);
  box.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  $('.an-agree').addEventListener('click', function () {
    ls('nia_ask_ok', '1'); gate.hidden = true; elLog.hidden = false; foot.hidden = false; input.focus(); scroll(); track('ask_nia_consent');
  });
  $('.an-reset').addEventListener('click', function () {
    if (busy) return; log = []; save(); mode = ''; renderAll(); setMode(''); fab.classList.remove('has'); input.focus(); track('ask_nia_reset');
  });
  $('.an-mode-x').addEventListener('click', function () { setMode(''); input.focus(); });
  setMode(mode);
  elLog.addEventListener('click', function (e) { if (e.target.closest('[data-an-link]')) track('ask_nia_link', { href: e.target.getAttribute('href') }); });

  /* ---------- input ---------- */
  function grow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 132) + 'px'; }
  input.addEventListener('input', grow);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !('ontouchstart' in w && w.matchMedia('(max-width:760px)').matches)) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true })); }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var t = input.value.trim(); if (!t || busy) return;
    input.value = ''; grow(); route(t);
  });

  /* ---------- voice mode (beta): browser speech recognition + speech synthesis ---------- */
  var SR = w.SpeechRecognition || w.webkitSpeechRecognition, synth = w.speechSynthesis, micBtn = $('.an-mic'), spkBtn = $('.an-spk'), vnote = $('.an-vnote');
  var VLANG = SK ? 'sk-SK' : 'en-GB', rec = null, listening = false, speakOn = false;
  function plain(t) { return t.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*|__|_|[#>*•]/g, '').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2726\uFE0F]/gu, '').replace(/\n+/g, '. ').replace(/\s{2,}/g, ' ').trim(); }
  function pickVoice() {
    var vs = synth.getVoices() || [], l = VLANG.slice(0, 2);
    return vs.filter(function (v) { return v.lang && v.lang.replace('_', '-').toLowerCase() === VLANG.toLowerCase(); })[0] || vs.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(l) === 0; })[0] || null;
  }
  function stopSpeak() { try { synth && synth.cancel(); } catch (e) {} if (!busy && !listening) orb('idle'); }
  function speak(t) {
    if (!speakOn || !synth) return; stopSpeak();
    var txt = plain(t); if (!txt) return;
    var u = new SpeechSynthesisUtterance(txt.slice(0, 1200)); u.lang = VLANG; u.rate = 1; var v = pickVoice(); if (v) u.voice = v;
    u.onstart = function () { orb('speaking'); }; u.onend = u.onerror = function () { if (!busy && !listening) orb('idle'); };
    try { synth.speak(u); } catch (e) {}
  }
  if (synth && w.SpeechSynthesisUtterance) {
    spkBtn.hidden = false; try { synth.getVoices(); } catch (e) {}
    spkBtn.addEventListener('click', function () {
      speakOn = !speakOn; spkBtn.setAttribute('aria-pressed', speakOn); spkBtn.classList.toggle('on', speakOn);
      spkBtn.title = speakOn ? TX.speakOff : TX.speakOn; spkBtn.setAttribute('aria-label', spkBtn.title);
      vnote.hidden = false; if (!speakOn) stopSpeak(); track('ask_nia_speak', { on: speakOn });
    });
  }
  function setListening(b) {
    listening = b; orb(b ? 'listening' : 'idle'); micBtn.classList.toggle('on', b); micBtn.setAttribute('aria-pressed', b);
    micBtn.title = b ? TX.micStop : TX.mic; micBtn.setAttribute('aria-label', micBtn.title);
    input.placeholder = b ? TX.listening : TX.ph;
  }
  /* Slovak speech recognition spells English fitness words the way they sound ("majndset");
     put the words back the way Nikol writes them */
  var TERMS = [
    [/\b(m[aá]j?n?d?\s?set|ma[ij]n?d?\s?set|min[de]?\s?set|mine\s?set|m[aá]jnd?\s?s[eé]t|m[aá]jn\s?d\s?set)(u|om|e|y|ov|mi)?\b/gi, 'mindset$2'],
    [/\bhip\s?(tr[aá]st|frost|thrast|trust)(e|u|y|om|ov)?\b/gi, 'hip thrust$2'],
    [/\b(b[uú]ty|búti|buti)\s?(pl[aá]n|kartel|cartel)/gi, function (m, a, b) { return 'Booty ' + (/^k|^c/i.test(b) ? 'cartel' : 'plán'); }],
    [/\bb[uú]ty\s?kartel\b/gi, 'BOOTYCARTEL'],
    [/\bgl[uú]t\s?(architekt[uú]r[ae]?|architecture)\b/gi, 'Glute Architecture'],
    [/\b(n[ií]j?a)\s?(kl[ae]b|club)\b/gi, 'NIA CLUB'],
    [/\b[aá]sk\s?n[ií]j?a\b/gi, 'ASK NIA'],
    [/\bgl[uú]t(y|s)\b/gi, 'glutes'],
    [/\bkardi[oó]\b/gi, 'kardio'],
    [/\bkaloric(k[aý]|ký) deficit\b/gi, 'kalorický deficit']
  ];
  function fixTerms(t) { if (LANG !== 'sk') return t; TERMS.forEach(function (r) { t = t.replace(r[0], r[1]); }); return t; }
  if (SR) {
    micBtn.hidden = false;
    micBtn.addEventListener('click', function () {
      if (busy) return;
      if (listening) { try { rec.stop(); } catch (e) {} return; }
      stopSpeak(); vnote.hidden = false;
      rec = new SR(); rec.lang = VLANG; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      var base = input.value ? input.value.replace(/\s*$/, ' ') : '', finalT = '', err = '';
      rec.onresult = function (e) {
        var interim = '';
        for (var i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) finalT += e.results[i][0].transcript; else interim += e.results[i][0].transcript; }
        input.value = (base + fixTerms(finalT + interim)).slice(0, MAXLEN); grow();
      };
      rec.onerror = function (e) { err = e.error || 'x'; };
      rec.onend = function () {
        setListening(false);
        if (err === 'not-allowed' || err === 'service-not-allowed') { bubble('assistant', md(TX.micDenied), 'an-err'); track('ask_nia_mic_error', { code: err }); return; }
        if (finalT.trim()) { track('ask_nia_voice'); var t = input.value.trim(); input.value = ''; grow(); route(t); }
        else if (err && err !== 'aborted') bubble('assistant', md(TX.micFail), 'an-err');
      };
      try { rec.start(); setListening(true); } catch (e) { setListening(false); }
    });
  }

  /* ---------- NIA AI | Nutrition Concierge corner: quick actions open the Concierge with the request ---------- */
  var NQ = SK ? [['craving', 'Na čo máš dnes chuť?'], ['fridge', 'Čo máš v chladničke?'], ['macro', 'Zostav mi menu na deň'], ['macro', 'Dorovnaj moje makrá'], ['finish', 'Dokonči môj deň']]
    : [['craving', 'What are you craving today?'], ['fridge', 'What\u2019s in your fridge?'], ['macro', 'Build my daily menu'], ['macro', 'Match my macros'], ['finish', 'Finish my day']];
  function goNutrition(text, m) {
    track('ask_nia_nutrition', { mode: m || 'craving' });
    bubble('assistant', '<p>' + esc(SK ? 'Otváram Nutrition Concierge ✦' : 'Opening the Nutrition Concierge ✦') + '</p>');
    var q = '?m=' + encodeURIComponent(m || 'craving') + (text ? '&q=' + encodeURIComponent(text.slice(0, 800)) : '');
    setTimeout(function () { location.href = href(P('nutrition/')) + q; }, 450);
  }
  function nutritionIntro() {
    bubble('assistant', md(SK ? 'Vitaj v **NIA AI | Nutrition Concierge** 🍽️ Napíš alebo povedz, na čo máš chuť alebo čo máš doma, a zostavím ti celý deň jedál presne na tvoje makrá. Alebo vyber:' : 'Welcome to the **NIA AI | Nutrition Concierge** 🍽️ Type or say what you feel like or what is in your fridge and I\u2019ll build your whole day of meals to your macros. Or pick one:'));
    var wrap = d.createElement('div'); wrap.className = 'an-chips';
    NQ.forEach(function (q) { var b = d.createElement('button'); b.type = 'button'; b.textContent = q[1]; b.addEventListener('click', function () { goNutrition('', q[0]); }); wrap.appendChild(b); });
    elLog.appendChild(wrap); scroll(); input.focus({ preventScroll: true });
  }
  function route(t) {
    if (mode === 'nutrition') { bubble('user', '<p>' + esc(t).replace(/\n/g, '<br>') + '</p>'); goNutrition(t, 'craving'); return; }
    ask(t);
  }

  /* ---------- ask ---------- */
  function setBusy(b) { busy = b; sendBtn.disabled = b; box.classList.toggle('busy', b); }
  function ask(text, chipIndex, corner) {
    if (busy) return;
    stopSpeak();
    if (text.length > MAXLEN) { bubble('assistant', md(TX.errLong), 'an-err'); return; }
    log.push({ role: 'user', content: text }); save(); fab.classList.add('has');
    bubble('user', '<p>' + esc(text).replace(/\n/g, '<br>') + '</p>');
    track('ask_nia_message', { chip: chipIndex == null ? -1 : chipIndex });
    setBusy(true); orb('thinking');
    var dots = typing();

    if (!LIVE) {               /* preview: sample answers only, nothing leaves the browser */
      setTimeout(function () {
        dots.remove();
        var demo = corner ? DEMO_C[corner] : chipIndex != null ? DEMO[chipIndex] : null;
        var ans = demo || TX.previewFree;
        log.push({ role: 'assistant', content: ans }); save(); orb('idle');
        speak(ans);
        bubble('assistant', md(ans) + (demo ? '<p class="an-tag">' + TX.previewTag + '</p>' : ''));
        chips();
        setBusy(false);
      }, 900);
      return;
    }

    var history = log.slice(-12).map(function (m) { return { role: m.role, content: m.content }; });
    fetch('/api/ask-nia', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history, lang: LANG, page: location.pathname, mode: mode })
    }).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return {}; }).then(function (j) { throw new Error((j && j.error) || 'http'); });
      }
      var el = null, acc = '', failed = false;
      function paint() {
        var shown = acc.replace(/\u0000ERR/g, '');
        if (!el) { dots.remove(); el = bubble('assistant', ''); orb('speaking'); }
        el.querySelector('.an-txt').innerHTML = md(shown); scroll();
      }
      if (!res.body || !res.body.getReader) {
        return res.text().then(function (t) { acc = t; failed = acc.indexOf('\u0000ERR') >= 0; paint(); return { acc: acc, failed: failed }; });
      }
      var reader = res.body.getReader(), dec = new TextDecoder();
      return (function pump() {
        return reader.read().then(function (r) {
          if (r.done) { acc += dec.decode(); failed = acc.indexOf('\u0000ERR') >= 0; if (acc.replace(/\u0000ERR/g, '').trim()) paint(); return { acc: acc, failed: failed }; }
          acc += dec.decode(r.value, { stream: true });
          if (acc.replace(/\u0000ERR/g, '').trim()) paint();
          return pump();
        });
      })();
    }).then(function (r) {
      var text = r.acc.replace(/\u0000ERR/g, '').trim();
      if (!text) throw new Error('empty');
      log.push({ role: 'assistant', content: text }); save(); orb('idle'); speak(text);
      if (r.failed) bubble('assistant', md(TX.errBusy), 'an-err');
      setBusy(false); input.focus({ preventScroll: true });
    }).catch(function (err) {
      dots.remove();
      var code = err && err.message;
      log.pop(); save(); orb('idle');           /* let her resend the same question */
      bubble('assistant', md(code === 'rate_limited' ? TX.errRate : code === 'too_long' ? TX.errLong : TX.errBusy), 'an-err');
      setBusy(false);
      track('ask_nia_error', { code: code || 'network' });
    });
  }

  /* ---------- message Nikol (Netlify form "ask-nia-kontakt") ---------- */
  function showContact(on) {
    cform.hidden = !on; elLog.hidden = on; foot.hidden = on; gate.hidden = true;
    if (on) { cform.querySelector('[name=attach]').closest('label').hidden = !log.length; cform.querySelector('[name=meno]').focus(); track('ask_nia_contact_open'); }
    else { input.focus(); scroll(); }
  }
  $('.an-to-nikol').addEventListener('click', function () { showContact(true); });
  $('.an-back').addEventListener('click', function () { showContact(false); });
  cform.addEventListener('submit', function (e) {
    e.preventDefault();
    var note = cform.querySelector('.an-cnote'), btn = cform.querySelector('.an-csend');
    if (!cform.checkValidity()) { cform.reportValidity(); return; }
    if (!LIVE) { note.textContent = TX.cPreview; note.className = 'an-cnote show'; return; }
    var f = new FormData(cform), b = new URLSearchParams();
    b.append('form-name', 'ask-nia-kontakt');
    b.append('meno', f.get('meno')); b.append('email', f.get('email')); b.append('sprava', f.get('sprava'));
    b.append('jazyk', LANG); b.append('stranka', location.pathname);
    b.append('subject', ('📩 Kontaktná správa · ' + (String(f.get('meno') || '').trim() || f.get('email'))).slice(0, 180)); b.append('suhlas', SK ? 'áno' : 'yes'); b.append('bot-field', f.get('bot-field') || '');
    if (f.get('attach') && log.length) {
      b.append('konverzacia', log.map(function (m) { return (m.role === 'user' ? TX.youLabel : 'ASK NIA') + ': ' + m.content; }).join('\n\n').slice(-6000));
    }
    btn.disabled = true;
    fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: b.toString() })
      .then(function (r) { if (!r.ok) throw new Error(r.status); note.textContent = TX.cOk; note.className = 'an-cnote show ok'; cform.reset(); track('ask_nia_contact_sent'); })
      .catch(function () { note.textContent = TX.cErr; note.className = 'an-cnote show'; })
      .then(function () { btn.disabled = false; });
  });

  /* deep link: any element with data-ask-nia opens the chat */
  d.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-ask-nia]'); if (t) { e.preventDefault(); open(); var q = t.getAttribute('data-ask-nia'); if (q) { input.value = q; try { input.dispatchEvent(new Event('input')); } catch (x) {} } } });
})();
