#!/usr/bin/env python3
"""Лёгкие версии картинок для быстрой загрузки: WebP 640 и 1280 px рядом с оригиналом.
public/thumbs/X.jpg → public/thumbs/X-640.webp, X-1280.webp; то же для public/covers.
Запуск: python3 -I tools/images.py (делает только недостающие). Нужен ffmpeg."""
import pathlib, subprocess, shutil, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
ff = shutil.which("ffmpeg") or str(pathlib.Path.home() / ".local/bin/ffmpeg")
if not pathlib.Path(ff).exists() and not shutil.which("ffmpeg"):
    sys.exit("нет ffmpeg — WebP не сделаны")
made = 0
for d in ("public/thumbs", "public/covers"):
    for src in sorted((ROOT / d).glob("*.jpg")):
        for w, q in ((640, 72), (1280, 76)):
            out = src.with_name(f"{src.stem}-{w}.webp")
            if out.exists(): continue
            subprocess.run([ff, "-loglevel", "error", "-y", "-i", str(src), "-vf", f"scale='min({w},iw)':-2:flags=lanczos", "-c:v", "libwebp", "-quality", str(q), "-compression_level", "6", str(out)], check=True)
            made += 1
print("webp сделано:", made)
