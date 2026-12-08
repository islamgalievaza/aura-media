#!/bin/zsh
# Выкладка бота согласования Aura Media (функция aura-review в отдельном проекте Supabase aura-media (организация Aura Media), схема aura).
# Ключи: ~/.supabase_aura_key (PAT, только организация Aura Media), ~/.auramedia_tg_key (бот @auramedia_press_bot). Не печатаются.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/bin:$PATH"
REF=zsdtutbqiyrzwrzhqlql
export SUPABASE_ACCESS_TOKEN=$(cat ~/.supabase_aura_key)
SB="npx -y supabase@2"
umask 077; ENVF=$(mktemp); trap 'rm -f "$ENVF"' EXIT
echo "AURA_TG_TOKEN=$(cat ~/.auramedia_tg_key)" > "$ENVF"
${=SB} secrets set --env-file "$ENVF" --project-ref "$REF" >/dev/null && echo "→ секрет записан"
${=SB} functions deploy aura-review --no-verify-jwt --use-api --project-ref "$REF" 2>&1 | tail -2
WH=$(python3 -I - "$SUPABASE_ACCESS_TOKEN" "$REF" <<'PY'
import sys,json,urllib.request
r=urllib.request.Request(f"https://api.supabase.com/v1/projects/{sys.argv[2]}/database/query",data=json.dumps({"query":"select value from aura.settings where key='webhook_secret'"}).encode(),headers={"Authorization":"Bearer "+sys.argv[1],"Content-Type":"application/json","User-Agent":"aura-deploy"})
print(json.load(urllib.request.urlopen(r))[0]["value"])
PY
)
curl -s "https://api.telegram.org/bot$(cat ~/.auramedia_tg_key)/setWebhook" \
  --data-urlencode "url=https://$REF.supabase.co/functions/v1/aura-review" \
  --data-urlencode "secret_token=$WH" \
  --data-urlencode 'allowed_updates=["message","callback_query"]' \
  | python3 -I -c 'import sys,json;j=json.load(sys.stdin);print("→ вебхук:", j.get("ok"), j.get("description",""))'
