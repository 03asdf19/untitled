/* 새 게임 템플릿. 이대로도 돌아간다: 버튼을 10번 최대한 빨리 누르기.
   고칠 곳은 이 파일 하나뿐이다. 화면, 대전, 기록 저장은 core/가 알아서 한다. */
Arena.addGame({
  id: "__ID__",              // 파일 이름과 같아야 한다
  better: "low",             // "low": 낮을수록 좋음(시간) / "high": 높을수록 좋음(개수)
  decimals: 2,               // 점수의 소수 자릿수

  ai: {
    easy:   [3.0, 0.3],      // [AI 평균 점수, 들쭉날쭉한 정도]
    normal: [2.0, 0.2],
    hard:   [1.4, 0.1],
    duration: score => score * 1000,  // 시간 재는 게임만: AI가 이 점수를 내는 데 걸리는 ms
    steps: 10                          // 시간 재는 게임만: AI 막대 옆에 "3 / 10"처럼 표시
  },

  text: {                    // 4개 언어 모두 name, desc, unit이 필요하다
    ko:{name:"__ID__", desc:"버튼을 10번 최대한 빨리 눌러요", unit:"초", tap:"누르기", count:"{n} / 10"},
    zh:{name:"__ID__", desc:"尽快按按钮10次", unit:"秒", tap:"按", count:"{n} / 10"},
    ja:{name:"__ID__", desc:"ボタンをできるだけ速く10回押す", unit:"秒", tap:"押す", count:"{n} / 10"},
    en:{name:"__ID__", desc:"Press the button 10 times as fast as you can", unit:"s", tap:"Press", count:"{n} / 10"}
  },

  icon: '<circle cx="75" cy="38" r="26" fill="#7d9bff"/>',  // viewBox 0 0 150 76 안의 SVG (없어도 됨)
  css: "",                   // 이 게임에만 쓰는 스타일 (클래스 이름 앞에 게임 id를 붙이면 안 겹친다)

  play(g){
    g.intro(() => {                       // 시작 화면. 누르면 안쪽이 실행된다
      let n = 0;
      const t0 = performance.now();
      g.clockStarted();                   // 시간 재기 시작 (AI 막대도 같이 출발)
      const b = g.el("button", {type:"button", class:"btn big"}, g.t("tap"));
      g.press(b, () => {
        if (!g.alive) return;
        n++;
        g.status(g.t("count", {n}));      // 게임판 위의 상태 글
        g.progress(n / 10);               // 내 진행 막대 (0~1)
        if (n === 10) g.finish((performance.now() - t0) / 1000);  // 점수를 넘기면 끝
      });
      g.status(g.t("count", {n}));
      g.show(b);                          // 어두운 게임판에 올리기
    });
  }
});
