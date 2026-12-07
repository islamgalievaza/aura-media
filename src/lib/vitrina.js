// Витрина рекламы — всё в одном месте: кампании в Instagram и Facebook (библиотека Meta, content/ads/)
// и ролики YouTube-каналов брендов и агентств (радар, content/radar/latest.json, обновляется каждые 2 часа).
// Список для стены — лёгкий (/vitrina.json); подробности кампании — /vitrina/c/<id>.json и страница /vitrina/<id>/.
import { WALL, PAGES, LEAD_OF, daysOn, headline, libUrl } from './ads.js';
import { slug } from './data.js';
import radar from '../../content/radar/latest.json';
import INDMAP from '../../content/meta/industries.json';
// отрасль бренда: из его роликов в базе (самая частая), иначе — справочник content/meta/industries.json
const vids = import.meta.glob('../../content/video/*.json', { eager: true, import: 'default' });
const IND = {}; { const cnt = {}; for (const v of Object.values(vids)) if (v.brand && v.industry && v.industry !== 'Другое') { const k = keyOf(v.brand); (cnt[k] ||= {})[v.industry] = (cnt[k][v.industry] || 0) + 1; }
  for (const [k, c] of Object.entries(cnt)) IND[k] = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
  for (const [b, i] of Object.entries(INDMAP)) if (b !== '_' && !IND[keyOf(b)]) IND[keyOf(b)] = i; }
export const industryOf = (brand) => (brand && IND[keyOf(brand)]) || null;
function keyOf(s) { return slug(s).replace(/-(uzbekistan|kazakhstan|kz|uz|kg|tj)$/g, ''); }
export const RADAR_UPDATED = radar.updated;
// карточки (склеенные копии) — для стены, поиска, страниц брендов; страницы — у каждой копии
export const CAMPAIGNS = WALL;
export const CAMPAIGN_PAGES = PAGES.map((c) => (LEAD_OF[c.id] === c.id ? WALL.find((x) => x.id === c.id) : { ...c, copies: 1, lead: LEAD_OF[c.id] }));
export const BY_ID = Object.fromEntries(CAMPAIGN_PAGES.map((c) => [c.id, c]));
const meta = WALL.map((c) => ({ src: 'meta', id: c.id, b: c.brand, co: c.country, f: c.format, po: c.poster, pr: c.preview, yt: c.yt || null,
  i: industryOf(c.brand), h: headline(c).slice(0, 110), d0: c.start, d: daysOn(c), a: c.active ? 1 : 0, v: c.versions, n: c.copies }));
const RADAR = radar.videos.filter((v) => (v.kind === 'brand' || v.kind === 'maker') && (v.views >= 1000 || v.slug));
const yt = RADAR.map((v) => ({ src: 'yt', id: 'y' + v.yt, b: v.brand || v.channel, ch: v.channel, co: v.country, f: 'video', i: industryOf(v.brand),
  po: `https://i.ytimg.com/vi/${v.yt}/hqdefault.jpg`, yt: v.yt, h: v.title, d0: v.published.slice(0, 10), views: v.views, delta: v.delta, slug: v.slug }));
// Instagram брендов (tools/ig_collect.py, официальный API Meta; файла может не быть — тогда раздела нет)
const IGF = Object.values(import.meta.glob('../../content/social/instagram.json', { eager: true, import: 'default' }))[0] || { posts: [] };
export const IG_UPDATED = IGF.updated || null;
const firstLine = (s) => (s || '').split('\n').map((x) => x.trim()).find(Boolean) || '';
const ig = IGF.posts.filter((p) => p.poster).map((p) => ({ src: 'ig', id: 'i' + p.id, b: p.brand, co: p.country, f: p.format, i: industryOf(p.brand),
  po: p.poster, h: firstLine(p.caption).slice(0, 110) || p.brand, body: (p.caption || "").slice(0, 600), d0: p.date.slice(0, 10), likes: p.likes ?? null, cm: p.comments || 0, url: p.url, u: p.username }));
// новые сверху; у Meta дата — запуск кампании, у YouTube и Instagram — публикация
export const VITRINA = [...meta, ...yt, ...ig].sort((a, b) => (a.d0 < b.d0 ? 1 : a.d0 > b.d0 ? -1 : 0));
export const INDUSTRIES = [...new Set(VITRINA.map((c) => c.i).filter(Boolean))].sort((a, b) => VITRINA.filter((c) => c.i === b).length - VITRINA.filter((c) => c.i === a).length);
export const COUNTS = { all: VITRINA.length, meta: meta.length, yt: yt.length, ig: ig.length };
// подробности одной кампании Meta (окно и страница)
export const full = (c) => ({ id: c.id, b: c.brand, co: c.country, f: c.format, po: c.poster, pr: c.preview, yt: c.yt || null, h: headline(c), body: c.body || '',
  d0: c.start, d: daysOn(c), a: c.active, v: c.versions, p: c.platforms || [], cta: c.cta, dom: c.link_domain, lib: libUrl(c), an: c.analysis || null,
  dur: c.duration || null, vs: c.video_src || null, vx: c.video_exp || null, n: c.copies || 1, lead: c.lead || null });
// бренд ↔ кампании: имя бренда в библиотеке Meta может отличаться («Kaspi.kz» и «Kaspi»), сравниваем по адресу
const key = keyOf;
const ADS_BY = {}; for (const c of WALL) (ADS_BY[key(c.brand)] ||= []).push(c);
const YT_BY = {}; for (const v of RADAR) if (v.brand) (YT_BY[key(v.brand)] ||= []).push(v);
export const adsOfBrand = (name) => ADS_BY[key(name)] || [];
export const ytOfBrand = (name) => YT_BY[key(name)] || [];
export const AD_BRANDS = [...new Set(WALL.map((c) => c.brand))];

// все бренды сайта: из материалов + те, у кого есть только реклама в Meta
const CACHE = new WeakMap();
export const allBrands = (BRANDS) => CACHE.get(BRANDS) || (CACHE.set(BRANDS, makeAll(BRANDS)), CACHE.get(BRANDS));
const makeAll = (BRANDS) => { const have = new Set(BRANDS.map((b) => b.slug)); return [...BRANDS, ...AD_BRANDS.filter((n) => !have.has(slug(n))).map((n) => ({ name: n, slug: slug(n), count: 0 }))]
  .map((b) => ({ ...b, ads: adsOfBrand(b.name).length })); };
