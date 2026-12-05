# 찰나 아레나 개발환경

디자인과 대전 방식은 고정해 두고, 미니게임만 하나씩 끼워 넣는 구조다.

## GitHub

`docs/index.html`은 GitHub Pages용 완성본이다. 저장소의 Settings → Pages에서 `main` 브랜치의 `/docs`를 고르면 웹에서 열린다.
직접 고치지 말고, 게임을 바꾼 뒤 `python3 tools/build.py`로 다시 만들어 함께 올린다.
GitHub Pages에서는 실시간 방이 연결되지 않는다. 연습, AI대전, 도전장은 된다.

## 구조

| 위치 | 내용 | 게임 추가할 때 |
|---|---|---|
| `index.html`, `core/` | 화면, 디자인, 언어, AI대전, 친선대전, 랭크 잠금 | 건드리지 않음 (고정) |
| `games/index.js` | 켜 둘 게임 목록 | id 한 줄 추가/삭제 |
| `games/<id>.js` | 게임 하나 = 파일 하나 | 여기만 작업 |
| `template/game.js` | 새 게임의 출발점 | |
| `tools/` | 생성, 검사, 빌드 스크립트 | |

## 방법 1: Claude에게 주문하기

아래 양식을 채워 보내면 된다. 새 대화라면 이 폴더(zip)를 함께 첨부한다.

```
게임 이름:
한 판 규칙:
조작: 마우스 / 키보드
점수: 무엇을 재는지, 낮을수록/높을수록 좋은지
끝나는 조건:
(선택) 참고할 게임, 원하는 느낌
```

## 방법 2: 직접 만들기 (PC, Python 필요)

```
python3 tools/new-game.py mygame    # games/mygame.js 생성 + 목록 등록
(games/mygame.js 수정)
python3 tools/check.py              # 검사
python3 tools/build.py              # dist/chalna.html 생성, 더블클릭해서 실행
```

`check.py`의 브라우저 검사는 playwright가 설치돼 있을 때만 돈다. 없으면 파일 검사만 한다.
`dist/chalna.html`에서는 실시간 방이 연결되지 않는다 (게시된 페이지 전용). 연습, AI대전, 도전장은 된다.

## 게임 파일 규칙

| 항목 | 뜻 |
|---|---|
| `id` | 파일 이름과 같게, 영어 소문자/숫자/_ |
| `better` | `"low"` 또는 `"high"` |
| `decimals` | 점수 소수 자릿수 (없으면 0) |
| `ai.easy/normal/hard` | `[평균 점수, 흔들림]` |
| `ai.duration(score)` | 시간 재는 게임: AI가 걸리는 ms (`ai.steps`와 함께 쓰면 `3 / 25` 표시) |
| `ai.tick(score)` | 단계형 게임: AI 옆에 보여 줄 글 |
| `text.ko/zh/ja/en` | 각각 `name`, `desc`, `unit` 필수. 게임 안 문구도 여기에 |
| `icon`, `css` | 선택 |
| `play(g)` | 게임 본체 |

점수는 0 이상의 숫자 하나여야 한다.

## 게임 도구 (`g`)

| 도구 | 하는 일 |
|---|---|
| `g.intro(시작함수)` | 시작 화면 |
| `g.show(요소...)` | 게임판 내용 바꾸기 |
| `g.el(태그, 속성, 자식...)`, `g.button(글, 함수)` | 화면 요소 만들기 |
| `g.press(요소, 함수)` | 마우스를 누르는 순간 반응 |
| `g.on(대상, 이벤트, 함수)` | 키보드 등 이벤트 (`g.on(window, "keydown", ...)`) |
| `g.later(함수, ms)`, `g.every(함수, ms)`, `g.frame(함수)` | 타이머. 나가면 자동 정리 |
| `g.cleanup(함수)` | 나갈 때 직접 정리할 것 |
| `g.random()`, `g.randomFor(n)`, `g.shuffle(배열, r)` | 대전 상대와 같은 문제를 내는 난수. `Math.random`은 쓰지 않기 |
| `g.t(키, 값)` | 현재 언어의 문구 |
| `g.status(글)` | 게임판 위 상태 글 |
| `g.progress(0~1)` | 내 진행 막대 |
| `g.clockStarted()` | 시간 재기 시작 알림 |
| `g.level(n, 0~1)` | n단계 도전 중 (`better:"high"` 게임) |
| `g.finish(점수)` | 끝 |
| `g.alive` | 아직 진행 중인지 |

공통 문구(`clickStart`, `correct`, `wrong`, `submit`, `answer`, `yours`, `seeScore`, `level`, `avg`)와
공통 모양(`.huge`, `.mid`, `.hint`, `.cell`, `.answer`, `.timebar`, `.btn`)은 그냥 써도 된다.

## 디자인이나 방식을 바꾸고 싶을 때

`core/`를 고친 뒤 `python3 tools/check.py --relock`으로 다시 고정한다.
