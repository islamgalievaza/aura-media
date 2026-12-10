#!/usr/bin/env python3
"""«Ролик дня» для автовыкладки в Telegram (задача по расписанию aura-video-of-day).

  python3 -I tools/auto_video_day.py pick        — выбрать следующий ролик, сделать обложку 1280×720, напечатать факты (JSON)
  python3 -I tools/auto_video_day.py done <slug> — отметить ролик как опубликованный

Порядок: сначала ролики с наградами и известным агентством, потом свежие по году. Уже опубликованные —
social/auto/posted.json. Обложка: social/auto/video-day/<дата>/tg/*.png (шаблон duo plain «Классика» v6.0 — сам, без Higgsfield)."""
import re, datetime, json, glob, pathlib, subprocess, sys, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[1]
POSTED = ROOT / "social/auto/posted.json"
posted = json.loads(POSTED.read_text()) if POSTED.exists() else {"videos": []}

def videos():
    for f in sorted(glob.glob(str(ROOT / "content/video/*.json"))):
        v = json.load(open(f, encoding="utf-8")); v["slug"] = pathlib.Path(f).stem; yield v

def score(v):
    return (bool(v.get("awards")), bool(v.get("agency")), bool(v.get("dek")), v.get("year") or 0)

cmd = sys.argv[1] if len(sys.argv) > 1 else "pick"
if cmd == "done":
    posted["videos"].append(sys.argv[2]); POSTED.write_text(json.dumps(posted, ensure_ascii=False, indent=1)); print("отмечен:", sys.argv[2]); sys.exit()
left = [v for v in videos() if v["slug"] not in posted["videos"] and v["yt"] not in posted["videos"]]
if not left: sys.exit("все ролики базы уже были — нужен новый материал")
v = max(left, key=score)
day = ROOT / "social/auto/video-day" / datetime.date.today().isoformat(); day.mkdir(parents=True, exist_ok=True)
img = day / "cover.jpg"
for q in ("maxresdefault", "maxres2", "sddefault", "hqdefault"):
    try:
        b = urllib.request.urlopen(f"https://i.ytimg.com/vi/{v['yt']}/{q}.jpg", timeout=20).read()
        if len(b) > 5000: img.write_bytes(b); break
    except Exception: pass
by = [x for x in (v.get("agency"), v.get("production")) if x]
sub = (("Агентство " + by[0].split("(")[0].strip()) if by else v["brand"]) + (f" · {v['awards'].split(';')[0].strip()}" if v.get("awards") else "")
pas = [["Бренд", v["brand"]]] + ([["Агентство", by[0].split("(")[0].strip()[:28]]] if by else []) + (lambda a: [["Награда" if any(w in a.lower() for w in ("золот", "серебр", "бронз", "гран-при")) else "Фестиваль", a[:30]]] if a and "заявк" not in a.lower() else ([["Страна", v["country"]]] if v.get("country") else []))((v.get("awards") or "").split(";")[0].strip())
bottom = v["title"][:60] + (f"\nагентство {by[0].split('(')[0].strip()}" if by else "")
# Telegram — «Классика» (v6.0, 10.12.2026): настоящий кадр в родном цвете + белый заголовок «Бренд: название», без синего
ttl = v["title"] if v["title"].lower().startswith(v["brand"].lower()) else f"{v['brand']}: {v['title']}"
ttl = re.sub(r"\s*\((case study|кейс)\)", "", ttl, flags=re.I); ttl = re.sub(r"\s+20\d\d\s*$", "", ttl).replace(" - ", ": ", 1).strip()
spec = {"out": "tg", "size": [1280, 720], "slides": [{"type": "duo", "plain": True, "image": "cover.jpg", "rubric": "Ролик дня", "title": ttl[:80], "sub": sub[:70], "bottom": ttl[:80], "pass": pas}]}
(day / "cover-spec.json").write_text(json.dumps(spec, ensure_ascii=False))
subprocess.run(["node", str(ROOT / "tools/ig_carousel.mjs"), str(day / "cover-spec.json")], check=True, cwd=ROOT, capture_output=True)
png = sorted((day / "tg").glob("*.png"))[0]
print(json.dumps({**{k: v.get(k) for k in ("slug", "title", "brand", "industry", "country", "year", "dek", "agency", "production", "director", "awards", "sources", "yt", "channel")},
                  "url": f"https://auramedia.uz/video/{v['slug']}/", "cover": str(png), "cover_title_used": spec["slides"][0]["bottom"], "left_after": len(left) - 1}, ensure_ascii=False, indent=1))
