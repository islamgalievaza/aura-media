#!/usr/bin/env python3
"""Поставить шапку канала Aura Media Asia: python3 -I tools/youtube_banner.py social/youtube/banner_v2.png
Меняет только картинку шапки, остальные настройки канала (описание, ключевые слова) сохраняет. Ключи не печатает.
Аватар канала через API YouTube поменять нельзя — только вручную в YouTube Studio."""
import json, pathlib, sys, urllib.parse, urllib.request
H = pathlib.Path.home()
C = json.loads((H / ".youtube_aura_client.json").read_text())["installed"]
T = json.loads((H / ".youtube_aura_token.json").read_text())
at = json.load(urllib.request.urlopen(urllib.request.Request(C["token_uri"], data=urllib.parse.urlencode({"client_id": C["client_id"], "client_secret": C["client_secret"],
    "refresh_token": T["refresh_token"], "grant_type": "refresh_token"}).encode())))["access_token"]
A = {"Authorization": "Bearer " + at}
img = pathlib.Path(sys.argv[1]).read_bytes()
up = json.load(urllib.request.urlopen(urllib.request.Request("https://www.googleapis.com/upload/youtube/v3/channelBanners/insert?uploadType=media",
    method="POST", data=img, headers={**A, "Content-Type": "image/png"})))
ch = json.load(urllib.request.urlopen(urllib.request.Request("https://www.googleapis.com/youtube/v3/channels?part=brandingSettings&mine=true", headers=A)))["items"][0]
b = ch["brandingSettings"]; b.setdefault("image", {})["bannerExternalUrl"] = up["url"]
res = json.load(urllib.request.urlopen(urllib.request.Request("https://www.googleapis.com/youtube/v3/channels?part=brandingSettings", method="PUT",
    data=json.dumps({"id": ch["id"], "brandingSettings": b}).encode(), headers={**A, "Content-Type": "application/json"})))
print("ok, канал:", res["brandingSettings"]["channel"].get("title"), "| шапка обновлена")
