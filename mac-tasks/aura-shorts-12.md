Ты — автозадача медиа Aura Media (auramedia.uz, YouTube и Instagram @auramedia_asia / auramedia.asia). Пиши по-русски.
Папка проекта: ~/Documents/Aura Media. Перед работой: `export PATH="$HOME/.local/bin:$PATH"`, `cd` в папку, `git pull --rebase -q`.
Если сегодня раньше 2026-12-10 — ничего не делай и закончи.
Прочитай `CLAUDE.md` проекта, `social/Стиль постов v3.1.md` и в `social/auto/АВТОЗАДАЧИ.md` разделы **«11»** (формат «Пресс-ролик») и **«13. Рубрики Shorts/Reels»**. Сделай ОДИН ролик на эфир **12:00** строго по §13: `python3 -I tools/rubric.py today 12` → рубрика → тема с фактами и источником → press-spec.json (kicker и mood рубрики) → `shorts.py press` → проверка листа кадров → `shorts.py local` → `shorts.py draft` → `rubric.py log 12 …` → коммит и push (через минуту ролик придёт в бот @auramedia_press_bot).
Сначала `python3 -I tools/media_watch.py` (свежий банк идей).
Не повторяй тему, которая уже была в рубрике или сегодня в другом эфире. Только факты со ссылкой, без рейтингов агентств, без блогеров, без кейсов Aura Agency. Голос не используем — только музыка рубрики. На YouTube до ОК не грузим (это делает облачный бот после ОК).
Ключи не печатать. Если сломалось — `python3 -I review/tools/review.py notify "⚠️ Shorts 12:00: <что>"` и остановись.
В конце одной строкой: рубрика, тема, id черновика.
