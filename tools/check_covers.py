"""Проверка перед ботом: у каждого нового черновика с роликом должна быть обложка (Диера 10.12.2026).
Ролик (.mp4 в images) без cover.* → ошибка, черновик в бот не уходит. Telegram-пост без photo → ошибка.
Запуск: python3 tools/check_covers.py <файлы social/queue/*.json>"""
import json, sys, pathlib
bad = []
for f in sys.argv[1:]:
    p = pathlib.Path(f)
    if not p.exists() or p.suffix != ".json": continue
    try: items = json.loads(p.read_text())
    except Exception: continue
    for d in items if isinstance(items, list) else [items]:
        imgs = d.get("images") or []
        if any(str(i).endswith(".mp4") for i in imgs) and not any("cover." in str(i) for i in imgs):
            bad.append(f"{p.name}: ролик без обложки")
        if d.get("kind") == "telegram" and not d.get("photo"):
            bad.append(f"{p.name}: пост Telegram без картинки")
if bad:
    print("⛔ Без обложки в бот не отправляем:\n" + "\n".join(bad)); sys.exit(1)
print("обложки на месте")
