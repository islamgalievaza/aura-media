// Поиск по сайту: материалы, кампании витрины (Instagram и Facebook) и бренды.
import { DB } from './data.js'; import { CAMPAIGNS, allBrands } from './vitrina.js'; import { headline } from './ads.js';
export function searchJson(lang) {
  const D = DB[lang]; const t = D.t;
  const items = D.ITEMS.map((i) => ({ u: D.url(i), t: i.title, g: D.tagOf(i), s: [i.dek, i.brand, i.agency, i.production, i.director, ...(i.brands || [])].filter(Boolean).join(' ') }));
  const brands = allBrands(D.BRANDS).map((b) => ({ u: D.L(`/brendy/${b.slug}/`), t: b.name, g: t.brand, s: '' }));
  const ads = CAMPAIGNS.map((c) => ({ u: D.L(`/vitrina/${c.id}/`), t: `${c.brand}: ${headline(c).slice(0, 90)}`, g: `${t.vitrina} · ${D.w(c.country)}`, s: (c.body || '').slice(0, 160) }));
  return new Response(JSON.stringify([...brands, ...items, ...ads]));
}
