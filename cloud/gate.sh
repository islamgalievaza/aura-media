#!/bin/bash
# Быстрая проверка «есть ли работа» для облачных задач Aura Media. Экономит лимиты: если работы нет — задача сразу выходит.
#   bash cloud/gate.sh <задача>; echo "gate=$?"     0 — есть работа, 3 — пусто (уже сделано на Маке или раньше).
# Работает без ключей: смотрит только файлы репозитория и публичный https://auramedia.uz/radar.json.
cd "$(dirname "$0")/.."
T=$(TZ=Asia/Tashkent date +%F)
case "$1" in
  rolik-dnya)   [ -f "social/auto/video-day/$T/post.json" ] && { echo "Ролик дня $T уже сделан"; exit 3; } ;;
  karusel)      grep -q "\"date\": *\"$T\"" social/auto/ig-done.json && { echo "Карусель $T уже есть"; exit 3; } ;;
  reklama-nedeli) ls content/stati/reklama-nedeli-*.md >/dev/null 2>&1 && \
                  [ -n "$(find content/stati -name 'reklama-nedeli-*.md' -newermt "$(TZ=Asia/Tashkent date -d '-5 days' +%F 2>/dev/null || date -v-5d +%F)")" ] && \
                  { echo "Реклама недели уже вышла на этой неделе"; exit 3; } ;;
  seo)          git log --since='5 days ago' -p -- social/auto/seo-topics.md | grep -q '^+.*~~' && { echo "Статья под поиск на этой неделе уже была"; exit 3; } ;;
  radar-desk)   python3 -I - <<'PY' || exit 3
import json, sys, urllib.request
seen = set(json.load(open("social/auto/radar-seen.json"))["yt"])
try:
    vids = json.load(urllib.request.urlopen("https://auramedia.uz/radar.json", timeout=30))["videos"]
except Exception:
    vids = json.load(open("content/radar/latest.json"))["videos"]
new = [v for v in vids if v["yt"] not in seen]
print(f"новых видео в радаре: {len(new)}")
sys.exit(0 if new else 1)
PY
  ;;
esac
echo "есть работа: $1"; exit 0
