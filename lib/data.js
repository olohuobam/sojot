import { readFileSync } from 'node:fs';
import { join } from 'node:path';
export const file = n => readFileSync(join(process.cwd(), n), 'utf8');
const by = (a, b) => (a.order ?? 99) - (b.order ?? 99);
// Live shop data. Falls back to catalogue.json until Supabase is set up.
export async function shop() {
  let d;
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const r = await fetch(process.env.SUPABASE_URL + '/rest/v1/docs?select=collection,id,data&collection=in.(site,labels,products)', { headers: { apikey: key, authorization: 'Bearer ' + key } });
    if (!r.ok) throw new Error('shop ' + r.status);
    const rows = await r.json(), of = c => rows.filter(x => x.collection === c).map(x => ({ ...x.data, id: x.id }));
    d = { site: of('site'), labels: of('labels'), products: of('products') };
  } else d = JSON.parse(file('catalogue.json'));
  return { site: d.site.find(s => s.id === 'main') || {}, labels: d.labels.sort(by), products: d.products.sort(by) };
}
export const baseUrl = request => (process.env.SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
