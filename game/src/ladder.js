// Ladder math for Tangga Kata: one-letter neighbours, shortest-path search
// (BFS) and deterministic puzzle generation. A puzzle is a start word and a
// target word joined by a shortest ladder of a chosen length (the par).
import { LADDER_WORDS, WORD_SET } from "./words.js";

/** How many letters differ between two same-length words. */
export function letterDistance(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}

/** Every ladder word one letter away from `word`. */
export function neighbours(word) {
  const out = [];
  for (let i = 0; i < word.length; i++) {
    for (let c = 97; c <= 122; c++) {
      const ch = String.fromCharCode(c);
      if (ch === word[i]) continue;
      const cand = word.slice(0, i) + ch + word.slice(i + 1);
      if (WORD_SET.has(cand)) out.push(cand);
    }
  }
  return out;
}

/**
 * Shortest ladder from `start` to `target` (inclusive), or null when no
 * ladder joins them. Breadth-first search, so the first path found is a par.
 */
export function shortestLadder(start, target) {
  if (start === target) return [start];
  const prev = new Map([[start, null]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const word = queue[head];
    for (const next of neighbours(word)) {
      if (prev.has(next)) continue;
      prev.set(next, word);
      if (next === target) {
        const path = [target];
        let cur = target;
        while (prev.get(cur) !== null) {
          cur = prev.get(cur);
          path.unshift(cur);
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

/** Small deterministic PRNG (mulberry32) so puzzles are the same every load. */
export function seededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LEVEL_NAMES = [
  "First Rung", "Warm-Up Climb", "Steady Steps", "Long Way Up",
  "Twisty Turn", "High Ladder", "Rung Runner", "Top of the Tower",
  "Ladder Master", "Grand Ascent",
];

/**
 * Build the 10 puzzles of a run. Each puzzle picks a start word, then walks
 * the ladder graph to a target exactly `par` steps away, so every puzzle is
 * solvable and its par is the true shortest ladder.
 */
export function buildPuzzles(seed = 20261203) {
  const rand = seededRandom(seed);
  const puzzles = [];
  const usedTargets = new Set();
  for (let level = 0; level < 10; level++) {
    const par = 3 + Math.min(level, 5) + (level >= 7 ? 1 : 0);
    let puzzle = null;
    for (let attempt = 0; attempt < 400 && !puzzle; attempt++) {
      const start = LADDER_WORDS[Math.floor(rand() * LADDER_WORDS.length)];
      // Walk `par` random rungs away from the start.
      let cur = start;
      const walked = [start];
      let ok = true;
      for (let step = 0; step < par; step++) {
        const options = neighbours(cur).filter((w) => !walked.includes(w));
        if (options.length === 0) { ok = false; break; }
        cur = options[Math.floor(rand() * options.length)];
        walked.push(cur);
      }
      if (!ok) continue;
      const target = walked[walked.length - 1];
      if (usedTargets.has(target) || target === start) continue;
      // The random walk may not be shortest; recompute the true par.
      const path = shortestLadder(start, target);
      if (!path) continue;
      const truePar = path.length - 1;
      if (truePar < 3 || truePar > 7) continue;
      usedTargets.add(target);
      puzzle = {
        level: level + 1,
        name: LEVEL_NAMES[level],
        start,
        target,
        par: truePar,
        hintPath: path,
      };
    }
    if (!puzzle) {
      // Fallback puzzle, always solvable: cold -> warm is a classic ladder.
      puzzle = {
        level: level + 1,
        name: LEVEL_NAMES[level],
        start: "cold",
        target: "warm",
        par: 5,
        hintPath: ["cold", "fold", "ford", "form", "farm", "warm"],
      };
    }
    puzzles.push(puzzle);
  }
  return puzzles;
}

/** Stars for a finished puzzle: 3 for par, 2 for par+1, else 1. */
export function starsFor(steps, par) {
  if (steps <= par) return 3;
  if (steps === par + 1) return 2;
  return 1;
}
