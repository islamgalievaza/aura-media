// «Журнал Aura» — вертикальный ролик 1080×1920 в стиле референсов Диеры (08.12.2026):
// журнальная страница, огромные слова поверх кадров, синий кадр-пауза, титры, финал на чёрном.
// Запуск: node tools/journal_short.mjs <ролик.json>  → <папка>/journal/NN.png + journal.json (длительности)
// Сборка видео: python3 -I tools/journal_short.py <ролик.json>
// JSON: { "out":"journal", "rubric":"Ролик дня · №001", "shots":[
//   {"type":"page","lines":["Как","Как спасти","…"],"t":0.45}                 — журнальная страница, фраза антиквой растёт по словам
//   {"type":"photo","image":"a.jpg","pos":"50% center","big":"FORTEBANK","sub":"…","t":1.3}
//   {"type":"photo","video":"~/…/id.mp4","start":46.0,"crop":[x,y,w,h] (доли кадра, по умолчанию центр без низа с субтитрами),"big":"…","subs":[…],"t":0.8}
//   {"type":"card","image":"a.jpg","lines":["…"],"t":1.2}                     — кадр карточкой на странице
//   {"type":"color","big":"ГРАН-ПРИ","sub":"MAD STARS 2026","t":1.4}
//   {"type":"facts","rows":[["Jolbors 2026","золото и серебро"],…],"t":0.6}    — строки появляются по одной
//   {"type":"credits","rows":[["бренд","ForteBank"],…],"t":1.6}
//   {"type":"end","lines":["полный разбор —","auramedia.uz"],"t":0.8} ] }
// Монтажная система v1 (Диера, 09.12.2026; Домик Клода/Бизнес/Aura Media/Монтажная система_v1):
//   subs — подпись нарастает ПО СЛОВАМ (время подписи делится между словами); "words": false — целой строкой
//   "echo": 3 — у photo с big: слово повторяется 2–3 раза стопкой (эхо), 1 раз за ролик
//   "stamp": "ТЕКСТ" — у photo/color/page: красный штамп-коллаж в конце кадра, 1 раз за ролик, в кульминации
//   "glitch": true — короткий сбой картинки (0,3 с) в начале кадра, 1 раз за ролик, на ключевом слове
//   color — кадр-пауза 1–2 с, не дольше: сборщик предупредит
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = (f) => fs.readFileSync(path.join(root, 'node_modules/@fontsource/inter-tight/files', f));
const fonts = [400, 500, 600, 700, 800, 900].flatMap((w) => [
  { name: 'ITL', weight: w, data: F(`inter-tight-latin-${w}-normal.woff`) },
  { name: 'ITC', weight: w, data: F(`inter-tight-cyrillic-${w}-normal.woff`) },
]);
const SERIF = '/System/Library/Fonts/Supplemental/Georgia.ttf';
if (fs.existsSync(SERIF)) fonts.push({ name: 'SER', weight: 400, data: fs.readFileSync(SERIF) });

const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const base = path.dirname(path.resolve(process.argv[2]));
const out = path.resolve(base, spec.out || 'journal');
fs.mkdirSync(out, { recursive: true });
const W = 1080, H = 1920, PAD = 72;
const C = { paper: '#efede6', ink: '#111418', faint: 'rgba(17,20,24,0.10)', blue: '#004aad', accent: spec.accent || '#f2d93b', black: '#0b0c0e' };
const h = (type, style, ...children) => ({ type, props: { style: { display: 'flex', ...style }, children: children.length === 1 ? children[0] : children } });
const img64 = (p) => `data:image/${p.endsWith('.png') ? 'png' : 'jpeg'};base64,${fs.readFileSync(p).toString('base64')}`;
const LOGO_D = img64(path.join(root, 'public/img/aura-word-dark.png'));
const LOGO_L = img64(path.join(root, 'public/img/aura-word-light.png'));
const FONT = 'ITL, ITC';
const RED = '#e0301e';
// штамп-коллаж: добавляется поверх готового кадра
const withStamp = (node, text) => {
  const kids = [].concat(node.props.children);
  kids.push(h('div', { position: 'absolute', left: 0, right: 0, top: 1080, justifyContent: 'center' },
    h('div', { border: `12px solid ${RED}`, borderRadius: 18, padding: '14px 40px', color: RED, fontSize: 96, fontWeight: 900,
      letterSpacing: -2, textTransform: 'uppercase', transform: 'rotate(-9deg)', backgroundColor: C.paper, whiteSpace: 'pre-wrap', textAlign: 'center' }, text)));
  return { ...node, props: { ...node.props, children: kids } };
};
// подпись по словам: ["а б в"] → ["а", "а б", "а б в"] c долями времени
const byWords = (subs, on) => subs.flatMap((x) => {
  if (!x || on === false) return [[x, 1]];
  const w = x.split(' '); return w.map((_, k) => [w.slice(0, k + 1).join(' '), 1 / w.length]);
});

const head = (dark) => h('div', { position: 'absolute', left: PAD, right: PAD, top: 90, justifyContent: 'space-between', alignItems: 'center' },
  h('div', { alignItems: 'flex-end', gap: 10 },
    { type: 'img', props: { src: dark ? LOGO_L : LOGO_D, width: 120, height: 30 } },
    h('div', { fontSize: 24, fontWeight: 500, color: dark ? '#fff' : C.ink, lineHeight: 1 }, 'media')),
  h('div', { fontSize: 24, fontWeight: 500, color: dark ? 'rgba(255,255,255,0.75)' : 'rgba(17,20,24,0.6)' }, spec.rubric || ''));

const FILL = 'Бренды Центральной Азии, их реклама и люди, которые её делают. Данные, рейтинги, разборы. Без платы за участие и без оценок за деньги. ';
const column = (x, y, w, n, size = 22) => h('div', { position: 'absolute', left: x, top: y, width: w, fontSize: size, lineHeight: 1.45, color: C.faint, fontFamily: FONT }, FILL.repeat(n));
const paper = (...kids) => h('div', { width: W, height: H, position: 'relative', background: C.paper, color: C.ink, fontFamily: FONT },
  column(PAD, 300, 520, 4), column(640, 260, 370, 6), column(PAD, 1260, 600, 3),
  h('div', { position: 'absolute', left: 640, top: 210, width: 240, height: 22, background: C.blue }),
  h('div', { position: 'absolute', left: 560, top: 1500, width: 380, height: 22, background: C.blue }),
  h('div', { position: 'absolute', left: PAD, top: 1505, fontSize: 30, fontWeight: 600, color: 'rgba(17,20,24,0.28)' }, 'что делают бренды'),
  head(false), ...kids);

const center = (style, ...kids) => h('div', { position: 'absolute', left: PAD, right: PAD, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', flexDirection: 'column', textAlign: 'center', ...style }, ...kids);

function photo(s, frame = {}) {
  // s.video — под кадр подставится живое видео (сборщик), здесь рисуем только прозрачный слой с текстом
  const full = s.video ? h('div', {}) : { type: 'img', props: { src: img64(path.join(base, s.image)), width: W, height: H, style: { position: 'absolute', left: 0, top: 0, width: W, height: H, objectFit: 'cover', objectPosition: s.pos || 'center' } } };
  return h('div', { width: W, height: H, position: 'relative', background: s.video ? 'transparent' : C.black, fontFamily: FONT }, full,
    h('div', { position: 'absolute', left: 0, right: 0, top: 0, height: 360, backgroundImage: 'linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0))' }),
    h('div', { position: 'absolute', left: 0, right: 0, bottom: 0, height: 700, backgroundImage: 'linear-gradient(rgba(0,0,0,0), rgba(0,0,0,0.6))' }),
    head(true),
    frame.big ? h('div', { position: 'absolute', left: PAD, right: PAD, bottom: frame.sub ? 430 : 300, justifyContent: 'center', flexDirection: 'column', alignItems: 'center' },
      ...Array.from({ length: frame.echo || 1 }, (_, k) => h('div', { fontSize: s.size || 168, fontWeight: 900, color: C.accent, letterSpacing: -6, lineHeight: 0.92, textTransform: 'uppercase', whiteSpace: 'pre-wrap', textAlign: 'center', opacity: [0.3, 0.6, 1][3 - (frame.echo || 1) + k] }, frame.big))) : h('div', {}),
    frame.sub ? h('div', { position: 'absolute', left: PAD, right: PAD, bottom: 330, justifyContent: 'center', textAlign: 'center', fontSize: 40, fontWeight: 500, color: '#fff' }, frame.sub) : h('div', {}));
}

function frames0(s) {
  if (s.type === 'page') return s.lines.map((l) => paper(center({}, h('div', { fontFamily: 'SER', fontSize: 84, lineHeight: 1.1, color: C.ink, textAlign: 'center' }, l))));
  if (s.type === 'photo') {
    const subs = s.subs || (s.sub ? [s.sub] : [null]);
    if (s.echo && s.big) { const e = Math.min(3, s.echo); return Array.from({ length: e }, (_, k) => [photo(s, { big: s.big, sub: subs[0], echo: k + 1 }), 1 / e]); }
    return byWords(subs, s.words).map(([sub, w]) => [photo(s, { big: s.big, sub }), w]);
  }
  if (s.type === 'card') {
    const pic = { type: 'img', props: { src: img64(path.join(base, s.image)), width: 860, height: 484, style: { objectFit: 'cover', objectPosition: s.pos || 'center' } } };
    return s.lines.map((l) => paper(center({ gap: 56 }, h('div', { border: '14px solid #fff', boxShadow: '0 30px 60px rgba(0,0,0,0.18)' }, pic),
      h('div', { fontFamily: 'SER', fontSize: 64, lineHeight: 1.15, color: C.ink, textAlign: 'center' }, l))));
  }
  if (s.type === 'color') return [h('div', { width: W, height: H, position: 'relative', background: C.blue, fontFamily: FONT }, head(true),
    center({ gap: 30 }, h('div', { fontSize: s.size || 190, fontWeight: 900, color: '#fff', letterSpacing: -7, lineHeight: 0.9 }, s.big),
      h('div', { fontSize: 46, fontWeight: 600, color: C.accent }, s.sub || '')))];
  if (s.type === 'facts') return s.rows.map((_, k) => paper(center({ gap: 44, alignItems: 'stretch' },
    ...s.rows.slice(0, k + 1).map(([a, b]) => h('div', { flexDirection: 'column', borderTop: `4px solid ${C.ink}`, paddingTop: 18, textAlign: 'left' },
      h('div', { fontSize: 60, fontWeight: 800, letterSpacing: -2 }, a), h('div', { fontSize: 40, color: C.blue, fontWeight: 600 }, b))))));
  if (s.type === 'credits') return [h('div', { width: W, height: H, position: 'relative', background: C.black, color: '#fff', fontFamily: FONT }, head(true),
    center({ gap: 40 }, ...s.rows.map(([a, b]) => h('div', { flexDirection: 'column', alignItems: 'center', gap: 6 },
      h('div', { fontSize: 28, color: 'rgba(255,255,255,0.55)', letterSpacing: 4, textTransform: 'uppercase' }, a),
      h('div', { fontSize: 58, fontWeight: 700 }, b)))))];
  if (s.type === 'end') return s.lines.map((l, k) => h('div', { width: W, height: H, position: 'relative', background: C.black, color: '#fff', fontFamily: FONT },
    center({ gap: 18 }, ...s.lines.slice(0, k + 1).map((x, j) => h('div', { fontSize: j === s.lines.length - 1 && k === j ? 76 : 44, fontWeight: j === s.lines.length - 1 ? 800 : 400, color: j === s.lines.length - 1 ? C.accent : '#fff' }, x))),
    h('div', { position: 'absolute', left: 0, right: 0, bottom: 140, justifyContent: 'center', fontSize: 26, color: 'rgba(255,255,255,0.5)' }, spec.rubric || '')));
  throw new Error('неизвестный тип ' + s.type);
}
function frames(s) {
  let fr = frames0(s).map((x) => (Array.isArray(x) ? x : [x, 1]));
  if (s.stamp) { // штамп «прилетает» на последней части последнего кадра
    const [node, w] = fr[fr.length - 1];
    fr = [...fr.slice(0, -1), [node, w * 0.45], [withStamp(node, s.stamp), w * 0.55]];
  }
  if (s.type === 'color' && (s.t || 1) > 2) console.warn(`⚠️ кадр-пауза «${s.big}» ${s.t} с: по системе монтажа не дольше 2 с`);
  return fr;
}

const plan = []; let n = 0; const vpos = {};
for (const [i, s] of spec.shots.entries()) {
  for (const [k, [node, wt]] of frames(s).entries()) {
    n += 1; const file = `${String(n).padStart(2, '0')}.png`;
    const svg = await satori(node, { width: W, height: H, fonts });
    fs.writeFileSync(path.join(out, file), new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng());
    const item = { file, t: +((s.t || 1) * wt).toFixed(3), shot: i, glitch: !!(s.glitch && k === 0), zoom: s.zoom ?? (s.type === 'photo' ? 1.08 : 1.03) };
    if (s.video) { vpos[i] = vpos[i] ?? s.start; item.video = path.resolve(base, s.video.replace(/^~/, process.env.HOME)); item.start = vpos[i]; item.crop = s.crop || null; vpos[i] += item.t; }
    plan.push(item);
  }
}
fs.writeFileSync(path.join(out, 'journal.json'), JSON.stringify(plan, null, 1));
console.log(out, n, 'кадров');
