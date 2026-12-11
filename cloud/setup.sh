#!/bin/bash
# Первая команда каждой облачной задачи Aura Media: свежий main, зависимости сайта, ключ бота (если он есть в облаке).
cd "$(dirname "$0")/.."
git pull -q --rebase origin main 2>/dev/null || true
[ -d node_modules ] || npm ci --silent >/dev/null 2>&1 || npm install --silent >/dev/null 2>&1
# Необязательно: если в облачном окружении задана переменная AURA_REVIEW_KEY, кладём её туда, где её ждёт review/tools/review.py.
# Тогда задачи могут сами читать решения бота и слать уведомления. Без неё всё идёт через social/queue/ (бот получает черновики после push).
if [ -n "$AURA_REVIEW_KEY" ]; then (umask 077; printf '%s' "$AURA_REVIEW_KEY" > ~/.auramedia_review_key); echo "ключ бота: есть"; else echo "ключ бота: нет (черновики через social/queue/)"; fi
# Ключи для роликов, Telegram и комментариев (голос Dayana, YouTube, Instagram): переменная AURA_KEYS = base64 от JSON {"имя файла": "содержимое"}.
# Раскладываем по ~/.<имя> с правами 600. Значения не печатаются.
if [ -n "$AURA_KEYS" ]; then
  printf '%s' "$AURA_KEYS" | python3 -I -c 'import base64,json,os,pathlib,sys
d=json.loads(base64.b64decode(sys.stdin.read()))
for n,v in d.items():
    f=pathlib.Path.home()/n; f.write_text(v); os.chmod(f,0o600)
print("ключи роликов:", len(d))'
else echo "ключи роликов: нет (ролики, голос и комментарии в облаке не сделать)"; fi
mkdir -p ~/.local/bin; for t in ffmpeg ffprobe; do command -v $t >/dev/null && ln -sf "$(command -v $t)" ~/.local/bin/$t; done
for t in node python3 git ffmpeg; do command -v $t >/dev/null || echo "НЕТ: $t"; done
echo "облако Aura Media готово"
