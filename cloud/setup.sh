#!/bin/bash
# Первая команда каждой облачной задачи Aura Media: свежий main, зависимости сайта, ключ бота (если он есть в облаке).
cd "$(dirname "$0")/.."
git pull -q --rebase origin main 2>/dev/null || true
[ -d node_modules ] || npm ci --silent >/dev/null 2>&1 || npm install --silent >/dev/null 2>&1
# Необязательно: если в облачном окружении задана переменная AURA_REVIEW_KEY, кладём её туда, где её ждёт review/tools/review.py.
# Тогда задачи могут сами читать решения бота и слать уведомления. Без неё всё идёт через social/queue/ (бот получает черновики после push).
if [ -n "$AURA_REVIEW_KEY" ]; then (umask 077; printf '%s' "$AURA_REVIEW_KEY" > ~/.auramedia_review_key); echo "ключ бота: есть"; else echo "ключ бота: нет (черновики через social/queue/)"; fi
for t in node python3 git; do command -v $t >/dev/null || echo "НЕТ: $t"; done
echo "облако Aura Media готово"
