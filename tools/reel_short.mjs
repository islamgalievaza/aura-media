// «Ролик по референсам Диеры» (09.12.2026): текст — главный герой.
// Огромное слово (1–2 слова, на всю ширину) + мелкая подпись, слова подписи появляются по одному в ритм.
// 2–3 цвета: белый, чёрный и один акцент ролика. Цветные кадры-паузы с огромной цифрой. Финал — одна фраза на чёрном.
// Первый кадр сразу сообщает новость: огромное слово + подпись целиком (без «угадайки»).
// Запуск: node tools/reel_short.mjs <ролик.json> (обычно через press_short.py, если в спеке "style":"ref")
// JSON: { "out":"press","style":"ref","accent":"#ff3b30","shots":[
//   {"video":"~/…/id.mp4","start":2,"crop":[x,y,w,h],"big":"ДРОППЕР","cap":"незнакомец просит снять за него деньги","t":2.2,"at":"top|middle"}
//   {"type":"field","big":"150 ГБ","cap":"интернета в месяц","t":1.4}          — кадр цвета акцента
//   {"type":"end","line":"полный разбор — на auramedia.uz","t":1.8} ]}
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = (f) => fs.readFileSync(path.join(root, 'node_modules/@fontsource/inter-tight/files', f));
const fonts = [500, 600, 800, 900].flatMap((w) => [
  { name: 'ITL', weight: w, data: F(`inter-tight-latin-${w}-normal.woff`) },
  { name: 'ITC', weight: w, data: F(`inter-tight-cyrillic-${w}-normal.woff`) },
]);
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const base = path.dirname(path.resolve(process.argv[2]));
const out = path.resolve(base, spec.out || 'press');
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (f.endsWith('.png')) fs.unlinkSync(path.join(out, f));
const W = 1080, H = 1920, FONT = 'ITL, ITC';
const A = spec.accent || '#ff3b30', INK = '#0b0b0c';
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.length === 1 ? children[0] : children } });
const LOGO = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'social/brand/aura-media-white.svg')).toString('base64');

// размер огромного слова — чтобы самая длинная строка заняла ~всю ширину
const bigSize = (txt, max = 340) => Math.min(max, Math.floor(960 / (Math.max(...txt.split("\n").map((l) => l.length)) * 0.74)));
const big = (txt, color, size) => h('div', { flexDirection: 'column', alignItems: 'center' },
  ...txt.split('\n').map((l) => h('div', { fontSize: size || bigSize(txt), fontWeight: 900, color, letterSpacing: -0.055 * (size || bigSize(txt)), lineHeight: 0.86, textTransform: 'uppercase' }, l)));
const cap = (words, n, color = '#fff') => h('div', { flexWrap: 'wrap', justifyContent: 'center', maxWidth: 820 },
  ...words.slice(0, n).map((w) => h('div', { fontSize: 44, fontWeight: 600, color, margin: '0 7px', lineHeight: 1.3, textShadow: '0 2px 14px rgba(0,0,0,0.6)' }, w)));

function onVideo(s, n) {
  const words = (s.cap || '').split(/\s+/).filter(Boolean);
  const top = s.at === 'top';
  return h('div', { width: W, height: H, position: 'relative', fontFamily: FONT },
    h('div', { position: 'absolute', left: 0, right: 0, bottom: 0, height: 900, backgroundImage: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.55))' }),
    s.big ? h('div', { position: 'absolute', left: 0, right: 0, top: top ? 260 : 700, justifyContent: 'center' }, big(s.big, s.bigColor || '#fff')) : h('div', {}),
    words.length ? h('div', { position: 'absolute', left: 0, right: 0, top: 1330, justifyContent: 'center' }, cap(words, n)) : h('div', {}));
}
function field(s, n) {
  const words = (s.cap || '').split(/\s+/).filter(Boolean);
  return h('div', { width: W, height: H, background: s.color || A, fontFamily: FONT, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 },
    big(s.big, s.bigColor || '#fff'), words.length ? cap(words, n, s.capColor || '#fff') : h('div', {}));
}
function end(s, n) {
  const words = (s.line || 'полный разбор — на auramedia.uz').split(/\s+/);
  return h('div', { width: W, height: H, background: INK, fontFamily: FONT, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 60 },
    cap(words, n), n >= words.length ? { type: 'img', props: { src: LOGO, width: 300, height: 137 } } : h('div', { height: 137 }));
}

const plan = []; let k = 0; const vpos = {};
for (const [i, s] of spec.shots.entries()) {
  const type = s.type || 'video';
  const words = ((type === 'end' ? s.line : s.cap) || '').split(/\s+/).filter(Boolean).length;
  // ступени: слова подписи по одному (в первом кадре ролика — сразу целиком, чтобы новость читалась с 1-й секунды)
  const steps = i === 0 || !words ? [Math.max(words, 1)] : Array.from({ length: words }, (_, j) => j + 1);
  const T = s.t || 1.5, reveal = Math.min(0.24, (T * 0.6) / steps.length);
  for (const [j, n] of steps.entries()) {
    const node = type === 'field' ? field(s, n) : type === 'end' ? end(s, n) : onVideo(s, n);
    k += 1; const file = `${String(k).padStart(2, '0')}.png`;
    const svg = await satori(node, { width: W, height: H, fonts });
    fs.writeFileSync(path.join(out, file), new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng());
    const t = j === steps.length - 1 ? +(T - reveal * (steps.length - 1)).toFixed(3) : reveal;
    const item = { file, t, shot: i, zoom: s.zoom ?? 1.06 };
    if (s.video) { vpos[i] = vpos[i] ?? s.start; item.video = path.resolve(base, s.video.replace(/^~/, process.env.HOME)); item.start = vpos[i]; item.crop = s.crop || null; vpos[i] += t; }
    plan.push(item);
  }
}
fs.writeFileSync(path.join(out, 'journal.json'), JSON.stringify(plan, null, 1));
console.log(out, k, 'кадров', plan.reduce((a, p) => a + p.t, 0).toFixed(1), 'с');
