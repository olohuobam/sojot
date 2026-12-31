import { shop, baseUrl } from '../lib/data.js';
import { sitemap } from '../lib/seo.js';
export async function GET(request) {
  const base = baseUrl(request);
  if (new URL(request.url).searchParams.has('robots')) return new Response(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain' } });
  return new Response(sitemap(await shop(), base), { headers: { 'content-type': 'application/xml', 'cache-control': 'public, s-maxage=600' } });
}
