#!/usr/bin/env python3
"""Проверка ударений ПЕРЕД показом Азамату. Не по памяти, а по словарю.

Каждое слово текста (2+ слога, без «ё») сверяется с Викисловарём (en.wiktionary,
там ударение есть для слов и их форм). Имена — со словарём «Ударения v*.md».
Итог для каждого слова:
  OK         — моё ударение совпало со словарём;
  ОШИБКА     — словарь говорит иначе (показывает как надо);
  НЕ НАЙДЕНО — словарь не знает слово: решить вручную (источник или спросить Азамата),
               потом внести в «Ударения v*.md», и проверка его пропустит.
Код выхода 0 только если всё OK. Без 0 озвучку не делать и не показывать.

Использование: python3 stress_verify.py "текст с ударениями"   (или файл через stdin)
"""
import glob, json, os, re, sys, time, urllib.parse, urllib.request

ACC = "́"
VOW = set("аеёиоуыэюя")
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "stress_cache.json")
UA = {"User-Agent": "formada-stress-check/1.0"}
API = "https://en.wiktionary.org/w/api.php?"

NETERR = []
cache = json.load(open(CACHE, encoding="utf-8")) if os.path.exists(CACHE) else {}


def strip(w):
    return w.replace(ACC, "")


def get(params):
    url = API + urllib.parse.urlencode({**params, "format": "json"})
    for i in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return json.load(r)
        except Exception as e:
            NETERR.append(str(e)[:80])
            time.sleep(2 * (i + 1))
    return {}


def russian(text):
    i = text.find("==Russian==")
    if i < 0:
        return ""
    j = text.find("\n==", i + 5)
    while j >= 0 and text[j + 3] == "=":
        j = text.find("\n==", j + 3)
    return text[i:j if j > 0 else None]


def stressed_variants(text, plain):
    """Все написания с ударением, совпадающие с plain."""
    out = set()
    for tok in re.findall(r"[А-Яа-яЁё́̀]+", text):
        tok = tok.replace("̀", "").lower()  # побочное ударение не считаем
        if ACC in tok and strip(tok) == plain:
            out.add(tok)
    return out


ENDINGS = [
    # прилагательные и причастия
    ("ого", ["ый", "ий", "ой"]), ("его", ["ий", "ый"]), ("ому", ["ый", "ой"]), ("ему", ["ий"]),
    ("ую", ["ый", "ой"]), ("юю", ["ий"]), ("ым", ["ый", "ой"]), ("им", ["ий"]),
    ("ыми", ["ый", "ой"]), ("ими", ["ий"]), ("ых", ["ый", "ой"]), ("их", ["ий"]),
    ("ой", ["ый", "ой", "а", ""]), ("ей", ["ий", "я", "ь", "е"]), ("ая", ["ый", "ой"]), ("яя", ["ий"]),
    ("ое", ["ый", "ой"]), ("ее", ["ий"]), ("ые", ["ый", "ой"]), ("ие", ["ий"]),
    # существительные
    ("ом", ["", "о"]), ("ем", ["ь", "й", "е"]), ("ам", ["а", ""]), ("ям", ["я", "ь"]),
    ("ами", ["а", ""]), ("ями", ["я", "ь"]), ("ах", ["а", ""]), ("ях", ["я", "ь"]),
    ("ою", ["а"]), ("ею", ["я"]), ("ов", ["", "о"]), ("ев", ["й", "ь"]),
    ("ы", ["а", "", "ый"]), ("и", ["я", "ь", "а", "ий", "ия"]), ("у", ["", "а"]), ("ю", ["я", "ь", "й"]),
    ("а", ["", "о"]), ("я", ["ь", "й", "е"]), ("е", ["", "а", "о"]),
    # глаголы
    ("ет", ["ть", "ать", "еть"]), ("ит", ["ить", "еть"]), ("ут", ["ть", "ать"]), ("ют", ["ять", "ать", "еть"]),
    ("ат", ["ать", "ить"]), ("ят", ["ить", "ять"]), ("ется", ["ться", "аться"]), ("ится", ["иться"]),
    ("лся", ["ться"]), ("лась", ["ться"]), ("л", ["ть"]), ("ла", ["ть"]), ("ли", ["ть"]),
    ("ший", ["ть"]), ("вший", ["ть"]),
]


def lookup(plain):
    if plain in cache:
        return set(cache[plain])
    found = set()
    d = get({"action": "query", "prop": "revisions", "rvprop": "content",
             "rvslots": "main", "titles": plain})
    for p in d.get("query", {}).get("pages", {}).values():
        t = p.get("revisions", [{}])[0].get("slots", {}).get("main", {}).get("*", "")
        found |= stressed_variants(russian(t), plain)
    if not found:
        # формы нет отдельной страницей — ищем начальную форму и смотрим её таблицу склонения
        cands = []
        # 1) полнотекстовый поиск: находит страницы, где эта форма есть в таблице склонения
        r = get({"action": "query", "list": "search", "srsearch": plain, "srlimit": 6})
        for x in r.get("query", {}).get("search", []):
            if re.fullmatch(r"[а-яё]+", x["title"]) and x["title"][:3] == plain[:3]:
                cands.append(x["title"])
        # 2) угадываем начальную форму по окончаниям
        for end, repl in ENDINGS:
            if plain.endswith(end) and len(plain) - len(end) >= 2:
                for rp in repl:
                    c = plain[: len(plain) - len(end)] + rp
                    if c not in cands:
                        cands.append(c)
        for cut in range(1, min(5, len(plain) - 2)):
            r = get({"action": "opensearch", "search": plain[:-cut], "limit": 8, "namespace": 0})
            for c in (r[1] if len(r) > 1 else []):
                if c not in cands and re.fullmatch(r"[а-яё]+", c):
                    cands.append(c)
            if len(cands) >= 12:
                break
        # сначала кандидаты, с которых начинается слово (шах → шахом), короткие первыми
        cands.sort(key=lambda c: (not plain.startswith(c[:max(2, len(c) - 2)]), len(c)))
        for c in cands[:15]:
            h = get({"action": "parse", "page": c, "prop": "text"})
            html = h.get("parse", {}).get("text", {}).get("*", "")
            k = html.find('id="Russian"')
            if k < 0:
                continue
            seg = re.sub(r"<[^>]+>", " ", html[k:k + 400000])
            found |= stressed_variants(seg, plain)
            if found:
                break
    if found:  # пустой результат не запоминаем — вдруг сеть моргнула
        cache[plain] = sorted(found)
    return found


def names():
    known = {}
    files = sorted(glob.glob(os.path.join(HERE, "..", "Ударения v*.md")),
                   key=lambda f: [int(x) for x in re.findall(r"v(\d+)\.(\d+)", f)[0]])
    if files:
        section = None
        for line in open(files[-1], encoding="utf-8"):
            if line.startswith("## "):
                section = line[3:].strip()
                continue
            # берём только таблицу «Имена» и только строки с источником;
            # «подтвердить» = ещё не подтверждено → слово будет заблокировано
            if section != "Имена" or "подтверд" in line.lower() or "не озвучивать" in line.lower():
                continue
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 3 and cells[2] not in ("", "—", "нет"):
                for w in re.findall(r"[А-Яа-яЁё́]+", cells[1]):
                    if ACC in w:
                        known[strip(w).lower()] = w.lower()
    return known


def main():
    text = sys.argv[1] if len(sys.argv) > 1 else sys.stdin.read()
    text = re.sub(r"\[[^\]]*\]", " ", text)  # теги эмоций не слова
    known = names()
    bad = 0
    seen = set()
    for w in re.findall(r"[А-Яа-яЁё́]+", text):
        lw = w.lower()
        plain = strip(lw)
        if lw in seen:
            continue
        seen.add(lw)
        nv = sum(ch in VOW for ch in plain)
        if nv < 2 or "ё" in plain:
            continue
        if lw.count(ACC) != 1:
            print(f"НЕТ/ЛИШНЕЕ УДАРЕНИЕ: {w}")
            bad += 1
            continue
        # имена и подтверждённые Азаматом слова — из нашего словаря (с падежами)
        ref = known.get(plain)
        if ref is None:
            for base, form in known.items():
                if len(base) >= 4 and plain.startswith(base) and len(plain) - len(base) <= 3:
                    ref = form + plain[len(base):]
                    break
        if ref is not None:
            if lw.find(ACC) != ref.find(ACC):
                print(f"ОШИБКА: {w} → по нашему словарю {ref}")
                bad += 1
            continue
        variants = lookup(plain)
        if not variants:
            print(f"НЕ НАЙДЕНО: {w} — нужен источник или ответ Азамата")
            bad += 1
        elif lw not in variants:
            print(f"ОШИБКА: {w} → по словарю {' / '.join(sorted(variants))}")
            bad += 1
        elif len(variants) > 1:
            print(f"омограф, проверить смысл: {w} (варианты {' / '.join(sorted(variants))})")
    json.dump(cache, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    if NETERR:
        print(f"(сеть сбоила {len(NETERR)} раз — «НЕ НАЙДЕНО» перепроверить повторным запуском)")
    print("ИТОГ: OK — можно озвучивать" if not bad else f"ИТОГ: {bad} проблем — НЕ ПОКАЗЫВАТЬ")
    sys.exit(0 if not bad else 1)


if __name__ == "__main__":
    main()
