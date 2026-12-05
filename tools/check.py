#!/usr/bin/env python3
"""Проверка собранного сайта перед выкладкой. Запуск после `npx astro build`: python3 tools/check.py
Если что-то сломано — выходит с ошибкой, и автовыкладка НЕ выкладывает сайт.
Проверяет: битые внутренние ссылки и картинки; что у каждой страницы есть <title> и <h1>;
что главные разделы на месте и не пропала ни одна страница, которая уже была на сайте (адреса нельзя терять — это трафик из поиска)."""
import glob, os, re, sys, pathlib, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
if not DIST.exists():
    sys.exit("нет папки dist — сначала npx astro build")
os.chdir(DIST)
pages = glob.glob("**/*.html", recursive=True)
errors = []
for p in pages:
    s = open(p, encoding="utf-8").read()
    if "http-equiv=\"refresh\"" in s:  # страницы-переадресации
        continue
    if p.startswith(("yandex_", "google")):  # файлы подтверждения поисковиков
        continue
    fragment = re.match(r"(uz/|en/)?f/", p) is not None  # куски ленты для подгрузки — без шапки, только ссылки проверяем
    if not fragment and "<title>" not in s: errors.append(f"нет <title>: /{p}")
    if not fragment and "<h1" not in s and not p.startswith("404"): errors.append(f"нет заголовка h1: /{p}")
    for h in set(re.findall(r'(?:href|src)="(/[^"#?]*)', s)):
        f = h.lstrip("/")
        if not (os.path.exists(f) or os.path.exists(os.path.join(f, "index.html"))):
            errors.append(f"битая ссылка {h} на странице /{p}")
for must in ["index.html", "video/index.html", "brendy/index.html", "lyudi/index.html", "kalkulyator/index.html", "en/production-uzbekistan/index.html", "sitemap-index.xml", "robots.txt"]:
    if not os.path.exists(must): errors.append(f"пропал обязательный раздел: /{must}")
# адреса, которые уже были выложены, не должны исчезать
try:
    live = urllib.request.urlopen("https://raw.githubusercontent.com/islamgalievaza/aura-media/gh-pages/sitemap-0.xml", timeout=20).read().decode()
    for u in re.findall(r"<loc>https://auramedia\.uz(/[^<]*)</loc>", live):
        f = u.strip("/")
        if f and not os.path.exists(os.path.join(f, "index.html")):
            errors.append(f"пропала страница, которая уже была на сайте: {u} (сделайте переадресацию в astro.config.mjs → redirects)")
except Exception as e:
    print("предупреждение: не удалось сверить с выложенной картой сайта:", e.__class__.__name__)
if errors:
    print(f"НАЙДЕНО ПРОБЛЕМ: {len(errors)}")
    for e in errors[:40]: print(" -", e)
    sys.exit(1)
print(f"ок: {len(pages)} страниц, битых ссылок нет")
