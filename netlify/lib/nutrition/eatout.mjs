// EAT OUT WITH NIA — reads a restaurant menu (photos, PDF or text), the AI picks dishes and describes
// each as foods from our database with a LOW–HIGH gram range. All numbers come from the USDA values
// in foods.mjs: the result is always a range, never one exact figure, because a restaurant portion,
// its oil and its sauce are not known. Photos are only passed to the model and never stored.
import { FOODS, FOOD_IDS, excluded, ALLERGEN_NAMES } from './foods.mjs';
import { sum, roundNut } from './engine.mjs';

export const MAX_FILES = 3;
const MAX_IMG = 1_600_000, MAX_PDF = 3_000_000;   // bytes after decoding
const KINDS = ['top', 'protein', 'craving'];

// Accept only real JPEG / PNG / WEBP / PDF bytes; never trust the declared type alone.
export function cleanFiles(files) {
  const out = [];
  for (const f of (Array.isArray(files) ? files : []).slice(0, MAX_FILES)) {
    const data = String((f && f.data) || '').replace(/^data:[^,]*,/, '');
    if (!/^[A-Za-z0-9+/=]+$/.test(data)) return null;
    const buf = Buffer.from(data, 'base64');
    const head = buf.subarray(0, 12);
    const type = head[0] === 0xff && head[1] === 0xd8 ? 'image/jpeg'
      : head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'image/png'
      : head.subarray(0, 4).toString() === 'RIFF' && head.subarray(8, 12).toString() === 'WEBP' ? 'image/webp'
      : head.subarray(0, 5).toString() === '%PDF-' ? 'application/pdf' : null;
    if (!type) return null;
    if (buf.length > (type === 'application/pdf' ? MAX_PDF : MAX_IMG)) return { tooLarge: true };
    out.push({ type, data });
  }
  return out;
}

const foodLines = lang => FOOD_IDS.map(id => `${id} = ${lang === 'en' ? FOODS[id].en : FOODS[id].sk}`).join('\n');

export function eatoutPrompt(lang) {
  const L = lang === 'en' ? 'English' : 'slovenčine';
  return `Si NIA, výživová sprievodkyňa THE NIA CLUB. Používateľka je v reštaurácii. Prečítaš jedálny lístok (fotky, PDF alebo text, v akomkoľvek jazyku) a vyberieš jedlá, ktoré sú na lístku. Výstup je JEDEN JSON objekt, nič iné.
PRAVIDLÁ:
- Vyberaj iba jedlá, ktoré naozaj sú na lístku. Ak lístok nie je, navrhni typické jedlá podľa toho, čo napísala (názov jedla, chuť).
- Názov jedla "name" napíš v ${L}, pôvodný názov z lístka daj do "orig".
- Každé jedlo opíš ako suroviny z databázy nižšie: ["id", gramy_min, gramy_max]. Rozsah má zahŕňať bežnú reštauračnú porciu. Olej, maslo alebo smotanovú omáčku vždy uveď (napr. ["olive_oil",8,25] alebo ["butter",5,20]). Ak surovina v databáze nie je, použi najbližšiu podobnú a do "unsure" napíš slovami, čo je neisté (napr. "omáčka", "cesto", "dresing").
- Nepíš kalórie ani makrá, tie vypočíta systém.
- "kind": "top" = najlepšia voľba pre jej ciele, "protein" = najviac bielkovín, "craving" = to, na čo má chuť. Ak chce predjedlo, dezert alebo viac chodov, pridaj ich do "extras" s "course": "starter" | "dessert".
- Rešpektuj alergie a diétu: jedlo s alergénom nevyber; ak si nie si istá, napíš to do "allergy_note".
- STRUČNE (odpoveď musí byť krátka): "desc" najviac 8 slov, "why" najviac 14 slov, "tweaks" najviac 2 úpravy po 2 – 5 slov (napr. "omáčku zvlášť"), "items" najviac 6 surovín, "unsure" najviac 2. JSON bez odsadenia a bez nových riadkov. Bez moralizovania, bez slov ako "hriech" či "zlé jedlo", nikdy nenavrhuj hladovanie, vynechanie jedla ani cvičenie na "spálenie".
- "extras" pridaj iba vtedy, keď o predjedlo, dezert alebo viac chodov požiada.
- Ak používateľka píše o hladovaní, zvracaní alebo kompenzácii jedla, vráť iba {"safety":"ed"}.
FORMÁT:
{"menu_lang":"it","picks":[{"kind":"top","course":"main","name":"…","orig":"…","desc":"…","why":"…","tweaks":["…"],"items":[["chicken_breast",150,200],["olive_oil",8,20]],"unsure":["…"]}],"extras":[],"allergy_note":""}
DATABÁZA (id = názov):
${foodLines(lang)}`;
}

export function eatoutUser({ text, dish, craving, opts, prof, rest, lang }) {
  const o = opts || {};
  const want = [o.starter && 'predjedlo', o.dessert && 'dezert', o.courses === 2 && 'dvojchodové menu', o.courses === 3 && 'trojchodové menu (predjedlo, hlavné, dezert)'].filter(Boolean);
  const al = (prof.allergies || []).map(a => ALLERGEN_NAMES[lang === 'en' ? 'en' : 'sk'][a] || a);
  return [
    text ? `Text jedálneho lístka:\n"""${text}"""` : '',
    dish ? `Zvažuje jedlo: ${dish}` : '',
    craving ? `Má chuť na: ${craving}` : '',
    want.length ? `Chce aj: ${want.join(', ')}.` : '',
    rest ? `Zostáva jej dnes približne ${Math.round(rest.kcal)} kcal, bielkoviny ${Math.round(rest.p)} g, tuky ${Math.round(rest.f)} g, sacharidy ${Math.round(rest.c)} g.` : '',
    al.length ? `Alergie: ${al.join(', ')}.` : '',
    prof.lactoseFree ? 'Bez laktózy.' : '', prof.glutenFree ? 'Bez lepku (celiakia).' : '',
    prof.diet && prof.diet !== 'all' ? `Stravovanie: ${prof.diet}.` : '',
    prof.dislikes ? `Nemá rada: ${prof.dislikes}.` : '',
    o.noCount ? 'Dnes nechce počítať kalórie, vyber podľa chuti a pocitu sýtosti.' : '',
    `Vráť 3 voľby: top, protein, craving${want.length ? ' + extras' : ''}.`,
  ].filter(Boolean).join('\n');
}

// Range from LOW and HIGH grams; unknown sauces or doughs widen the top end by 15 %.
function range(items, unsure) {
  const lo = roundNut(sum(items.map(([id, a]) => ({ id, g: a }))));
  const hi = roundNut(sum(items.map(([id, , b]) => ({ id, g: b }))));
  if (unsure.length) for (const k of ['kcal', 'p', 'f', 'c']) hi[k] = Math.round(hi[k] * 1.15 * 10) / 10;
  hi.kcal = Math.round(hi.kcal);
  const mid = Object.fromEntries(['kcal', 'p', 'f', 'c', 'fib'].map(k => [k, Math.round((lo[k] + hi[k]) / 2 * 10) / 10]));
  mid.kcal = Math.round(mid.kcal);
  return { lo, hi, mid };
}
const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

function cleanDish(d, prof) {
  if (!d || !Array.isArray(d.items)) return null;
  const items = [];
  for (const r of d.items.slice(0, 10)) {
    const [id, a, b] = Array.isArray(r) ? r : [r && r.id, r && r.min, r && r.max];
    const fd = FOODS[id]; if (!fd) continue;
    const lo = Math.max(1, Math.min(1500, Math.round(+a || 0))), hi = Math.max(lo, Math.min(2000, Math.round(+b || lo)));
    if (!(+a > 0)) continue;
    items.push([id, lo, hi]);
  }
  if (!items.length) return null;
  const unsure = (Array.isArray(d.unsure) ? d.unsure : []).map(x => s(x, 40)).filter(Boolean).slice(0, 4);
  const allergens = [...new Set(items.flatMap(([id]) => FOODS[id].al))];
  const conflicts = [...new Set(items.map(([id]) => excluded(FOODS[id], prof)).filter(Boolean))];
  return {
    kind: KINDS.includes(d.kind) ? d.kind : null, course: ['starter', 'main', 'dessert'].includes(d.course) ? d.course : 'main',
    name: s(d.name, 80) || s(d.orig, 80), orig: s(d.orig, 80), desc: s(d.desc, 200), why: s(d.why, 220),
    tweaks: (Array.isArray(d.tweaks) ? d.tweaks : []).map(x => s(x, 90)).filter(Boolean).slice(0, 3),
    items, unsure, allergens, conflicts, ...range(items, unsure),
  };
}

// A glass of dry wine (125–150 ml): USDA FoodData Central 173190, table wine red, 85 kcal and 2.6 g carbs per 100 g.
const WINE = { name: { sk: 'Pohár suchého vína (125 – 150 ml)', en: 'Glass of dry wine (125–150 ml)' }, lo: { kcal: 106, p: 0.1, f: 0, c: 3.3, fib: 0 }, hi: { kcal: 128, p: 0.1, f: 0, c: 3.9, fib: 0 } };

export function buildResult(j, { prof, rest, opts, lang }) {
  const picks = (Array.isArray(j.picks) ? j.picks : []).map(d => cleanDish(d, prof)).filter(Boolean);
  // one pick per kind, in a fixed order; fill a missing kind with the next unused dish
  const out = [];
  for (const k of KINDS) { const p = picks.find(x => x.kind === k && !out.includes(x)) || picks.find(x => !out.includes(x)); if (p) out.push({ ...p, kind: k }); }
  const extras = (Array.isArray(j.extras) ? j.extras : []).map(d => cleanDish(d, prof)).filter(Boolean).slice(0, 4);
  const wine = opts && opts.wine ? { name: WINE.name[lang === 'en' ? 'en' : 'sk'], lo: WINE.lo, hi: WINE.hi, mid: { kcal: 117, p: 0.1, f: 0, c: 3.6, fib: 0 } } : null;
  const after = mid => rest ? Object.fromEntries(['kcal', 'p', 'f', 'c'].map(k => [k, Math.round((rest[k] - mid[k]) * 10) / 10])) : null;
  for (const p of out) p.after = after(p.mid);
  return { picks: out, extras, wine, menuLang: s(j.menu_lang, 8), allergyNote: s(j.allergy_note, 240), hasAllergies: !!((prof.allergies || []).length || prof.lactoseFree || prof.glutenFree) };
}
