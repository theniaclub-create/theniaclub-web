// Stripe webhook: checkout.session.completed → unlock the order (same path as a confirmed bank transfer).
import { json } from '../lib/http.mjs';
import { get, put, fulfil } from '../lib/club.mjs';
import { verifyWebhook, stripeEnabled } from '../lib/stripe.mjs';
import { accessMail, send } from '../lib/mail.mjs';

export const config = { path: '/api/stripe-webhook' };

export default async req => {
  if (req.method !== 'POST') return json(405, { error: 'method' });
  if (!stripeEnabled()) return json(503, { error: 'stripe_off' });
  const raw = await req.text();
  if (raw.length > 200000) return json(413, { error: 'too_large' });
  if (!(await verifyWebhook(raw, req.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET))) return json(400, { error: 'signature' });
  let ev; try { ev = JSON.parse(raw); } catch { return json(400, { error: 'json' }); }
  if (ev.type !== 'checkout.session.completed') return json(200, { ok: true, ignored: ev.type });
  const s = ev.data && ev.data.object || {};
  if (s.payment_status !== 'paid') return json(200, { ok: true, pending: true });
  const o = await get('o/' + String(s.client_reference_id || ''));
  if (!o || o.method !== 'stripe') return json(200, { ok: true, unknown: true });
  if (o.status === 'paid') return json(200, { ok: true, duplicate: true });   // Stripe may retry
  if (Math.round(Number(o.amount) * 100) !== s.amount_total || (s.currency || '').toLowerCase() !== 'eur') {
    o.status = 'review'; o.note = 'Suma zo Stripe nesedí s objednávkou'; await put('o/' + o.id, o);
    return json(200, { ok: true, review: true });
  }
  o.stripePayment = s.payment_intent || null;
  const { customer, code, link } = await fulfil(o, 'stripe');
  const r = await send(accessMail(customer, o.product, code, link));
  o.mail = { ...(o.mail || {}), access: r.sent ? Date.now() : null };
  await put('o/' + o.id, o);
  return json(200, { ok: true });
};
