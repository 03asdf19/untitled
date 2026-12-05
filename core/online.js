"use strict";
/* [고정] 친선대전: 도전장 코드와 실시간 방 */
/* ---------- 도전장 코드 ---------- */
function encodeChallenge(c){
  const bytes = new TextEncoder().encode(JSON.stringify([1, c.games, c.seed, c.name, c.scores]));
  return "CHALNA." + btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
const validGames = g => Array.isArray(g) && g.length >= 1 && g.length <= 3 && g.every(x => IDS.includes(x));
function decodeChallenge(text){
  try{
    const m = String(text).replace(/\s+/g,"").match(/CHALNA\.([A-Za-z0-9_-]+)/); if (!m) return null;
    const bin = atob(m[1].replace(/-/g,"+").replace(/_/g,"/"));
    const [v, games, seed, name, scores] = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    if (v !== 1 || !validGames(games) || !Number.isInteger(seed) || typeof name !== "string" || !Array.isArray(scores) || scores.length !== games.length || !scores.every(validScore)) return null;
    return {games, seed, from:{name:name.slice(0,12), scores}};
  }catch(e){ return null }
}

/* ---------- 실시간 방 ---------- */
let roomPromise = null, R = null;
function getRoom(){
  if (!roomPromise) roomPromise = (window.claude && window.claude.use ? window.claude.use("room") : Promise.resolve(null)).then(x => x || null, () => null);
  return roomPromise;
}
function newRoomCode(){ const a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; return Array.from({length:5}, () => a[Math.floor(Math.random()*a.length)]).join("") }
async function enterRoom(code, host, ctx){
  const room = await getRoom(); if (!room) throw new Error("no room");
  const handle = await room.join("chalna-" + code.toLowerCase());
  if (ctx.dead){ handle.leave().catch(() => {}); return }
  const me = {n:state.nick, h:host, t:Date.now(), m:null, p:null};
  R = {code, host, handle, me, peers:[], sub:"lobby", match:null, seen:null, scores:[], choice:defaultChoice(), since:Date.now(), error:false, off:null};
  const mine = R;
  go("room");
  mine.off = handle.onPeers(ch => { if (R !== mine) return; mine.peers = ch.peers; roomChanged() }, () => { if (R !== mine) return; mine.error = true; mine.sub = "lobby"; redrawRoom() });
  handle.presence(me).catch(() => {});
}
function leaveRoom(){
  if (!R) return; const x = R; R = null;
  try{ x.off && x.off() }catch(e){}
  x.handle.leave().catch(() => {});
}
function setMe(patch){ Object.assign(R.me, patch); R.handle.presence(patch).catch(() => {}) }
/* 다른 사람이 보낸 값은 믿지 않고 모양을 확인 */
function people(){
  const list = R.peers.map(p => { const x = p.presence || {}; return {peer:p.peer, me:!!p.sameTab, name: p.sameTab ? R.me.n : (typeof x.n === "string" && x.n ? x.n.slice(0,12) : "?"), host:x.h === true, t:Number(x.t) || 0, m:x.m, p:x.p} });
  const self = list.find(p => p.me); if (self) Object.assign(self, {host:R.me.h, t:R.me.t, m:R.me.m, p:R.me.p});
  return list.filter(p => p.t).sort((a,b) => a.t - b.t);
}
const hostOf = list => list.find(p => p.host);
function readMatch(m){ return m && typeof m.id === "string" && validGames(m.g) && Number.isInteger(m.s) && Array.isArray(m.who) ? m : null }
function progressOf(p, match){
  const x = p && p.p;
  if (!x || x.m !== match.id || !Array.isArray(x.r)) return {scores:[], f:0};
  return {scores:x.r.slice(0, match.g.length).map(s => validScore(s) ? s : null), f:Number(x.f) || 0};
}
function matchRunning(match){
  if (!match) return false;
  return people().some(p => match.who.includes(p.peer) && progressOf(p, match).scores.length < match.g.length);
}
function roomChanged(){
  const host = hostOf(people()), m = host && readMatch(host.m), self = people().find(p => p.me);
  if (m && self && m.id !== R.seen && m.who.includes(self.peer) && R.sub !== "play"){
    R.seen = m.id; R.match = m; R.scores = []; R.sub = "play"; setMe({p:{m:m.id, r:[], f:0}}); return redrawRoom();
  }
  if (R.sub === "play") R.updateLanes && R.updateLanes();
  else redrawRoom();
}
function redrawRoom(){
  const active = document.activeElement && document.activeElement.id;
  screenCtx.dispose(); screenCtx = makeCtx(); view.replaceChildren(); drawRoom();
  if (active){ const el = document.getElementById(active); el && el.focus({preventScroll:true}) }
}
function drawRoom(){
  if (!R) return go("friend");
  R.updateLanes = null;
  if (R.sub === "play") return roomPlay();
  if (R.sub === "result") return roomResult();
  const list = people(), host = hostOf(list), m = host && readMatch(host.m), running = matchRunning(m);
  const copy = btn(t("copy"), () => copyText(R.code, copy), "");
  let note = "", action = null;
  if (R.error) note = t("roomErr");
  else if (R.host){
    note = running ? t("busyHost") : list.length < 2 ? t("need2") : "";
    action = h("div",{class:"stack"}, gameSelect(R.choice, v => R.choice = v),
      btn(t("startMatch"), () => { setMe({m:{id:newSeed().toString(36), g:pickGames(R.choice), s:newSeed(), who:people().map(p => p.peer).slice(0,24)}}); roomChanged() }, "primary big back", {disabled:running || list.length < 2 || !IDS.length, id:"room-start"}));
  } else if (!host){
    if (Date.now() - R.since < 3000){ note = t("checking"); screenCtx.later(redrawRoom, 3100 - (Date.now() - R.since)) } else note = t("noHost");
  } else note = running ? t("busy") : t("waitHost");
  page(btn(t("back"), () => go("friend"), "ghost back"),
    h("div",{class:"panel stack center"}, h("div",{class:"muted"}, t("roomCode")), h("div",{class:"row center"}, h("span",{class:"code",id:"code"}, R.code), copy)),
    h("div",{class:"panel stack"}, h("h2",{}, t("players") + " " + list.length), h("div",{class:"row"}, list.map(p => h("span",{class:"chip"}, p.name + (p.me ? " (" + t("me") + ")" : "") + (p.host ? " · " + t("host") : "")))), action, h("p",{class:"muted",role:"status"}, note)));
}
function roomPlay(){
  const match = R.match, i = R.scores.length, id = match.g[i], mine = R;
  const lanes = h("div",{class:"lanes"}), rows = new Map();
  R.updateLanes = () => {
    const list = people();
    match.who.forEach(peer => {
      const p = list.find(x => x.peer === peer);
      let row = rows.get(peer);
      if (!row){ if (!p) return; row = lane(p.name, p.me); rows.set(peer, row); lanes.append(row.el) }
      if (!p) return row.set(0, t("gone"));
      const pr = progressOf(p, match), n = pr.scores.length, full = n >= match.g.length;
      row.set(full ? 1 : pr.f, full ? t("finished") : t("round",{i:n+1, n:match.g.length}) + (n ? " · " + fmt(match.g[n-1], pr.scores[n-1]) : ""));
    });
  };
  let last = 0;
  playRound({id, seed:roundSeed(match.s,i), label:t("friend") + " · " + t("round",{i:i+1,n:match.g.length}), quitTo:"friend", side:lanes,
    onReport:r => { const now = performance.now(); if (now - last < 120 && r.frac < 1) return; last = now; setMe({p:{m:match.id, r:mine.scores, f:r.frac || 0}}); mine.updateLanes && mine.updateLanes() },
    onDone:score => { mine.scores = [...mine.scores, score]; setMe({p:{m:match.id, r:mine.scores, f:0}}); mine.sub = "result"; redrawRoom() }});
  R.updateLanes();
}
function roomResult(){
  const match = R.match, n = match.g.length, list = people(), done = R.scores.length >= n;
  const players = match.who.map(peer => { const p = list.find(x => x.peer === peer); if (!p) return null; return {name:p.name, me:p.me, scores:p.me ? R.scores : progressOf(p, match).scores} }).filter(Boolean);
  const waiting = players.some(p => p.scores.length < n);
  const sorted = rank(match.g, players), self = players.find(p => p.me);
  let head;
  if (!done) head = h("div",{class:"score-xl center"}, fmt(match.g[R.scores.length-1], R.scores[R.scores.length-1]));
  else if (waiting) head = h("h2",{class:"center"}, t("waitOthers"));
  else { const best = sorted[0].pts, tie = sorted.filter(p => p.pts === best).length > 1; head = verdict(self && self.pts === best ? (tie ? 0 : 1) : -1) }
  const action = !done ? btn(t("next"), () => { R.sub = "play"; setMe({p:{m:match.id, r:R.scores, f:0}}); redrawRoom() }, "primary big", {id:"next"})
                       : btn(t("toLobby"), () => { R.sub = "lobby"; roomChanged() }, "primary big", {id:"lobby"});
  page(head, done && !waiting ? h("div",{class:"center muted"}, t("finalRank")) : null, scoreTable(match.g, sorted), h("div",{class:"row center"}, action, btn(t("quit"), () => go("friend"), "big")));
}

/* games/index.js가 게임을 다 불러오면 부른다 */
function boot(){ go("nick"); getRoom() }
