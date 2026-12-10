#!/usr/bin/env python3
"""Комментарии Aura Media (Instagram @auramedia.asia и YouTube «Aura Media Asia»), с 10.12.2026 по решению Азамата — как у Formada.
Всё уходит в бот @auramedia_press_bot одной заявкой (kind "comments"); после ОК бот сам отправляет ответы. Компьютер после ОК не нужен.

  python3 -I tools/comments.py inbox [--days 7]   — новые комментарии под НАШИМИ постами и роликами без нашего ответа (JSON)
  python3 -I tools/comments.py fresh [--days 3]   — наши новые ролики/посты без нашего первого комментария (JSON)
  python3 -I tools/comments.py big [--hours 48]   — свежие ролики больших каналов брендов ЦА на YouTube (RSS радара), где нас ещё нет (JSON)
  python3 -I tools/comments.py send <items.json>  — отправить заявку в бот: [{"platform","op":"reply"|"top","id","author","quote","post","big","text","tr"}]
  python3 -I tools/comments.py skip <platform> <id>…   — просмотрено без ответа (спам, «👍», реклама)
  python3 -I tools/comments.py hide <id>…         — скрыть явный спам в Instagram (вернуть можно в приложении) и пометить просмотренным
Учёт — social/auto/comments-state.json (общий для обоих Маков, коммитить). Ключи не печатаются.
Правила тона и лимиты — АВТОЗАДАЧИ §15."""
import datetime as dt, json, pathlib, re, subprocess, sys, time, urllib.parse, urllib.request, urllib.error
from datetime import datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1]; H = pathlib.Path.home()
ST = ROOT / "social/auto/comments-state.json"
FB = "https://graph.facebook.com/v21.0"; IG = "17841458884184588"; IG_NAME = "auramedia.asia"
YT = "https://www.googleapis.com/youtube/v3"; YT_CH = "UCAioW7NpBMn-ai9DkdW6gDw"
BIG_PER_DAY, BIG_PER_CHANNEL = 15, 1

def key(n):
    p = H / f".{n}_key"; return p.read_text().strip() if p.exists() else None
def http(url, data=None, headers=None):
    try: return json.load(urllib.request.urlopen(urllib.request.Request(url, data=data, headers=headers or {}), timeout=60))
    except urllib.error.HTTPError as e: raise RuntimeError(f"{e.code} {e.read().decode()[:200]}")
def get(path, tok, **f): return http(f"{FB}/{path}?" + urllib.parse.urlencode({**f, "access_token": tok}))
def load():
    d = json.loads(ST.read_text()) if ST.exists() else {}
    for k in ("seen", "proposed", "first", "big"): d.setdefault(k, {})
    return d
def save(d): ST.write_text(json.dumps(d, ensure_ascii=False, indent=1))
def ts(s):
    try: return datetime.fromisoformat(str(s).replace("Z", "+00:00").replace("+0000", "+00:00"))
    except Exception: return datetime.now(timezone.utc)
_at = None
def yt_token():
    global _at
    if not _at:
        c = json.loads((H / ".youtube_aura_client.json").read_text())["installed"]; r = json.loads((H / ".youtube_aura_token.json").read_text())["refresh_token"]
        _at = http("https://oauth2.googleapis.com/token", urllib.parse.urlencode({"client_id": c["client_id"], "client_secret": c["client_secret"],
            "refresh_token": r, "grant_type": "refresh_token"}).encode())["access_token"]
    return _at
def yt(path, **f): return http(f"{YT}/{path}?" + urllib.parse.urlencode(f), headers={"Authorization": "Bearer " + yt_token()})

def inbox(days):
    st = load(); since = datetime.now(timezone.utc) - timedelta(days=days); out, errs = [], []
    def add(platform, cid, post, author, text, when):
        k = f"{platform}:{cid}"
        if k in st["seen"] or k in st["proposed"] or ts(when) < since: return
        out.append({"platform": platform, "id": cid, "post": post, "author": author, "text": (text or "")[:600], "time": when})
    T = key("meta_aura_publish")
    if T:
        try:
            for m in get(f"{IG}/media", T, fields="id,permalink,timestamp,comments_count,caption", limit=25).get("data", []):
                if not m.get("comments_count") or ts(m["timestamp"]) < since - timedelta(days=30): continue
                for c in get(f"{m['id']}/comments", T, fields="id,text,username,timestamp,replies{username}", limit=50).get("data", []):
                    if c.get("username") == IG_NAME or any(r.get("username") == IG_NAME for r in c.get("replies", {}).get("data", [])): continue
                    add("instagram", c["id"], m.get("permalink"), c.get("username"), c.get("text"), c["timestamp"])
        except RuntimeError as e: errs.append(f"Instagram: {e}")
    try:
        r = yt("commentThreads", part="snippet,replies", allThreadsRelatedToChannelId=YT_CH, maxResults=50, order="time")
        for th in r.get("items", []):
            s = th["snippet"]["topLevelComment"]["snippet"]
            if s.get("authorChannelId", {}).get("value") == YT_CH: continue
            if any(x["snippet"].get("authorChannelId", {}).get("value") == YT_CH for x in th.get("replies", {}).get("comments", [])): continue
            add("youtube", th["snippet"]["topLevelComment"]["id"], f"https://youtube.com/shorts/{th['snippet'].get('videoId', '')}",
                s.get("authorDisplayName"), s.get("textOriginal"), s["publishedAt"])
    except (RuntimeError, FileNotFoundError, KeyError) as e: errs.append(f"YouTube: {e}")
    out.sort(key=lambda x: x["time"])
    print(json.dumps({"new": out, "errors": errs}, ensure_ascii=False, indent=1))

def fresh(days):
    """наши ролики/посты за последние дни, под которыми ещё нет нашего первого комментария-вопроса"""
    st = load(); since = datetime.now(timezone.utc) - timedelta(days=days); out, errs = [], []
    T = key("meta_aura_publish")
    if T:
        try:
            for m in get(f"{IG}/media", T, fields="id,permalink,timestamp,caption,media_product_type", limit=15).get("data", []):
                if ts(m["timestamp"]) < since or f"instagram:{m['id']}" in st["first"]: continue
                mine = [c for c in get(f"{m['id']}/comments", T, fields="username", limit=50).get("data", []) if c.get("username") == IG_NAME]
                if mine: st["first"][f"instagram:{m['id']}"] = "уже был"; continue
                out.append({"platform": "instagram", "id": m["id"], "post": m.get("permalink"), "type": m.get("media_product_type"), "caption": (m.get("caption") or "")[:400]})
        except RuntimeError as e: errs.append(f"Instagram: {e}")
    try:
        up = yt("channels", part="contentDetails", id=YT_CH)["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
        for it in yt("playlistItems", part="snippet", playlistId=up, maxResults=15).get("items", []):
            s = it["snippet"]; vid = s["resourceId"]["videoId"]
            if ts(s["publishedAt"]) < since or f"youtube:{vid}" in st["first"]: continue
            th = yt("commentThreads", part="snippet", videoId=vid, maxResults=50).get("items", [])
            if any(x["snippet"]["topLevelComment"]["snippet"].get("authorChannelId", {}).get("value") == YT_CH for x in th):
                st["first"][f"youtube:{vid}"] = "уже был"; continue
            out.append({"platform": "youtube", "id": vid, "post": f"https://youtube.com/shorts/{vid}", "title": s["title"], "caption": s.get("description", "")[:400]})
    except (RuntimeError, KeyError) as e: errs.append(f"YouTube: {e}")
    save(st); print(json.dumps({"fresh": out, "errors": errs}, ensure_ascii=False, indent=1))

def big(hours):
    """свежие ролики каналов брендов ЦА из радара (RSS, без квоты): заметные (просмотры ≥ 1000), где мы ещё не писали"""
    st = load(); today = dt.date.today().isoformat(); used = sum(1 for v in st["big"].values() if v.get("date") == today)
    chans = [c for f in ("radar-sources.json", "radar-sources-extra.json") for c in json.loads((ROOT / "social/auto" / f).read_text()) if c.get("kind") == "brand"]
    since = datetime.now(timezone.utc) - timedelta(hours=hours); out = []
    for c in chans:
        try: x = urllib.request.urlopen(f"https://www.youtube.com/feeds/videos.xml?channel_id={c['id']}", timeout=20).read().decode()
        except Exception: continue
        for e in re.findall(r"<entry>(.*?)</entry>", x, re.S)[:5]:
            vid = re.search(r"<yt:videoId>(.*?)</yt:videoId>", e).group(1); pub = re.search(r"<published>(.*?)</published>", e).group(1)
            views = int((re.search(r'views="(\d+)"', e) or [0, 0])[1]); title = re.search(r"<title>(.*?)</title>", e).group(1)
            desc = (re.search(r"<media:description>(.*?)</media:description>", e, re.S) or [0, ""])[1]
            if ts(pub) < since or views < 1000 or f"youtube:{vid}" in st["big"]: continue
            if sum(1 for v in st["big"].values() if v.get("date") == today and v.get("channel") == c["id"]) >= BIG_PER_CHANNEL: continue
            out.append({"platform": "youtube", "id": vid, "post": f"https://youtube.com/watch?v={vid}", "author": c["name"], "brand": c.get("brand"),
                        "country": c.get("country"), "title": title, "desc": desc[:400], "views": views, "published": pub})
    out.sort(key=lambda v: -v["views"])
    print(json.dumps({"left_today": max(BIG_PER_DAY - used, 0), "videos": out[:max(BIG_PER_DAY - used, 0) * 2]}, ensure_ascii=False, indent=1))

def send(path):
    items = json.loads(pathlib.Path(path).read_text(encoding="utf-8")); st = load(); today = dt.date.today().isoformat()
    for x in items:
        if x.get("platform") not in ("instagram", "youtube") or x.get("op") not in ("reply", "top") or not x.get("id") or not x.get("text"):
            sys.exit(f"⛔ плохая строка: {x}")
        if re.search(r"https?://|t\.me/|auramedia\.uz", x["text"]) and x.get("big"): sys.exit("⛔ у чужих каналов — без ссылок")
    big_today = sum(1 for v in st["big"].values() if v.get("date") == today) + sum(1 for x in items if x.get("big"))
    if big_today > BIG_PER_DAY: sys.exit(f"⛔ лимит у больших каналов {BIG_PER_DAY} в день")
    stamp = datetime.now().strftime("%Y-%m-%d-%H%M")
    n = {"reply": sum(x["op"] == "reply" for x in items), "first": sum(x["op"] == "top" and not x.get("big") for x in items), "big": sum(bool(x.get("big")) for x in items)}
    d = [{"id": f"cm-{stamp}", "kind": "comments", "title": f"Комментарии: ответов {n['reply']}, первых {n['first']}, у больших {n['big']}",
          "text_html": "ОК — бот сам отправит всё по списку. «Правка» — напишите, что поменять.", "body_html": json.dumps({"items": items}, ensure_ascii=False)}]
    f = ROOT / "social/auto/pending" / f"cm-{stamp}.json"; f.parent.mkdir(exist_ok=True); f.write_text(json.dumps(d, ensure_ascii=False, indent=1))
    r = subprocess.run([sys.executable, "-I", str(ROOT / "review/tools/review.py"), "send", str(f)], capture_output=True, text=True)
    print(r.stdout.strip() or r.stderr.strip()[-300:])
    if r.returncode: sys.exit(1)
    for x in items:
        if x["op"] == "reply": st["proposed"][f"{x['platform']}:{x['id']}"] = int(time.time())
        elif x.get("big"): st["big"][f"youtube:{x['id']}"] = {"date": today, "channel": x.get("channel_id", x.get("author")), "draft": d[0]["id"]}
        else: st["first"][f"{x['platform']}:{x['id']}"] = d[0]["id"]
    save(st); f.unlink(missing_ok=True)

if __name__ == "__main__":
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    opt = lambda n, dflt: int(a[a.index(n) + 1]) if n in a else dflt
    if a[0] == "inbox": inbox(opt("--days", 7))
    elif a[0] == "fresh": fresh(opt("--days", 3))
    elif a[0] == "big": big(opt("--hours", 48))
    elif a[0] == "send": send(a[1])
    elif a[0] == "skip":
        st = load(); [st["seen"].__setitem__(f"{a[1]}:{i}", int(time.time())) for i in a[2:]]; save(st); print("помечено", len(a) - 2)
    elif a[0] == "hide":
        st = load(); T = key("meta_aura_publish"); ok, bad = [], []
        for i in a[1:]:
            try: http(f"{FB}/{i}", urllib.parse.urlencode({"hide": "true", "access_token": T}).encode()); st["seen"][f"instagram:{i}"] = int(time.time()); ok.append(i)
            except RuntimeError as e: bad.append(f"{i}: {e}"[:150])
        save(st); print(json.dumps({"hidden": ok, "failed": bad}, ensure_ascii=False))
    else: sys.exit(__doc__)
