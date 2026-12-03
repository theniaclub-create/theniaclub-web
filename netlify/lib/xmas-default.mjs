// THE CHRISTMAS CLUB — default content of the 24 gifts (SK + EN).
// Nikol edits everything in /admin/christmas/ ; once saved, the stored version replaces this file.
// Block types: text, image, video, pdf, recipe, workout, quiz, code, link, ask, note (note = only visible in the admin).
const text = t => ({ type: 'text', text: t });
const note = t => ({ type: 'note', text: t });
const link = (label, url) => ({ type: 'link', label, url });
const ask = (label, starter) => ({ type: 'ask', label, starter });
const workout = (title, note_, exercises) => ({ type: 'workout', title, note: note_, exercises });
const recipe = (title, time, serves, ingredients, steps, note_ = '') => ({ type: 'recipe', title, time, serves, ingredients, steps, note: note_ });
const quiz = questions => ({ type: 'quiz', questions });
const pdf = (label, url = '') => ({ type: 'pdf', asset: '', url, label });
const code = (c, t, until) => ({ type: 'code', code: c, text: t, until });
const G = '/assets/g/1feaf89cc0cfb0ed/';
const video = caption => ({ type: 'video', asset: '', url: '', caption });
const day = (sk, en) => ({ sk, en });
const g = (title, subtitle, ...blocks) => ({ title, subtitle, blocks });

export const XMAS_DEFAULT = {
  version: 1,
  campaign: { start: '2026-12-01', end: '2026-12-31' },
  days: {
    1: day(
      g('Vitaj v The Christmas Club', 'Tvoj prvý darček: pravidlá klubu a jeden malý sľub sebe.',
        text(`Kráska, vitaj v klube. 🤍

Najbližších 24 dní ťa tu každú polnoc čaká nový darček: tréningy, recepty, tipy, ktoré dávam klientkam, kúsok mindsetu a pár prekvapení.

## Ako to funguje
- Nový darček sa odomkne každý deň o 00:00.
- Keď deň vynecháš, nič sa nedeje. Staršie darčeky ti tu zostanú až do konca kampane.
- Zapni si pripomienky a ja ti každé ráno pošlem jemné upozornenie.

## Tvoj prvý darček: jeden malý sľub
December nie je o dokonalosti. Je o tom, aby si do januára vstúpila silnejšia, nie unavenejšia.
Vyber si **jeden** štandard, ktorý budeš držať 24 dní, a napíš si ho do mobilu:
- každý deň aspoň krátka prechádzka
- 3 tréningy týždenne, aj keď kratšie
- pohár vody hneď po prebudení
- 5 minút strečingu pred spaním

Jeden. Nie päť. Sila je v tom, že ho dodržíš.`),
        ask('Spýtaj sa ASK NIA, aký štandard sa hodí k tebe', 'Pomôž mi vybrať jeden malý denný štandard na december, ktorý zvládnem aj počas sviatkov.')),
      g('Welcome to The Christmas Club', 'Your first gift: the club rules and one small promise to yourself.',
        text(`Welcome to the club, beautiful. 🤍

For the next 24 days a new gift opens here every midnight: workouts, recipes, the tips I give my clients, a little mindset and a few surprises.

## How it works
- A new gift unlocks every day at 00:00 (Bratislava time).
- Miss a day? No problem. Earlier gifts stay here until the end of the campaign.
- Turn on reminders and I'll send you a gentle nudge every morning.

## Your first gift: one small promise
December isn't about perfection. It's about walking into January stronger, not more tired.
Pick **one** standard you'll keep for 24 days and write it in your phone:
- a short walk every day
- 3 workouts a week, even short ones
- a glass of water as soon as you wake up
- 5 minutes of stretching before bed

One. Not five. The strength is in keeping it.`),
        ask('Ask ASK NIA which standard suits you', 'Help me choose one small daily standard for December that I can keep even over the holidays.'))),

    2: day(
      g('Exkluzívny booty tréning', 'Tréning do posilňovne, ktorý by som ti dala na prvý týždeň spolupráce.',
        workout('Booty tréning A', 'Rozcvička 8–10 minút (bicykel alebo chôdza do kopca + aktivácia s gumou). Pauzy 60–90 s, pri hip thruste pokojne 2 minúty. Prvú sériu ber ako test váhy: posledné 2 opakovania majú byť ťažké, ale technicky čisté.',
`Hip thrust s osou | 4 × 10–12 | hore 1 s stisni zadok, brada k hrudníku
Rumunský mŕtvy ťah | 3 × 10 | panva dozadu, chrbát rovný, dole pomaly
Bulharský drep | 3 × 10 na nohu | trup mierne dopredu = viac zadku
Abdukcia na stroji | 3 × 15–20 | trup mierne predklonený
Kickback na kladke | 2 × 12–15 na nohu | bez švihu, pohyb z bedra`),
        text('Tento tréning si zopakuj dvakrát do týždňa a skús pri ďalšom tréningu pridať jedno opakovanie alebo trochu váhy. Presne tak funguje progresia.')),
      g('Exclusive Booty Workout', 'A gym session like the one I give in week one of coaching.',
        workout('Booty workout A', 'Warm up for 8–10 minutes (bike or incline walk + band activation). Rest 60–90 s, up to 2 minutes on hip thrusts. Treat the first set as a weight test: the last 2 reps should be hard but clean.',
`Barbell hip thrust | 4 × 10–12 | 1 s squeeze at the top, chin tucked
Romanian deadlift | 3 × 10 | hips back, flat back, slow on the way down
Bulgarian split squat | 3 × 10 per leg | lean slightly forward = more glutes
Machine abduction | 3 × 15–20 | torso slightly forward
Cable kickback | 2 × 12–15 per leg | no swinging, move from the hip`),
        text('Repeat this session twice a week and try to add one rep or a little weight each time. That is progression.'))),

    3: day(
      g('Vianočný proteínový recept', 'Perníkové proteínové palacinky, ktoré chutia ako Vianoce.',
        recipe('Perníkové proteínové palacinky', '15 min', '1 porcia (cca 6 malých)',
`1 zrelý banán
2 vajcia
30 g vanilkového proteínu
30 g jemných ovsených vločiek
½ ČL perníkového korenia
štipka sódy bikarbóny
trochu mlieka podľa hustoty
na podávanie: grécky jogurt, granátové jablko, škorica`,
`Banán roztlač vidličkou a vymiešaj s vajcami.
Pridaj proteín, vločky, korenie a sódu. Ak je cesto husté, prilej trochu mlieka.
Na nepriľnavej panvici opeč malé palacinky z oboch strán, kým sa na povrchu neurobia bublinky.
Podávaj s jogurtom, granátovým jablkom a štipkou škorice.`,
'Je to recept, nie jedálniček. Na sviatky si ho kľudne daj s rodinou.')),
      g('Christmas Protein Recipe', 'Gingerbread protein pancakes that taste like Christmas.',
        recipe('Gingerbread protein pancakes', '15 min', '1 serving (about 6 small)',
`1 ripe banana
2 eggs
30 g vanilla protein
30 g fine oats
½ tsp gingerbread spice
a pinch of baking soda
a splash of milk if needed
to serve: Greek yoghurt, pomegranate, cinnamon`,
`Mash the banana with a fork and whisk in the eggs.
Add the protein, oats, spice and baking soda. If the batter is thick, add a splash of milk.
Cook small pancakes in a non-stick pan on both sides until bubbles form on top.
Serve with yoghurt, pomegranate and a pinch of cinnamon.`,
'A recipe, not a meal plan. Share it with the family over the holidays.'))),

    4: day(
      g('Tajomstvá rastu zadku', 'Päť vecí, ktoré rozhodujú viac než nový „zázračný“ cvik.',
        text(`## 1. Progresia
Sval rastie, keď dostáva o kúsok viac práce než minule: opakovanie navyše, trochu váhy, lepšia technika. Bez zapisovania sa progresia ťažko stráži.

## 2. Plný rozsah a záťaž v natiahnutí
Cviky, kde je zadok zaťažený aj v natiahnutí (rumunský mŕtvy ťah, hlboký výpad, bulharský drep), sú skvelým doplnkom k hip thrustu.

## 3. Frekvencia
Väčšine žien dáva zmysel trénovať zadok 2–3× do týždňa. Viac nie je automaticky lepšie, regenerácia je súčasť rastu.

## 4. Jedlo a spánok
Sval sa nebuduje z ničoho. Dostatok jedla, bielkovín a spánku je rovnako dôležitý ako samotný tréning.

## 5. Trpezlivosť
Rast svalov je pomalý a u každej ženy iný. Porovnávaj sa so sebou spred mesiaca, nie s niekým na Instagrame.`)),
      g('Glute Growth Secrets', 'Five things that matter more than a new “miracle” exercise.',
        text(`## 1. Progression
Muscle grows when it gets a little more work than last time: one more rep, a little more weight, better technique. Without writing it down, progression is hard to keep.

## 2. Full range and load in the stretch
Exercises that load the glutes in a stretch (Romanian deadlift, deep lunge, Bulgarian split squat) are a great partner to the hip thrust.

## 3. Frequency
For most women, training glutes 2–3 times a week makes sense. More isn't automatically better; recovery is part of growth.

## 4. Food and sleep
Muscle isn't built from nothing. Enough food, protein and sleep matter as much as the workout itself.

## 5. Patience
Muscle grows slowly and differently for every woman. Compare yourself with you from a month ago, not with someone on Instagram.`))),

    5: day(
      g('Fitness kvíz', 'Šesť otázok. Uvidíme, koľko vieš o svojom zadku. 😉',
        quiz([
          { q: 'Ktorý sedací sval je najväčší?', options: ['Veľký sedací sval (gluteus maximus)', 'Stredný sedací sval (gluteus medius)', 'Malý sedací sval (gluteus minimus)'], correct: 0, why: 'Gluteus maximus je najväčší sval na zadku a robí väčšinu práce pri hip thruste, mŕtvom ťahu a drepoch.' },
          { q: 'Čo je progresívne preťaženie?', options: ['Každý tréning cvičiť do úplného zlyhania', 'Postupne zvyšovať nároky: váhu, opakovania alebo série', 'Stále rovnaká váha, aby si nezabudla techniku'], correct: 1, why: 'Telo sa prispôsobí záťaži, na ktorú je zvyknuté. Aby rástlo, potrebuje postupne o kúsok viac.' },
          { q: 'Koľkokrát týždenne dáva zmysel trénovať zadok, keď chceš rast?', options: ['Každý deň', 'Väčšine žien 2–3× týždenne', 'Raz za dva týždne'], correct: 1, why: '2–3 tréningy týždenne dávajú dosť podnetov a zároveň čas na regeneráciu.' },
          { q: 'Kam smeruje hlava pri hip thruste?', options: ['Brada k hrudníku, pohľad dopredu', 'Hlava zaklonená dozadu', 'Pohľad do stropu počas celého pohybu'], correct: 0, why: 'Brada k hrudníku pomáha udržať panvu v správnej polohe a zadok robí viac práce namiesto bedrových driekov.' },
          { q: 'Ktorý sval posilňuje hlavne abdukcia?', options: ['Hamstringy', 'Stredný sedací sval', 'Štvorhlavý sval stehna'], correct: 1, why: 'Abdukcia (odtláčanie nôh od seba) cieli na stredný sedací sval, ktorý dáva zadku tvar zboku.' },
          { q: 'Kedy svaly rastú?', options: ['Len počas tréningu', 'Keď sa veľa potíš', 'Počas regenerácie, keď má telo dosť jedla a spánku'], correct: 2, why: 'Tréning je podnet, rast prichádza počas oddychu. Preto je spánok súčasť plánu.' },
        ])),
      g('Fitness Knowledge Quiz', 'Six questions. Let’s see how well you know your glutes. 😉',
        quiz([
          { q: 'Which glute muscle is the largest?', options: ['Gluteus maximus', 'Gluteus medius', 'Gluteus minimus'], correct: 0, why: 'The gluteus maximus is the biggest muscle of the glutes and does most of the work in hip thrusts, deadlifts and squats.' },
          { q: 'What is progressive overload?', options: ['Training to total failure every session', 'Gradually increasing the demand: weight, reps or sets', 'Keeping the same weight so you don’t forget technique'], correct: 1, why: 'The body adapts to the load it’s used to. To grow, it needs a little more over time.' },
          { q: 'How often does it make sense to train glutes for growth?', options: ['Every day', '2–3 times a week for most women', 'Once every two weeks'], correct: 1, why: '2–3 sessions a week give enough stimulus and time to recover.' },
          { q: 'Where should your head be during a hip thrust?', options: ['Chin tucked, eyes forward', 'Head tilted back', 'Looking at the ceiling the whole time'], correct: 0, why: 'A tucked chin helps keep the pelvis in position so the glutes work instead of the lower back.' },
          { q: 'Which muscle does abduction mainly train?', options: ['Hamstrings', 'Gluteus medius', 'Quadriceps'], correct: 1, why: 'Abduction (pushing the legs apart) targets the gluteus medius, which shapes the glutes from the side.' },
          { q: 'When do muscles grow?', options: ['Only during the workout', 'When you sweat a lot', 'During recovery, with enough food and sleep'], correct: 2, why: 'Training is the signal; growth happens while you rest. That’s why sleep is part of the plan.' },
        ]))),

    6: day(
      g('Mikulášsky tajný darček', 'Mikuláš ti nesie 20 % zľavu na online coaching. A tréning do pyžama. 🎅🏻',
        note('MIKULAS20 uplatňuješ ručne pri nacenení: kód nájdeš v prihláške v poli „Poznámka alebo zľavový kód“. Skontroluj e-mail z prihlášky, každý kód platí raz na e-mail.'),
        text(`Do čižmy ti dnes dávam to najcennejšie, čo mám: **spoluprácu so mnou o 20 % lacnejšie.**
Do poznámky v prihláške napíš MIKULAS20. Po prihlásení ti pošlem cenu so zľavou.`),
        code('MIKULAS20', '20 % zľava na online coaching s Niou', '31. 12. 2026'),
        text('**Podmienky:** kód platí raz na jeden e-mail, nedá sa kombinovať s iným kódom a členstvo v klube na to nepotrebuješ.'),
        { type: 'link', label: 'Prihlásiť sa na coaching', url: '/sk/apply/?kod=MIKULAS20#apply' },
        text('A ako bonus Mikulášska 6-minútovka, ktorú zvládneš aj v pyžame:'),
        workout('Mikulášska 6-minútovka', 'Každý cvik 50 sekúnd, 10 sekúnd prechod. Zvládneš ju doma bez náčinia. Kto chce viac, dá 2 kolá.',
`Glute bridge | 50 s | hore 1 s výdrž
Reverse lunge striedavo | 50 s | krok dozadu, trup mierne dopredu
Frog pumps | 50 s | chodidlá k sebe, kolená von
Abdukcia v ľahu na boku | 25 s na každú nohu | špička mierne dole
Sumo drep s výdržou dole | 50 s | 2 s dole, hore pomaly
Glute bridge – pulzy hore | 50 s | malý pohyb, stále napätie`)),
      g('Saint Nicholas Mystery Gift', 'Saint Nicholas brings you 20% off online coaching. And a pyjama workout. 🎅🏻',
        text(`In your boot today: the most valuable thing I have, **coaching with me for 20% less.**
Write MIKULAS20 in the note of your application. Once you've applied, I'll send you the discounted price.`),
        code('MIKULAS20', '20% off online coaching with Nia', '31 Dec 2026'),
        text('**Terms:** the code works once per email, can\'t be combined with another code and you don\'t need a club membership.'),
        { type: 'link', label: 'Apply for coaching', url: '/apply/?kod=MIKULAS20#apply' },
        text('And a bonus, the Saint Nicholas 6-minute burn you can do in your pyjamas:'),
        workout('The Saint Nicholas 6-minute burn', '50 seconds per exercise, 10 seconds to switch. At home, no equipment. Want more? Do 2 rounds.',
`Glute bridge | 50 s | hold 1 s at the top
Alternating reverse lunge | 50 s | step back, lean slightly forward
Frog pumps | 50 s | soles together, knees out
Side-lying abduction | 25 s per leg | toes slightly down
Sumo squat with a pause | 50 s | 2 s at the bottom, slow up
Glute bridge pulses | 50 s | small range, constant tension`))),

    7: day(
      g('Pondelkový reset rituál', 'Rituál, ktorým si nastavíš celý týždeň. Dnes, aj každý ďalší pondelok.',
        text(`Je pondelok. Ideálny deň, aby si si týždeň nastavila ty, a nie on teba. Daj si dnes večer 20 minút len pre seba.

## Môj reset v 7 krokoch
1. **Tréningy do kalendára.** Napíš si konkrétne dni a časy. Čo je v kalendári, to sa deje.
2. **Taška pripravená.** Oblečenie, slúchadlá, fľaša. O jednu výhovorku menej.
3. **Nákup a príprava jedla.** Aspoň bielkoviny na pár dní dopredu.
4. **Pozri sa na minulý týždeň.** Čo išlo, čo nie? Bez súdenia, len poznámky.
5. **10 minút mobility.** Telo ti poďakuje.
6. **Mobil preč o hodinu skôr.** Spánok je tvoj najlacnejší doplnok.
7. **Tri malé výhry.** Napíš si, čo sa ti minulý týždeň podarilo.`)),
      g('Monday Reset Ritual', 'The ritual that sets up your whole week. Today, and every Monday after.',
        text(`It's Monday. The perfect day to set up your week before it sets you up. Take 20 minutes just for yourself tonight.

## My reset in 7 steps
1. **Workouts in the calendar.** Real days and times. What's in the calendar happens.
2. **Bag packed.** Clothes, headphones, bottle. One less excuse.
3. **Shopping and food prep.** At least your protein for a few days.
4. **Look back at last week.** What worked, what didn't? No judging, just notes.
5. **10 minutes of mobility.** Your body will thank you.
6. **Phone away an hour earlier.** Sleep is your cheapest supplement.
7. **Three small wins.** Write down what went well last week.`))),

    8: day(
      g('Môj tajný tréningový tip', 'Tip, ktorý klientkam zmení tréning už pri prvej sérii.',
        text(`## Spomaľ cestu dole
Väčšina žien rieši, koľko zdvihne. Ja riešim, **ako** to zdvihne.

Pri každom opakovaní:
- **dole pomaly**, približne 2–3 sekundy
- **hore silno**, s kontrolou
- **hore na 1 sekundu stisni** sval, ktorý trénuješ

S nižšou váhou a pomalým tempom budeš cítiť zadok viac než s ťažkou váhou „nahádzanou“ zotrvačnosťou. Skús to dnes pri hip thruste a rumunskom mŕtvom ťahu. Napíš mi na Instagram, či si cítila rozdiel. 😉`)),
      g('Nia’s Secret Training Tip', 'The tip that changes my clients’ training from the very first set.',
        text(`## Slow down on the way down
Most women focus on how much they lift. I focus on **how** they lift it.

On every rep:
- **lower slowly**, about 2–3 seconds
- **lift strong**, with control
- **squeeze for 1 second at the top** in the muscle you're training

With a lighter weight and slow tempo you'll feel your glutes more than with a heavy weight thrown up by momentum. Try it today on hip thrusts and Romanian deadlifts. Tell me on Instagram if you felt the difference. 😉`))),

    9: day(
      g('Zdravý vianočný dezert', 'Tiramisu v pohári, ktoré nikto neodhalí ako „fit“.',
        recipe('Tvarohové tiramisu v pohári', '15 min + 2 h v chladničke', '2 poháre',
`250 g jemného tvarohu
150 g bieleho gréckeho jogurtu
1–2 PL medu alebo sladidla podľa chuti
½ ČL vanilkovej pasty
1 šálka studeného espressa
6 piškót alebo cantuccini
kakao na posypanie`,
`Tvaroh, jogurt, med a vanilku vyšľahaj do hladka.
Piškóty krátko namoč do espressa a polož na dno pohárov.
Navrstvi krém, potom znova piškóty a krém.
Daj aspoň na 2 hodiny do chladničky a pred podávaním posyp kakaom.`)),
      g('Healthy Christmas Dessert', 'Tiramisu in a glass nobody will guess is “healthy”.',
        recipe('Quark tiramisu in a glass', '15 min + 2 h in the fridge', '2 glasses',
`250 g smooth quark (or skyr)
150 g plain Greek yoghurt
1–2 tbsp honey or sweetener to taste
½ tsp vanilla paste
1 cup cold espresso
6 sponge fingers or cantuccini
cocoa for dusting`,
`Whisk the quark, yoghurt, honey and vanilla until smooth.
Briefly dip the sponge fingers in espresso and lay them in the glasses.
Add a layer of cream, then sponge fingers and cream again.
Chill for at least 2 hours and dust with cocoa before serving.`))),

    10: day(
      g('Mobilita a regenerácia', '10 minút pre boky a chrbát, ktoré ti otvoria pohyb aj spánok.',
        workout('10 minút mobility', 'Pokojne, s dychom. Žiadna bolesť, len príjemné natiahnutie. Ideálne po tréningu alebo večer.',
`90/90 prekladanie bokov | 1 min | chrbát vystretý, pomaly zo strany na stranu
World’s greatest stretch | 1 min na stranu | výpad, lakeť k chodidlu, rotácia hore
Natiahnutie bedrového flexora v kľaku | 1 min na stranu | stisni zadok zadnej nohy
Holub | 1 min na stranu | panva rovno, dýchaj do natiahnutia
Mačka – krava | 1 min | pomaly, stavec po stavci
Glute bridge s výdržou | 1 min | 3 × 20 s výdrž hore`),
        text(`## Regenerácia nie je lenivosť
- **Spánok** je čas, keď sa sval opravuje.
- **Prechádzky** v dňoch bez tréningu podporujú regeneráciu viac než gauč.
- **Ľahší týždeň** po pár týždňoch tvrdého tréningu nie je krok späť. Je to rozbeh na ďalší skok.`)),
      g('Mobility & Recovery', '10 minutes for hips and back that open up your movement and your sleep.',
        workout('10-minute mobility', 'Calm, with your breath. No pain, just a pleasant stretch. Best after training or in the evening.',
`90/90 hip switches | 1 min | tall spine, slowly side to side
World’s greatest stretch | 1 min per side | lunge, elbow to foot, rotate up
Kneeling hip flexor stretch | 1 min per side | squeeze the back glute
Pigeon | 1 min per side | hips square, breathe into the stretch
Cat–cow | 1 min | slowly, one vertebra at a time
Glute bridge hold | 1 min | 3 × 20 s hold at the top`),
        text(`## Recovery isn't laziness
- **Sleep** is when muscle repairs.
- **Walks** on rest days help recovery more than the sofa.
- **A lighter week** after a few hard ones isn't a step back. It's the run-up to the next jump.`))),

    11: day(
      g('Masterclass sebavedomia', 'Tri lekcie, ktoré učím ženy na mindset konzultáciách.',
        text(`## 1. Sebavedomie sú dodržané sľuby sebe
Nevzniká z afirmácií. Vzniká vždy, keď spravíš to, čo si si sľúbila, aj keď sa ti nechcelo. Preto začínaj malými sľubmi, ktoré naozaj dodržíš.

## 2. Hovor so svojím telom ako s najlepšou kamarátkou
Všimni si, čo si hovoríš pred zrkadlom. Povedala by si to kamarátke? Ak nie, nemáš to hovoriť ani sebe.

## 3. Zaber priestor
Narovnaj sa, spomaľ reč, pozri sa ľuďom do očí. Telo a myseľ sa ovplyvňujú navzájom.

## Dnešná úloha
Napíš si 3 veci, ktoré tvoje telo dnes zvládlo. Nie ako vyzerá. Čo **dokázalo**.`),
        link('Mindset 1:1 s Nikol', '/sk/coaching/#mindset'),
        text('_Mindset coaching nie je psychoterapia a nenahrádza starostlivosť odborníka._')),
      g('Confidence Masterclass', 'Three lessons I teach women in mindset sessions.',
        text(`## 1. Confidence is promises kept to yourself
It doesn't come from affirmations. It grows every time you do what you promised yourself, even when you didn't feel like it. So start with small promises you'll really keep.

## 2. Talk to your body like your best friend
Notice what you say in front of the mirror. Would you say it to a friend? If not, don't say it to yourself.

## 3. Take up space
Stand tall, slow your speech, look people in the eye. Body and mind shape each other.

## Today's task
Write down 3 things your body managed today. Not how it looks. What it **did**.`),
        link('Mindset 1:1 with Nikol', '/coaching/#mindset'),
        text('_Mindset coaching is not psychotherapy and doesn’t replace professional care._'))),

    12: day(
      g('Exkluzívny mini e-book: Silný stred', 'Pravda o bruchu a dva 12-minútové tréningy. Len pre členky The Christmas Club.',
        text(`Na brucho sa ma pýtate najčastejšie, tak som vám o ňom napísala mini e-book. 🤍

- prečo sa tuk nedá spáliť len z brucha a čo naozaj funguje
- dýchanie a spevnenie stredu (základ každého cviku)
- 2 tréningy doma: základ a pokročilé, 12 minút
- cviky na stred do posilňovne
- najčastejšie chyby a 14-dňový tracker

Ulož si ho do mobilu a začni ešte pred Vianocami.`),
        pdf('Stiahnuť mini e-book Silný stred (PDF)', G + 'Silny-stred-mini-ebook.pdf')),
      g('Exclusive Mini E-book: Strong Core', 'The truth about the belly and two 12-minute workouts. Only for The Christmas Club members.',
        text(`The belly is what you ask me about most, so I wrote you a mini e-book about it. 🤍

- why you can't burn fat just from your belly, and what actually works
- breathing and bracing (the foundation of every exercise)
- 2 home workouts: foundation and advanced, 12 minutes
- core exercises for the gym
- the most common mistakes and a 14-day tracker

Save it on your phone and start before Christmas.`),
        pdf('Download the Strong Core mini e-book (PDF)', G + 'Strong-Core-mini-ebook.pdf'))),

    13: day(
      g('ASK NIA exkluzívne', 'Moja AI asistentka je dnes celá tvoja. Vyskúšaj tieto otázky.',
        text(`ASK NIA je asistentka, ktorú som naučila, ako premýšľam o tréningu, mindsete a mojich programoch. Odpovedá v slovenčine, češtine aj angličtine a kľudne sa jej môžeš aj ozvať hlasom.

Dnes som ti pripravila otázky, ktoré sa oplatí položiť:`),
        ask('Zostav mi 20-minútový booty tréning doma', 'Zostav mi 20-minútový tréning na zadok doma, len s odporovou gumou.'),
        ask('Ako zvládnuť tréning počas sviatkov?', 'Ako mám trénovať počas Vianoc, keď mám málo času a veľa návštev?'),
        ask('Ktorá spolupráca s Nikol je pre mňa?', 'Pomôž mi vybrať, ktorá spolupráca s Nikol by bola pre mňa najlepšia.')),
      g('ASK NIA Exclusive Experience', 'My AI assistant is all yours today. Try these questions.',
        text(`ASK NIA is the assistant I taught how I think about training, mindset and my programmes. It answers in English, Slovak and Czech, and you can even talk to it with your voice.

Here are the questions worth asking today:`),
        ask('Build me a 20-minute booty workout at home', 'Build me a 20-minute glute workout at home with just a resistance band.'),
        ask('How do I train over the holidays?', 'How should I train over Christmas when I have little time and lots of visitors?'),
        ask('Which way of working with Nikol suits me?', 'Help me choose which way of working with Nikol would suit me best.'))),

    14: day(
      g('Domáci booty tréning', 'Stačí odporová guma, stolička a 25 minút.',
        workout('Booty doma', '3 kolá, medzi cvikmi 20–30 s, medzi kolami 90 s. Keď je to ľahké, spomaľ tempo dole na 3 sekundy.',
`Glute bridge s gumou nad kolenami | 15 | hore 1 s stisk, kolená von
Bulharský drep so stoličkou | 10 na nohu | zadná noha na stoličke
Rumunský mŕtvy ťah na jednej nohe | 10 na nohu | v rukách fľaše s vodou
Abdukcia v ľahu s gumou | 15 na nohu | pomaly, bez hojdania
Frog pumps | 20 | chodidlá k sebe
Kickback na štyroch s gumou | 12 na nohu | chrbát rovný`)),
      g('Home Booty Workout', 'All you need is a band, a chair and 25 minutes.',
        workout('Booty at home', '3 rounds, 20–30 s between exercises, 90 s between rounds. Too easy? Slow the lowering to 3 seconds.',
`Banded glute bridge | 15 | 1 s squeeze at the top, knees out
Bulgarian split squat on a chair | 10 per leg | back foot on the chair
Single-leg Romanian deadlift | 10 per leg | water bottles in your hands
Banded side-lying abduction | 15 per leg | slow, no rocking
Frog pumps | 20 | soles together
Banded quadruped kickback | 12 per leg | flat back`))),

    15: day(
      g('Môj vianočný nákupný zoznam', 'Čo mám doma, aby sviatky chutili a telo bolo spokojné.',
        text(`## Bielkoviny
- morčacie mäso, losos, vajcia
- tvaroh, grécky jogurt, skyr
- šošovica a cícer

## Sacharidy, ktoré zasýtia
- ovsené vločky, ryža, zemiaky
- celozrnné pečivo

## Ovocie a zelenina
- mandarínky, granátové jablko, jablká
- červená kapusta, brokolica, listový šalát

## Zdravé tuky
- vlašské orechy, mandle
- olivový olej, avokádo

## Vianočná chuť bez veľkej námahy
- škorica, perníkové korenie, vanilka
- horká čokoláda (lebo život je aj o radosti)

_Je to inšpirácia na nákup, nie jedálniček. Jedálny plán na mieru ti pripravím osobne._`),
        link('Jedálny plán na mieru', '/sk/coaching/#single')),
      g('Nia’s Christmas Grocery List', 'What I keep at home so the holidays taste good and the body is happy.',
        text(`## Protein
- turkey, salmon, eggs
- quark, Greek yoghurt, skyr
- lentils and chickpeas

## Carbs that keep you full
- oats, rice, potatoes
- wholegrain bread

## Fruit and veg
- mandarins, pomegranate, apples
- red cabbage, broccoli, salad leaves

## Healthy fats
- walnuts, almonds
- olive oil, avocado

## Christmas flavour with no effort
- cinnamon, gingerbread spice, vanilla
- dark chocolate (because life is also about joy)

_This is shopping inspiration, not a meal plan. A custom meal plan I'll write for you personally._`),
        link('Custom meal plan', '/coaching/#single'))),

    16: day(
      g('Booty Science', 'Ako je zadok postavený a prečo potrebuje viac než jeden cvik.',
        text(`## Tri svaly, tri úlohy
- **Veľký sedací sval** vystiera bedro: hip thrust, mŕtvy ťah, drep. Dáva zadku objem.
- **Stredný sedací sval** odťahuje nohu do strany a stabilizuje panvu: abdukcie, chôdza do strany. Dáva tvar zboku.
- **Malý sedací sval** pomáha strednému a drží bedro stabilné.

## Čo z toho vyplýva
Dobrý booty plán kombinuje:
1. ťažký cvik na vystretie bedra (hip thrust),
2. cvik v natiahnutí (rumunský mŕtvy ťah, výpady),
3. cvik na stredný sedací sval (abdukcia).

Preto v mojich plánoch nikdy nenájdeš len „100 mostíkov denne“.`),
        ask('Spýtaj sa viac v kútiku Booty Science', 'Vysvetli mi, prečo potrebujem na zadok viac rôznych cvikov a nie len hip thrust.')),
      g('Booty Science', 'How your glutes are built and why they need more than one exercise.',
        text(`## Three muscles, three jobs
- **Gluteus maximus** extends the hip: hip thrust, deadlift, squat. It gives volume.
- **Gluteus medius** moves the leg out to the side and stabilises the pelvis: abductions, side walks. It shapes the side.
- **Gluteus minimus** supports the medius and keeps the hip stable.

## What that means
A good booty plan combines:
1. a heavy hip extension exercise (hip thrust),
2. an exercise in the stretch (Romanian deadlift, lunges),
3. a gluteus medius exercise (abduction).

That's why you'll never find just “100 bridges a day” in my plans.`),
        ask('Ask more in the Booty Science corner', 'Explain why I need several different glute exercises and not just hip thrusts.'))),

    17: day(
      g('Špeciálna ponuka na e-book', 'Booty plán na január: štyri týždne, ktoré začnú tvoj rok.',
        note('Kód VIANOCE15 počíta pokladňa sama (len Booty plán, 17.–24. 12.). Objednávka so zľavou má v admine sumu 19,47 € a pri nej „kód VIANOCE15“.'),
        text(`Ak chceš do januára vstúpiť s jasným plánom, pripravila som ho za teba. A do 24. decembra je **o 15 % lacnejší: 19,47 € namiesto 22,90 €.**

- 4 týždne, 3 tréningy na zadok + voliteľný 4. na hornú časť
- posilňovňa aj doma, pre začiatočníčky aj pokročilé
- 33 cvikov s fotkami, štartovacie váhy a progresia
- ťahák celého týždňa a tracker
- PDF hneď po zaplatení do e-mailu

## Ako uplatniť zľavu
1. Skopíruj si kód nižšie a otvor stránku e-booku.
2. V objednávke ho vlož do poľa **Máš zľavový kód?** a ťukni na **Uplatniť**.
3. Uvidíš sumu **19,47 €**. QR kód aj platobné údaje po odoslaní sú už so zľavou.`),
        code('VIANOCE15', '15 % zľava na e-book Booty plán na január (22,90 € → 19,47 €)', '24. 12. 2026'),
        text('**Podmienky:** kód platí raz na jeden e-mail, nedá sa kombinovať s iným kódom a členstvo v klube na to nepotrebuješ.'),
        link('Objednať Booty plán so zľavou', '/sk/booty-plan/?kod=VIANOCE15#order')),
      g('Special E-book Offer', 'Booty plan for January: four weeks to start your year.',
        text(`If you want to walk into January with a clear plan, I've written it for you. And until 24 December it's **15% off: €19.47 instead of €22.90.**

- 4 weeks, 3 glute sessions + an optional 4th for the upper body
- gym or home, beginners and advanced
- 33 exercises with photos, starting weights and progression
- a one-page weekly cheat sheet and a tracker
- PDF straight to your email after payment

## How to use the discount
1. Copy the code below and open the ebook page.
2. In the order form, paste it into **Have a discount code?** and tap **Apply**.
3. You'll see **€19.47**. The QR code and payment details you get after sending already include the discount.`),
        code('VIANOCE15', '15% off the Booty plan for January ebook (€22.90 → €19.47)', '24 Dec 2026'),
        text('**Terms:** the code works once per email, can\'t be combined with another code and you don\'t need a club membership.'),
        link('Order the Booty plan with the discount', '/booty-plan/?kod=VIANOCE15#order'))),

    18: day(
      g('Tréningový checklist', 'Odškrtni si ho pred každým tréningom.',
        text(`## Pred tréningom
- [ ] vyspatá aspoň tak, ako sa dalo
- [ ] jedlo 1–3 hodiny pred tréningom
- [ ] fľaša s vodou
- [ ] viem, čo dnes cvičím (plán v mobile)

## Počas tréningu
- [ ] rozcvička + aktivácia zadku
- [ ] prvá séria = test váhy
- [ ] tempo: dole pomaly, hore silno
- [ ] zapisujem váhy a opakovania

## Po tréningu
- [ ] 5 minút strečingu
- [ ] jedlo s bielkovinami
- [ ] jedna veta do denníka: ako som sa cítila`)),
      g('Training Checklist', 'Tick it off before every workout.',
        text(`## Before training
- [ ] slept as well as I could
- [ ] ate 1–3 hours before
- [ ] water bottle
- [ ] I know what I'm training today (plan on my phone)

## During training
- [ ] warm-up + glute activation
- [ ] first set = weight test
- [ ] tempo: slow down, strong up
- [ ] I log weights and reps

## After training
- [ ] 5 minutes of stretching
- [ ] a meal with protein
- [ ] one line in my journal: how I felt`))),

    19: day(
      g('NIA UNFILTERED', 'Bez filtra, bez stories. Len ja.',
        note(`NAHRAJ VIDEO (na výšku, 60–90 s, bez filtra, pokojne doma alebo v aute). Návrh, o čom hovoriť:
1. Prečo som pred 11 rokmi začala trénovať (úprimne, aj keď to nebolo „fitness“).
2. Moment, keď som chcela všetko zabaliť, a čo ma podržalo.
3. Čo by som povedala Nikol spred 11 rokov.
4. Čo mi tréning dáva dnes, okrem tela.
5. Ďakujem, že ste tu. 🤍
Video nahraj do bloku „Video“ (v SK aj EN). Kým ho nenahráš, členky uvidia len text nižšie.`),
        video(''),
        text(`Ženy trénujem 11 rokov. Prešlo mi rukami viac než 3 000 klientiek a viem, že za každou premenou je oveľa viac než tréning.

Verím, že sila je ženská. Verím, že jedlo ani tréning nemajú byť trest. A verím v osobný prístup: každú prihlášku aj každú kontrolu čítam sama.

Ďakujem, že si tu. 🤍`)),
      g('NIA UNFILTERED', 'No filter, no stories. Just me.',
        video(''),
        text(`I've been training women for 11 years. More than 3,000 clients have passed through my hands, and I know there's much more than training behind every transformation.

I believe strength is feminine. I believe food and training should never be a punishment. And I believe in the personal touch: I read every application and every check-in myself.

Thank you for being here. 🤍`))),

    20: day(
      g('Vianočné raňajky', 'Jablkový koláč v pohári, pripravený už večer.',
        recipe('Overnight oats „jablkový koláč“', '10 min večer', '1 porcia',
`40 g ovsených vločiek
150 g gréckeho jogurtu
100 ml mlieka
1 jablko nastrúhané
½ ČL škorice
1 ČL medu
hrsť vlašských orechov`,
`Vločky, jogurt, mlieko, polovicu jablka, škoricu a med premiešaj v pohári.
Nechaj cez noc v chladničke.
Ráno navrch daj zvyšok jablka, orechy a štipku škorice.`,
'Kto chce viac bielkovín, primieša lyžicu vanilkového proteínu.')),
      g('Christmas Breakfast', 'Apple pie in a jar, made the night before.',
        recipe('“Apple pie” overnight oats', '10 min the night before', '1 serving',
`40 g oats
150 g Greek yoghurt
100 ml milk
1 grated apple
½ tsp cinnamon
1 tsp honey
a handful of walnuts`,
`Mix the oats, yoghurt, milk, half the apple, cinnamon and honey in a jar.
Leave in the fridge overnight.
In the morning top with the rest of the apple, walnuts and a pinch of cinnamon.`,
'For more protein, stir in a spoon of vanilla protein.'))),

    21: day(
      g('Fitness plánovač 2027', 'Päť otázok, s ktorými si naplánuješ celý rok.',
        text(`Vezmi si papier alebo poznámky v mobile a odpovedz si úprimne.

## 1. Ako sa chcem cítiť o rok?
Nie koľko chcem vážiť. Ako sa chcem **cítiť** v tele, v šatách, v posilňovni.

## 2. Tri ciele na rok 2027
- jeden **výkonnostný** (napr. prvý hip thrust s vlastnou váhou tela na osi)
- jeden **návykový** (napr. 3 tréningy týždenne)
- jeden **pocitový** (napr. prestať sa porovnávať)

## 3. Môj minimálny týždeň
Čo urobím aj v najhoršom týždni? Toto je tvoje dno, pod ktoré nejdeš.

## 4. Prvý štvrťrok
Na čo sa sústredím január až marec? Jedna priorita.

## 5. Ako budem merať pokrok?
Tracker, fotky raz za mesiac, váhy v posilňovni, oblečenie. Vyber si dve.`),
        link('Booty plán na január: hotový plán na prvý mesiac', '/sk/booty-plan/')),
      g('2027 Fitness Planner', 'Five questions to plan your whole year.',
        text(`Grab paper or your phone notes and answer honestly.

## 1. How do I want to feel a year from now?
Not what I want to weigh. How I want to **feel** in my body, my clothes, the gym.

## 2. Three goals for 2027
- one **performance** goal (e.g. a first bodyweight hip thrust on the bar)
- one **habit** goal (e.g. 3 workouts a week)
- one **feeling** goal (e.g. stop comparing myself)

## 3. My minimum week
What will I do even in my worst week? That's the floor you never go below.

## 4. The first quarter
What do I focus on from January to March? One priority.

## 5. How will I measure progress?
Tracker, a photo once a month, gym weights, clothes. Pick two.`),
        link('Booty plan for January: your first month, done', '/booty-plan/'))),

    22: day(
      g('Nahliadnutie do online coachingu', 'Ako vyzerá spolupráca so mnou, krok za krokom.',
        text(`Veľa žien sa ma pýta, čo presne sa deje po prihláške. Tak tu je to bez tajomstiev:

## 1. Prihláška
Vyplníš krátky formulár. Čítam ho sama a do 24 hodín sa ti osobne ozvem.

## 2. Tvoj plán
Dostaneš tréningový plán, jedálniček a odporúčania k suplementácii. Na mieru tvojmu cieľu, času a vybaveniu.

## 3. Pravidelné kontroly
Foto alebo video kontroly techniky aj pokroku. Plán sa vyvíja spolu s tebou.

## 4. Osobné vedenie
Nie si číslo. Píšeš priamo mne.

Online coaching začína na 2 mesiacoch (199 €) a funguje v slovenčine, češtine aj angličtine.`),
        link('Viac o online coachingu', '/sk/coaching/'),
        link('Prihláška', '/sk/apply/')),
      g('Online Coaching Preview', 'What working with me looks like, step by step.',
        text(`Lots of women ask me what exactly happens after they apply. So here it is, no secrets:

## 1. Application
You fill in a short form. I read it myself and reply personally within 24 hours.

## 2. Your plan
You get a training plan, a meal plan and supplement guidance, tailored to your goal, time and equipment.

## 3. Regular check-ins
Photo or video check-ins on technique and progress. The plan evolves with you.

## 4. Personal guidance
You're not a number. You message me directly.

Online coaching starts at 2 months (€199) and runs in English, Slovak and Czech.`),
        link('More about online coaching', '/coaching/'),
        link('Apply', '/apply/'))),

    23: day(
      g('Exkluzívny giveaway', 'Dnes máme pre teba súťaž. 🎁',
        note('Žrebuj 24. 12. po 10:00 v admine (karta „Giveaway · žrebovanie“, deň 23). Výherkyni napíš e-mail a pošli e-book.'),
        text(`Dnes hráme o môj e-book **Booty plán na január** (hodnota 22,90 €). 🎁

## Ako sa zapojiť
Už si zapojená. Otvorením tohto darčeka si v hre. 🤍
Výherkyňu vylosujem **24. 12. 2026 po 10:00** a napíšem jej e-mail.

## Pravidlá
- Organizátor: Nikol Klimová, THE NIA CLUB (theniaclub.com).
- Zapojiť sa môže každá registrovaná členka The Christmas Club staršia ako 18 rokov, ktorá otvorí darček č. 23 do 24. 12. 2026 do 10:00.
- Účasť je bezplatná, každá členka sa zapojí raz.
- Výhra: 1× e-book Booty plán na január v PDF. Výhru nie je možné vymeniť za peniaze. Ak už e-book máš, dohodneme sa na inej odmene v rovnakej hodnote.
- Výherkyňu vyberieme náhodne zo všetkých zapojených a oznámime jej výhru e-mailom do 48 hodín. Ak sa neozve do 31. 12. 2026, vylosujeme náhradníčku.
- Tvoje údaje použijeme len na vyhodnotenie a odovzdanie výhry, podľa zásad ochrany súkromia na theniaclub.com.`),
        link('Zásady ochrany súkromia', '/sk/privacy/')),
      g('Exclusive Giveaway', 'We have a giveaway for you today. 🎁',
        text(`Today you can win my ebook **Booty plan for January** (worth €22.90). 🎁

## How to enter
You're already in. Opening this gift is your entry. 🤍
I'll draw the winner on **24 December 2026 after 10:00** and email her.

## Rules
- Organiser: Nikol Klimová, THE NIA CLUB (theniaclub.com).
- Open to every registered member of The Christmas Club aged 18+ who opens gift no. 23 by 24 December 2026, 10:00 (Bratislava time).
- Free to enter, one entry per member.
- Prize: 1× Booty plan for January ebook (PDF). No cash alternative. If you already have the ebook, we'll agree on another reward of the same value.
- The winner is drawn at random from all entries and notified by email within 48 hours. If she doesn't reply by 31 December 2026, we draw a runner-up.
- Your data is used only to run the giveaway and deliver the prize, under the privacy policy at theniaclub.com.`),
        link('Privacy policy', '/privacy/'))),

    24: day(
      g('Veľký vianočný darček', 'Posledné okienko. To najkrajšie na koniec.',
        note('VIANOCE25 počíta pokladňa sama: 25 % len na e-book Glute Architecture (29,99 € → 22,49 €), 24.–31. 12. 2026 podľa času v Bratislave, raz na e-mail. Booty plán, coaching ani Nutrition Concierge sa nezľavňujú.'),
        text(`Kráska,

24 dní. 24 darčekov. A ty si tu stále.

Neviem, či si otvorila všetky, alebo len pár. Na tom nezáleží. Dôležité je, že si si v najrušnejšom mesiaci roka našla chvíľu pre seba. Presne takto sa buduje sila: malými krokmi, ktoré sa opakujú.

Ďakujem, že si súčasťou THE NIA CLUB. Prajem ti pokojné Vianoce, veľa lásky a rok, v ktorom budeš na seba hrdá.

S láskou,
Nia 🤍

## Môj veľký darček pre teba
Najväčšia zľava celého roka: **25 % na e-book Glute Architecture, 22,49 € namiesto 29,99 €.** Kód vlož v objednávke e-booku do poľa **Máš zľavový kód?** a ťukni na **Uplatniť**. Platí do 31. decembra.`),
        code('VIANOCE25', '25 % zľava na e-book Glute Architecture (29,99 € → 22,49 €)', '31. 12. 2026'),
        text('**Podmienky:** kód platí raz na jeden e-mail, nedá sa kombinovať s iným kódom a členstvo v klube na to nepotrebuješ.'),
        link('Pozrieť e-book', '/sk/glute-architecture/?kod=VIANOCE25#order'),
        workout('Vianočný tréning na Štedrý deň', 'Pred večerou, 20 minút, doma bez náčinia. 3 kolá, medzi kolami 60 s pauza. Pre dobrý pocit, nie na „vypálenie“ večere. 🤍',
`Drep s výdržou dole | 12 | 2 s dole, hore silno
Glute bridge | 15 | hore 1 s výdrž
Reverse lunge striedavo | 10 na nohu | trup mierne dopredu
Abdukcia v ľahu na boku | 15 na nohu | špička mierne dole
Dead bug | 8 na stranu | spodný chrbát na zemi
Plank | 30 s | zadok zatnutý, dýchaj`)),
      g('The Grand Christmas Gift', 'The last door. The best saved for last.',
        text(`Beautiful,

24 days. 24 gifts. And you're still here.

I don't know if you opened them all or just a few. It doesn't matter. What matters is that in the busiest month of the year you found time for yourself. That's exactly how strength is built: small steps, repeated.

Thank you for being part of THE NIA CLUB. I wish you a peaceful Christmas, lots of love and a year you'll be proud of.

With love,
Nia 🤍

## My grand gift to you
The biggest discount of the year: **25% off the Glute Architecture ebook, €22.49 instead of €29.99.** In the ebook order form, paste the code into **Have a discount code?** and tap **Apply**. Valid until 31 December.`),
        code('VIANOCE25', '25% off the Glute Architecture ebook (€29.99 → €22.49)', '31 Dec 2026'),
        text('**Terms:** the code works once per email, can\'t be combined with another code and you don\'t need a club membership.'),
        link('See the ebook', '/sk/glute-architecture/?kod=VIANOCE25#order'),
        workout('Christmas Eve workout', 'Before dinner, 20 minutes, at home, no equipment. 3 rounds, 60 s rest between rounds. For feeling good, not to "burn off" dinner. 🤍',
`Squat with a pause | 12 | 2 s down, strong up
Glute bridge | 15 | hold 1 s at the top
Alternating reverse lunge | 10 per leg | lean slightly forward
Side-lying abduction | 15 per leg | toes slightly down
Dead bug | 8 per side | lower back on the floor
Plank | 30 s | squeeze glutes, breathe`))),
  },
};
