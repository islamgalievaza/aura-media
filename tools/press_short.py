#!/usr/bin/env python3
"""Собирает ролик «Пресс-ролик» Aura Media (9:16) из кадров journal_short.mjs.

  python3 -I tools/journal_short.py <ролик.json> [--music трек.mp3]   → <папка>/journal.mp4

Каждый кадр медленно приближается (наезд камеры, непрерывно в пределах одного плана), склейки — жёсткие,
поверх — плёночное зерно и лёгкая виньетка. Без --music — трек по умолчанию из social/music (автор указывается в описании, см. social/music/README.md)."""
import json, pathlib, shutil, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
FF = shutil.which("ffmpeg") or str(pathlib.Path.home() / ".local/bin/ffmpeg")
FPS = 30

spec = pathlib.Path(sys.argv[1]).resolve()
music = sys.argv[sys.argv.index("--music") + 1] if "--music" in sys.argv else None
MSTART = float(sys.argv[sys.argv.index("--music-start") + 1]) if "--music-start" in sys.argv else 0.0
# без --music — фирменный трек по умолчанию (немых роликов не делаем; Диера, 08.12.2026)
# музыка чередуется под тему (Диера, 09.12.2026): поле "mood" в спеке — news | fashion | cinema;
# без поля — по кругу по дню года. Все три трека свои (ИИ), автора указывать не нужно.
MOODS = {"news": "AI Pulse.mp3", "fashion": "AI Runway.mp3", "cinema": "AI Cinema.mp3"}
import datetime
_mood = json.loads(spec.read_text(encoding="utf-8")).get("mood") or list(MOODS)[datetime.date.today().toordinal() % 3]
DEFAULT_MUSIC = ROOT / "social/music" / MOODS.get(_mood, "AI Cinema.mp3")
if not music and DEFAULT_MUSIC.exists(): music = str(DEFAULT_MUSIC); print("музыка:", _mood)
STYLE = json.loads(spec.read_text(encoding="utf-8")).get("style")   # "ref" — монтаж по референсам Диеры (tools/reel_short.mjs)
subprocess.run(["node", str(ROOT / ("tools/reel_short.mjs" if STYLE == "ref" else "tools/press_short.mjs")), str(spec)], check=True, cwd=ROOT)
outdir = spec.parent / (json.loads(spec.read_text(encoding="utf-8")).get("out") or "press")
plan = json.loads((outdir / "journal.json").read_text())
# Основной вид с 09.12.2026 (решение Диеры): горизонтальная реклама целиком на размытом фоне, без растяжения ×2 и обрезки.
# Прежняя узкая вертикальная вырезка — только если в спеке явно "layout": "crop" или флаг --crop.
LAYOUT = "crop" if "--crop" in sys.argv else json.loads(spec.read_text(encoding="utf-8")).get("layout", "fit")
import tempfile; TMP = pathlib.Path(tempfile.mkdtemp(prefix="aura-fit-"))  # промежуточные планы — во временной папке, не в репозитории
GRAIN = int(sys.argv[sys.argv.index("--grain") + 1]) if "--grain" in sys.argv else 4  # зерно сильно портит качество после сжатия в Telegram/Instagram

tot = {}
for p in plan: tot[p["shot"]] = tot.get(p["shot"], 0) + round(p["t"] * FPS)
args, flt, off, args_inputs = [FF, "-y", "-v", "error"], [], {}, []
for i, p in enumerate(plan):
    n = round(p["t"] * FPS); o = off.get(p["shot"], 0); T = tot[p["shot"]]; z = p["zoom"]
    if p.get("video"):
        # живое видео: вырезаем вертикальный кусок без нижней полосы с субтитрами, сверху — слой с текстом
        # по умолчанию: верхние 86% кадра 16:9 (без субтитров), по центру, пропорция 9:16 → ширина 0.86·(9/16)·(9/16)
        hh = 0.86; w = hh * (9 / 16) * (9 / 16); x, y = (1 - w) / 2, 0.0
        if p.get("crop"): x, y, w, hh = p["crop"]
        args += ["-ss", f"{p['start']:.2f}", "-t", f"{p['t']:.2f}", "-i", p["video"], "-i", str(outdir / p["file"])]
        vi, oi = len(args_inputs), len(args_inputs) + 1; args_inputs.extend([p["video"], p["file"]])
        if LAYOUT == "fit":
            # весь горизонтальный кадр целиком (без растяжения ×2 и без обрезки людей), фон — тот же кадр, размытый и затемнённый
            # (жалоба Диеры 09.12.2026: «качество ужасное, обрезанные»). Каждый план собирается отдельно: один большой граф ffmpeg падал.
            clip = TMP / f"{i:03d}.mp4"
            subprocess.run([FF, "-y", "-v", "error", "-ss", f"{p['start']:.2f}", "-t", f"{p['t']:.2f}", "-i", p["video"], "-filter_complex",
                f"[0:v]fps={FPS},split=2[a][b];[a]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=10:2,"
                f"eq=brightness=-0.2:saturation=0.85,scale=1080:1920[g];[b]crop=iw:ih*{hh}:0:ih*{y},scale=1080:-2:flags=lanczos[f];"
                f"[g][f]overlay=0:(H-h)/2+90,setsar=1,format=yuv420p[o]", "-map", "[o]", "-an", "-c:v", "libx264", "-crf", "12", "-preset", "fast", str(clip)], check=True)
            args[-8:-2] = ["-i", str(clip)]   # вместо исходника с -ss/-t — готовый план
            flt.append(f"[{vi}:v]fps={FPS},trim=duration={p['t']:.2f},setpts=PTS-STARTPTS,setsar=1[b{i}];[b{i}][{oi}:v]overlay=0:0,format=yuv420p[c{i}]")
        else:
            flt.append(f"[{vi}:v]crop=iw*{w}:ih*{hh}:iw*{x}:ih*{y},scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,"
                       f"fps={FPS},trim=duration={p['t']:.2f},setpts=PTS-STARTPTS,setsar=1[b{i}];[b{i}][{oi}:v]overlay=0:0,format=yuv420p[c{i}]")
    else:
        args += ["-i", str(outdir / p["file"])]; ii = len(args_inputs); args_inputs.append(p["file"])
        flt.append(f"[{ii}:v]scale=2160:3840,zoompan=z='1+{z - 1:.3f}*(on+{o})/{T}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
                   f":d={n}:s=1080x1920:fps={FPS},setsar=1,format=yuv420p[c{i}]")
    off[p["shot"]] = o + n
total = sum(tot.values()) / FPS
flt.append("".join(f"[c{i}]" for i in range(len(plan))) + f"concat=n={len(plan)}:v=1:a=0," + (f"noise=alls={GRAIN}:allf=t,colorbalance=rs=0.05:bs=-0.05:rm=0.03:bm=-0.03,eq=contrast=1.08:saturation=0.95,vignette=PI/5" if STYLE == "ref" else "noise=alls=4:allf=t,eq=contrast=1.06:saturation=1.08") + ",format=yuv420p[v]")
# голос Диеры (tools/voice.py say): поле "voice" в спеке или --voice; музыка под голосом тихо
sp = json.loads(spec.read_text(encoding="utf-8"))
voice = sys.argv[sys.argv.index("--voice") + 1] if "--voice" in sys.argv else (str(spec.parent / sp["voice"]) if sp.get("voice") else None)
if music and voice:
    # музыка по кругу: треки по ~26 с, а ролик с голосом бывает длиннее (иначе звук обрывался вместе с голосом)
    mi = len(args_inputs); args += ["-stream_loop", "-1", "-i", music, "-i", voice]
    flt.append(f"[{mi}:a]atrim=0:{total:.2f},volume=0.16,afade=t=out:st={max(total - 1.2, 0):.2f}:d=1.2[m];"
               f"[{mi + 1}:a]adelay={int(sp.get('voice_delay', 0.3) * 1000)}|{int(sp.get('voice_delay', 0.3) * 1000)},aresample=44100,volume=1.0[vo];"
               f"[m][vo]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5,aresample=44100[a]"); amap = "[a]"
elif music:
    args += ["-stream_loop", "-1", "-ss", f"{MSTART:.2f}", "-i", music]; amap = f"{len(args_inputs)}:a"
    flt.append(f"[{amap}]atrim=0:{total:.2f},afade=t=out:st={max(total - 1.2, 0):.2f}:d=1.2[a]"); amap = "[a]"
else:
    args += ["-f", "lavfi", "-t", f"{total:.2f}", "-i", "anullsrc=r=44100:cl=stereo"]; amap = f"{len(args_inputs)}:a"
# Telegram-бот не отправит файл больше 50 МБ: на длинных роликах потолок битрейта ниже
MAXR = min(7.0, 320 / max(total, 1))
out = pathlib.Path(sys.argv[sys.argv.index("--out") + 1]).resolve() if "--out" in sys.argv else spec.parent / "press.mp4"
args += ["-filter_complex", ";".join(flt), "-map", "[v]", "-map", amap, "-t", f"{total:.2f}",
         "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-maxrate", f"{MAXR:.1f}M", "-bufsize", f"{2 * MAXR:.1f}M", "-g", "60", "-profile:v", "high", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(out)]
subprocess.run(args, check=True)
print(out, f"{total:.1f} с, {len(plan)} кадров")
