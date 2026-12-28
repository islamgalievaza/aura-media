// Ленты сайта. Страница отдаёт первые PAGE материалов, остальное догружается кусками /f/<ключ>/<n>/ (на других языках /uz/f/…, /en/f/…)
// при прокрутке — так главная весит в разы меньше и открывается быстрее.
import { DB, inCountry, rubOf, isPick } from './data.js';
export const PAGE = 12;
const ru = (i, k) => i[k + '_ru'] || i[k] || '';
const text = (l) => l.filter((i) => i.type !== 'video');
// главная: ролики и подборки «Реклама недели» сюда не попадают — у них свои разделы
export function homeParts(list) {
  const T = text(list); const isWeek = (i) => /^Реклама недели/.test(ru(i, 'title'));
  const deep = T.filter((i) => i.type === 'article' && !isWeek(i) && (i.image || i.img || i.cover)).filter((i) => ['guide', 'opinion'].includes(i.kind));
  const lead = deep[0] || T[0]; const analysis = deep.filter((i) => i !== lead).slice(0, 4);
  const news = T.filter((i) => i.type === 'news'); const brief = news.slice(0, 6);
  const topic = (k) => news.filter((i) => !brief.includes(i) && rubOf(i) === k).slice(0, 4);
  return { lead, analysis, brief, topics: [['rynok', topic('Рынок')], ['kampanii', topic('Кампании')], ['digital', topic('Digital')]].filter(([, l]) => l.length) };
}
export function allFeeds(lang = 'ru') {
  const D = DB[lang]; const F = {};
  // /lenta/: новости и статьи подряд, ролики живут в /video/
  F['all'] = { list: text(D.ITEMS), carousels: false };
  F['all-pick'] = { list: text(D.ITEMS).filter(isPick), carousels: false };
  for (const [k, R] of Object.entries(D.RUBRICS)) F['r-' + k] = { list: D.ITEMS.filter((i) => i.type !== 'video' && rubOf(i) === R.name), carousels: false };
  for (const [s, name] of D.liveCountries) { F['c-' + s] = { list: text(D.ITEMS).filter(inCountry(name)), carousels: false }; }
  return F;
}
