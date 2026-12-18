// TIDE LEDGER — original card pool, suits, tides, relics and duelists.
// Every name, rule and number here was invented for this game.

export const SUITS = {
  ember: { name: "Ember", color: "#ff7a3c", deep: "#7a2c12", glyph: "flame" },
  wave:  { name: "Wave",  color: "#38c8d8", deep: "#0e4a5c", glyph: "wave" },
  root:  { name: "Root",  color: "#7ed957", deep: "#2c5c1e", glyph: "leaf" },
  star:  { name: "Star",  color: "#ffd166", deep: "#7a5a12", glyph: "star" },
};

// keyword text shown on the card face
export const KEYWORDS = {
  surge: "Surge — draw 1",
  guard: "Guard — gain 3 shield",
  drain: "Drain — heal 2",
  spark: "Spark — adjacent lanes +2",
  echo:  "Echo — +half the last discard",
  ink:   "Inkwell — gain 1 ink",
  none:  "",
};

// [name, suit, value, cost, keyword]
const POOL = [
  ["Cinder Bell", "ember", 3, 1, "spark"], ["Ash Kite", "ember", 4, 2, "none"],
  ["Coal Saint", "ember", 6, 3, "guard"], ["Ember Abacus", "ember", 5, 2, "ink"],
  ["Kiln Widow", "ember", 7, 4, "drain"], ["Spark Notary", "ember", 2, 1, "surge"],
  ["Last Match", "ember", 8, 5, "spark"], ["Hearth Ledger", "ember", 5, 3, "echo"],
  ["Moon Bucket", "wave", 3, 1, "surge"], ["Salt Lantern", "wave", 4, 2, "guard"],
  ["Undertow Key", "wave", 6, 3, "echo"], ["Tide Abacus", "wave", 5, 2, "ink"],
  ["Drowned Choir", "wave", 7, 4, "drain"], ["Foam Clerk", "wave", 2, 1, "none"],
  ["Ninth Wave", "wave", 9, 5, "none"], ["Harbour Mirror", "wave", 5, 3, "spark"],
  ["Moss Notary", "root", 3, 1, "guard"], ["Thorn Census", "root", 4, 2, "spark"],
  ["Old Orchard", "root", 6, 3, "drain"], ["Seed Vault", "root", 5, 2, "surge"],
  ["Grave Garden", "root", 7, 4, "echo"], ["Fern Postman", "root", 2, 1, "ink"],
  ["Worldroot Bell", "root", 8, 5, "guard"], ["Bramble Contract", "root", 5, 3, "none"],
  ["Comet Receipt", "star", 3, 1, "ink"], ["Orbit Moth", "star", 4, 2, "surge"],
  ["Eclipse Stamp", "star", 6, 3, "spark"], ["Astral Abacus", "star", 5, 2, "echo"],
  ["Void Accountant", "star", 7, 4, "drain"], ["Pale Comet", "star", 2, 1, "none"],
  ["Final Constellation", "star", 9, 6, "guard"], ["Moonlight Debt", "star", 5, 3, "ink"],
];

let uid = 1;
export function makeCard(row) {
  const [name, suit, value, cost, kw] = row;
  return { uid: uid++, name, suit, value, cost, kw, echoOf: false };
}
export function cardByName(name) {
  return makeCard(POOL.find(r => r[0] === name));
}
export function buildDeck(rng) {
  // 28-card deck: the full pool minus a seeded four, so runs differ but stay fair.
  const rows = POOL.slice();
  shuffle(rows, rng);
  return rows.slice(0, 28).map(makeCard);
}
export function buildEnemyDeck(rng, favoured) {
  const rows = POOL.filter(r => r[1] === favoured).concat(POOL.filter(r => r[1] !== favoured).slice(0, 14));
  shuffle(rows, rng);
  return rows.map(makeCard);
}
export function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The tide turns every round and is forecast one round ahead: planning, not luck.
export const TIDES = [
  { id: "high", name: "High Tide", suits: ["wave", "star"], text: "Wave & Star cards +2" },
  { id: "low", name: "Low Tide", suits: ["ember", "root"], text: "Ember & Root cards +2" },
  { id: "emberwind", name: "Ember Wind", suits: ["ember"], text: "Ember cards +3" },
  { id: "still", name: "Still Water", suits: [], text: "No tide bonus — raw values" },
  { id: "starfall", name: "Starfall", suits: ["star", "root"], text: "Star & Root cards +2" },
  { id: "undertow", name: "Undertow", suits: ["wave"], text: "Wave cards +3" },
];
export function tideBonus(card, tide) {
  if (!tide.suits.includes(card.suit)) return 0;
  return tide.suits.length === 1 ? 3 : 2;
}

export const RELICS = [
  { id: "brass", name: "Brass Abacus", icon: "◆", text: "+1 ink every turn." },
  { id: "forgive", name: "Forgiven Ledger", icon: "✦", text: "Your first debt each duel is forgiven." },
  { id: "resonant", name: "Resonance Bell", icon: "◉", text: "Same-suit pairs in a lane gain +5 instead of +3." },
  { id: "tideglass", name: "Tide Glass", icon: "≈", text: "Tide bonuses are +1 stronger for you." },
  { id: "echojar", name: "Echo Jar", icon: "◎", text: "Echo copies return at full value −1, not −2." },
  { id: "heart", name: "Paper Heart", icon: "♥", text: "Heal 4 whenever you win all three lanes." },
  { id: "shield", name: "Salt Aegis", icon: "⬢", text: "Start each duel with 6 shield." },
  { id: "draw", name: "Sixth Finger", icon: "☞", text: "Draw up to 6 cards each turn." },
  { id: "combo", name: "Combo Ribbon", icon: "∞", text: "Winning 2+ lanes also deals 2 bonus damage." },
];

export const DUELISTS = [
  { name: "Pell the Foam Clerk", title: "Duel I · The Harbour Desk", hp: 18, ink: 3, favoured: "wave",
    rule: "No house rule. Learn the tide.", face: "wave", color: "#38c8d8" },
  { name: "Mother Kiln", title: "Duel II · The Ash Tax", hp: 24, ink: 4, favoured: "ember",
    rule: "Ash Tax — your Ember cards cost +1 ink.", face: "ember", color: "#ff7a3c" },
  { name: "The Drowned Court", title: "Duel III · Sunken Assizes", hp: 30, ink: 5, favoured: "root",
    rule: "Sunken Court — their tide bonus is +1 stronger.", face: "root", color: "#7ed957" },
  { name: "THE AUDITOR", title: "Final Duel · Closing the Books", hp: 38, ink: 6, favoured: "star",
    rule: "Compound Interest — your debt hurts twice as much.", face: "star", color: "#ffd166" },
];
