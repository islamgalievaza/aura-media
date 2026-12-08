# Задача «Радар-деск» — 10:40 и 18:40 (Ташкент) — В БАЗУ САМ, ПОСТЫ ЧЕРЕЗ БОТ
1. `bash cloud/gate.sh radar-desk` (3 — новых видео нет → «пусто»).
2. Свежие данные — `https://auramedia.uz/radar.json` (обновляется каждые 2 часа). Новые — видео, которых нет в `social/auto/radar-seen.json` (список `yt`). Все просмотренные yt допиши туда.
3. Отбери **рекламу**: ролики, спецпроекты, имиджевые видео брендов. Не реклама: подкасты, интервью, эфиры, брифинги, вебинары, отчёты, поздравления без идеи, нарезки, вакансии.
4. Каждую рекламу — в базу: `python3 -I tools/add_video.py "<url>" --brand … --industry … --country … --year … --dek "1–2 предложения: что показывают и какая идея" --source <url>`. Агентство, продакшен, режиссёр — только если они написаны в описании видео (`python3 -I tools/auto_new_videos.py --days 3`, поле description). Не больше 25 за запуск.
5. Переводы uz/en в `content/i18n/<uz|en>/video.json`, `python3 tools/i18n_missing.py` → 0.
6. Большой запуск (крупный бренд, >100 тыс. просмотров за сутки, награда, звезда) — пост Telegram в бот через `social/queue/`, id `tg-radar-<yt>`.
7. По понедельникам: найди официальные YouTube-каналы брендов ЦА, которых нет в `social/auto/radar-sources*.json`, проверь channel_id по RSS (`https://www.youtube.com/feeds/videos.xml?channel_id=…`), добавь в `radar-sources-extra.json`.
8. `bash cloud/finish.sh "Радар-деск: +N роликов"`.
