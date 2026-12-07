// Данные Aura Media собираются из папки content/: один файл = один материал.
//   content/video/<slug>.json, content/novosti/<id>.json, content/stati/<id>.md,
//   content/lyudi/<slug>.json, content/agentstva/<slug>.json, content/production.json
// Переводы: content/i18n/<uz|en>/… — материал без перевода показывается только на русской версии.
// Как добавлять — см. CLAUDE.md в корне проекта.
import { T, w, L, fdateL, RUB_TEXT } from './i18n.js';
const file = (p) => p.split('/').pop().replace(/\.(json|md)$/, '');
const VIDEOS = Object.entries(import.meta.glob('/content/video/*.json', { eager: true })).map(([p, m]) => ({ ...m.default, f: file(p), id: 'video-' + file(p), type: 'video', rubric: 'Видео' }));
const NEWS = Object.entries(import.meta.glob('/content/novosti/*.json', { eager: true })).map(([p, m]) => ({ ...m.default, f: file(p), id: file(p), type: 'news' }));
const ARTICLES = await Promise.all(Object.entries(import.meta.glob('/content/stati/*.md', { eager: true })).map(async ([p, m]) => ({ ...m.frontmatter, f: file(p), id: file(p), type: 'article', body: await m.compiledContent() })));
const PEOPLE_RAW = Object.entries(import.meta.glob('/content/lyudi/*.json', { eager: true })).map(([p, m]) => ({ ...m.default, f: file(p), id: 'people-' + file(p) }));
const AGENCIES_RAW = Object.entries(import.meta.glob('/content/agentstva/*.json', { eager: true })).map(([p, m]) => ({ ...m.default, f: file(p), id: 'agency-' + file(p) }));
import PRODUCTION_RAW from '../../content/production.json';

// переводы
const TRJ = {};
for (const [p, m] of Object.entries(import.meta.glob('/content/i18n/*/*.json', { eager: true }))) { const [, , , lang, name] = p.split('/'); (TRJ[lang] ||= {})[name.replace('.json', '')] = m.default; }
const TRMD = {};
for (const [p, m] of Object.entries(import.meta.glob('/content/i18n/*/stati/*.md', { eager: true }))) { const lang = p.split('/')[3]; (TRMD[lang] ||= {})[file(p)] = m; }
for (const lang of Object.keys(TRMD)) for (const k of Object.keys(TRMD[lang])) { const m = TRMD[lang][k]; TRMD[lang][k] = { ...m.frontmatter, body: await m.compiledContent() }; }
const tr = (lang, kind, f) => (lang === 'ru' ? {} : TRJ[lang]?.[kind]?.[f] || null);

export const SITE_NAME = 'Aura Media';
// авторы колонок и аналитики: имя в статье (по-русски) → страница автора и написание на других языках
export const AUTHORS = {
  'Диёра Камилова': { slug: 'diyora-kamilova', uz: 'Diyora Kamilova', en: 'Diyora Kamilova', role: 'CEO/CMO Aura Agency' },
  'Азамат Исламгалиев': { slug: 'azamat-islamgaliev', uz: 'Azamat Islamgaliyev', en: 'Azamat Islamgaliev', role: 'CMO Aura Media' },
};
export const TG = 'https://t.me/auramedia_asia';
export const TG_INBOX = 'https://t.me/auramedia_asia?direct';
export const AGENCY = 'https://theaura-agency.uz';

const TR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya' };
export const slug = (s) => [...String(s).toLowerCase()].map((c) => TR[c] ?? c).join('').normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const short = (s) => (s || '').split('(')[0].trim();
export const host = (u) => { try { return new URL(u).hostname.replace('www.', ''); } catch { return u; } };
export const COV = ['c-blue', 'c-cream', 'c-panel', 'c-rose', 'c-sand'];
export const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
export const splitNames = (s) => s.split(/;|,(?![^()]*\))/).map((n) => n.replace(/\(.*?\)/g, '').replace(/^BTL — /, '').replace(/^@/, '').trim()).filter((n) => n.length > 1);
export const COUNTRIES = { uzbekistan: 'Узбекистан', kazakhstan: 'Казахстан', kyrgyzstan: 'Кыргызстан', tajikistan: 'Таджикистан', turkmenistan: 'Туркменистан' };
const RUB_NAMES = { kampanii: 'Кампании', brending: 'Брендинг', digital: 'Digital', rynok: 'Рынок', festivali: 'Фестивали', industriya: 'Индустрия', mnenie: 'Мнение' };
export const rubOf = (i) => (i.rubric === 'Продакшен' || i.rubric === 'Медиа' ? 'Гиды' : i.rubric);
export const rubSlug = (name) => Object.keys(RUB_NAMES).find((k) => RUB_NAMES[k] === name);
export const isPick = (i) => i.type === 'article' || !!i.awards || /Гран-при|золото|агентство года/i.test((i.title_ru || i.title) + ' ' + (i.dek_ru || i.dek));
export const inCountry = (c) => (i) => i.country === c || i.country === 'Центральная Азия';

// Вся база на одном языке. Внутренние поля (страна, рубрика, отрасль) остаются русскими — по ним фильтруем;
// на экран они выводятся через w(lang, …).
function build(lang) {
  const t = T[lang];
  const keep = (i) => ({ ...i, title_ru: i.title, dek_ru: i.dek });
  const videos = VIDEOS.map((v) => { const x = tr(lang, 'video', v.f); return x && { ...keep(v), ...x }; }).filter(Boolean);
  const news = NEWS.map((n) => { const x = tr(lang, 'novosti', n.f); return x && { ...keep(n), ...x }; }).filter(Boolean);
  const arts = ARTICLES.map((a) => { const x = lang === 'ru' ? {} : TRMD[lang]?.[a.f]; return x && { ...keep(a), ...x, author: a.author && lang !== 'ru' ? (AUTHORS[a.author]?.[lang] || a.author) : a.author, author_ru: a.author }; }).filter(Boolean);
  const ITEMS = [...videos, ...news, ...arts].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const PEOPLE = PEOPLE_RAW.map((p) => { const x = tr(lang, 'lyudi', p.f); return x && { ...p, ...x, brand_ru: p.brand, slug: p.f }; }).filter(Boolean);
  const AGENCIES = AGENCIES_RAW.map((a) => { const x = tr(lang, 'agentstva', a.f); return x && { ...a, ...x }; }).filter(Boolean);
  const RUBRICS = Object.fromEntries(Object.entries(RUB_NAMES).map(([k, name]) => [k, { name, title: w(lang, name), desc: RUB_TEXT[lang][k] }]));
  const liveCountries = Object.entries(COUNTRIES).filter(([, n]) => ITEMS.some((i) => i.country === n));

  const url = (i) => L(lang, i.type === 'video' ? `/video/${i.id.replace(/^video-/, '')}/` : i.type === 'article' ? `/stati/${i.id}/` : `/novosti/${i.id}/`);
  const BY = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  const HASH = { kalkulyator: '/kalkulyator/', video: '/video/', lenta: '/', gidy: '/gidy/', brendy: '/brendy/' };
  const fixLinks = (html) => html.replace(/href="#([a-z0-9-]+)"/g, (m, h) => `href="${HASH[h] ? L(lang, HASH[h]) : BY[h] ? url(BY[h]) : L(lang, '/')}"`);
  const fdate = (d) => fdateL(lang, d);
  const fdx = (d) => fdateL(lang, d, true); // точная дата (для кампаний витрины: 1-е число тоже с днём)
  const tagOf = (i) => (i.type === 'video' ? t.video + ' · ' + w(lang, i.industry || '') : w(lang, rubOf(i)));

  const canon = {};
  const cb = (b) => { const s = slug(b); return (canon[s] ||= b); };
  const brandsOf = (i) => (i.type === 'video' ? [i.brand] : i.brands || []).map((b) => (b || '').trim()).filter(Boolean);
  const brandCount = {};
  for (const i of ITEMS) for (const b of brandsOf(i)) { const c = cb(b); brandCount[c] = (brandCount[c] || 0) + 1; }
  const brandItems = (b) => { const s = slug(b); return ITEMS.filter((i) => brandsOf(i).some((x) => slug(x) === s)); };
  const BRANDS = Object.keys(brandCount).map((name) => ({ name, slug: slug(name), count: brandCount[name] }));
  const topBrands = (list = ITEMS, n = 10) => { const c = {}; for (const i of list) for (const b of brandsOf(i)) { const k = cb(b); c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n); };

  const makers = {};
  for (const i of ITEMS.filter((x) => x.type === 'video'))
    for (const [k, role] of [['agency', 'Агентство'], ['production', 'Продакшен'], ['director', 'Режиссёр']]) {
      if (!i[k]) continue;
      for (const n of splitNames(i[k])) { const m = (makers[n] ||= { roles: new Set(), items: [] }); m.roles.add(role); if (!m.items.includes(i.id)) m.items.push(i.id); }
    }
  const agencyInfo = (n) => AGENCIES.find((a) => { const an = short(a.name).toLowerCase(), nl = n.toLowerCase(); return an === nl || nl.startsWith(an) || an.startsWith(nl); });
  const MAKERS = [...new Set([...Object.keys(makers), ...AGENCIES.map((a) => short(a.name))])]
    .map((name) => ({ name, slug: slug(name), m: makers[name], info: agencyInfo(name) }))
    .filter((x, k, arr) => arr.findIndex((y) => y.slug === x.slug) === k)
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const roles = (x) => (x.m ? [...x.m.roles].map((r) => w(lang, r)).join(', ') : x.info?.type || '');

  const related = (i, n = 4) => {
    const bs = i.type === 'video' ? [i.brand] : i.brands || [];
    const same = ITEMS.filter((x) => x !== i && bs.some((b) => x.brand === b || (x.brands || []).includes(b)));
    const more = ITEMS.filter((x) => x !== i && !same.includes(x) && (i.type === 'video' ? x.industry === i.industry : rubOf(x) === rubOf(i)));
    return [...same, ...more].slice(0, n);
  };
  const byAuthor = (ru) => ITEMS.filter((i) => i.author_ru === ru);
  return { lang, t, byAuthor, fdx, L: (p) => L(lang, p), w: (s) => w(lang, s), ITEMS, PEOPLE, AGENCIES, PRODUCTION: PRODUCTION_RAW, RUBRICS, liveCountries, url, BY, fixLinks, fdate, tagOf, BRANDS, brandItems, topBrands, brandCount, makers, MAKERS, agencyInfo, roles, related };
}

export const DB = { ru: build('ru'), uz: build('uz'), en: build('en') };

// для старого кода — русская база
export const { ITEMS, PEOPLE, AGENCIES, PRODUCTION, RUBRICS, liveCountries, url, BY, fixLinks, fdate, tagOf, BRANDS, brandItems, topBrands, brandCount, makers, MAKERS, agencyInfo, related } = DB.ru;
