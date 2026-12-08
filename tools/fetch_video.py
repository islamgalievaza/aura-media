#!/usr/bin/env python3
"""Скачать ролик бренда с YouTube для «Журнала Aura» и сделать лист кадров с секундами.

  python3 -I tools/fetch_video.py <youtube-id>   → ~/Documents/aura-media-video-cache/<id>.mp4 и <id>-sheet.jpg

Лист кадров: кадр каждые 2 секунды, в углу — секунда ролика. По нему выбираешь куски для journal-spec.json
(смотри Read на sheet.jpg; субтитры оригинала обычно внизу — сборщик по умолчанию срезает нижние 14%).
Видео в репозиторий не кладём (чужие работы, большие файлы) — только в кэш на этом Маке."""
import pathlib, subprocess, sys
H = pathlib.Path.home()
CACHE = H / "Documents/aura-media-video-cache"
YTDLP = H / ".local/share/yt-dlp-bin/yt-dlp_macos"   # официальная сборка, поставлена 08.12.2026 с разрешения Диеры
FF = H / ".local/bin/ffmpeg"
FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"

vid = sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__)
CACHE.mkdir(parents=True, exist_ok=True)
mp4 = CACHE / f"{vid}.mp4"
if not mp4.exists():
    subprocess.run([str(YTDLP), "-q", "--no-warnings", "--no-playlist", "--js-runtimes", "node", "--ffmpeg-location", str(FF.parent),
                    "-f", "bv*[height<=1080]+ba/b", "--merge-output-format", "mp4", "-o", str(CACHE / f"{vid}.%(ext)s"),
                    f"https://www.youtube.com/watch?v={vid}"], check=True)
dur = float(subprocess.run([str(FF), "-i", str(mp4)], capture_output=True, text=True).stderr.split("Duration: ")[1].split(",")[0].split(":")[-1]) \
    + 60 * int(subprocess.run([str(FF), "-i", str(mp4)], capture_output=True, text=True).stderr.split("Duration: ")[1].split(":")[1])
rows = max(1, int(dur // 2 // 6 + 1))
sheet = CACHE / f"{vid}-sheet.jpg"
subprocess.run([str(FF), "-v", "error", "-y", "-i", str(mp4), "-vf",
                f"fps=1/2,scale=256:-1,drawtext=text='%{{eif\\:t\\:d}}':x=6:y=6:fontsize=22:fontcolor=yellow:box=1:boxcolor=black@0.6:fontfile={FONT},tile=6x{min(rows, 12)}",
                "-frames:v", "1", str(sheet)], check=True)
print(mp4); print(sheet); print(f"длительность {dur:.0f} с")
