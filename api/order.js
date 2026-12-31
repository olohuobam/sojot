import { randomBytes } from 'node:crypto';
import { configured, json, read, insert, subscribe } from './_db.js';
const text = (v, max) => String(v ?? '').trim().slice(0, max);

export async function POST(request) {
  if (!configured()) return json({ error: 'Ordering is not set up yet.' }, 503);
  let b; try { b = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const c = { name: text(b.name, 120), email: text(b.email, 160), phone: text(b.phone, 40), address: text(b.address, 500), note: text(b.note, 500) };
  if (!c.name || !c.phone || !c.address || !/^\S+@\S+\.\S+$/.test(c.email)) return json({ error: 'Please fill in your name, email, phone and address.' }, 400);
  const want = new Map();
  for (const i of Array.isArray(b.items) ? b.items.slice(0, 50) : []) {
    const q = Math.floor(+i?.q);
    if (/^[\w-]{1,100}$/.test(i?.id) && q > 0 && q <= 99) want.set(i.id, Math.min(99, (want.get(i.id) || 0) + q));
  }
  if (!want.size) return json({ error: 'Your bag is empty.' }, 400);
  try {
    const [products, site] = await Promise.all([read('products', [...want.keys()]), read('site', ['main'])]);
    const items = [];
    for (const [id, q] of want) {
      const p = products[id];
      if (!p || p.hidden) return json({ error: 'A scarf in your bag is no longer sold.' }, 409);
      if (p.stock < q) return json({ error: `Only ${Math.max(0, p.stock)} left of ${p.name}.` }, 409);
      items.push({ id, name: p.name, q, price: p.price });
    }
    const id = 'S' + Date.now().toString(36).toUpperCase() + randomBytes(3).toString('hex').toUpperCase();
    const total = items.reduce((s, i) => s + i.q * i.price, 0), currency = site.main?.currency || 'NGN';
    await insert('orders', id, { list: { [id]: { id, at: new Date().toISOString(), ...c, items, total, currency, status: 'New' } } });
    if (b.news === true) await subscribe(c.email, 'checkout').catch(e => console.error(e)); // never blocks the order
    let pay = null;
    if (process.env.PAYSTACK_SECRET_KEY) {
      const r = await fetch('https://api.paystack.co/transaction/initialize', { method: 'POST', headers: { authorization: 'Bearer ' + process.env.PAYSTACK_SECRET_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ email: c.email, amount: Math.round(total * 100), currency, reference: id, callback_url: new URL('/?order=' + id, request.url).href }) });
      const d = await r.json().catch(() => null);
      if (d?.status) pay = d.data.authorization_url; else console.error('paystack init', d?.message);
    }
    return json({ id, total, pay });
  } catch (e) { console.error(e); return json({ error: 'Could not place the order. Please try again.' }, 500); }
}
