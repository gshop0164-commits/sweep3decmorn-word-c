// Bootstrap for Tangga Kata: owns the run, wires the keyboard, ticks the
// clock and supports screenshot poses (?shot=start|play|end&seed=1).
import { newRun, startRun, playWord, useHint, nextPuzzle, currentPuzzle } from "./game.js";
import { render } from "./render.js";

const root = document.getElementById("app");
const run = newRun(20261203);

function rerender() {
  render(root, run, {
    onStart: () => { run.showHowTo = false; startRun(run); rerender(); },
    onAgain: () => { run.showHowTo = false; startRun(run); rerender(); },
    onHowTo: () => { run.showHowTo = !run.showHowTo; rerender(); },
    onSubmit: (value) => {
      if (run.screen !== "play" || run.finished) return;
      if (playWord(run, value)) rerender();
      else rerender();
    },
    onHint: () => { if (run.screen === "play" && !run.finished) { useHint(run); rerender(); } },
    onNext: () => { nextPuzzle(run); rerender(); },
  });
}

document.addEventListener("keydown", (event) => {
  if (run.screen !== "play" || run.finished) return;
  if (event.key === "h" || event.key === "H") {
    if (document.activeElement !== document.querySelector(".word-input")) {
      useHint(run);
      rerender();
    }
  }
  if (event.key === "n" || event.key === "N") {
    if (document.activeElement !== document.querySelector(".word-input")) {
      nextPuzzle(run);
      rerender();
    }
  }
});

setInterval(() => {
  if (run.screen === "play" && !run.finished) {
    const el = document.querySelector(".meta-item:nth-child(3)");
    if (el) {
      const seconds = Math.floor((Date.now() - run.puzzleStartedAt) / 1000);
      el.textContent = `⏱ ${seconds}s`;
    }
  }
}, 1000);

// Screenshot poses: the maker drives these with ?shot=... to capture the
// title screen, a round in progress and the end of a run.
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot === "play") {
  startRun(run);
  const puzzle = currentPuzzle(run);
  // Play the first two rungs of a shortest ladder, then leave a wrong-but-
  // legal guess typed in the box so the shot shows feedback in progress.
  const path = puzzle.hintPath;
  if (path.length > 2) playWord(run, path[1]);
  run.message = "Nice rung! One letter changed, and the green letters match the target.";
  run.messageKind = "hint";
  rerender();
  const input = document.querySelector(".word-input");
  if (input && path.length > 2) input.value = path[2].slice(0, 3);
} else if (shot === "end") {
  startRun(run);
  // Solve every puzzle along its shortest ladder for the win screen.
  for (let i = 0; i < run.puzzles.length; i++) {
    const puzzle = currentPuzzle(run);
    for (const word of puzzle.hintPath.slice(1)) playWord(run, word);
    nextPuzzle(run);
  }
  rerender();
} else {
  rerender();
}
