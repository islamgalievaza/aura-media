#!/usr/bin/env python3
"""Выкладка в Instagram @auramedia.asia и Threads после ОК в боте.

  python3 -I tools/meta_publish.py check   — какие ключи есть и что они умеют (ничего не публикует)
  python3 -I tools/meta_publish.py sync    — опубликовать то, что получило ОК в боте и ещё не выходило:
        • карусели (kind instagram, id ig-…)      → карусель в Instagram
        • Shorts   (kind instagram, id short-…)   → Reels в Instagram
        • посты Telegram в Threads больше НЕ копируем (план контента v1.1, 10.12.2026): у Threads свои
          текстовые посты (kind threads), их публикует сам облачный бот сразу после ОК.
  python3 -I tools/meta_publish.py sync --dry  — показать, что было бы опубликовано

Черновики берутся из social/queue/*.json, учёт — social/auto/meta-posted.json.
При первом запуске всё, что уже было согласовано раньше, помечается как сделанное (старое не выкладываем).
Ключи: ~/.meta_aura_publish_key (Instagram, публикация), ~/.threads_aura_key (Threads, 60 дней — продлевается сам раз в неделю). Не печатать.
~/.meta_aura_key не трогать — им только читает радар."""
import glob, html, json, pathlib, re, subprocess, sys, time, urllib.parse, urllib.request, urllib.error
ROOT = pathlib.Path(__file__).resolve().parents[1]
H = pathlib.Path.home()
LOG = ROOT / "social/auto/meta-posted.json"
RAW = "https://raw.githubusercontent.com/islamgalievaza/aura-media/main/"
FB, TH = "https://graph.facebook.com/v24.0", "https://graph.threads.net/v1.0"
FF = str(H / ".local/bin/ffmpeg")
DRY = "--dry" in sys.argv

def key(name):
    p = H / name
    return p.read_text().strip() if p.exists() else ""

def req(url, data=None, method=None):
    body = urllib.parse.urlencode(data).encode() if data is not None else None
    try:
        return json.load(urllib.request.urlopen(urllib.request.Request(url, data=body, method=method or ("POST" if body else "GET")), timeout=120))
    except urllib.error.HTTPError as e:
        raise RuntimeError(e.read().decode()[:400])

def scopes(tok):
    try: return req(f"{FB}/debug_token?" + urllib.parse.urlencode({"input_token": tok, "access_token": tok}))["data"].get("scopes", [])
    except Exception: return []

IG_ID = "17841458884184588"  # @auramedia.asia

def ig_user(tok):
    return IG_ID
    for p in req(f"{FB}/me/accounts?" + urllib.parse.urlencode({"fields": "instagram_business_account{username}", "access_token": tok}))["data"]:
        a = p.get("instagram_business_account") or {}
        if a.get("username") == "auramedia.asia": return a["id"]
    raise RuntimeError("ключ не видит Instagram auramedia.asia")

def plain(h, limit):
    t = re.sub(r"<br\s*/?>", "\n", h or ""); t = html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
    return t if len(t) <= limit else t[:limit - 1].rsplit(" ", 1)[0] + "…"

def log():
    return json.loads(LOG.read_text()) if LOG.exists() else None

def drafts():
    out = {}
    for f in sorted(glob.glob(str(ROOT / "social/queue/*.json"))):
        try: items = json.loads(pathlib.Path(f).read_text(encoding="utf-8"))
        except Exception: continue
        for d in items if isinstance(items, list) else [items]:
            if isinstance(d, dict) and d.get("id"): d["_dir"] = str(pathlib.Path(f).parent); out[d["id"]] = d
    return out

def approved():
    out = subprocess.run([sys.executable, "-I", str(ROOT / "review/tools/review.py"), "status"], capture_output=True, text=True, cwd=ROOT).stdout
    # Reels/Shorts (short-…) со статусом published выложил облачный бот — их здесь не трогаем (с 09.12.2026)
    return [l.split()[2].rstrip(":") for l in out.splitlines() if len(l.split()) > 2 and l.split()[0] in ("approved", "published") and not l.split()[2].startswith("short-")]

def public(paths):
    """Файлы → публичные ссылки raw.githubusercontent (png → jpg для Instagram), push при необходимости."""
    urls, new = [], []
    for p in paths:
        p = pathlib.Path(p)
        if p.suffix.lower() == ".png":
            j = p.with_suffix(".jpg")
            if not j.exists(): subprocess.run([FF, "-y", "-v", "error", "-i", str(p), "-q:v", "2", str(j)], check=True); new.append(j)
            p = j
        tracked = subprocess.run(["git", "ls-files", "--error-unmatch", str(p)], cwd=ROOT, capture_output=True).returncode == 0
        if not tracked: new.append(p)
        urls.append(RAW + urllib.parse.quote(str(p.resolve().relative_to(ROOT))))
    if new and not DRY:
        subprocess.run(["git", "add", *map(str, new)], cwd=ROOT, check=True)
        subprocess.run(["git", "commit", "-qm", "Соцсети: файлы для Instagram/Threads"], cwd=ROOT, check=True)
        subprocess.run(["git", "pull", "--rebase", "--autostash", "-q"], cwd=ROOT, check=True)
        subprocess.run(["git", "push", "-q"], cwd=ROOT, check=True)
        for u in urls:
            for _ in range(60):
                try:
                    if urllib.request.urlopen(urllib.request.Request(u, method="HEAD"), timeout=20).status == 200: break
                except Exception: pass
                time.sleep(5)
    return urls

def ig_wait(cid, tok):
    for _ in range(60):
        s = req(f"{FB}/{cid}?" + urllib.parse.urlencode({"fields": "status_code", "access_token": tok})).get("status_code")
        if s == "FINISHED": return
        if s == "ERROR": raise RuntimeError("Instagram не принял файл")
        time.sleep(5)

def ig_carousel(d, tok, uid):
    base = pathlib.Path(d["_dir"]); urls = public([base / x for x in d["images"][:10]])
    cap = plain(d.get("text_html", ""), 2100)
    if DRY: return f"карусель {len(urls)} слайдов"
    kids = [req(f"{FB}/{uid}/media", {"image_url": u, "is_carousel_item": "true", "access_token": tok})["id"] for u in urls]
    for k in kids: ig_wait(k, tok)
    c = req(f"{FB}/{uid}/media", {"media_type": "CAROUSEL", "children": ",".join(kids), "caption": cap, "access_token": tok})["id"]
    ig_wait(c, tok)
    return req(f"{FB}/{uid}/media_publish", {"creation_id": c, "access_token": tok})["id"]

def ig_reel(d, tok, uid):
    rec = next((x for x in json.loads((ROOT / "social/auto/shorts.json").read_text())["shorts"] if x["id"][:55] == d["id"]), None)
    if not rec: raise RuntimeError("нет записи в shorts.json")
    if rec.get("status") == "replaced": raise RuntimeError("заменён новой версией — не выкладываем")
    ready = ROOT / "social/queue/img" / d["id"] / "reels.mp4"   # видео, которое уже ушло в бот (лежит в репозитории)
    if ready.exists():
        cap = rec["title"].replace(" #Shorts", "") + "\n\nПолный разбор — на auramedia.uz"
        if DRY: return "Reels " + d["id"]
        u = public([ready])[0]
        c = req(f"{FB}/{uid}/media", {"media_type": "REELS", "video_url": u, "caption": cap, "share_to_feed": "true", "access_token": tok})["id"]
        ig_wait(c, tok)
        return req(f"{FB}/{uid}/media_publish", {"creation_id": c, "access_token": tok})["id"]
    sj = next((f for f in glob.glob(str(ROOT / "social/**/short.json"), recursive=True)
               if json.loads(pathlib.Path(f).read_text()).get("video") == rec["video"]), None)
    mp4 = pathlib.Path(sj).with_name("short.mp4") if sj else None
    if not mp4 or not mp4.exists(): raise RuntimeError("не найден short.mp4 — пересобери: tools/shorts.py make")
    pub = ROOT / "social/queue/img" / d["id"] / "short.mp4"
    if not pub.exists() and not DRY: pub.parent.mkdir(parents=True, exist_ok=True); pub.write_bytes(mp4.read_bytes())
    cap = rec["title"].replace(" #Shorts", "") + "\n\nПолный разбор — на auramedia.uz"
    if DRY: return "Reels " + rec["video"]
    u = public([pub])[0]
    c = req(f"{FB}/{uid}/media", {"media_type": "REELS", "video_url": u, "caption": cap, "share_to_feed": "true", "access_token": tok})["id"]
    ig_wait(c, tok)
    return req(f"{FB}/{uid}/media_publish", {"creation_id": c, "access_token": tok})["id"]

def threads(d, tok):
    text = plain(d.get("text_html", ""), 470)
    data = {"media_type": "TEXT", "text": text, "access_token": tok}
    if d.get("photo"):
        data.update(media_type="IMAGE", image_url=public([pathlib.Path(d["_dir"]) / d["photo"]])[0])
    if DRY: return "Threads " + data["media_type"]
    c = req(f"{TH}/me/threads", data)["id"]; time.sleep(30)
    return req(f"{TH}/me/threads_publish", {"creation_id": c, "access_token": tok})["id"]

def check():
    ig, th = key(".meta_aura_publish_key"), key(".threads_aura_key")
    s = scopes(ig) if ig else []
    print("Instagram:", "можно публиковать" if "instagram_content_publish" in s else "ключ только читает" if ig else "ключа нет")
    if th:
        try: print("Threads:", "ключ работает, аккаунт", req(f"{TH}/me?" + urllib.parse.urlencode({"fields": "username", "access_token": th})).get("username"))
        except Exception as e: print("Threads: ключ не работает —", str(e)[:120])
    else: print("Threads: ключа нет")

def th_refresh():
    """Ключ Threads живёт 60 дней: раз в неделю продлеваем (ключ должен быть старше суток)."""
    p = H / ".threads_aura_key"
    if not p.exists() or time.time() - p.stat().st_mtime < 7 * 86400 or DRY: return
    try:
        new = req("https://graph.threads.net/refresh_access_token?" + urllib.parse.urlencode({"grant_type": "th_refresh_token", "access_token": p.read_text().strip()}))["access_token"]
        p.write_text(new); p.chmod(0o600); print("ключ Threads продлён")
    except Exception as e:
        print("⚠️ ключ Threads не продлился:", str(e)[:150])

def sync():
    th_refresh()
    ig, th = key(".meta_aura_publish_key"), key(".threads_aura_key")
    can_ig = bool(ig) and "instagram_content_publish" in scopes(ig)
    can_th = bool(th)
    ok = approved(); L = log()
    if L is None:  # первый запуск: старое не выкладываем
        L = {"done": sorted(ok), "posts": []}
        if not DRY: LOG.write_text(json.dumps(L, ensure_ascii=False, indent=1))
        print("первый запуск: отмечено как уже бывшее —", len(ok)); return
    D = drafts(); uid = ig_user(ig) if can_ig else None; n = 0
    for i in ok:
        if i in L["done"] or i not in D: continue
        d = D[i]
        try:
            if d["kind"] == "instagram" and i.startswith("short-"):
                if not can_ig: continue
                r = ig_reel(d, ig, uid); where = "Instagram Reels"
            elif d["kind"] == "instagram":
                if not can_ig: continue
                r = ig_carousel(d, ig, uid); where = "Instagram"
            elif d["kind"] == "telegram":
                continue   # план контента v1.1: Telegram не дублируем в Threads
            else:
                continue
        except Exception as e:
            print("⚠️", i, str(e)[:200]); continue
        print(where, "←", i, r); n += 1
        if not DRY:
            L["done"].append(i); L["posts"].append({"id": i, "where": where, "result": r, "at": time.strftime("%Y-%m-%d %H:%M")})
            LOG.write_text(json.dumps(L, ensure_ascii=False, indent=1))
    print("опубликовано:", n, "" if can_ig else "(Instagram: нет прав)", "" if can_th else "(Threads: нет ключа)")

if __name__ == "__main__":
    c = sys.argv[1] if len(sys.argv) > 1 else ""
    if c == "check": check()
    elif c == "sync": sync()
    else: print(__doc__)
