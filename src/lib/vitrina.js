// Витрина рекламы — всё в одном месте: кампании в Instagram и Facebook (библиотека Meta, content/ads/)
// и ролики YouTube-каналов брендов и агентств (радар, content/radar/latest.json, обновляется каждые 2 часа).
import { WALL, daysOn, headline, libUrl } from './ads.js';
import radar from '../../content/radar/latest.json';
export const RADAR_UPDATED = radar.updated;
const meta = WALL.map((c) => ({ src: 'meta', id: c.id, b: c.brand, co: c.country, f: c.format, po: c.poster, pr: c.preview, yt: c.yt || null,
  h: headline(c), body: c.body || '', d0: c.start, d: daysOn(c), a: c.active, v: c.versions, p: c.platforms || [], cta: c.cta, dom: c.link_domain,
  lib: libUrl(c), an: c.analysis || null, dur: c.duration || null, vs: c.video_src || null, vx: c.video_exp || null }));
const yt = radar.videos.filter((v) => (v.kind === 'brand' || v.kind === 'maker') && (v.views >= 1000 || v.slug)).map((v) => ({ src: 'yt', id: 'y' + v.yt, b: v.brand || v.channel, ch: v.channel, co: v.country, f: 'video',
  po: `https://i.ytimg.com/vi/${v.yt}/hqdefault.jpg`, yt: v.yt, h: v.title, d0: v.published.slice(0, 10), views: v.views, delta: v.delta, slug: v.slug, maker: v.kind === 'maker' }));
// новые сверху; у Meta дата — запуск кампании, у YouTube — публикация
export const VITRINA = [...meta, ...yt].sort((a, b) => (a.d0 < b.d0 ? 1 : a.d0 > b.d0 ? -1 : 0));
export const COUNTS = { all: VITRINA.length, meta: meta.length, yt: yt.length };
