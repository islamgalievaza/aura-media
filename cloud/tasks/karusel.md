# Задача «Карусель Instagram» — пн, ср, пт 13:30 (Ташкент) — ЧЕРЕЗ БОТ
1. `bash cloud/gate.sh karusel` (3 — сегодня уже была).
2. Тема: лучший ролик недели из базы `content/video/` (с наградой или большими просмотрами по `radar.json`), не повторять `social/auto/ig-done.json`.
3. Карусель по `social/Стиль постов v5.0.md`: слайд 1 concept (свой кадр с оранжевым предметом + заголовок, v5.0), дальше hframe, 4–6 слайдов 1080×1350, кадры `i.ytimg.com/vi/<ID>/maxresdefault.jpg` и `maxres1–3.jpg` → `node tools/ig_carousel.mjs <описание.json>`, PNG в `social/queue/img/ig-<slug>/`. Посмотри каждый слайд глазами.
4. Подпись по формуле из стиля постов → `social/queue/<дата>-ig-<slug>.json` (kind instagram, id `ig-<slug>`).
5. Запись `{"date":"<сегодня>","video":"<slug>","id":"ig-<slug>"}` в начало `social/auto/ig-done.json`.
6. `bash cloud/finish.sh "Карусель: <бренд> в бот"`.
