/* 순서 기억: 켜진 칸을 같은 순서로 클릭. 점수 = 성공한 최대 길이 (높을수록 좋음) */
Arena.addGame({
  id: "sequence",
  better: "high",
  ai: { easy:[5,1], normal:[8,1.2], hard:[12,1.4] },
  text: {
    ko:{name:"순서 기억", desc:"켜진 칸을 같은 순서로 눌러요", unit:"칸", watch:"잘 보세요", yourTurn:"같은 순서로 누르세요"},
    zh:{name:"顺序记忆", desc:"按相同顺序点击亮起的格子", unit:"格", watch:"看仔细", yourTurn:"按相同顺序点击"},
    ja:{name:"順番記憶", desc:"光ったマスを同じ順に押す", unit:"マス", watch:"よく見てください", yourTurn:"同じ順番で押してください"},
    en:{name:"Sequence Memory", desc:"Repeat the tiles in the order they lit up", unit:" tiles", watch:"Watch closely", yourTurn:"Repeat the order"}
  },
  icon: [0,1,2,3,4,5,6,7,8].map(i => `<rect x="${39+(i%3)*25}" y="${2+Math.floor(i/3)*25}" width="21" height="21" rx="4" fill="${[0,4,5].includes(i) ? "#7d9bff" : "#2c3763"}"/>`).join(""),
  css: `
.tiles{display:grid;grid-template-columns:repeat(3,110px);gap:12px}
.tiles .cell{height:110px}
@media (max-width:620px){.tiles{grid-template-columns:repeat(3,minmax(0,90px))} .tiles .cell{height:90px;width:90px}}`,
  play(g){
    const seq = [];
    while (seq.length < 25){ const x = Math.floor(g.random()*9); if (x !== seq[seq.length-1]) seq.push(x) }
    let len = 3, pos = 0, open = false;
    const msg = g.el("div",{class:"mid"});
    const cells = Array.from({length:9}, (_, i) => { const c = g.el("button",{type:"button",class:"cell","aria-label":String(i+1)}); g.press(c, () => tap(i)); return c });
    function flash(c, cls, ms){ c.classList.add(cls); g.later(() => c.classList.remove(cls), ms) }
    function round(){
      open = false; pos = 0; msg.textContent = g.t("watch");
      g.status(g.t("level",{n:len})); g.level(len, Math.min(1, (len-3)/10));
      for (let i = 0; i < len; i++) g.later(() => flash(cells[seq[i]], "lit", 380), 600 + i*560);
      g.later(() => { open = true; msg.textContent = g.t("yourTurn") }, 600 + len*560);
    }
    function tap(i){
      if (!open || !g.alive) return;
      if (i !== seq[pos]){
        open = false; flash(cells[i], "bad", 1200); flash(cells[seq[pos]], "good", 1200); msg.textContent = g.t("wrong");
        const score = len > 3 ? len-1 : 0;
        return g.later(() => g.finish(score), 1300);
      }
      flash(cells[i], "lit", 160); pos++;
      if (pos < len) return;
      open = false; msg.textContent = g.t("correct");
      if (len >= 25) return g.later(() => g.finish(25), 700);
      len++; g.later(round, 700);
    }
    g.intro(() => { g.show(msg, g.el("div",{class:"tiles"}, cells)); round() });
  }
});
