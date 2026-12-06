// Витрина рекламы: кампании брендов из библиотеки Meta (tools/ads_collect.py) — content/ads/<id>.json.
// Каталоги товаров (шаблонные объявления) на стену не выводим.
const ALL = Object.values(import.meta.glob('/content/ads/*.json', { eager: true })).map((m) => m.default);
export const ADS_ALL = ALL;
export const daysOn = (c) => Math.max(1, Math.round((Date.parse(c.last_seen) - Date.parse(c.start)) / 864e5) + 1);
export const WALL = ALL.filter((c) => !c.catalog && (c.poster || c.yt)).sort((a, b) => (b.active - a.active) || (a.start < b.start ? 1 : -1));
const JUNK = /^(just a moment|loading|attention required|access denied|\{\{)/i;
export const headline = (c) => ((c.title && !JUNK.test(c.title.trim()) ? c.title : '') || (c.body || '').split('\n').find((l) => l.trim()) || c.brand).trim();
export const libUrl = (c) => `https://www.facebook.com/ads/library/?id=${c.ads[0]}`;
