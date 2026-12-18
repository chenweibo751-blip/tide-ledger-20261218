// TIDE LEDGER — input, screen flow and deterministic screenshot states.
import { RELICS, cardByName } from "./cards.js";
import { newRun, startDuel, playCard, borrow, resolveTurn, afterResolve, log } from "./engine.js";
import { tableHtml, titleHtml, draftHtml, winHtml, lossHtml } from "./render.js";
import { sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261218);
const shot = params.get("shot");
let run = newRun(seed);
const root = document.getElementById("app");
if (shot) document.body.classList.add("shot");

function render() {
  if (run.screen === "title") root.innerHTML = titleHtml(run);
  else if (run.screen === "draft") root.innerHTML = tableHtml(run) + draftHtml(run);
  else if (run.screen === "win") root.innerHTML = winHtml(run);
  else if (run.screen === "loss") root.innerHTML = lossHtml(run);
  else root.innerHTML = tableHtml(run);
  bind();
}
function bind() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on("startBtn", startGame);
  on("againBtn", () => { run = newRun(seed + Math.floor(Math.random() * 99999)); startGame(); });
  on("endBtn", endTurn);
  on("borrowBtn", () => { if (borrow(run)) { sfx.borrow(); render(); } });
  root.querySelectorAll("[data-hand]").forEach(el => {
    el.onclick = () => {
      const i = Number(el.dataset.hand);
      run.duelState.selected = run.duelState.selected === i ? -1 : i;
      sfx.select(); render();
    };
  });
  root.querySelectorAll("[data-drop]").forEach(el => {
    el.onclick = () => tryPlay(Number(el.dataset.drop));
  });
  root.querySelectorAll("[data-draft]").forEach(el => {
    el.onclick = () => pickRelic(Number(el.dataset.draft));
  });
}
function startGame() {
  run.screen = "play"; run.duel = 0;
  startDuel(run); sfx.reveal(); render();
}
function tryPlay(lane) {
  const s = run.duelState;
  if (run.screen !== "play" || s.selected < 0) return;
  if (playCard(run, s.selected, lane)) { sfx.play(); render(); }
  else { sfx.hurt(); }
}
function endTurn() {
  const s = run.duelState;
  if (run.screen !== "play" || s.revealed) return;
  const result = resolveTurn(run);
  sfx.reveal();
  if (result.won >= 2) setTimeout(() => sfx.win(), 250);
  else if (result.lanes.some(l => l.diff < 0)) setTimeout(() => sfx.hurt(), 250);
  render();
  setTimeout(() => {
    const next = afterResolve(run);
    if (next === "draft") {
      const pool = RELICS.filter(r => !run.relics.some(x => x.id === r.id));
      run.draft = [];
      while (run.draft.length < 3 && pool.length) run.draft.push(pool.splice(Math.floor(run.rng() * pool.length), 1)[0]);
      sfx.draft();
    }
    if (next === "win") sfx.win();
    if (next === "loss") sfx.lose();
    render();
  }, shot ? 0 : 1900);
}
function pickRelic(i) {
  const relic = run.draft[i];
  if (!relic) return;
  run.relics.push(relic);
  run.duel++;
  run.screen = "play";
  log(run, `Relic drafted: ${relic.name}.`);
  startDuel(run); sfx.draft(); render();
}

document.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  if (run.screen === "title" && (k === " " || k === "enter")) { e.preventDefault(); startGame(); return; }
  if ((run.screen === "win" || run.screen === "loss") && (k === " " || k === "enter")) {
    e.preventDefault(); run = newRun(seed + Math.floor(Math.random() * 99999)); startGame(); return;
  }
  if (run.screen === "draft" && ["1", "2", "3"].includes(k)) { pickRelic(Number(k) - 1); return; }
  if (run.screen !== "play") return;
  const s = run.duelState;
  if (k >= "1" && k <= "6") {
    const i = Number(k) - 1;
    if (i < s.hand.length) { s.selected = s.selected === i ? -1 : i; sfx.select(); render(); }
  } else if (k === "q") tryPlay(0);
  else if (k === "w") tryPlay(1);
  else if (k === "e") tryPlay(2);
  else if (k === "b") { if (borrow(run)) { sfx.borrow(); render(); } }
  else if (k === "enter") endTurn();
  else if (k === "r") { run = newRun(seed); startGame(); }
});

// ---- deterministic screenshot states: real game states, arranged richly ----
function shotTable() {
  run.screen = "play"; run.duel = 2; run.score = 1240;
  run.relics = [RELICS[0], RELICS[2], RELICS[3]];
  const s = startDuel(run);
  s.turn = 6; s.hp = 19; s.shield = 3; s.foeHp = 14; s.ink = 3; s.inkMax = 7; s.debt = 1;
  s.tideIdx = 0; // High Tide, next Low Tide
  s.lanes = [
    [cardByName("Salt Lantern"), cardByName("Moon Bucket")],
    [cardByName("Eclipse Stamp")],
    [cardByName("Old Orchard")],
  ];
  s.foeLanes = [
    [cardByName("Moss Notary")],
    [cardByName("Thorn Census"), cardByName("Fern Postman")],
    [cardByName("Grave Garden")],
  ];
  s.hand = ["Ninth Wave", "Cinder Bell", "Astral Abacus", "Seed Vault", "Kiln Widow"].map(cardByName);
  s.foeHand = s.foeDeck.splice(0, 4);
  s.selected = 0; s.lastDiscardValue = 6;
  run.log = [
    "The Drowned Court opens the ledger. Sunken Court — their tide bonus is +1 stronger.",
    "Lane II: 11 vs 9 — The Drowned Court takes 2.",
    "Eclipse Stamp echoes back into your hand (4).",
    "You borrow 2 ink. Debt 1 — the reckoning will collect.",
    "Turn 6 — High Tide: Wave & Star cards +2. Next: Low Tide.",
  ];
  render();
}
function shotEnd(won) {
  run.duel = won ? 3 : 2; run.score = won ? 3860 : 1975;
  run.relics = [RELICS[0], RELICS[2], RELICS[5]];
  run.stats = { turns: won ? 21 : 16, lanesWon: won ? 34 : 22, lanesLost: won ? 19 : 24, damageDealt: won ? 96 : 61, damageTaken: won ? 41 : 58, borrowed: won ? 5 : 8, echoes: won ? 9 : 5, bestCombo: 3 };
  run.screen = "play"; startDuel(run);
  run.lastResult = { lanes: [], won: won ? 3 : 1, debtPaid: won ? 0 : 2 };
  run.screen = won ? "win" : "loss";
  render();
}
if (shot === "title") { run.screen = "title"; render(); }
else if (shot === "table") shotTable();
else if (shot === "win") shotEnd(true);
else if (shot === "loss") shotEnd(false);
else render();

window.__tideLedger = { get run() { return run; }, startGame, endTurn };
