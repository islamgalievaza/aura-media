"""Убирает из карты сайта страницы с <meta name="robots" content="noindex…">.
Зачем: карточки витрины без разбора редакции и пустые карточки «Кто снимает» закрыты от индекса
(тонкие страницы мешают Google брать сайт целиком) — в карте сайта их тоже быть не должно.
Запуск после сборки: python3 -I tools/sitemap_noindex.py (автовыкладка делает сама)."""
import pathlib, re
DIST = pathlib.Path(__file__).resolve().parent.parent / "dist"
NOINDEX = re.compile(r'<meta name="robots" content="noindex', re.I)
for sm in sorted(DIST.glob("sitemap-[0-9]*.xml")):
    xml = sm.read_text()
    kept = removed = 0
    def keep(m):
        global kept, removed
        path = re.search(r"<loc>https://auramedia\.uz(/[^<]*)</loc>", m.group(0)).group(1)
        f = DIST / path.strip("/") / "index.html"
        if f.exists() and NOINDEX.search(f.read_text(errors="ignore")[:6000]):
            removed += 1; return ""
        kept += 1; return m.group(0)
    sm.write_text(re.sub(r"<url>.*?</url>", keep, xml, flags=re.S))
    print(f"{sm.name}: в карте {kept}, убрано noindex {removed}")
