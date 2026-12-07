#!/usr/bin/env python3
"""Витрина рекламы: собирает кампании брендов из библиотеки рекламы Meta отдельным браузером без входа в Facebook.

Запуск (Mac Азамата, браузер для сбора стоит в ~/.local/aura-pw):
  ~/.local/aura-pw/venv/bin/python tools/ads_collect.py [--brands 10] [--upload 6] [--only "Kaspi.kz"]

Что делает:
1. Для каждого бренда из content/meta/pages.json (page_id найден через официальный Instagram) открывает его объявления в эфире.
2. Склеивает версии одного объявления (collation_id у Meta) в кампанию → content/ads/<collation_id>.json.
3. Для новых кампаний: обложка WebP и превью 4 с без звука → репозиторий ../aura-ads-media (GitHub Pages),
   полный ролик → YouTube-канал Aura Media Asia (не больше --upload в сутки, сначала долгожители и кампании с версиями).
4. У старых обновляет «в эфире» и дату последнего показа. Кампании, которых больше нет в эфире, помечает active=false.
Медленно и вежливо: пауза между брендами, только наши бренды, только объявления в эфире."""
import argparse, asyncio, datetime, json, pathlib, random, re, subprocess, sys, tempfile, time, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
MEDIA = ROOT.parent / "aura-ads-media"
MEDIA_URL = "https://islamgalievaza.github.io/aura-ads-media"
ADS = ROOT / "content/ads"; ADS.mkdir(parents=True, exist_ok=True)
FF = "ffmpeg" if subprocess.run(["which", "ffmpeg"], capture_output=True).returncode == 0 else str(pathlib.Path.home() / ".local/bin/ffmpeg")
ISO = {"Узбекистан": "UZ", "Казахстан": "KZ", "Кыргызстан": "KG", "Таджикистан": "TJ", "Туркменистан": "TM"}
TODAY = datetime.date.today().isoformat()
PENDING = pathlib.Path.home() / ".local/aura-pw/yt-pending.json"  # очередь роликов на YouTube (локальные файлы, вне репозитория)
pending = json.loads(PENDING.read_text()) if PENDING.exists() else {}

def campaigns_from(text):
    """Вынимает массивы collated_results из ответа страницы."""
    dec = json.JSONDecoder(); out = []
    for m in re.finditer(r'"collated_results":', text):
        try: arr, _ = dec.raw_decode(text, m.end()); out.append(arr)
        except Exception: pass
    return out

async def fetch_page(pw, page_id, cc, est=0):
    b = await pw.chromium.launch(headless=True)
    ctx = await b.new_context(locale="ru-RU", viewport={"width": 1280, "height": 1800})
    pg = await ctx.new_page(); bodies = []
    async def on_resp(r):
        if "graphql" in r.url:
            try: bodies.append(await r.text())
            except Exception: pass
    pg.on("response", on_resp)
    await pg.goto(f"https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country={cc}&media_type=all&search_type=page&view_all_page_id={page_id}", wait_until="domcontentloaded", timeout=60000)
    await pg.wait_for_timeout(7000)
    # листаем, пока Meta догружает новые объявления: у больших брендов (Uzum, Payme, TBC — сотни) глубже,
    # остановка после 3 пустых прокруток подряд или на потолке (по оценке числа объявлений)
    cap, idle, last = min(60, 4 + est // 8), 0, len(bodies)
    for _ in range(cap):
        await pg.mouse.wheel(0, 5000); await pg.wait_for_timeout(2200)
        if len(bodies) == last:
            idle += 1
            if idle >= 3: break
        else: idle, last = 0, len(bodies)
    bodies.append(await pg.content()); await b.close()
    return "\n".join(bodies)

def creative(snap):
    vids = [v for v in (snap.get("videos") or []) if v.get("video_sd_url") or v.get("video_hd_url")]
    vids += [c for c in (snap.get("cards") or []) if c.get("video_sd_url") or c.get("video_hd_url")]
    imgs = [i.get("original_image_url") or i.get("resized_image_url") for i in (snap.get("images") or [])]
    imgs += [c.get("original_image_url") or c.get("resized_image_url") for c in (snap.get("cards") or [])]
    imgs = [i for i in imgs if i]
    body = (snap.get("body") or {}).get("text") or next((c.get("body") for c in (snap.get("cards") or []) if c.get("body")), "") or ""
    if "{{" in body: body = next((c.get("body") for c in (snap.get("cards") or []) if c.get("body") and "{{" not in c.get("body")), "") or ""
    title = snap.get("title") or next((c.get("title") for c in (snap.get("cards") or []) if c.get("title")), None)
    if title and ("{{" in title or re.match(r"(?i)(just a moment|loading|attention required|access denied)", title.strip())): title = None
    catalog = "{{" in json.dumps(snap, ensure_ascii=False)
    link = snap.get("link_url") or next((c.get("link_url") for c in (snap.get("cards") or []) if c.get("link_url")), None)
    v = vids[0] if vids else None
    return {"catalog": catalog and not v, "format": "video" if v else ("carousel" if len(snap.get("cards") or []) > 1 else "image"),
            "video": (v.get("video_sd_url") or v.get("video_hd_url")) if v else None, "video_hd": v.get("video_hd_url") if v else None,
            "poster": (v.get("video_preview_image_url") if v else None) or (imgs[0] if imgs else None),
            "body": body.strip(), "title": title, "cta": snap.get("cta_text"), "link": link, "caption": snap.get("caption")}

def dl(url, path):
    path.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60).read()); return path

def make_media(cid, cr):
    """Обложка 480 px WebP и превью 4 с MP4 без звука — в репозиторий aura-ads-media."""
    out = {}
    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        if cr["poster"]:
            src = dl(cr["poster"], td / "p.jpg")
            subprocess.run([FF, "-loglevel", "error", "-y", "-i", str(src), "-vf", "scale='min(480,iw)':-2", "-c:v", "libwebp", "-quality", "74", str(MEDIA / "p" / f"{cid}.webp")], check=True)
            out["poster"] = f"{MEDIA_URL}/p/{cid}.webp"
        if cr["video"]:
            src = dl(cr["video"], td / "v.mp4"); out["_video_file"] = str(src)
            subprocess.run([FF, "-loglevel", "error", "-y", "-ss", "0.5", "-t", "4", "-i", str(src), "-an", "-vf", "scale='min(360,iw)':-2,fps=24", "-c:v", "libx264", "-profile:v", "baseline", "-crf", "30", "-movflags", "+faststart", str(MEDIA / "v" / f"{cid}.mp4")], check=True)
            out["preview"] = f"{MEDIA_URL}/v/{cid}.mp4"
            dur = subprocess.run(["ffprobe" if FF == "ffmpeg" else FF.replace("ffmpeg", "ffprobe"), "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(src)], capture_output=True, text=True).stdout.strip()
            out["duration"] = round(float(dur)) if dur else None
            # полный ролик сохраняем во временную папку для загрузки на YouTube
            keep = pathlib.Path.home() / ".local/aura-pw/videos" / f"aura-ad-{cid}.mp4"; keep.parent.mkdir(parents=True, exist_ok=True); keep.write_bytes(src.read_bytes()); out["_video_file"] = str(keep)
    return out

def yt_upload(path, c):
    head = (c.get('title') or (c.get('body') or 'реклама').split('\n')[0]).strip()
    title = f"{c['brand']}: {head}"[:95]
    desc = (f"Реклама {c['brand']} ({c['country']}) в Instagram и Facebook, в эфире с {c['start']}.\n\n{c.get('body','')[:1500]}\n\n"
            f"Разбор и все кампании бренда — Aura Media: https://auramedia.uz/vitrina/\n"
            f"Источник: библиотека рекламы Meta. Ролик принадлежит правообладателю и показан в обзорных целях.")
    r = subprocess.run([sys.executable if "aura-pw" not in sys.executable else "python3", "-I", str(ROOT / "tools/youtube_upload.py"), path, "--title", title, "--description", desc,
                        "--tags", f"реклама,{c['brand']},{c['country']},Aura Media"], capture_output=True, text=True)
    return r.stdout.strip().splitlines()[-1] if r.returncode == 0 and r.stdout.strip() else None

async def main():
    a = argparse.ArgumentParser(); a.add_argument("--brands", type=int, default=100); a.add_argument("--upload", type=int, default=6); a.add_argument("--only")
    x = a.parse_args()
    from playwright.async_api import async_playwright
    pages = json.loads((ROOT / "content/meta/pages.json").read_text(encoding="utf-8"))
    pages = [p for p in pages if p.get("page_id") and (not x.only or p["brand"] == x.only)][: x.brands]
    seen_now, new_ids, uploads, fetched = set(), [], 0, set()
    async with async_playwright() as pw:
        for p in pages:
            cc = ISO.get(p["country"], "ALL")
            try:
                try: text = await fetch_page(pw, p["page_id"], cc, int(p.get("active_count_estimate") or 0))
                except Exception: time.sleep(20); text = await fetch_page(pw, p["page_id"], cc, int(p.get("active_count_estimate") or 0))  # один повтор
            except Exception as e: print("не открылось:", p["brand"], e.__class__.__name__, str(e)[:120]); time.sleep(30); continue
            if '"collated_results"' not in text:
                print("пустой ответ (Meta ограничивает?):", p["brand"]); time.sleep(30); continue
            fetched.add(str(p["page_id"]))
            groups = campaigns_from(text); n = 0
            for arr in groups:
                ads = [r for r in arr if str(r.get("page_id")) == str(p["page_id"])]
                if not ads: continue
                cid = str(ads[0].get("collation_id") or ads[0]["ad_archive_id"]); seen_now.add(cid); n += 1
                f = ADS / f"{cid}.json"; old = json.loads(f.read_text(encoding="utf-8")) if f.exists() else None
                starts = [datetime.datetime.fromtimestamp(r["start_date"], datetime.timezone.utc).date().isoformat() for r in ads if r.get("start_date")]
                plats = sorted({pl for r in ads for pl in (r.get("publisher_platform") or [])})
                cr = creative(ads[0].get("snapshot") or {})
                c = old or {"id": cid, "brand": p["brand"], "page_id": str(p["page_id"]), "country": p["country"], "instagram": p.get("instagram"),
                            "first_seen": TODAY, "analysis": None}
                c.update({"ads": sorted({str(r["ad_archive_id"]) for r in ads} | set((old or {}).get("ads", []))), "versions": max(int(ads[0].get("collation_count") or 1), len(ads)),
                          "start": min(starts + ([old["start"]] if old and old.get("start") else [])) if starts else (old or {}).get("start", TODAY),
                          "last_seen": TODAY, "active": True, "platforms": plats or (old or {}).get("platforms", []),
                          "format": cr["format"], "catalog": cr["catalog"], "body": cr["body"] or (old or {}).get("body", ""), "title": cr["title"], "cta": cr["cta"],
                          # полный ролик со звуком — прямая ссылка Meta (живёт ~4 дня, обновляется при каждом сборе)
                          "video_src": cr["video_hd"] or cr["video"] or (old or {}).get("video_src"),
                          "video_exp": (datetime.datetime.fromtimestamp(int(re.search(r"oe=([0-9A-Fa-f]+)", cr["video_hd"] or cr["video"]).group(1), 16), datetime.timezone.utc).isoformat()[:16]
                                        if (cr["video_hd"] or cr["video"]) and re.search(r"oe=([0-9A-Fa-f]+)", cr["video_hd"] or cr["video"]) else (old or {}).get("video_exp")),
                          "link_domain": re.sub(r"^https?://(www\.)?([^/]+).*$", r"\2", cr["link"]) if cr["link"] else None})
                if not old:
                    try:
                        m = make_media(cid, cr); vf = m.pop("_video_file", None); c.update(m)
                        if vf: pending[cid] = vf
                    except Exception as e: print("медиа не скачались:", cid, e.__class__.__name__)
                    new_ids.append(cid)
                f.write_text(json.dumps(c, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"{p['brand']}: кампаний {n}")
            time.sleep(random.uniform(10, 18))  # вежливо: Meta ограничивает частые запросы
    # снятые с эфира — у наших брендов, которые сегодня проверены
    checked = fetched  # снятыми считаем только кампании брендов, чья страница сегодня реально открылась
    for f in ADS.glob("*.json"):
        c = json.loads(f.read_text(encoding="utf-8"))
        if c["page_id"] in checked and c["id"] not in seen_now and c.get("active"):
            c["active"] = False; f.write_text(json.dumps(c, ensure_ascii=False, indent=1), encoding="utf-8")
    # загрузка на YouTube: долгожители и кампании с версиями — первыми
    queue = [json.loads((ADS / f"{cid}.json").read_text(encoding="utf-8")) for cid in list(pending) if (ADS / f"{cid}.json").exists()]
    queue = [c for c in queue if not c.get("yt") and pathlib.Path(pending[c["id"]]).exists()]
    queue.sort(key=lambda c: (c["start"], -c["versions"]))
    for c in queue[: x.upload]:
        vid = yt_upload(pending[c["id"]], c)
        if vid:
            c["yt"] = vid; pathlib.Path(pending.pop(c["id"])).unlink(missing_ok=True); uploads += 1
            (ADS / f"{c['id']}.json").write_text(json.dumps(c, ensure_ascii=False, indent=1), encoding="utf-8")
    # чистка: превью старше 90 дней удаляем (обложки оставляем навсегда) — хранилище aura-ads-media не растёт бесконечно
    old = (datetime.date.today() - datetime.timedelta(days=90)).isoformat(); pruned = 0
    for f in ADS.glob("*.json"):
        c = json.loads(f.read_text(encoding="utf-8"))
        if c.get("preview") and c.get("first_seen", TODAY) < old:
            (MEDIA / "v" / f"{c['id']}.mp4").unlink(missing_ok=True); c["preview"] = None; pruned += 1
            f.write_text(json.dumps(c, ensure_ascii=False, indent=1), encoding="utf-8")
    if pruned: print("удалено старых превью:", pruned)
    PENDING.write_text(json.dumps(pending))
    print(f"итог: брендов {len(pages)}, новых кампаний {len(new_ids)}, загружено на YouTube {uploads}, ждут загрузки {max(0, len(queue) - uploads)}")

asyncio.run(main())
