// Ленты сайта. Страница отдаёт первые PAGE материалов, остальное догружается кусками /f/<ключ>/<n>/ (на других языках /uz/f/…, /en/f/…)
// при прокрутке — так главная весит в разы меньше и открывается быстрее.
import { DB, inCountry, rubOf, isPick } from './data.js';
export const PAGE = 12;
const ru = (i, k) => i[k + '_ru'] || i[k] || '';
export function homeParts(list) {
  const lead = list.find((i) => i.type === 'video' && /Гран-при/.test(i.awards || '')) || list.find((i) => i.img) || list[0];
  const col = list.find((i) => i.kind === 'opinion');
  const picks = list.filter((i) => i !== lead && i !== col && ((i.awards && /бронза|gold|золото/i.test(i.awards)) || /Гран-при|агентство года|Cannes|Spikes/i.test(ru(i, 'title'))));
  const top = [...(col ? [col] : []), ...picks].slice(0, 4);
  const rest = list.filter((i) => i !== lead && !top.includes(i));
  return { lead, top, rest, vids: list.filter((i) => i.type === 'video') };
}
export function allFeeds(lang = 'ru') {
  const D = DB[lang]; const F = {};
  const h = homeParts(D.ITEMS);
  // «Вся лента» (/lenta/): все материалы подряд
  F['all'] = { list: D.ITEMS, videos: h.vids, carousels: true };
  F['all-pick'] = { list: D.ITEMS.filter(isPick), carousels: false };
  for (const [k, R] of Object.entries(D.RUBRICS)) F['r-' + k] = { list: D.ITEMS.filter((i) => i.type !== 'video' && rubOf(i) === R.name), carousels: true };
  for (const [s, name] of D.liveCountries) { const l = D.ITEMS.filter(inCountry(name)); F['c-' + s] = { list: l, videos: l.filter((i) => i.type === 'video'), carousels: true }; }
  return F;
}
