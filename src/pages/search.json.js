import { ITEMS, url, tagOf } from '../lib/data.js';
export function GET() {
  return new Response(JSON.stringify(ITEMS.map((i) => ({ u: url(i), t: i.title, g: tagOf(i), s: [i.dek, i.brand, i.agency, i.production, i.director, ...(i.brands || [])].filter(Boolean).join(' ') }))));
}
