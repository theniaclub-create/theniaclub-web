// NIA AI | Nutrition Concierge — food database.
// Every value is per 100 g of the food as bought (raw / dry / drained, as named).
// Sources: USDA FoodData Central, SR Legacy (src = 'USDA <fdcId>'), each entry checked against
// fdc.nal.usda.gov on 2026-12-01; three Central-European products that USDA does not list come
// from the product label (src = 'label: …'). The AI never supplies numbers: it may only pick
// foods from this list, and all nutrition maths runs on these values.
//
// cat   — food group (used for swaps and roles)      shop — shopping-list aisle
// al    — allergens (EU 14): gluten, milk, egg, nuts, peanuts, soy, fish, crustaceans, sesame
// lac   — contains lactose                          diet — 'vegan' | 'veg' (vegetarian) | 'pesc' (fish/seafood) | 'meat'
// tier  — price level 1 budget … 3 premium           piece — grams of one piece (shown alongside grams)
// role  — default role in a meal: P protein, C carbs, F fat, V veg/fruit, A accent (small, flavour)
// lo/hi — sensible grams for one portion in one meal (the engine stays inside)

const F = [
  // ---------------------------------------------------------------- meat, fish, eggs
  ['chicken_breast', 'Kuracie prsia', 'Chicken breast', 'meat', 'meat', 120, 22.5, 2.62, 0, 0, 'USDA 171077', [], 0, 'meat', 2, 'P', 80, 250],
  ['turkey_breast', 'Morčacie prsia', 'Turkey breast', 'meat', 'meat', 114, 23.66, 1.48, 0.14, 0, 'USDA 171098', [], 0, 'meat', 2, 'P', 80, 250],
  ['beef_mince_90', 'Hovädzie mleté 90/10', 'Lean beef mince 90/10', 'meat', 'meat', 176, 20, 10, 0, 0, 'USDA 174030', [], 0, 'meat', 2, 'P', 80, 220],
  ['pork_tenderloin', 'Bravčová panenka', 'Pork tenderloin', 'meat', 'meat', 109, 20.95, 2.17, 0, 0, 'USDA 168249', [], 0, 'meat', 2, 'P', 80, 250],
  ['salmon', 'Losos', 'Salmon', 'fish', 'meat', 208, 20.42, 13.42, 0, 0, 'USDA 175167', ['fish'], 0, 'pesc', 3, 'P', 80, 220],
  ['tuna_fresh', 'Tuniak (čerstvý steak)', 'Tuna steak', 'fish', 'meat', 109, 24.4, 0.49, 0, 0, 'USDA 175159', ['fish'], 0, 'pesc', 3, 'P', 80, 220],
  ['tuna_canned', 'Tuniak vo vlastnej šťave (odkvapkaný)', 'Tuna in water, drained', 'fish', 'meat', 86, 19.4, 0.96, 0, 0, 'USDA 173709', ['fish'], 0, 'pesc', 1, 'P', 60, 200],
  ['cod', 'Treska', 'Cod', 'fish', 'meat', 82, 17.81, 0.67, 0, 0, 'USDA 171955', ['fish'], 0, 'pesc', 2, 'P', 100, 280],
  ['shrimp', 'Krevety', 'Shrimp', 'fish', 'meat', 85, 20.1, 0.51, 0, 0, 'USDA 175179', ['crustaceans'], 0, 'pesc', 3, 'P', 80, 250],
  ['egg', 'Vajce', 'Egg', 'egg', 'dairy', 143, 12.56, 9.51, 0.72, 0, 'USDA 171287', ['egg'], 0, 'veg', 1, 'P', 50, 200, 50],
  ['egg_white', 'Vaječný bielok', 'Egg white', 'egg', 'dairy', 52, 10.9, 0.17, 0.73, 0, 'USDA 172183', ['egg'], 0, 'veg', 1, 'P', 60, 300],
  ['tofu', 'Tofu natural (pevné)', 'Firm tofu', 'plantp', 'other', 144, 17.3, 8.72, 2.78, 2.3, 'USDA 172475', ['soy'], 0, 'vegan', 2, 'P', 80, 250],
  // ---------------------------------------------------------------- dairy
  ['cottage', 'Cottage cheese (1 %)', 'Cottage cheese (1%)', 'dairy', 'dairy', 72, 12.4, 1.02, 2.72, 0, 'USDA 173417', ['milk'], 1, 'veg', 1, 'P', 80, 300],
  ['greek_yogurt', 'Grécky jogurt nízkotučný', 'Greek yogurt, low-fat', 'dairy', 'dairy', 73, 9.95, 1.92, 3.94, 0, 'USDA 170903', ['milk'], 1, 'veg', 2, 'P', 100, 350],
  ['skyr', 'Skyr natur', 'Skyr, plain', 'dairy', 'dairy', 61, 10, 0.2, 4, 0, 'label: Arla Skyr Natural', ['milk'], 1, 'veg', 2, 'P', 100, 350],
  ['tvaroh', 'Tvaroh polotučný', 'Quark (semi-skimmed)', 'dairy', 'dairy', 90, 10, 3.8, 4, 0, 'label: Milko tvaroh polotučný', ['milk'], 1, 'veg', 1, 'P', 80, 300],
  ['tvaroh_light', 'Tvaroh odtučnený', 'Quark (skimmed)', 'dairy', 'dairy', 66, 12, 0.2, 4.1, 0, 'label: Kaufland tvaroh odtučnený', ['milk'], 1, 'veg', 1, 'P', 80, 300],
  ['mozzarella_light', 'Mozzarella light', 'Mozzarella, part-skim', 'cheese', 'dairy', 254, 24.3, 15.9, 2.77, 0, 'USDA 170847', ['milk'], 1, 'veg', 2, 'A', 20, 125],
  ['parmesan', 'Parmezán (strúhaný)', 'Parmesan, grated', 'cheese', 'dairy', 420, 28.4, 27.8, 13.9, 0, 'USDA 171247', ['milk'], 0, 'veg', 3, 'A', 5, 30],
  ['feta', 'Feta', 'Feta', 'cheese', 'dairy', 265, 14.2, 21.5, 3.88, 0, 'USDA 173420', ['milk'], 1, 'veg', 2, 'A', 15, 80],
  ['milk', 'Mlieko plnotučné', 'Whole milk', 'milk', 'dairy', 61, 3.15, 3.25, 4.8, 0, 'USDA 171265', ['milk'], 1, 'veg', 1, 'A', 50, 300],
  ['yogurt', 'Biely jogurt plnotučný', 'Plain yogurt, whole milk', 'dairy', 'dairy', 61, 3.47, 3.25, 4.66, 0, 'USDA 171284', ['milk'], 1, 'veg', 1, 'A', 50, 250],
  ['almond_milk', 'Mandľový nápoj nesladený', 'Almond drink, unsweetened', 'milk', 'other', 15, 0.4, 0.96, 1.31, 0.2, 'USDA 174832', ['nuts'], 0, 'vegan', 2, 'A', 50, 300],
  // ---------------------------------------------------------------- grains, potatoes
  ['potato', 'Zemiaky', 'Potatoes', 'starch', 'produce', 77, 2.05, 0.09, 17.49, 2.1, 'USDA 170026', [], 0, 'vegan', 1, 'C', 100, 500],
  ['sweet_potato', 'Batáty', 'Sweet potato', 'starch', 'produce', 86, 1.57, 0.05, 20.12, 3, 'USDA 168482', [], 0, 'vegan', 2, 'C', 100, 450],
  ['rice_white', 'Ryža biela (suchá)', 'White rice, dry', 'grain', 'grains', 365, 7.13, 0.66, 79.95, 1.3, 'USDA 169756', [], 0, 'vegan', 1, 'C', 30, 130],
  ['rice_brown', 'Ryža natural (suchá)', 'Brown rice, dry', 'grain', 'grains', 367, 7.54, 3.2, 76.25, 3.6, 'USDA 169703', [], 0, 'vegan', 1, 'C', 30, 130],
  ['oats', 'Ovsené vločky', 'Rolled oats', 'grain', 'grains', 379, 13.15, 6.52, 67.7, 10.1, 'USDA 173904', ['gluten'], 0, 'vegan', 1, 'C', 25, 110],
  ['pasta', 'Cestoviny (suché)', 'Pasta, dry', 'grain', 'grains', 371, 13.04, 1.51, 74.67, 3.2, 'USDA 169736', ['gluten'], 0, 'vegan', 1, 'C', 30, 130],
  ['bread_wholewheat', 'Celozrnný chlieb', 'Wholewheat bread', 'bread', 'grains', 252, 12.45, 3.5, 42.71, 6, 'USDA 172688', ['gluten'], 0, 'vegan', 1, 'C', 30, 160],
  ['bread_rye', 'Ražný chlieb', 'Rye bread', 'bread', 'grains', 259, 8.5, 3.3, 48.3, 5.8, 'USDA 172684', ['gluten'], 0, 'vegan', 1, 'C', 30, 160],
  ['quinoa', 'Quinoa (suchá)', 'Quinoa, dry', 'grain', 'grains', 368, 14.12, 6.07, 64.16, 7, 'USDA 168874', [], 0, 'vegan', 3, 'C', 30, 120],
  ['buckwheat', 'Pohánka (suchá)', 'Buckwheat, dry', 'grain', 'grains', 343, 13.25, 3.4, 71.5, 10, 'USDA 170286', [], 0, 'vegan', 1, 'C', 30, 120],
  ['couscous', 'Kuskus (suchý)', 'Couscous, dry', 'grain', 'grains', 376, 12.76, 0.64, 77.43, 5, 'USDA 169699', ['gluten'], 0, 'vegan', 1, 'C', 30, 120],
  // ---------------------------------------------------------------- legumes
  ['lentils', 'Šošovica (suchá)', 'Lentils, dry', 'legume', 'grains', 352, 24.63, 1.06, 63.35, 10.7, 'USDA 172420', [], 0, 'vegan', 1, 'C', 30, 120],
  ['chickpeas', 'Cícer v konzerve (odkvapkaný)', 'Chickpeas, canned, drained', 'legume', 'grains', 138, 7.04, 2.47, 22.9, 6.3, 'USDA 173801', [], 0, 'vegan', 1, 'C', 60, 260],
  ['peas', 'Hrášok zelený', 'Green peas', 'veg', 'produce', 81, 5.42, 0.4, 14.45, 5.7, 'USDA 170419', [], 0, 'vegan', 1, 'V', 40, 200],
  // ---------------------------------------------------------------- fruit
  ['banana', 'Banán', 'Banana', 'fruit', 'produce', 89, 1.09, 0.33, 22.84, 2.6, 'USDA 173944', [], 0, 'vegan', 1, 'V', 50, 200],
  ['apple', 'Jablko', 'Apple', 'fruit', 'produce', 52, 0.26, 0.17, 13.81, 2.4, 'USDA 171688', [], 0, 'vegan', 1, 'V', 80, 250],
  ['blueberries', 'Čučoriedky', 'Blueberries', 'fruit', 'produce', 57, 0.74, 0.33, 14.49, 2.4, 'USDA 171711', [], 0, 'vegan', 3, 'V', 40, 200],
  ['strawberries', 'Jahody', 'Strawberries', 'fruit', 'produce', 32, 0.67, 0.3, 7.68, 2, 'USDA 167762', [], 0, 'vegan', 2, 'V', 50, 250],
  ['raspberries', 'Maliny', 'Raspberries', 'fruit', 'produce', 52, 1.2, 0.65, 11.94, 6.5, 'USDA 167755', [], 0, 'vegan', 3, 'V', 40, 200],
  ['orange', 'Pomaranč', 'Orange', 'fruit', 'produce', 47, 0.94, 0.12, 11.75, 2.4, 'USDA 169097', [], 0, 'vegan', 1, 'V', 80, 250],
  ['kiwi', 'Kiwi', 'Kiwi', 'fruit', 'produce', 61, 1.14, 0.52, 14.66, 3, 'USDA 168153', [], 0, 'vegan', 2, 'V', 60, 200],
  ['mango', 'Mango', 'Mango', 'fruit', 'produce', 60, 0.82, 0.38, 14.98, 1.6, 'USDA 169910', [], 0, 'vegan', 2, 'V', 60, 220],
  // ---------------------------------------------------------------- vegetables
  ['broccoli', 'Brokolica', 'Broccoli', 'veg', 'produce', 34, 2.82, 0.37, 6.64, 2.6, 'USDA 170379', [], 0, 'vegan', 1, 'V', 50, 300],
  ['spinach', 'Špenát (listy)', 'Spinach', 'veg', 'produce', 23, 2.86, 0.39, 3.63, 2.2, 'USDA 168462', [], 0, 'vegan', 2, 'V', 20, 200],
  ['tomato', 'Paradajky', 'Tomatoes', 'veg', 'produce', 18, 0.88, 0.2, 3.89, 1.2, 'USDA 170457', [], 0, 'vegan', 1, 'V', 50, 300],
  ['cucumber', 'Uhorka', 'Cucumber', 'veg', 'produce', 15, 0.65, 0.11, 3.63, 0.5, 'USDA 168409', [], 0, 'vegan', 1, 'V', 50, 300],
  ['bell_pepper', 'Červená paprika', 'Red bell pepper', 'veg', 'produce', 26, 0.99, 0.3, 6.03, 2.1, 'USDA 170108', [], 0, 'vegan', 1, 'V', 50, 250],
  ['zucchini', 'Cuketa', 'Courgette', 'veg', 'produce', 17, 1.21, 0.32, 3.11, 1, 'USDA 169291', [], 0, 'vegan', 1, 'V', 50, 300],
  ['carrot', 'Mrkva', 'Carrot', 'veg', 'produce', 41, 0.93, 0.24, 9.58, 2.8, 'USDA 170393', [], 0, 'vegan', 1, 'V', 30, 250],
  ['onion', 'Cibuľa', 'Onion', 'veg', 'produce', 40, 1.1, 0.1, 9.34, 1.7, 'USDA 170000', [], 0, 'vegan', 1, 'A', 15, 120],
  ['mushrooms', 'Šampiňóny', 'Mushrooms', 'veg', 'produce', 22, 3.09, 0.34, 3.26, 1, 'USDA 169251', [], 0, 'vegan', 1, 'V', 50, 300],
  ['romaine', 'Rímsky šalát', 'Romaine lettuce', 'veg', 'produce', 17, 1.23, 0.3, 3.29, 2.1, 'USDA 169247', [], 0, 'vegan', 1, 'V', 30, 200],
  ['green_beans', 'Zelené fazuľky', 'Green beans', 'veg', 'produce', 31, 1.83, 0.22, 6.97, 2.7, 'USDA 169961', [], 0, 'vegan', 1, 'V', 50, 300],
  ['cauliflower', 'Karfiol', 'Cauliflower', 'veg', 'produce', 25, 1.92, 0.28, 4.97, 2, 'USDA 169986', [], 0, 'vegan', 1, 'V', 50, 300],
  ['garlic', 'Cesnak', 'Garlic', 'veg', 'produce', 149, 6.36, 0.5, 33.06, 2.1, 'USDA 169230', [], 0, 'vegan', 1, 'A', 2, 15],
  ['tomato_paste', 'Paradajkový pretlak', 'Tomato paste', 'veg', 'other', 82, 4.32, 0.47, 18.91, 4.1, 'USDA 170459', [], 0, 'vegan', 1, 'A', 10, 70],
  // ---------------------------------------------------------------- fats, nuts, sweet
  ['avocado', 'Avokádo', 'Avocado', 'fatfood', 'produce', 160, 2, 14.66, 8.53, 6.7, 'USDA 171705', [], 0, 'vegan', 2, 'F', 20, 150],
  ['olive_oil', 'Olivový olej', 'Olive oil', 'oil', 'other', 884, 0, 100, 0, 0, 'USDA 171413', [], 0, 'vegan', 2, 'F', 2, 20],
  ['butter', 'Maslo', 'Butter', 'oil', 'dairy', 717, 0.85, 81.11, 0.06, 0, 'USDA 173410', ['milk'], 0, 'veg', 2, 'F', 2, 20],
  ['peanut_butter', 'Arašidové maslo', 'Peanut butter', 'nut', 'other', 598, 22.2, 51.4, 22.3, 5, 'USDA 172470', ['peanuts'], 0, 'vegan', 2, 'F', 5, 40],
  ['almonds', 'Mandle', 'Almonds', 'nut', 'other', 579, 21.15, 49.93, 21.55, 12.5, 'USDA 170567', ['nuts'], 0, 'vegan', 3, 'F', 5, 40],
  ['walnuts', 'Vlašské orechy', 'Walnuts', 'nut', 'other', 654, 15.23, 65.21, 13.71, 6.7, 'USDA 170187', ['nuts'], 0, 'vegan', 2, 'F', 5, 40],
  ['chia', 'Chia semienka', 'Chia seeds', 'seed', 'other', 486, 16.54, 30.74, 42.12, 34.4, 'USDA 170554', [], 0, 'vegan', 2, 'F', 5, 30],
  ['flaxseed', 'Ľanové semienko', 'Flaxseed', 'seed', 'other', 534, 18.29, 42.16, 28.88, 27.3, 'USDA 169414', [], 0, 'vegan', 1, 'F', 5, 30],
  ['dark_chocolate', 'Horká čokoláda 70–85 %', 'Dark chocolate 70–85%', 'sweet', 'other', 598, 7.79, 42.63, 45.9, 10.9, 'USDA 170273', ['milk'], 0, 'veg', 2, 'A', 5, 30],
  ['cocoa', 'Kakao nesladené', 'Cocoa powder, unsweetened', 'sweet', 'other', 228, 19.6, 13.7, 57.9, 37, 'USDA 169593', [], 0, 'vegan', 2, 'A', 3, 20],
  ['honey', 'Med', 'Honey', 'sweet', 'other', 304, 0.3, 0, 82.4, 0.2, 'USDA 169640', [], 0, 'veg', 2, 'A', 3, 25],
];

export const FOODS = Object.freeze(Object.fromEntries(F.map(r => {
  const [id, sk, en, cat, shop, kcal, p, f, c, fib, src, al, lac, diet, tier, role, lo, hi, piece] = r;
  return [id, Object.freeze({ id, sk, en, cat, shop, kcal, p, f, c, fib, src, al: Object.freeze(al), lac: !!lac, diet, tier, role, lo, hi, piece: piece || 0 })];
})));
export const FOOD_IDS = Object.keys(FOODS);

// Diet hierarchy: what each preference may eat.
export const DIETS = {
  all: ['meat', 'pesc', 'veg', 'vegan'],
  pescatarian: ['pesc', 'veg', 'vegan'],
  vegetarian: ['veg', 'vegan'],
  vegan: ['vegan'],
};
export const ALLERGENS = ['gluten', 'milk', 'egg', 'nuts', 'peanuts', 'soy', 'fish', 'crustaceans', 'sesame'];

export const ALLERGEN_NAMES = {
  sk: { gluten: 'lepok', milk: 'mlieko', egg: 'vajcia', nuts: 'orechy', peanuts: 'arašidy', soy: 'sója', fish: 'ryby', crustaceans: 'kôrovce', sesame: 'sezam' },
  en: { gluten: 'gluten', milk: 'milk', egg: 'eggs', nuts: 'tree nuts', peanuts: 'peanuts', soy: 'soy', fish: 'fish', crustaceans: 'crustaceans', sesame: 'sesame' },
};
export const SHOP_NAMES = {
  sk: { meat: 'Mäso a ryby', dairy: 'Mliečne výrobky a vajcia', produce: 'Ovocie a zelenina', grains: 'Obilniny, pečivo a strukoviny', other: 'Špajza' },
  en: { meat: 'Meat & fish', dairy: 'Dairy & eggs', produce: 'Fruit & vegetables', grains: 'Grains, bread & legumes', other: 'Pantry' },
};

// Can this person eat this food? Returns '' or the reason it is excluded.
export function excluded(food, prof) {
  if (!food) return 'unknown';
  const diet = DIETS[prof && prof.diet] || DIETS.all;
  if (!diet.includes(food.diet)) return 'diet';
  for (const a of (prof && prof.allergies) || []) if (food.al.includes(a)) return 'allergy:' + a;
  if (prof && prof.lactoseFree && food.lac) return 'lactose';
  if (prof && prof.glutenFree && food.al.includes('gluten')) return 'allergy:gluten';
  if (prof && Array.isArray(prof.avoid) && prof.avoid.includes(food.id)) return 'disliked';
  return '';
}
export const allowedFoods = prof => FOOD_IDS.filter(id => !excluded(FOODS[id], prof));
