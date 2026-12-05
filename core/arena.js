"use strict";
/* [고정] 공통 도구와 게임 연결부 */
/* ---------- 저장 (이 브라우저에만) ---------- */
const store = {
  get(k, d){ try{ const v = localStorage.getItem("chalna."+k); return v == null ? d : JSON.parse(v) }catch(e){ return d } },
  set(k, v){ try{ localStorage.setItem("chalna."+k, JSON.stringify(v)) }catch(e){} }
};
const guessLang = () => { const n = (navigator.language || "ko").slice(0,2); return L[n] ? n : "ko" };
const savedLang = store.get("lang", null);
const state = { nick: String(store.get("nick", "") || "").slice(0,12), lang: L[savedLang] ? savedLang : guessLang(), best: store.get("best", {}) || {} };
const t = (k, v={}) => String(L[state.lang][k]).replace(/\{(\w+)\}/g, (_, x) => v[x]);

/* ---------- 도구 ---------- */
function h(tag, props, ...kids){
  const el = document.createElement(tag);
  for (const [k,v] of Object.entries(props || {})){
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
const btn = (label, onclick, cls="", props={}) => h("button", {type:"button", class:"btn "+cls, onclick, ...props}, label);
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296 } }
const newSeed = () => (Math.random() * 4294967296) >>> 0;
const roundSeed = (s, i) => (s + i * 7919) >>> 0;
function shuffle(arr, r){ for (let i = arr.length-1; i > 0; i--){ const j = Math.floor(r()*(i+1)); [arr[i],arr[j]] = [arr[j],arr[i]] } return arr }
function makeCtx(){
  const offs = []; let dead = false;
  const ctx = {
    get dead(){ return dead },
    later(fn, ms){ const id = setTimeout(() => { if (!dead) fn() }, ms); offs.push(() => clearTimeout(id)); return id },
    every(fn, ms){ const id = setInterval(() => { if (!dead) fn() }, ms); offs.push(() => clearInterval(id)); return id },
    frame(fn){ requestAnimationFrame(() => { if (!dead) fn() }) },
    onDispose(fn){ offs.push(fn) },
    dispose(){ if (dead) return; dead = true; offs.forEach(f => f()) }
  };
  return ctx;
}
async function copyText(text, button, field){
  try{ await navigator.clipboard.writeText(text); button.textContent = t("copied") }
  catch(e){ if (field){ field.focus(); field.select() } else { const r = document.createRange(); r.selectNodeContents(button.previousElementSibling); const s = getSelection(); s.removeAllRanges(); s.addRange(r) } button.textContent = t("selected") }
}

/* ---------- 게임 등록 ---------- */
const GAMES = {};
let IDS = [];
const validScore = s => typeof s === "number" && Number.isFinite(s) && s >= 0 && s < 1e9;
const press = (el, fn) => el.addEventListener("pointerdown", e => { if (e.button === 0){ e.preventDefault(); fn(e) } });
function checkGame(d){
  if (!d) return ["정의 없음"];
  const bad = [];
  if (!/^[a-z][a-z0-9_]{0,23}$/.test(d.id || "")) bad.push("id");
  if (d.better !== "low" && d.better !== "high") bad.push("better");
  for (const l of Object.keys(LANGS)){ const x = d.text && d.text[l]; if (!x || !x.name || !x.desc || typeof x.unit !== "string") bad.push("text." + l) }
  for (const k of ["easy","normal","hard"]){ const a = d.ai && d.ai[k]; if (!Array.isArray(a) || a.length !== 2 || !a.every(Number.isFinite)) bad.push("ai." + k) }
  if (typeof d.play !== "function") bad.push("play");
  return bad;
}
const Arena = {
  problems: [],
  report(msg){ Arena.problems.push(msg); console.error(msg) },
  addGame(def){
    const bad = checkGame(def);
    if (def && GAMES[def.id]) bad.push("같은 id가 이미 있음");
    if (bad.length) return Arena.report(`[게임 등록 실패] ${def && def.id}: ${bad.join(", ")}`);
    GAMES[def.id] = def;
    if (def.css) document.body.append(h("style", {"data-game":def.id}, def.css));
  },
  /* games/index.js의 목록대로 게임 파일을 불러온 뒤 사이트를 연다 */
  load(ids){
    let waiting = 1;
    const ready = () => {
      if (--waiting) return;
      ids.filter(id => !GAMES[id]).forEach(id => Arena.report(`[게임 없음] games/${id}.js를 불러오지 못했거나 id가 파일 이름과 달라요`));
      IDS = [...new Set(ids)].filter(id => GAMES[id]);
      boot();
    };
    ids.filter(id => !GAMES[id]).forEach(id => {
      waiting++;
      const s = document.createElement("script"); s.src = `games/${id}.js`; s.async = false; s.onload = ready; s.onerror = ready; document.body.append(s);
    });
    ready();
  }
};
const gname = id => GAMES[id].text[state.lang].name;
const gdesc = id => GAMES[id].text[state.lang].desc;
const places = id => GAMES[id].decimals || 0;
const fmt = (id, s) => s == null ? "–" : s.toFixed(places(id)) + GAMES[id].text[state.lang].unit;
/* 1: a가 이김, -1: b가 이김, 0: 비김. 기록이 없으면 진 것으로 처리 */
function compare(id, a, b){
  if (a == null || b == null) return a == null ? (b == null ? 0 : -1) : 1;
  if (a === b) return 0;
  return (GAMES[id].better === "low" ? a < b : a > b) ? 1 : -1;
}
function aiScore(id, diff){
  const [m, sd] = GAMES[id].ai[diff];
  const z = Math.sqrt(-2*Math.log(1-Math.random())) * Math.cos(2*Math.PI*Math.random());
  return Number(Math.max(0, m + Math.max(-2, Math.min(2, z))*sd).toFixed(places(id)));
}
function glyph(id){
  const d = h("div",{class:"glyph","aria-hidden":"true"});
  if (GAMES[id].icon) d.innerHTML = `<svg viewBox="0 0 150 76">${GAMES[id].icon}</svg>`;
  else d.append(h("span",{class:"mid"}, [...gname(id)][0]));
  return d;
}

/* ---------- 게임에게 넘겨주는 도구 상자 (README의 "게임 도구" 표 참고) ---------- */
function runGame(id, {stage, hud, ctx, seed, report, finish}){
  const def = GAMES[id]; let ended = false, frac = 0;
  const say = (k, v={}) => String(def.text[state.lang][k] ?? L[state.lang][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x]);
  const fail = e => { console.error(e); ended = true; stage.replaceChildren(h("div",{class:"mid"}, t("gameErr"))) };
  const safe = fn => (...a) => { try{ return fn(...a) }catch(e){ fail(e) } };
  const g = {
    id, seed, stage, hud, lang:state.lang,
    get alive(){ return !ctx.dead && !ended },
    t: say,
    el: h,
    button: (label, fn, cls="big") => btn(label, safe(fn), cls),
    press: (el, fn) => press(el, safe(fn)),
    show: (...nodes) => stage.replaceChildren(...nodes.flat(Infinity).filter(x => x != null && x !== false)),
    status: text => { hud.textContent = text },
    random: rng(seed),
    randomFor: n => rng(seed ^ Math.imul(n, 2654435761)),
    shuffle: (arr, r) => shuffle(arr, r || g.random),
    later: (fn, ms) => ctx.later(safe(fn), ms),
    every: (fn, ms) => ctx.every(safe(fn), ms),
    frame: fn => ctx.frame(safe(fn)),
    on(target, type, fn){ const f = safe(fn); target.addEventListener(type, f); ctx.onDispose(() => target.removeEventListener(type, f)) },
    cleanup: fn => ctx.onDispose(fn),
    clockStarted(){ report({started:true, frac}) },
    progress(f){ frac = f; report({frac:f}) },
    level(n, f=0){ frac = f; report({level:n, frac:f}) },
    intro(onStart){
      const b = g.button(say("clickStart"), onStart);
      g.show(h("div",{class:"mid"}, say("name")), h("div",{class:"hint"}, say("desc")), b);
      b.focus({preventScroll:true});
    },
    finish(score){
      if (ctx.dead || ended) return;
      if (!validScore(score)) return fail(new Error(`${id}: 점수는 0 이상의 숫자여야 해요 (받은 값 ${score})`));
      ended = true; finish(Number(score.toFixed(places(id))));
    }
  };
  safe(def.play.bind(def))(g);
}

