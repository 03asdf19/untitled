#!/usr/bin/env python3
"""게임을 추가하거나 고친 뒤 돌리는 검사.
  python3 tools/check.py            검사
  python3 tools/check.py --relock   디자인/방식(core)을 일부러 바꿨을 때만: 새 상태를 고정
"""
import hashlib, json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from build import root, build, game_ids

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

LOCK = root / "core.lock"
fails = []

def core_hashes():
    files = [root / "index.html"] + sorted((root / "core").glob("*"))
    return {f.relative_to(root).as_posix(): hashlib.sha256(f.read_bytes().replace(b"\r\n", b"\n")).hexdigest() for f in files if f.is_file()}

if "--relock" in sys.argv:
    LOCK.write_text(json.dumps(core_hashes(), indent=1) + "\n", encoding="utf-8")
    print("core locked")

# 1. 고정해 둔 디자인/방식이 그대로인지
if not LOCK.exists():
    fails.append("core.lock 이 없어요 (--relock 으로 만들기)")
else:
    old, new = json.loads(LOCK.read_text(encoding="utf-8")), core_hashes()
    changed = sorted(k for k in set(old) | set(new) if old.get(k) != new.get(k))
    if changed:
        fails.append("고정된 파일이 바뀌었어요: " + ", ".join(changed))

# 2. 목록과 파일
ids = game_ids()
for g in ids:
    if not (root / "games" / f"{g}.js").exists():
        fails.append(f"목록에는 있는데 파일이 없어요: games/{g}.js")
if len(ids) != len(set(ids)):
    fails.append("games/index.js 에 같은 id가 두 번 있어요")
for f in sorted((root / "games").glob("*.js")):
    if f.stem != "index" and f.stem not in ids:
        print(f"참고: games/{f.name} 은 목록에 없어 화면에 안 나와요")

# 3. 실제로 열어 보기
page_path = build()
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None
    print("참고: playwright가 없어 파일 검사만 했어요")

if sync_playwright:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 860})
        page.route("https://fonts.*/**", lambda r: r.abort())
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        page.goto(page_path.as_uri())
        page.wait_for_selector("#nick")
        fails += page.evaluate("Arena.problems")
        fails += list(errors)
        loaded = page.evaluate("IDS")
        page.evaluate("state.nick = 'check'; state.lang = 'ko'")
        for g in loaded:
            before = len(errors)
            info = page.evaluate("id => ({better: GAMES[id].better, ai: GAMES[id].ai})", g)
            e, n, h = (info["ai"][k][0] for k in ("easy", "normal", "hard"))
            if not ((h < n < e) if info["better"] == "low" else (e < n < h)):
                fails.append(f"{g}: AI 난이도 순서가 better 방향과 안 맞아요")
            for screen in (f"go('play', {{id:'{g}'}})",
                           f"go('aiRound', {{diff:'normal', choice:'{g}', games:['{g}'], seed:1, mine:[], theirs:[]}})"):
                page.evaluate(screen)
                start = page.locator(".arena .btn")
                if start.count():
                    start.first.click()
                page.wait_for_timeout(900)
                if not page.evaluate("document.querySelector('.arena') && document.querySelector('.arena').children.length"):
                    fails.append(f"{g}: 게임판이 비어 있어요")
                if page.locator(".arena", has_text="오류").count():
                    fails.append(f"{g}: 게임 실행 중 오류")
                page.evaluate("go('mode')")
                page.wait_for_timeout(700)   # 나간 뒤에도 타이머가 남아 있는지
            fails += [f"{g}: {m}" for m in errors[before:]]
            print(f"  {g}: {'확인' if len(errors) == before else '오류'}")
        browser.close()

if fails:
    print("\n실패")
    for f in dict.fromkeys(fails):
        print(" -", f)
    sys.exit(1)
print(f"\n통과: 게임 {len(ids)}개")
