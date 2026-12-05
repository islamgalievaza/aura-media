import { DB } from './data.js';
export function searchJson(lang) {
  const D = DB[lang];
  return new Response(JSON.stringify(D.ITEMS.map((i) => ({ u: D.url(i), t: i.title, g: D.tagOf(i), s: [i.dek, i.brand, i.agency, i.production, i.director, ...(i.brands || [])].filter(Boolean).join(' ') }))));
}
