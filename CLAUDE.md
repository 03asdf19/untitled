# 찰나 아레나 작업 규칙

- `index.html`과 `core/`는 고정이다. 사용자가 디자인이나 방식 변경을 분명히 요청할 때만 고치고, 그때는 `python3 tools/check.py --relock`.
- 게임 추가는 `python3 tools/new-game.py <id>` 후 `games/<id>.js`만 작업한다. 사용자가 원한 게임만 넣는다.
- 규칙, 점수 방향, 끝나는 조건이 불분명하면 먼저 묻는다.
- 4개 언어(ko, zh, ja, en) 문구를 모두 채운다. 게임 도구는 `README.md` 참고.
- 끝나면 `python3 tools/check.py`가 통과해야 하고, 새 게임은 실제로 끝까지 플레이해 점수가 나오는지 확인한다.
- 게시: 기존 주소 https://claude.ai/artifact/5pjgswmmWPjhEjh6GcouDz 를 `url`로 업데이트. 페이지는 `index.html`, `files`에 `core/*`, `games/*.js`, `README.md`, `CLAUDE.md`, `template/game.js`. `capabilities`는 생략(room 유지).
- `docs/index.html`은 build.py가 만드는 GitHub Pages용 파일이다. 직접 고치지 않는다.
- `tools/`는 게시본에 없다. 없으면 zip을 받거나 README의 규칙대로 다시 만든다.
