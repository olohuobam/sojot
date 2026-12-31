// Connects the store page to Supabase. With config.js empty the store runs read-only from catalogue.json.
(() => {
  const cfg = window.SOJOT_CONFIG || {};
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return;
  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  const fail = e => { throw new Error(e.message || 'Could not save'); };
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) ? merge(isObj(o[k]) ? o[k] : {}, b[k]) : b[k]; return o; };
  const subs = [];
  const load = async c => {
    const { data, error } = await sb.from('docs').select('id,data').eq('collection', c);
    if (error) fail(error);
    return { docs: data.map(d => ({ id: d.id, exists: true, data: () => d.data })), empty: !data.length, metadata: { fromCache: false } };
  };
  const refresh = c => Promise.all(subs.filter(s => s.c === c).map(async s => { try { s.next(await load(c)); } catch (e) { s.err && s.err(e); } }));
  const doc = path => {
    const [collection, id] = path.split('/');
    const get = async () => {
      const { data, error } = await sb.from('docs').select('data').match({ collection, id }).maybeSingle();
      if (error) fail(error);
      return { id, exists: !!data, data: () => data?.data };
    };
    const set = async value => {
      const { data, error } = await sb.from('docs').upsert({ collection, id, data: value }).select('id');
      if (error) fail(error);
      if (!data.length) throw new Error('You do not have permission to change this');
      await refresh(collection);
    };
    return {
      get, set,
      update: async patch => { const s = await get(); if (!s.exists) throw new Error('This item no longer exists'); await set(merge(s.data(), patch)); },
      delete: async () => { const { error } = await sb.from('docs').delete().match({ collection, id }); if (error) fail(error); await refresh(collection); }
    };
  };
  const db = { doc, collection: c => ({ onSnapshot: (next, err) => { const s = { c, next, err }; subs.push(s); load(c).then(next, e => err && err(e)); return () => subs.splice(subs.indexOf(s), 1); } }) };
  sb.channel('docs').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, p => refresh((p.new && p.new.collection) || (p.old && p.old.collection))).subscribe();

  const session = sb.auth.getSession().then(r => r.data.session);
  const admin = session.then(async s => { if (!s) return false; const { data } = await sb.from('admins').select('user_id').eq('user_id', s.user.id).maybeSingle(); return !!data; });
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/gif': 'gif', 'image/avif': 'avif' };
  const assets = {
    upload: async blob => {
      const ext = EXT[blob.type];
      if (!ext) throw new Error('Use a JPG, PNG, WebP or SVG picture');
      const name = crypto.randomUUID() + '.' + ext;
      const { error } = await sb.storage.from('media').upload(name, blob, { contentType: blob.type, cacheControl: '31536000' });
      if (error) fail(error);
      return { id: sb.storage.from('media').getPublicUrl(name).data.publicUrl };
    }
  };
  const user = { id: async () => (await session)?.user.id || null, canEdit: () => admin };
  window.claude = { use: async n => n === 'assets' ? ((await admin) ? assets : null) : ({ db, user }[n] || null) };

  // Orders go through the server, which works out prices itself.
  window.sojotOrder = async o => {
    const r = await fetch('/api/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: o.name, email: o.email, phone: o.phone, address: o.address, note: o.note, news: o.news === true, items: o.items.map(i => ({ id: i.id, q: i.q })) }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Could not place the order. Please try again.');
    return d;
  };
  window.sojotOrder.pays = !!cfg.paystack;

  // Email list
  window.sojotNews = {
    join: async (email, website) => {
      const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, website }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Could not sign you up. Please try again.');
    },
    list: async () => {
      const { data, error } = await sb.from('subscribers').select('email,source,created_at').limit(10000);
      if (error) fail(error);
      return data.sort((a, b) => a.created_at < b.created_at ? 1 : -1);
    },
    remove: async email => { const { error } = await sb.from('subscribers').delete().match({ email }); if (error) fail(error); }
  };

  // Staff sign in
  addEventListener('DOMContentLoaded', async () => {
    const s = await session, mb = document.getElementById('mb'), b = document.createElement('button');
    b.textContent = s ? 'Sign out' : 'Staff sign in'; mb.after(b);
    if (s) { b.onclick = async () => { await sb.auth.signOut(); location.reload(); }; return; }
    const d = document.createElement('dialog');
    d.setAttribute('aria-label', 'Staff sign in');
    d.style.cssText = 'margin:auto;padding:28px;border-radius:24px;width:min(400px,92vw)';
    d.innerHTML = '<h2 style="font-size:36px">Staff sign in</h2><form class="form"><label>Email<input id="si-email" type="email" required autocomplete="username"></label><label>Password<input id="si-pass" type="password" required autocomplete="current-password"></label><p role="alert"></p><button class="pill full">Sign in</button><button type="button" class="pill ghost">Cancel</button></form>';
    document.body.append(d); b.onclick = () => d.showModal(); d.querySelector('.ghost').onclick = () => d.close();
    d.querySelector('form').onsubmit = async e => { e.preventDefault(); const { error } = await sb.auth.signInWithPassword({ email: d.querySelector('#si-email').value, password: d.querySelector('#si-pass').value }); if (error) d.querySelector('[role=alert]').textContent = 'That email or password is not right.'; else location.reload(); };
  });
})();
