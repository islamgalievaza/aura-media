#!/usr/bin/env python3
"""Ежедневная сводка цифр по роликам Aura Media (аудит продвижения 11.12.2026,
https://claude.ai/artifact/9t59nFL4r8mJZAXsU5Pj2U).

  python3 -I tools/stats_daily.py          — собрать цифры, записать social/auto/stats/<дата>.json, прислать сводку в бот
  python3 -I tools/stats_daily.py --dry    — то же, но в бот не отправлять (только печать)

Instagram @auramedia.asia: охват, просмотры, досмотр, пересылки, сохранения Reels за 7 дней.
YouTube «Aura Media Asia»: просмотры Shorts за 7 дней и откуда пришли зрители (лента Shorts / поиск / прочее).
Formada для сравнения: просмотры YouTube и лайки Instagram за 7 дней.
Цели до 28.12: медиана охвата Reels 300+, лента Shorts > 50% просмотров, 5+ пересылок на ролик.
Ключи: ~/.meta_aura_publish_key, ~/.meta_aura_key, ~/.youtube_aura_*.json — не печатаются. Бесплатно, без Apify."""
import datetime, json, pathlib, statistics, subprocess, sys, urllib.error, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[1]
H = pathlib.Path.home()
FB, Y, YA = "https://graph.facebook.com/v24.0", "https://www.googleapis.com/youtube/v3", "https://youtubeanalytics.googleapis.com/v2/reports"
IG_ID = "17841458884184588"
TODAY = datetime.date.today()
SINCE = TODAY - datetime.timedelta(days=7)


def get(u, hdr=None):
    try:
        return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=hdr or {}), timeout=60))
    except urllib.error.HTTPError as e:
        return {"error": e.read().decode("utf8", "ignore")[:200]}


def instagram():
    tok = (H / ".meta_aura_publish_key").read_text().strip()
    me = get(f"{FB}/{IG_ID}?" + urllib.parse.urlencode({"fields": "followers_count", "access_token": tok}))
    m = get(f"{FB}/{IG_ID}/media?" + urllib.parse.urlencode({"fields": "id,caption,media_product_type,timestamp,permalink,like_count,comments_count", "limit": 50, "access_token": tok})).get("data", [])
    out = []
    for x in m:
        if x.get("media_product_type") != "REELS" or x["timestamp"][:10] < SINCE.isoformat(): continue
        r = get(f"{FB}/{x['id']}/insights?" + urllib.parse.urlencode({"metric": "reach,views,saved,shares,ig_reels_avg_watch_time", "access_token": tok}))
        ins = {i["name"]: i["values"][0]["value"] for i in r.get("data", [])}
        out.append({"date": x["timestamp"][:16], "title": (x.get("caption") or "").split("\n")[0][:70], "reach": ins.get("reach", 0), "views": ins.get("views", 0),
                    "shares": ins.get("shares", 0), "saved": ins.get("saved", 0), "watch_s": round(ins.get("ig_reels_avg_watch_time", 0) / 1000, 1),
                    "likes": x.get("like_count", 0), "comments": x.get("comments_count", 0), "url": x.get("permalink")})
    return {"followers": me.get("followers_count"), "reels": out}


def yt_token():
    C = json.loads((H / ".youtube_aura_client.json").read_text()); C = C.get("installed", C.get("web", C))
    T = json.loads((H / ".youtube_aura_token.json").read_text())
    return json.load(urllib.request.urlopen(urllib.request.Request(C["token_uri"], data=urllib.parse.urlencode({
        "client_id": C["client_id"], "client_secret": C["client_secret"], "refresh_token": T["refresh_token"], "grant_type": "refresh_token"}).encode())))["access_token"]


def youtube():
    hdr = {"Authorization": "Bearer " + yt_token()}
    ch = get(f"{Y}/channels?part=statistics,contentDetails&mine=true", hdr)["items"][0]
    up = ch["contentDetails"]["relatedPlaylists"]["uploads"]
    ids = [i["contentDetails"]["videoId"] for i in get(f"{Y}/playlistItems?part=contentDetails&maxResults=50&playlistId={up}", hdr).get("items", [])]
    vids = []
    for v in get(f"{Y}/videos?part=snippet,statistics,status&id={','.join(ids)}", hdr).get("items", []) if ids else []:
        if v["status"]["privacyStatus"] != "public" or v["snippet"]["publishedAt"][:10] < SINCE.isoformat(): continue
        vids.append({"date": v["snippet"]["publishedAt"][:16], "title": v["snippet"]["title"].replace(" #Shorts", "").replace(" #Short", "")[:70],
                     "views": int(v["statistics"].get("viewCount", 0)), "id": v["id"]})
    q = urllib.parse.urlencode({"ids": "channel==MINE", "startDate": SINCE.isoformat(), "endDate": TODAY.isoformat(), "metrics": "views", "dimensions": "insightTrafficSourceType"})
    src = {r[0]: r[1] for r in get(f"{YA}?{q}", hdr).get("rows", [])}
    return {"subs": int(ch["statistics"].get("subscriberCount", 0)), "views_total": int(ch["statistics"].get("viewCount", 0)), "videos": vids, "sources": src}


def formada():
    out = {}
    try:  # YouTube — публичные цифры через тот же ключ
        hdr = {"Authorization": "Bearer " + yt_token()}
        c = get(f"{Y}/channels?part=statistics&forHandle=formadauz", hdr)["items"][0]["statistics"]
        out["yt_views_total"], out["yt_subs"] = int(c.get("viewCount", 0)), int(c.get("subscriberCount", 0))
    except Exception as e:
        out["yt_error"] = str(e)[:80]
    try:  # Instagram — business_discovery, ключ радара
        tok = (H / ".meta_aura_key").read_text().strip()
        d = get(f"{FB}/{IG_ID}?" + urllib.parse.urlencode({"fields": "business_discovery.username(formada.uz){followers_count,media.limit(40){like_count,timestamp}}", "access_token": tok}))["business_discovery"]
        likes = [x.get("like_count", 0) for x in d["media"]["data"] if x["timestamp"][:10] >= SINCE.isoformat()]
        out["ig_followers"], out["ig_median_likes"] = d["followers_count"], statistics.median(likes) if likes else 0
    except Exception as e:
        out["ig_error"] = str(e)[:80]
    return out


def main():
    ig, yt, fo = instagram(), youtube(), formada()
    snap = {"date": TODAY.isoformat(), "instagram": ig, "youtube": yt, "formada": fo}
    d = ROOT / "social/auto/stats"; d.mkdir(parents=True, exist_ok=True)
    prev = sorted(p for p in d.glob("*.json") if p.stem < TODAY.isoformat())
    (d / f"{TODAY.isoformat()}.json").write_text(json.dumps(snap, ensure_ascii=False, indent=1))
    old = json.loads(prev[-1].read_text()) if prev else None

    R = ig["reels"]; reach = [r["reach"] for r in R]
    med = statistics.median(reach) if reach else 0
    sh = sum(r["shares"] for r in R)
    src = yt["sources"]; total = sum(src.values()) or 1; feed = src.get("SHORTS", 0)
    ok = lambda c: "✅" if c else "⬜"
    lines = [f"<b>📊 Цифры роликов за 7 дней ({SINCE:%d.%m}–{TODAY:%d.%m})</b>", "",
             f"<b>Instagram</b> · подписчиков {ig['followers']}" + (f" ({ig['followers'] - old['instagram']['followers']:+d})" if old and old["instagram"].get("followers") is not None else ""),
             f"{ok(med >= 300)} медиана охвата Reels: <b>{med:g}</b> (цель 300+)",
             f"{ok(R and sh / len(R) >= 5)} пересылок: {sh} на {len(R)} роликов (цель 5+ на ролик)"]
    for r in sorted(R, key=lambda r: -r["reach"])[:3]:
        lines.append(f"• {r['reach']} охват · {r['watch_s']} с досмотр · {r['shares']} перес. — {r['title']}")
    lines += ["", f"<b>YouTube</b> · подписчиков {yt['subs']}, просмотров всего {yt['views_total']}",
              f"{ok(feed / total > 0.5)} из ленты Shorts: <b>{feed}</b> из {sum(src.values())} ({feed * 100 // total}%, цель > 50%); поиск {src.get('YT_SEARCH', 0)}"]
    for v in sorted(yt["videos"], key=lambda v: -v["views"])[:3]:
        lines.append(f"• {v['views']} просм. — {v['title']}")
    if fo.get("yt_views_total") is not None:
        lines += ["", f"<b>Formada</b>: YouTube {fo['yt_views_total']:,} просм., ".replace(",", " ", 1) + f"{fo['yt_subs']} подп."
                  + (f"; Instagram {fo.get('ig_followers')} подп., медиана лайков {fo.get('ig_median_likes'):g}" if "ig_followers" in fo else "")]
    msg = "\n".join(lines)
    print(msg)
    if "--dry" not in sys.argv:
        subprocess.run([sys.executable, "-I", str(ROOT / "review/tools/review.py"), "notify", msg], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
