"""Telegram-канал идёт следом за сайтом: вышла статья или новость на auramedia.uz → пост в @auramedia_asia (Диера 28.12.2026).

Текст поста — свой, под Telegram, в social/tg/<slug>.json: {"cover", "rubric", "title", "text": [строки], "source"}.
Его пишет тот, кто пишет материал (правила — social/tg/ПРАВИЛА.md). Файла нет — пост собирается сам: заголовок + подводка + ссылка.
Обложка 1280×720: слева крупный заголовок, справа кадр материала (коллаж не берём, тогда только заголовок).

  python3 -I tools/tg_sync.py list            что выйдет следующим
  python3 -I tools/tg_sync.py next            положить в social/queue один следующий пост (GitHub, .github/workflows/telegram.yml)
  python3 -I tools/tg_sync.py preview <папка> нарисовать все ожидающие посты, ничего не отправляя
"""
import datetime as dt, hashlib, html, json, pathlib, re, subprocess, sys, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[1]
TG, QUEUE = ROOT / "social/tg", ROOT / "social/queue"
DONE = TG / "_done.json"
SITE = "https://auramedia.uz"
NOW = dt.datetime.now(dt.timezone(dt.timedelta(hours=5)))
HOURS = (9, 21)        # с 9:00 до 21:00 по Ташкенту
PER_DAY = 4            # не больше постов в день
GAP_MIN = 110          # минут между постами
FRESH = 3              # дней: материал без своего текста
FRESH_OWN = 10         # дней: материал со своим текстом

def materials():
    for p in (ROOT / "content/novosti").glob("*.json"):
        d = json.loads(p.read_text(encoding="utf-8"))
        yield {"slug": p.stem, "path": f"/novosti/{p.stem}/", **{k: d.get(k) for k in ("title", "dek", "rubric", "date", "image")}}
    for p in (ROOT / "content/stati").glob("*.md"):
        head = p.read_text(encoding="utf-8").split("\n---", 1)[0]
        def g(k):
            m = re.search(rf"^{k}: *(.+)$", head, re.M)
            if not m: return None
            v = m[1].strip()
            try: return json.loads(v) if v.startswith('"') else v
            except ValueError: return v.strip('"')
        yield {"slug": p.stem, "path": f"/stati/{p.stem}/", **{k: g(k) for k in ("title", "dek", "rubric", "date", "image")}}

def done():
    return json.loads(DONE.read_text(encoding="utf-8")) if DONE.exists() else {}

def waiting():
    seen, out = done(), []
    for m in materials():
        if m["slug"] in seen or not (m["title"] and m["dek"] and m["date"] and m["image"]): continue
        if not (ROOT / "public" / m["image"].lstrip("/")).exists(): continue
        own = TG / (m["slug"] + ".json")
        m["own"] = json.loads(own.read_text(encoding="utf-8")) if own.exists() else None
        age = (NOW.date() - dt.date.fromisoformat(m["date"][:10])).days
        if 0 <= age <= (FRESH_OWN if m["own"] else FRESH): out.append(m)
    return sorted(out, key=lambda m: (m["date"], bool(m["own"]), m["slug"]), reverse=True)

def post_id(m):  # Telegram: id не длиннее 55 знаков
    return f"tg-site-{m['slug'][:36].strip('-')}-{hashlib.sha1(m['slug'].encode()).hexdigest()[:6]}"

def text(m):
    o, e = m["own"] or {}, lambda s: html.escape(s, quote=False)
    bold = lambda s: re.sub(r"\*(.+?)\*", r"<b>\1</b>", e(s))
    link = f'<a href="{SITE}{m["path"]}?utm_source=telegram&amp;utm_medium=channel&amp;utm_campaign=site">'
    parts = [f"<b>{e(o.get('title') or m['title'])}</b>", *[bold(s) for s in (o.get("text") or [m["dek"]])],
             link + ("Читать на сайте" if "/novosti/" in m["path"] else "Весь разбор на сайте") + " →</a>"]
    if o.get("source"): parts[-1] += "\nИсточник: " + e(o["source"])
    t = "\n\n".join(parts)
    if len(t) > 1000: raise SystemExit(f"{m['slug']}: пост длиннее 1000 знаков ({len(t)}), сократите social/tg/{m['slug']}.json")
    return t

def side(src, dst, x0=390):
    """Кадр для правой половины обложки. Обложки сайта бывают трёх видов: обычный кадр, вертикальный ролик на размытом фоне, коллаж 2×2.
    Из вертикального берём сам ролик, из обычного — середину, из коллажа — ничего (чужие бренды рядом с темой сбивают)."""
    w, h = 1280, 720
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(src), "-vf", f"scale={w}:{h}", "-pix_fmt", "gray", "-f", "rawvideo", "-"], check=True, capture_output=True).stdout
    col = lambda x: sum(abs(raw[y * w + x] - raw[y * w + x - 1]) for y in range(h)) / h
    row = lambda y: sum(abs(raw[y * w + x] - raw[(y - 1) * w + x]) for x in range(w)) / w
    near = lambda f, a: max(f(a + d) for d in (-1, 0, 1, 2)) / (sum(f(a + d) for d in (-14, -10, -6, 8, 12, 16)) / 6 + 1)
    if near(col, 640) > 3 and near(row, 360) > 3: return 0
    tall = near(col, 438) > 3 and near(col, 842) > 3
    cw, x = (404, 438) if tall else (500, int(x0))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vf", f"scale={w}:{h},crop={cw}:{h}:{x}:0", "-q:v", "2", str(dst)], check=True)
    return cw

def cover(m, folder):
    o = m["own"] or {}
    folder.mkdir(parents=True, exist_ok=True)
    spec = folder / "cover.json"
    crop = folder / "side.jpg"
    width = 0 if o.get("no_image") else side(ROOT / "public" / m["image"].lstrip("/"), crop, o.get("x", 390))
    slide = {"type": "duo", "side": "side.jpg" if width else "", "sideW": width,
             "rubric": o.get("rubric") or m["rubric"] or "Новости", "title": o.get("cover") or m["title"]}
    spec.write_text(json.dumps({"out": ".", "size": [1280, 720], "slides": [slide]}, ensure_ascii=False), encoding="utf-8")
    subprocess.run(["node", str(ROOT / "tools/ig_carousel.mjs"), str(spec)], check=True, cwd=ROOT, stdout=subprocess.DEVNULL)
    spec.unlink(); crop.unlink(missing_ok=True)
    return next(folder.glob("*.png"))

def live(m):
    try:
        r = urllib.request.Request(SITE + m["path"], method="HEAD", headers={"User-Agent": "aura-media-bot"})
        return urllib.request.urlopen(r, timeout=20).status == 200
    except Exception: return False

def allowed():
    if not HOURS[0] <= NOW.hour < HOURS[1]: return "ночь"
    times = [dt.datetime.fromisoformat(x["at"]) for x in done().values() if x.get("at")]
    if sum(t.date() == NOW.date() for t in times) >= PER_DAY: return "на сегодня хватит"
    if times and (NOW - max(times)).total_seconds() < GAP_MIN * 60: return "рано после прошлого поста"

def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "list"
    w = waiting()
    if cmd == "list":
        for m in w: print(m["date"], "свой текст" if m["own"] else "сам       ", m["title"])
    elif cmd == "preview":
        out = pathlib.Path(sys.argv[2]).resolve()
        res = [{"slug": m["slug"], "own": bool(m["own"]), "text": text(m), "cover": str(cover(m, out / m["slug"]))} for m in w]
        (out / "posts.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
        print(len(res), "постов")
    elif cmd == "next":
        why = allowed()
        if why: print("пропускаю:", why); return
        m = next((m for m in w if live(m)), None)
        if not m: print("новых материалов нет"); return
        pid, body = post_id(m), text(m)
        png = cover(m, QUEUE / "img" / pid)
        (QUEUE / f"{pid}.json").write_text(json.dumps([{"id": pid, "kind": "telegram", "title": m["title"], "photo": f"img/{pid}/{png.name}",
            "link": SITE + m["path"], "text_html": body}], ensure_ascii=False, indent=1), encoding="utf-8")
        d = done(); d[m["slug"]] = {"id": pid, "at": NOW.isoformat(timespec="seconds")}
        DONE.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
        print("в очередь:", pid)

if __name__ == "__main__":
    main()
