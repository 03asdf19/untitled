/* 침팬지 테스트: 1을 누르면 숫자가 가려진다. 점수 = 성공한 최대 개수 (높을수록 좋음) */
Arena.addGame({
  id: "chimp",
  better: "high",
  ai: { easy:[6,.8], normal:[8.6,1], hard:[12,1.1] },
  text: {
    ko:{name:"침팬지 테스트", desc:"1을 누르면 숫자가 가려져요. 순서대로 클릭", unit:"개", hint:"1부터 순서대로 누르세요"},
    zh:{name:"黑猩猩测试", desc:"点击1后数字会隐藏，按顺序点完", unit:"个", hint:"从1开始按顺序点击"},
    ja:{name:"チンパンジーテスト", desc:"1を押すと数字が隠れる。順番にクリック", unit:"個", hint:"1から順に押してください"},
    en:{name:"Chimp Test", desc:"Numbers hide after you click 1. Finish in order", unit:" numbers", hint:"Click in order, starting from 1"}
  },
  icon: [[18,10,"1"],[62,40,""],[104,6,""]].map(([x,y,n]) => `<rect x="${x}" y="${y}" width="30" height="30" rx="5" fill="${n ? "#2c3763" : "#eef1ff"}"/>${n ? `<text x="${x+15}" y="${y+22}" text-anchor="middle" font-size="19" font-weight="700" fill="#eef1ff">${n}</text>` : ""}`).join(""),
  css: `
.chimp{display:grid;grid-template-columns:repeat(8,minmax(0,72px));grid-auto-rows:72px;gap:10px;width:100%;justify-content:center}
.chimp .cell.empty{visibility:hidden}
.chimp .cell.masked{background:var(--arena-ink);color:transparent}
@media (max-width:620px){.chimp{grid-template-columns:repeat(8,minmax(0,1fr));grid-auto-rows:48px;gap:4px}}`,
  play(g){
    function level(n){
      const spots = g.shuffle([...Array(40).keys()], g.randomFor(n)).slice(0, n);
      let next = 1, over = false; const cells = [];
      g.status(g.t("level",{n})); g.level(n, Math.min(1, (n-4)/10));
      for (let i = 0; i < 40; i++){
        const v = spots.indexOf(i) + 1;
        const c = g.el("button",{type:"button",class:"cell" + (v ? "" : " empty"),tabindex: v ? null : "-1"}, v || "");
        if (v) g.press(c, () => {
          if (over || !g.alive) return;
          if (v !== next){
            over = true; cells.forEach(x => x.el.classList.remove("masked")); c.classList.add("bad");
            const score = n > 4 ? n-1 : 0;
            return g.later(() => g.finish(score), 1500);
          }
          if (v === 1) cells.forEach(x => { if (x.v !== 1) x.el.classList.add("masked") });
          c.classList.add("empty"); next++;
          if (next > n){ over = true; g.later(() => n >= 20 ? g.finish(20) : level(n+1), 600) }
        });
        cells.push({el:c, v});
      }
      g.show(g.el("div",{class:"hint"}, g.t("hint")), g.el("div",{class:"chimp"}, cells.map(x => x.el)));
    }
    g.intro(() => level(4));
  }
});
