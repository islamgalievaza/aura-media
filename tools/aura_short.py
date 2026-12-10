#!/usr/bin/env python3
"""Ролик Aura Media в стиле «Синий дуотон» (паспорт social/brand/Паспорт стиля Aura v1.0.md; образец — «Сколько стоит реклама: Супербоул», 10.12.2026).

  python3 -I tools/aura_short.py <папка ролика>/aura-spec.json   →  <папка>/short.mp4 и <папка>/short-sheet.jpg (лист кадров для проверки)

Что делает сам: кадры во весь экран 9:16 (реклама в родном цвете, дуотон — только кадры-подложки), текст по паспорту
(Inter Tight, рубрика #bcd3ff, акцент *слово* #9cc0ff), субтитры по словам (текущее слово — акцент), музыка Aura по "mood"
тихо под голосом, громкость −14 LUFS и в конце — пэкшот Aura (логотип, t.me/auramedia_asia, «Подписывайтесь на наш Telegram-канал»).

Спека (пути — от папки спеки, ~ можно):
{
 "mood": "news" | "fashion" | "cinema",          музыка: AI Pulse / AI Runway / AI Cinema
 "tempo": 1.0,                                    ускорение голоса (1.0–1.12)
 "cap_fix": {"суммов": "сумов"},                  поправки слов в субтитрах (Whisper пишет цифры — это хорошо)
 "cap_top": 1250,                                  высота субтитров; 1330 — если на 1200–1300 px свой текст рекламы
 "segments": [
  {"voice": "voice/dayana-1.mp3", "shots": [      голос + кадры; кадр начинается со слова "from" ("слово" или "слово#2"), первый — с 0
     {"video": "~/…/id.mp4", "start": 12.0, "x": 0.5, "duo": false, "text": [ … ]},
     {"image": "кадр.jpg", "duo": true, "text": [ … ]},
     {"video": "…", "start": 1, "fit": "frame", "text": [ … ]}    РЕКЛАМА В РАМКЕ (правило Азамата 10.12.2026: наш текст не закрывает чужую рекламу):
                                                                   ролик целиком в рамке, по краям — его же кадр в тёмном дуотоне; заголовки и
                                                                   субтитры только вне рамки. Узкий ролик — справа, текст колонкой слева;
                                                                   широкий/квадратный — снизу, текст сверху. "fit":"height" = то же самое.
                                                                   "pos": right | left | bottom | top — где рамка; выбирай по кадру, чтобы было понятнее.
                                                                   Кадры, где видно саму рекламу бренда в родном цвете, делаем ТОЛЬКО так.
     {"type": "field", "color": "blue" | "shade", "from": "делим", "text": [ … ]},
     {"type": "pack", "from": "подписывайтесь"}      пэкшот под концовку голоса (если его нет — пэкшот 3,5 с добавится после голоса)
  ]},
  {"clip": {"video": "…mp4", "start": 44.4, "end": 52.6, "rub": "Lay’s · Super Bowl LX", "title": "Отец отдаёт ферму дочери",
            "credit": "Видео: Lay’s · перевод Aura Media", "sub": [[3.6, 5.6, "Теперь это твоя ферма."]]}},   живая вырезка со своим звуком
  {"pause": 3, "text": [ … ]}                       честная пауза (только «Угадай бренд»): синий кадр и отсчёт 3-2-1 по 1 с
 ]
}
text — строки сверху вниз (верх 300 px): {"k": "rub"|"big"|"sub"|"note"|"src"|"row", "text": "…", "l": "…", "v": "…", "at": "слово" | секунды}
 rub — рубрика · big — огромная цифра/слово (*акцент*) · sub — пояснение · note — термин со звёздочкой · src — источник мелко · row — строка сметы (l слева, v справа).
 "at" — когда строка появляется (по слову голоса); без него строки выходят друг за другом в первые 0,5 с.
from/at пишутся так, как слово в <голос>.words.json (Whisper пишет числа цифрами: "30", "125"; второе вхождение — "это#2").
Слова голоса: <голос>.words.json рядом с mp3 ([{"w","s","e"}]); если файла нет — Whisper (mlx_whisper) сделает его сам.
"""
import json, os, pathlib, re, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
FF = shutil.which("ffmpeg") or str(pathlib.Path.home() / ".local/bin/ffmpeg")
FPS = 30
SHADE, BLUE = "0x001a4d", "0x004aad"
DUO = "format=gray,eq=contrast=1.18:brightness=-0.04,format=rgb24,lutrgb=r='val*208/255':g='26+val*199/255':b='77+val*178/255'"
MOODS = {"news": "AI Pulse.mp3", "fashion": "AI Runway.mp3", "cinema": "AI Cinema.mp3"}
PACK = ROOT / "social/brand/packshot-aura-v1.2.mp4"
PACK_LEN = 3.5

spec_p = pathlib.Path(sys.argv[1]).resolve(); BASE = spec_p.parent
spec = json.loads(spec_p.read_text(encoding="utf-8"))
P = lambda s: pathlib.Path(os.path.expanduser(s)) if str(s).startswith("~") or str(s).startswith("/") else BASE / s
TMP = pathlib.Path(tempfile.mkdtemp(prefix="aura-short-"))
TEMPO = float(spec.get("tempo", 1.0))
FIX = spec.get("cap_fix", {"суммов": "сумов", "суммы": "сумы"})
CAP_TOP = int(spec.get("cap_top", 1250))   # 1330 — если внизу кадра свой текст рекламы (ниже нельзя: граница безопасной зоны 1402)

def ff(*a): subprocess.run([FF, "-nostdin", "-loglevel", "error", "-y", *map(str, a)], check=True)
def dur(p): return float(subprocess.run([shutil.which("ffprobe") or FF.replace("ffmpeg", "ffprobe"), "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout.strip())
def has_audio(p): return "audio" in subprocess.run([shutil.which("ffprobe") or FF.replace("ffmpeg", "ffprobe"), "-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout
norm = lambda w: re.sub(r"[^а-яёa-z0-9ўқғҳʼ'-]", "", w.replace("́", "").lower()).replace("ё", "е").strip("-")

# ---------- слова голоса
def words_for(mp3):
    wj = mp3.with_suffix(".words.json")
    if not wj.exists():
        exe = shutil.which("mlx_whisper")
        cmd = [exe] if exe else ([shutil.which("uvx"), "--from", "mlx-whisper", "mlx_whisper"] if shutil.which("uvx") else None)
        if not cmd: sys.exit(f"⛔ нет {wj.name} и нет mlx_whisper — расшифруй голос Whisper'ом (hooks.md) и положи слова рядом")
        subprocess.run(cmd + [str(mp3), "--model", "mlx-community/whisper-large-v3-turbo", "--language", "ru", "--word-timestamps", "True",
                              "--output-format", "json", "--output-dir", str(TMP)], check=True, capture_output=True)
        j = json.loads((TMP / (mp3.stem + ".json")).read_text())
        ws = [{"w": w["word"].strip(), "s": w["start"], "e": w["end"]} for sg in j["segments"] for w in sg.get("words", [])]
        wj.write_text(json.dumps(ws, ensure_ascii=False, indent=0))
    ws = []
    for w in json.loads(wj.read_text()):
        if ws and w["w"].startswith("-"): ws[-1] = {**ws[-1], "w": ws[-1]["w"] + w["w"], "e": w["e"]}   # «Телеграм» + «-канале»
        elif norm(w["w"]): ws.append(w)
    return ws

def find(words, key, after=0.0):
    k, n = (key.split("#") + ["1"])[:2]; k = norm(k); hits = [w for w in words if norm(w["w"]) == k and w["s"] >= after - 0.01]
    if len(hits) < int(n): sys.exit(f"⛔ слово «{key}» не найдено в голосе — проверь from/at в спеке")
    return hits[int(n) - 1]["s"]

# ---------- слои текста (node tools/aura_short.mjs)
JOBS, CACHE = [], {}
def vsize(p):
    r = subprocess.run([shutil.which("ffprobe") or FF.replace("ffmpeg", "ffprobe"), "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                        "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout.strip().split(",")
    return int(r[0]), int(r[1])
def framed(sh): return sh.get("fit") in ("frame", "height") and (sh.get("video") or sh.get("image"))
def frame_box(sh):
    """где стоит реклама (x, y, w, h) и куда можно текст: (left, right, top) колонки и стиль субтитров"""
    w, h = vsize(P(sh.get("video") or sh.get("image"))); a = w / h
    pos = sh.get("pos") or ("right" if a < 0.8 else "bottom")   # right | left — узкий; bottom | top — широкий
    if pos in ("right", "left"):   # узкий: сбоку, во всю безопасную высоту, текст колонкой с другой стороны
        bh = 1180; bw = int(bh * a) // 2 * 2
        if bw > 520: bw = 520; bh = int(bw / a) // 2 * 2
        y = 210
        if pos == "right":
            x = 1015 - bw; L, R = 65, 1080 - (x - 40)
        else:
            x = 65; L, R = x + bw + 40, 65
        col = {"left": L, "right": R, "top": 300}
        cap = {"left": L, "right": R, "top": y + bh - 190, "align": "left", "size": 52}
    else:         # широкий или квадратный: снизу (текст сверху) или сверху (текст снизу)
        bw = 1080; bh = int(bw / a) // 2 * 2          # широкий — во всю ширину экрана, крупно
        if bh > 700: bh = 700; bw = int(bh * a) // 2 * 2
        x = (1080 - bw) // 2 // 2 * 2
        if pos == "top":
            y = 300; col = {"left": 76, "right": 76, "top": y + bh + 50}; cap = {"top": 1250}
            return (x, y, bw, bh), col, cap
        y = 1210 - bh
        col = {"left": 76, "right": 76, "top": 300}
        cap = {"top": 1250}
    return (x, y, bw, bh), col, cap

def layer(el):
    key = json.dumps(el, ensure_ascii=False, sort_keys=True)
    if key not in CACHE:
        CACHE[key] = TMP / f"l{len(CACHE):04d}.png"; JOBS.append({"out": str(CACHE[key]), "el": el})
    return CACHE[key]

def text_layers(items, rel_at, top=300, align="left", col=None):
    """поэтапное появление: слой k = строки 0..k видимы, остальные занимают место невидимо"""
    out, auto = [], [0.0, 0.08, 0.3, 0.45, 0.55, 0.65, 0.75, 0.85]
    times = [rel_at(it["at"]) if "at" in it else auto[min(i, len(auto) - 1)] for i, it in enumerate(items)]
    order = sorted(range(len(items)), key=lambda i: times[i])
    shown = set()
    for i in order:
        shown.add(i)
        its = [{**{k: v for k, v in it.items() if k != "at"}, "vis": j in shown} for j, it in enumerate(items)]
        out.append((layer({"kind": "stack", "top": top, "align": align, "items": its, **(col or {})}), max(times[i], 0.0), True))
    return out

# ---------- субтитры
def cap_word(w):
    w = w.replace("́", "")
    for a, b in FIX.items(): w = re.sub(rf"\b{a}\b", b, w)
    return w.rstrip(".,:;")
def groups(ws, tf, hard_end):
    gs, cur = [], []
    for w in ws:
        cur.append(w)
        if len(cur) == 3 or w["w"].rstrip("»")[-1:] in ".,:—?!" or (len(cur) == 2 and len("".join(x["w"] for x in cur)) > 16):
            gs.append(cur); cur = []
    if cur: gs.append(cur)
    out = []
    for gi, g in enumerate(gs):
        e = min(tf(gs[gi + 1][0]["s"]), tf(g[-1]["e"]) + 0.6) if gi + 1 < len(gs) else min(tf(g[-1]["e"]) + 0.6, hard_end)
        txt = [cap_word(x["w"]) for x in g]
        for wi, x in enumerate(g):
            s = tf(x["s"]) if wi else tf(g[0]["s"]); en = tf(g[wi + 1]["s"]) if wi + 1 < len(g) else e
            out.append((s, en, {"kind": "cap", "words": txt, "hi": wi, "top": CAP_TOP}))
    return out

# ---------- сборка таймлайна
segs = spec["segments"]
if not any(sh.get("type") == "pack" for sg in segs for sh in sg.get("shots", [])): segs = segs + [{"tail_pack": True}]
SHOTS, CAPS, AUDIO, T = [], [], [], 0.0   # SHOTS: (start, dur, base, layers)
for si, sg in enumerate(segs):
    last_voice = not any("voice" in x for x in segs[si + 1:])
    if "voice" in sg:
        mp3 = P(sg["voice"]); ws = words_for(mp3); vlen = dur(mp3) / TEMPO
        seg_len = vlen + (0.9 if last_voice else 0.25)
        tf = lambda s, T=T: T + 0.15 + s / TEMPO
        AUDIO.append(("voice", mp3, T + 0.15))
        starts = [0.0 if i == 0 and not sh.get("from") else find(ws, sh["from"]) for i, sh in enumerate(sg["shots"])]
        for i, sh in enumerate(sg["shots"]):
            a = T if i == 0 else tf(starts[i]) - 0.05
            b = (tf(starts[i + 1]) - 0.05) if i + 1 < len(sg["shots"]) else T + seg_len
            rel = lambda x, a=a: (float(x) if isinstance(x, (int, float)) else tf(find(ws, x)) - a)
            lay = []
            col = None
            if framed(sh):
                sh = {**sh, "_box": frame_box(sh)}; col = {k: v for k, v in sh["_box"][1].items() if k != "top"}
            elif sh.get("type") != "pack" and (sh.get("video") or sh.get("image")) and sh.get("grad", True): lay.append((layer({"kind": "grad"}), 0.0, False))
            if sh.get("text"): lay += text_layers(sh["text"], rel, sh.get("top", 300), sh.get("align", "left"), col)
            SHOTS.append((round(a, 3), round(b - a, 3), sh, lay))
        CAPS.extend(groups(ws, tf, T + seg_len))
        T += seg_len
    elif "clip" in sg:
        c = sg["clip"]; L = float(c["end"]) - float(c["start"])
        lay = text_layers([x for x in [{"k": "rub", "text": c.get("rub", "")}, {"k": "sub", "text": c.get("title", ""), "size": 52}] if x["text"]], lambda x: float(x), top=390)
        if c.get("credit"): lay.append((layer({"kind": "stack", "top": 1218, "items": [{"k": "src", "text": c["credit"]}]}), 0.0, False))
        SHOTS.append((round(T, 3), round(L, 3), {"type": "clip", **c}, lay))
        for s, e, line in c.get("sub", []): CAPS.append((T + s, T + e, {"kind": "cap", "words": line.split(), "hi": -1}))
        if has_audio(P(c["video"])): AUDIO.append(("clip", c, T))
        T += L + 0.25
    elif "pause" in sg:
        n = int(sg["pause"]); lay = text_layers(sg.get("text", []), lambda x: float(x))
        for k in range(n):
            lay.append((layer({"kind": "stack", "top": 760, "align": "center", "items": [{"k": "big", "text": f"*{n - k}*", "size": 300}]}), float(k), "until", float(k + 1)))
        SHOTS.append((round(T, 3), float(n), {"type": "field", "color": "blue"}, lay)); T += n
    elif sg.get("tail_pack"):
        SHOTS.append((round(T, 3), PACK_LEN, {"type": "pack"}, [])); T += PACK_LEN
END = round(T, 2)

# субтитры: у кадра с рекламой в рамке — своё место (вне рамки)
SHOT_CAPS = []
for a, d, sh, lay in SHOTS:
    st = sh["_box"][2] if sh.get("_box") else {}
    SHOT_CAPS.append([(max(s - a, 0), min(e - a, d), layer({**el, **st})) for s, e, el in CAPS if s < a + d and e > a])
(TMP / "jobs.json").write_text(json.dumps(JOBS, ensure_ascii=False))
subprocess.run(["node", str(ROOT / "tools/aura_short.mjs"), str(TMP / "jobs.json")], check=True, cwd=ROOT)

# ---------- каждый кадр отдельно: подложка + слои текста + субтитры
def base_args(sh, d):
    cover = f"scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920:(iw-1080)*{sh.get('x', 0.5)}:(ih-1920)*{sh.get('y', 0.5)}"
    if sh.get("type") == "pack":
        return ["-i", str(PACK)], f"[0:v]fps={FPS},tpad=stop_mode=clone:stop_duration={d},trim=duration={d},setpts=PTS-STARTPTS,setsar=1"
    if sh.get("type") == "field":
        return ["-f", "lavfi", "-i", f"color=c={BLUE if sh.get('color', 'blue') == 'blue' else SHADE}:s=1080x1920:r={FPS}:d={d}"], "[0:v]setsar=1"
    if sh.get("type") == "clip":
        return ["-f", "lavfi", "-i", f"color=c={SHADE}:s=1080x1920:r={FPS}:d={d}", "-ss", str(sh["start"]), "-t", str(d), "-i", str(P(sh["video"]))], \
            f"[1:v]scale=1080:-2,fps={FPS},setsar=1[cv];[0:v][cv]overlay=0:(H-h)/2+20:shortest=1,setsar=1"
    if sh.get("_box"):   # реклама в рамке в родном цвете, вокруг — её кадр в тёмном размытом дуотоне
        (x, y, bw, bh), _, _ = sh["_box"]
        inp = ["-loop", "1", "-t", str(d + 0.1), "-i", str(P(sh["image"]))] if sh.get("image") else ["-ss", str(sh.get("start", 0)), "-t", str(d + 0.1), "-i", str(P(sh["video"]))]
        return inp, (f"[0:v]fps={FPS},split=2[ga][gb];[ga]{cover},{DUO},boxblur=18:2,eq=brightness=-0.22[gg];[gb]scale={bw}:{bh}:flags=lanczos,setsar=1[gf];"
                     f"[gg][gf]overlay={x}:{y},drawbox=x={x - 3}:y={y - 3}:w={bw + 6}:h={bh + 6}:color=0x9cc0ff@0.55:t=3,trim=duration={d},setpts=PTS-STARTPTS,setsar=1")
    if sh.get("image"):
        return ["-loop", "1", "-t", str(d), "-i", str(P(sh["image"]))], f"[0:v]{cover},fps={FPS}" + (f",{DUO}" if sh.get("duo") else "") + ",setsar=1"
    return ["-ss", str(sh.get("start", 0)), "-t", str(d + 0.1), "-i", str(P(sh["video"]))], f"[0:v]{cover},fps={FPS}" + (f",{DUO}" if sh.get("duo") else "") + f",trim=duration={d},setpts=PTS-STARTPTS,setsar=1"

clips = []
for k, ((a, d, sh, lay), caps) in enumerate(zip(SHOTS, SHOT_CAPS)):
    args, flt = base_args(sh, d)
    n0 = args.count("-i"); fl = [flt + "[v0]"]; cur = "v0"
    items = [(png, t0, fade, None) if len(L) == 3 else (L[0], L[1], False, L[3]) for L in lay for png, t0, fade in [L[:3]]]
    for j, (png, t0, fade, until) in enumerate(items + [(png, s, False, e) for s, e, png in caps]):
        args += ["-loop", "1", "-t", f"{d:.3f}", "-i", str(png)]; ii = n0 + j
        src = f"[{ii}:v]format=rgba" + (f",fade=in:st={t0:.2f}:d=0.25:alpha=1" if fade else "") + f"[p{j}]"
        en = f":enable='between(t,{t0:.3f},{until:.3f})'" if until is not None else (f":enable='gte(t,{t0:.3f})'" if not fade else "")
        fl.append(src); fl.append(f"[{cur}][p{j}]overlay=0:0{en}[v{j + 1}]"); cur = f"v{j + 1}"
    out = TMP / f"c{k:03d}.mp4"
    ff(*args, "-filter_complex", ";".join(fl) + f";[{cur}]format=yuv420p[o]", "-map", "[o]", "-t", f"{d:.3f}", "-r", FPS,
       "-c:v", "libx264", "-crf", "18", "-preset", "fast", out)
    clips.append(out)

# ---------- звук: голос, звук вырезки, музыка Aura под голосом, −14 LUFS
mus = ROOT / "social/music" / MOODS.get(spec.get("mood", "news"), "AI Pulse.mp3")
args, f, vo = [], [], []
for i, (kind, src, off) in enumerate(AUDIO):
    if kind == "voice":
        args += ["-i", str(src)]
        f.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,atempo={TEMPO},highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=90,adelay={int(off*1000)}|{int(off*1000)}[a{i}]")
    else:
        L = float(src["end"]) - float(src["start"])
        args += ["-ss", str(src["start"]), "-t", f"{L:.2f}", "-i", str(P(src["video"]))]
        f.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d=0.15,afade=t=out:st={L - 0.3:.2f}:d=0.3,volume=-1dB,adelay={int(off*1000)}|{int(off*1000)}[a{i}]")
    vo.append(f"[a{i}]")
mi = len(AUDIO); args += ["-stream_loop", "-1", "-i", str(mus)]
mute = "+".join(f"between(t,{off - 0.15:.2f},{off + float(s['end']) - float(s['start']) + 0.1:.2f})" for k, s, off in AUDIO if k == "clip") or "0"
f.append(f"{''.join(vo)}amix=inputs={len(vo)}:normalize=0,apad,atrim=0:{END}[vo];[vo]asplit=2[vo1][vo2]")
f.append(f"[{mi}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{END},volume=enable='{mute}':volume=0,volume=-16dB,afade=t=out:st={END - 1.2:.2f}:d=1.2[bed]")
f.append("[bed][vo2]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[bd];[vo1][bd]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[mix]")
ff(*args, "-filter_complex", ";".join(f), "-map", "[mix]", "-t", END, TMP / "mix.wav")

# ---------- склейка
cat = TMP / "list.txt"; cat.write_text("".join(f"file '{c}'\n" for c in clips))
out = BASE / "short.mp4"
ff("-f", "concat", "-safe", "0", "-i", cat, "-i", TMP / "mix.wav", "-map", "0:v", "-map", "1:a", "-t", END,
   "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-maxrate", "7M", "-bufsize", "14M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out)
ff("-i", out, "-vf", "fps=1,scale=180:-2,tile=10x" + str(max(1, -(-int(END) // 10))), "-frames:v", "1", BASE / "short-sheet.jpg")
shutil.rmtree(TMP, ignore_errors=True)
print(out, f"{END:.1f} с, кадров {len(SHOTS)} — посмотри short-sheet.jpg")
