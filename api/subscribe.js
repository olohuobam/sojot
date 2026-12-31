import { configured, json, subscribe } from './_db.js';

export async function POST(request) {
  if (!configured()) return json({ error: 'Sign up is not ready yet.' }, 503);
  let b; try { b = await request.json(); } catch { return json({ error: 'Bad request' }, 400); }
  if (b?.website) return json({ ok: true }); // hidden field that only bots fill in
  const email = String(b?.email ?? '').trim();
  if (email.length > 160 || !/^\S+@\S+\.\S+$/.test(email)) return json({ error: 'Please enter a valid email address.' }, 400);
  try { await subscribe(email, 'footer'); return json({ ok: true }); }
  catch (e) { console.error(e); return json({ error: 'Could not sign you up. Please try again.' }, 500); }
}
