// Rendering for Tangga Kata: builds the DOM for the title, play and win
// screens from the run state. All styling lives in styles.css.
import { currentPuzzle, footholds, matchingSlots } from "./game.js";

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function wordTiles(word, target) {
  const row = el("div", "tiles");
  const matches = target ? matchingSlots(word, target) : [];
  word.split("").forEach((ch, i) => {
    const tile = el("span", "tile" + (target && matches[i] ? " match" : ""), ch.toUpperCase());
    row.appendChild(tile);
  });
  return row;
}

function renderTitle(root, run, onStart, onHowTo) {
  root.innerHTML = "";
  const wrap = el("div", "screen title-screen");
  const badge = el("div", "badge", "A WORD LADDER GAME");
  const title = el("h1", "game-title");
  title.innerHTML = "TANGGA<br>KATA";
  const sub = el("p", "subtitle", "Word Ladder Rush — climb from one word to another, one letter at a time.");
  const twist = el("div", "twist-box");
  twist.appendChild(el("strong", null, "The twist: every rung locks in. "));
  twist.appendChild(document.createTextNode(
    "Letters that already match the target word turn green and stay put — " +
    "plan your ladder around them, beat the par, and keep your streak alive."
  ));
  const first = run.puzzles[0];
  const preview = el("div", "preview");
  preview.appendChild(el("div", "preview-label", "FIRST CLIMB"));
  const ladder = el("div", "preview-ladder");
  for (const w of first.hintPath) ladder.appendChild(wordTiles(w, first.target));
  ladder.appendChild(el("div", "preview-par", `Par ${first.par} steps · ${first.start.toUpperCase()} → ${first.target.toUpperCase()}`));
  preview.appendChild(ladder);
  const buttons = el("div", "buttons");
  const start = el("button", "btn primary", "▶  Start climbing");
  start.addEventListener("click", onStart);
  const how = el("button", "btn", "How to play");
  how.addEventListener("click", onHowTo);
  buttons.append(start, how);
  const foot = el("p", "foot", "10 puzzles · keyboard + mouse · no install, no network");
  wrap.append(badge, title, sub, twist, preview, buttons, foot);
  if (run.showHowTo) wrap.appendChild(howToPanel());
  root.appendChild(wrap);
}

function howToPanel() {
  const panel = el("div", "howto");
  panel.appendChild(el("h2", null, "How to play"));
  const list = el("ol");
  const rules = [
    "Each puzzle gives you a START word and a TARGET word.",
    "Type a word and press Enter. It must change exactly ONE letter of the word you stand on, and it must be a real word.",
    "Green letters already match the target in that spot — build on them.",
    "Reach the target in as few steps as you can. Par is the shortest ladder; match it for 3 stars and a bonus.",
    "Stuck? Hint reveals the next rung of a shortest ladder (−50 pts).",
    "Finish all 10 puzzles to win the run. Score = steps, speed and streak.",
  ];
  for (const r of rules) list.appendChild(el("li", null, r));
  panel.appendChild(list);
  panel.appendChild(el("p", "controls", "Controls: type letters, Enter to climb, Backspace to fix, H for a hint, N for the next puzzle."));
  return panel;
}

function renderPlay(root, run, handlers) {
  root.innerHTML = "";
  const puzzle = currentPuzzle(run);
  const wrap = el("div", "screen play-screen");

  const top = el("div", "topbar");
  top.appendChild(el("div", "top-item", `Puzzle ${puzzle.level}/10 · ${puzzle.name}`));
  top.appendChild(el("div", "top-item", `Score ${run.score}`));
  top.appendChild(el("div", "top-item", `Streak 🔥 ${run.streak}`));
  wrap.appendChild(top);

  const goal = el("div", "goal");
  const startBox = el("div", "goal-word");
  startBox.appendChild(el("div", "goal-label", "START"));
  startBox.appendChild(wordTiles(puzzle.start, puzzle.target));
  const arrow = el("div", "goal-arrow", "⟶");
  const targetBox = el("div", "goal-word");
  targetBox.appendChild(el("div", "goal-label", "TARGET"));
  targetBox.appendChild(wordTiles(puzzle.target, puzzle.target));
  goal.append(startBox, arrow, targetBox);
  wrap.appendChild(goal);

  const meta = el("div", "meta");
  meta.appendChild(el("span", "meta-item", `Par ${puzzle.par} steps`));
  meta.appendChild(el("span", "meta-item", `Steps ${run.steps}`));
  meta.appendChild(el("span", "meta-item", `⏱ ${run.puzzleSeconds}s`));
  meta.appendChild(el("span", "meta-item", `Footholds: ${footholds(run.chain[run.chain.length - 1])} words from here`));
  wrap.appendChild(meta);

  const chain = el("div", "chain");
  run.chain.forEach((word, i) => {
    const row = el("div", "chain-row");
    row.appendChild(el("span", "rung-no", i === 0 ? "START" : `Rung ${i}`));
    row.appendChild(wordTiles(word, puzzle.target));
    if (i > 0) row.appendChild(el("span", "rung-note", i === run.chain.length - 1 && word !== puzzle.target ? "← you are here" : ""));
    chain.appendChild(row);
  });
  wrap.appendChild(chain);

  if (run.finished) {
    const done = el("div", "finished");
    const f = run.finished;
    const stars = "★".repeat(f.stars) + "☆".repeat(3 - f.stars);
    done.appendChild(el("div", "finished-stars", stars));
    done.appendChild(el("div", "finished-line",
      `Solved in ${f.steps} steps (par ${f.par}) · +${f.gained} pts` +
      (f.parBonus ? " · par bonus!" : "") + ` · ${f.seconds}s`));
    const next = el("button", "btn primary", run.puzzleIndex + 1 >= run.puzzles.length ? "See your run 🏆" : "Next puzzle →");
    next.addEventListener("click", handlers.onNext);
    done.appendChild(next);
    wrap.appendChild(done);
  } else {
    const inputRow = el("div", "input-row");
    const input = el("input", "word-input");
    input.type = "text";
    input.maxLength = 4;
    input.placeholder = "TYPE A WORD";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("aria-label", "Next rung word");
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") handlers.onSubmit(input.value);
    });
    const climb = el("button", "btn primary", "Climb ↑");
    climb.addEventListener("click", () => handlers.onSubmit(input.value));
    const hint = el("button", "btn", "Hint (−50)");
    hint.addEventListener("click", handlers.onHint);
    inputRow.append(input, climb, hint);
    wrap.appendChild(inputRow);
    handlers.focusInput = () => input.focus();
  }

  if (run.message) {
    wrap.appendChild(el("div", "message " + run.messageKind, run.message));
  }

  const help = el("button", "btn small howto-btn", "How to play (?)");
  help.addEventListener("click", handlers.onHowTo);
  wrap.appendChild(help);
  if (run.showHowTo) wrap.appendChild(howToPanel());
  root.appendChild(wrap);
  if (handlers.focusInput) handlers.focusInput();
}

function renderWin(root, run, onAgain) {
  root.innerHTML = "";
  const wrap = el("div", "screen win-screen");
  wrap.appendChild(el("div", "badge", "RUN COMPLETE"));
  wrap.appendChild(el("h1", "game-title", "TOP OF THE TOWER!"));
  wrap.appendChild(el("p", "subtitle", "You climbed all 10 ladders. Here is your run."));
  const card = el("div", "score-card");
  const rows = [
    ["Final score", String(run.score)],
    ["Stars", `${"★".repeat(Math.min(30, run.stars))}  ${run.stars} / 30`],
    ["Best streak", `${run.bestStreak} puzzles`],
    ["Hints used", String(run.hintsUsed)],
    ["Total time", `${Math.floor(run.totalSeconds / 60)}m ${run.totalSeconds % 60}s`],
  ];
  for (const [label, value] of rows) {
    const row = el("div", "score-row");
    row.appendChild(el("span", "score-label", label));
    row.appendChild(el("span", "score-value", value));
    card.appendChild(row);
  }
  wrap.appendChild(card);
  const again = el("button", "btn primary", "↻  Climb again");
  again.addEventListener("click", onAgain);
  wrap.appendChild(again);
  wrap.appendChild(el("p", "foot", "Tangga Kata — every ladder has a shortest path. Beat your par next time."));
  root.appendChild(wrap);
}

export function render(root, run, handlers) {
  if (run.screen === "title") renderTitle(root, run, handlers.onStart, handlers.onHowTo);
  else if (run.screen === "play") renderPlay(root, run, handlers);
  else renderWin(root, run, handlers.onAgain);
}
