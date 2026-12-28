// Поиск: аккуратные заголовки, описания и разметка — одинаково для всех страниц (28.12.2026).
const SITE = 'https://auramedia.uz';
const cut = (s, n) => { if (s.length <= n) return s; const x = s.slice(0, n - 1); return x.slice(0, Math.max(x.lastIndexOf(' '), n * 0.6)).replace(/[\s,;:.—–-]+$/, '') + '…'; };
// длинный заголовок — без хвоста «— Aura Media»: Google всё равно обрезает после ~60 знаков
export const seoTitle = (title, tagline) => title === 'Aura Media' ? `Aura Media — ${tagline}` : title.length > 48 ? title : `${title} — Aura Media`;
// описание 70–160 знаков: длинное режем по слову, к короткому добавляем, что это за сайт
export const seoDesc = (d, extra) => { const s = String(d || '').replace(/\s+/g, ' ').trim(); return cut(s.length < 70 ? `${s}${/[.!?…]$/.test(s) ? '' : '.'} Aura Media: ${extra}.` : s, 160); };
export const ORG = { '@type': 'NewsMediaOrganization', '@id': `${SITE}/#org`, name: 'Aura Media', url: `${SITE}/`, logo: { '@type': 'ImageObject', url: `${SITE}/img/favicon-aura-media.png` },
  sameAs: ['https://t.me/auramedia_asia', 'https://www.instagram.com/auramedia.asia/', 'https://www.youtube.com/@auramedia_asia'] };
export const abs = (p) => new URL(p, SITE).href;
