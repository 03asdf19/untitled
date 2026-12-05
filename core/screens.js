"use strict";
/* [고정] 화면과 대전 방식 */
/* ---------- 화면 전환 ---------- */
const view = document.getElementById("view"), top_ = document.getElementById("top");
let screenCtx = makeCtx(), current = ["nick", {}];
function go(name, params={}){
  if (current[0] === "room" && name !== "room") leaveRoom();
  screenCtx.dispose(); screenCtx = makeCtx(); current = [name, params];
  document.documentElement.lang = state.lang;
  document.title = t("brand");
  drawTop(name); drawGate();
  view.replaceChildren();
  SCREENS[name](params);
  window.scrollTo(0,0);
}
function drawTop(name){
  top_.hidden = name === "nick";
  const inGame = name === "play" || name === "room";
  top_.replaceChildren(
    h("button",{type:"button",class:"brand",disabled:inGame,onclick:() => go("mode")}, h("span",{class:"mark"}), t("brand")),
    h("div",{class:"row"}, h("span",{class:"chip"}, state.nick), (inGame || name === "lang") ? null : btn(t("changeLang") + " · " + LANGS[state.lang], () => go("lang"), "ghost"))
  );
}
function drawGate(){
  document.getElementById("gate").replaceChildren(h("span",{class:"mark"}), h("h2",{}, t("pcTitle")), h("p",{class:"muted"}, t("pcDesc")), btn(t("pcAnyway"), () => document.body.classList.add("gate-ok")));
}
const page = (...kids) => view.append(h("div",{class:"stack"}, kids));
const back = to => btn(t("back"), () => go(to), "ghost back");

/* 한 라운드 플레이 */
function playRound({id, seed, label, quitTo, side, onReport, onDone}){
  const hud = h("div",{class:"hud","aria-live":"polite"}), stage = h("div",{class:"arena"});
  page(h("div",{class:"playhead"}, h("div",{}, label ? h("div",{class:"muted"}, label) : null, h("h2",{}, gname(id))), btn(t("quit"), () => go(quitTo), "ghost")), side || null, hud, stage);
  runGame(id, {stage, hud, ctx:screenCtx, seed, report: r => onReport && onReport(r), finish:onDone});
}
function lane(name, mine){
  const bar = h("i"), st = h("span",{class:"state"});
  const el = h("div",{class:"lane" + (mine ? " me" : "")}, h("span",{class:"who"}, name), h("div",{class:"track"}, bar), st);
  return {el, set(f, text){ bar.style.width = Math.round(Math.max(0, Math.min(1, f || 0))*100) + "%"; st.textContent = text || "" }};
}
function scoreTable(games, players){
  const head = h("tr",{}, h("th",{}, t("rankCol")), games.map(g => h("th",{}, gname(g))), h("th",{}, t("pts")));
  const rows = players.map(p => h("tr",{class:p.me ? "me" : ""}, h("td",{}, p.name),
    games.map((g,i) => h("td",{class: p.scores[i] != null && players.every(o => o === p || compare(g, p.scores[i], o.scores[i]) > 0) ? "win" : ""}, fmt(g, p.scores[i]))),
    h("td",{class:"num"}, p.pts)));
  return h("div",{class:"panel tablewrap"}, h("table",{}, h("thead",{}, head), h("tbody",{}, rows)));
}
/* 라운드마다 이긴 상대 수만큼 점수, 비기면 0.5 */
function rank(games, players){
  players.forEach(p => p.pts = games.reduce((sum,g,i) => sum + players.reduce((s,o) => {
    if (o === p || (p.scores[i] == null && o.scores[i] == null)) return s;
    const c = compare(g, p.scores[i], o.scores[i]); return s + (c > 0 ? 1 : c === 0 ? .5 : 0) }, 0), 0));
  return [...players].sort((a,b) => b.pts - a.pts);
}
function verdict(c, win="mWin", lose="mLose", draw="mDraw"){ return h("div",{class:"verdict " + (c > 0 ? "w" : c < 0 ? "l" : "d")}, t(c > 0 ? win : c < 0 ? lose : draw)) }
const defaultChoice = () => IDS.length >= 3 ? "random" : IDS[0];
function gameSelect(chosen, onPick){
  if (!IDS.length) return h("p",{class:"muted"}, t("noGames"));
  const wrap = h("div",{class:"row",role:"group","aria-label":t("pickGame")});
  [...(IDS.length >= 3 ? ["random"] : []), ...IDS].forEach(id => wrap.append(btn(id === "random" ? t("random3") : gname(id), e => { onPick(id); [...wrap.children].forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget))) }, "", {"aria-pressed": String(id === chosen)})));
  return wrap;
}
const pickGames = c => c === "random" ? shuffle([...IDS], Math.random).slice(0,3) : [c];

/* ---------- 화면들 ---------- */
const SCREENS = {
  nick(){
    const mine = h("span",{class:"a"}, state.nick || t("me"));
    const err = h("div",{class:"err",role:"alert"});
    const input = h("input",{class:"field",id:"nick",maxlength:"12",autocomplete:"off",placeholder:t("nickPh"),"aria-label":t("nickTitle"),value:state.nick,
      oninput:() => { mine.textContent = input.value.trim() || t("me"); err.textContent = "" }});
    view.append(h("div",{class:"hero"},
      h("span",{class:"mark"}), h("div",{}, h("h1",{}, t("brand")), h("p",{class:"muted"}, t("tagline"))),
      h("h2",{}, t("nickTitle")),
      h("form",{class:"nickform",onsubmit:e => { e.preventDefault(); const v = input.value.trim(); if ([...v].length < 2){ err.textContent = t("nickErr"); return input.focus() } state.nick = v; store.set("nick", v); go("lang") }},
        input, h("button",{type:"submit",class:"btn primary big"}, t("confirm"))),
      err,
      h("div",{class:"vsline","aria-hidden":"true"}, mine, h("i",{}, "VS"), h("span",{class:"b"}, "???"))
    ));
    input.focus({preventScroll:true});
  },
  lang(){
    const sample = {ko:"시작", zh:"开始", ja:"スタート", en:"Start"};
    view.append(h("div",{class:"hero"}, h("h1",{}, t("langTitle")),
      h("div",{class:"grid",style:"width:100%"}, Object.entries(LANGS).map(([k,v]) => h("button",{type:"button",class:"tile lang",lang:k,"aria-pressed":String(k === state.lang),onclick:() => { state.lang = k; store.set("lang", k); go("mode") }}, h("b",{}, v), h("span",{class:"muted"}, sample[k])))),
      btn(t("back"), () => go("nick"), "ghost")));
  },
  mode(){
    page(h("h1",{class:"center"}, t("modeTitle",{n:state.nick})),
      h("div",{class:"grid two"},
        h("button",{type:"button",class:"tile mode",id:"m-practice",onclick:() => go("practice")}, h("b",{}, t("practice")), h("span",{class:"sub"}, t("practiceDesc"))),
        h("button",{type:"button",class:"tile mode rivalside",id:"m-versus",onclick:() => go("versus")}, h("b",{}, t("versus")), h("span",{class:"sub"}, t("versusDesc")))));
  },
  practice(){
    page(back("mode"), h("h1",{}, t("practiceTitle")),
      !IDS.length ? h("div",{class:"panel muted"}, t("noGames")) : h("div",{class:"grid games"}, IDS.map(id => h("button",{type:"button",class:"tile",id:"p-"+id,onclick:() => go("play",{id})},
        glyph(id), h("h3",{}, gname(id)), h("span",{class:"sub"}, gdesc(id)),
        h("span",{class:"record"}, t("best"), h("b",{class:"num"}, state.best[id] == null ? t("none") : fmt(id, state.best[id])))))));
  },
  play({id}){
    playRound({id, seed:newSeed(), label:t("practice"), quitTo:"practice", onDone:score => {
      const old = state.best[id], better = old == null || compare(id, score, old) > 0;
      if (better){ state.best[id] = score; store.set("best", state.best) }
      view.replaceChildren();
      const again = btn(t("retry"), () => go("play",{id}), "primary big");
      page(h("div",{class:"panel stack center"}, h("h2",{}, gname(id)), h("div",{class:"score-xl",id:"score"}, fmt(id, score)),
        better && old != null ? h("div",{class:"mid"}, t("newBest")) : h("div",{class:"muted"}, t("best") + " " + fmt(id, state.best[id])),
        h("div",{class:"row center"}, again, btn(t("toList"), () => go("practice"), "big"))));
      again.focus({preventScroll:true});
    }});
  },
  versus(){
    const tile = (id, title, desc, locked) => h("button",{type:"button",class:"tile" + (locked ? " locked" : ""),id:"v-"+id,onclick:() => go(id)},
      h("h2",{}, title), h("span",{class:"sub"}, desc), locked ? h("span",{class:"badge"}, "🔒 " + t("locked")) : h("span",{class:"badge"}, t("start") + " →"));
    page(back("mode"), h("h1",{}, t("versus")), h("div",{class:"grid"}, tile("ai", t("ai"), t("aiDesc")), tile("friend", t("friend"), t("friendDesc")), tile("ranked", t("ranked"), t("rankedDesc"), true)));
  },
  ranked(){
    const note = h("p",{role:"status",class:"muted"});
    page(back("versus"), h("div",{class:"panel stack center"}, h("h1",{}, t("ranked")), h("p",{}, "🔒 " + t("locked")),
      btn(t("login"), () => note.textContent = t("loginSoon"), "primary big", {id:"login"}), note,
      h("div",{class:"muted"}, t("tiersPlan")), h("div",{class:"tiers"}, t("tiers").split(",").map(x => h("span",{class:"badge"}, x)))));
  },
  ai(){
    let diff = store.get("diff","normal"), choice = defaultChoice(); if (!["easy","normal","hard"].includes(diff)) diff = "normal";
    const dwrap = h("div",{class:"row",role:"group","aria-label":t("difficulty")});
    ["easy","normal","hard"].forEach(d => dwrap.append(btn(t(d), e => { diff = d; store.set("diff", d); [...dwrap.children].forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget))) }, "", {"aria-pressed":String(d === diff)})));
    page(back("versus"), h("h1",{}, t("ai")), h("div",{class:"panel stack"}, h("h3",{}, t("difficulty")), dwrap, h("h3",{}, t("pickGame")), gameSelect(choice, v => choice = v),
      btn(t("startMatch"), () => { const games = pickGames(choice); go("aiRound",{diff, choice, games, seed:newSeed(), mine:[], theirs:[]}) }, "primary big back", {id:"ai-start", disabled:!IDS.length})));
  },
  aiRound(m){
    const i = m.mine.length, id = m.games[i], ai = aiScore(id, m.diff), aiName = t("aiName",{d:t(m.diff)});
    const mineL = lane(state.nick, true), aiL = lane(aiName, false), ctx = screenCtx;
    mineL.set(0, ""); aiL.set(0, t("aiWait"));
    const how = GAMES[id].ai; let running = false, first = null;
    function onReport(r){
      mineL.set(r.frac, "");
      if (how.duration){            /* 시간 재는 게임: AI 막대가 실시간으로 달린다 */
        if (!r.started || running) return;
        running = true; const total = Math.max(1, how.duration(ai)), t0 = performance.now();
        const tick = () => { const f = Math.min(1,(performance.now()-t0)/total); aiL.set(f, f >= 1 ? t("aiDone",{s:fmt(id,ai)}) : how.steps ? Math.floor(f*how.steps) + " / " + how.steps : Math.floor(f*100) + "%") };
        tick(); ctx.every(tick, 80);
      } else if (r.level != null){  /* 단계 올리는 게임: AI가 자기 기록까지 따라온다 */
        if (first == null) first = r.level;
        aiL.set((Math.min(r.level, ai) - first)/10, r.level > ai ? t("aiOut",{s:fmt(id,ai)}) : t("aiTrying"));
      } else if (r.frac > 0){       /* 그 밖: 내 진행에 맞춰 함께 간다 */
        aiL.set(r.frac, r.frac >= 1 ? t("aiDone",{s:fmt(id,ai)}) : how.tick ? how.tick(ai) : t("aiTrying"));
      }
    }
    playRound({id, seed:roundSeed(m.seed,i), label:t("ai") + (m.games.length > 1 ? " · " + t("round",{i:i+1,n:m.games.length}) : ""), quitTo:"versus",
      side:h("div",{class:"lanes"}, mineL.el, aiL.el), onReport,
      onDone:score => go("aiResult", {...m, mine:[...m.mine, score], theirs:[...m.theirs, ai]})});
  },
  aiResult(m){
    const i = m.mine.length - 1, id = m.games[i];
    const res = m.mine.map((s,k) => compare(m.games[k], s, m.theirs[k]));
    const w = res.filter(x => x > 0).length, l = res.filter(x => x < 0).length;
    const over = m.mine.length === m.games.length || w === 2 || l === 2;
    const played = m.games.slice(0, m.mine.length), aiName = t("aiName",{d:t(m.diff)});
    const players = [{name:state.nick, scores:m.mine, me:true}, {name:aiName, scores:m.theirs}]; rank(played, players);
    const main = over ? btn(t("rematch"), () => { go("aiRound",{diff:m.diff, choice:m.choice, games:pickGames(m.choice), seed:newSeed(), mine:[], theirs:[]}) }, "primary big")
                      : btn(t("next"), () => go("aiRound", m), "primary big", {id:"next"});
    page(over ? h("div",{class:"center muted"}, t("result")) : h("div",{class:"center muted"}, t("round",{i:i+1,n:m.games.length}) + " · " + gname(id)),
      over ? verdict(w - l) : verdict(res[i], "rWin", "rLose", "rDraw"),
      h("div",{class:"score-xl center"}, `${w} : ${l}`),
      scoreTable(played, players),
      h("div",{class:"row center"}, main, btn(t("toVersus"), () => go("versus"), "big")));
    main.focus({preventScroll:true});
  },
  friend(){
    let choice = defaultChoice();
    const status = h("p",{class:"muted",role:"status"}, t("checking"));
    const codeIn = h("input",{class:"field",id:"roomcode",maxlength:"5",autocomplete:"off",placeholder:t("roomPh"),"aria-label":t("roomPh"),style:"width:200px;text-transform:uppercase"});
    const create = btn(t("createRoom"), () => enter(newRoomCode(), true), "primary", {disabled:true,id:"create"});
    const join = h("button",{type:"submit",class:"btn",disabled:true,id:"join"}, t("joinRoom"));
    const ctx = screenCtx;
    let busy = false;
    async function enter(code, host){
      if (busy) return; busy = true; create.disabled = join.disabled = true; status.textContent = t("checking");
      try{ await enterRoom(code, host, ctx) }
      catch(e){ if (!ctx.dead){ status.textContent = t("joinFail"); create.disabled = join.disabled = false } }
      busy = false;
    }
    const paste = h("textarea",{class:"field",id:"paste",placeholder:t("pastePh"),"aria-label":t("pasteTitle")});
    const perr = h("div",{class:"err",role:"alert"});
    page(back("versus"), h("h1",{}, t("friend")),
      h("section",{class:"panel stack"}, h("h2",{}, t("live")), h("p",{class:"muted"}, t("liveDesc")),
        h("div",{class:"row"}, create, h("form",{class:"row",onsubmit:e => { e.preventDefault(); const c = codeIn.value.trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(c)) return status.textContent = t("badRoom"); enter(c, false) }}, codeIn, join)), status),
      h("section",{class:"panel stack"}, h("h2",{}, t("ch")), h("p",{class:"muted"}, t("chDesc")),
        gameSelect(choice, v => choice = v),
        btn(t("make"), () => go("chRound",{games:pickGames(choice), seed:newSeed(), mine:[], from:null}), "primary back", {id:"make", disabled:!IDS.length}),
        h("h3",{}, t("pasteTitle")), paste, perr,
        btn(t("accept"), () => { const c = decodeChallenge(paste.value); if (!c) return perr.textContent = t("badCode"); go("chIntro", c) }, "back", {id:"accept"})));
    getRoom().then(room => { if (ctx.dead) return; if (room){ create.disabled = join.disabled = false; status.textContent = "" } else status.textContent = t("liveNo") });
  },
  chIntro(c){
    page(back("friend"), h("div",{class:"panel stack center"}, h("h1",{}, t("from",{n:c.from.name})), h("div",{class:"tiers"}, c.games.map(g => h("span",{class:"badge"}, gname(g)))),
      btn(t("beginCh"), () => go("chRound",{...c, mine:[]}), "primary big", {id:"begin"})));
  },
  chRound(c){
    const i = c.mine.length, id = c.games[i];
    playRound({id, seed:roundSeed(c.seed,i), label:t("ch") + (c.games.length > 1 ? " · " + t("round",{i:i+1,n:c.games.length}) : ""), quitTo:"friend",
      onDone:score => { const mine = [...c.mine, score]; go(mine.length < c.games.length ? "chBetween" : "chResult", {...c, mine}) }});
  },
  chBetween(c){
    const i = c.mine.length - 1, next = btn(t("next"), () => go("chRound", c), "primary big", {id:"next"});
    page(h("div",{class:"panel stack center"}, h("h2",{}, gname(c.games[i])), h("div",{class:"score-xl"}, fmt(c.games[i], c.mine[i])), next, btn(t("quit"), () => go("friend"), "ghost")));
    next.focus({preventScroll:true});
  },
  chResult(c){
    const code = encodeChallenge({games:c.games, seed:c.seed, name:state.nick, scores:c.mine});
    const field = h("textarea",{class:"field",id:"mycode",readonly:true,"aria-label":t("myCode")}); field.value = code;
    const copy = btn(t("copy"), () => copyText(code, copy, field), "primary back");
    const players = [{name:state.nick, scores:c.mine, me:true}]; if (c.from) players.push({name:c.from.name, scores:c.from.scores});
    const sorted = rank(c.games, players);
    page(c.from ? verdict(players[0].pts - players[1].pts) : h("h1",{class:"center"}, t("result")),
      scoreTable(c.games, sorted),
      h("div",{class:"panel stack"}, h("h2",{}, t("myCode")), h("p",{class:"muted"}, c.from ? t("replyIt") : t("sendIt")), field, copy),
      h("div",{class:"row center"}, btn(t("toVersus"), () => go("versus"), "big")));
  },
  room(){ drawRoom() }
};

