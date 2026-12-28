// Карта свежих новостей для Google News и Яндекса: материалы за последние 2 дня на трёх языках.
import { DB } from '../lib/data.js';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function GET() {
  const from = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10), now = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
  const rows = Object.entries(DB).flatMap(([l, D]) => D.ITEMS.filter((i) => i.type !== 'video' && i.date >= from && i.date <= now)
    .map((i) => `<url><loc>https://auramedia.uz${D.url(i)}</loc><news:news><news:publication><news:name>Aura Media</news:name><news:language>${l}</news:language></news:publication><news:publication_date>${i.date}</news:publication_date><news:title>${esc(i.title)}</news:title></news:news></url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${rows.join('\n')}\n</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
