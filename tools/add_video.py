#!/usr/bin/env python3
"""Добавить ролик в базу Aura Media: проверяет ссылку YouTube, качает превью, создаёт content/video/<slug>.json.

  python3 -I tools/add_video.py "https://www.youtube.com/watch?v=ID" --brand "Korzinka" --industry "Ритейл" \
      --country "Узбекистан" --year 2026 [--title "…"] [--agency "…"] [--production "…"] [--director "…"] \
      [--dek "1–2 предложения о ролике"] [--awards "…"] [--source URL ...]

Титры (агентство, продакшен, режиссёр) — только из описания ролика или статьи-источника. Не знаем — не пишем.
"""
import argparse, json, pathlib, re, sys, unicodedata, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
INDUSTRIES = ["Банки", "Финтех", "Телеком", "Ритейл", "E-commerce", "FMCG", "Напитки", "Фудсервис", "Производство", "Авто",
              "Такси и сервисы", "Медицина", "Недвижимость", "Образование", "Туризм", "Социальная реклама", "Авиа", "Другое"]
COUNTRIES = ["Узбекистан", "Казахстан", "Кыргызстан", "Таджикистан", "Туркменистан"]
TR = dict(zip("абвгдеёжзийклмнопрстуфхцчшщъыьэюя", ["a","b","v","g","d","e","e","zh","z","i","y","k","l","m","n","o","p","r","s","t","u","f","h","ts","ch","sh","sch","","y","","e","yu","ya"]))

def slug(s, n=50):
    s = "".join(TR.get(c, c) for c in s.lower().replace("’", "").replace("'", ""))
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:n].strip("-")

def main():
    a = argparse.ArgumentParser()
    a.add_argument("url"); a.add_argument("--brand", required=True); a.add_argument("--industry", required=True, choices=INDUSTRIES)
    a.add_argument("--country", required=True, choices=COUNTRIES); a.add_argument("--year", type=int)
    for k in ["title", "agency", "production", "director", "dek", "awards", "lang"]: a.add_argument("--" + k)
    a.add_argument("--source", action="append", default=[])
    x = a.parse_args()
    m = re.search(r"(?:v=|youtu\.be/|shorts/)([A-Za-z0-9_-]{11})", x.url)
    if not m: sys.exit("не нашёл ID ролика в ссылке")
    vid = m.group(1)
    if any(vid == json.loads(p.read_text())["yt"] for p in (ROOT / "content/video").glob("*.json")):
        sys.exit(f"ролик {vid} уже есть в базе")
    try:
        meta = json.load(urllib.request.urlopen("https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(f"https://www.youtube.com/watch?v={vid}"), timeout=15))
    except Exception:
        sys.exit("YouTube не отдаёт ролик (удалён, скрыт или запрещено встраивание) — не добавляем")
    thumb = ROOT / "public/thumbs" / f"{vid}.jpg"
    for q in ("maxresdefault", "hqdefault"):
        try:
            b = urllib.request.urlopen(f"https://i.ytimg.com/vi/{vid}/{q}.jpg", timeout=15).read()
            if len(b) > 2000: thumb.write_bytes(b); break
        except Exception: pass
    if not thumb.exists(): sys.exit("не скачалось превью")
    title = x.title or meta["title"]
    rec = {"title": title, "brand": x.brand, "industry": x.industry, "country": x.country, "year": x.year,
           "date": f"{x.year}-06-01" if x.year else "2020-01-01", "dek": x.dek or "", "yt": vid, "channel": meta.get("author_name"),
           "agency": x.agency, "production": x.production, "director": x.director, "lang": x.lang, "awards": x.awards,
           "sources": x.source, "img": f"/thumbs/{vid}.jpg"}
    out = ROOT / "content/video" / f"{slug(x.brand + '-' + title)}-{vid[:4].lower()}.json"
    out.write_text(json.dumps(rec, ensure_ascii=False, indent=1), encoding="utf-8")
    print("добавлен:", out.relative_to(ROOT), "→ страница /video/" + out.stem + "/")

if __name__ == "__main__":
    main()
