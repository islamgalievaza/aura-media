#!/usr/bin/env python3
"""Обложки для статей и новостей из кадров роликов базы (вместо текстовых плашек).
Запуск: python3 -I tools/make_covers.py   — делает обложки только тем, у кого нет поля image.

Правила:
- статья: поле cover_video: "<youtube id>" в шапке → кадр из этого ролика (maxres2);
- новость: если в brands есть бренд с роликами в базе → кадр из его ролика;
- иначе: коллаж 2×2 из кадров рекламы той же страны, подпись «Иллюстрация».
Картинки — public/covers/<id>.jpg (1280×720). В файл материала пишутся image, image_credit, image_video."""
import glob, hashlib, json, os, pathlib, re, subprocess, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
os.chdir(ROOT)
OUT = pathlib.Path("public/covers"); OUT.mkdir(parents=True, exist_ok=True)
FR = pathlib.Path("/tmp/aura-frames"); FR.mkdir(exist_ok=True)
FFMPEG = "ffmpeg"
norm = lambda b: re.sub(r"[^a-zа-я0-9]", "", (b or "").lower())
VIDEOS = {}
for f in sorted(glob.glob("content/video/*.json")):
    v = json.load(open(f, encoding="utf-8")); v["slug"] = pathlib.Path(f).stem; VIDEOS[v["yt"]] = v
BY_BRAND = {}
for v in sorted(VIDEOS.values(), key=lambda x: (not x.get("awards"), -(x.get("year") or 0))):
    BY_BRAND.setdefault(norm(v["brand"]), []).append(v)

def frame(yt, n=2):
    p = FR / f"{yt}-{n}.jpg"
    if not p.exists():
        for q in (f"maxres{n}", f"sd{n}", f"hq{n}"):
            try:
                b = urllib.request.urlopen(f"https://i.ytimg.com/vi/{yt}/{q}.jpg", timeout=20).read()
                if len(b) > 3000: p.write_bytes(b); break
            except Exception: pass
    return p if p.exists() else ROOT / "public/thumbs" / f"{yt}.jpg"

def fill(src, dst, w=1280, h=720):
    # обрезать чёрные полосы маленьких кадров и привести к 16:9
    subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", str(src), "-vf",
        f"cropdetect=24:2:0,scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos,crop={w}:{h}", "-frames:v", "1", "-q:v", "3", str(dst)], check=True)

def collage(yts, dst):
    ins = []
    for yt in yts: ins += ["-i", str(frame(yt, 2))]
    f = ";".join(f"[{i}]scale=640:360:force_original_aspect_ratio=increase,crop=640:360[v{i}]" for i in range(4))
    subprocess.run([FFMPEG, "-loglevel", "error", "-y", *ins, "-filter_complex", f + ";[v0][v1][v2][v3]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0", "-q:v", "3", str(dst)], check=True)

def credit(v):
    return {"image_credit": f"Кадр: реклама {v['brand']} — «{v['title']}»", "image_video": v["slug"]}

made = 0
# статьи
for f in glob.glob("content/stati/*.md"):
    t = open(f, encoding="utf-8").read()
    if re.search(r"^image:", t, re.M): continue
    m = re.search(r'^cover_video:\s*"?([A-Za-z0-9_-]{11})"?', t, re.M)
    if not m or m.group(1) not in VIDEOS: continue
    v = VIDEOS[m.group(1)]; name = pathlib.Path(f).stem
    fill(frame(v["yt"], 2), OUT / f"{name}.jpg")
    extra = {"image": f"/covers/{name}.jpg", **credit(v)}
    head, body = t.split("\n---\n", 1)
    head += "".join(f"\n{k}: {json.dumps(val, ensure_ascii=False)}" for k, val in extra.items())
    open(f, "w", encoding="utf-8").write(head + "\n---\n" + body); made += 1
# новости
by_country = {}
for v in VIDEOS.values(): by_country.setdefault(v["country"], []).append(v["yt"])
for f in glob.glob("content/novosti/*.json"):
    n = json.load(open(f, encoding="utf-8"))
    if n.get("image"): continue
    name = pathlib.Path(f).stem
    v = next((BY_BRAND[norm(b)][0] for b in n.get("brands", []) if norm(b) in BY_BRAND), None)
    if v:
        fill(frame(v["yt"], 2), OUT / f"{name}.jpg"); n.update({"image": f"/covers/{name}.jpg", **credit(v)})
    else:
        pool = sorted(by_country.get(n.get("country"), []) or [y for ys in by_country.values() for y in ys])
        h = int(hashlib.md5(name.encode()).hexdigest(), 16)
        pick = [pool[(h + i * 37) % len(pool)] for i in range(4)]
        collage(pick, OUT / f"{name}.jpg")
        n.update({"image": f"/covers/{name}.jpg", "image_credit": f"Иллюстрация: кадры рекламы ({n.get('country')})"})
    json.dump(n, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=1); made += 1
print("обложек сделано:", made)
