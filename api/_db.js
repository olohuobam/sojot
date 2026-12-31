const base = () => process.env.SUPABASE_URL + '/rest/v1/';
const headers = extra => ({ apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, authorization: 'Bearer ' + process.env.SUPABASE_SERVICE_ROLE_KEY, 'content-type': 'application/json', ...extra });
export const configured = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
export const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
export async function read(collection, ids) {
  const q = new URLSearchParams({ select: 'id,data', collection: 'eq.' + collection, id: 'in.(' + ids.map(i => '"' + i + '"').join(',') + ')' });
  const r = await fetch(base() + 'docs?' + q, { headers: headers() });
  if (!r.ok) throw new Error('read ' + r.status);
  return Object.fromEntries((await r.json()).map(d => [d.id, d.data]));
}
export async function insert(collection, id, data) {
  const r = await fetch(base() + 'docs', { method: 'POST', headers: headers({ prefer: 'return=minimal' }), body: JSON.stringify({ collection, id, data }) });
  if (!r.ok) throw new Error('insert ' + r.status);
}
export async function markPaid(id, amount, currency) {
  const r = await fetch(base() + 'rpc/mark_paid', { method: 'POST', headers: headers(), body: JSON.stringify({ order_id: id, paid: amount, paid_currency: currency }) });
  if (!r.ok) throw new Error('mark_paid ' + r.status);
  return r.json();
}
// Saves an email once. Joining twice is fine and changes nothing.
export async function subscribe(email, source) {
  const r = await fetch(base() + 'subscribers?on_conflict=email', { method: 'POST', headers: headers({ prefer: 'resolution=ignore-duplicates,return=minimal' }), body: JSON.stringify({ email: email.toLowerCase(), source }) });
  if (!r.ok) throw new Error('subscribe ' + r.status);
}
