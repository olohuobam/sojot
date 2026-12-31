import { file, shop, baseUrl } from '../lib/data.js';
import { render } from '../lib/seo.js';
const send = (html, status, cache) => new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cache } });
export async function GET(request) {
  const q = new URL(request.url).searchParams, kind = q.get('kind') || 'home', id = q.get('id') || '';
  const template = file('store.html');
  try {
    const html = render(template, await shop(), baseUrl(request), kind, id);
    if (html) return send(html, 200, 'public, s-maxage=60, stale-while-revalidate=600');
    return send('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found | SOJOT</title><meta name="robots" content="noindex"><body style="font:18px system-ui;color:#4a0b1e;padding:15vh 8vw"><h1>That scarf is no longer here</h1><p><a href="/">See all silk scarves</a></p></body></html>', 404, 'public, s-maxage=60');
  } catch (e) { console.error(e); return send(template, 503, 'no-store'); }
}
