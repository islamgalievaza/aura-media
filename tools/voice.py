#!/usr/bin/env python3
"""Голос Диеры для роликов Aura Media через VoiceStudio на этом Маке (локально, бесплатно, с 09.12.2026).

  python3 -I tools/voice.py clone <запись.m4a|wav|ogg> ["Диера"]   → профиль голоса, id пишется в social/auto/voice.json
  python3 -I tools/voice.py say "<текст>" <выход.wav>               → озвучка голосом Диеры
  python3 -I tools/voice.py status                                  → работает ли VoiceStudio и какой профиль

Нужно: открыто приложение VoiceStudio (оно поднимает сервер на 127.0.0.1:3900).
Модель: mlx-community/VoxCPM2-8bit (Apache-2.0, коммерческое использование можно, русский есть).
Озвучку в ролик кладёт journal_short.py: поле "voice": "voice.wav" в journal-spec.json, музыка под голосом тише."""
import json, pathlib, subprocess, sys, tempfile, urllib.request, uuid
ROOT = pathlib.Path(__file__).resolve().parents[1]
API = "http://127.0.0.1:3900"
CONF = ROOT / "social/auto/voice.json"
FF = str(pathlib.Path.home() / ".local/bin/ffmpeg")
ENGINE, MODEL = "mlx-audio", "mlx-community/VoxCPM2-8bit"


def post(path, fields, files=None, timeout=900, raw=False):
    b = uuid.uuid4().hex; body = b""
    for k, v in fields.items():
        body += f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode()
    for k, p in (files or {}).items():
        body += f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"; filename=\"{pathlib.Path(p).name}\"\r\nContent-Type: audio/wav\r\n\r\n".encode() + pathlib.Path(p).read_bytes() + b"\r\n"
    body += f"--{b}--\r\n".encode()
    r = urllib.request.Request(API + path, data=body, method="POST", headers={"Content-Type": f"multipart/form-data; boundary={b}"})
    try: data = urllib.request.urlopen(r, timeout=timeout).read()
    except urllib.error.HTTPError as e: sys.exit(f"VoiceStudio: {e.code} {e.read().decode()[:300]}")
    return data if raw else json.loads(data)


def select_engine():
    r = urllib.request.Request(API + "/engines/select", method="POST", headers={"Content-Type": "application/json"},
                               data=json.dumps({"family": "tts", "backend_id": ENGINE, "model_id": MODEL}).encode())
    urllib.request.urlopen(r, timeout=60).read()


def to_wav(src, dst, max_s=30):
    # моно 24 кГц, без тишины по краям, не длиннее 30 с (лучше 10–20 с чистой речи)
    subprocess.run([FF, "-v", "error", "-y", "-i", str(src), "-t", str(max_s), "-ac", "1", "-ar", "24000",
                    "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm",
                    str(dst)], check=True)


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "status"
    if cmd == "status":
        print(urllib.request.urlopen(API + "/health", timeout=10).read().decode())
        print(CONF.read_text() if CONF.exists() else "профиля голоса ещё нет")
    elif cmd == "clone":
        src = pathlib.Path(sys.argv[2]); name = sys.argv[3] if len(sys.argv) > 3 else "Диера"
        with tempfile.TemporaryDirectory() as t:
            wav = pathlib.Path(t) / "ref.wav"; to_wav(src, wav)
            select_engine()
            p = post("/profiles", {"name": name, "language": "Russian", "engine": ENGINE}, {"ref_audio": wav})
        pid = p.get("id") or p.get("profile_id")
        CONF.write_text(json.dumps({"profile_id": pid, "name": name, "engine": ENGINE, "model": MODEL}, ensure_ascii=False, indent=1))
        print("профиль", pid)
    elif cmd == "say":
        text, out = sys.argv[2], pathlib.Path(sys.argv[3])
        conf = json.loads(CONF.read_text()); select_engine()
        out.write_bytes(post("/generate", {"text": text, "language": "Russian", "engine": ENGINE, "profile_id": conf["profile_id"]}, raw=True))
        print(out)
    else:
        sys.exit(__doc__)


main()
