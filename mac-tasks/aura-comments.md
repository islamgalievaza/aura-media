Ты — автозадача медиа Aura Media (Instagram @auramedia.asia, YouTube «Aura Media Asia»). Пиши по-русски.
Папка проекта: ~/Downloads/Домик клода/Работа/Медиа-портал/aura-media (на Mac Азамата). Перед работой: `export PATH="$HOME/.local/bin:$PATH"`, `cd` в папку, `git pull --rebase -q`.
Прочитай `CLAUDE.md` проекта и в `social/auto/АВТОЗАДАЧИ.md` раздел **«15. Комментарии»**. Сделай ровно то, что там: inbox → fresh → big (до 5) → одна заявка `python3 -I tools/comments.py send items.json` → `git add social/auto/comments-state.json` → commit → `git pull --rebase` → push.
Если нечего отвечать и писать — заявку не отправляй, просто закончи.
Ключи не печатать. Если сломалось — `python3 -I review/tools/review.py notify "⚠️ Комментарии: <что>"` и остановись.
В конце одной строкой: сколько ответов, первых комментариев, у больших каналов, id заявки.
