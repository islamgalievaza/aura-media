// Слои текста для роликов Aura в стиле «Синий дуотон» (паспорт social/brand/Паспорт стиля Aura v1.0.md, 10.12.2026).
// Вызывает tools/aura_short.py: node tools/aura_short.mjs <jobs.json>
// jobs = [{ "out": "файл.png", "el": {...} }], el.kind:
//   grad  — затемнение кадра под текстом (#001a4d сверху и снизу)
//   stack — колонка текста: {top, align, items:[{k:"rub"|"big"|"sub"|"src"|"note"|"row", text, l, v, size, vis}]}
//           *слово* — акцент #9cc0ff (одно слово/число на кадр). vis:false — место занято, но не видно (для поэтапного появления)
//   cap   — субтитр: {words:[...], hi:номер текущего слова, top}
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = (f) => fs.readFileSync(path.join(root, 'node_modules/@fontsource/inter-tight/files', f));
const fonts = [500, 600, 700, 800].flatMap((w) => [
  { name: 'ITL', weight: w, data: F(`inter-tight-latin-${w}-normal.woff`) },
  { name: 'ITC', weight: w, data: F(`inter-tight-cyrillic-${w}-normal.woff`) },
]);
const W = 1080, H = 1920, FONT = 'ITL, ITC';
const SHADE = '#001a4d', LIGHT = '#d0e1ff', RUB = '#bcd3ff', ACC = '#9cc0ff';
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.flat().filter((c) => c !== null && c !== undefined && c !== false) } });

// «текст с *акцентом*» → куски со своим цветом; перенос строк — по словам
function rich(text, style) {
  const parts = String(text).split(/(\*[^*]+\*)/).filter(Boolean);
  const words = [];
  for (const p of parts) {
    const acc = p.startsWith('*') && p.endsWith('*');
    for (const w of p.replace(/^\*|\*$/g, '').split(/(\s+)/)) if (w.trim()) words.push({ w, acc });
  }
  return h('div', { flexWrap: 'wrap', ...style }, ...words.map((x, i) => h('span', { color: x.acc ? ACC : style.color || '#fff', marginRight: i < words.length - 1 ? '0.24em' : 0 }, x.w)));
}
const bigSize = (t) => { const n = String(t).replace(/\*/g, '').length; return n <= 7 ? 190 : n <= 10 ? 160 : n <= 14 ? 130 : n <= 22 ? 104 : n <= 34 ? 88 : 76; };

function item(it, align, colW = 928) {
  const op = it.vis === false ? 0 : 1, ta = align === 'center' ? 'center' : 'left', jc = align === 'center' ? 'center' : 'flex-start';
  const shadow = '0 2px 18px rgba(0,26,77,0.55)';
  if (it.k === 'rub') return rich(it.text, { opacity: op, fontSize: it.size || 40, fontWeight: 600, color: RUB, letterSpacing: -0.4, justifyContent: jc, textAlign: ta, textShadow: shadow });
  if (it.k === 'big') { const n = String(it.text).replace(/\*/g, '').length; const s = it.size || Math.min(bigSize(it.text), Math.floor(colW / Math.max(n, 4) / 0.56)); return rich(it.text, { opacity: op, fontSize: s, fontWeight: 800, color: '#fff', letterSpacing: -0.03 * s, lineHeight: 1.0, marginTop: 12, justifyContent: jc, textAlign: ta, textShadow: shadow }); }
  if (it.k === 'sub') return rich(it.text, { opacity: op, fontSize: it.size || 40, fontWeight: 500, color: 'rgba(255,255,255,0.9)', lineHeight: 1.22, marginTop: 22, justifyContent: jc, textAlign: ta, textShadow: shadow });
  if (it.k === 'note') return rich(it.text, { opacity: op, fontSize: it.size || 34, fontWeight: 500, color: LIGHT, lineHeight: 1.25, marginTop: 40, justifyContent: jc, textAlign: ta, textShadow: shadow });
  if (it.k === 'src') return rich(it.text, { opacity: op, fontSize: it.size || 24, fontWeight: 500, color: 'rgba(255,255,255,0.66)', lineHeight: 1.3, marginTop: 18, justifyContent: jc, textAlign: ta });
  if (it.k === 'row') return h('div', { opacity: op, justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '2px solid rgba(208,225,255,0.3)', paddingBottom: 20, marginTop: 34 },
    h('div', { fontSize: 38, fontWeight: 500, color: LIGHT, maxWidth: 470 }, it.l),
    rich(it.v, { fontSize: it.size || 64, fontWeight: 800, color: '#fff', letterSpacing: -1.8, justifyContent: 'flex-end' }));
  return null;
}

function el(e) {
  if (e.kind === 'grad') return h('div', { width: W, height: H, backgroundImage: `linear-gradient(180deg, ${SHADE}e6 0%, ${SHADE}a6 30%, ${SHADE}00 52%, ${SHADE}00 58%, ${SHADE}cc 76%, ${SHADE}f2 100%)` });
  if (e.kind === 'stack') return h('div', { width: W, height: H, position: 'relative', fontFamily: FONT },
    h('div', { position: 'absolute', left: e.left ?? 76, right: e.right ?? 76, top: e.top ?? 300, flexDirection: 'column' }, ...e.items.map((it) => item(it, e.align, W - (e.left ?? 76) - (e.right ?? 76)))));
  if (e.kind === 'cap') return h('div', { width: W, height: H, position: 'relative', fontFamily: FONT },
    h('div', { position: 'absolute', left: e.left ?? 76, right: e.right ?? 76, top: e.top ?? 1250, justifyContent: e.align === 'left' ? 'flex-start' : 'center', flexWrap: 'wrap' },
      ...e.words.map((w, i) => h('span', { fontSize: e.size || 62, fontWeight: 700, letterSpacing: -1.2, lineHeight: 1.1, margin: e.align === 'left' ? '0 16px 0 0' : '0 10px', color: i === e.hi ? ACC : '#fff', textShadow: `0 3px 0 ${SHADE}, 0 0 22px ${SHADE}` }, w))));
  throw new Error('неизвестный слой ' + e.kind);
}

const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const j of jobs) {
  const svg = await satori(el(j.el), { width: W, height: H, fonts });
  fs.writeFileSync(j.out, new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng());
}
console.log('слоёв:', jobs.length);
