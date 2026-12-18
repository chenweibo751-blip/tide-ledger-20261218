# Tide Ledger

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/chenweibo751-blip/tide-ledger-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/chenweibo751-blip/tide-ledger-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A card duel of tides, debt and echoes. Four duelists keep the harbour's
books; beat them at their own ledger across three lanes.

The mechanisms interlock: the **tide forecast** shows this round's and next
round's suit bonuses, so you hold or spend against a known future. The
opponent commits **face-down intent** — only suit and cost pips show — so you
read a telegraph, never a value. You can **borrow ink** for a bigger turn and
pay life at the reckoning (the final boss, The Auditor, charges double).
Same-suit pairs **resonate**, Spark cards feed neighbouring lanes, winning
cards **echo** back into your hand weakened, and between duels you **draft
relics** that bend every rule above. Each duelist adds a house rule: the Ash
Tax, the Sunken Court, compound interest.

32 original cards in four suits (Ember, Wave, Root, Star) with readable
values and ink costs, six keywords, shield, combos, a lane forecast panel,
a running ledger log, and synthesised WebAudio sound. No libraries, no
network requests, all art drawn in code.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Mouse: click a card, click a lane. Keyboard: 1–6 select, Q/W/E play to a
lane, B borrow ink, Enter ends the turn and reveals, R restarts.

## Layout

- `game/` — the playable static game (`index.html` + ES modules in `game/src/`)
- `game/src/cards.js` — card pool, suits, tides, relics, duelists
- `game/src/engine.js` — rules: tide, intent, debt, resonance, echoes, AI
- `game/src/render.js` — cards, table, title, draft, win and loss screens
- `screenshots/` — title, table, win and loss, real renders of the game
- `main.ts` — hands the game in and writes the dossier

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
