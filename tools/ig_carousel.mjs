// Картинки для соцсетей Aura Media. Действующий стиль — «Крючок A / Asterisk» (09.12.2026): шаблоны hook, points, field, hnews, hquote, hframe, about —
// поля и примеры в social/Стиль постов v3.1.md. Цвета: красно-оранжевый #ea4a1f, жёлтый #f3c234, чёрный; капс — узкий Oswald 700. Ниже — шаблоны прежнего стиля «Экран» (v2.0), оставлены для совместимости.
// Запуск: node tools/ig_carousel.mjs <описание.json>.  Размер: "size": [W, H] (по умолчанию 1080×1350).
// Шаблоны «Экран» (кадр на весь пост, белый текст, паспорт кампании):
//   {"type":"wcover","image":"кадр.jpg","title":"Агентство сделало X для бренда Y","pass":[["Бренд","…"],["Агентство","…"],["Страна","…"]],"label":"","pill":""}
//   {"type":"photo","image":"…"}  чистый кадр       {"type":"frame","image":"…"}  кадр + номер слайда
//   {"type":"sfacts","image":"…","label":"Бренд · итоги","items":[["1 млрд+","просмотров"],…],"source":"по данным агентства"}
//   {"type":"quote","image":"…","text":"цитата без кавычек","pass":[["Источник","…"],["Агентство","…"]]}
//   {"type":"news","image":"…","pill":"Отрасль · Страна","title":"…","pass":[…]}
//   {"type":"number","value":"+7,41%","text":"что это значит","source":"…","pass":[…]}
//   {"type":"list","title":"Кампании недели","items":[{"image":"…","title":"Бренд · Кампания","sub":"Агентство · Страна"},…]}
//   {"type":"thumb","image":"…","title":"Гран-\nпри","pill":"Разбор · Бренд"}   превью YouTube 1280×720
//   {"type":"story","image":"…","title":"…","pill":"Новый разбор"}   Stories 1080×1920 (место под стикер-ссылку)
//   {"type":"end","image":"…","title":"Полный разбор кампании — на auramedia.uz","button":"Ссылка в профиле"}
// Без "pass" у wcover работает старая строка "sub". Старые шаблоны (cover, text, facts, credits, cta) оставлены для совместимости.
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
const PF = (f) => fs.readFileSync(path.join(root, 'node_modules/@fontsource/playfair-display/files', f));
try { fonts.push({ name: 'PFL', weight: 400, style: 'italic', data: PF('playfair-display-latin-400-italic.woff') }, { name: 'PFC', weight: 400, style: 'italic', data: PF('playfair-display-cyrillic-400-italic.woff') }); }
catch { console.warn('⚠️ нет шрифта Playfair Display — выполни `npm ci` в папке проекта; курсив временно Inter Tight'); fonts.push({ name: 'PFL', weight: 400, style: 'italic', data: F('inter-tight-latin-400-normal.woff') }, { name: 'PFC', weight: 400, style: 'italic', data: F('inter-tight-cyrillic-400-normal.woff') }); }
const OS = (f) => fs.readFileSync(path.join(root, 'node_modules/@fontsource/oswald/files', f));
try { fonts.push({ name: 'OSL', weight: 700, data: OS('oswald-latin-700-normal.woff') }, { name: 'OSC', weight: 700, data: OS('oswald-cyrillic-700-normal.woff') }); }
catch { console.warn('⚠️ нет шрифта Oswald — выполни `npm ci` в папке проекта; капс временно Inter Tight'); }
for (const w of [800]) fonts.push({ name: 'ITL', weight: w, data: F(`inter-tight-latin-${w}-normal.woff`) }, { name: 'ITC', weight: w, data: F(`inter-tight-cyrillic-${w}-normal.woff`) });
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

// ---------- «Экран» ----------
const SCREEN = new Set(['wcover', 'photo', 'frame', 'sfacts', 'quote', 'end', 'news', 'number', 'list', 'thumb', 'story']);
const LAND = W > H, TALL = H / W > 1.5;
const S = LAND ? 0.8 * (W / 1280) : TALL ? 1.2 * (W / 1080) : W / 1080;   // масштаб шрифтов
const P = Math.round((LAND ? 56 : TALL ? 64 : 56) * W / (LAND ? 1280 : 1080));       // поля
const z = (v) => Math.round(v * S);
const SAFE_TOP = TALL ? Math.round(H * 0.07) : P, SAFE_BOT = TALL ? Math.round(H * 0.14) : P;
const fullImg = (src, pos, dim = 0) => [
  { type: 'img', props: { src: img64(path.resolve(base, src)), width: W, height: H, style: { position: 'absolute', left: 0, top: 0, width: W, height: H, objectFit: 'cover', objectPosition: pos || 'center' } } },
  ...(dim ? [h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, background: `rgba(10,12,16,${dim})` })] : [])];
const shade = () => LAND
  ? h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0) 100%)' })
  : h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.8) 100%)' });
const logoW = (px) => h('div', { alignItems: 'flex-end', gap: Math.round(px * 0.32) },
  { type: 'img', props: { src: LOGO_L, width: Math.round(px * 4.9), height: Math.round(px * 1.25) } },
  h('div', { fontSize: Math.round(px * 0.92), fontWeight: 500, lineHeight: 1, color: '#fff' }, 'media'));
const topBar = (label) => h('div', { position: 'absolute', left: P, right: P, top: SAFE_TOP, justifyContent: 'space-between', alignItems: 'center' },
  logoW(z(26)), label ? h('div', { fontSize: z(17), fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: 'rgba(255,255,255,0.8)' }, label) : h('div', {}, ''));
const pill = (t, px = 18) => h('div', { alignSelf: 'flex-start', background: C.brand, color: '#fff', fontSize: z(px), fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', padding: `${z(10)}px ${z(18)}px`, borderRadius: 40 }, t);
const passport = (rows) => h('div', { width: '100%', borderTop: '2px solid rgba(255,255,255,0.9)', paddingTop: z(18) },
  ...rows.slice(0, 3).map(([a, b]) => h('div', { flexDirection: 'column', flex: 1, paddingRight: z(16) },
    h('div', { fontSize: z(16), fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', marginBottom: z(6) }, a),
    h('div', { fontSize: z(28), fontWeight: 500, lineHeight: 1.2 }, b))));
const frameBox = (kids) => h('div', { width: W, height: H, position: 'relative', background: C.panel, color: '#fff', fontFamily: 'ITL, ITC' }, ...kids);
const bottom = (kids, w) => h('div', { position: 'absolute', left: P, ...(w ? { width: w } : { right: P }), bottom: SAFE_BOT, flexDirection: 'column', gap: z(28) }, ...kids);

function screen(s, k) {
  const pass = s.pass && s.pass.length ? [passport(s.pass)] : [];
  const sub = !s.pass && s.sub ? [h('div', { fontSize: z(26), fontWeight: 500, color: 'rgba(255,255,255,0.82)' }, s.sub)] : [];
  const textW = LAND ? Math.round(W * 0.52) : null;
  if (s.type === 'photo') return frameBox(fullImg(s.image, s.pos));
  if (s.type === 'frame') return frameBox([...fullImg(s.image, s.pos),
    h('div', { position: 'absolute', right: z(44), bottom: z(40), fontSize: z(20), fontWeight: 500, color: 'rgba(255,255,255,0.85)' }, `${k + 1} / ${n}`)]);
  if (s.type === 'wcover' || s.type === 'news' || s.type === 'story') {
    const label = s.type === 'news' ? (s.label || 'Новость') : s.label;
    const pl = s.pill || (s.type === 'story' ? 'Новый разбор' : null);
    const title = h('div', { fontSize: z(LAND ? 50 : s.type === 'story' ? 55 : 52), fontWeight: 500, lineHeight: 1.08, letterSpacing: -0.5 }, s.title);
    const extra = s.type === 'story' ? [h('div', { height: z(130), border: '2px dashed rgba(255,255,255,0.45)', borderRadius: 20, alignItems: 'center', justifyContent: 'center', fontSize: z(22), color: 'rgba(255,255,255,0.75)' }, 'место для стикера-ссылки')] : [];
    return frameBox([...fullImg(s.image, s.pos), shade(), topBar(label),
      bottom([...(pl ? [pill(pl)] : []), title, ...sub, ...pass, ...extra], textW)]);
  }
  if (s.type === 'quote') return frameBox([...fullImg(s.image, s.pos, 0.45), shade(), topBar(s.label),
    bottom([h('div', { fontSize: z(LAND ? 52 : 60), fontWeight: 500, lineHeight: 1.08, letterSpacing: -1 }, `«${s.text}»`), ...pass], textW)]);
  if (s.type === 'sfacts') return frameBox([...fullImg(s.image, s.pos, 0.62), topBar(s.label),
    h('div', { position: 'absolute', left: P, right: P, top: Math.round(H * 0.17), flexDirection: 'column', gap: z(LAND ? 24 : 48) },
      ...s.items.map(([v, t]) => h('div', { flexDirection: 'column', borderTop: '2px solid rgba(255,255,255,0.9)', paddingTop: z(18) },
        h('div', { fontSize: z(LAND ? 100 : 140), fontWeight: 600, lineHeight: 0.92, letterSpacing: -4 }, v),
        h('div', { fontSize: z(34), fontWeight: 500, marginTop: z(8) }, t)))),
    h('div', { position: 'absolute', left: P, bottom: SAFE_BOT, fontSize: z(22), color: 'rgba(255,255,255,0.65)' }, s.source || '')]);
  if (s.type === 'number') return frameBox([h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, background: C.ink }), topBar(s.label || 'Цифра дня'),
    h('div', { position: 'absolute', left: P, right: P, top: Math.round(H * (LAND ? 0.2 : 0.21)), flexDirection: 'column', gap: z(20) },
      h('div', { fontSize: z(LAND ? 190 : 240), fontWeight: 600, lineHeight: 0.9, letterSpacing: -10 }, s.value),
      h('div', { fontSize: z(44), fontWeight: 500, lineHeight: 1.15 }, s.text),
      h('div', { fontSize: z(22), color: 'rgba(255,255,255,0.55)', marginTop: z(20) }, s.source || '')),
    bottom(pass)]);
  if (s.type === 'list') return frameBox([h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, background: C.ink }), topBar(s.label || 'Подборка недели'),
    h('div', { position: 'absolute', left: P, right: P, top: Math.round(H * 0.125), flexDirection: 'column' },
      h('div', { fontSize: z(76), fontWeight: 600, letterSpacing: -2, lineHeight: 1, marginBottom: z(40) }, s.title),
      ...s.items.map((it, i) => h('div', { alignItems: 'center', gap: z(28), borderTop: '2px solid rgba(255,255,255,0.85)', padding: `${z(28)}px 0` },
        h('div', { fontSize: z(40), fontWeight: 600, width: z(64), color: 'rgba(255,255,255,0.6)' }, String(i + 1).padStart(2, '0')),
        { type: 'img', props: { src: img64(path.resolve(base, it.image)), width: z(240), height: z(160), style: { width: z(240), height: z(160), objectFit: 'cover', borderRadius: 4 } } },
        h('div', { flexDirection: 'column', flex: 1 }, h('div', { fontSize: z(40), fontWeight: 600, letterSpacing: -0.5, lineHeight: 1.1 }, it.title),
          h('div', { fontSize: z(25), color: 'rgba(255,255,255,0.7)', marginTop: z(6) }, it.sub || ''))))),
    h('div', { position: 'absolute', left: P, bottom: SAFE_BOT, fontSize: z(22), color: 'rgba(255,255,255,0.6)' }, s.note || 'порядок — по дате публикации, не оценка')]);
  if (s.type === 'thumb') return frameBox([...fullImg(s.image, s.pos),
    h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 62%)' }), topBar(),
    h('div', { position: 'absolute', left: P, bottom: Math.round(H * 0.085), flexDirection: 'column', gap: z(30) },
      h('div', { fontSize: Math.round(H * 0.21), fontWeight: 700, lineHeight: 0.86, letterSpacing: -6, whiteSpace: 'pre-wrap' }, s.title),
      ...(s.pill ? [pill(s.pill)] : []))]);
  if (s.type === 'end') return frameBox([...fullImg(s.image, s.pos, 0.6),
    h('div', { position: 'absolute', left: P, right: P, top: 0, height: H, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: z(40) },
      logoW(z(80)), h('div', { fontSize: z(46), fontWeight: 500, lineHeight: 1.15, textAlign: 'center' }, s.title || 'Полный разбор кампании — на auramedia.uz'),
      h('div', { background: C.brand, color: '#fff', fontSize: z(20), fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', padding: `${z(10)}px ${z(18)}px`, borderRadius: 40 }, s.button || 'Ссылка в профиле'))]);
}

// ---------- «Крючок» A / Asterisk (выбор Диеры 09.12.2026: красно-оранжевый + жёлтый, узкий капс, вырезанный объект) ----------
// Одна мысль: курсив (Playfair Display Italic) + огромное СЛОВО капсом (Inter Tight 800) + курсив. Зерно плёнки, внизу «логотип · сохрани · →».
const HOOK = new Set(['hook', 'points', 'field', 'hnews', 'hquote', 'hframe', 'about']);
const K = { or: '#ea4a1f', blue: '#3d7bff', brand: '#ea4a1f', yellow: '#f3c234', ink: '#141414', cream: '#f5efe2' };
const ARROW = (c) => 'data:image/svg+xml;base64,' + Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="34" height="14" viewBox="0 0 34 14"><path d="M0 7h31M25 1l7 6-7 6" fill="none" stroke="${c}" stroke-width="1.6"/></svg>`).toString('base64');
const GRAIN = img64(path.join(root, 'tools/assets/grain.png'));
const M = LAND ? { s: 0.8, top: 58, word: 230, bot: 44 } : TALL ? { s: 1, top: 78, word: 180, bot: 56 } : { s: W / 1080, top: 64, word: 250, bot: 46 };
const q = (v) => Math.round(v * M.s);
const serif = (t, px, color = '#fff', extra = {}) => h('div', { fontFamily: 'PFL, PFC', fontStyle: 'italic', fontWeight: 400, fontSize: px, lineHeight: 1.12, color, whiteSpace: 'pre-wrap', ...extra }, t);
const fit = (t, maxW, base) => Math.min(base, Math.floor(maxW / (Math.max(...String(t).split('\n').map((l) => l.length)) * 0.56)));
const caps = (t, px, color, extra = {}) => h('div', { fontFamily: 'OSL, OSC, ITL, ITC', fontWeight: 700, textTransform: 'uppercase', fontSize: px, lineHeight: 0.92, letterSpacing: -px * 0.01, color, whiteSpace: 'pre-wrap', ...extra }, t);
const acc = (c) => (c === 'yellow' ? K.yellow : c === 'blue' ? K.blue : K.or);
const grain = () => ({ type: 'img', props: { src: GRAIN, width: W, height: H, style: { position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: 0.1, objectFit: 'cover' } } });
const hfoot = (dark) => (LAND || TALL) ? h('div', {}, '') : h('div', { position: 'absolute', left: q(48), right: q(48), bottom: q(40), justifyContent: 'space-between', alignItems: 'center', fontFamily: 'ITL, ITC', fontSize: q(19), fontWeight: 500, color: dark ? K.ink : '#fff', opacity: 0.85 },
  h('div', { alignItems: 'flex-end', gap: 7 }, { type: 'img', props: { src: dark ? LOGO_D : LOGO_L, width: q(96), height: q(24) } }, h('div', { fontSize: q(19), lineHeight: 1 }, 'media')),
  h('div', {}, 'сохрани'), { type: 'img', props: { src: ARROW(dark ? K.ink : '#fff'), width: q(34), height: q(14) } });
const box = (bg, kids, dark) => h('div', { width: W, height: H, position: 'relative', background: bg, color: '#fff', fontFamily: 'ITL, ITC' }, ...kids, grain(), hfoot(dark));
const photo = (src, pos, dim) => fullImg(src, pos, dim);
const grad = (dir) => h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, backgroundImage: dir });
const TOPG = 'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 45%)', BOTG = 'linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.85) 100%)', LEFTG = 'linear-gradient(90deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 65%)';
// стопка «курсив / СЛОВО / курсив»
function stack(s, o = {}) {
  const center = !LAND && o.align !== 'left';
  const maxW = (LAND ? W * 0.6 : W - 2 * q(56));
  const wpx = fit(s.word, maxW, q(o.word || M.word));
  return h('div', { width: '100%', flexDirection: 'column', alignItems: center ? 'center' : 'flex-start', textAlign: center ? 'center' : 'left', ...(o.box || {}) },
    ...(s.top ? [serif(s.top, q(o.top || M.top), o.tcol || '#fff', { marginBottom: -q(6) })] : []),
    caps(s.word, wpx, o.wcol || acc(s.color)),
    ...(s.bottom ? [serif(s.bottom, q(o.bot || M.bot), o.bcol || '#fff', { marginTop: q(18) })] : []));
}
function hookSlide(s, k) {
  const L = q(56);
  if (s.type === 'hframe') return box(K.ink, [...photo(s.image, s.pos), grad('linear-gradient(180deg, rgba(0,0,0,0) 80%, rgba(0,0,0,0.5) 100%)')]);
  if (s.type === 'hook') return box(K.ink, [...photo(s.image, s.pos, 0.22), grad(LAND ? LEFTG : TOPG),
    h('div', { position: 'absolute', ...(LAND ? { left: L, top: Math.round(H * 0.2), width: Math.round(W * 0.6) } : { left: q(40), right: q(40), top: TALL ? Math.round(H * 0.12) : q(90) }) }, stack(s))]);
  if (s.type === 'hnews') return box(K.ink, [...photo(s.image, s.pos, 0.3), grad(LAND ? LEFTG : BOTG),
    h('div', { position: 'absolute', left: L, top: q(56), background: K.brand, padding: `${q(9)}px ${q(16)}px`, borderRadius: 30, fontSize: q(19), fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase' }, s.pill || 'Новость'),
    h('div', { position: 'absolute', left: L, right: L, ...(LAND ? { top: Math.round(H * 0.3) } : { bottom: TALL ? Math.round(H * 0.16) : q(110) }) }, stack({ ...s }, { align: 'left', word: LAND ? 150 : 160 }))]);
  if (s.type === 'points') return box(K.ink, [...photo(s.image, s.pos, 0.12), grad(BOTG),
    ...(s.points || []).map(([x, y, t]) => h('div', { position: 'absolute', left: Math.round(W * x / 100), top: Math.round(H * y / 100), alignItems: 'center', gap: q(14), fontSize: q(24), fontWeight: 600, letterSpacing: 1.5, textTransform: 'uppercase' },
      h('div', { width: q(18), height: q(18), borderRadius: 20, background: '#fff', boxShadow: '0 0 0 4px rgba(255,255,255,0.25)' }), t)),
    h('div', { position: 'absolute', left: L, right: L, bottom: TALL ? Math.round(H * 0.16) : q(110), flexDirection: 'column', gap: q(28) },
      h('div', { fontSize: q(LAND ? 70 : 92), fontWeight: 700, lineHeight: 0.98, letterSpacing: -3, whiteSpace: 'pre-wrap' }, s.title),
      ...(s.text ? [h('div', { fontSize: q(30), fontWeight: 500, lineHeight: 1.3 }, s.text)] : []))]);
  if (s.type === 'hquote') return box(K.ink, [...photo(s.image, s.pos, 0.5),
    h('div', { position: 'absolute', left: q(60), right: q(60), top: LAND ? Math.round(H * 0.22) : Math.round(H * 0.22), flexDirection: 'column', alignItems: 'center', textAlign: 'center' },
      serif(`«${s.text}`, q(66), '#fff', { textAlign: 'center' }),
      caps(`${s.word}»`, fit(s.word + '»', W - 2 * q(60), q(150)), acc(s.color), { margin: `${q(14)}px 0` }),
      h('div', { fontSize: q(22), opacity: 0.7 }, s.source || ''))]);
  if (s.type === 'about') return box(K.or, [h('div', { position: 'absolute', left: 0, right: 0, top: 0, height: H, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
      serif(s.top || 'что такое', q(72), K.ink),
      { type: 'img', props: { src: LOGO_D, width: q(600), height: q(150), style: { margin: `${q(24)}px 0` } } },
      serif(s.bottom || 'реклама Центральной Азии —\nс именами тех, кто её сделал', q(44), K.ink, { textAlign: 'center' }))], true);
  if (s.type === 'field') {
    const bgc = s.bg === 'yellow' ? K.yellow : s.bg === 'orange' ? K.or : s.bg === 'blue' ? '#004aad' : K.ink, dark = s.bg === 'yellow';
    const ink = dark ? K.ink : '#fff', ac = s.bg === 'yellow' ? K.or : (s.bg === 'orange' || s.bg === 'blue') ? K.yellow : acc(s.color);
    const left = s.align === 'left' || (!s.cutout && (s.bg === 'dark' || !s.bg));
    const kids = [];
    if (s.top) kids.push(serif(s.top, q(M.top), ink, { marginBottom: -q(6) }));
    // огромный курсив-заголовок, как «hello» / «The» у asterisk: "lead":"хлеб"
    if (s.lead) kids.push(serif(s.lead, Math.min(q(LAND ? 170 : 210), fit(s.lead, W - 2 * L, q(210)) * 1.15), ink, { lineHeight: 0.95, marginBottom: q(4) }));
    if (s.caps) kids.push(caps(s.caps, fit(s.caps, W - 2 * L, q(118)), ink));
    if (s.word) kids.push(caps(s.word, fit(s.word, W - 2 * L, q(330)), ac));
    if (s.accent) kids.push(serif(s.accent, q(190), ac, { lineHeight: 1 }));
    if (s.bottom) kids.push(serif(s.bottom, q(44), ink, { marginTop: q(26) }));
    // вырезанный объект в круге (патыр, продукт): "cutout":"файл.jpg", объект по центру кадра
    if (s.cutout) { const cs = q(s.cutsize || (LAND ? 420 : 600)); kids.push({ type: 'img', props: { src: img64(path.resolve(base, s.cutout)), width: cs, height: cs, style: { width: cs, height: cs, borderRadius: cs, objectFit: 'cover', marginTop: q(40) } } }); }
    if (s.credit) kids.push(h('div', { marginTop: q(60), fontSize: q(26), fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: ink }, s.credit));
    if (s.source) kids.push(h('div', { marginTop: q(14), fontSize: q(22), color: dark ? 'rgba(20,20,20,0.6)' : 'rgba(255,255,255,0.55)' }, s.source));
    return box(bgc, [h('div', { position: 'absolute', left: L, right: L, top: 0, height: H, flexDirection: 'column', justifyContent: 'center', alignItems: left ? 'flex-start' : 'center', textAlign: left ? 'left' : 'center' }, ...kids)], dark);
  }
}

function slide(s, k) {
  // Дизайн-система «Экран» v1 (выбор Диеры 09.12.2026): кадр — главный герой, спокойный белый заголовок,
  // внизу «паспорт кампании» (pass: [["Бренд","…"],["Агентство","…"],["Страна","…"]]), синий #004aad только в плашках.
  if (SCREEN.has(s.type)) return screen(s, k);
  if (HOOK.has(s.type)) return hookSlide(s, k);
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
