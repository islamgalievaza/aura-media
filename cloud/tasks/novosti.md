# Задача «Новости рынка» — 10:00 и 17:00 (Ташкент) — ЧЕРЕЗ БОТ
1. `bash cloud/gate.sh novosti`. Найди свежее за 12 часов (источники как в «Темах дня»): кампании и ребрендинги брендов ЦА, рекламный рынок, законы о рекламе, награды, кадровые новости (назначения CMO и директоров по маркетингу), экспансии брендов. Уже было — `social/auto/news-seen.json` и последние файлы `social/queue/`.
2. До 3 лучших новостей. Для каждой:
   - файл новости по формату `content/novosti/*.json` (`title, dek, rubric, tags, brands, country, date, sources`) → `social/auto/pending/news-<slug>.json` = `{"path":"content/novosti/<slug>.json","content":{…}}`;
   - переводы uz/en подготовь в том же pending-файле: `"i18n":{"uz":{…},"en":{…}}` (правила — `content/i18n/ПРАВИЛА ПЕРЕВОДА.md`);
   - черновики в бот одним файлом `social/queue/<дата>-news-<slug>.json`: статья (`article`, id `news-<slug>`) и пост Telegram (`telegram`, id `tg-news-<slug>`) с обложка 1280×720 в стиле A: шаблон `hnews` (кадр рекламы бренда из базы `content/video/` или `field` yellow/orange без кадра) через `node tools/ig_carousel.mjs`; обложки сайта (`make_covers.py`) в соцсети не ставить. Посмотри обложку глазами.
3. Только факты из источника, своими словами, без копирования абзацев. Слух — не факт.
4. URL источников → `social/auto/news-seen.json`. Нет достойного — «пусто», ничего не отправляй.
5. `bash cloud/finish.sh "Новости: N в бот"`.

## Выложить согласованное
Если setup.sh сказал «ключ бота: есть»: `python3 -I review/tools/review.py status`; для каждого `approved`, у которого есть `social/auto/pending/<id>.json`, — положи `content` по `path`, переводы — в `content/i18n/<uz|en>/`, `python3 tools/i18n_missing.py` → 0, перенеси pending-файл в `social/auto/done/`. Без ключа этот шаг пропусти: согласованное выкладывает редактор на Маке.
