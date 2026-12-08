#!/usr/bin/env python3
"""YouTube Shorts Aura Media из карусели (те же кадры, формат 9:16).

  python3 -I tools/shorts.py make <карусель.json>      — кадры 1080×1920 в <папка>/short/ и ролик <папка>/short.mp4
  python3 -I tools/shorts.py upload <папка> "<название>" "<описание>"
                                                       — загрузить СКРЫТЫМ (unlisted), id в <папка>/short.json
  python3 -I tools/shorts.py draft <папка>             — черновик в бот (kind instagram, id short-…): кадры + ссылка на скрытый ролик
  python3 -I tools/shorts.py sync                      — ролики, которые в боте получили ОК, сделать публичными

Порядок: make → upload → draft → (ОК в боте) → sync. Без ОК ролик остаётся скрытым.
Учёт: social/auto/shorts.json. Ключи YouTube не печатаются."""
import json, os, pathlib, shutil, subprocess, sys, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[1]
LOG = ROOT / "social/auto/shorts.json"
H = pathlib.Path.home()
FF = shutil.which("ffmpeg") or str(H / ".local/bin/ffmpeg")
SLIDE, FADE = 2.6, 0.4

def log():
    return json.loads(LOG.read_text()) if LOG.exists() else {"shorts": []}

def save(d):
    LOG.write_text(json.dumps(d, ensure_ascii=False, indent=1))

def yt_token():
    C = json.loads((H / ".youtube_aura_client.json").read_text())["installed"]
    T = json.loads((H / ".youtube_aura_token.json").read_text())
    r = urllib.request.urlopen(urllib.request.Request(C["token_uri"], data=urllib.parse.urlencode({
        "client_id": C["client_id"], "client_secret": C["client_secret"],
        "refresh_token": T["refresh_token"], "grant_type": "refresh_token"}).encode()))
    return json.load(r)["access_token"]

def make(spec_path):
    spec_path = pathlib.Path(spec_path).resolve(); base = spec_path.parent
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    spec["size"] = [1080, 1920]; spec["out"] = "short"
    # шапка «n/всего» в ролике не нужна, но шаблон её рисует — оставляем, это фирменный вид карусели
    tmp = base / "short-spec.json"; tmp.write_text(json.dumps(spec, ensure_ascii=False), encoding="utf-8")
    subprocess.run(["node", str(ROOT / "tools/ig_carousel.mjs"), str(tmp)], check=True, cwd=ROOT)
    tmp.unlink()
    frames = sorted((base / "short").glob("*.png"))
    if not frames: sys.exit("кадры не получились")
    args = [FF, "-y", "-v", "error"]
    for i, f in enumerate(frames):
        args += ["-loop", "1", "-t", str(SLIDE + (0.8 if i == 0 else 0)), "-i", str(f)]
    args += ["-f", "lavfi", "-t", "60", "-i", "anullsrc=r=44100:cl=stereo"]
    n = len(frames); flt = []; prev = "[0:v]"; t = SLIDE + 0.8
    for i in range(n): flt.append(f"[{i}:v]scale=1080:1920,setsar=1,fps=30,format=yuv420p[v{i}]")
    prev = "[v0]"
    for i in range(1, n):
        off = t - FADE
        flt.append(f"{prev}[v{i}]xfade=transition=fade:duration={FADE}:offset={off:.2f}[x{i}]")
        prev = f"[x{i}]"; t = off + SLIDE
    out = base / "short.mp4"
    args += ["-filter_complex", ";".join(flt), "-map", prev, "-map", f"{n}:a", "-shortest",
             "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "96k",
             "-movflags", "+faststart", str(out)]
    subprocess.run(args, check=True)
    print(out, f"{t:.1f} с")

def upload(folder, title, desc):
    folder = pathlib.Path(folder).resolve()
    if "#shorts" not in title.lower(): title = (title[:90] + " #Shorts")
    vid = subprocess.run([sys.executable, "-I", str(ROOT / "tools/youtube_upload.py"), str(folder / "short.mp4"),
        "--title", title, "--description", desc + "\n\nAura Media — независимое медиа о брендах Центральной Азии. auramedia.uz",
        "--privacy", "unlisted"], check=True, capture_output=True, text=True).stdout.strip().splitlines()[-1]
    (folder / "short.json").write_text(json.dumps({"video": vid, "title": title}, ensure_ascii=False))
    d = log(); d["shorts"].append({"id": "short-" + folder.name[-40:].lower().replace(" ", "-"), "video": vid, "title": title, "status": "unlisted"}); save(d)
    print(vid)

def draft(folder):
    folder = pathlib.Path(folder).resolve()
    s = json.loads((folder / "short.json").read_text())
    rec = next(x for x in log()["shorts"] if x["video"] == s["video"])
    # Черновик кладём в social/queue/ — после push GitHub Action сам отдаёт его боту (картинки берутся из публичного репозитория)
    did = rec["id"][:55]; q = ROOT / "social/queue"; img = q / "img" / did; img.mkdir(parents=True, exist_ok=True)
    frames = []
    for f in sorted((folder / "short").glob("*.png"))[:10]:
        j = img / (f.stem + ".jpg")
        subprocess.run([FF, "-y", "-v", "error", "-i", str(f), "-q:v", "3", str(j)], check=True)
        frames.append(os.path.relpath(j, q))
    d = [{"id": did, "kind": "instagram", "title": "Shorts: " + s["title"].replace(" #Shorts", ""),
          "images": frames,
          "text_html": f"🎬 YouTube Shorts (пока скрыт): https://youtube.com/shorts/{s['video']}\n\nОК — ролик станет публичным на YouTube и выйдет в Instagram Reels.\n\n{s['title']}"}]
    p = q / f"{did}.json"; p.write_text(json.dumps(d, ensure_ascii=False, indent=1))
    print("черновик:", p.relative_to(ROOT), "— сделай commit и push, бот получит его через минуту")

def set_public(vid):
    at = yt_token(); hdr = {"Authorization": "Bearer " + at, "Content-Type": "application/json"}
    urllib.request.urlopen(urllib.request.Request("https://www.googleapis.com/youtube/v3/videos?part=status", method="PUT",
        data=json.dumps({"id": vid, "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False, "embeddable": True}}).encode(), headers=hdr))

def sync():
    out = subprocess.run([sys.executable, "-I", str(ROOT / "review/tools/review.py"), "status"], capture_output=True, text=True, cwd=ROOT).stdout
    ok = {l.split()[2].rstrip(":") for l in out.splitlines() if len(l.split()) > 2 and l.split()[0] in ("approved", "published")}
    d = log(); n = 0
    for x in d["shorts"]:
        if x["status"] == "unlisted" and x["id"][:55] in ok:
            set_public(x["video"]); x["status"] = "public"; n += 1; print("публичный:", x["video"], x["title"])
    save(d); print("готово, открыто:", n)

if __name__ == "__main__":
    c = sys.argv[1] if len(sys.argv) > 1 else ""
    if c == "make": make(sys.argv[2])
    elif c == "upload": upload(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else "")
    elif c == "draft": draft(sys.argv[2])
    elif c == "sync": sync()
    else: print(__doc__)
