// Витрина рекламы: кампании брендов из библиотеки Meta (tools/ads_collect.py) — content/ads/<id>.json.
// Каталоги товаров (шаблонные объявления) на стену не выводим.
const ALL = Object.values(import.meta.glob('/content/ads/*.json', { eager: true })).map((m) => m.default);
export const ADS_ALL = ALL;
export const daysOn = (c) => Math.max(1, Math.round((Date.parse(c.last_seen) - Date.parse(c.start)) / 864e5) + 1);
const SHOWN = ALL.filter((c) => !c.catalog && (c.poster || c.yt));
// у каждой кампании своя страница (/vitrina/<id>/), даже если это копия
export const PAGES = SHOWN;
const JUNK = /^(just a moment|loading|attention required|access denied|\{\{)/i;
export const headline = (c) => ((c.title && !JUNK.test(c.title.trim()) ? c.title : '') || (c.body || '').split('\n').find((l) => l.trim()) || c.brand).trim();
export const libUrl = (c) => `https://www.facebook.com/ads/library/?id=${c.ads[0]}`;

// Склейка копий (07.12.2026): бренды запускают одну и ту же рекламу десятками копий на разные аудитории.
// Одинаковые бренд + формат + заголовок + текст = одна карточка; главная копия — с разбором, потом в эфире, потом свежая.
const norm = (s) => (s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const groupKey = (c) => [c.brand, c.format, norm(c.title), norm(c.body)].join('|');
const rank = (c) => (c.analysis ? 4 : 0) + (c.active ? 2 : 0) + (c.video_src ? 1 : 0);
const G = new Map();
for (const c of SHOWN) { const k = groupKey(c); (G.get(k) || G.set(k, []).get(k)).push(c); }
export const LEAD_OF = {};
export const WALL = [...G.values()].map((L) => {
  L.sort((a, b) => rank(b) - rank(a) || (a.last_seen < b.last_seen ? 1 : -1) || (a.start < b.start ? 1 : -1));
  const lead = L[0]; for (const c of L) LEAD_OF[c.id] = lead.id;
  if (L.length === 1) return { ...lead, copies: 1 };
  return { ...lead, copies: L.length, start: L.map((c) => c.start).sort()[0], last_seen: L.map((c) => c.last_seen).sort().at(-1),
    active: L.some((c) => c.active), versions: L.reduce((n, c) => n + (c.versions || 1), 0), ads: [...new Set(L.flatMap((c) => c.ads || []))] };
}).sort((a, b) => (b.active - a.active) || (a.start < b.start ? 1 : -1));
