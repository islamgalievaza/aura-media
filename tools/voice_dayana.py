#!/usr/bin/env python3
"""Голос Aura Media — Dayana (клон в ElevenLabs, решение Азамата 10.12.2026: всегда этот голос). Текст → mp3 + слова с таймингами.

  python3 -I tools/voice_dayana.py <текст.txt> <выход.mp3>
  → <выход.mp3>, <выход>.words.json [{"w": слово, "s": начало, "e": конец}] — для субтитров.
Текст уже с ударениями (U+0301) и прошёл stress_verify.py. Ключ ~/.elevenlabs_key не печатается.
"""
import base64, json, pathlib, sys, urllib.request

VOICE = "KMOnGP6Kdy6ftEy7amkb"   # Dayana
SETTINGS = {"stability": 0.5, "similarity_boost": 0.85, "speed": 1.05}
TAG = "[calm, confident news anchor, clear diction, measured pace] "
KEY = (pathlib.Path.home() / ".elevenlabs_key").read_text().strip()

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
text = src.read_text(encoding="utf-8").strip()
if not text.startswith("["): text = TAG + text
req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192",
    data=json.dumps({"text": text, "model_id": "eleven_v4", "voice_settings": SETTINGS}).encode(),
    headers={"xi-api-key": KEY, "Content-Type": "application/json"})
j = json.load(urllib.request.urlopen(req, timeout=300))
out.write_bytes(base64.b64decode(j["audio_base64"]))
al = j.get("normalized_alignment") or j["alignment"]
chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
words, cur, s0 = [], "", None
inside_tag = False
for c, s, e in zip(chars, st, en):
    if c == "[": inside_tag = True
    if inside_tag:
        if c == "]": inside_tag = False
        continue
    if c.isspace():
        if cur.strip(): words.append({"w": cur, "s": s0, "e": last})
        cur, s0 = "", None; continue
    if s0 is None: s0 = s
    cur += c; last = e
if cur.strip(): words.append({"w": cur, "s": s0, "e": last})
out.with_suffix(".words.json").write_text(json.dumps(words, ensure_ascii=False, indent=0))
print(out, f"{len(words)} слов, {words[-1]['e']:.1f} с")
