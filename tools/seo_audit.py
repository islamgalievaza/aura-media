"""Проверка сайта глазами поисковика. Запуск после сборки: python3 -I tools/seo_audit.py [--md]
Считает дыры на открытых для поиска страницах: нет описания, одинаковые заголовки, мало текста, нет разметки или картинки.
Сайт не блокирует — это делает check.py. Итог виден в каждой выкладке на GitHub и идёт в отчёт понедельника (АВТОЗАДАЧИ.md §7)."""
import re, json, pathlib, collections, html
D = pathlib.Path(__file__).resolve().parents[1] / "dist"
urls = re.findall(r"<loc>https://auramedia\.uz(/[^<]*)</loc>", (D / "sitemap-0.xml").read_text())
bad, titles, linked = collections.defaultdict(list), collections.defaultdict(list), set()
for u in urls:
    s = (D / u.strip("/") / "index.html").read_text()
    g = lambda p: html.unescape((re.search(p, s, re.S) or [0, ""])[1])
    t, d = g(r"<title>(.*?)</title>"), g(r'name="description" content="(.*?)"')
    titles[(u[:4] if u[:4] in ('/uz/', '/en/') else 'ru', t)].append(u); linked.update(re.findall(r'href="(/[^"#?]*)', s))
    if not 60 <= len(d) <= 165: bad["описание слишком короткое или длинное"].append(u)
    ld = re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
    try: ld = [json.loads(x) for x in ld]
    except ValueError: bad["сломана разметка"].append(u); ld = []
    main = re.sub(r"<(script|style|aside)[^>]*>.*?</\1>", " ", (re.search(r"<main.*?</main>", s, re.S) or [""])[0], flags=re.S)
    if len(re.sub(r"<[^>]+>", " ", main).split()) < 60: bad["мало текста (меньше 60 слов)"].append(u)
    if re.search(r"/(stati|novosti)/.+", u) and not any(x.get("image") for x in ld): bad["статья или новость без картинки в разметке"].append(u)
for t, L in titles.items():
    if len(L) > 1: bad["одинаковый заголовок"].extend(L[1:])
for u in urls:
    if u not in linked: bad["на страницу нет ссылок"].append(u)
print(f"## Поиск: проверено {len(urls)} страниц")
for k, L in sorted(bad.items(), key=lambda x: -len(x[1])): print(f"- {k}: {len(L)} — например {L[0]}")
if not bad: print("- дыр нет")
