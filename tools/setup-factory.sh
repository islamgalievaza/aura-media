#!/bin/zsh
# Мак Диёры: всё для контент-завода Aura Media (задачи по расписанию).
# Запускать из папки репозитория после tools/setup-mac.sh. Ключи не печатаются.
# Ключи передаются в скилле aura-media-factory (папка keys/), в git их нет.
set -uo pipefail
cd "$(dirname "$0")/.."
ROOT=$(pwd)
export PATH="$HOME/.local/bin:$PATH"
ok() { echo "   ✅ $1"; }; bad() { echo "   ❌ $1"; FAIL=1; }; FAIL=0

echo "→ 1. Ключи"
# zsh tools/setup-factory.sh <папка с ключами> — разложить ключи из скилла (файлы .auramedia_review_key и т.д.)
KEYS="${1:-}"
if [[ -n "$KEYS" && -d "$KEYS" ]]; then
  for k in "$KEYS"/.[a-z]*(N); do [[ -e "$HOME/$(basename $k)" ]] || cp "$k" "$HOME/"; done
  ok "ключи из скилла разложены (существующие не трогал)"
fi
for f in .github_key .auramedia_review_key .auramedia_tg_key .meta_aura_key .youtube_aura_client.json .youtube_aura_token.json; do
  if [[ -s "$HOME/$f" ]]; then chmod 600 "$HOME/$f"; ok "~/$f"; else bad "нет ~/$f"; fi
done

echo "→ 2. Репозиторий витрины aura-ads-media (рядом с проектом)"
MEDIA="$(dirname "$ROOT")/aura-ads-media"
if [[ -d "$MEDIA/.git" ]]; then git -C "$MEDIA" pull -q --rebase && ok "обновлён"
else git clone -q https://github.com/islamgalievaza/aura-ads-media.git "$MEDIA" && ok "склонирован в $MEDIA" || bad "не склонировался (нужен доступ Diora19 к aura-ads-media)"; fi

echo "→ 3. Браузер для витрины (отдельный, без входа)"
VENV="$HOME/.local/aura-pw/venv"
if [[ ! -x "$VENV/bin/python" ]]; then
  mkdir -p "$HOME/.local/aura-pw"
  python3 -m venv "$VENV" && "$VENV/bin/pip" -q install playwright && "$VENV/bin/python" -m playwright install chromium >/dev/null && ok "поставлен" || bad "не поставился"
else ok "уже есть"; fi
"$VENV/bin/pip" -q install google-api-python-client google-auth-oauthlib >/dev/null 2>&1 && ok "библиотеки YouTube"

echo "→ 4. Проверка доступа"
code=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $(cat ~/.github_key 2>/dev/null)" https://api.github.com/repos/islamgalievaza/aura-ads-media)
[[ $code == 200 ]] && ok "GitHub: aura-ads-media доступен" || bad "GitHub: aura-ads-media ответил $code"
python3 -I review/tools/review.py status >/dev/null 2>&1 && ok "бот согласования отвечает" || bad "бот согласования не отвечает"
npx astro build >/dev/null 2>&1 && ok "сайт собирается" || bad "сайт не собирается"

[[ $FAIL == 0 ]] && echo "готово: можно создавать задачи из mac-tasks/tasks.json" || echo "есть ❌ — исправить до создания задач"
