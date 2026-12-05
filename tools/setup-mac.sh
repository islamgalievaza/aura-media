#!/bin/zsh
# Первый запуск Aura Media на новом Mac: node в ~/.local (без sudo), зависимости сайта, доступ к GitHub.
# Нужно заранее: файл ~/.github_key с вашим токеном GitHub (доступ к репозиторию islamgalievaza/aura-media).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p "$HOME/.local/bin"
export PATH="$HOME/.local/bin:$PATH"
grep -q '.local/bin' "$HOME/.zshrc" 2>/dev/null || echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.zshrc"
if ! command -v node >/dev/null; then
  echo "→ ставлю node 22 в ~/.local"
  ARCH=$([[ $(uname -m) == arm64 ]] && echo arm64 || echo x64)
  V=v22.12.0
  T=$(mktemp -d)
  curl -fsSL "https://nodejs.org/dist/$V/node-$V-darwin-$ARCH.tar.gz" -o "$T/node.tgz"
  tar -xzf "$T/node.tgz" -C "$T"
  rsync -a "$T/node-$V-darwin-$ARCH/" "$HOME/.local/"
  rm -rf "$T"
fi
echo "→ node $(node -v)"
echo "→ зависимости сайта"; npm ci --no-audit --no-fund >/dev/null
echo "→ доступ к GitHub"
if [[ -f "$HOME/.github_key" ]]; then
  chmod 600 "$HOME/.github_key"
  git config credential.helper osxkeychain
  printf "protocol=https\nhost=github.com\nusername=x-access-token\npassword=%s\n\n" "$(cat ~/.github_key)" | git credential-osxkeychain store
  git ls-remote origin -h refs/heads/main >/dev/null && echo "   GitHub: доступ есть"
else
  echo "   ⚠️ нет ~/.github_key — создайте токен на GitHub и положите его в этот файл"
fi
echo "→ пробная сборка"; npx astro build >/dev/null && echo "   сайт собирается"
echo "готово. Откройте эту папку в Claude и начните со слов: «прочитай CLAUDE.md»."
