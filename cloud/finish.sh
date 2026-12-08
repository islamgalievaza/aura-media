#!/bin/bash
# Сохранить работу облачной задачи: проверка сайта → коммит → push. Запуск: bash cloud/finish.sh "Что сделано"
# Если сайт менялся (content/, src/, public/) — сначала сборка и check.py; сломанный main не пушим.
cd "$(dirname "$0")/.."
git add -A
git diff --cached --quiet && { echo "нечего сохранять"; exit 0; }
if git diff --cached --name-only | grep -qE '^(content|src|public)/'; then
  npx astro build >/tmp/aura-build.log 2>&1 && python3 tools/check.py >/tmp/aura-check.log 2>&1 \
    || { echo "СБОРКА ИЛИ ПРОВЕРКА НЕ ПРОШЛА — не пушу"; tail -20 /tmp/aura-build.log /tmp/aura-check.log; exit 1; }
fi
git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -q -m "${1:-Облако: работа задачи}"
for i in 1 2 3; do
  git pull -q --rebase origin main && git push -q origin HEAD:main && { echo "сохранено: $1"; exit 0; }
  git rebase --abort 2>/dev/null; sleep 5
done
echo "НЕ СОХРАНИЛОСЬ (конфликт с другим редактором) — ничего не затёрто"; exit 1
