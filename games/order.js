/* 1부터 25: 순서대로 클릭. 점수 = 걸린 초 (낮을수록 좋음), 실수는 +0.5초 */
Arena.addGame({
  id: "order",
  better: "low",
  decimals: 2,
  ai: { easy:[42,3.5], normal:[29,2.5], hard:[20,1.5], duration: s => s*1000, steps: 25 },
  text: {
    ko:{name:"1부터 25", desc:"1부터 25까지 순서대로 눌러요. 실수는 +0.5초", unit:"초", nextNum:"다음 숫자 {n}", mistakes:"실수 {n} (+0.5초씩)"},
    zh:{name:"1到25", desc:"按顺序点击1到25。失误+0.5秒", unit:"秒", nextNum:"下一个数字 {n}", mistakes:"失误 {n}（每次+0.5秒）"},
    ja:{name:"1から25", desc:"1から25まで順に押す。ミスは+0.5秒", unit:"秒", nextNum:"次の数字 {n}", mistakes:"ミス {n}（1回+0.5秒）"},
    en:{name:"1 to 25", desc:"Click 1 through 25 in order. A mistake adds 0.5s", unit:"s", nextNum:"Next number {n}", mistakes:"Mistakes {n} (+0.5s each)"}
  },
  icon: '<text x="75" y="52" text-anchor="middle" font-size="38" font-weight="700" fill="currentColor">1→25</text>',
  css: `
.order{display:grid;grid-template-columns:repeat(5,76px);grid-auto-rows:76px;gap:8px}
.order .cell.done{opacity:.22}
@media (max-width:620px){.order{grid-template-columns:repeat(5,56px);grid-auto-rows:56px;gap:5px}}`,
  play(g){
    g.intro(() => {
      const nums = g.shuffle(Array.from({length:25}, (_, i) => i+1));
      let next = 1, bad = 0; const t0 = performance.now(); g.clockStarted();
      const elapsed = () => (performance.now() - t0)/1000 + bad*.5;
      const clock = g.el("div",{class:"mid num"});
      const tick = () => { if (next <= 25) clock.textContent = elapsed().toFixed(1) + g.t("unit") };
      const show = () => g.status(g.t("nextNum",{n:Math.min(next,25)}) + " · " + g.t("mistakes",{n:bad}));
      const grid = g.el("div",{class:"order"}, nums.map(v => {
        const c = g.el("button",{type:"button",class:"cell"}, v);
        g.press(c, () => {
          if (!g.alive || v < next) return;
          if (v !== next){ bad++; c.classList.add("bad"); g.later(() => c.classList.remove("bad"), 200); return show() }
          c.classList.add("done"); next++; g.progress((next-1)/25); show();
          if (next > 25){ const score = elapsed(); clock.textContent = score.toFixed(2) + g.t("unit"); g.later(() => g.finish(score), 600) }
        });
        return c;
      }));
      g.show(clock, grid); tick(); show(); g.every(tick, 100);
    });
  }
});
