// Transactional e-mail. Sends through Resend when RESEND_API_KEY is set;
// otherwise returns the prepared message so the admin can copy it and send it by hand.
import { PRODUCTS, BANK, ptitle } from './club.mjs';
import { tally, clean } from './obs.mjs';

// Env names are read case-insensitively (Netlify UI makes it easy to save "resend_api_key").
// MAIL_FROM / MAIL_REPLY_TO have safe defaults, so only the Resend key is required.
const env = name => process.env[name] || process.env[name.toLowerCase()] || '';
export const resendKey = () => env('RESEND_API_KEY').trim();
export const mailFrom = () => env('MAIL_FROM').trim() || 'THE NIA CLUB <hello@theniaclub.com>';
const replyTo = () => env('MAIL_REPLY_TO').trim() || 'theniaclub@gmail.com';
export const mailReady = () => !!resendKey();
const SITE = () => (process.env.SITE_URL || 'https://theniaclub.com').replace(/\/$/, '');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function shell(title, bodyHtml) {
  return `<!doctype html><html><body style="margin:0;background:#F6F0E6;font-family:Helvetica,Arial,sans-serif;color:#1B1310">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F0E6"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:14px;overflow:hidden">
<tr><td style="background:#0E0B0A;padding:22px 28px;color:#D9C3A0;font-size:12px;letter-spacing:4px">THE NIA CLUB</td></tr>
<tr><td style="padding:28px">
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:26px;line-height:1.2;margin:0 0 16px;color:#1B1310">${title}</h1>
${bodyHtml}
<p style="font-size:13px;color:#5E5049;margin:28px 0 0">Nikol Klimová · THE NIA CLUB<br><a href="${SITE()}/sk/" style="color:#6E1423">theniaclub.com</a></p>
</td></tr></table></td></tr></table></body></html>`;
}
const p = t => `<p style="font-size:15px;line-height:1.55;margin:0 0 14px">${t}</p>`;
const btn = (href, label) => `<p style="margin:22px 0"><a href="${href}" style="display:inline-block;background:#6E1423;color:#fff;text-decoration:none;padding:14px 22px;border-radius:999px;font-size:15px">${label}</a></p>`;
const box = rows => `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#F6F0E6;border-radius:10px;margin:8px 0 16px">${rows.map(([k, v]) => `<tr><td style="padding:9px 14px;font-size:13px;color:#5E5049;width:42%">${k}</td><td style="padding:9px 14px;font-size:15px;font-weight:bold">${v}</td></tr>`).join('')}</table>`;

const first = n => (n ? ' ' + esc(String(n).split(' ')[0]) : '');
const membersUrl = lang => `${SITE()}${lang === 'en' ? '' : '/sk'}/members/`;
const money = (a, lang) => (lang === 'en' ? '€' + a : a.replace('.', ',') + ' €');

export function orderMail(o) {
  const en = o.lang === 'en', pr = PRODUCTS[o.product], title = ptitle(o.product, o.lang), amount = money(o.amount, o.lang);
  const note = `${pr.short} ${o.vs}`;
  const rows = en
    ? [['Amount', amount], ['IBAN', BANK.ibanPretty], ['Reference (VS)', o.vs], ['Recipient', 'Nikol Klimová'], ['Message', note]]
    : [['Suma', amount], ['IBAN', BANK.ibanPretty], ['Variabilný symbol', o.vs], ['Príjemca', 'Nikol Klimová'], ['Správa pre príjemcu', note]];
  if (o.coupon) rows.splice(1, 0, en ? ['Discount code', `${o.coupon.code} (−${money(o.coupon.discount, 'en')})`] : ['Zľavový kód', `${o.coupon.code} (−${money(o.coupon.discount, 'sk')})`]);
  const subject = en ? `Order ${o.vs} · ${pr.short}` : `Objednávka ${o.vs} · ${pr.short}`;
  const html = en
    ? shell('Thank you for your order', p(`Hi${first(o.name)},`) + p(`your order <b>${esc(title)}</b> is waiting for payment. You can pay with the QR code on the order page or by bank transfer:`) + box(rows) +
      p('Please include the reference (VS), it is how I match your payment to your order. As soon as the payment arrives you will get an e-mail with access to your library' + (pr.service ? '.' : ' and the PDF.')))
    : shell('Ďakujem za objednávku', p(`Ahoj${first(o.name)},`) + p(`tvoja objednávka <b>${esc(title)}</b> čaká na platbu. Zaplatiť môžeš QR kódom na stránke objednávky alebo prevodom s týmito údajmi:`) + box(rows) +
      p('Variabilný symbol prosím nevynechaj, podľa neho platbu spárujem s tvojou objednávkou. Hneď ako platba príde, pošlem ti e-mail s prístupom do tvojej knižnice' + (pr.service ? '.' : ' a PDF na stiahnutie.')));
  const text = (en ? `Thank you for your order: ${title}.\n\nAmount: ${amount}\nIBAN: ${BANK.ibanPretty}\nReference (VS): ${o.vs}\nRecipient: Nikol Klimová\n\nAs soon as the payment arrives you will get access to your library.`
    : `Ďakujem za objednávku ${title}.\n\nSuma: ${amount}\nIBAN: ${BANK.ibanPretty}\nVariabilný symbol: ${o.vs}\nPríjemca: Nikol Klimová\n\nHneď ako platba príde, pošlem ti e-mail s prístupom do tvojej knižnice.`) + '\n\nNikol · THE NIA CLUB';
  return { to: o.email, subject, html, text };
}

export function accessMail(c, product, code, link) {
  const en = c.lang === 'en', pr = PRODUCTS[product], title = ptitle(product, c.lang);
  const url = `${membersUrl(c.lang)}#link=${link}`, mUrl = membersUrl(c.lang);
  const codeBox = box([['E-mail', esc(c.email)], [en ? 'Access code' : 'Prístupový kód', `<span style="font-family:monospace;font-size:17px">${code}</span>`]]);
  const subject = en ? `Your access: ${pr.short}` : `Tvoj prístup: ${pr.short}`;
  const html = en
    ? shell('Payment received, you are in', p(`Hi${first(c.name)},`) + p(pr.service ? `thank you, your payment arrived. <b>${esc(title)}</b> is unlocked for ${pr.days} days. You open it from your THE NIA CLUB library.` : `thank you, your payment arrived. <b>${esc(title)}</b> is unlocked in your THE NIA CLUB library. You can download the PDF there at any time.`) +
      btn(url, 'Open my library') + p('The button is personal, works once and is valid for 7 days. Later you sign in with your e-mail and this personal code:') + codeBox +
      p(`Keep the code private. If you lose it, request a new sign-in link at <a href="${mUrl}" style="color:#6E1423">${mUrl.replace(/^https?:\/\//, '')}</a>.`))
    : shell('Platba prišla, máš otvorené', p(`Ahoj${first(c.name)},`) + p(pr.service ? `ďakujem, platba prišla. <b>${esc(title)}</b> máš odomknutú na ${pr.days} dní. Otvoríš ju z tvojej knižnice THE NIA CLUB: jedálniček podľa chutí, tvoje makrá, kuchárka aj nákupný zoznam.` : `ďakujem, platba prišla. <b>${esc(title)}</b> máš odomknutý v tvojej knižnici THE NIA CLUB${pr.program ? ' spolu s interaktívnymi tréningami, kontrolou pripravenosti a tvojím reportom' : ''}. PDF si tam stiahneš kedykoľvek.`) +
      btn(url, 'Otvoriť moju knižnicu') + p('Tlačidlo je osobné, platí 7 dní a dá sa použiť raz. Neskôr sa prihlásiš svojím e-mailom a týmto osobným kódom:') + codeBox +
      p(`Kód si ulož a s nikým ho nezdieľaj. Ak ho stratíš, nový prihlasovací odkaz si vyžiadaš na <a href="${mUrl}" style="color:#6E1423">${mUrl.replace(/^https?:\/\//, '')}</a>.`));
  const text = en ? `Payment received, ${title} is unlocked.\n\nOpen your library (valid 7 days, works once):\n${url}\n\nSign in later: ${c.email} + code ${code}\n\nNikol · THE NIA CLUB`
    : `Platba prišla, ${title} máš odomknutý.\n\nOtvor svoju knižnicu (odkaz platí 7 dní, použiteľný raz):\n${url}\n\nPrihlásenie neskôr: e-mail ${c.email} + kód ${code}\n\nNikol · THE NIA CLUB`;
  return { to: c.email, subject, html, text };
}

export function recoverMail(c, link) {
  const en = c.lang === 'en', url = `${membersUrl(c.lang)}#link=${link}`;
  if (en) return { to: c.email, subject: 'Sign in to THE NIA CLUB', text: `Sign-in link (valid 30 minutes):\n${url}`,
    html: shell('Sign in to your library', p('Tap the button to sign in to your THE NIA CLUB library. The link is valid for 30 minutes and works once.') + btn(url, 'Sign in') + p('If you did not ask to sign in, ignore this e-mail. Nobody can get into your account without the link.')) };
  return { to: c.email, subject: 'Prihlásenie do THE NIA CLUB', text: `Prihlásenie do knižnice (platí 30 minút):\n${url}`,
    html: shell('Prihlásenie do knižnice', p('Na prihlásenie do tvojej knižnice THE NIA CLUB klikni na tlačidlo. Odkaz platí 30 minút a dá sa použiť raz.') + btn(url, 'Prihlásiť sa') + p('Ak si o prihlásenie nežiadala, tento e-mail pokojne ignoruj. Bez odkazu sa do tvojho účtu nikto nedostane.')) };
}

// ---------------------------------------------------------------- notifications for Nikol
const TYPES = {
  ebook: { icon: '🛍️', title: 'Nová objednávka e-booku', kind: 'order' },
  nutrition: { icon: '🥗', title: 'Nová objednávka Nutrition Concierge', kind: 'order' },
  'waitlist-app': { icon: '📱', title: 'Záujem o aplikáciu', what: () => 'The Nia App · čakacia listina' },
  apply: { icon: '💌', title: 'Záujem o online coaching', what: d => d.program || 'Coaching' },
  'gift-card': { icon: '🎁', title: 'Objednávka darčekového poukazu', what: d => d.gift || 'Darčekový poukaz' },
  'ask-nia-kontakt': { icon: '📩', title: 'Kontaktná správa', what: () => 'Správa z webu (ASK NIA)' },
  'waitlist-journal': { icon: '📓', title: 'Záujem o journal', what: () => 'The Nia Journal · čakacia listina' },
  intake: { icon: '📋', title: 'Vstupný dotazník', what: () => 'Vyplnený vstupný dotazník', private: true },
};
const SK_NAMES = { 'ebook-objednavka': 'ebook', 'nutrition-objednavka': 'nutrition', 'app-zaujem': 'waitlist-app', prihlaska: 'apply', poukaz: 'gift-card', 'journal-zaujem': 'waitlist-journal', 'vstupny-dotaznik': 'intake' };
const LABELS = {
  name: 'Meno', meno: 'Meno', email: 'E-mail', instagram: 'Instagram', note: 'Poznámka', produkt: 'Produkt', program: 'Program', gift: 'Darček',
  amount: 'Vlastná suma (€)', recipient: 'Meno obdarovanej', message: 'Správa', sprava: 'Správa', konverzacia: 'Konverzácia s ASK NIA',
  goal: 'Cieľ', country: 'Krajina', format: 'Forma', language: 'Jazyk', jazyk: 'Jazyk', stranka: 'Stránka', quiz_result: 'Výsledok kvízu',
  vysledok_kvizu: 'Výsledok kvízu', experience: 'Skúsenosti', where: 'Kde trénuje', days: 'Dni v týždni', age: 'Vek', description: 'Popis',
};
const SKIP = new Set(['form-name', 'bot-field', 'subject', 'suhlas', 'consent', 'suhlas_zdravie', 'ip', 'user_agent', 'referrer',
  'cislo_objednavky', 'cena', 'sposob_platby', 'stav_uhrady']);
const fmtTime = t => { try { return new Date(t || Date.now()).toLocaleString('sk-SK', { timeZone: 'Europe/Bratislava', dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; } };
const nl = v => esc(v).replace(/\n/g, '<br>');

export function notifyMail(formName, d, createdAt) {
  const key = SK_NAMES[formName] || formName;
  const T = TYPES[key] || { icon: '📨', title: 'Nová správa z webu', what: () => formName };
  const who = String(d.name || d.meno || '').trim() || d.email || '';
  const rows = [];
  let lead;
  if (T.kind === 'order') {
    rows.push(['Produkt', nl(String(d.produkt || '').split(' – ')[0])], ['Cena', esc(d.cena || '')], ['Číslo objednávky (VS)', `<b>${esc(d.cislo_objednavky || '—')}</b>`],
      ['Meno', esc(d.name || '')], ['E-mail', esc(d.email || '')], ['Spôsob platby', esc(d.sposob_platby || 'Bankový prevod')],
      ['Stav úhrady', `<span style="color:#8A5A00;font-weight:bold">${esc(d.stav_uhrady || 'Čaká na platbu')}</span>`]);
    if (d.instagram) rows.push(['Instagram', esc(d.instagram)]);
    if (d.note) rows.push(['Poznámka', nl(d.note)]);
    lead = 'Keď platba príde na účet, otvor objednávky a klikni pri nej na <b>Zaplatené</b>. Zákazníčke sa odomkne knižnica a príde jej e-mail.';
  } else {
    rows.push(['Prejavila záujem o', `<b>${nl(T.what(d))}</b>`]);
    if (T.private) {
      rows.push(['Meno', esc(who)], ['E-mail', esc(d.email || '')]);
      lead = 'Odpovede obsahujú údaje o zdraví, preto ich neposielam e-mailom. Nájdeš ich v Netlify → Forms → vstupny-dotaznik.';
    } else {
      for (const [k, v] of Object.entries(d)) if (!SKIP.has(k) && v && k !== 'gift' && k !== 'program') rows.push([LABELS[k] || esc(k), nl(String(v).slice(0, 4000))]);
      lead = 'Na tento e-mail môžeš rovno odpovedať, odpoveď pôjde zákazníčke.';
    }
  }
  const SITE_ = SITE();
  const badge = `<p style="margin:0 0 10px"><span style="display:inline-block;background:#F6F0E6;color:#6E1423;border-radius:999px;padding:6px 12px;font-size:12px;letter-spacing:1px;text-transform:uppercase">${T.icon} ${esc(T.title)}</span></p>`;
  const html = shell(esc(who || T.title), badge + `<p style="font-size:13px;color:#5E5049;margin:0 0 14px">${esc(fmtTime(createdAt))}</p>` + box(rows) + p(lead) +
    (T.kind === 'order' ? btn(`${SITE_}/admin/club/`, 'Otvoriť objednávky') : ''));
  const subject = (T.kind === 'order'
    ? `${T.icon} ${T.title} · ${who} · ${(d.produkt || '').split(' – ')[0]} · ${d.cena || ''} · č. ${d.cislo_objednavky || '—'}`
    : `${T.icon} ${T.title} · ${who}`).replace(/\s+/g, ' ').slice(0, 190);
  const text = `${T.icon} ${T.title}\n${fmtTime(createdAt)}\n\n` + rows.map(([k, v]) => `${k}: ${String(v).replace(/<br>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")}`).join('\n');
  return { to: process.env.MAIL_ADMIN || 'theniaclub@gmail.com', subject, html, text, replyTo: emailLike(d.email) ? d.email : undefined };
}
const emailLike = e => typeof e === 'string' && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(e) && e.length < 200;

export async function send(msg) {
  if (!mailReady()) { await tally('mail', false, 'not_configured'); return { sent: false, reason: 'not_configured' }; }
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: ctrl.signal,
      headers: { authorization: 'Bearer ' + resendKey(), 'content-type': 'application/json' },
      body: JSON.stringify({ from: mailFrom(), to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text, reply_to: msg.replyTo || replyTo() }),
    });
    if (!r.ok) {
      const reason = 'provider_' + r.status;
      console.error(JSON.stringify({ event: 'mail_failed', status: r.status, detail: clean((await r.text()).slice(0, 200)) }));
      await tally('mail', false, reason); return { sent: false, reason };
    }
    await tally('mail', true); return { sent: true };
  } catch (e) {
    const reason = e && e.name === 'AbortError' ? 'timeout' : 'network';
    console.error(JSON.stringify({ event: 'mail_error', reason }));
    await tally('mail', false, reason); return { sent: false, reason };
  } finally { clearTimeout(timer); }
}
