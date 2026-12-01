// Builds the public "Ukážka jedálnička" on the Nutrition Concierge sales pages from the real
// engine: the fridge test request → day plan → lock lunch → replace dinner. AI answers come from
// tests/fixtures/fridge-day.mjs; every gram and macro is the engine's own result.
// node --import ./tests/loader.mjs tests/fixtures/build-demo.mjs
import fs from 'node:fs';
import { makeService } from '../../netlify/lib/nutrition/service.mjs';
import { FOODS } from '../../netlify/lib/nutrition/foods.mjs';
import { FRIDGE_REQUEST, FRIDGE_PROFILE, fridgeAnswer } from './fridge-day.mjs';

const T = {
  sk: { label: 'Ukážka jedálnička', aria: 'Ukážka jedálnička: z toho, čo máš doma, celý deň jedál', sub: 'Testovacie dáta · bez prihlásenia',
    tabs: ['Napíšeš', 'Dostaneš menu', 'Upravíš deň'], tablist: 'Kroky ukážky', mode: 'Z chladničky', go: 'Vytvor moje menu ✦',
    caps: ['Napíš alebo povedz, čo máš doma.', 'Celý deň od raňajok po večeru. Otvorené jedlo ukazuje suroviny a gramáže.', 'Obed si ponecháš, večeru vymeníš. Súčet dňa sa prepočíta sám.'],
    slots: { breakfast: 'Raňajky', lunch: 'Obed', snack2: 'Olovrant', dinner: 'Večera' }, day: 'Súčet dňa', target: 'cieľ', before: 'predtým',
    portion: 'Na porciu', raw: 'Suroviny v surovom stave', kept: 'Ponechané', fresh: 'Nové', P: 'B', F: 'T', C: 'S',
    prev: 'Predchádzajúci krok', next: 'Ďalší krok', pause: 'Pozastaviť', play: 'Prehrať' },
  en: { label: 'Sample meal plan', aria: 'Sample meal plan: from what is in your fridge to a whole day of meals', sub: 'Test data · no sign-in',
    tabs: ['You ask', 'You get a menu', 'You adjust'], tablist: 'Sample steps', mode: 'From my fridge', go: 'Create my menu ✦',
    caps: ['Type or say what you have at home.', 'A whole day from breakfast to dinner. The open meal shows ingredients and grams.', 'Keep the lunch, swap the dinner. The day total updates by itself.'],
    slots: { breakfast: 'Breakfast', lunch: 'Lunch', snack2: 'Afternoon snack', dinner: 'Dinner' }, day: 'Day total', target: 'target', before: 'was',
    portion: 'Per portion', raw: 'Raw ingredients', kept: 'Kept', fresh: 'New', P: 'P', F: 'F', C: 'C',
    prev: 'Previous step', next: 'Next step', pause: 'Pause', play: 'Play' },
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function run(lang) {
  const db = new Map();
  const S = { get: async k => db.get(k) ?? null, put: async (k, v) => db.set(k, structuredClone(v)), del: async k => db.delete(k), listKeys: async p => [...db.keys()].filter(k => k.startsWith(p)),
    ai: async (sys, user) => JSON.stringify(fridgeAnswer(user) || { names: [] }) };
  const svc = makeService(S);
  await svc.saveProfile('demo', { consent: true, profile: FRIDGE_PROFILE });
  const a = (await svc.createPlan('demo', { mode: 'fridge', request: FRIDGE_REQUEST[lang] }, lang)).plan;
  const before = structuredClone(a);
  await svc.setLock('demo', { planId: a.id, mi: 1, locked: true });
  const after = (await svc.replaceMeal('demo', { planId: a.id, mi: 3 }, lang)).plan;
  return { before, after };
}

function html(lang, { before, after }) {
  const t = T[lang];
  const n = (x, d = 0) => { const v = Number(x).toLocaleString(lang === 'sk' ? 'sk-SK' : 'en-GB', { minimumFractionDigits: 0, maximumFractionDigits: d }); return v.replace(/ | /g, ' '); };
  const name = m => lang === 'sk' ? m.name : (m.alt || m.name);
  const mac = x => `${n(x.kcal)}&nbsp;kcal · ${t.P}&nbsp;${n(x.p, 1)}&nbsp;g · ${t.F}&nbsp;${n(x.f, 1)}&nbsp;g · ${t.C}&nbsp;${n(x.c, 1)}&nbsp;g`;
  const day = (x, old) => `<div class="nc-demo-day"><span>${t.day}</span><b>${n(x.kcal)}&nbsp;kcal</b><span class="m">${t.P}&nbsp;${n(x.p)}&nbsp;g · ${t.F}&nbsp;${n(x.f)}&nbsp;g · ${t.C}&nbsp;${n(x.c)}&nbsp;g</span>` +
    `<small>${old ? `${t.before} ${n(old.kcal)}&nbsp;kcal · ` : ''}${t.target} ${n(before.targets.kcal)}&nbsp;kcal</small></div>`;
  const row = (m, extra = '', cls = '') => `<li class="${cls}"><span class="sl">${t.slots[m.slot]}${extra}</span><span class="nm">${esc(name(m))}</span><span class="kc">${n(m.totals.kcal)}&nbsp;kcal</span></li>`;
  const lunch = before.meals[1];
  const ing = lunch.items.map(i => `<li><span>${esc((lang === 'sk' ? FOODS[i.id].sk : FOODS[i.id].en).replace(/\s*\(.*\)/, ''))}</span><b>${n(i.g)}&nbsp;g</b></li>`).join('');
  const p2 = before.meals.map((m, i) => i === 1
    ? `<li class="open"><span class="sl">${t.slots[m.slot]}</span><span class="nm">${esc(name(m))}</span><span class="kc">${n(m.totals.kcal)}&nbsp;kcal</span><div class="nc-demo-rec"><p class="h">${t.raw}</p><ul>${ing}</ul><p class="mac"><span>${t.portion}</span> ${mac(m.totals)}</p></div></li>`
    : row(m)).join('');
  const p3 = after.meals.map((m, i) => i === 1 ? row(m, ` <em class="tag">🔒 ${t.kept}</em>`, 'kept') : i === 3 ? row(m, ` <em class="tag new">↻ ${t.fresh}</em>`, 'fresh') : row(m)).join('');
  const tab = (i) => `<button type="button" role="tab" id="ncd-t${i}" aria-controls="ncd-p${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-step="${i}"><b>${i + 1}</b>${t.tabs[i]}</button>`;
  return `<!--nc-demo--><aside class="nc-demo" aria-label="${t.aria}" data-nc-demo data-l-pause="${t.pause}" data-l-play="${t.play}">
  <div class="nc-demo-head"><span class="nc-demo-tag">${t.label}</span><span class="nc-demo-sub">${t.sub}</span></div>
  <div class="nc-demo-tabs" role="tablist" aria-label="${t.tablist}">${[0, 1, 2].map(tab).join('')}</div>
  <div class="nc-demo-screen">
   <div class="nc-demo-p is-on" id="ncd-p0" role="tabpanel" aria-labelledby="ncd-t0"><p class="nc-demo-mode">${t.mode}</p><p class="nc-demo-ask"><span data-type>${esc(FRIDGE_REQUEST[lang])}</span></p><span class="nc-demo-go">${t.go}</span><p class="nc-demo-cap">${t.caps[0]}</p></div>
   <div class="nc-demo-p" id="ncd-p1" role="tabpanel" aria-labelledby="ncd-t1">${day(before.dayTotals)}<ul class="nc-demo-meals">${p2}</ul><p class="nc-demo-cap">${t.caps[1]}</p></div>
   <div class="nc-demo-p" id="ncd-p2" role="tabpanel" aria-labelledby="ncd-t2">${day(after.dayTotals, before.dayTotals)}<ul class="nc-demo-meals">${p3}</ul><p class="nc-demo-cap">${t.caps[2]}</p></div>
  </div>
  <div class="nc-demo-ctrl"><button type="button" data-prev aria-label="${t.prev}">‹</button><button type="button" data-next aria-label="${t.next}">›</button><button type="button" data-play aria-pressed="true">${t.pause}</button><span class="nc-demo-bar"><i></i></span></div>
 </aside><!--/nc-demo-->`;
}

for (const [lang, file] of [['sk', 'site/sk/nutrition/index.html'], ['en', 'site/nutrition/index.html']]) {
  const data = await run(lang);
  let s = fs.readFileSync(file, 'utf8');
  const block = html(lang, data);
  if (s.includes('<!--nc-demo-->')) s = s.replace(/<!--nc-demo-->[\s\S]*?<!--\/nc-demo-->/, block);
  else s = s.replace(/(<div id="nc-state"[^>]*><\/div>)/, '$1\n ' + block);
  fs.writeFileSync(file, s);
  console.log(lang, data.before.dayTotals, '→', data.after.dayTotals, data.after.meals.map(m => m.name));
}
