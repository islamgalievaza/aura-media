// Меню сайта: четыре понятные группы вместо длинной строки. Одни и те же группы в шапке и в подвале.
import { L } from './i18n.js';
const N = {
  ru: { news: 'Новости', all: 'Все новости и статьи', ads: 'Реклама', dir: 'Бренды и люди', tools: 'Для работы', video: 'База роликов', vitrina: 'Реклама в Instagram и Facebook', socseti: 'Соцсети брендов', calc: 'Калькулятор сметы', cal: 'Календарь 2027', razbor: 'Бесплатный разбор рекламы' },
  uz: { news: 'Yangiliklar', all: 'Barcha yangilik va maqolalar', ads: 'Reklama', dir: 'Brendlar', tools: 'Ish uchun', video: 'Roliklar bazasi', vitrina: 'Instagram va Facebook’dagi reklama', socseti: 'Brendlar ijtimoiy tarmoqlari', calc: 'Smeta kalkulyatori', razbor: 'Bepul reklama tahlili' },
  en: { news: 'News', all: 'All news and articles', ads: 'Ads', dir: 'Brands & people', tools: 'Tools', video: 'Commercials database', vitrina: 'Instagram & Facebook ads', socseti: 'Brands on social media', calc: 'Budget calculator', razbor: 'Free ad review' },
};
export function menu(lang, D, t) {
  const n = N[lang], R = D.RUBRICS;
  return [
    { t: n.news, links: [['/lenta/', n.all], ...['rynok', 'kampanii', 'digital', 'brending', 'festivali', 'industriya', 'mnenie'].map((k) => [`/${k}/`, R[k].title])] },
    { t: n.ads, links: [['/video/', n.video], ['/vitrina/', n.vitrina], ['/socseti/', n.socseti]] },
    { t: n.dir, links: [['/brendy/', t.brands], ['/lyudi/', t.people], ['/kto-snimaet/', t.makers]] },
    { t: n.tools, links: [...(lang === 'ru' ? [['/kalendar-2027/', n.cal]] : []), ['/kalkulyator/', n.calc], [lang === 'ru' ? '/ceny/' : '/stati/skolko-stoit-snyat-reklamnyj-rolik/', t.pricesLong], ['/gidy/', t.guides], ['/razbor/', n.razbor], ['/en/production-uzbekistan/', 'Production in Uzbekistan']] },
  ].map((g) => ({ ...g, links: g.links.map(([h, x]) => [L(lang, h), x]) }));
}
