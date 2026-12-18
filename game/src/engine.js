// TIDE LEDGER — the rules engine. Pure state transitions, no DOM.
//
// The interlocking mechanisms:
//  1. TIDE FORECAST — the tide boosts two suits this round and next round's
//     tide is shown, so you hold or spend cards against a known future.
//  2. FACE-DOWN INTENT — the opponent commits cards face-down; only suit and
//     cost pips show. You read the telegraph, never the value.
//  3. BORROWED INK — borrow ink now, pay life at the reckoning. Debt makes
//     big turns possible and expensive, and the final boss doubles it.
//  4. RESONANCE + SPARK — same-suit pairs in a lane resonate; Spark cards
//     feed the neighbouring lanes, so placement is geometry, not just totals.
//  5. ECHOES — the strongest card in a lane you win echoes back into your
//     hand weakened, rewarding wins with tomorrow's resources.
//  6. RELIC DRAFT — between duels you draft 1 of 3 relics that bend the
//     rules above, building a run across four escalating duelists.

import { buildDeck, buildEnemyDeck, shuffle, TIDES, tideBonus, DUELISTS } from "./cards.js";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newRun(seed) {
  return {
    seed, rng: mulberry32(seed), screen: "title",
    duel: 0, relics: [], score: 0,
    stats: { turns: 0, lanesWon: 0, lanesLost: 0, damageDealt: 0, damageTaken: 0, borrowed: 0, echoes: 0, bestCombo: 0 },
    log: [], lastResult: null, draft: [],
  };
}
export const has = (run, id) => run.relics.some(r => r.id === id);

export function startDuel(run) {
  const foe = DUELISTS[run.duel];
  const s = {
    foe, foeHp: foe.hp, foeMax: foe.hp, foeShield: 0,
    hp: run.duel === 0 ? 30 : Math.min(30, run.carryHp + 6), maxHp: 30,
    shield: has(run, "shield") ? 6 : 0,
    turn: 0, ink: 0, inkMax: 3, debt: 0, forgivenUsed: false,
    deck: buildDeck(run.rng), foeDeck: buildEnemyDeck(run.rng, foe.favoured),
    hand: [], foeHand: [], discard: [], lastDiscardValue: 0,
    lanes: [[], [], []], foeLanes: [[], [], []], revealed: false,
    tideIdx: Math.floor(run.rng() * TIDES.length), selected: -1, combo: 0,
  };
  run.duelState = s;
  log(run, `${foe.name} opens the ledger. ${foe.rule}`);
  nextTurn(run);
  return s;
}
export const tideNow = s => TIDES[s.tideIdx % TIDES.length];
export const tideNext = s => TIDES[(s.tideIdx + 1) % TIDES.length];

function draw(run, who, n) {
  const s = run.duelState;
  const deck = who === "you" ? s.deck : s.foeDeck;
  const hand = who === "you" ? s.hand : s.foeHand;
  for (let i = 0; i < n; i++) {
    if (!deck.length) {
      if (who === "you" && s.discard.length) { s.deck = shuffle(s.discard.splice(0), run.rng); }
      else break;
    }
    hand.push(deck.pop());
  }
}

export function nextTurn(run) {
  const s = run.duelState;
  s.turn++; run.stats.turns++;
  s.lanes = [[], [], []]; s.foeLanes = [[], [], []]; s.revealed = false; s.selected = -1;
  s.inkMax = Math.min(8, 3 + s.turn) + (has(run, "brass") ? 1 : 0);
  s.ink = s.inkMax;
  draw(run, "you", Math.max(0, (has(run, "draw") ? 6 : 5) - s.hand.length));
  draw(run, "foe", Math.max(0, 5 - s.foeHand.length));
  aiCommit(run);
  log(run, `Turn ${s.turn} — ${tideNow(s).name}: ${tideNow(s).text}. Next: ${tideNext(s).name}.`);
}

// --- the opponent: commits face-down, telegraphing suit + cost only ---
function aiCommit(run) {
  const s = run.duelState;
  let budget = Math.min(8, s.foe.ink + Math.floor(s.turn / 2));
  const hand = s.foeHand.slice().sort((a, b) =>
    (b.value + tideBonus(b, tideNow(s))) / b.cost - (a.value + tideBonus(a, tideNow(s))) / a.cost);
  for (const card of hand) {
    if (card.cost > budget) continue;
    // prefer an empty lane, sometimes stack for resonance, never overfill
    const open = [0, 1, 2].filter(i => s.foeLanes[i].length < 2);
    if (!open.length) break;
    let lane = open[0], best = -1;
    for (const i of open) {
      let score = run.rng() * 2 + (s.foeLanes[i].length === 0 ? 3 : 0);
      if (s.foeLanes[i].some(c => c.suit === card.suit)) score += 4; // chase resonance
      if (score > best) { best = score; lane = i; }
    }
    s.foeHand.splice(s.foeHand.indexOf(card), 1);
    s.foeLanes[lane].push(card);
    budget -= card.cost;
    if (budget <= 0) break;
  }
}

export function cardCost(run, card) {
  const s = run.duelState;
  let c = card.cost;
  if (run.duel === 1 && card.suit === "ember") c += 1; // Ash Tax
  return c;
}
export function canPlay(run, card, lane) {
  const s = run.duelState;
  return !s.revealed && s.lanes[lane].length < 2 && cardCost(run, card) <= s.ink;
}
export function playCard(run, handIdx, lane) {
  const s = run.duelState;
  const card = s.hand[handIdx];
  if (!card || !canPlay(run, card, lane)) return false;
  s.ink -= cardCost(run, card);
  s.hand.splice(handIdx, 1);
  s.lanes[lane].push(card);
  s.selected = -1;
  // immediate keywords
  if (card.kw === "surge") { draw(run, "you", 1); log(run, `${card.name}: Surge — you draw.`); }
  if (card.kw === "guard") { s.shield += 3; log(run, `${card.name}: Guard — +3 shield.`); }
  if (card.kw === "drain") { s.hp = Math.min(s.maxHp, s.hp + 2); log(run, `${card.name}: Drain — heal 2.`); }
  if (card.kw === "ink") { s.ink += 1; log(run, `${card.name}: Inkwell — +1 ink.`); }
  return true;
}
export function borrow(run) {
  const s = run.duelState;
  if (s.revealed) return false;
  s.ink += 2; s.debt += 1; run.stats.borrowed++;
  log(run, `You borrow 2 ink. Debt ${s.debt} — the reckoning will collect.`);
  return true;
}

// --- lane scoring: values + tide + resonance + spark + echo ---
export function laneTotal(run, side, lane) {
  const s = run.duelState;
  const mine = side === "you" ? s.lanes : s.foeLanes;
  const cards = mine[lane];
  let total = 0; const parts = [];
  for (const c of cards) {
    let v = c.value;
    let tb = tideBonus(c, tideNow(s));
    if (tb && side === "you" && has(run, "tideglass")) tb += 1;
    if (tb && side === "foe" && run.duel === 2) tb += 1; // Sunken Court
    v += tb;
    if (c.kw === "echo" && s.lastDiscardValue) v += Math.ceil(s.lastDiscardValue / 2);
    total += v;
    parts.push(`${c.name} ${v}`);
  }
  if (cards.length === 2 && cards[0].suit === cards[1].suit) {
    const r = side === "you" && has(run, "resonant") ? 5 : 3;
    total += r; parts.push(`Resonance +${r}`);
  }
  for (const adj of [lane - 1, lane + 1]) {
    if (adj < 0 || adj > 2) continue;
    for (const c of mine[adj]) if (c.kw === "spark") { total += 2; parts.push(`Spark from ${c.name} +2`); }
  }
  return { total, parts };
}
// what the player can infer about a face-down lane: a range from cost pips
export function foeLaneEstimate(run, lane) {
  const s = run.duelState;
  let lo = 0, hi = 0;
  for (const c of s.foeLanes[lane]) { lo += c.cost + 1; hi += c.cost + 4 + tideBonus(c, tideNow(s)); }
  return { lo, hi, count: s.foeLanes[lane].length };
}

function hurt(run, who, amount) {
  const s = run.duelState;
  if (amount <= 0) return 0;
  if (who === "you") {
    const blocked = Math.min(s.shield, amount);
    s.shield -= blocked; s.hp -= (amount - blocked);
    run.stats.damageTaken += amount - blocked;
    return amount - blocked;
  }
  const blocked = Math.min(s.foeShield, amount);
  s.foeShield -= blocked; s.foeHp -= (amount - blocked);
  run.stats.damageDealt += amount - blocked;
  return amount - blocked;
}

// --- the reckoning: reveal, compare lanes, collect debt, make echoes ---
export function resolveTurn(run) {
  const s = run.duelState;
  s.revealed = true;
  const lanes = [];
  let won = 0;
  for (let i = 0; i < 3; i++) {
    const you = laneTotal(run, "you", i), foe = laneTotal(run, "foe", i);
    const diff = you.total - foe.total;
    let dealt = 0;
    if (diff > 0) { dealt = hurt(run, "foe", diff); won++; run.stats.lanesWon++; }
    if (diff < 0) { dealt = -hurt(run, "you", -diff); run.stats.lanesLost++; }
    lanes.push({ you: you.total, foe: foe.total, diff, dealt });
    run.score += Math.max(0, diff) * 10 + (diff > 0 ? 25 : 0);
    log(run, `Lane ${["I", "II", "III"][i]}: ${you.total} vs ${foe.total}` +
      (diff > 0 ? ` — ${s.foe.name} takes ${diff}.` : diff < 0 ? ` — you take ${-diff}.` : " — honours even."));
    // echo: strongest card of a lane you won returns weakened
    if (diff > 0 && s.lanes[i].length) {
      const best = s.lanes[i].slice().sort((a, b) => b.value - a.value)[0];
      const echo = { ...best, uid: best.uid + 100000 + s.turn, value: Math.max(1, best.value - (has(run, "echojar") ? 1 : 2)), cost: Math.max(1, best.cost - 1), echoOf: true };
      s.hand.push(echo); run.stats.echoes++;
      log(run, `${best.name} echoes back into your hand (${echo.value}).`);
    }
  }
  s.combo = won;
  run.stats.bestCombo = Math.max(run.stats.bestCombo, won);
  if (won >= 2) {
    run.score += 50 * won;
    if (has(run, "combo")) { hurt(run, "foe", 2); log(run, "Combo Ribbon: +2 bonus damage."); }
    log(run, `Combo — ${won} lanes won.`);
  }
  if (won === 3 && has(run, "heart")) { s.hp = Math.min(s.maxHp, s.hp + 4); log(run, "Paper Heart: heal 4."); }
  // debt collection
  let debtPaid = 0;
  if (s.debt > 0) {
    if (has(run, "forgive") && !s.forgivenUsed) { s.forgivenUsed = true; s.debt -= 1; log(run, "Forgiven Ledger: one debt wiped."); }
    if (s.debt > 0) {
      debtPaid = s.debt * (run.duel === 3 ? 2 : 1);
      s.hp -= debtPaid; run.stats.damageTaken += debtPaid;
      log(run, `The reckoning collects ${debtPaid} life for ${s.debt} debt.`);
      s.debt = 0;
    }
  }
  // discard everything played; remember the last discard for Echo cards
  for (const lane of s.lanes) for (const c of lane) { s.discard.push(c); s.lastDiscardValue = c.value; }
  run.lastResult = { lanes, won, debtPaid };
  return run.lastResult;
}

export function afterResolve(run) {
  const s = run.duelState;
  if (s.hp <= 0) { run.screen = "loss"; return "loss"; }
  if (s.foeHp <= 0) {
    run.carryHp = s.hp;
    run.score += 200 + s.hp * 5;
    if (run.duel >= DUELISTS.length - 1) { run.screen = "win"; return "win"; }
    run.screen = "draft";
    return "draft";
  }
  s.tideIdx++;
  nextTurn(run);
  return "play";
}
export function log(run, line) {
  run.log.push(line);
  if (run.log.length > 40) run.log.splice(0, run.log.length - 40);
}
