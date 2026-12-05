// Язык и база для текущей страницы: const { D, t, lang } = ctx(Astro)
import { DB } from './data.js'; import { langOf } from './i18n.js';
export const ctx = (Astro) => { const lang = langOf(Astro.url.pathname); const D = DB[lang]; return { lang, D, t: D.t }; };
