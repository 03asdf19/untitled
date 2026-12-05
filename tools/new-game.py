#!/usr/bin/env python3
"""새 게임 파일을 만들고 목록에 올린다.  사용법: python3 tools/new-game.py <id>"""
import pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
if len(sys.argv) != 2 or not re.fullmatch(r"[a-z][a-z0-9_]{0,23}", sys.argv[1]) or sys.argv[1] == "index":
    sys.exit("usage: python3 tools/new-game.py <id>   (영어 소문자로 시작, 소문자/숫자/_ , 24자 이내)")
gid = sys.argv[1]
target = root / "games" / f"{gid}.js"
listing = root / "games" / "index.js"
marker = "  /* 새 게임은 이 줄 위에 */"
text = listing.read_text(encoding="utf-8")
if target.exists():
    sys.exit(f"games/{gid}.js 가 이미 있어요")
if marker not in text:
    sys.exit("games/index.js 에서 '새 게임은 이 줄 위에' 줄을 찾지 못했어요")
target.write_text((root / "template" / "game.js").read_text(encoding="utf-8").replace("__ID__", gid), encoding="utf-8")
listing.write_text(text.replace(marker, f'  "{gid}",\n{marker}'), encoding="utf-8")
print(f"games/{gid}.js created and added to games/index.js")
