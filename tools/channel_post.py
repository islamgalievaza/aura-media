"""Публикация в Telegram-канал Aura Media (t.me/auramedia_asia) через бота @auramedia_press_bot.
Запуск: python3 -I tools/channel_post.py "<очередь.json>" [--only id1,id2] [--dry]
Каждый пост: {"id", "text" (HTML Telegram), "photo": путь к картинке относительно корня репозитория или null, "pin": true/false}.
Отправленные id пишутся в social/Telegram/Отправлено.json — повторно не уходят. Ключ из ~/.auramedia_tg_key, не печатается.
Публиковать только после «да» Азамата.
"""
import json, sys, pathlib, uuid, urllib.request, re
CHAT = "@auramedia_asia"
ROOT = pathlib.Path(__file__).resolve().parents[1]          # корень репозитория aura-media
SENT = ROOT / "social" / "Telegram" / "Отправлено.json"
TOKEN = (pathlib.Path.home() / ".auramedia_tg_key").read_text().strip()
API = f"https://api.telegram.org/bot{TOKEN}/"

def utm(text, pid):
    """Ссылки auramedia.uz/… → с меткой канала, чтобы в Метрике было видно, какой пост привёл человека."""
    def rep(m):
        path = m.group(1) or "/"
        return f'<a href="https://auramedia.uz{path}?utm_source=telegram&utm_medium=channel&utm_campaign={pid}">auramedia.uz{m.group(1) or ""}</a>'
    return re.sub(r'(?<![/"\w.])auramedia\.uz(/[\w\-/]*)?', rep, text)

def call(method, fields, file=None, field="photo"):
    if file:
        b = uuid.uuid4().hex; body = b""
        for k, v in fields.items():
            body += f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
        body += f'--{b}\r\nContent-Disposition: form-data; name="{field}"; filename="p.jpg"\r\nContent-Type: image/jpeg\r\n\r\n'.encode() + file + f"\r\n--{b}--\r\n".encode()
        req = urllib.request.Request(API + method, data=body, headers={"Content-Type": f"multipart/form-data; boundary={b}"})
    else:
        req = urllib.request.Request(API + method, data=json.dumps(fields).encode(), headers={"Content-Type": "application/json"})
    r = json.load(urllib.request.urlopen(req, timeout=60))
    if not r.get("ok"):
        raise SystemExit(f"{method}: {r.get('description')}")
    return r["result"]

def main():
    queue = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    dry = "--dry" in sys.argv
    sent = json.loads(SENT.read_text()) if SENT.exists() else {}
    for p in queue:
        if (only and p["id"] not in only) or p["id"] in sent:
            continue
        if dry:
            print("DRY", p["id"], len(p["text"])); continue
        if p.get("photo"):
            msg = call("sendPhoto", {"chat_id": CHAT, "caption": utm(p["text"], p["id"]), "parse_mode": "HTML"}, (ROOT / p["photo"]).read_bytes())
        else:
            msg = call("sendMessage", {"chat_id": CHAT, "text": utm(p["text"], p["id"]), "parse_mode": "HTML", "link_preview_options": {"is_disabled": True}})
        if p.get("pin"):
            call("pinChatMessage", {"chat_id": CHAT, "message_id": msg["message_id"], "disable_notification": True})
        sent[p["id"]] = {"message_id": msg["message_id"], "date": msg["date"]}
        SENT.parent.mkdir(parents=True, exist_ok=True)
        SENT.write_text(json.dumps(sent, ensure_ascii=False, indent=1))
        print("отправлено", p["id"], "→ t.me/auramedia_asia/" + str(msg["message_id"]))

if __name__ == "__main__":
    main()
