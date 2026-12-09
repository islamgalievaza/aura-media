#!/usr/bin/env python3
"""Слежка за похожими медиа: что у них сейчас залетает → банк идей для рубрик (АВТОЗАДАЧИ §13).

  python3 -I tools/media_watch.py          — собрать Instagram и YouTube, записать выбросы в social/auto/idea-bank.json
  python3 -I tools/media_watch.py show     — показать свежие идеи (за 7 дней), лучшие сверху

Выброс = пост, у которого лайки+комментарии (Instagram) или просмотры (YouTube) в 5+ раз выше медианы этого медиа.
Instagram — через business_discovery (ключ ~/.meta_aura_key, не печатается), YouTube — публичные RSS-ленты с просмотрами.
Список медиа — WATCH ниже (анализ 09.12.2026, страница https://claude.ai/artifact/9uorXmre84HYTkUksRVy6h)."""
import datetime, json, pathlib, re, statistics, sys, urllib.parse, urllib.request, xml.etree.ElementTree as ET
ROOT = pathlib.Path(__file__).resolve().parents[1]
BANK = ROOT / "social/auto/idea-bank.json"
IG = ["adweek", "adage", "itsnicethat", "lbbonline", "cannes_lions", "welovedaily_", "kursiv.media", "thesteppe", "spot.uz", "kun.uz", "marketingharry"]
YT = ["spotuz", "sostav_ru", "AdAge", "CannesLions", "MarketingHarry", "itsnicethat", "KunUzofficial"]
X = 5
API = "https://graph.facebook.com/v24.0"
UA = {"User-Agent": "Mozilla/5.0", "Accept-Language": "en"}
NS = {"a": "http://www.w3.org/2005/Atom", "m": "http://search.yahoo.com/mrss/", "yt": "http://www.youtube.com/xml/schemas/2015"}


def get(u, raw=False):
    r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read()
    return r.decode("utf8", "ignore") if raw else json.loads(r)


def ig_all():
    tok = (pathlib.Path.home() / ".meta_aura_key").read_text().strip()
    me = get(f"{API}/me/accounts?fields=instagram_business_account&access_token={tok}")
    igu = next((p["instagram_business_account"]["id"] for p in me.get("data", []) if p.get("instagram_business_account")), "17841400919497992")
    F = "followers_count,media.limit(60){caption,media_type,media_product_type,like_count,comments_count,timestamp,permalink}"
    out = []
    for u in IG:
        try:
            d = get(f"{API}/{igu}?" + urllib.parse.urlencode({"fields": f"business_discovery.username({u}){{{F}}}", "access_token": tok}))["business_discovery"]
        except Exception as e:
            print("Instagram не отдал", u, str(e)[:80]); continue
        m = d.get("media", {}).get("data", [])
        sc = [x.get("like_count", 0) + x.get("comments_count", 0) for x in m]
        if len(sc) < 10: continue
        med = statistics.median(sc) or 1
        for x, s in zip(m, sc):
            if s >= X * med:
                out.append({"src": f"Instagram @{u}", "date": x["timestamp"][:10], "score": s, "x": round(s / med, 1),
                            "kind": "Reels" if x.get("media_product_type") == "REELS" else x["media_type"].lower(),
                            "text": (x.get("caption") or "")[:280], "url": x.get("permalink")})
    return out


def yt_all():
    out = []
    for h in YT:
        try:
            p = get(f"https://www.youtube.com/@{h}", raw=True)
            cid = (re.search(r'"externalId":"(UC[\w-]{22})"', p) or re.search(r'channel_id=(UC[\w-]{22})', p)).group(1)
            x = ET.fromstring(get(f"https://www.youtube.com/feeds/videos.xml?playlist_id=UUSH{cid[2:]}", raw=True))
        except Exception as e:
            print("YouTube не отдал", h, str(e)[:80]); continue
        v = [{"id": e.find("yt:videoId", NS).text, "t": e.find("a:title", NS).text, "d": e.find("a:published", NS).text[:10],
              "n": int(e.find("m:group/m:community/m:statistics", NS).get("views"))} for e in x.findall("a:entry", NS)]
        if len(v) < 6: continue
        med = statistics.median([y["n"] for y in v]) or 1
        for y in v:
            if y["n"] >= X * med:
                out.append({"src": f"YouTube @{h}", "date": y["d"], "score": y["n"], "x": round(y["n"] / med, 1), "kind": "Shorts",
                            "text": y["t"], "url": f"https://youtube.com/shorts/{y['id']}"})
    return out


def collect():
    bank = json.loads(BANK.read_text(encoding="utf-8")) if BANK.exists() else []
    seen = {b["url"]: b for b in bank}
    new = 0
    for it in ig_all() + yt_all():
        it["seen"] = datetime.date.today().isoformat()
        if it["url"] in seen: seen[it["url"]].update(score=it["score"], x=it["x"])
        else: bank.append(it); seen[it["url"]] = it; new += 1
    cut = (datetime.date.today() - datetime.timedelta(days=90)).isoformat()
    bank = [b for b in bank if b["date"] >= cut]
    BANK.write_text(json.dumps(bank, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"в банке идей {len(bank)}, новых {new}")
    show()


def show(days=7):
    bank = json.loads(BANK.read_text(encoding="utf-8")) if BANK.exists() else []
    cut = (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    fresh = sorted([b for b in bank if b["date"] >= cut], key=lambda b: -b["x"])
    print(f"свежие выбросы за {days} дн.: {len(fresh)}")
    for b in fresh[:15]:
        print(f"  {b['x']}× {b['src']} {b['date']} {b['kind']}: {b['text'][:140].replace(chr(10), ' ')} — {b['url']}")


if __name__ == "__main__":
    show() if sys.argv[1:] == ["show"] else collect()
