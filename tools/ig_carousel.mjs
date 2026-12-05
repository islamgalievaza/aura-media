// Карусель для Instagram Aura Media: 1080×1350, стиль сайта Aura Agency.
// Запуск: node tools/ig_carousel.mjs <карусель.json>
// JSON: { "out": "папка", "slides": [
//   {"type":"cover","image":"кадр.jpg","kicker":"Ролик дня","title":"…","sub":"…"},
//   {"type":"text","kicker":"Идея","title":"…","text":"…"},
//   {"type":"facts","kicker":"Результат","items":[["Гран-при","TAF!26"],…]},
//   {"type":"credits","kicker":"Кто сделал","rows":[["Бренд","Texnomart"],…]},
//   {"type":"cta","title":"…","text":"…"} ] }
// Пути к картинкам — относительно JSON.
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = (f) => fs.readFileSync(path.join(root, 'node_modules/@fontsource/inter-tight/files', f));
const fonts = [400, 500, 600, 700].flatMap((w) => [
  { name: 'ITL', weight: w, data: F(`inter-tight-latin-${w}-normal.woff`) },
  { name: 'ITC', weight: w, data: F(`inter-tight-cyrillic-${w}-normal.woff`) },
]);
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const base = path.dirname(path.resolve(process.argv[2]));
const out = path.resolve(base, spec.out);
fs.mkdirSync(out, { recursive: true });

const [W, H] = spec.size || [1080, 1350]; const PAD = Math.round(W * 0.066);
const C = { ink: '#111418', ink2: '#3a4150', muted: 'rgba(17,20,24,0.55)', bg: '#f4f7fb', card: '#ffffff', brand: '#004aad', cream: '#f5efe2', panel: '#12151b', line: 'rgba(17,20,24,0.12)' };
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.length === 1 ? children[0] : children } });
const img64 = (p) => `data:image/${p.endsWith('.png') ? 'png' : 'jpeg'};base64,${fs.readFileSync(p).toString('base64')}`;
const LOGO_D = img64(path.join(root, 'public/img/aura-word-dark.png'));
const LOGO_L = img64(path.join(root, 'public/img/aura-word-light.png'));
const n = spec.slides.length;

const head = (k, dark) => h('div', { position: 'absolute', left: PAD, right: PAD, top: 56, justifyContent: 'space-between', alignItems: 'center' },
  h('div', { alignItems: 'flex-end', gap: 10 },
    { type: 'img', props: { src: dark ? LOGO_L : LOGO_D, width: 132, height: 33 } },
    h('div', { fontSize: 26, fontWeight: 500, color: dark ? '#fff' : C.ink, lineHeight: 1 }, 'media')),
  h('div', { fontSize: 24, fontWeight: 500, color: dark ? 'rgba(255,255,255,0.6)' : C.muted }, `${k + 1}/${n}`));
const foot = (dark) => h('div', { position: 'absolute', left: PAD, right: PAD, bottom: 52, justifyContent: 'space-between', fontSize: 24, fontWeight: 500, color: dark ? 'rgba(255,255,255,0.6)' : C.muted },
  h('div', {}, 'auramedia.uz'), h('div', {}, spec.handle || '@auramedia.asia'));
const kick = (t, dark) => h('div', { fontSize: 26, fontWeight: 600, letterSpacing: 3, textTransform: 'uppercase', color: dark ? '#8fb4ff' : C.brand }, t);

function slide(s, k) {
  // как у welovedaily: кадр на весь экран, маленький белый логотип, заголовок снизу, подпись «Агентство: …»
  if (s.type === 'wcover' || s.type === 'photo') {
    const full = { type: 'img', props: { src: img64(path.resolve(base, s.image)), width: W, height: H, style: { position: 'absolute', left: 0, top: 0, width: W, height: H, objectFit: 'cover', objectPosition: s.pos || 'center' } } };
    if (s.type === 'photo') return h('div', { width: W, height: H, position: 'relative', background: C.panel }, full);
    const T = Math.round(W * (H > W ? 0.067 : 0.05));
    return h('div', { width: W, height: H, position: 'relative', background: C.panel, color: '#fff', fontFamily: 'ITL, ITC' },
      full,
      h('div', { position: 'absolute', left: 0, top: Math.round(H * 0.42), width: W, height: Math.round(H * 0.58), backgroundImage: 'linear-gradient(180deg, rgba(10,12,16,0) 0%, rgba(10,12,16,0.78) 100%)' }),
      h('div', { position: 'absolute', left: 0, top: 0, width: W, height: Math.round(H * 0.16), backgroundImage: 'linear-gradient(180deg, rgba(10,12,16,0.35) 0%, rgba(10,12,16,0) 100%)' }),
      h('div', { position: 'absolute', left: PAD, top: Math.round(PAD * 0.75), alignItems: 'flex-end', gap: 8 },
        { type: 'img', props: { src: LOGO_L, width: Math.round(W * 0.11), height: Math.round(W * 0.0275) } },
        h('div', { fontSize: Math.round(W * 0.022), fontWeight: 500, lineHeight: 1 }, 'media')),
      h('div', { position: 'absolute', left: PAD, right: PAD, bottom: Math.round(PAD * 0.9), flexDirection: 'column', gap: Math.round(T * 0.3) },
        h('div', { fontSize: T, fontWeight: 600, lineHeight: 1.06, letterSpacing: -1 }, s.title),
        ...(s.sub ? [h('div', { fontSize: Math.round(T * 0.36), fontWeight: 500, color: 'rgba(255,255,255,0.82)' }, s.sub)] : [])));
  }
  if (s.type === 'cover') {
    return h('div', { width: W, height: H, position: 'relative', background: C.panel, color: '#fff', fontFamily: 'ITL, ITC' },
      { type: 'img', props: { src: img64(path.resolve(base, s.image)), width: W, height: 860, style: { position: 'absolute', left: 0, top: 0, width: W, height: 860, objectFit: 'cover' } } },
      h('div', { position: 'absolute', left: 0, top: 560, width: W, height: 300, backgroundImage: 'linear-gradient(180deg, rgba(18,21,27,0) 0%, rgba(18,21,27,1) 100%)' }),
      h('div', { position: 'absolute', left: 0, top: 0, width: W, height: 180, backgroundImage: 'linear-gradient(180deg, rgba(18,21,27,0.55) 0%, rgba(18,21,27,0) 100%)' }),
      head(k, true),
      h('div', { position: 'absolute', left: PAD, right: PAD, top: 840, flexDirection: 'column', gap: 22 },
        kick(s.kicker, true),
        h('div', { fontSize: 78, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2 }, s.title),
        ...(s.sub ? [h('div', { fontSize: 32, lineHeight: 1.35, color: 'rgba(255,255,255,0.78)' }, s.sub)] : [])),
      foot(true));
  }
  if (s.type === 'cta') {
    return h('div', { width: W, height: H, position: 'relative', background: C.brand, color: '#fff', fontFamily: 'ITL, ITC' },
      head(k, true),
      h('div', { position: 'absolute', left: PAD, right: PAD, top: 360, flexDirection: 'column', gap: 30 },
        h('div', { fontSize: 84, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2 }, s.title),
        h('div', { fontSize: 36, lineHeight: 1.4, color: 'rgba(255,255,255,0.85)' }, s.text),
        h('div', { marginTop: 20, alignSelf: 'flex-start', background: '#fff', color: C.ink, borderRadius: 18, padding: '20px 30px', fontSize: 32, fontWeight: 600 }, s.button || 'Ссылка в шапке профиля')),
      foot(true));
  }
  const body = s.type === 'text'
    ? [h('div', { fontSize: 66, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1.5 }, s.title), h('div', { fontSize: 38, lineHeight: 1.45, color: C.ink2 }, s.text)]
    : s.type === 'facts'
      ? [h('div', { flexDirection: 'column', gap: 22 }, ...s.items.map(([v, t]) => h('div', { flexDirection: 'column', background: C.card, borderRadius: 28, padding: '30px 36px', gap: 6 },
          h('div', { fontSize: 64, fontWeight: 700, color: C.brand, letterSpacing: -1.5, lineHeight: 1.05 }, v), h('div', { fontSize: 32, color: C.ink2, lineHeight: 1.35 }, t))))]
      : [h('div', { flexDirection: 'column', background: C.card, borderRadius: 28, padding: '12px 36px' }, ...s.rows.map(([a, b], i) => h('div', { flexDirection: 'column', padding: '24px 0', borderTop: i ? `2px solid ${C.line}` : 'none', gap: 6 },
          h('div', { fontSize: 24, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: C.muted }, a), h('div', { fontSize: 40, fontWeight: 600, lineHeight: 1.2 }, b))))];
  return h('div', { width: W, height: H, position: 'relative', background: s.type === 'credits' ? C.cream : C.bg, color: C.ink, fontFamily: 'ITL, ITC' },
    head(k, false),
    h('div', { position: 'absolute', left: PAD, right: PAD, top: 220, flexDirection: 'column', gap: 36 }, kick(s.kicker, false), ...body),
    foot(false));
}

for (const [k, s] of spec.slides.entries()) {
  const svg = await satori(slide(s, k), { width: W, height: H, fonts });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng();
  const file = path.join(out, `${String(k + 1).padStart(2, '0')}.png`);
  fs.writeFileSync(file, png);
  console.log(file);
}
