// Stripe Checkout (prepared, OFF by default).
// On only when STRIPE_ENABLED=true and STRIPE_SECRET_KEY is set. A live key (sk_live_/rk_live_) is
// refused unless STRIPE_LIVE=true is also set, so test mode can never take real money by accident.
import { PRODUCTS } from './club.mjs';

export function stripeEnabled() {
  const k = process.env.STRIPE_SECRET_KEY || '';
  if (process.env.STRIPE_ENABLED !== 'true' || !k) return false;
  if (/^(sk|rk)_live_/.test(k)) return process.env.STRIPE_LIVE === 'true';
  return /^(sk|rk)_test_/.test(k);
}

export async function createCheckout(order, successUrl, cancelUrl) {
  const pr = PRODUCTS[order.product];
  const f = new URLSearchParams({
    mode: 'payment', success_url: successUrl, cancel_url: cancelUrl, client_reference_id: order.id, customer_email: order.email,
    locale: order.lang === 'en' ? 'en' : 'sk',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'eur',
    'line_items[0][price_data][unit_amount]': String(Math.round(Number(order.amount) * 100)),   // already discounted by a code
    'line_items[0][price_data][product_data][name]': order.lang === 'en' ? pr.titleEn : pr.title,
    'metadata[order]': order.id, 'metadata[product]': order.product, 'metadata[coupon]': order.coupon?.code || '',
  });
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST', signal: AbortSignal.timeout(8000), headers: { authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY, 'content-type': 'application/x-www-form-urlencoded' }, body: f,
  });
  const j = await r.json();
  if (!r.ok) throw new Error('stripe_' + (j?.error?.code || r.status));
  return { id: j.id, url: j.url };
}

// Verify the Stripe-Signature header (t=…,v1=…) over the raw body.
export async function verifyWebhook(raw, header, secret, toleranceSec = 300) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map(x => x.split('=')).filter(x => x.length === 2).map(([k, v]) => [k.trim(), v.trim()]));
  const sigs = header.split(',').filter(x => x.trim().startsWith('v1=')).map(x => x.trim().slice(3));
  const t = Number(parts.t);
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = Buffer.from(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${raw}`))).toString('hex');
  return sigs.some(s => s.length === mac.length && [...s].reduce((d, ch, i) => d | (ch.charCodeAt(0) ^ mac.charCodeAt(i)), 0) === 0);
}
