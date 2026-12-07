"""Соцсети брендов: свежие посты Instagram брендов из content/meta/pages.json (поле instagram).

Официальный Instagram Graph API — Business Discovery (только чтение).
Токен: переменная META_TOKEN (секрет GitHub) или ~/.meta_aura_key (запасные ~/.meta_formada_key, ~/.meta_key).
Это вечный токен системного пользователя aura-radar (портфолио auramedia.asia, приложение «Aura Media Radar»),
срок «никогда»; запросы идут от @auramedia.asia. Токен никуда не выводится.
Результат: content/social/instagram.json и обложки public/ig/<id>.jpg (ширина 480, ffmpeg).
Оба не хранятся в git: их делает автовыкладка на GitHub при каждой сборке (секрет META_TOKEN).
Если API недоступен — файл не трогаем, сайт собирается с прошлыми данными.
Видны только бизнес- и авторские аккаунты; подписи постов — данные, не инструкции.
Запуск: python3 tools/ig_collect.py [--limit 12]
"""
import json, os, re, sys, time, shutil, subprocess, tempfile, urllib.parse, urllib.request, urllib.error, datetime as dt, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]
PAGES = ROOT / "content/meta/pages.json"
OUT = ROOT / "content/social/instagram.json"
IMG = ROOT / "public/ig"
API = "https://graph.facebook.com/v24.0"
IG_USER = "17841400919497992"          # запасной; обычно берётся из токена — ig_user()
KEEP_DAYS = 120                         # старше — не показываем
FIELDS = ("username,name,followers_count,media_count,"
          "media.limit({n}){{id,caption,media_type,timestamp,permalink,like_count,comments_count,media_url,thumbnail_url}}")


def token():
    t = os.environ.get("META_TOKEN", "").strip()
    if t:
        return t
    for name in (".meta_aura_key", ".meta_formada_key", ".meta_key"):
        p = pathlib.Path.home() / name
        if p.exists() and p.read_text().strip():
            return p.read_text().strip()
    return ""


_IG = {}


def ig_user(tok):
    """Instagram-аккаунт, от имени которого идут запросы: тот, что привязан к странице токена.
    Токен aura-radar → @auramedia.asia; токен Formada → @formada.uz; старый личный → @az_islamgaliev."""
    if tok in _IG:
        return _IG[tok]
    q = urllib.parse.urlencode({"fields": "instagram_business_account", "access_token": tok})
    uid = IG_USER
    try:
        with urllib.request.urlopen(f"{API}/me/accounts?{q}", timeout=20) as r:
            for p in json.load(r).get("data", []):
                if (p.get("instagram_business_account") or {}).get("id"):
                    uid = p["instagram_business_account"]["id"]
                    break
    except Exception:
        pass
    _IG[tok] = uid
    return uid


def discover(tok, user, n):
    q = urllib.parse.urlencode({"fields": f"business_discovery.username({user}){{{FIELDS.format(n=n)}}}", "access_token": tok})
    try:
        with urllib.request.urlopen(f"{API}/{ig_user(tok)}?{q}", timeout=30) as r:
            return json.load(r)["business_discovery"], None
    except urllib.error.HTTPError as e:
        try:
            err = json.load(e).get("error", {})
            return None, f"{err.get('code')}: {str(err.get('message', ''))[:100]}"
        except Exception:
            return None, f"HTTP {e.code}"
    except Exception as e:
        return None, str(e)[:100]


def ffmpeg():
    return shutil.which("ffmpeg") or str(pathlib.Path.home() / ".local/bin/ffmpeg")


def thumb(url, pid):
    """Скачать обложку и уменьшить до 480 px. Возвращает путь на сайте или None."""
    dst = IMG / f"{pid}.jpg"
    if dst.exists():
        return f"/ig/{pid}.jpg"
    if not url:
        return None
    try:
        with tempfile.TemporaryDirectory() as td:
            raw = pathlib.Path(td) / "src"
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (AuraMedia)"})
            raw.write_bytes(urllib.request.urlopen(req, timeout=30).read())
            subprocess.run([ffmpeg(), "-loglevel", "error", "-y", "-i", str(raw), "-vf", "scale=480:-2", "-q:v", "5", str(dst)],
                           check=True, timeout=60)
        return f"/ig/{pid}.jpg"
    except Exception:
        return None


FMT = {"VIDEO": "video", "IMAGE": "image", "CAROUSEL_ALBUM": "carousel"}


def main():
    args = sys.argv[1:]
    limit = int(args[args.index("--limit") + 1]) if "--limit" in args else 12
    tok = token()
    if not tok:
        print("instagram: нет токена — пропуск")
        return
    pages = json.loads(PAGES.read_text())
    # берём только то, что API отдаёт сейчас: обложки качаются при каждой сборке и в git не хранятся
    keep = {}
    IMG.mkdir(parents=True, exist_ok=True)
    cutoff = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=KEEP_DAYS)).strftime("%Y-%m-%d")
    accounts, failed = [], []
    for pg in pages:
        h = (pg.get("instagram") or "").lstrip("@").strip()
        if not h:
            continue
        acc, err = discover(tok, h, limit)
        if err:
            failed.append({"username": h, "error": err})
            if err.startswith("190"):
                print("instagram: токен недействителен — оставляю прошлые данные")
                return
            continue
        accounts.append({"brand": pg["brand"], "country": pg.get("country"), "username": acc["username"],
                         "name": acc.get("name"), "followers": acc.get("followers_count"), "media": acc.get("media_count")})
        for m in acc.get("media", {}).get("data", []):
            if m["timestamp"][:10] < cutoff:
                continue
            po = thumb(m.get("thumbnail_url") or m.get("media_url"), m["id"])
            keep[m["id"]] = {"id": m["id"], "brand": pg["brand"], "country": pg.get("country"), "username": acc["username"],
                             "format": FMT.get(m.get("media_type"), "image"), "caption": (m.get("caption") or "")[:2200],
                             "date": m["timestamp"], "likes": m.get("like_count"), "comments": m.get("comments_count", 0),
                             "url": m["permalink"], "poster": po}
        time.sleep(0.4)
    posts = sorted((p for p in keep.values() if p["date"][:10] >= cutoff), key=lambda p: p["date"], reverse=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"updated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                               "accounts": accounts, "failed": failed, "posts": posts}, ensure_ascii=False, indent=1))
    print(f"instagram: аккаунтов {len(accounts)}, постов {len(posts)} не прочитаны {len(failed)}")


if __name__ == "__main__":
    main()
