# theniaclub.com

- `site/` — the finished static website (EN at `/`, SK at `/sk/`).
- `netlify/functions/ask-nia.mjs` — ASK NIA ✦ chat endpoint (`/api/ask-nia`).
- `netlify/functions/ask-nia-admin.mjs` — admin endpoint (`/api/ask-nia-admin`) used by `/admin/ask-nia/`.
- `netlify/lib/` — default knowledge, system prompt rules, storage (Netlify Blobs).

## Netlify environment variables
| Name | Required | What |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Anthropic API key (never commit it) |
| `ASK_NIA_ADMIN_PASSWORD` | yes | password for /admin/ask-nia/ (min. 10 characters) |
| `ASK_NIA_MODEL` | no | defaults to `claude-haiku-5-5` |
| `ASK_NIA_SALT` | no | random string used to hash visitor IPs for rate limiting |
| `ASK_NIA_ALLOWED_ORIGINS` | no | extra allowed origins, comma separated |
