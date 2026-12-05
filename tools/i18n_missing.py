#!/usr/bin/env python3
"""Что ещё не переведено на узбекский и английский. Запуск: python3 tools/i18n_missing.py
Материал без перевода показывается только на русской версии — после добавления ролика/новости/статьи
переведи его (правила: content/i18n/ПРАВИЛА ПЕРЕВОДА.md) и запусти скрипт ещё раз."""
import glob, json, os, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]; os.chdir(ROOT)
total = 0
for lang in ("uz", "en"):
    for kind in ("video", "novosti", "lyudi", "agentstva"):
        have = json.load(open(f"content/i18n/{lang}/{kind}.json", encoding="utf-8")) if os.path.exists(f"content/i18n/{lang}/{kind}.json") else {}
        miss = [pathlib.Path(f).stem for f in sorted(glob.glob(f"content/{kind}/*.json")) if pathlib.Path(f).stem not in have]
        for m in miss: print(f"{lang}  {kind}/{m}")
        total += len(miss)
    for f in sorted(glob.glob("content/stati/*.md")):
        if not os.path.exists(f"content/i18n/{lang}/stati/{pathlib.Path(f).name}"): print(f"{lang}  stati/{pathlib.Path(f).stem}"); total += 1
print("без перевода:", total)
