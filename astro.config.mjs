// Aura Media: статический сайт. Каждая страница собирается в готовый HTML со своим адресом.
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';

// дата материала → lastmod в карте сайта (поисковики чаще переобходят свежее)
const LASTMOD = {};
for (const [dir, prefix] of [['video', '/video/'], ['novosti', '/novosti/'], ['stati', '/stati/']]) {
  const base = new URL(`./content/${dir}/`, import.meta.url);
  for (const f of fs.readdirSync(base)) {
    const txt = fs.readFileSync(new URL(f, base), 'utf8');
    const date = (txt.match(/"?date"?:\s*"(\d{4}-\d{2}-\d{2})"/) || [])[1];
    if (date) LASTMOD[prefix + f.replace(/\.(json|md)$/, '') + '/'] = date;
  }
}
// самая свежая дата материала — для главной и лент; у остальных страниц дату не выдумываем: ложный lastmod Google перестаёт учитывать
const FRESH = Object.values(LASTMOD).filter((d) => d <= new Date().toISOString().slice(0, 10)).sort().at(-1);
const FEEDS = ['/', '/lenta/', '/video/', '/kampanii/', '/brending/', '/digital/', '/rynok/', '/industriya/'];

export default defineConfig({
  site: 'https://auramedia.uz',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  redirects: {
    '/ceny/': '/stati/skolko-stoit-snyat-reklamnyj-rolik/',
    // радар и реклама в соцсетях объединены в «Витрину рекламы» (06.12.2026)
    '/radar/': '/socseti/', '/uz/radar/': '/uz/socseti/', '/en/radar/': '/en/socseti/', // радар YouTube = соцсети брендов (с 07.12.2026)
    '/reklama-v-socsetyah/': '/vitrina/', '/uz/reklama-v-socsetyah/': '/uz/vitrina/', '/en/reklama-v-socsetyah/': '/en/vitrina/',
  },
  integrations: [
    sitemap({
      // три языка: русская версия без приставки, узбекская /uz/, английская /en/ — в карте сайта связаны через hreflang
      i18n: { defaultLocale: 'ru', locales: { ru: 'ru', uz: 'uz', en: 'en' } },
      filter: (page) => !page.includes('/404') && !page.includes('/poisk/') && !page.includes('/f/'),
      serialize: (item) => {
        const p = new URL(item.url).pathname;
        const d = LASTMOD[p.replace(/^\/(uz|en)(?=\/)/, '')];
        const lm = d || (FEEDS.includes(p.replace(/^\/(uz|en)(?=\/)/, '')) ? FRESH : null);
        if (lm) item.lastmod = lm; else delete item.lastmod;
        item.changefreq = d ? 'monthly' : 'daily';
        item.priority = ['/', '/uz/', '/en/'].includes(p) ? 1 : d ? 0.7 : 0.8;
        return item;
      },
    }),
  ],
});
