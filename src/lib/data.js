// Данные Aura Media собираются из папки content/: один файл = один материал.
//   content/video/<slug>.json, content/novosti/<id>.json, content/stati/<id>.md,
//   content/lyudi/<slug>.json, content/agentstva/<slug>.json, content/production.json
// Как добавлять — см. CLAUDE.md в корне проекта.
const file = (p) => p.split('/').pop().replace(/\.(json|md)$/, '');
const VIDEOS = Object.entries(import.meta.glob('/content/video/*.json', { eager: true })).map(([p, m]) => ({ ...m.default, id: 'video-' + file(p), type: 'video', rubric: 'Видео' }));
const NEWS = Object.entries(import.meta.glob('/content/novosti/*.json', { eager: true })).map(([p, m]) => ({ ...m.default, id: file(p), type: 'news' }));
const ARTICLES = await Promise.all(Object.entries(import.meta.glob('/content/stati/*.md', { eager: true })).map(async ([p, m]) => ({ ...m.frontmatter, id: file(p), type: 'article', body: await m.compiledContent() })));
const PEOPLE_RAW = Object.entries(import.meta.glob('/content/lyudi/*.json', { eager: true })).map(([p, m]) => ({ ...m.default, id: 'people-' + file(p) }));
const AGENCIES_RAW = Object.entries(import.meta.glob('/content/agentstva/*.json', { eager: true })).map(([p, m]) => ({ ...m.default, id: 'agency-' + file(p) }));
import PRODUCTION_RAW from '../../content/production.json';
const raw = { items: [...VIDEOS, ...NEWS, ...ARTICLES].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)), people: PEOPLE_RAW, agencies: AGENCIES_RAW, production: PRODUCTION_RAW };

export const SITE_NAME = 'Aura Media';
export const TG = 'https://t.me/auramedia_asia';
export const TG_INBOX = 'https://t.me/auramedia_asia?direct';
export const AGENCY = 'https://theaura-agency.uz';

const TR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya' };
export const slug = (s) => [...String(s).toLowerCase()].map((c) => TR[c] ?? c).join('').normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const ITEMS = raw.items;
export const PEOPLE = raw.people.map((p) => ({ ...p, slug: p.id.replace(/^people-/, '') }));
export const AGENCIES = raw.agencies;
export const PRODUCTION = raw.production;

export const RUBRICS = {
  kampanii: { name: 'Кампании', desc: 'Запуски, большие кампании и спецпроекты брендов Центральной Азии.' },
  brending: { name: 'Брендинг', desc: 'Ребрендинги, айдентика и бренд-стратегии.' },
  digital: { name: 'Digital', desc: 'Финтех, Telegram, онлайн-реклама и платформы.' },
  rynok: { name: 'Рынок', desc: 'Деньги, сделки, исследования и законы рекламного рынка.' },
  festivali: { name: 'Фестивали', desc: 'Jolbors, TAF, Cannes Lions, Spikes Asia: кто и за что получил награды.' },
  industriya: { name: 'Индустрия', desc: 'Агентства, продакшены и люди, которые делают рекламу.' },
  mnenie: { name: 'Мнение', desc: 'Колонки о рекламе и брендах Центральной Азии.' },
};
export const COUNTRIES = { uzbekistan: 'Узбекистан', kazakhstan: 'Казахстан', kyrgyzstan: 'Кыргызстан', tajikistan: 'Таджикистан', turkmenistan: 'Туркменистан' };
export const liveCountries = Object.entries(COUNTRIES).filter(([, n]) => ITEMS.some((i) => i.country === n));

export const rubOf = (i) => (i.rubric === 'Продакшен' || i.rubric === 'Медиа' ? 'Гиды' : i.rubric);
export const rubSlug = (name) => Object.keys(RUBRICS).find((k) => RUBRICS[k].name === name);

// адрес материала
export function url(i) {
  if (i.type === 'video') return `/video/${i.id.replace(/^video-/, '')}/`;
  if (i.type === 'article') return `/stati/${i.id}/`;
  return `/novosti/${i.id}/`;
}
export const BY = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

// старые ссылки вида #kalkulyator внутри текстов статей → настоящие адреса
const HASH = { kalkulyator: '/kalkulyator/', video: '/video/', lenta: '/', gidy: '/gidy/', brendy: '/brendy/' };
export const fixLinks = (html) => html.replace(/href="#([a-z0-9-]+)"/g, (m, h) => `href="${HASH[h] || (BY[h] ? url(BY[h]) : '/')}"`);

const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
export const fdate = (d) => { const [y, m, dd] = d.split('-').map(Number); return (dd > 1 ? dd + ' ' : '') + (m ? MONTHS[m - 1] + ' ' : '') + y; };
export const short = (s) => (s || '').split('(')[0].trim();
export const tagOf = (i) => (i.type === 'video' ? 'Видео · ' + (i.industry || '') : rubOf(i));
export const inCountry = (c) => (i) => i.country === c || i.country === 'Центральная Азия';

// бренды (EVOS и Evos — один бренд: сравниваем по адресу)
const canon = {};
const cb = (b) => { const s = slug(b); return (canon[s] ||= b); };
const brandsOf = (i) => (i.type === 'video' ? [i.brand] : i.brands || []).map((b) => (b || '').trim()).filter(Boolean);
export const brandCount = {};
for (const i of ITEMS) for (const b of brandsOf(i)) { const c = cb(b); brandCount[c] = (brandCount[c] || 0) + 1; }
export const brandItems = (b) => { const s = slug(b); return ITEMS.filter((i) => brandsOf(i).some((x) => slug(x) === s)); };
export const BRANDS = Object.keys(brandCount).map((name) => ({ name, slug: slug(name), count: brandCount[name] }));
export const topBrands = (list = ITEMS, n = 10) => { const c = {}; for (const i of list) for (const b of brandsOf(i)) { const k = cb(b); c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n); };

// создатели из титров (агентства, продакшены, режиссёры) — справочник по алфавиту, без рейтингов
export const splitNames = (s) => s.split(/;|,(?![^()]*\))/).map((n) => n.replace(/\(.*?\)/g, '').replace(/^BTL — /, '').replace(/^@/, '').trim()).filter((n) => n.length > 1);
export const makers = {};
for (const i of ITEMS.filter((x) => x.type === 'video'))
  for (const [k, role] of [['agency', 'Агентство'], ['production', 'Продакшен'], ['director', 'Режиссёр']]) {
    if (!i[k]) continue;
    for (const n of splitNames(i[k])) { const m = (makers[n] ||= { roles: new Set(), items: [] }); m.roles.add(role); if (!m.items.includes(i.id)) m.items.push(i.id); }
  }
export const agencyInfo = (n) => AGENCIES.find((a) => { const an = short(a.name).toLowerCase(), nl = n.toLowerCase(); return an === nl || nl.startsWith(an) || an.startsWith(nl); });
export const MAKERS = [...new Set([...Object.keys(makers), ...AGENCIES.map((a) => short(a.name))])]
  .map((name) => ({ name, slug: slug(name), m: makers[name], info: agencyInfo(name) }))
  .filter((x, k, arr) => arr.findIndex((y) => y.slug === x.slug) === k)
  .sort((a, b) => a.name.localeCompare(b.name, 'ru'));

export function related(i, n = 4) {
  const bs = i.type === 'video' ? [i.brand] : i.brands || [];
  const same = ITEMS.filter((x) => x !== i && bs.some((b) => x.brand === b || (x.brands || []).includes(b)));
  const more = ITEMS.filter((x) => x !== i && !same.includes(x) && (i.type === 'video' ? x.industry === i.industry : rubOf(x) === rubOf(i)));
  return [...same, ...more].slice(0, n);
}
export const host = (u) => { try { return new URL(u).hostname.replace('www.', ''); } catch { return u; } };
export const COV = ['c-blue', 'c-cream', 'c-panel', 'c-rose', 'c-sand'];
export const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
export const isPick = (i) => i.type === 'article' || !!i.awards || /Гран-при|золото|агентство года/i.test(i.title + ' ' + i.dek);
