// Builds the HTML that search engines and link previews read, from the same data as the shop.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const NAME = 'SOJOT';
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };
const pic = (v, base) => /^https:\/\//.test(v || '') ? v : /^img\/[\w.-]+$/.test(v || '') ? base + '/' + v : '';
const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const money = (n, c) => new Intl.NumberFormat('en', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(+n || 0);
const fill = (t, tag, html) => t.replace('<!--' + tag + '-->', () => html);
const swap = (t, tag, html) => t.replace(new RegExp('<!--' + tag + '-->[\\s\\S]*?<!--/' + tag + '-->'), () => html);
const head = m => `<title>${esc(m.title)}</title>
<meta name="description" content="${esc(m.desc)}">
<link rel="canonical" href="${esc(m.url)}">
<meta property="og:site_name" content="${NAME}"><meta property="og:type" content="${m.type || 'website'}"><meta property="og:title" content="${esc(m.title)}"><meta property="og:description" content="${esc(m.desc)}"><meta property="og:url" content="${esc(m.url)}">${m.image ? `<meta property="og:image" content="${esc(m.image)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
${m.ld.map(ld).join('\n')}
<script>window.SOJOT_PATHS=1</script>`;
const crumbs = list => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });

export function render(template, data, base, kind, id) {
  const S = data.site, L = data.labels, P = data.products.filter(p => !p.hidden), cur = /^[A-Z]{3}$/.test(S.currency || '') ? S.currency : 'NGN';
  const label = i => L.find(l => l.id === i);
  const card = p => `<article class="card"><a href="/scarf/${esc(p.id)}"><div class="ph">${pic(p.photos?.[0], base) ? `<img src="${esc(pic(p.photos[0], base))}" alt="${esc(p.name)} silk scarf${label(p.label) ? ' by ' + esc(label(p.label).name) : ''}">` : ''}</div><h3>${esc(p.name)}</h3><div class="meta"><span class="dim">${esc(label(p.label)?.name)}</span><strong>${esc(money(p.price, cur))}</strong></div></a></article>`;
  let m, list = P, page = '', sh = 'All scarves';
  if (kind === 'scarf') {
    const p = P.find(p => p.id === id); if (!p) return null;
    const l = label(p.label), url = `${base}/scarf/${p.id}`, imgs = (p.photos || []).map(v => pic(v, base)).filter(Boolean);
    m = { title: `${p.name} Silk Scarf${l ? ', ' + l.name : ''} | ${NAME}`, url, type: 'product', image: imgs[0],
      desc: cut(`${p.name} silk scarf${p.size ? ', ' + p.size : ''}, ${money(p.price, cur)}. ${p.desc || ''}`, 155),
      ld: [{ '@context': 'https://schema.org', '@type': 'Product', name: p.name + ' silk scarf', description: p.desc || undefined, image: imgs, sku: p.id, brand: { '@type': 'Brand', name: l?.name || NAME }, material: p.material || undefined, size: p.size || undefined,
        offers: { '@type': 'Offer', url, price: +p.price || 0, priceCurrency: cur, availability: 'https://schema.org/' + (p.stock > 0 ? 'InStock' : 'OutOfStock'), itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: NAME } } },
        crumbs([['Silk scarves', base + '/'], ...(l ? [[l.name, `${base}/label/${l.id}`]] : []), [p.name, url]])] };
    page = `<section id="ssr" class="solid pad"><div class="in"><p><a href="/">Silk scarves</a>${l ? ` / <a href="/label/${esc(l.id)}">${esc(l.name)}</a>` : ''}</p><h1>${esc(p.name)} silk scarf</h1><p><strong>${esc(money(p.price, cur))}</strong> ${p.stock > 0 ? 'In stock' : 'Sold out'}</p><p>${esc(p.desc)}</p>${imgs[0] ? `<img src="${esc(imgs[0])}" alt="${esc(p.name)} silk scarf">` : ''}<ul>${[['Size', p.size], ['Fabric', p.material], ['Care', p.care]].filter(x => x[1]).map(x => `<li>${x[0]}: ${esc(x[1])}</li>`).join('')}</ul></div></section>`;
  } else if (kind === 'label') {
    const l = label(id); if (!l) return null;
    list = P.filter(p => p.label === id); sh = esc(l.name) + ' silk scarves';
    const url = `${base}/label/${l.id}`;
    m = { title: `${l.name} Silk Scarves | ${NAME}`, url, image: pic(l.image, base), desc: cut(`Shop ${l.name} silk scarves at ${NAME}. ${l.line || ''}. ${list.map(p => p.name).join(', ')}.`, 155),
      ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: l.name + ' silk scarves', url, mainEntity: { '@type': 'ItemList', itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/scarf/${p.id}`, name: p.name })) } }, crumbs([['Silk scarves', base + '/'], [l.name, url]])] };
    page = `<section id="ssr" class="solid pad"><div class="in"><h1>${esc(l.name)} silk scarves</h1><p>${esc(l.line)}</p></div></section>`;
  } else {
    m = { title: `Silk Scarves for Women in Nigeria | ${NAME}`, url: base + '/', image: base + '/img/signature-float.jpg', desc: cut(`Shop printed silk scarves for women from ${L.length} labels at ${NAME}. Florals, moons, feathers and more, from ${money(Math.min(...P.map(p => +p.price || 0)), cur)}. Turn each scarf in 3D before you buy.`, 158),
      ld: [{ '@context': 'https://schema.org', '@type': 'Organization', name: NAME, url: base + '/', logo: base + '/img/logo.png', ...(S.email ? { email: S.email } : {}), ...(S.instagram ? { sameAs: ['https://instagram.com/' + encodeURIComponent(S.instagram.replace('@', ''))] } : {}) }, { '@context': 'https://schema.org', '@type': 'WebSite', name: NAME, url: base + '/' }] };
  }
  let t = swap(template, 'SEO', head(m));
  t = swap(t, 'GRID', list.map(card).join('')); t = swap(t, 'SH', sh);
  t = fill(t, 'LABELS', L.map(l => `<a class="lab" href="/label/${esc(l.id)}">${esc(l.name)}</a>`).join(''));
  t = fill(t, 'PAGE', page); t = fill(t, 'H1', esc(S.heroTitle)); t = fill(t, 'HP', esc(S.heroText));
  return page ? t.replace('<h1 data-s="heroTitle">', '<h2 class="h1" data-s="heroTitle">').replace(esc(S.heroTitle) + '</h1>', esc(S.heroTitle) + '</h2>').replaceAll('#hero h1{', '#hero h1,#hero .h1{') : t;
}
export const GUIDES = ['how-to-tie-a-silk-scarf', 'how-to-tell-real-silk'];
export const sitemap = (d, base) => '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ['/', ...d.labels.map(l => '/label/' + l.id), ...d.products.filter(p => !p.hidden).map(p => '/scarf/' + p.id), ...GUIDES.map(g => '/guides/' + g)].map(u => `<url><loc>${esc(base + u)}</loc></url>`).join('') + '</urlset>\n';
