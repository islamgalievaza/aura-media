// Витрина рекламы — всё в одном месте: кампании в Instagram и Facebook (библиотека Meta, content/ads/)
// и ролики YouTube-каналов брендов и агентств (радар, content/radar/latest.json, обновляется каждые 2 часа).
// Список для стены — лёгкий (/vitrina.json); подробности кампании — /vitrina/c/<id>.json и страница /vitrina/<id>/.
import { WALL, daysOn, headline, libUrl } from './ads.js';
import { slug } from './data.js';
import radar from '../../content/radar/latest.json';
export const RADAR_UPDATED = radar.updated;
export const CAMPAIGNS = WALL;
export const BY_ID = Object.fromEntries(WALL.map((c) => [c.id, c]));
const meta = WALL.map((c) => ({ src: 'meta', id: c.id, b: c.brand, co: c.country, f: c.format, po: c.poster, pr: c.preview, yt: c.yt || null,
  h: headline(c).slice(0, 110), d0: c.start, d: daysOn(c), a: c.active ? 1 : 0, v: c.versions }));
const RADAR = radar.videos.filter((v) => (v.kind === 'brand' || v.kind === 'maker') && (v.views >= 1000 || v.slug));
const yt = RADAR.map((v) => ({ src: 'yt', id: 'y' + v.yt, b: v.brand || v.channel, ch: v.channel, co: v.country, f: 'video',
  po: `https://i.ytimg.com/vi/${v.yt}/hqdefault.jpg`, yt: v.yt, h: v.title, d0: v.published.slice(0, 10), views: v.views, delta: v.delta, slug: v.slug }));
// новые сверху; у Meta дата — запуск кампании, у YouTube — публикация
export const VITRINA = [...meta, ...yt].sort((a, b) => (a.d0 < b.d0 ? 1 : a.d0 > b.d0 ? -1 : 0));
export const COUNTS = { all: VITRINA.length, meta: meta.length, yt: yt.length };
// подробности одной кампании Meta (окно и страница)
export const full = (c) => ({ id: c.id, b: c.brand, co: c.country, f: c.format, po: c.poster, pr: c.preview, yt: c.yt || null, h: headline(c), body: c.body || '',
  d0: c.start, d: daysOn(c), a: c.active, v: c.versions, p: c.platforms || [], cta: c.cta, dom: c.link_domain, lib: libUrl(c), an: c.analysis || null,
  dur: c.duration || null, vs: c.video_src || null, vx: c.video_exp || null });
// бренд ↔ кампании: имя бренда в библиотеке Meta может отличаться («Kaspi.kz» и «Kaspi»), сравниваем по адресу
const key = (s) => slug(s).replace(/-(uzbekistan|kazakhstan|kz|uz|kg|tj)$/g, '');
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
