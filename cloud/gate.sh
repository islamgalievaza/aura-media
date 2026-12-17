#!/bin/bash
# Быстрая проверка «есть ли работа» для облачных задач Aura Media. Экономит лимиты: если работы нет — задача сразу выходит.
#   bash cloud/gate.sh <задача>; echo "gate=$?"     0 — есть работа, 3 — пусто (уже сделано на Маке или раньше).
# Работает без ключей: смотрит только файлы репозитория и публичный https://auramedia.uz/radar.json.
cd "$(dirname "$0")/.."
T=$(TZ=Asia/Tashkent date +%F)
# 14.12.2026 Азамат: ролики Aura (Reels и Shorts) остановлены — не делать, пока он не скажет включить. Telegram, Threads и статьи идут как раньше.
# 14.12.2026 позже: Threads и ответы на комментарии тоже остановлены.
# 17.12.2026 Азамат: «только статьи, никаких рилсов и шортс, больше не делай ролики вообще». Работают только статьи на сайт
# (аналитик, новости, радар-деск, статья под поиск, «Реклама недели», темы дня). Всё про ролики и соцсети — стоп.
case "$1" in aura-shorts-*|aura-threads|aura-comments|aura-tg-*|rolik-dnya|aura-video-of-day|karusel|aura-ig|*vitrina*|*short*|*reel*|*video*|*tsifry*|*youtube*|*instagram*)
  echo "$1 остановлено: у Aura только статьи на сайт (Азамат 17.12)"; exit 3 ;; esac
case "$1" in
  rolik-dnya)   [ -f "social/auto/video-day/$T/post.json" ] && { echo "Ролик дня $T уже сделан"; exit 3; } ;;
  karusel)      grep -q "\"date\": *\"$T\"" social/auto/ig-done.json && { echo "Карусель $T уже есть"; exit 3; } ;;
  reklama-nedeli) ls content/stati/reklama-nedeli-*.md >/dev/null 2>&1 && \
                  [ -n "$(find content/stati -name 'reklama-nedeli-*.md' -newermt "$(TZ=Asia/Tashkent date -d '-5 days' +%F 2>/dev/null || date -v-5d +%F)")" ] && \
                  { echo "Реклама недели уже вышла на этой неделе"; exit 3; } ;;
  seo)          git log --since='5 days ago' -p -- social/auto/seo-topics.md | grep -q '^+- ~~' && { echo "Статья под поиск на этой неделе уже была"; exit 3; } ;;
  # задачи из mac-tasks/ (с 11.12.2026 их делает облако; Мак Диёры — запасной, тоже идёт через этот gate)
  aura-tg-brief)   ls social/queue/tg-brief-$T*.json >/dev/null 2>&1 && { echo "Бриф $T уже есть"; exit 3; } ;;
  aura-tg-number)  ls social/queue/tg-num-$T*.json >/dev/null 2>&1 && { echo "Цифра дня $T уже есть"; exit 3; } ;;
  aura-tg-evening) ls social/queue/tg-eve-$T*.json >/dev/null 2>&1 && { echo "Вечерний пост $T уже есть"; exit 3; } ;;
  aura-shorts-12|aura-shorts-16|aura-shorts-20)
                   H=${1##*-}; ls social/queue/short-$T-$H-*.json >/dev/null 2>&1 && { echo "Ролик $T $H:00 уже есть"; exit 3; } ;;
  aura-threads)    H=$(TZ=Asia/Tashkent date +%H); H=$(( (10#$H + 1) / 4 * 4 )); [ $H -lt 8 ] && H=8; [ $H -gt 20 ] && H=20; H=$(printf %02d $H)
                   ls social/queue/th-$T-$H*.json >/dev/null 2>&1 && { echo "Threads $T $H:00 уже есть"; exit 3; } ;;
  radar-desk)   python3 -I - <<'PY' || exit 3
import json, sys, urllib.request
seen = set(json.load(open("social/auto/radar-seen.json"))["yt"])
# Без User-Agent сайт отвечает 403 (11.12.2026 из-за этого пропустили 41 видео)
req = urllib.request.Request("https://auramedia.uz/radar.json",
                             headers={"User-Agent": "Mozilla/5.0 (compatible; AuraMediaBot/1.0; +https://auramedia.uz)"})
try:
    vids = json.load(urllib.request.urlopen(req, timeout=30))["videos"]
except Exception as e:
    # Локальный latest.json может быть устаревшим — не говорим «пусто» вслепую, пусть задача проверит сама
    print(f"radar.json не скачался ({e}) — запускаю задачу на всякий случай")
    sys.exit(0)
new = [v for v in vids if v["yt"] not in seen]
print(f"новых видео в радаре: {len(new)}")
sys.exit(0 if new else 1)
PY
  ;;
esac
# Замок на 90 минут: social/auto/claims/<задача>-<дата>[-<час>] — второй исполнитель (Мак/облако) выходит с кодом 3
case "$1" in aura-*)
  C="social/auto/claims/$1-$T${H:+-$H}"; mkdir -p social/auto/claims
  if [ -f "$C" ] && [ $(( $(date +%s) - $(cat "$C") )) -lt 5400 ]; then echo "задачу уже взял другой исполнитель"; exit 3; fi
  date +%s > "$C"; git add "$C" && git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -qm "Взял задачу $1 ($T)" \
    && { git pull -q --rebase origin main && git push -q origin HEAD:main || { git rebase --abort 2>/dev/null; echo "замок не записался — другой исполнитель успел раньше"; exit 3; }; } ;;
esac
echo "есть работа: $1"; exit 0
