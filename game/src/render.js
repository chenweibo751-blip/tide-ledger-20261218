// TIDE LEDGER — DOM rendering: cards, table, title, draft, win and loss screens.
import { SUITS, KEYWORDS, DUELISTS } from "./cards.js";
import { tideNow, tideNext, laneTotal, foeLaneEstimate, cardCost } from "./engine.js";

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function suitSvg(suit, size = 30) {
  const c = SUITS[suit].color;
  const paths = {
    flame: `<path d="M16 2 C20 10 27 13 27 21 a11 11 0 1 1 -22 0 C5 14 11 11 13 6 c1 4 3 6 5 7 c-1-4-1-8-2-11z" fill="${c}"/>`,
    wave: `<path d="M2 12 q7-8 14 0 t14 0" stroke="${c}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M2 22 q7-8 14 0 t14 0" stroke="${c}" stroke-width="4.5" fill="none" stroke-linecap="round" opacity=".55"/>`,
    leaf: `<path d="M28 4 C14 6 6 14 5 28 C19 27 27 18 28 4z" fill="${c}"/><path d="M6 27 C12 18 19 11 27 5" stroke="#0c2412" stroke-width="2.4" fill="none"/>`,
    star: `<path d="M16 2 l3.6 9.2 L29 12 l-7.2 6.4 2.2 9.6 L16 22.8 8 28 l2.2-9.6 L3 12 l9.4-.8z" fill="${c}"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">${paths[SUITS[suit].glyph]}</svg>`;
}

export function cardHtml(run, card, opts = {}) {
  const s = SUITS[card.suit];
  const cost = opts.cost ?? card.cost;
  const cls = ["card", opts.cls || "", opts.selected ? "selected" : "", opts.unaffordable ? "unaffordable" : ""].join(" ");
  return `<div class="${cls}" ${opts.attrs || ""} style="--suit:${s.color};--deep:${s.deep}" title="${esc(card.name)}">
    <div class="card-top"><span class="cost" title="Ink cost">${cost}</span><span class="suit-name">${s.name}</span>${suitSvg(card.suit, 17)}</div>
    <div class="card-art">${suitSvg(card.suit, opts.big ? 62 : 46)}<span class="card-value">${card.value}</span></div>
    <div class="card-name">${esc(card.name)}${card.echoOf ? ' <em class="echo-tag">echo</em>' : ""}</div>
    <div class="card-kw">${KEYWORDS[card.kw] || "&nbsp;"}</div>
  </div>`;
}
export function cardBackHtml(card, revealed) {
  if (revealed) return cardHtml(null, card, { cls: "lane-card foe-revealed" });
  const s = SUITS[card.suit];
  return `<div class="card card-back lane-card" style="--suit:${s.color}" title="Face-down intent: ${s.name}, cost ${card.cost}">
    <div class="back-pattern">${suitSvg(card.suit, 34)}</div>
    <div class="back-hint">${s.name}</div>
    <div class="back-pips">${"●".repeat(card.cost)}<span>${card.cost} ink</span></div>
  </div>`;
}
const miniBack = () => `<div class="mini-back"><span>✦</span></div>`;

function hpBar(hp, max, cls) {
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${Math.max(0, hp)} / ${max} ♥</span></div>`;
}

export function tableHtml(run) {
  const s = run.duelState, foe = s.foe;
  const lanes = [0, 1, 2].map(i => {
    const you = laneTotal(run, "you", i);
    const est = foeLaneEstimate(run, i);
    const foeTotal = s.revealed ? laneTotal(run, "foe", i).total : null;
    const verdict = s.revealed && run.lastResult
      ? (run.lastResult.lanes[i].diff > 0 ? `<div class="lane-verdict win">LANE WON · ${run.lastResult.lanes[i].diff} dmg</div>`
        : run.lastResult.lanes[i].diff < 0 ? `<div class="lane-verdict lose">LANE LOST · ${-run.lastResult.lanes[i].diff} dmg</div>`
        : `<div class="lane-verdict draw">EVEN</div>`) : "";
    return `<section class="lane" data-lane="${i}">
      <div class="lane-head">LANE ${["I", "II", "III"][i]}</div>
      <div class="lane-side foe-side">${s.foeLanes[i].map(c => cardBackHtml(c, s.revealed)).join("") || '<div class="empty-slot">no intent</div>'}</div>
      <div class="lane-score">
        <span class="foe-total">${s.revealed ? foeTotal : (est.count ? `≈ ${est.lo}–${est.hi}` : "0")}</span>
        <span class="vs">VS</span>
        <span class="you-total ${you.total > est.hi && !s.revealed ? "ahead" : ""}">${you.total}</span>
      </div>
      ${verdict}
      <div class="lane-side you-side" data-drop="${i}">${s.lanes[i].map(c => cardHtml(run, c, { cls: "lane-card" })).join("") || '<div class="empty-slot drop-hint">play here [Q/W/E]</div>'}</div>
    </section>`;
  }).join("");

  const hand = s.hand.map((c, i) => cardHtml(run, c, {
    cls: "hand-card", big: true, selected: s.selected === i,
    cost: cardCost(run, c), unaffordable: cardCost(run, c) > s.ink,
    attrs: `data-hand="${i}"`,
  })).join("");

  const sel = s.hand[s.selected];
  const forecast = [0, 1, 2].map(i => {
    const you = laneTotal(run, "you", i).total, est = foeLaneEstimate(run, i);
    const state = you > est.hi ? "favoured" : you >= est.lo ? "contested" : "behind";
    return `<div class="fc-row ${state}"><span>Lane ${["I", "II", "III"][i]}</span><b>${you}</b><span>vs ≈${est.lo}–${est.hi}</span><em>${state}</em></div>`;
  }).join("");

  return `
  <header class="topbar">
    <div class="brand">🌊 TIDE LEDGER</div>
    <div class="duel-title">${esc(foe.title)}</div>
    <div class="score-box">SCORE <b>${run.score}</b></div>
    <div class="turn-box">TURN <b>${s.turn}</b></div>
  </header>
  <div class="layout">
    <aside class="panel left-panel">
      <div class="panel-title">🌊 Tide Forecast</div>
      <div class="tide-now"><b>${tideNow(s).name}</b><span>${tideNow(s).text}</span></div>
      <div class="tide-next">Next tide → <b>${tideNext(s).name}</b><span>${tideNext(s).text}</span></div>
      <div class="panel-title">✦ Relics (${run.relics.length})</div>
      <div class="relics">${run.relics.length ? run.relics.map(r => `<div class="relic" title="${esc(r.text)}"><span>${r.icon}</span><div><b>${esc(r.name)}</b><small>${esc(r.text)}</small></div></div>`).join("") : '<div class="muted">Win a duel to draft a relic.</div>'}</div>
      <div class="panel-title">📜 Ledger</div>
      <div class="log">${run.log.slice(-7).map(l => `<div>${esc(l)}</div>`).join("")}</div>
    </aside>

    <main class="table">
      <div class="foe-row">
        <div class="portrait" style="--suit:${foe.color}">${suitSvg(foe.face, 40)}</div>
        <div class="foe-info">
          <div class="foe-name">${esc(foe.name)} ${s.foeShield ? `<span class="shield">🛡 ${s.foeShield}</span>` : ""}</div>
          ${hpBar(s.foeHp, s.foeMax, "foe")}
          <div class="foe-rule">${esc(foe.rule)}</div>
        </div>
        <div class="foe-hand"><div class="hand-label">Opponent hand (${s.foeHand.length}) · deck ${s.foeDeck.length}</div>
          <div class="mini-backs">${s.foeHand.map(miniBack).join("")}</div></div>
      </div>
      <div class="lanes">${lanes}</div>
      <div class="you-row">
        <div class="you-info">
          <div class="you-name">YOU ${s.shield ? `<span class="shield">🛡 ${s.shield}</span>` : ""}</div>
          ${hpBar(s.hp, s.maxHp, "you")}
          <div class="ink-row" title="Ink">${"◆".repeat(Math.max(0, s.ink))}<span class="ink-spent">${"◇".repeat(Math.max(0, s.inkMax - s.ink))}</span>
            <b>${s.ink}/${s.inkMax} ink</b>${s.debt ? `<span class="debt">DEBT ${s.debt} ⚠</span>` : ""}</div>
          <div class="deck-info">Deck ${s.deck.length} · Discard ${s.discard.length}${s.lastDiscardValue ? ` · last discard ${s.lastDiscardValue}` : ""}</div>
        </div>
        <div class="hand">${hand || '<div class="muted">Hand empty — end the turn.</div>'}</div>
      </div>
    </main>

    <aside class="panel right-panel">
      <div class="panel-title">🎯 Lane Forecast</div>
      ${forecast}
      <div class="fc-note">Face-down cards show suit + cost only. ≈ is the range they could total.</div>
      <div class="panel-title">🃏 Selected</div>
      <div class="selected-box">${sel
        ? `<b style="color:${SUITS[sel.suit].color}">${esc(sel.name)}</b> · ${SUITS[sel.suit].name} ${sel.value} · cost ${cardCost(run, sel)}<br>${KEYWORDS[sel.kw] || "A plain, honest number."}<br><span class="muted">Click a lane, or press Q / W / E.</span>`
        : '<span class="muted">Click a card (or keys 1–6), then click a lane. Same-suit pairs resonate +3; Spark feeds neighbours +2.</span>'}</div>
      <button id="borrowBtn" class="btn borrow" ${s.revealed ? "disabled" : ""}>Borrow 2 ink <small>[B] · +1 debt, pay life at reckoning</small></button>
      <button id="endBtn" class="btn end" ${s.revealed ? "disabled" : ""}>${s.revealed ? "Reckoning…" : "End Turn — Reveal [Enter]"}</button>
      <div class="keys">Keys: 1–6 select · Q/W/E play to lane · B borrow · Enter end turn · R restart</div>
    </aside>
  </div>`;
}

export function titleHtml(run) {
  const sample = [
    { name: "Ninth Wave", suit: "wave", value: 9, cost: 5, kw: "none" },
    { name: "Last Match", suit: "ember", value: 8, cost: 5, kw: "spark" },
    { name: "Final Constellation", suit: "star", value: 9, cost: 6, kw: "guard" },
    { name: "Worldroot Bell", suit: "root", value: 8, cost: 5, kw: "guard" },
    { name: "Undertow Key", suit: "wave", value: 6, cost: 3, kw: "echo" },
  ].map((c, i) => cardHtml(run, c, { cls: `title-card tc${i}`, big: true })).join("");
  return `<div class="overlay title-screen">
    <div class="title-kicker">A CARD DUEL OF TIDES, DEBT AND ECHOES</div>
    <h1>TIDE<br>LEDGER</h1>
    <p class="title-sub">Four duelists keep the harbour's books. Beat them at their own ledger:
    read the tide forecast, call their face-down intent, borrow ink you cannot afford —
    and pay for it at the reckoning.</p>
    <div class="title-cards">${sample}</div>
    <div class="mechanisms">
      <div><b>🌊 Tide Forecast</b><span>This tide and the next are known. Hold the right suit.</span></div>
      <div><b>🎭 Face-Down Intent</b><span>Only suit + cost show. Read the telegraph, not the value.</span></div>
      <div><b>◆ Borrowed Ink</b><span>+2 ink now, life later. The Auditor charges double.</span></div>
      <div><b>◎ Echoes &amp; Relics</b><span>Winning cards echo back; draft relics between duels.</span></div>
    </div>
    <button id="startBtn" class="btn start">Open the Ledger — Duel I [Space]</button>
    <div class="keys">Mouse or keyboard · 1–6 select · Q/W/E lanes · B borrow · Enter reckoning</div>
  </div>`;
}

export function draftHtml(run) {
  return `<div class="overlay draft-screen">
    <div class="title-kicker">${esc(DUELISTS[run.duel].name)} IS SETTLED · +6 ♥</div>
    <h2>Draft a Relic</h2>
    <p class="title-sub">Next: <b>${esc(DUELISTS[run.duel + 1].name)}</b> — ${esc(DUELISTS[run.duel + 1].rule)}</p>
    <div class="draft-row">${run.draft.map((r, i) => `
      <button class="draft-card" data-draft="${i}"><span class="draft-icon">${r.icon}</span>
      <b>${esc(r.name)}</b><span>${esc(r.text)}</span><small>Press ${i + 1}</small></button>`).join("")}
    </div>
  </div>`;
}

function statsGrid(run) {
  const t = run.stats;
  const rows = [
    ["Final score", run.score], ["Turns played", t.turns],
    ["Lanes won / lost", `${t.lanesWon} / ${t.lanesLost}`],
    ["Damage dealt", t.damageDealt], ["Damage taken", t.damageTaken],
    ["Ink borrowed", `${t.borrowed}×`], ["Echoes earned", t.echoes],
    ["Best combo", `${t.bestCombo} lanes`],
  ];
  return `<div class="stats-grid">${rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}</div>`;
}
function campaignMap(run, won) {
  return `<div class="campaign">${DUELISTS.map((d, i) => {
    const state = won || i < run.duel ? "settled" : i === run.duel ? "failed" : "locked";
    return `<div class="camp-node ${state}" style="--suit:${d.color}">${suitSvg(d.face, 30)}
      <b>${esc(d.name)}</b><span>${state === "settled" ? "✓ settled" : state === "failed" ? "✗ you fell here" : "not reached"}</span></div>`;
  }).join('<div class="camp-arrow">→</div>')}</div>`;
}
export function winHtml(run) {
  return `<div class="overlay end-screen win-screen">
    <div class="title-kicker">THE BOOKS ARE CLOSED · EVERY DEBT PAID</div>
    <h2 class="win-title">🏆 LEDGER<br>MASTERED</h2>
    <p class="title-sub">The Auditor stamps your page in gold. The harbour owes <b>you</b> now.</p>
    ${campaignMap(run, true)}
    ${statsGrid(run)}
    <div class="end-relics">${run.relics.map(r => `<span title="${esc(r.text)}">${r.icon} ${esc(r.name)}</span>`).join("")}</div>
    <button id="againBtn" class="btn start">New Ledger [Space]</button>
  </div>`;
}
export function lossHtml(run) {
  const s = run.duelState;
  return `<div class="overlay end-screen loss-screen">
    <div class="title-kicker">THE RECKONING CAME DUE</div>
    <h2 class="loss-title">📕 BOOKS<br>CLOSED ON YOU</h2>
    <p class="title-sub">${esc(s ? s.foe.name : "The house")} collects the last of your life
    ${run.lastResult && run.lastResult.debtPaid ? `— including ${run.lastResult.debtPaid} paid to debt` : ""}.
    Borrow less, or win the lane that pays for it.</p>
    ${campaignMap(run, false)}
    ${statsGrid(run)}
    <div class="end-relics">${run.relics.map(r => `<span title="${esc(r.text)}">${r.icon} ${esc(r.name)}</span>`).join("")}</div>
    <button id="againBtn" class="btn start">Reopen the Ledger [Space]</button>
  </div>`;
}
