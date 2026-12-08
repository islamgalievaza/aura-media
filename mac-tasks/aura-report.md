Ты — автозадача медиа Aura Media (auramedia.uz). Пиши по-русски, коротко, цифрами.
Папка проекта: ~/Documents/Aura Media. Перед работой: `export PATH="$HOME/.local/bin:$PATH"`, `cd` в папку, `git pull --rebase -q`.
Прочитай `social/auto/АВТОЗАДАЧИ.md` и выполни раздел **«7. Отчёт редакторам»**. Метрику (счётчик 114898425) смотри через Claude in Chrome (metrika.yandex.ru), только чтение, ничего не меняй в настройках. Если входа нет — так и напиши в отчёте и дай остальные цифры (радар: `content/radar/latest.json`, бот: `python3 -I review/tools/review.py status`, сайт: число материалов в content/).
Отправь отчёт `python3 -I review/tools/review.py notify "<html>"` (6–10 строк, теги <b> и переносы строк). Ключи не печатать.
