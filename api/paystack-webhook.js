import { createHmac, timingSafeEqual } from 'node:crypto';
import { configured, json, markPaid } from './_db.js';

export async function POST(request) {
  if (!configured() || !process.env.PAYSTACK_SECRET_KEY) return json({ error: 'not set up' }, 503);
  const raw = await request.text();
  const want = createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(raw).digest();
  const got = Buffer.from(request.headers.get('x-paystack-signature') || '', 'hex');
  if (got.length !== want.length || !timingSafeEqual(got, want)) return json({ error: 'bad signature' }, 401);
  const e = JSON.parse(raw);
  if (e.event === 'charge.success') await markPaid(e.data.reference, e.data.amount, e.data.currency);
  return json({ ok: true });
}
