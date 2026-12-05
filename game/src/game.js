// Game state for Tangga Kata: one run of 10 ladder puzzles, score, streak,
// hints and the per-puzzle timer. Rendering lives in render.js; this file
// only decides what a move means.
import { WORD_SET } from "./words.js";
import { buildPuzzles, letterDistance, neighbours, shortestLadder, starsFor } from "./ladder.js";

export const HINT_COST = 50;
export const PAR_BONUS = 150;

export function newRun(seed) {
  return {
    screen: "title", // title | play | win
    puzzles: buildPuzzles(seed),
    puzzleIndex: 0,
    chain: [], // words played so far, start word first
    steps: 0,
    score: 0,
    stars: 0,
    streak: 0,
    bestStreak: 0,
    hintsUsed: 0,
    startedAt: 0,
    puzzleStartedAt: 0,
    puzzleSeconds: 0,
    totalSeconds: 0,
    message: "",
    messageKind: "",
    finished: null, // { steps, par, stars, seconds } of the last puzzle
    showHowTo: false,
  };
}

export function currentPuzzle(run) {
  return run.puzzles[run.puzzleIndex];
}

export function startRun(run) {
  run.screen = "play";
  run.puzzleIndex = 0;
  run.score = 0;
  run.stars = 0;
  run.streak = 0;
  run.bestStreak = 0;
  run.hintsUsed = 0;
  run.totalSeconds = 0;
  run.finished = null;
  beginPuzzle(run);
}

export function beginPuzzle(run) {
  const puzzle = currentPuzzle(run);
  run.chain = [puzzle.start];
  run.steps = 0;
  run.message = "";
  run.messageKind = "";
  run.finished = null;
  run.puzzleStartedAt = Date.now();
  run.puzzleSeconds = 0;
}

function tickClock(run) {
  if (run.screen === "play" && !run.finished) {
    run.puzzleSeconds = Math.floor((Date.now() - run.puzzleStartedAt) / 1000);
  }
}

/** Validate and play a word. Returns true when the word was accepted. */
export function playWord(run, raw) {
  tickClock(run);
  if (run.finished) {
    return reject(run, "Puzzle solved — press N for the next puzzle.");
  }
  const word = raw.trim().toLowerCase();
  const puzzle = currentPuzzle(run);
  const current = run.chain[run.chain.length - 1];

  if (word.length !== 4) {
    return reject(run, "A rung is 4 letters — type a 4-letter word.");
  }
  if (word === current) {
    return reject(run, "That is the word you are standing on.");
  }
  if (letterDistance(word, current) !== 1) {
    return reject(run, `"${word.toUpperCase()}" changes ${letterDistance(word, current)} letters — change exactly one.`);
  }
  if (!WORD_SET.has(word)) {
    return reject(run, `"${word.toUpperCase()}" is not in the word list. Try another rung.`);
  }

  run.chain.push(word);
  run.steps += 1;
  run.message = "";
  if (word === puzzle.target) {
    finishPuzzle(run);
  }
  return true;
}

function reject(run, text) {
  run.message = text;
  run.messageKind = "error";
  return false;
}

/** Spend points to reveal the next rung of a shortest ladder. */
export function useHint(run) {
  tickClock(run);
  const puzzle = currentPuzzle(run);
  const current = run.chain[run.chain.length - 1];
  if (current === puzzle.target) return null;
  const path = shortestLadder(current, puzzle.target);
  if (!path || path.length < 2) return null;
  run.hintsUsed += 1;
  run.score = Math.max(0, run.score - HINT_COST);
  run.message = `Hint: a shortest ladder goes through "${path[1].toUpperCase()}" (−${HINT_COST} pts).`;
  run.messageKind = "hint";
  return path[1];
}

function finishPuzzle(run) {
  const puzzle = currentPuzzle(run);
  const seconds = Math.floor((Date.now() - run.puzzleStartedAt) / 1000);
  const stars = starsFor(run.steps, puzzle.par);
  const timeBonus = Math.max(0, 120 - seconds * 2);
  const parBonus = run.steps <= puzzle.par ? PAR_BONUS : 0;
  const gained = 200 + stars * 100 + timeBonus + parBonus;
  run.score += gained;
  run.stars += stars;
  run.streak += 1;
  run.bestStreak = Math.max(run.bestStreak, run.streak);
  run.totalSeconds += seconds;
  run.finished = {
    steps: run.steps,
    par: puzzle.par,
    stars,
    seconds,
    gained,
    timeBonus,
    parBonus,
  };
  run.message = "";
}

export function nextPuzzle(run) {
  if (run.puzzleIndex + 1 >= run.puzzles.length) {
    run.screen = "win";
    return false;
  }
  run.puzzleIndex += 1;
  beginPuzzle(run);
  return true;
}

/** Letters of `word` that already match the target in the same spot. */
export function matchingSlots(word, target) {
  return word.split("").map((ch, i) => ch === target[i]);
}

/** Neighbour count shown as a "footholds" clue for the current word. */
export function footholds(word) {
  return neighbours(word).length;
}
