// Реклама брендов в Instagram и Facebook (библиотека рекламы Meta). Данные собирает задача-аналитик:
//   content/meta/pages.json — официальные страницы брендов; content/meta/ads-<дата>.json — объявления в эфире на дату;
//   content/meta/brands/<slug>.json — база знаний по бренду: {brand, notes: [{date, ru, uz, en}]} (разборы редакции).
import { slug } from './data.js';
const ADS = Object.entries(import.meta.glob('/content/meta/ads-*.json', { eager: true })).map(([p, m]) => ({ date: p.match(/ads-(\d{4}-\d{2}-\d{2})/)[1], ads: m.default })).sort((a, b) => (a.date < b.date ? 1 : -1));
const PAGES = Object.values(import.meta.glob('/content/meta/pages.json', { eager: true }))[0]?.default || [];
const NOTES = Object.fromEntries(Object.entries(import.meta.glob('/content/meta/brands/*.json', { eager: true })).map(([p, m]) => [p.split('/').pop().replace('.json', ''), m.default]));
export const META_DATE = ADS[0]?.date || null;
export function metaBrands() {
  if (!ADS.length) return [];
  const cur = ADS[0].ads; const weekAgo = new Date(Date.parse(META_DATE) - 7 * 864e5).toISOString().slice(0, 10);
  const by = {};
  for (const a of cur) (by[a.brand] ||= { brand: a.brand, slug: slug(a.brand), country: a.country, ads: [] }).ads.push(a);
  return Object.values(by).map((b) => ({ ...b, ads: b.ads.sort((x, y) => (x.started < y.started ? 1 : -1)), total: Math.max(b.ads.length, ...PAGES.filter((p) => p.brand === b.brand).map((p) => p.active_count_estimate || 0)), fresh: b.ads.filter((a) => (a.started || '') >= weekAgo).length, notes: NOTES[b.slug]?.notes || [] }))
    .sort((a, b) => b.fresh - a.fresh || b.ads.length - a.ads.length);
}
