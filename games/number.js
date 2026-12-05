/* 숫자 기억: 잠깐 보인 숫자를 입력. 점수 = 맞힌 최대 자릿수 (높을수록 좋음) */
Arena.addGame({
  id: "number",
  better: "high",
  ai: { easy:[5.5,.8], normal:[8,.9], hard:[11,1] },
  text: {
    ko:{name:"숫자 기억", desc:"잠깐 보인 숫자를 그대로 입력해요", unit:"자리", remember:"숫자를 기억하세요", whatNum:"무슨 숫자였나요?"},
    zh:{name:"数字记忆", desc:"输入刚刚闪过的数字", unit:"位", remember:"记住这串数字", whatNum:"刚才是什么数字？"},
    ja:{name:"数字記憶", desc:"一瞬表示された数字を入力する", unit:"桁", remember:"数字を覚えてください", whatNum:"何の数字でしたか？"},
    en:{name:"Number Memory", desc:"Type the number you just saw", unit:" digits", remember:"Remember the number", whatNum:"What was the number?"}
  },
  icon: '<text x="75" y="52" text-anchor="middle" font-size="40" font-weight="700" letter-spacing="6" fill="currentColor">7392</text>',
  play(g){
    function level(n){
      const r = g.randomFor(n); let num = "";
      for (let i = 0; i < n; i++) num += Math.floor(r()*10);
      const ms = 900 + n*450;
      g.status(g.t("level",{n})); g.level(n, Math.min(1, (n-3)/10));
      const bar = g.el("i"); bar.style.animationDuration = ms + "ms";
      g.show(g.el("div",{class:"hint"}, g.t("remember")), g.el("div",{class:"huge"}, num), g.el("div",{class:"timebar"}, bar));
      g.later(() => ask(n, num), ms);
    }
    function ask(n, num){
      const input = g.el("input",{class:"answer",id:"answer",inputmode:"numeric",autocomplete:"off",maxlength:"24","aria-label":g.t("whatNum"),onpaste:e => e.preventDefault()});
      const form = g.el("form",{class:"stack center"}, g.el("div",{class:"mid"}, g.t("whatNum")), input, g.el("button",{type:"submit",class:"btn big"}, g.t("submit")));
      g.on(form, "submit", e => {
        e.preventDefault();
        const got = input.value.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0)-65248)).replace(/\D/g, "");
        if (!got) return input.focus();
        if (got === num){
          g.show(g.el("div",{class:"huge"}, "○"), g.el("div",{class:"mid"}, g.t("correct")));
          g.later(() => n >= 20 ? g.finish(20) : level(n+1), 700);
        } else {
          const b = g.button(g.t("seeScore"), () => g.finish(n > 3 ? n-1 : 0));
          g.show(g.el("div",{class:"mid"}, g.t("wrong")), g.el("div",{class:"hint"}, g.t("answer")), g.el("div",{class:"mid num"}, num), g.el("div",{class:"hint"}, g.t("yours")), g.el("div",{class:"mid num"}, got), b);
          b.focus({preventScroll:true});
        }
      });
      g.show(form); input.focus({preventScroll:true});
    }
    g.intro(() => level(3));
  }
});
