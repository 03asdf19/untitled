#!/usr/bin/env python3
"""전체를 HTML 파일 하나로 묶는다: dist/chalna.html(PC에서 더블클릭), docs/index.html(GitHub Pages)."""
import pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent

def read(rel):
    return (root / rel).read_text(encoding="utf-8")

def game_ids():
    src = re.sub(r"/\*.*?\*/|//[^\n]*", "", read("games/index.js"), flags=re.S)
    return re.findall(r"""["']([a-z][a-z0-9_]*)["']""", src)

def inline(rel):
    return "<script>\n" + read(rel).replace("</script", "<\\/script") + "\n</script>\n"

def build():
    page = read("index.html")
    page = page.replace('<link rel="stylesheet" href="core/style.css">', "<style>\n" + read("core/style.css") + "\n</style>")
    page = re.sub(r'<script src="(core/[a-z0-9_]+\.js)"></script>\n?', lambda m: inline(m.group(1)), page)
    games = "".join(inline(f"games/{g}.js") for g in game_ids() if (root / "games" / f"{g}.js").exists())
    page = page.replace('<script src="games/index.js"></script>', games + inline("games/index.js"))
    out = root / "dist" / "chalna.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text('<!doctype html>\n<html><head><meta charset="utf-8">'
                   '<meta name="viewport" content="width=device-width,initial-scale=1">'
                   '<style>body{margin:0}[hidden]{display:none!important}</style></head><body>\n'
                   + page + "\n</body></html>\n", encoding="utf-8")
    pages = root / "docs" / "index.html"
    pages.parent.mkdir(exist_ok=True)
    pages.write_bytes(out.read_bytes())
    return out

if __name__ == "__main__":
    print("built:", build())
