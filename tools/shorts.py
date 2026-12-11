#!/usr/bin/env python3
"""YouTube Shorts Aura Media из карусели (те же кадры, формат 9:16).

  python3 -I tools/shorts.py aura <папка>/aura-spec.json  — ЕДИНСТВЕННЫЙ формат с 10.12.2026: стиль «Синий дуотон» + пэкшот (tools/aura_short.py, АВТОЗАДАЧИ §11)
  python3 -I tools/shorts.py press <spec>                 — старый «Пресс-ролик» (оранжевый Asterisk) ОТКЛЮЧЁН решением Азамата 10.12.2026; spec с "segments" собирается как aura
  python3 -I tools/shorts.py journal <journal-spec.json> — прежний формат «Журнал Aura» (живое видео + текст, см. АВТОЗАДАЧИ §11):
                                                       ролик <папка>/short.mp4 и кадры для бота в <папка>/short/; номер рубрики ставится сам
  python3 -I tools/shorts.py make <карусель.json>      — запасной простой формат: кадры карусели 9:16 → <папка>/short.mp4
  python3 -I tools/shorts.py upload <папка> "<название>" "<описание>"
                                                       — загрузить СКРЫТЫМ (unlisted), id в <папка>/short.json
  python3 -I tools/shorts.py local <папка> "<название>" "<описание>"
                                                       — ОСНОВНОЙ путь с 09.12.2026: в YouTube не грузим до ОК; после ОК sync загрузит сам публичным
  python3 -I tools/shorts.py draft <папка>             — черновик в бот (kind instagram, id short-…): кадры + ссылка на скрытый ролик
  python3 -I tools/shorts.py sync                      — ролики, которые в боте получили ОК, сделать публичными

Порядок: make → upload → draft → (ОК в боте) → sync. Без ОК ролик остаётся скрытым.
Учёт: social/auto/shorts.json. Ключи YouTube не печатаются."""
import json, os, pathlib, shutil, subprocess, sys, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[1]
LOG = ROOT / "social/auto/shorts.json"
H = pathlib.Path.home()
FF = shutil.which("ffmpeg") or str(H / ".local/bin/ffmpeg")
SLIDE, FADE = 2.6, 0.4

def log():
    return json.loads(LOG.read_text()) if LOG.exists() else {"shorts": []}

def save(d):
    LOG.write_text(json.dumps(d, ensure_ascii=False, indent=1))

def yt_token():
    C = json.loads((H / ".youtube_aura_client.json").read_text())["installed"]
    T = json.loads((H / ".youtube_aura_token.json").read_text())
    r = urllib.request.urlopen(urllib.request.Request(C["token_uri"], data=urllib.parse.urlencode({
        "client_id": C["client_id"], "client_secret": C["client_secret"],
        "refresh_token": T["refresh_token"], "grant_type": "refresh_token"}).encode()))
    return json.load(r)["access_token"]

def make(spec_path):
    spec_path = pathlib.Path(spec_path).resolve(); base = spec_path.parent
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    spec["size"] = [1080, 1920]; spec["out"] = "short"
    # шапка «n/всего» в ролике не нужна, но шаблон её рисует — оставляем, это фирменный вид карусели
    tmp = base / "short-spec.json"; tmp.write_text(json.dumps(spec, ensure_ascii=False), encoding="utf-8")
    subprocess.run(["node", str(ROOT / "tools/ig_carousel.mjs"), str(tmp)], check=True, cwd=ROOT)
    tmp.unlink()
    frames = sorted((base / "short").glob("*.png"))
    if not frames: sys.exit("кадры не получились")
    args = [FF, "-y", "-v", "error"]
    for i, f in enumerate(frames):
        args += ["-loop", "1", "-t", str(SLIDE + (0.8 if i == 0 else 0)), "-i", str(f)]
    args += ["-f", "lavfi", "-t", "60", "-i", "anullsrc=r=44100:cl=stereo"]
    n = len(frames); flt = []; prev = "[0:v]"; t = SLIDE + 0.8
    for i in range(n): flt.append(f"[{i}:v]scale=1080:1920,setsar=1,fps=30,format=yuv420p[v{i}]")
    prev = "[v0]"
    for i in range(1, n):
        off = t - FADE
        flt.append(f"{prev}[v{i}]xfade=transition=fade:duration={FADE}:offset={off:.2f}[x{i}]")
        prev = f"[x{i}]"; t = off + SLIDE
    out = base / "short.mp4"
    args += ["-filter_complex", ";".join(flt), "-map", prev, "-map", f"{n}:a", "-shortest",
             "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "96k",
             "-movflags", "+faststart", str(out)]
    subprocess.run(args, check=True)
    print(out, f"{t:.1f} с")

def journal(spec_path, kind="journal"):
    spec_path = pathlib.Path(spec_path).resolve(); folder = spec_path.parent
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    L = log(); num = spec.get("no") or L.get("next_no", 1)
    if kind == "press": num = spec.get("no", 0)   # у пресс-ролика нет номера выпуска   # номер выпуска закрепляется за роликом, пересборка его не меняет
    if kind == "journal" and not spec.get("no"): spec["no"] = num; L["next_no"] = num + 1; save(L)
    spec["rubric"] = spec.get("rubric_name", "Ролик дня") + f" · №{num:03d}"
    spec_path.write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding="utf-8")
    subprocess.run([sys.executable, "-I", str(ROOT / f"tools/{kind}_short.py"), str(spec_path)], check=True, cwd=ROOT)
    shutil.copyfile(folder / f"{kind}.mp4", folder / "short.mp4")
    sh = folder / "short"; sh.mkdir(exist_ok=True)
    for f in sh.glob("*.png"): f.unlink()   # старые кадры простого формата — заменяем кадрами из ролика
    dur = float(subprocess.run([FF, "-i", str(folder / "short.mp4")], capture_output=True, text=True).stderr.split("Duration: ")[1].split(",")[0].split(":")[-1])
    for k in range(6):
        subprocess.run([FF, "-v", "error", "-y", "-ss", f"{dur * (k + 0.5) / 6:.2f}", "-i", str(folder / "short.mp4"), "-frames:v", "1", str(sh / f"{k + 1:02d}.png")], check=True)
    print(folder / "short.mp4", f"{dur:.1f} с,", spec["rubric"])

def upload(folder, title, desc):
    folder = pathlib.Path(folder).resolve()
    if "#shorts" not in title.lower(): title = (title[:90] + " #Shorts")
    vid = subprocess.run([sys.executable, "-I", str(ROOT / "tools/youtube_upload.py"), str(folder / "short.mp4"),
        "--title", title, "--description", (desc if "Kevin MacLeod" in desc or (folder / "press.mp4").exists() else desc + "\n\nМузыка: «Voxel Revolution», Kevin MacLeod (incompetech.com), лицензия CC BY 4.0") + "\n\nAura Media — независимое медиа о брендах Центральной Азии. auramedia.uz",
        "--privacy", "unlisted"], check=True, capture_output=True, text=True).stdout.strip().splitlines()[-1]
    (folder / "short.json").write_text(json.dumps({"video": vid, "title": title}, ensure_ascii=False))
    d = log(); base = "short-" + folder.name[-40:].lower().replace(" ", "-"); same = [x for x in d["shorts"] if x["id"].startswith(base)]
    for x in same:
        if x["status"] == "unlisted": x["status"] = "replaced"   # новая версия того же ролика — старая остаётся скрытой и не выходит
    nid = base if not same else f"{base[:50]}-v{len(same) + 1}"
    d["shorts"].append({"id": nid, "video": vid, "title": title, "status": "unlisted"}); save(d)
    print(vid)

def local(folder, title, desc=""):
    """Ролик готов, но на YouTube НЕ грузим (лимит загрузок тратим только на одобренные, решение 09.12.2026).
    После ОК в боте sync() сам загрузит его на YouTube сразу публичным."""
    folder = pathlib.Path(folder).resolve()
    if "#shorts" not in title.lower(): title = (title[:90] + " #Shorts")
    (folder / "short.json").write_text(json.dumps({"video": None, "title": title, "desc": desc}, ensure_ascii=False))
    d = log(); base = "short-" + folder.name[-40:].lower().replace(" ", "-"); same = [x for x in d["shorts"] if x["id"].startswith(base)]
    for x in same:
        if x["status"] in ("unlisted", "local"): x["status"] = "replaced"
    nid = base if not same else f"{base[:50]}-v{len(same) + 1}"
    d["shorts"].append({"id": nid, "video": None, "title": title, "desc": desc, "folder": str(folder.relative_to(ROOT)), "status": "local"}); save(d)
    print(nid)

def _norm(t):
    import re
    t = re.sub(r"#shorts?|^shorts:\s*", "", t.lower()).replace("ё", "е")
    return re.sub(r"[^a-zа-я0-9]+", " ", t).strip()

def guard(folder, did, title):
    """Сторож перед ботом (аудит продвижения 11.12.2026, https://claude.ai/artifact/9t59nFL4r8mJZAXsU5Pj2U).
    Не пускает: ролик без эфира в id (такие бот выкладывал сразу, пачкой), второй ролик в тот же эфир,
    повтор темы, которая уже в боте или вышла, ролик без голоса Даяны, ролик, где чужой рекламы со звуком больше половины."""
    import re, difflib
    stop = lambda m: sys.exit("⛔ Сторож: " + m + "\nЧерновик в бот НЕ отправлен.")
    m = re.match(r"short-(\d{4}-\d\d-\d\d)-(12|16|20)-", did)
    if not m: stop(f"в id «{did}» нет эфира (short-<дата>-<12|16|20>-…). Без эфира бот выкладывает ролик сразу, пачкой с другими. Назови папку «<дата> <12|16|20> <тема>» и повтори local + draft.")
    out = subprocess.run([sys.executable, "-I", str(ROOT / "review/tools/review.py"), "status"], capture_output=True, text=True, cwd=ROOT).stdout
    live = []
    for l in out.splitlines():
        p = l.split(None, 2)
        if len(p) == 3 and p[1] == "instagram" and p[2].startswith("short-") and p[0] != "rejected":
            i, _, t = p[2].partition(": "); live.append((p[0], i, t))
    for st, i, t in live:
        if i == did: continue
        if i.startswith(f"short-{m.group(1)}-{m.group(2)}-"):
            stop(f"в эфир {m.group(2)}:00 {m.group(1)} уже стоит «{t}» ({st}). Один эфир — один ролик.")
        a, b = _norm(t), _norm(title)
        pre = re.match(r"^(угадай бренд|сколько стоит реклама|бренд за 60 секунд|битва реклам|было стало)\s*", a)
        if pre and b.startswith(pre[1]): a, b = a[len(pre[1]):], b[len(pre[1]):]   # рубрика в начале названия — не повод считать темы одинаковыми
        if difflib.SequenceMatcher(None, a, b).ratio() > 0.75:
            stop(f"такая тема уже есть в боте: «{t}» ({st}, {i}). Повтор не выпускаем — возьми другую тему.")
    spec = next((folder / n for n in ("aura-spec.json", "press-spec.json") if (folder / n).exists()), None)
    voices = list((folder / "voice").glob("*.mp3")) if (folder / "voice").exists() else []
    if not voices: stop("нет голоса Даяны (<папка>/voice/*.mp3). Без голоса ролик — чужое видео под музыку, площадки его не продвигают.")
    if spec:
        segs = json.loads(spec.read_text(encoding="utf-8")).get("segments", [])
        clip = sum(max(0, float(c["clip"].get("end", 0)) - float(c["clip"].get("start", 0))) for c in segs if isinstance(c, dict) and isinstance(c.get("clip"), dict))
        total = dur(folder / "short.mp4") if clip else 0
        if total and clip / total > 0.5: stop(f"чужой рекламы со своим звуком {clip:.0f} с из {total:.0f} с — больше половины. Сократи вырезку до 5–9 с.")

def dur(p):
    import re  # ffprobe на Маке нет — длительность берём из вывода ffmpeg
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", subprocess.run([FF, "-i", str(p)], capture_output=True, text=True).stderr)
    return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3]) if m else 0

def draft(folder):
    folder = pathlib.Path(folder).resolve()
    s = json.loads((folder / "short.json").read_text())
    rec = next(x for x in reversed(log()["shorts"]) if (x["video"] == s["video"] if s["video"] else x.get("folder") == str(folder.relative_to(ROOT))))
    if rec["status"] == "replaced": sys.exit("этот ролик заменён новой версией")
    guard(folder, rec["id"][:55], s["title"])
    # Черновик кладём в social/queue/ — после push GitHub Action сам отдаёт его боту (картинки берутся из публичного репозитория)
    did = rec["id"][:55]; q = ROOT / "social/queue"; img = q / "img" / did; img.mkdir(parents=True, exist_ok=True)
    # В бот — само видео (Reels присылаем видео, не картинки). Кадры остаются в <папка>/short/ только для проверки.
    shutil.copyfile(folder / "short.mp4", img / "reels.mp4")
    for old in img.glob("*.jpg"): old.unlink()
    frames = [os.path.relpath(img / "reels.mp4", q)]
    # Обложка «Синий дуотон» (v6.0): <папка>/cover.png или cover.jpg (duo 1080×1920) → в бот, Reels, YouTube и канал
    cov = next((folder / n for n in ("cover.jpg", "cover.png") if (folder / n).exists()), None)
    for old in img.glob("cover.*"): old.unlink()
    if cov:
        subprocess.run([FF, "-loglevel", "error", "-y", "-i", str(cov), "-q:v", "3", str(img / "cover.jpg")], check=True)
        frames.append(os.path.relpath(img / "cover.jpg", q))
    else: sys.exit("⛔ нет cover.png в папке ролика — без обложки в бот не отправляем (Диера 10.12.2026). Сделай duo 1080×1920 (Стиль постов v6.0) и повтори draft")
    d = [{"id": did, "kind": "instagram", "title": "Shorts: " + s["title"].replace(" #Shorts", ""),
          "images": frames,
          "text_html": f"{s['title'].replace(' #Shorts', '')}\n\n{s.get('desc', '')}\n\nОК — выйдет на YouTube Shorts и в Instagram Reels.".replace("\n\n\n\n", "\n\n")
              + (f"\nСмотреть на YouTube (пока скрыт): https://youtube.com/shorts/{s['video']}" if s["video"] else "")}]
    p = q / f"{did}.json"; p.write_text(json.dumps(d, ensure_ascii=False, indent=1))
    print("черновик:", p.relative_to(ROOT), "— сделай commit и push, бот получит его через минуту")

def set_public(vid):
    at = yt_token(); hdr = {"Authorization": "Bearer " + at, "Content-Type": "application/json"}
    urllib.request.urlopen(urllib.request.Request("https://www.googleapis.com/youtube/v3/videos?part=status", method="PUT",
        data=json.dumps({"id": vid, "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False, "embeddable": True}}).encode(), headers=hdr))

def sync():
    out = subprocess.run([sys.executable, "-I", str(ROOT / "review/tools/review.py"), "status"], capture_output=True, text=True, cwd=ROOT).stdout
    # только «approved»: ролики со статусом publishing/published выкладывает облачный бот сам (с 09.12.2026)
    ok = {l.split()[2].rstrip(":") for l in out.splitlines() if len(l.split()) > 2 and l.split()[0] == "approved" and not l.split()[2].startswith("short-")}
    d = log(); n = 0
    for x in d["shorts"]:
        if x["status"] == "unlisted" and x["id"][:55] in ok:
            set_public(x["video"]); x["status"] = "public"; n += 1; print("публичный:", x["video"], x["title"])
        elif x["status"] == "local" and x["id"][:55] in ok:
            try:
                vid = subprocess.run([sys.executable, "-I", str(ROOT / "tools/youtube_upload.py"), str(ROOT / x["folder"] / "short.mp4"),
                    "--title", x["title"], "--description", (x.get("desc") or "") + "\n\nAura Media — независимое медиа о брендах Центральной Азии. auramedia.uz",
                    "--privacy", "public"], check=True, capture_output=True, text=True).stdout.strip().splitlines()[-1]
            except subprocess.CalledProcessError as e:
                print("YouTube не принял (лимит?), попробую в следующий раз:", x["id"], (e.stderr or "")[-200:]); continue
            x["video"] = vid; x["status"] = "public"; n += 1; print("загружен публичным:", vid, x["title"])
    save(d); print("готово, открыто:", n)

if __name__ == "__main__":
    c = sys.argv[1] if len(sys.argv) > 1 else ""
    if c == "make": make(sys.argv[2])
    elif c == "journal": journal(sys.argv[2])
    elif c == "aura" or (c == "press" and "segments" in json.loads(pathlib.Path(sys.argv[2]).read_text(encoding="utf-8"))):
        sp = pathlib.Path(sys.argv[2]).resolve()
        subprocess.run([sys.executable, "-I", str(ROOT / "tools/aura_short.py"), str(sp)], check=True, cwd=ROOT)
        sh = sp.parent / "short"; sh.mkdir(exist_ok=True)
        for f in sh.glob("*.png"): f.unlink()
        for k in range(6): subprocess.run([FF, "-v", "error", "-y", "-ss", f"{3 + k * 6}", "-i", str(sp.parent / "short.mp4"), "-frames:v", "1", str(sh / f"{k + 1:02d}.png")])
    elif c == "press": sys.exit("⛔ «Пресс-ролик» в оранжевом стиле отключён (Азамат, 10.12.2026). Пиши <папка>/aura-spec.json по АВТОЗАДАЧИ §11 и запускай: shorts.py aura <папка>/aura-spec.json")
    elif c == "upload": upload(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else "")
    elif c == "draft": draft(sys.argv[2])
    elif c == "local": local(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else "")
    elif c == "sync": sync()
    else: print(__doc__)
