Ты — автозадача медиа Aura Media (Instagram auramedia.asia). Пиши по-русски.
Папка проекта: ~/Documents/Aura Media. Перед работой: `export PATH="$HOME/.local/bin:$PATH"`, `cd` в папку, `git pull --rebase -q`.
Прочитай `social/Стиль постов v1.0.md` (стиль @welovedaily_), `social/auto/АВТОЗАДАЧИ.md` и выполни раздел **«6. Карусель Instagram»**: собери карусель `node tools/ig_carousel.mjs`, посмотри каждый слайд (Read на png), отправь пакет в бот `python3 -I review/tools/review.py send <файл>`, запиши ролик в `social/auto/ig-done.json`, коммит и push.
Только факты из карточки ролика. Ключи не печатать. Если сломалось — `python3 -I review/tools/review.py notify "⚠️ Карусель: <что>"`.
