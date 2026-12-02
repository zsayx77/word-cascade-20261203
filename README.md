# Word Cascade — Catch the Falling Letters

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Built for the [make.fun](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty "Build a Word Game People Want to Play" ($100 in USDC). Referral code: `bw84rd9w`.

A 2-minute word blitz on a board that never sits still. Click letters (or type
them) to spell words — every word you spell pops its tiles, drops the letters
above, and rains fresh ones in. An original game: no borrowed names, art, or
levels, and no network, model call, or account anywhere in it.

## The twist: the Cascade

Every 10 seconds a fresh row of letters rains in from the top and sweeps the
bottom row off the board. Good letters vanish if you dawdle — spot the word,
spell it fast, and the cascade feeds you new letters instead of stealing them.
Golden ★ tiles are worth triple points, and words chained within 8 seconds of
each other raise the combo to ×2, ×3, ×4. Ranks: 300 Lexicon Ranger · 600
Cascade Climber · 1000 Cascade Master · 1500 Word Wizard.

## How to play

- Click tiles in order, or type the letters on your keyboard
- `Enter` spells the word (3+ letters, checked against a 2,230-word dictionary)
- `Backspace` removes the last letter, `Esc` clears the word
- Shuffle button — 3 per game — rearranges the board
- Common letters are 1 pt, rare letters up to 10; words of 4+ letters earn a
  length bonus; golden ★ tiles count triple

## Play it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Open http://localhost:8080 — no build step, no install, no network. The game
is plain static files under `game/` (`index.html`, `styles.css`, `src/*.js`).

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library.

## Structure

- `game/index.html` — the page: menu / how-to-play, the game, the end screen
- `game/styles.css` — the whole look: deep teal, amber, cream tiles
- `game/src/main.js` — the game controller: timer, input, turns, game over
- `game/src/board.js` — the 7×6 board: gravity, clearing, the cascade, shuffle
- `game/src/letters.js` — the letter bag (English frequencies) and point values
- `game/src/words.js` — the 2,230-word dictionary and `isValidWord`
- `game/src/scoring.js` — word points, combos, rank titles, praise
- `game/src/render.js` — board, tray, HUD, toasts, and the words-found log
- `game/src/sound.js` — tiny synthesized WebAudio blips (mutable, no files)
- `game/src/random.js` — the seeded RNG behind the bag and the screenshots
- `game/src/shots.js` — deterministic demo states for the screenshots (`?shot=`)
- `screenshots/` — 4 real renders of the game: a round in progress (cover),
  the how-to-play screen, the end of a round, and a golden-tile moment

## Dev results

- Node logic tests (`/tmp/wc-logic-test.mjs`): 24 checks — board gravity,
  cascade shift, shuffle, scoring, ranks, dictionary — all pass
- Browser tests over CDP against the served game: start, type a valid word,
  bank it (score 0 → 8), reject a non-word with the score unchanged, force
  the clock to 0:00 for the game-over screen, Play again restarts — all pass,
  no JS exceptions
- `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0 and writes `dossier.json`
  (650,302 bytes, under the 1.5 MiB cap); all 4 screenshots are under 256 KiB
