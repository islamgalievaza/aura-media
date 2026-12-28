#!/usr/bin/env python3
"""Сетка рубрик Shorts/Reels Aura Media (проверка гипотезы с 10.12.2026, см. АВТОЗАДАЧИ §13).

  python3 -I tools/rubric.py today 12|16|20      — какая рубрика в этот эфир сегодня + что уже было в ней (не повторяться)
  python3 -I tools/rubric.py log 12 <рубрика> <short-id> "<тема>" [<тип хука> "<первая фраза голоса>"]
                                                 — записать сделанный ролик в social/auto/rubrics-log.json
                                                   типы хуков — social/auto/hooks.md (контраст, цифра, впервые, люди, скандал, деньги, перевёртыш, странный пример, закулисье, вопрос-ответ, стоп, звезда, сравнение времён)
  python3 -I tools/rubric.py orders <задача>      — заказ редакции на сегодня для задачи (shorts-12|shorts-16|shorts-20|ig|seo|news-09:30|news-16:30)
  python3 -I tools/rubric.py report [дней=7]     — просмотры YouTube и лайки Instagram по рубрикам (для отчёта по понедельникам)

Сетка и правила рубрик — social/auto/rubrics.json. Учёт роликов — social/auto/shorts.json (id short-… → id видео YouTube).
Ключи не печатаются."""
import datetime, json, pathlib, statistics, sys, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[1]
CONF = json.loads((ROOT / "social/auto/rubrics.json").read_text(encoding="utf-8"))
LOG = ROOT / "social/auto/rubrics-log.json"
SHORTS = ROOT / "social/auto/shorts.json"
H = pathlib.Path.home()


def load_log():
    return json.loads(LOG.read_text(encoding="utf-8")) if LOG.exists() else []


def order_for(day, task):
    """Заказ редакции (rubrics.json → orders) на этот день для задачи. Важнее сетки и сезона."""
    for o in CONF.get("orders", []):
        for p in o["parts"]:
            if p["date"] == day.isoformat() and p["task"] == task: return o, p
    return None, None


def orders(task):
    d = datetime.date.today(); o, p = order_for(d, task)
    if not o: print(f"заказа редакции на {d.isoformat()} для {task} нет — работай по своему разделу"); return
    print(f"⭐ ЗАКАЗ РЕДАКЦИИ ({CONF.get('orders_note','')})")
    print(f"тема: {o['title']}\nчто сделать сегодня: {p['what']}\nбриф: {o['brief']}\nобразец у мировых изданий: {o.get('world_ref','—')}\nидея хука (проверь по hooks.md): {o.get('hook_idea','—')}")
    other = [f"{x['date']} {x['task']}: {x['what']}" for x in o["parts"] if x is not p]
    if other: print("другие части этой темы (не делать сегодня):", "; ".join(other))


def rubric_for(day, slot):
    """day — datetime.date, slot — '12'|'16'|'20'."""
    o, p = order_for(day, "shorts-" + slot)
    if o and p.get("rubric"): return p["rubric"]
    i = CONF["slots"].index(slot)
    rid = CONF["grid"][str(day.isoweekday())][i]
    s = CONF.get("season") or {}
    if s and s["from"] <= day.isoformat() <= s["to"] and [day.isoweekday(), slot] in s["cells"]:
        rid = s["rubric"]
    return rid


def today(slot):
    d = datetime.date.today(); rid = rubric_for(d, slot); r = CONF["rubrics"][rid]
    t = CONF["test"]
    print(f"Эфир {slot}:00, {d.isoformat()} ({'идёт проверка гипотезы до ' + t['to'] if t['from'] <= d.isoformat() <= t['to'] else ('проверка начнётся ' + t['from'] if d.isoformat() < t['from'] else 'проверка закончена — сетку пересматриваем')})")
    print(f"РУБРИКА: {rid} — {r['name']} ({r['family']})")
    o, p = order_for(d, "shorts-" + slot)
    if o: print(f"⭐ ЗАКАЗ РЕДАКЦИИ, тема задана: {o['title']}\n   сегодня: {p['what']}\n   бриф: {o['brief']}\n   образец у мировых изданий: {o.get('world_ref','—')}")
    print(f"kicker: «{r['kicker']} · <СТРАНА>»   длина: {r['len']}   mood: {r['mood']}")
    print(f"что делать: {r['do']}")
    print(f"факты брать: {r['src']}")
    print(f"если тему с фактами не найти: рубрика {CONF['fallback']} — {CONF['rubrics'][CONF['fallback']]['name']}")
    done = [x for x in load_log() if x["rubric"] == rid][-8:]
    if done:
        print("уже было в этой рубрике (не повторять):")
        for x in done: print(f"  {x['date']}: {x['topic']}")
    already = [x for x in load_log() if x["date"] == d.isoformat()]
    if any(x["slot"] == slot for x in already): print("⚠️ в этот эфир сегодня ролик уже сделан:", [x["topic"] for x in already if x["slot"] == slot])
    if already: print("сегодня уже:", "; ".join(f"{x['slot']}:00 {x['topic']}" for x in already))


HOOKS = ["контраст", "цифра", "впервые", "люди", "скандал", "деньги", "перевёртыш", "странный пример", "закулисье", "вопрос-ответ", "стоп", "звезда", "сравнение времён"]


def log(slot, rid, sid, topic, hook="", hook_text=""):
    if rid not in CONF["rubrics"]: sys.exit(f"нет рубрики {rid}")
    if hook and hook not in HOOKS: sys.exit(f"тип хука {hook}? есть: {', '.join(HOOKS)}")
    L = load_log()
    L.append({"date": datetime.date.today().isoformat(), "slot": slot, "rubric": rid, "short": sid, "topic": topic,
              "planned": rubric_for(datetime.date.today(), slot), "hook": hook, "hook_text": hook_text,
              "order": (order_for(datetime.date.today(), "shorts-" + slot)[0] or {}).get("id", "")})
    LOG.write_text(json.dumps(L, ensure_ascii=False, indent=1), encoding="utf-8")
    print("записано:", rid, sid)


def yt_views(ids):
    if not ids: return {}
    C = json.loads((H / ".youtube_aura_client.json").read_text())["installed"]
    T = json.loads((H / ".youtube_aura_token.json").read_text())
    tok = json.load(urllib.request.urlopen(urllib.request.Request(C["token_uri"], data=urllib.parse.urlencode({
        "client_id": C["client_id"], "client_secret": C["client_secret"],
        "refresh_token": T["refresh_token"], "grant_type": "refresh_token"}).encode())))["access_token"]
    out = {}
    for k in range(0, len(ids), 50):
        q = ",".join(ids[k:k + 50])
        r = json.load(urllib.request.urlopen(urllib.request.Request(
            f"https://www.googleapis.com/youtube/v3/videos?part=statistics&id={q}", headers={"Authorization": "Bearer " + tok})))
        for it in r.get("items", []):
            st = it["statistics"]; out[it["id"]] = {"views": int(st.get("viewCount", 0)), "likes": int(st.get("likeCount", 0)), "comments": int(st.get("commentCount", 0))}
    return out


def ig_media():
    """Лайки наших Reels в Instagram (business_discovery своего аккаунта). Сопоставляем по началу подписи."""
    try:
        tok = (H / ".meta_aura_key").read_text().strip(); API = "https://graph.facebook.com/v24.0"
        me = json.load(urllib.request.urlopen(f"{API}/me/accounts?fields=instagram_business_account&access_token={tok}", timeout=30))
        igu = next((p["instagram_business_account"]["id"] for p in me.get("data", []) if p.get("instagram_business_account")), "17841400919497992")
        q = urllib.parse.urlencode({"fields": "business_discovery.username(auramedia.asia){media.limit(100){caption,like_count,comments_count,timestamp,media_product_type}}", "access_token": tok})
        return json.load(urllib.request.urlopen(f"{API}/{igu}?{q}", timeout=30))["business_discovery"]["media"]["data"]
    except Exception as e:
        print("Instagram не ответил:", str(e)[:120]); return []


def report(days=7):
    since = (datetime.date.today() - datetime.timedelta(days=days)).isoformat()
    L = [x for x in load_log() if x["date"] >= since]
    if not L: print("за период роликов по сетке нет"); return
    S = {x["id"]: x for x in (json.loads(SHORTS.read_text())["shorts"] if SHORTS.exists() else [])}
    vids = [S[x["short"]]["video"] for x in L if S.get(x["short"], {}).get("video") and S[x["short"]]["status"] == "public"]
    V = yt_views(vids); IG = ig_media()
    rows = []
    for x in L:
        s = S.get(x["short"], {}); v = V.get(s.get("video") or "", {})
        title = (s.get("title") or "").replace(" #Shorts", "")[:30].lower()
        ig = next((m for m in IG if title and title in (m.get("caption") or "").lower()), None)
        rows.append({**x, "published": s.get("status") == "public", "yt": v.get("views"), "yt_eng": (v.get("likes", 0) + v.get("comments", 0)) if v else None,
                     "ig": (ig.get("like_count", 0) + ig.get("comments_count", 0)) if ig else None})
    pub = [r for r in rows if r["yt"] is not None]
    med = statistics.median([r["yt"] for r in pub]) if pub else 0
    print(f"Роликов по сетке за {days} дн.: {len(rows)}, вышло: {len(pub)}, медиана просмотров YouTube: {med:.0f}")
    by = {}
    for r in rows: by.setdefault(r["rubric"], []).append(r)
    tab = []
    for rid, rs in by.items():
        ys = [r["yt"] for r in rs if r["yt"] is not None]; igs = [r["ig"] for r in rs if r["ig"] is not None]
        m = statistics.median(ys) if ys else None
        tab.append((rid, len(rs), len(ys), m, statistics.median(igs) if igs else None, (m / med) if (m is not None and med) else None))
    tab.sort(key=lambda t: -(t[5] if t[5] is not None else -1))
    print("рубрика | сделано | вышло | медиана YouTube | медиана лайков IG | к нашей медиане")
    for t in tab:
        print(f"{CONF['rubrics'][t[0]]['name']} | {t[1]} | {t[2]} | {t[3] if t[3] is not None else '—'} | {t[4] if t[4] is not None else '—'} | {f'{t[5]:.1f}×' if t[5] is not None else '—'}")
    hk = {}
    for r in pub:
        if r.get("hook"): hk.setdefault(r["hook"], []).append(r["yt"])
    if hk:
        print("тип хука | роликов | медиана YouTube | к нашей медиане")
        for h, ys in sorted(hk.items(), key=lambda t: -statistics.median(t[1])):
            m = statistics.median(ys); print(f"{h} | {len(ys)} | {m:.0f} | {f'{m / med:.1f}×' if med else '—'}")
    best = sorted(pub, key=lambda r: -r["yt"])[:3]
    if best: print("лучшие ролики:", "; ".join(f"{r['topic']} ({r['yt']}) — хук: «{r.get('hook_text') or '?'}»" for r in best))
    worst = sorted(pub, key=lambda r: r["yt"])[:3] if len(pub) > 5 else []
    if worst: print("худшие ролики:", "; ".join(f"{r['topic']} ({r['yt']}) — хук: «{r.get('hook_text') or '?'}»" for r in worst))
    orr = [r for r in pub if r.get("order")]; base = [r["yt"] for r in pub if not r.get("order")]
    if orr:
        mb = statistics.median(base) if base else 0
        print("Разборы из радара трендов (заказы редакции) против обычных роликов сетки:")
        for r in orr:
            k = f" ({r['yt'] / mb:.1f}× к обычным)" if mb else ""
            print(f"  {r['topic']} — {r['yt']} просмотров{k}")
        print(f"  медиана разборов: {statistics.median([r['yt'] for r in orr]):.0f}, обычных: {mb:.0f}")
    skipped = [r for r in rows if not r["published"]]
    if skipped: print("не вышли (❌ или ждут ОК):", "; ".join(r["topic"] for r in skipped))


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    if a[0] == "today": today(a[1])
    elif a[0] == "orders": orders(a[1])
    elif a[0] == "log": log(a[1], a[2], a[3], a[4] if len(a) > 4 else "", a[5] if len(a) > 5 else "", a[6] if len(a) > 6 else "")
    elif a[0] == "report": report(int(a[1]) if len(a) > 1 else 7)
    else: sys.exit(__doc__)
