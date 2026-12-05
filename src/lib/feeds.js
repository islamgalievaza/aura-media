// Ленты сайта. Страница отдаёт первые PAGE материалов, остальное догружается кусками /f/<ключ>/<n>/ при прокрутке —
// так главная весит в разы меньше и открывается быстрее.
import { ITEMS, PEOPLE, RUBRICS, liveCountries, inCountry, rubOf, isPick, slug } from './data.js';
export const PAGE = 12;
export function homeParts(list = ITEMS) {
  const lead = list.find((i) => i.type === 'video' && /Гран-при/.test(i.awards || '')) || list.find((i) => i.img) || list[0];
  const col = list.find((i) => i.kind === 'opinion');
  const picks = list.filter((i) => i !== lead && i !== col && ((i.awards && /бронза|gold|золото/i.test(i.awards)) || /Гран-при|агентство года|Cannes|Spikes/i.test(i.title)));
  const top = [...(col ? [col] : []), ...picks].slice(0, 4);
  const rest = list.filter((i) => i !== lead && !top.includes(i));
  return { lead, top, rest, vids: list.filter((i) => i.type === 'video') };
}
export function allFeeds() {
  const F = {};
  const h = homeParts();
  F['home'] = { list: h.rest, videos: h.vids, carousels: true };
  F['home-pick'] = { list: h.rest.filter(isPick), carousels: false };
  for (const [k, R] of Object.entries(RUBRICS)) F['r-' + k] = { list: ITEMS.filter((i) => i.type !== 'video' && rubOf(i) === R.name), carousels: true };
  for (const [s, name] of liveCountries) { const l = ITEMS.filter(inCountry(name)); F['c-' + s] = { list: l, videos: l.filter((i) => i.type === 'video'), carousels: true }; }
  return F;
}
