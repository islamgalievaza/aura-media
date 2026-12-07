import { allBrands } from './vitrina.js';
// Списки адресов для страниц с параметрами — одни и те же для трёх языков (src/pages, src/pages/uz, src/pages/en).
import { DB, inCountry } from './data.js'; import { allFeeds, PAGE } from './feeds.js';
export const routes = {
  rubric: (l) => Object.keys(DB[l].RUBRICS).map((rubric) => ({ params: { rubric } })),
  country: (l) => DB[l].liveCountries.map(([country, name]) => ({ params: { country }, props: { name } })),
  brand: (l) => allBrands(DB[l].BRANDS).map((b) => ({ params: { slug: b.slug }, props: { b } })),
  maker: (l) => DB[l].MAKERS.map((x) => ({ params: { slug: x.slug }, props: { x } })),
  person: (l) => DB[l].PEOPLE.map((p) => ({ params: { slug: p.slug }, props: { p } })),
  news: (l) => DB[l].ITEMS.filter((i) => i.type === 'news').map((i) => ({ params: { slug: i.id }, props: { i } })),
  article: (l) => DB[l].ITEMS.filter((i) => i.type === 'article').map((i) => ({ params: { slug: i.id }, props: { i } })),
  video: (l) => DB[l].ITEMS.filter((i) => i.type === 'video').map((i) => ({ params: { slug: i.id.replace(/^video-/, '') }, props: { i } })),
  feed: (l) => { const out = []; for (const [feed, f] of Object.entries(allFeeds(l))) for (let p = 2; p <= Math.ceil(f.list.length / PAGE); p++) out.push({ params: { feed, page: String(p) }, props: { f, p } }); return out; },
};
// на каких языках есть материал (для переключателя языка и hreflang)
export const langsOf = (id, kind = 'items') => Object.keys(DB).filter((l) => kind === 'people' ? DB[l].PEOPLE.some((p) => p.id === id) : DB[l].BY[id]);
export const langsBrand = (slug) => Object.keys(DB).filter((l) => allBrands(DB[l].BRANDS).some((b) => b.slug === slug));
export const langsMaker = (slug) => Object.keys(DB).filter((l) => DB[l].MAKERS.some((b) => b.slug === slug));
export { inCountry };
import { AUTHORS } from './data.js';
export const authorRoutes = () => Object.entries(AUTHORS).map(([ru, a]) => ({ params: { slug: a.slug }, props: { ru } }));
