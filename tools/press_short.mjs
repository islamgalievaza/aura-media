// «Пресс-ролик» Aura Media v1 (09.12.2026, по замечаниям Диеры к «Журналу»):
// с первого кадра понятно, о чём ролик (заголовок-новость поверх самого сильного кадра),
// крупный текст в центре кадра, ключевые слова на жёлтой плашке, склейки в ритм музыки,
// без шаблонного логотипа на каждом кадре — фирменный знак AURA только в финале.
// Запуск: node tools/press_short.mjs <ролик.json> → <папка>/press/NN.png + press/journal.json
// Сборка видео: python3 -I tools/press_short.py <ролик.json> [--music трек.mp3]
// JSON: { "out":"press", "kicker":"КАЗАХСТАН · РЕКЛАМА", "shots":[
//   {"type":"news","video":"~/…/id.mp4","start":7,"crop":[x,y,w,h],"lines":["ЛЮДИ ЖИВОЙ ЦЕПЬЮ","*СПАСЛИ СОБАКУ*"],"t":[0.9,1.1]}
//        — строки добавляются по одной; t — длительность каждой ступени (число или массив); *слово* — жёлтая плашка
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
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const base = path.dirname(path.resolve(process.argv[2]));
const out = path.resolve(base, spec.out || 'press');
fs.mkdirSync(out, { recursive: true });
const W = 1080, H = 1920, PAD = 70, FONT = 'ITL, ITC';
const Y = spec.accent || '#ffd60a', INK = '#0b0c0e';
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.length === 1 ? children[0] : children } });
const img64 = (p) => `data:image/${p.endsWith('.png') ? 'png' : 'jpeg'};base64,${fs.readFileSync(p).toString('base64')}`;
const LOGO = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'social/brand/aura-media-white.svg')).toString('base64');

// строка с *выделением*: выделенные слова на жёлтой плашке, остальные — белые с тенью
function line(text, size) {
  const parts = text.split(/(\*[^*]+\*)/).filter(Boolean);
  return h('div', { flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 0, rowGap: 10 },
    ...parts.flatMap((p) => {
      const hi = p.startsWith('*');
      const st = { padding: '2px 16px 8px', margin: '0 8px', fontSize: size, fontWeight: 900, lineHeight: 1.02, letterSpacing: -2 };
      // выделенная фраза — одной плашкой; обычные слова по одному, чтобы строка переносилась
      return hi ? [h('div', { ...st, background: Y, color: INK }, p.slice(1, -1))]
        : p.trim().split(/\s+/).map((w) => h('div', { ...st, padding: '2px 0 8px', margin: '0 11px', color: '#fff', textShadow: '0 4px 24px rgba(0,0,0,0.55)' }, w));
    }));
}
const kicker = () => spec.kicker ? h('div', { position: 'absolute', left: PAD, top: 150, alignItems: 'center', gap: 14, background: 'rgba(11,12,14,0.78)', padding: '12px 22px', borderRadius: 6 },
  h('div', { width: 16, height: 16, borderRadius: 8, background: '#ff3b30' }),
  h('div', { color: '#fff', fontSize: 36, fontWeight: 800, letterSpacing: 1 }, spec.kicker)) : h('div', {});

// слой поверх видео: затемнение сверху и снизу, текст в средней-нижней трети (выше интерфейса Reels)
function layer(s, body, opt = {}) {
  const still = s.image ? { type: 'img', props: { src: img64(path.join(base, s.image)), width: W, height: H, style: { position: 'absolute', left: 0, top: 0, width: W, height: H, objectFit: 'cover', objectPosition: s.pos || 'center' } } } : h('div', {});
  return h('div', { width: W, height: H, position: 'relative', background: s.video ? 'transparent' : INK, fontFamily: FONT }, still,
    h('div', { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, background: opt.dim ? `rgba(0,0,0,${opt.dim})` : 'transparent' }),
    h('div', { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1100, backgroundImage: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.72))' }),
    opt.kicker ? kicker() : h('div', {}),
    h('div', { position: 'absolute', left: PAD, right: PAD, top: opt.top ?? 760, bottom: 420, flexDirection: 'column', alignItems: 'center', justifyContent: opt.justify || 'flex-end', gap: 18, textAlign: 'center' }, ...body));
}

function frames(s, i) {
  if (s.type === 'news') {
    const size = s.size || 104;
    // первая ступень сразу показывает первую строку целиком: зритель с первого кадра видит, о чём ролик
    // первый кадр ролика (i === 0) показывает заголовок целиком сразу: зритель с первой секунды понимает, о чём ролик
    const steps = i === 0 || s.whole ? [s.lines.length - 1] : s.lines.map((_, k) => k);
    return steps.map((k) => layer(s, s.lines.slice(0, k + 1).map((l) => line(l, size)), { kicker: i === 0 }));
  }
  if (s.type === 'num') return [layer(s, [
    h('div', { fontSize: s.size || 230, fontWeight: 900, color: Y, letterSpacing: -10, lineHeight: 0.9, textShadow: '0 6px 30px rgba(0,0,0,0.5)' }, s.big),
    h('div', { fontSize: 66, fontWeight: 800, color: '#fff', lineHeight: 1.05, textAlign: 'center', justifyContent: 'center' }, s.sub || ''),
    s.note ? h('div', { fontSize: 36, fontWeight: 600, color: 'rgba(255,255,255,0.8)', marginTop: 6, textAlign: 'center', justifyContent: 'center' }, s.note) : h('div', {})], { dim: 0.35, justify: 'center', top: 560 })];
  if (s.type === 'award') {
    const head = [h('div', { fontSize: s.size || 170, fontWeight: 900, color: Y, letterSpacing: -7, lineHeight: 0.9 }, s.big),
      h('div', { fontSize: 54, fontWeight: 800, color: '#fff' }, s.sub || '')];
    const rows = s.rows || [];
    return [0, ...rows.map((_, k) => k + 1)].map((k) => layer(s, [...head, ...rows.slice(0, k).map((r) =>
      h('div', { fontSize: 50, fontWeight: 800, color: '#fff', borderTop: '3px solid rgba(255,255,255,0.5)', paddingTop: 12, marginTop: 8 }, r))], { dim: 0.45, justify: 'center', top: 520 }));
  }
  if (s.type === 'credits') return [layer(s, s.rows.map(([a, b]) => h('div', { flexDirection: 'column', alignItems: 'center', gap: 2 },
    h('div', { fontSize: 28, fontWeight: 700, color: Y, textTransform: 'uppercase', letterSpacing: 3 }, a),
    h('div', { fontSize: 64, fontWeight: 900, color: '#fff', letterSpacing: -2 }, b))), { dim: 0.4, justify: 'center', top: 560 })];
  if (s.type === 'end') {
    // финал: настоящий знак AURA media крупно, без шаблонной шапки
    const lines = s.lines || ['полный разбор', 'auramedia.uz'];
    return [h('div', { width: W, height: H, background: INK, fontFamily: FONT, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 70 },
      { type: 'img', props: { src: LOGO, width: 760, height: 347 } },
      h('div', { flexDirection: 'column', alignItems: 'center', gap: 8 },
        h('div', { fontSize: 44, fontWeight: 500, color: 'rgba(255,255,255,0.75)' }, lines[0]),
        h('div', { fontSize: 76, fontWeight: 900, color: Y, letterSpacing: -2 }, lines[1] || '')))];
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
