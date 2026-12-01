// THE CHRISTMAS CLUB — daily reminder. Runs every hour; sends once per campaign day, in the first run
// after 08:00 Bratislava time (the gift itself unlocks at 00:00; nobody wants a buzz at midnight).
import { xstore, clock, getContent, localHour } from '../lib/xmas.mjs';
const SEND_HOUR = 8;
import { sendPush } from '../lib/webpush.mjs';
import { observe, note, tally } from '../lib/obs.mjs';

export const config = { schedule: '0 * * * *' };

export default observe('xmas-push', async () => {
  const { content } = await getContent();
  const k = clock(content.campaign);
  if (k.phase !== 'live' || localHour() < SEND_HOUR) return;
  const s = xstore();
  const flag = 'pushed/' + k.today;
  if (await s.get(flag, { type: 'json' })) return;
  await s.setJSON(flag, { at: new Date().toISOString(), day: k.unlocked });
  let ok = 0, gone = 0, err = 0;
  const keys = [];
  for await (const page of s.list({ prefix: 'p/', paginate: true })) keys.push(...page.blobs.map(b => b.key));
  for (let i = 0; i < keys.length; i += 25) {
    await Promise.all(keys.slice(i, i + 25).map(async key => {
      const p = await s.get(key, { type: 'json' });
      if (!p) return;
      const r = await sendPush(p.sub);
      if (r === 'ok') ok++; else if (r === 'gone') { gone++; await s.delete(key); } else err++;
    }));
  }
  await note('xmas_push', { day: k.unlocked, ok, expired: gone, failed: err, subscribers: keys.length });
  await tally('push', err === 0, err ? `${err} failed` : '');
});
