// Test data for the "what I have at home" walkthrough (cottage, chicken, potatoes).
// Stands in for the AI answer in local tests and for the public sample on the sales page;
// grams and macros are always computed by the real engine from these starting points.
export const FRIDGE_REQUEST = {
  sk: 'Mám doma cottage, kuracie mäso a zemiaky. Čo si z toho môžem pripraviť na celý deň?',
  en: 'I have cottage cheese, chicken and potatoes at home. What can I make from them for the whole day?',
};
export const FRIDGE_MEALS = {
  breakfast: { name: 'Krémový cottage s ovsenými vločkami a malinami', alt: 'Creamy cottage cheese with oats and raspberries', taste: 'sweet', time: 7,
    items: [['oats', 45, 'C'], ['cottage', 200, 'P'], ['raspberries', 100, 'V'], ['honey', 10, 'A']] },
  lunch: { name: 'Zlaté kura so zemiakmi a cottage dipom', alt: 'Golden chicken, potatoes and a cottage dip', taste: 'savory', time: 30,
    items: [['chicken_breast', 160, 'P'], ['potato', 280, 'C'], ['cottage', 60, 'P'], ['broccoli', 150, 'V'], ['olive_oil', 8, 'F'], ['garlic', 5, 'A']] },
  snack2: { name: 'Cottage s jablkom a orechmi', alt: 'Cottage cheese with apple and walnuts', taste: 'sweet', time: 3,
    items: [['cottage', 150, 'P'], ['apple', 150, 'V'], ['walnuts', 10, 'F']] },
  dinner: { name: 'Zemiakové placky s cottage a bylinkami', alt: 'Potato rösti with cottage cheese and herbs', taste: 'savory', time: 25,
    items: [['potato', 250, 'C'], ['egg', 100, 'P'], ['cottage', 100, 'P'], ['spinach', 60, 'V'], ['olive_oil', 10, 'F']] },
};
// what "Vymeniť jedlo" brings for dinner
export const FRIDGE_DINNER_2 = { name: 'Teplý kurací šalát s pečenými zemiakmi', alt: 'Warm chicken salad with roast potatoes', taste: 'savory', time: 25,
  items: [['chicken_breast', 130, 'P'], ['potato', 200, 'C'], ['romaine', 80, 'V'], ['tomato', 120, 'V'], ['cucumber', 100, 'V'], ['olive_oil', 8, 'F']] };
export const FRIDGE_PROFILE = { consent: true, targets: { kcal: 1800, p: 130, f: 60, c: 185 }, meals: 4, sex: 'female', weight: 64, rate: 0 };

// Fake model answer for a request (used by tests/devserver.mjs)
export function fridgeAnswer(user) {
  if (!/cottage/i.test(user) || !/zemiak|potato/i.test(user)) return null;
  const slots = ((user.match(/Vytvor presne tieto chody: ([^.]+)\./) || [])[1] || '').split(', ').filter(Boolean);
  const replacing = /REŽIM: replace/.test(user);
  return { meals: slots.map(s => ({ slot: s, difficulty: 'easy', ...(replacing && s === 'dinner' ? FRIDGE_DINNER_2 : FRIDGE_MEALS[s] || FRIDGE_MEALS.snack2) })),
    craved: ['cottage', 'chicken_breast', 'potato'], missing: [] };
}
