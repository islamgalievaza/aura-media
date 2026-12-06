#!/usr/bin/env python3
"""Поменять название ролика на канале: python3 -I tools/youtube_retitle.py <videoId> "<название>" """
import json, pathlib, sys, urllib.parse, urllib.request
H = pathlib.Path.home(); C = json.loads((H / ".youtube_aura_client.json").read_text())["installed"]; T = json.loads((H / ".youtube_aura_token.json").read_text())
at = json.load(urllib.request.urlopen(urllib.request.Request(C["token_uri"], data=urllib.parse.urlencode({"client_id": C["client_id"], "client_secret": C["client_secret"], "refresh_token": T["refresh_token"], "grant_type": "refresh_token"}).encode())))["access_token"]
hdr = {"Authorization": "Bearer " + at, "Content-Type": "application/json"}
v = json.load(urllib.request.urlopen(urllib.request.Request(f"https://www.googleapis.com/youtube/v3/videos?part=snippet&id={sys.argv[1]}", headers=hdr)))["items"][0]
sn = v["snippet"]; sn["title"] = sys.argv[2][:100]
urllib.request.urlopen(urllib.request.Request("https://www.googleapis.com/youtube/v3/videos?part=snippet", method="PUT", data=json.dumps({"id": sys.argv[1], "snippet": {k: sn[k] for k in ("title", "description", "tags", "categoryId") if k in sn}}).encode(), headers=hdr))
print("ok")
