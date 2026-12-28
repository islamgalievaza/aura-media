// Картинки для соцсетей Aura Media. ДЕЙСТВУЮЩИЙ СТИЛЬ — «Синий дуотон» v6.0 (10.12.2026, social/Стиль постов v6.0.md): шаблон duo — настоящий кадр в синем Aura + белый заголовок.
// Ниже старые шаблоны (concept v5.0, split v4.0, hook v3.1, «Экран» v2.0) — оставлены для совместимости.
// Прежний стиль «Крючок A / Asterisk» (09.12.2026): шаблоны hook, points, field, hnews, hquote, hframe, about —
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
const C = { ink: '#111418', ink2: '#3a4150', muted: 'rgba(17,20,24,0.55)', bg: '#f3efe8', card: '#fffdf9', brand: '#ea4a1f', cream: '#f5efe2', panel: '#12151b', line: 'rgba(17,20,24,0.12)' };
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
        h('div', { fontSize: z(40), fontWeight: 600, width: z(64), color: 'rgba(255,255,255,0.6)' }, String(i + (s.start || 1)).padStart(2, '0')),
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
const HOOK = new Set(['duo', 'hook', 'points', 'field', 'hnews', 'hquote', 'hframe', 'about', 'split', 'concept']);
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
// ---------- «Сплит» (выбор Диеры 10.12.2026) ----------
// {"type":"split","image":"кадр.jpg","pos":"50% 40%","rubric":"Цифра недели","lead":"на одном баке","word":"1400 км","bottom":"столько обещает Chery"}
// Цвет поля — по семейству рубрики (fam можно задать вручную: black|yellow|orange|paper). Последнее слово в word — акцентным цветом.
const FAM = { black: { bg: '#141414', ink: '#ffffff', ac: '#ea4a1f', line: '#ea4a1f' }, yellow: { bg: '#f3c234', ink: '#141414', ac: '#ea4a1f', line: '#141414' },
  orange: { bg: '#ea4a1f', ink: '#ffffff', ac: '#f3c234', line: '#f3c234' }, paper: { bg: '#efe8da', ink: '#141414', ac: '#ea4a1f', line: '#141414' } };
const RUB_FAM = { black: ['новость', 'большая тема', 'экспансия', 'неделя'], yellow: ['цифра', 'топ', 'залетело', 'тренд', 'рейтинг'],
  orange: ['разбор', 'почему', 'кто снял', 'было / стало', 'было/стало', 'было нормой'], paper: ['звезда', 'мировой хит', 'бренд в кино', 'или / или', 'или/или', 'кадры', 'новогодн'] };
const famOf = (s) => s.fam || Object.keys(RUB_FAM).find((f) => RUB_FAM[f].some((w) => String(s.rubric || '').toLowerCase().startsWith(w))) || 'black';
function splitSlide(s) {
  const f = FAM[famOf(s)], dark = f.ink === '#141414';
  const lg = (px) => h('div', { alignItems: 'flex-end', gap: Math.round(px * 0.3) }, { type: 'img', props: { src: dark ? LOGO_D : LOGO_L, width: Math.round(px * 4.9), height: Math.round(px * 1.25) } },
    h('div', { fontFamily: 'ITL, ITC', fontSize: Math.round(px * 0.92), fontWeight: 500, lineHeight: 1, color: f.ink }, 'media'));
  // зоны: портрет — поле сверху 44%; Reels/Stories — поле до 47%, текст внутри средней зоны 1080×1440; горизонт — поле слева 52%
  const fieldH = LAND ? H : Math.round(H * (TALL ? 0.47 : 0.44)), fieldW = LAND ? Math.round(W * 0.52) : W;
  const L = LAND ? Math.round(W * 0.045) : Math.round(W * 0.06), top0 = TALL ? Math.round(H * 0.135) : LAND ? Math.round(H * 0.08) : Math.round(W * 0.05);
  const words = String(s.word || '').trim().split(/\s+/); let last = words.pop(), pre = words.join(' ');
  if (pre && /\d$/.test(pre) && /^\d/.test(last)) { last = pre + ' ' + last; pre = ''; }   // «$600 000» — одним акцентом
  const maxW = fieldW - 2 * L, wpx = Math.min(fit(s.word, maxW, Math.round(W * (LAND ? 0.085 : 0.15))), Math.round((LAND ? H * 0.2 : W * 0.15)));
  const lpx = Math.round(W * (LAND ? 0.04 : TALL ? 0.072 : 0.068));
  const title = h('div', { flexDirection: 'column', width: maxW },
    ...(s.lead ? [serif(s.lead, lpx, f.ink, { lineHeight: 1, marginBottom: Math.round(lpx * 0.15) })] : []),
    h('div', { flexWrap: 'wrap', alignItems: 'flex-end' }, ...(pre ? [caps(pre, wpx, f.ink, { marginRight: Math.round(wpx * 0.2) })] : []), caps(last, wpx, f.ac)),
    ...(s.bottom ? [serif(s.bottom, Math.round(lpx * 0.6), f.ink, { marginTop: Math.round(lpx * 0.35), opacity: 0.85 })] : []));
  const label = h('div', { fontFamily: 'ITL, ITC', fontSize: Math.round(W * (LAND ? 0.017 : 0.03)), fontWeight: 600, color: f.ink }, s.rubric || '');
  const lineT = Math.max(6, Math.round(W * 0.016));
  const ph = LAND ? { left: fieldW, top: 0, width: W - fieldW, height: H } : { left: 0, top: fieldH, width: W, height: H - fieldH };
  const kids = [
    h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, background: f.bg }),
    { type: 'img', props: { src: img64(path.resolve(base, s.image)), width: ph.width, height: ph.height, style: { position: 'absolute', ...ph, objectFit: 'cover', objectPosition: s.pos || 'center' } } },
    h('div', { position: 'absolute', ...(LAND ? { left: fieldW - lineT, top: 0, width: lineT, height: H } : { left: 0, top: fieldH - Math.round(lineT / 2), width: W, height: lineT }), background: f.line }),
    h('div', { position: 'absolute', left: L, width: maxW, top: top0, justifyContent: 'space-between', alignItems: 'center' }, lg(Math.round(W * (LAND ? 0.017 : 0.028))), label),
    (TALL ? h('div', { position: 'absolute', left: L, width: maxW, top: top0 + Math.round(W * 0.06), height: fieldH - top0 - Math.round(W * 0.06), alignItems: 'center' }, title)
      : h('div', { position: 'absolute', left: L, width: maxW, ...(LAND ? { top: Math.round(H * 0.24) } : { top: top0 + Math.round(W * 0.1) }) }, title)),
    grain()];
  if (!LAND && !TALL) kids.push(h('div', { position: 'absolute', right: L, bottom: Math.round(W * 0.045), background: '#141414', color: '#fff', fontFamily: 'ITL, ITC', fontSize: Math.round(W * 0.026), fontWeight: 600, padding: `${Math.round(W * 0.013)}px ${Math.round(W * 0.022)}px`, borderRadius: 60, alignItems: 'center', gap: Math.round(W * 0.012) }, 'сохрани', { type: 'img', props: { src: ARROW('#ffffff'), width: Math.round(W * 0.03), height: Math.round(W * 0.012) } }));
  return h('div', { width: W, height: H, position: 'relative', color: f.ink, fontFamily: 'ITL, ITC' }, ...kids);
}
// ---------- «Свой креатив» (референс 8AM, 10.12.2026): постановочный кадр с одним красно-оранжевым предметом ----------
// {"type":"concept","image":"кадр.png","tone":"light|dark","lead":"Синдаров","word":"уже выиграл $600 000","bottom":"матч за корону мира","rubric":"Новость","pos":"center"}
// tone light — тёмный текст (светлый кадр), dark — белый текст. Последнее слово (или число целиком) — красно-оранжевым; на оранжевом кадре ("onorange":true) — белым/чёрным.
function conceptSlide(s) {
  const dark = s.tone === 'dark', ink = dark ? '#ffffff' : '#141414';
  const ac = s.onorange ? (dark ? '#141414' : '#ffffff') : '#ea4a1f';
  const L = Math.round(W * (LAND ? 0.045 : 0.065)), top0 = TALL ? Math.round(H * 0.15) : Math.round(W * (LAND ? 0.06 : 0.075));
  const maxW = LAND ? Math.round(W * 0.55) : W - 2 * L;
  const words = String(s.word || '').trim().split(/\s+/); let last = words.pop(), pre = words.join(' ');
  if (pre && /\d$/.test(pre)) { const m = pre.match(/^(.*?)\s*([\d$][\d\s$]*)$/); if (m) { last = m[2] + ' ' + last; pre = m[1]; } }
  const len = Math.max(...String(s.word).split('\n').map((l) => l.length));
  const wpx = Math.min(Math.round(W * (LAND ? 0.07 : 0.105)), Math.floor(maxW * 1.9 / Math.max(len, 8) / 0.62));
  const capsW = (t, c) => h('div', { fontFamily: 'ITL, ITC', fontWeight: 800, textTransform: 'uppercase', fontSize: wpx, lineHeight: 0.95, letterSpacing: -wpx * 0.035, color: c, whiteSpace: 'pre-wrap' }, t);
  const kids = [
    { type: 'img', props: { src: img64(path.resolve(base, s.image)), width: W, height: H, style: { position: 'absolute', left: 0, top: 0, width: W, height: H, objectFit: 'cover', objectPosition: s.pos || 'center' } } },
    h('div', { position: 'absolute', left: L, width: maxW, top: top0, flexDirection: 'column' },
      ...(s.lead ? [serif(s.lead, Math.round(wpx * 0.55), ink, { lineHeight: 1, marginBottom: Math.round(wpx * 0.12) })] : []),
      h('div', { flexWrap: 'wrap', columnGap: Math.round(wpx * 0.25) }, ...(pre ? pre.split(' ').map((w) => capsW(w, ink)) : []), capsW(last, ac)),
      ...(s.bottom ? [serif(s.bottom, Math.round(wpx * 0.38), ink, { marginTop: Math.round(wpx * 0.3), opacity: 0.85 })] : [])),
    grain()];
  if (!TALL || true) kids.push(h('div', { position: 'absolute', left: L, right: L, bottom: TALL ? Math.round(H * 0.15) : Math.round(W * 0.05), justifyContent: 'space-between', alignItems: 'center', fontFamily: 'ITL, ITC', fontSize: Math.round(W * (LAND ? 0.016 : 0.026)), fontWeight: 600, color: s.footdark ? '#141414' : s.footlight ? '#fff' : ink },
    h('div', { alignItems: 'flex-end', gap: 8 }, { type: 'img', props: { src: (s.footdark ? true : s.footlight ? false : !dark) ? LOGO_D : LOGO_L, width: Math.round(W * (LAND ? 0.07 : 0.11)), height: Math.round(W * (LAND ? 0.0178 : 0.028)) } }, h('div', { fontSize: Math.round(W * (LAND ? 0.016 : 0.026)), lineHeight: 1 }, 'media')),
    h('div', {}, s.rubric || '')));
  return h('div', { width: W, height: H, position: 'relative', background: '#141414', fontFamily: 'ITL, ITC' }, ...kids);
}
// ---------- «Синий дуотон» v6.0 (выбор Азамата 10.12.2026, social/Стиль постов v6.0.md) ----------
// {"type":"duo","image":"кадр.jpg","pos":"30% 50%","rubric":"Ролик недели","title":"Kaspi.kz: помощник Kasper и *котёнок*","sub":"382 тыс. просмотров"}
// Любой настоящий кадр перекрашивается в синий Aura (тени #001a4d → середина #004aad → света #d0e1ff), сверху белый заголовок Inter Tight 800.
// Слово в *звёздочках* — светло-голубым #9cc0ff (одно, обычно цифра). "color":true — оставить кадр в цвете (реклама про цвет/упаковку), затемнение синее.
// "plain":true — «Классика» для Telegram и сайта: кадр в родном цвете, чёрное затемнение, весь текст белый, без синего.
const DUO_F = '<feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.18" intercept="-0.08"/><feFuncG type="linear" slope="1.18" intercept="-0.08"/><feFuncB type="linear" slope="1.18" intercept="-0.08"/></feComponentTransfer>'
  + '<feComponentTransfer><feFuncR type="table" tableValues="0 0 0.08 0.82"/><feFuncG type="table" tableValues="0.1 0.2 0.36 0.89"/><feFuncB type="table" tableValues="0.3 0.52 0.74 1"/></feComponentTransfer>';
function duoImage(src, pos, color) {
  const p = String(pos || 'center').split(/\s+/)[0], x = /%$/.test(p) ? parseFloat(p) : p === 'left' ? 0 : p === 'right' ? 100 : 50;
  const py = String(pos || 'center').split(/\s+/)[1] || '50%', y = /%$/.test(py) ? parseFloat(py) : py === 'top' ? 0 : py === 'bottom' ? 100 : 50;
  const ax = x < 34 ? 'xMin' : x > 66 ? 'xMax' : 'xMid', ay = y < 34 ? 'YMin' : y > 66 ? 'YMax' : 'YMid';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}"><defs><filter id="d" color-interpolation-filters="sRGB">${DUO_F}</filter></defs>`
    + `<image width="${W}" height="${H}" preserveAspectRatio="${ax}${ay} slice" xlink:href="${img64(path.resolve(base, src))}"${color ? '' : ' filter="url(#d)"'}/></svg>`;
  return 'data:image/png;base64,' + new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng().toString('base64');
}
const LOGO_W = 'data:image/png;base64,' + new Resvg(fs.readFileSync(path.join(root, 'social/brand/aura-media-white.svg'), 'utf8'), { fitTo: { mode: 'width', value: 600 } }).render().asPng().toString('base64');
// "side": "кадр.jpg" — обложка Telegram к материалам сайта (tools/tg_sync.py, 28.12.2026): слева чистое поле с заголовком, справа кадр на всю высоту
// шириной "sideW"; "side": "" — без кадра, только заголовок. Слово в *звёздочках* — красно-оранжевым.
function sideSlide(s) {
  const L = Math.round(W * 0.055), sw = s.side ? (s.sideW || 440) : 0, maxW = W - sw - 2 * L;
  const words = String(s.title || '').split(/\s+/).filter(Boolean); let on = false;
  const len = words.join(' ').replace(/\*/g, '').length, longest = Math.max(...words.map((w) => w.replace(/\*/g, '').length));
  const max = s.side ? 104 : 140;
  const px = Math.max(46, Math.min(max, Math.floor(maxW / (longest * 0.6)), Math.floor(maxW * (s.side ? 3.6 : 3) / (len * 0.6))));
  const kids = words.map((w) => { if (w.startsWith('*')) on = true; const c = on ? '#ff6a3d' : '#ffffff'; if (/\*[.,:!?]?$/.test(w) && w.length > 1) on = false; return h('div', { color: c }, w.replace(/\*/g, '')); });
  const lw = 150;
  return h('div', { width: W, height: H, position: 'relative', background: '#111418', fontFamily: 'ITL, ITC', color: '#fff' },
    ...(s.side ? [{ type: 'img', props: { src: img64(path.resolve(base, s.side)), width: sw, height: H, style: { position: 'absolute', right: 0, top: 0, width: sw, height: H, objectFit: 'cover' } } }] : []),
    { type: 'img', props: { src: LOGO_W, width: lw, height: Math.round(lw * 272 / 596), style: { position: 'absolute', left: L - 10, top: 52 } } },
    h('div', { position: 'absolute', left: L, width: maxW, bottom: 64, flexDirection: 'column', gap: 22 },
      h('div', { fontSize: 32, fontWeight: 600, color: 'rgba(255,255,255,0.72)' }, s.rubric || ''),
      h('div', { flexWrap: 'wrap', columnGap: Math.round(px * 0.24), fontSize: px, fontWeight: 800, lineHeight: 1.0, letterSpacing: -px * 0.03 }, ...kids)));
}
function duoSlide(s) {
  if (s.side !== undefined) return sideSlide(s);
  const plain = !!s.plain, sh = plain ? '0,0,0' : '0,26,77';
  const L = Math.round(W * (LAND ? 0.05 : 0.07));
  const maxW = LAND ? Math.round(W * 0.62) : W - 2 * L;
  const t = String(s.title || ''), len = t.replace(/\*/g, '').length;
  const base0 = Math.round(W * (LAND ? 0.066 : TALL ? 0.096 : 0.092));
  const px = Math.max(Math.round(base0 * 0.6), Math.min(base0, Math.floor(maxW * 3.2 / (len * 0.56))));
  const words = t.split(/\s+/).filter(Boolean).map((w) => {
    const hi = /^\*.*\*[.,:!?]?$/.test(w) || /^\*/.test(w) || /\*$/.test(w);
    return h('div', { color: hi && !plain ? '#9cc0ff' : '#ffffff' }, w.replace(/\*/g, ''));
  });
  const sm = Math.round(px * 0.36);
  const lw = Math.round(W * (LAND ? 0.13 : 0.2));
  const logo = { type: 'img', props: { src: LOGO_W, width: lw, height: Math.round(lw * 272 / 596), style: { position: 'absolute', left: L - Math.round(lw * 0.08), top: TALL ? Math.round(H * 0.09) : Math.round(W * (LAND ? 0.03 : 0.045)) } } };
  const text = h('div', { position: 'absolute', left: L, width: maxW, ...(LAND ? { bottom: Math.round(H * 0.1) } : { bottom: TALL ? Math.round(H * 0.27) : Math.round(W * 0.075) }), flexDirection: 'column', gap: Math.round(px * 0.22) },
    ...(s.rubric ? [h('div', { fontSize: sm, fontWeight: 600, color: plain ? 'rgba(255,255,255,0.85)' : '#bcd3ff' }, s.rubric)] : []),
    h('div', { flexWrap: 'wrap', columnGap: Math.round(px * 0.24), fontSize: px, fontWeight: 800, lineHeight: 1.0, letterSpacing: -px * 0.03 }, ...words),
    ...(s.sub ? [h('div', { fontSize: sm, fontWeight: 500, color: 'rgba(255,255,255,0.82)', marginTop: Math.round(px * 0.06) }, String(s.sub).replace(/\*/g, ''))] : []));
  const shadeG = LAND ? `linear-gradient(90deg, rgba(${sh},0.88) 0%, rgba(${sh},0.5) 48%, rgba(${sh},0) 78%)`
    : TALL ? `linear-gradient(180deg, rgba(${sh},0.35) 0%, rgba(${sh},0) 18%, rgba(${sh},0) 38%, rgba(${sh},0.82) 72%, rgba(${sh},0.6) 100%)`
      : `linear-gradient(180deg, rgba(${sh},0.35) 0%, rgba(${sh},0) 20%, rgba(${sh},0) 42%, rgba(${sh},0.88) 100%)`;
  return h('div', { width: W, height: H, position: 'relative', background: plain ? '#111418' : '#004aad', fontFamily: 'ITL, ITC', color: '#fff' },
    { type: 'img', props: { src: duoImage(s.image, s.pos, s.color || plain), width: W, height: H, style: { position: 'absolute', left: 0, top: 0, width: W, height: H } } },
    h('div', { position: 'absolute', left: 0, top: 0, width: W, height: H, backgroundImage: shadeG }),
    logo, text);
}
function hookSlide(s, k) {
  const L = q(56);
  if (s.type === 'duo') return duoSlide(s);
  if (s.type === 'split') return splitSlide(s);
  if (s.type === 'concept') return conceptSlide(s);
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
    const bgc = s.bg === 'yellow' ? K.yellow : s.bg === 'orange' ? K.or : s.bg === 'blue' ? K.or : K.ink, dark = s.bg === 'yellow';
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
