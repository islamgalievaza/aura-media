// «Пресс-ролик» Aura Media v2 — стиль A «Asterisk» (09.12.2026): узкий капс Oswald, курсив Playfair, красно-оранжевый #ea4a1f + жёлтый #f3c234.
// v1 (по замечаниям Диеры к «Журналу»):
// с первого кадра понятно, о чём ролик (заголовок-новость поверх самого сильного кадра),
// крупный текст в центре кадра, ключевые слова на жёлтой плашке, склейки в ритм музыки,
// без шаблонного логотипа на каждом кадре — фирменный знак AURA только в финале.
// Запуск: node tools/press_short.mjs <ролик.json> → <папка>/press/NN.png + press/journal.json
// Сборка видео: python3 -I tools/press_short.py <ролик.json> [--music трек.mp3]
// JSON: { "out":"press", "kicker":"КАЗАХСТАН · РЕКЛАМА", "shots":[
//   {"type":"news","video":"~/…/id.mp4","start":7,"crop":[x,y,w,h],"lines":["ЛЮДИ ЖИВОЙ ЦЕПЬЮ","*СПАСЛИ СОБАКУ*"],"t":[0.9,1.1]}
//        — строки добавляются по одной; t — длительность каждой ступени (число или массив); *слово* — красно-оранжевый капс; _слова_ — курсив
//   {"type":"num","video":…,"start":…,"big":"1 МЛРД","sub":"просмотров без рекламы","note":"по данным кейса","t":1.5}
//   {"type":"award","video":…,"big":"ГРАН-ПРИ","sub":"MAD STARS 2026","rows":["…","…"],"t":2}
//   {"type":"credits","video":…,"rows":[["бренд","ForteBank"],…],"t":1.5}
//   {"type":"end","lines":["полный разбор","auramedia.uz"],"t":2} ]}
// Фото вместо видео: "image":"a.jpg" (с медленным наездом).
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = (f) => fs.readFileSync(path.join(root, 'node_modules/@fontsource/inter-tight/files', f));
const fonts = [500, 700, 800, 900].flatMap((w) => [
  { name: 'ITL', weight: w, data: F(`inter-tight-latin-${w}-normal.woff`) },
  { name: 'ITC', weight: w, data: F(`inter-tight-cyrillic-${w}-normal.woff`) },
]);
// стиль A: узкий капс (Oswald 700) и курсив (Playfair Display Italic); если шрифтов нет — `npm ci`
const FF = (pkg, f) => fs.readFileSync(path.join(root, 'node_modules/@fontsource', pkg, 'files', f));
try { fonts.push({ name: 'OSL', weight: 700, data: FF('oswald', 'oswald-latin-700-normal.woff') }, { name: 'OSC', weight: 700, data: FF('oswald', 'oswald-cyrillic-700-normal.woff') },
  { name: 'PFL', weight: 400, style: 'italic', data: FF('playfair-display', 'playfair-display-latin-400-italic.woff') }, { name: 'PFC', weight: 400, style: 'italic', data: FF('playfair-display', 'playfair-display-cyrillic-400-italic.woff') }); }
catch { console.warn('⚠️ нет шрифтов Oswald / Playfair Display — выполни `npm ci` в папке проекта'); }
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const base = path.dirname(path.resolve(process.argv[2]));
const out = path.resolve(base, spec.out || 'press');
fs.mkdirSync(out, { recursive: true });
const W = 1080, H = 1920, PAD = 70, FONT = 'ITL, ITC', CAPS = 'OSL, OSC, ITL, ITC', SER = 'PFL, PFC, ITL, ITC';
const OR = '#ea4a1f', Y = '#f3c234', INK = '#141414';
const HI = spec.hi === 'yellow' ? Y : OR;   // "hi":"yellow" — если кадры сами красные/оранжевые
const SH = '0 4px 26px rgba(0,0,0,0.6)';
const caps = (t, px, color, extra = {}) => h('div', { fontFamily: CAPS, fontWeight: 700, textTransform: 'uppercase', fontSize: px, lineHeight: 0.95, color, textShadow: SH, ...extra }, t);
const ser = (t, px, color = '#fff', extra = {}) => h('div', { fontFamily: SER, fontStyle: 'italic', fontWeight: 400, fontSize: px, lineHeight: 1.1, color, textShadow: SH, ...extra }, t);
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.length === 1 ? children[0] : children } });
const img64 = (p) => `data:image/${p.endsWith('.png') ? 'png' : 'jpeg'};base64,${fs.readFileSync(p).toString('base64')}`;
const LOGO_D = img64(path.join(root, 'public/img/aura-word-dark.png'));

// строка: обычные слова — белый узкий капс, *выделение* — красно-оранжевый капс, _фраза_ — белый курсив
function line(text, size) {
  const parts = text.split(/(\*[^*]+\*|_[^_]+_)/).filter(Boolean);
  return h('div', { flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', rowGap: 4 },
    ...parts.flatMap((p) => {
      if (p.startsWith('_')) return [ser(p.slice(1, -1), Math.round(size * 0.82), '#fff', { margin: '0 12px' })];
      const hi = p.startsWith('*'); const words = hi ? [p.slice(1, -1)] : p.trim().split(/\s+/);
      return words.map((w) => caps(w, Math.round(size * 1.12), hi ? HI : '#fff', { margin: '0 12px' }));
    }));
}
const kicker = () => spec.kicker ? h('div', { position: 'absolute', left: PAD, top: 150, background: Y, padding: '10px 22px 12px' },
  caps(spec.kicker, 40, INK, { textShadow: 'none', letterSpacing: 1 })) : h('div', {});

// слой поверх видео: затемнение сверху и снизу, текст в средней-нижней трети (выше интерфейса Reels)
function layer(s, body, opt = {}) {
  const still = s.image ? { type: 'img', props: { src: img64(path.join(base, s.image)), width: W, height: H, style: { position: 'absolute', left: 0, top: 0, width: W, height: H, objectFit: 'cover', objectPosition: s.pos || 'center' } } } : h('div', {});
  return h('div', { width: W, height: H, position: 'relative', background: s.video ? 'transparent' : INK, fontFamily: FONT }, still,
    h('div', { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, background: opt.dim ? `rgba(0,0,0,${opt.dim})` : 'transparent' }),
    h('div', { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1100, backgroundImage: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.72))' }),
    opt.kicker ? kicker() : h('div', {}),
    h('div', { position: 'absolute', left: PAD, right: PAD, top: opt.top ?? 760, bottom: opt.bottom ?? 420, flexDirection: 'column', alignItems: 'center', justifyContent: opt.justify || 'flex-end', gap: 18, textAlign: 'center' }, ...body));
}

function frames(s, i) {
  if (s.type === 'news') {
    const size = s.size || 104;
    // первая ступень сразу показывает первую строку целиком: зритель с первого кадра видит, о чём ролик
    // первый кадр ролика (i === 0) показывает заголовок целиком сразу: зритель с первой секунды понимает, о чём ролик
    const steps = i === 0 || s.whole ? [s.lines.length - 1] : s.lines.map((_, k) => k);
    return steps.map((k) => layer(s, s.lines.slice(0, k + 1).map((l) => line(l, size)), { kicker: i === 0, bottom: s.bottom, dim: s.dim }));   // s.bottom (по умолчанию 420) — опустить текст, если в кадре свой текст; s.dim 0–1 — затемнить кадр
  }
  if (s.type === 'num') return [layer(s, [
    caps(s.big, s.size || 270, OR, { lineHeight: 0.9 }),
    ser(s.sub || '', 66, '#fff', { textAlign: 'center', justifyContent: 'center' }),
    s.note ? h('div', { fontSize: 34, fontWeight: 600, color: 'rgba(255,255,255,0.8)', marginTop: 6, textAlign: 'center', justifyContent: 'center' }, s.note) : h('div', {})], { dim: 0.35, justify: 'center', top: 560 })];
  if (s.type === 'award') {
    const head = [caps(s.big, s.size || 200, Y, { lineHeight: 0.9 }), ser(s.sub || '', 60)];
    const rows = s.rows || [];
    return [0, ...rows.map((_, k) => k + 1)].map((k) => layer(s, [...head, ...rows.slice(0, k).map((r) =>
      caps(r, 54, '#fff', { borderTop: '3px solid rgba(255,255,255,0.6)', paddingTop: 14, marginTop: 8 }))], { dim: 0.45, justify: 'center', top: 520 }));
  }
  if (s.type === 'credits') return [layer(s, s.rows.map(([a, b]) => h('div', { flexDirection: 'column', alignItems: 'center', gap: 0 },
    ser(a, 40, Y), caps(b, 76, '#fff'))), { dim: 0.45, justify: 'center', top: 560 })];
  if (s.type === 'end') {
    // финал как поле стиля A: красно-оранжевый фон, тёмный знак AURA media, курсив + капс
    const lines = s.lines || ['полный разбор', 'auramedia.uz'];
    return [h('div', { width: W, height: H, background: OR, fontFamily: FONT, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 60 },
      h('div', { flexDirection: 'column', alignItems: 'center' }, { type: 'img', props: { src: LOGO_D, width: 720, height: 180 } }, ser('media', 110, INK, { textShadow: 'none', lineHeight: 1 })),
      h('div', { flexDirection: 'column', alignItems: 'center', gap: 6 }, ser(lines[0], 60, INK, { textShadow: 'none' }), caps(lines[1] || '', 110, '#fff', { textShadow: 'none' })))];
  }
  throw new Error('неизвестный тип ' + s.type);
}

const plan = []; let n = 0; const vpos = {};
for (const [i, s] of spec.shots.entries()) {
  const fr = frames(s, i);
  for (const [k, node] of fr.entries()) {
    n += 1; const file = `${String(n).padStart(2, '0')}.png`;
    const svg = await satori(node, { width: W, height: H, fonts });
    fs.writeFileSync(path.join(out, file), new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng());
    const t = Array.isArray(s.t) ? s.t[k] ?? s.t.at(-1) : (s.t || 1.5) / fr.length;
    const item = { file, t, shot: i, zoom: s.zoom ?? (s.type === 'end' ? 1.04 : 1.1) };
    if (s.video) { vpos[i] = vpos[i] ?? s.start; item.video = path.resolve(base, s.video.replace(/^~/, process.env.HOME)); item.start = vpos[i]; item.crop = s.crop || null; vpos[i] += t; }
    plan.push(item);
  }
}
fs.writeFileSync(path.join(out, 'journal.json'), JSON.stringify(plan, null, 1));
console.log(out, n, 'кадров', plan.reduce((a, p) => a + p.t, 0).toFixed(1), 'с');
