// ASK NIA — default knowledge (taken from the content of theniaclub.com).
// Nikol can override everything here from /admin/ask-nia/ ; saved changes live in Netlify Blobs.
export const DEFAULT_KNOWLEDGE = {
  version: 1,
  dailyLimit: 1500,
  style: `Píš ako Nikol: sebavedomo, žensky, inteligentne, odborne a s empatiou. Prirodzene, s jemným humorom, bez generických motivačných fráz (žiadne „ver si“, „ty to zvládneš“, „no pain no gain“).
Oslovuj tykaním. Kľudne raz za čas „kráska“, ale nie v každej správe. Emoji striedmo, najviac jedno na správu (🤍 alebo ✦).
Odpovedaj stručne: 2–5 krátkych viet alebo krátky zoznam. Radšej sa dopýtaj jednou otázkou, než aby si hádala.
Keď je to vhodné, odporuč jednu konkrétnu službu a pridaj odkaz. Nepredávaj nasilu.`,
  about: `Nikol Klimová, vo fitness svete Nia. Trénerka, zakladateľka BootyCartel, NiaFitTeam a THE NIA CLUB. Ženy trénuje 11 rokov, osobne aj online, má za sebou 3 000+ klientiek, @nikoleta_nia sleduje 74K žien.
Špecializuje sa na budovanie ženských proporcií a rozvoj sedacích svalov — prepája vedecké poznatky, prax a individuálny prístup k ženskému telu.
Čomu verí: sila je ženská; žiadne trestanie (strava aj tréning majú budovať); vždy osobne — každú prihlášku aj kontrolu číta sama.
Pôsobí v Bratislave a online po celom svete. Spolupráca prebieha v slovenčine, češtine a angličtine.`,
  offers: [
    { name: 'Online coaching (NiaFitTeam) — 2 mesiace', nameEn: 'Online coaching (NiaFitTeam) — 2 months', price: '199 €', details: 'Tréningový plán, jedálniček, poradenstvo k suplementácii, pravidelné foto/video kontroly, osobné vedenie Nikol. ≈ 99,50 €/mesiac. Sústredený štart.', url: 'coaching' },
    { name: 'Online coaching — 4 mesiace', nameEn: 'Online coaching — 4 months', price: '299 €', details: 'Rovnaký obsah, ≈ 74,75 €/mesiac. Čas, aby sa režim stal tvojím.', url: 'coaching' },
    { name: 'Online coaching — 6 mesiacov', nameEn: 'Online coaching — 6 months', price: '429 €', details: 'Rovnaký obsah, ≈ 71,50 €/mesiac. Priestor na viditeľnú zmenu sily a postavy.', url: 'coaching' },
    { name: 'Online coaching — 12 mesiacov', nameEn: 'Online coaching — 12 months', price: '799 €', details: 'Rovnaký obsah, ≈ 66,58 €/mesiac — najvýhodnejšie.', url: 'coaching' },
    { name: 'Osobný tréning v Bratislave — 1 tréning', nameEn: 'Personal training in Bratislava — 1 session', price: '50 €', details: 'Individuálny tréning s Nikol v Bratislave.', url: 'coaching#single' },
    { name: 'Osobný tréning v Bratislave — balík 10 tréningov', nameEn: 'Personal training in Bratislava — 10 sessions', price: '350 €', details: 'Balík 10 osobných tréningov.', url: 'coaching#single' },
    { name: 'Online tréning cez videohovor', nameEn: 'Online training by video call', price: '49 € / tréning', details: 'Minimálna spolupráca 2 mesiace.', url: 'coaching#single' },
    { name: 'Mindset 1:1', nameEn: 'Mindset 1:1', price: '199 € / 60 min', details: 'Súkromný videohovor: sebavedomie, vzťah k telu, návyky. Nie je to psychoterapia a nenahrádza odborníka.', url: 'coaching#mindset' },
    { name: 'BootyCartel Program', nameEn: 'BootyCartel Program', price: '69 €', details: 'Individuálny tréningový plán na zadok (rast a tvarovanie), doma alebo v posilňovni. Trénuješ samostatne.', url: 'bootycartel' },
    { name: 'Tréningový + jedálny plán na mieru', nameEn: 'Custom training + meal plan', price: '139 €', details: 'Plán na mieru bez priebežných kontrol.', url: 'coaching#single' },
    { name: 'Tréningový plán do posilňovne', nameEn: 'Custom gym training plan', price: '69 €', details: '', url: 'coaching#single' },
    { name: 'Plán na domáce cvičenie', nameEn: 'Custom home workout plan', price: '49 €', details: '', url: 'coaching#single' },
    { name: 'Jedálny plán', nameEn: 'Custom meal plan', price: '99 €', details: '', url: 'coaching#single' },
    { name: 'Prednostné vypracovanie plánov', nameEn: 'Priority plan delivery', price: '+50 €', details: 'Príplatok k plánu na mieru.', url: 'coaching#single' },
    { name: 'Ebook Booty plán na január (PDF)', nameEn: 'Ebook Booty plan for January (PDF)', price: '22,90 €', details: '4 týždne, 3 tréningy na zadok + voliteľný 4. na hornú časť, posilňovňa aj doma, začiatočníčky aj pokročilé, 33 cvikov s fotkami, štartovacie váhy, progresia, ťahák a tracker, 61 strán. Slovenská aj anglická verzia. Objednávka cez formulár na stránke, hneď po odoslaní sa zobrazí QR kód a IBAN; PDF príde e-mailom po prijatí platby.', url: 'booty-plan' },
    { name: 'NIA AI | Nutrition Concierge (online služba)', nameEn: 'NIA AI | Nutrition Concierge (online service)', price: '19,90 € / 90 dní', details: 'AI jedálniček na celý deň podľa chutí, toho, čo má doma, a jej vlastných makier; gramáže dopočíta výpočtový engine z databázy USDA. Režimy Craving, Fridge, Macro match, Finish my day, Meal prep, Quick meals, Budget; výmena surovín a jedál, zamykanie, nákupný zoznam, hlasové zadávanie. EAT OUT WITH NIA (sekcia Reštaurácia, odkaz /sk/nutrition/#eatout): odfotí alebo nahrá jedálny lístok (aj PDF či text), NIA navrhne 3 jedlá podľa jej cieľov s odhadom v rozpätí, vie pridať jedlo do dňa, prepočítať zvyšok dňa a vytvoriť domácu verziu. NIA COOKBOOK (sekcia Kuchárka, /sk/nutrition/#cookbook): vlastné recepty, fotky, obľúbené, hodnotenie, kolekcie, varianty s viac bielkovinami, bez laktózy alebo s inými kalóriami, režim Variť s NIA s časovačom. Keď klientka napíše, že je v reštaurácii alebo chce recept zo svojej kuchárky a má Nutrition Concierge, pošli ju na tieto odkazy. Bezpečnosť: jedálniček nejde pod jej odhadovaný pokojový výdaj a pri tehotenstve, dojčení, poruche príjmu potravy či pod 18 rokov neplánuje deficit. Nenahrádza lekára ani nutričného terapeuta. Objednávka na stránke, prístup po zaplatení v knižnici.', url: 'nutrition' },
    { name: 'Darčekové poukazy', nameEn: 'Gift cards', price: 'podľa služby (50 € až 429 €) alebo ľubovoľná suma', details: 'Na osobný tréning, online tréning, plán na mieru, Mindset 1:1 alebo online coaching. Digitálny (PDF) alebo tlačený. Po vyplnení formulára sa hneď zobrazí QR kód na platbu; poukaz príde e-mailom, keď príde platba.', url: 'gift-cards' },
  ],
  payments: `Ceny sú v EUR, platiť sa dá aj zo zahraničia. Platí sa bankovým prevodom cez QR kód (PAY by square) alebo IBAN. Online platba kartou sa pripravuje.
Coaching, osobné a online tréningy, Mindset 1:1: po odoslaní prihlášky (stránka Prihláška) sa hneď zobrazí QR kód na platbu a IBAN; keď príde platba, Nikol sa do 24 hodín ozve e-mailom s ďalším postupom. Kto ešte nevie, čo si vybrať, zvolí „Ešte neviem“ a Nikol jej osobne poradí.
Plány na mieru a BootyCartel Program: po odoslaní objednávky (stránka Prihláška) sa hneď zobrazí QR kód na platbu a IBAN; keď príde platba, Nikol sa ozve e-mailom s krátkym dotazníkom a začne pripravovať plán.
Darčekové poukazy: po vyplnení formulára sa hneď zobrazí QR kód a IBAN; poukaz príde e-mailom, keď príde platba.
Ebook: po odoslaní objednávky sa hneď zobrazia platobné údaje (QR kód a IBAN), PDF príde e-mailom, keď príde platba.
Na otázky ku konkrétnej objednávke (stav, platba, nedoručené PDF) AI nemá prístup — vtedy odporuč napísať Nikol cez tlačidlo „Napísať Nikol“ v chate alebo na theniaclub@gmail.com.`,
  faq: [
    { q: 'Ako funguje online coaching?', a: 'Po prihláške sa Nikol osobne ozve. Dostaneš tréningový plán, jedálniček a odporúčania k suplementácii, potom pravidelné foto alebo video kontroly, aby sa plán vyvíjal spolu s tebou.' },
    { q: 'Je minimálna dĺžka spolupráce?', a: 'Online coaching začína na 2 mesiacoch. Aj online tréning cez videohovor má minimálnu spoluprácu 2 mesiace.' },
    { q: 'Potrebujem skúsenosti z posilňovne?', a: 'Nie. Plán začína tam, kde si. Ak trénuješ doma, existuje aj plán na doma.' },
    { q: 'V akom jazyku spolupráca prebieha?', a: 'Slovensky, česky a anglicky.' },
    { q: 'Môžem začať po pôrode?', a: 'Áno — keď ti lekár povolí cvičiť. Plán rešpektuje každodenný život mamy a postupuje krok za krokom.' },
    { q: 'Je mindset coaching terapia?', a: 'Nie. Pracuje so sebavedomím, vzťahom k telu a návykmi. Nie je to psychoterapia a nenahrádza starostlivosť odborníka.' },
    { q: 'Aký je rozdiel medzi BootyCartel Programom a online coachingom?', a: 'BootyCartel Program (69 €) je individuálny plán na zadok, s ktorým trénuješ samostatne. Online coaching (od 199 €) je kompletná spolupráca: tréning, strava, suplementácia a pravidelné kontroly s Nikol.' },
    { q: 'Ako si vybrať?', a: 'Na stránke Prihláška je 60-sekundový kvíz, ktorý odporučí vhodnú spoluprácu. Alebo napíš svoj cieľ do prihlášky a Nikol poradí osobne.' },
  ],
  extra: `Prihláška: 60-sekundový kvíz + formulár na stránke „Prihláška“. Nikol číta každú prihlášku sama a odpovedá osobne.
Premeny klientok sú na stránke „Premeny“ (zverejnené so súhlasom). Výsledky sa u každej ženy líšia — nikdy nesľubuj konkrétne kilá ani centimetre.
Pripravuje sa: aplikácia The Nia App (čakacia listina na stránke Appka), The Journal (články), Členská sekcia. Zatiaľ nie sú dostupné.
Komunita: Instagram @booty.cartel.girls.`,
  contact: { email: 'theniaclub@gmail.com', instagram: '@nikoleta_nia' },
};

// site paths per language (keys used in offers[].url)
export const PATHS = {
  home: ['/', '/sk/'], coaching: ['/coaching/', '/sk/coaching/'], bootycartel: ['/bootycartel/', '/sk/bootycartel/'],
  'booty-plan': ['/booty-plan/', '/sk/booty-plan/'], 'gift-cards': ['/gift-cards/', '/sk/gift-cards/'], apply: ['/apply/', '/sk/apply/'],
  'meet-nikol': ['/meet-nikol/', '/sk/meet-nikol/'], transformations: ['/transformations/', '/sk/transformations/'],
  app: ['/app/', '/sk/app/'], privacy: ['/privacy/', '/sk/privacy/'], nutrition: ['/nutrition/', '/sk/nutrition/'],
};
export function pathFor(key, lang) {
  const [k, hash] = String(key || '').split('#');
  const p = PATHS[k];
  if (!p) return null;
  return p[lang === 'en' ? 0 : 1] + (hash ? '#' + hash : '');
}
