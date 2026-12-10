#!/usr/bin/env python3
"""Один раз: вход канала Aura Media Asia (@auramedia_asia) для загрузки роликов и комментариев (force-ssl, с 10.12.2026).
  python3 -I tools/youtube_auth.py   → печатает ссылку; открыть её под auramedia.asia@gmail.com, нажать «Разрешить».
Ключ приложения: ~/.youtube_aura_client.json; результат (refresh token): ~/.youtube_aura_token.json. Ничего не печатает из ключей."""
import http.server, json, os, pathlib, secrets, sys, threading, urllib.parse, urllib.request
C = json.loads((pathlib.Path.home() / ".youtube_aura_client.json").read_text())["installed"]
OUT = pathlib.Path.home() / ".youtube_aura_token.json"
PORT = 8765; REDIRECT = f"http://127.0.0.1:{PORT}/"
state = secrets.token_urlsafe(16); got = {}
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        if q.get("state", [""])[0] == state and "code" in q: got["code"] = q["code"][0]
        self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.end_headers()
        self.wfile.write("Готово, окно можно закрыть.".encode())
    def log_message(self, *a): pass
srv = http.server.HTTPServer(("127.0.0.1", PORT), H)
url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode({"client_id": C["client_id"], "redirect_uri": REDIRECT, "response_type": "code",
    "scope": "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtube.force-ssl", "access_type": "offline", "prompt": "consent",
    "state": state, "login_hint": "auramedia.asia@gmail.com"})
print("AUTH_URL", url, flush=True)
while "code" not in got: srv.handle_request()
r = urllib.request.urlopen(urllib.request.Request(C["token_uri"], data=urllib.parse.urlencode({"code": got["code"], "client_id": C["client_id"], "client_secret": C["client_secret"],
    "redirect_uri": REDIRECT, "grant_type": "authorization_code"}).encode()))
tok = json.load(r)
if "refresh_token" not in tok: sys.exit("нет refresh_token")
OUT.write_text(json.dumps({"refresh_token": tok["refresh_token"]})); os.chmod(OUT, 0o600)
# проверка: какой канал подключён
at = tok["access_token"]
ch = json.load(urllib.request.urlopen(urllib.request.Request("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", headers={"Authorization": "Bearer " + at})))
print("подключён канал:", [(i["id"], i["snippet"]["title"]) for i in ch.get("items", [])])
