/* 반응속도: 초록색이 되면 클릭, 5번 평균 ms (낮을수록 좋음) */
Arena.addGame({
  id: "reaction",
  better: "low",
  ai: { easy:[375,30], normal:[292,20], hard:[232,12], tick: s => Math.round(s + (Math.random()-.5)*50) + "ms" },
  text: {
    ko:{name:"반응속도", desc:"화면이 초록색이 되면 바로 클릭. 5번 평균", unit:"ms", waitGreen:"초록색이 되면 클릭", clickNow:"지금!", tooSoon:"너무 빨랐어요. 클릭해서 다시", trial:"클릭해서 계속"},
    zh:{name:"反应速度", desc:"屏幕变绿立刻点击。取5次平均", unit:"ms", waitGreen:"变绿后点击", clickNow:"就是现在！", tooSoon:"太早了。点击重试", trial:"点击继续"},
    ja:{name:"反応速度", desc:"画面が緑になったらすぐクリック。5回の平均", unit:"ms", waitGreen:"緑になったらクリック", clickNow:"今！", tooSoon:"早すぎます。クリックしてやり直し", trial:"クリックして次へ"},
    en:{name:"Reaction Time", desc:"Click the moment it turns green. Average of 5", unit:"ms", waitGreen:"Click when it turns green", clickNow:"Now!", tooSoon:"Too soon. Click to retry", trial:"Click to continue"}
  },
  icon: '<rect x="15" y="14" width="56" height="48" rx="6" fill="#b92c45"/><rect x="79" y="14" width="56" height="48" rx="6" fill="#10874f"/>',
  css: `
.pad{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border:0;width:100%;color:#fff;background:var(--arena)}
.pad.wait{background:var(--stop)} .pad.go{background:var(--go)} .pad.early{background:var(--arena2)}`,
  play(g){
    const times = []; let mode = "idle", t0 = 0, token = 0;
    const pad = g.el("button",{type:"button",class:"pad"});
    const paint = (cls, big, small) => { pad.className = "pad " + cls; pad.replaceChildren(g.el("span",{class:"huge"}, big), small ? g.el("span",{}, small) : "") };
    const show = () => g.status(`${times.length} / 5` + (times.length ? " · " + times.map(x => x+"ms").join("  ") : ""));
    function wait(){
      mode = "wait"; paint("wait", "···", g.t("waitGreen"));
      const mine = ++token;
      g.later(() => g.frame(() => { if (mine !== token || mode !== "wait") return; mode = "go"; paint("go", g.t("clickNow")); t0 = performance.now() }), 1300 + g.random()*2400);
    }
    function hit(){
      if (!g.alive) return;
      if (mode === "idle" || mode === "shown" || mode === "early") return wait();
      const ms = Math.round(performance.now() - t0);
      if (mode === "wait" || ms < 100){ token++; mode = "early"; return paint("early", "!", g.t("tooSoon")) }
      if (mode !== "go") return;
      times.push(ms); show(); g.progress(times.length/5);
      if (times.length === 5){
        mode = "end";
        const avg = Math.round(times.reduce((a,b) => a+b) / 5);
        paint("", avg + "ms", g.t("avg")); g.later(() => g.finish(avg), 900);
      } else { mode = "shown"; paint("", ms + "ms", g.t("trial")) }
    }
    g.press(pad, hit);
    g.on(pad, "keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat){ e.preventDefault(); hit() } });
    paint("", g.t("clickStart"), g.t("desc")); g.show(pad); show(); pad.focus({preventScroll:true});
  }
});
