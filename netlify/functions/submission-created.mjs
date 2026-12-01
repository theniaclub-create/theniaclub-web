// Netlify event function: runs after every verified form submission and sends Nikol one clear,
// branded notification per type. Off until NOTIFY_BRANDED=true and Resend is set up
// (then switch off Netlify's own form e-mails so nothing arrives twice).
import { send, mailReady, notifyMail } from '../lib/mail.mjs';
import { observe } from '../lib/obs.mjs';

export default observe('submission-created', async (req, context) => {
  if (process.env.NOTIFY_BRANDED !== 'true' || !mailReady()) return new Response('off');
  let p;
  try { p = (await req.json()).payload; } catch { return new Response('bad', { status: 400 }); }
  if (!p || !p.form_name || !p.data) return new Response('bad', { status: 400 });
  const m = notifyMail(p.form_name, p.data, p.created_at);
  const r = await send(m);
  return new Response(r.sent ? 'sent' : 'not sent');
});
