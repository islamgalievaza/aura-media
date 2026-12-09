#!/usr/bin/env python3
"""Отправка черновиков Aura Media на согласование в бота @auramedia_press_bot и просмотр решений.

  python3 -I tools/review.py send <черновики.json>   — отправить (картинки загружаются в репозиторий aura-review/media)
  python3 -I tools/review.py status                    — что согласовано, что на правке, комментарии
  python3 -I tools/review.py miniapp                   — выложить мини-приложение (miniapp/index.html)
  python3 -I tools/review.py publish <пост.json>       — сразу в канал, без согласования (только «Ролик дня» из базы)
  python3 -I tools/review.py notify "<html-текст>"     — сообщение обоим редакторам в бот

Черновик: {"id", "kind": telegram|instagram|article, "title", "text_html" (HTML Telegram), "body_html" (для статьи),
           "photo": путь к картинке (telegram), "images": [пути] (instagram), "link"}
Ключи: ~/.auramedia_review_key (служебный доступ к функции), ~/.github_key. Не печатаются.
"""
import base64, hashlib, json, os, pathlib, sys, urllib.request, urllib.error

FUNC = "https://zsdtutbqiyrzwrzhqlql.supabase.co/functions/v1/aura-review"
REPO = "islamgalievaza/aura-review"
PAGES = "https://islamgalievaza.github.io/aura-review/"
SECRET = (pathlib.Path.home() / ".auramedia_review_key").read_text().strip()
_ghk = pathlib.Path.home() / ".github_key"
GH = _ghk.read_text().strip() if _ghk.exists() else ""  # в облаке ключа GitHub нет — status/notify работают и без него
HERE = pathlib.Path(__file__).resolve().parents[1]

def gh(path, method="GET", body=None):
    r = urllib.request.Request(f"https://api.github.com/repos/{REPO}/contents/{path}", method=method,
        data=json.dumps(body).encode() if body else None,
        headers={"Authorization": "Bearer " + GH, "Accept": "application/vnd.github+json", "User-Agent": "aura-review"})
    try: return json.load(urllib.request.urlopen(r))
    except urllib.error.HTTPError as e: return json.load(e)

def upload(local: pathlib.Path, dest: str) -> str:
    data = local.read_bytes()
    cur = gh(dest)
    body = {"message": "upload " + dest, "content": base64.b64encode(data).decode()}
    if isinstance(cur, dict) and cur.get("sha"): body["sha"] = cur["sha"]
    gh(dest, "PUT", body)
    return PAGES + dest

def media(path: str, base: pathlib.Path) -> str:
    if path.startswith("http"): return path
    p = (base / path).resolve()
    h = hashlib.sha1(p.read_bytes()).hexdigest()[:12]
    return upload(p, f"media/{h}{p.suffix.lower()}")

def wait_public(urls, limit=240):
    """GitHub Pages публикует файлы с задержкой: ждём, пока каждая картинка начнёт открываться."""
    import time
    t0 = time.time()
    for u in urls:
        while True:
            try:
                if urllib.request.urlopen(urllib.request.Request(u, method="HEAD"), timeout=15).status == 200: break
            except Exception: pass
            if time.time() - t0 > limit: raise SystemExit("картинки не появились на GitHub Pages: " + u)
            time.sleep(8)

def call(api, body=None):
    r = urllib.request.Request(f"{FUNC}?api={api}", method="POST" if body else "GET",
        data=json.dumps(body, ensure_ascii=False).encode() if body else None,
        headers={"x-aura-secret": SECRET, "Content-Type": "application/json"})
    try: return json.load(urllib.request.urlopen(r, timeout=60))
    except urllib.error.HTTPError as e: return {"error": e.read().decode()[:300]}

def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "status"
    if cmd == "send":
        f = pathlib.Path(sys.argv[2]).resolve()
        for d in json.loads(f.read_text(encoding="utf-8")):
            if d["kind"] == "telegram" and not (d.get("photo") or d.get("photo_url")):
                raise SystemExit(f'{d["id"]}: у поста в Telegram нет картинки — см. Соцсети/Стиль постов')
            if d.get("photo"): d["photo_url"] = media(d.pop("photo"), f.parent)
            if d.get("images"): d["images"] = [media(x, f.parent) for x in d["images"]]
            wait_public([u for u in [d.get("photo_url"), *d.get("images", [])] if u and u.startswith(PAGES)])
            print(d["id"], "→", call("submit", d))
    elif cmd == "publish":
        f = pathlib.Path(sys.argv[2]).resolve()
        for d in json.loads(f.read_text(encoding="utf-8")):
            if d.get("photo"): d["photo_url"] = media(d.pop("photo"), f.parent)
            wait_public([d["photo_url"]] if d.get("photo_url", "").startswith(PAGES) else [])
            print(d["id"], "→", call("publish", d))
    elif cmd == "notify":
        print(call("notify", {"text_html": sys.argv[2]}))
    elif cmd == "status":
        for d in call("list"):
            print(f'{d["status"]:11} {d["kind"]:9} {d["id"]}: {d["title"]}')
            for c in d.get("comments") or []: print("      ", "✏️" if c["mode"] == "edit" else "💬", c["text"])
    elif cmd == "setkeys":
        # ключи соцсетей → в облачного бота, чтобы он сам публиковал Reels/Shorts после ОК (значения не печатаются)
        H = pathlib.Path.home(); rd = lambda n: (H / n).read_text().strip() if (H / n).exists() else ""
        sys.path.insert(0, str(HERE.parent / "tools")); import meta_publish
        b = {"ig_token": rd(".meta_aura_publish_key"), "ig_user": str(meta_publish.IG_ID), "th_token": rd(".threads_aura_key")}
        if (H / ".youtube_aura_client.json").exists() and (H / ".youtube_aura_token.json").exists():
            c = json.loads(rd(".youtube_aura_client.json"))["installed"]; t = json.loads(rd(".youtube_aura_token.json"))
            b.update(yt_client_id=c["client_id"], yt_client_secret=c["client_secret"], yt_refresh=t["refresh_token"])
        print("записано в облако:", call("setkeys", b).get("set"))
    elif cmd == "miniapp":
        print(upload(HERE / "miniapp" / "index.html", "index.html"))

if __name__ == "__main__":
    main()
