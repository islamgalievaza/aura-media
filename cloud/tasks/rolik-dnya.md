# Задача «Ролик дня» — 12:30 (Ташкент) — ЧЕРЕЗ БОТ
Запасной выпуск: если Мак Азамата в 12:00 уже выпустил ролик дня, gate вернёт 3 и задача ничего не делает.
1. `bash cloud/gate.sh rolik-dnya`.
2. `python3 -I tools/auto_video_day.py pick` → факты ролика и обложка `social/auto/video-day/<дата>/tg/01.png`.
3. Посмотри обложку. Корявый заголовок (дубли бренда, «(Case Study)», год) — поправь в `cover-spec.json` поля `word` (бренд или одно сильное слово) и `bottom` (одна мысль до 60 знаков, без «(Case Study)» и года) и перерисуй: `node tools/ig_carousel.mjs social/auto/video-day/<дата>/cover-spec.json`.
4. Текст: `<b>Ролик дня: Бренд — суть</b>`, 2 коротких абзаца только из `dek`/`awards`/`sources`, затем «Агентство: …», «Продакшен: …», «Режиссёр: …» (только известные), «Смотреть и кто сделал: <url>». До 900 знаков.
5. `social/auto/video-day/<дата>/post.json` = `[{"id":"tg-vod-<дата>","kind":"telegram","title":"Ролик дня: …","photo":"tg/01.png","text_html":"…"}]`.
   - Если setup.sh сказал «ключ бота: есть» — `python3 -I review/tools/review.py publish social/auto/video-day/<дата>/post.json` (выходит в канал сразу, как на Маке).
   - Без ключа — скопируй черновик в `social/queue/<дата>-rolik-dnya.json`, картинку — в `social/queue/img/rolik-dnya-<дата>/tg-cover.png` (photo поправь на этот путь). Пост придёт в бот, в канал уйдёт по ✅.
6. `python3 -I tools/auto_video_day.py done <slug>`, `bash cloud/finish.sh "Ролик дня <ДД.ММ>: <бренд>"`.
