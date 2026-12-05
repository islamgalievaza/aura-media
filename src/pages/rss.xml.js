import { ITEMS, url } from '../lib/data.js';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function GET() {
  const items = ITEMS.filter((i) => i.type !== 'video').slice(0, 60);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Aura Media</title><link>https://auramedia.uz/</link><description>Реклама, бренды и продакшен Центральной Азии</description><language>ru</language>
${items.map((i) => `<item><title>${esc(i.title)}</title><link>https://auramedia.uz${url(i)}</link><guid>https://auramedia.uz${url(i)}</guid><pubDate>${new Date(i.date + 'T09:00:00+05:00').toUTCString()}</pubDate><description>${esc(i.dek)}</description></item>`).join('\n')}
</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
