# theniaclub.com

- `site/` — the finished static website (EN at `/`, SK at `/sk/`).
- `netlify/functions/ask-nia.mjs` — ASK NIA ✦ chat endpoint (`/api/ask-nia`).
- `netlify/functions/ask-nia-admin.mjs` — admin endpoint (`/api/ask-nia-admin`) used by `/admin/ask-nia/`.
- `netlify/lib/` — default knowledge, system prompt rules, storage (Netlify Blobs).
- `netlify/functions/nutrition.mjs` + `netlify/lib/nutrition/` — **NIA AI | Nutrition Concierge** (`/api/nutrition`, pages `/sk/nutrition/` and `/nutrition/`, app in `site/assets/nutrition.js`).

## NIA AI | Nutrition Concierge
- Paid service (`nutrition-concierge` in `netlify/lib/club.mjs`: price **19.90 €**, access **90 days**; buying again extends it). Sold with the same order form + QR / card flow as the ebooks; after payment it appears in the member library.
- `foods.mjs` — the nutrition database (per 100 g, raw). Values from USDA FoodData Central (fdcId in `src`), skyr and quark from the product label. Add or correct foods only here.
- `engine.mjs` — totals, safety limits (≥ 1200 kcal women / 1500 kcal men, ≤ 1 kg loss a week, macro ↔ kcal check), and the solver that fits grams to the targets. The AI never supplies numbers.
- `ai.mjs` — prompts: the AI only picks foods from the database and writes names, steps and the NIA TIP. Disordered-eating signals get no menu and no numbers.
- `service.mjs` — profile (stored only with consent), plans (last 30), swap / lock / portion / rebalance / replace, cookbook, shopping list, export.
- Test access for yourself: in `/admin/club/` add an order by hand for the product *NIA AI | Nutrition Concierge* and confirm it as paid.
- Tests: `npm test` (engine maths + the whole API with a fake AI, no network needed). Local preview with a fake AI: `node --import ./tests/loader.mjs tests/devserver.mjs` → http://localhost:8788/sk/nutrition/

## Netlify environment variables
| Name | Required | What |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Anthropic API key (never commit it) |
| `ASK_NIA_ADMIN_PASSWORD` | yes | password for /admin/ask-nia/ (min. 10 characters) |
| `ASK_NIA_MODEL` | no | defaults to `claude-haiku-5-5` |
| `NUTRITION_MODEL` | no | model for the Nutrition Concierge; defaults to `ASK_NIA_MODEL` |
| `ASK_NIA_SALT` | no | random string used to hash visitor IPs for rate limiting |
| `ASK_NIA_ALLOWED_ORIGINS` | no | extra allowed origins, comma separated |
