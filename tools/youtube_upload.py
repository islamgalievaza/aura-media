#!/usr/bin/env python3
"""Загрузка ролика на канал Aura Media Asia (@auramedia_asia).
  python3 -I tools/youtube_upload.py <video.mp4> --title "…" --description "…" [--tags a,b] [--privacy public|unlisted] [--playlist ID]
Печатает id ролика. Ключи: ~/.youtube_aura_client.json, ~/.youtube_aura_token.json (не печатаются).
Лимит API: ~6 загрузок в сутки (1600 единиц из 10 000) — грузим кампании, а не каждую версию."""
import argparse, json, os, pathlib, urllib.parse, urllib.request
H = pathlib.Path.home()
C = json.loads((H / ".youtube_aura_client.json").read_text())["installed"]
T = json.loads((H / ".youtube_aura_token.json").read_text())
def token():
    r = urllib.request.urlopen(urllib.request.Request(C["token_uri"], data=urllib.parse.urlencode({"client_id": C["client_id"], "client_secret": C["client_secret"],
        "refresh_token": T["refresh_token"], "grant_type": "refresh_token"}).encode()))
    return json.load(r)["access_token"]
a = argparse.ArgumentParser(); a.add_argument("video"); a.add_argument("--title", required=True); a.add_argument("--description", default="")
a.add_argument("--tags", default=""); a.add_argument("--privacy", default="public"); a.add_argument("--playlist")
x = a.parse_args(); at = token()
meta = {"snippet": {"title": x.title[:100], "description": x.description[:4900], "tags": [t for t in x.tags.split(",") if t], "categoryId": "22", "defaultLanguage": "ru"},
        "status": {"privacyStatus": x.privacy, "selfDeclaredMadeForKids": False, "embeddable": True}}
data = pathlib.Path(x.video).read_bytes()
init = urllib.request.Request("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", method="POST",
    data=json.dumps(meta).encode(), headers={"Authorization": "Bearer " + at, "Content-Type": "application/json; charset=UTF-8",
    "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(len(data))})
loc = urllib.request.urlopen(init).headers["Location"]
res = json.load(urllib.request.urlopen(urllib.request.Request(loc, method="PUT", data=data, headers={"Content-Type": "video/mp4"})))
vid = res["id"]
if x.playlist:
    urllib.request.urlopen(urllib.request.Request("https://www.googleapis.com/youtube/v3/playlistItems?part=snippet", method="POST",
        data=json.dumps({"snippet": {"playlistId": x.playlist, "resourceId": {"kind": "youtube#video", "videoId": vid}}}).encode(),
        headers={"Authorization": "Bearer " + at, "Content-Type": "application/json"}))
print(vid)
