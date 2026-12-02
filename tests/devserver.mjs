// Local preview: static site + /api/nutrition, /api/club with in-memory storage and a fake AI.
// node --import ./tests/loader.mjs tests/devserver.mjs  → http://localhost:8788
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import nutrition from '../netlify/functions/nutrition.mjs';
import club from '../netlify/functions/club.mjs';
import shop from '../netlify/functions/shop.mjs';
import healthAdmin from '../netlify/functions/health-admin.mjs';
import clubAdmin from '../netlify/functions/club-admin.mjs';
const FN = { '/api/nutrition': nutrition, '/api/club': club, '/api/shop': shop, '/api/health-admin': healthAdmin, '/api/club-admin': clubAdmin };
import { ensureCustomer, newSession, fulfil, put } from '../netlify/lib/club.mjs';
import { fridgeAnswer } from './fixtures/fridge-day.mjs';

process.env.ANTHROPIC_API_KEY = 'sk-ant-dev-' + 'x'.repeat(40);
process.env.ASK_NIA_ALLOWED_ORIGINS = 'localhost';
process.env.ASK_NIA_ADMIN_PASSWORD = 'dev-password-123';
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, o) => {
  if (!String(url).includes('anthropic.com')) return realFetch(url, o);
  const b = JSON.parse(o.body); const sys = b.system[0].text; const user = b.messages[0].content;
  await new Promise(r => setTimeout(r, 700));
  let out;
  if (sys.includes('jedálny lístok')) {
    out = { menu_lang: 'it', picks: [
      { kind: 'top', course: 'main', name: 'Grilovaný losos so zeleninou', orig: 'Salmone alla griglia con verdure', desc: 'Filet z lososa, grilovaná cuketa a paprika', why: 'Veľa bielkovín a zeleniny, sýte a ľahké na zvyšok dňa.', tweaks: ['Olej na zeleninu zvlášť', 'Prílohu namiesto hranoliek zeleninu'], items: [['salmon', 160, 220], ['zucchini', 100, 180], ['bell_pepper', 60, 120], ['olive_oil', 8, 20]], unsure: [] },
      { kind: 'protein', course: 'main', name: 'Kuracie prsia s rukolou a parmezánom', orig: 'Tagliata di pollo, rucola e grana', desc: 'Plátky kuracích pŕs na šaláte', why: 'Najviac bielkovín na lístku.', tweaks: ['Dresing zvlášť'], items: [['chicken_breast', 180, 240], ['romaine', 50, 80], ['parmesan', 10, 25], ['olive_oil', 8, 18]], unsure: ['dresing'] },
      { kind: 'craving', course: 'main', name: 'Krémové cestoviny s hubami', orig: 'Tagliatelle ai funghi', desc: 'Domáce cestoviny, hríby, smotanová omáčka', why: 'Presne to krémové, na čo máš chuť. Zvyšok dňa ľahko prispôsobíme.', tweaks: ['Menšia porcia', 'Viac húb'], items: [['pasta', 100, 140], ['mushrooms', 80, 140], ['parmesan', 10, 25], ['butter', 10, 25]], unsure: ['smotanová omáčka'] }],
      extras: [{ course: 'dessert', name: 'Panna cotta s lesným ovocím', orig: 'Panna cotta ai frutti di bosco', items: [['milk', 80, 120], ['raspberries', 30, 50], ['honey', 5, 15]], unsure: ['smotana', 'cukor'] }], allergy_note: '' };
  } else if (sys.includes('Napíš kuchársky text')) {
    const name = (user.match(/Recept: "([^"]+)"/) || [])[1] || '';
    out = { steps: ['Zemiaky umy a uvar v osolenej vode domäkka, asi 15 minút.', 'Kuracie prsia osoľ, okoreň a opeč na rozpálenej panvici z oboch strán dozlatista.', 'Brokolicu naparuj 4 minúty, aby ostala chrumkavá a sýto zelená.', 'Cottage cheese premiešaj s cesnakom, bylinkami a štipkou soli.', 'Na tanier navrstvi zemiaky, mäso a brokolicu, dozdob cottage dipom.'], swaps: ['Kuracie prsia → morčacie prsia', 'Zemiaky → batáty', 'Cottage cheese → skyr'], tip: name.includes('bowl') ? 'Čučoriedky pridaj až na záver, nech ostanú pevné a šťavnaté.' : 'Mäso nechaj po opečení 3 minúty odpočívať, ostane šťavnaté a krásne sa krája.' };
  } else if (sys.includes('Navrhni krátky')) { return new Response(JSON.stringify({ content: [{ type: 'text', text: 'Teplý kurací šalát' }] }), { status: 200 }); }
  else if (sys.includes('Prelož názvy')) out = { names: JSON.parse(user) };
  else if (fridgeAnswer(user)) out = fridgeAnswer(user);
  else if (sys.includes('Prevedieš text')) out = { items: [['oats', 60], ['banana', 120], ['skyr', 150]], unknown: ['kebab'] };
  else {
    const slots = (user.match(/Vytvor presne tieto chody: ([^.]+)\./) || [])[1].split(', ');
    const lib = {
      breakfast: { name: 'Skyr bowl s čučoriedkami', taste: 'sweet', time: 8, items: [['oats', 50, 'C'], ['skyr', 200, 'P'], ['blueberries', 100, 'V'], ['peanut_butter', 10, 'F']] },
      snack1: { name: 'Cottage s jablkom a škoricou', taste: 'sweet', time: 3, items: [['cottage', 150, 'P'], ['apple', 150, 'V']] },
      lunch: { name: 'Zlaté kura, zemiaky a cottage dip', taste: 'savory', time: 30, items: [['chicken_breast', 150, 'P'], ['potato', 250, 'C'], ['broccoli', 150, 'V'], ['cottage', 60, 'P'], ['olive_oil', 8, 'F']] },
      snack2: { name: 'Jogurt s jahodami a orechmi', taste: 'sweet', time: 3, items: [['greek_yogurt', 170, 'P'], ['strawberries', 100, 'V'], ['walnuts', 10, 'F']] },
      dinner: { name: 'Losos s citrónovou ryžou', taste: 'savory', time: 25, items: [['salmon', 120, 'P'], ['rice_white', 60, 'C'], ['zucchini', 150, 'V'], ['olive_oil', 5, 'F']] },
      snack3: { name: 'Kakaový tvaroh', taste: 'sweet', time: 3, items: [['tvaroh', 150, 'P'], ['cocoa', 5, 'A']] },
    };
    out = { meals: slots.map(s => ({ slot: s, difficulty: 'easy', ...lib[s] })), craved: ['chicken_breast', 'potato', 'cottage'], missing: [] };
  }
  return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(out) }] }), { status: 200 });
};

const c = await ensureCustomer('lucia@example.com', 'Lucia Nováková', 'sk');
await fulfil({ id: 'dev1', vs: '26000001', product: 'nutrition-concierge', amount: '19.90', email: c.email, name: c.name, lang: 'sk', status: 'awaiting', method: 'transfer', createdAt: Date.now() }, 'dev');
await fulfil({ id: 'dev2', vs: '26000002', product: 'glute-architecture', amount: '69', email: c.email, name: c.name, lang: 'sk', status: 'awaiting', method: 'transfer', createdAt: Date.now() }, 'dev');
for (const [i, d] of [['devwk0001', 'A'], ['devwk0002', 'B']].entries()) await put(`w/${c.id}/${d[0]}`, { id: d[0], day: d[1], week: 1, sets: {}, swaps: {}, notes: {}, done: true, doneAt: Date.now() - (3 - i) * 864e5, startedAt: Date.now() - (3 - i) * 864e5 });
await put(`n/${c.id}/prof`, { targets: { kcal: 1800, p: 130, f: 60, c: 185 } });
const TOKEN = await newSession(c.id);
fs.writeFileSync('/tmp/nia-token', TOKEN);

const ROOT = path.resolve('site');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost:8788');
  if (FN[u.pathname]) {
    const chunks = []; for await (const ch of req) chunks.push(ch);
    const headers = { ...req.headers }; if (headers.origin) headers.origin = 'https://theniaclub.com';   // GETs keep no Origin, like real browsers
    const r = await FN[u.pathname](new Request('https://theniaclub.com' + req.url, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }), {});
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  if (u.pathname.startsWith('/api/')) { res.writeHead(404); res.end('{}'); return; }
  let p = path.join(ROOT, decodeURIComponent(u.pathname));
  if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(8788, () => console.log('dev on 8788'));
