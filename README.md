[![Build a Word Game People Want to Play](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/gshop0164-commits/sweep3decmorn-word-c/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/gshop0164-commits/sweep3decmorn-word-c/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Tangga Kata — Word Ladder Rush

A word ladder game people want to play: climb from a START word to a TARGET
word, one letter at a time. Every rung must change exactly one letter and be
a real word. Letters that already match the target turn green and lock in —
plan your ladder around them, beat the par (the shortest ladder), and keep
your streak alive across 10 puzzles.

## How to play

1. Each puzzle gives you a START word and a TARGET word.
2. Type a 4-letter word and press Enter. It must change exactly ONE letter
   of the word you stand on, and it must be a real word from the list.
3. Green letters already match the target in that spot — build on them.
4. Reach the target in as few steps as you can. Par is the shortest ladder;
   match it for 3 stars and a bonus.
5. Stuck? A hint reveals the next rung of a shortest ladder (−50 pts).
6. Finish all 10 puzzles to win the run. Score comes from steps, speed and
   streak.

Controls: type letters, Enter to climb, Backspace to fix, H for a hint,
N for the next puzzle. Mouse works for every button.

## Run it

Serve `game/` with any static server (or `node serve.ts`) and open
`game/index.html` in desktop Chrome. No install, no network.

## Files

- `game/index.html` + `game/styles.css` — page and look
- `game/src/words.js` — the 4-letter word list
- `game/src/ladder.js` — neighbours, shortest-ladder search (BFS), puzzle generator
- `game/src/game.js` — run state, move validation, scoring, hints
- `game/src/render.js` — title / play / win screens
- `game/src/main.js` — bootstrap, keyboard, screenshot poses (`?shot=start|play|end`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json`
- `screenshots/` — 3 real renders of the game
