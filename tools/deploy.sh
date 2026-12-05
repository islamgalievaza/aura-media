#!/bin/sh
# Сборка и выкладка Aura Media на GitHub Pages (ветка gh-pages). Запускать только после «да» Азамата.
# Нужно заранее: репозиторий islamgalievaza/aura-media, домен auramedia.uz с DNS на GitHub Pages.
set -e
cd "$(dirname "$0")/.."
ROOT=$(pwd)
export PATH="$HOME/.local/bin:$PATH"
npx astro build >/dev/null
echo "auramedia.uz" > dist/CNAME
K=$(cat ~/.github_key)
T=$(mktemp -d); cp -R dist/. "$T/"; cd "$T"
git init -q -b gh-pages && git add -A
git -c user.name="Azamat Islamgaliev" -c user.email="islamgalievaza@users.noreply.github.com" commit -q -m "Выкладка $(date '+%Y-%m-%d %H:%M')"
git push -q -f "https://x-access-token:${K}@github.com/islamgalievaza/aura-media.git" gh-pages 2>&1 | sed "s/${K}/***/g"
cd / && rm -rf "$T"
echo "выложено: https://auramedia.uz"

# сообщить Яндексу и Bing о страницах (сработает, когда домен откроется)
sleep 45; (cd "$ROOT" && python3 -I tools/indexnow.py) || true
