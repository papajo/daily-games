"use strict";
/* Color Flood Daily — pure logic (Node-importable) + browser wiring at the bottom.
   No network calls, no external requests. */

// ---------- Required lines (word for word from the plan) ----------
const HOOK_LINE = "Flood the whole board in the fewest taps.";
const SHARE_TEXT_BEST = "I flooded today's board in the proven best taps in Color Flood Daily — one board, then it ends. Can you match it?";
const SAME_COLOR_LINE = "Pick a different color - your patch is already that color.";
const REQUIRED_LINES = {
  hook: "Hook (3 seconds): Flood the whole board in the fewest taps — the proven best is printed up front, so you know the target before you start.",
  share: "Share text: I flooded today's board in the proven best taps in Color Flood Daily — one board, then it ends. Can you match it?",
  itch: "The Itch: restlessness at the moment you see a messy patchwork board and want it all one clean color.",
  core: "Core action: tap a color button to flood your patch in 1 tap.",
  next: "Next step: the big button is Play a practice board."
};

// ---------- Colors ----------
// Each color also has a shape symbol, so color is never the only clue.
const COLORS = [
  { name: "Red", symbolName: "circle", glyph: "●", css: "#d64541" },
  { name: "Blue", symbolName: "triangle", glyph: "▲", css: "#3b6fd4" },
  { name: "Green", symbolName: "square", glyph: "■", css: "#3d9e5f" },
  { name: "Yellow", symbolName: "diamond", glyph: "◆", css: "#e3b505" }
];

// ---------- Seeded random ----------
function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Flood rules ----------
// The patch is the connected region (up/down/left/right) of squares that
// share the top-left square's color.
function patchCells(board, size) {
  const color = board[0];
  const seen = new Array(board.length).fill(false);
  const stack = [0];
  seen[0] = true;
  const cells = [];
  while (stack.length) {
    const i = stack.pop();
    cells.push(i);
    const r = Math.floor(i / size), c = i % size;
    const nb = [];
    if (r > 0) nb.push(i - size);
    if (r < size - 1) nb.push(i + size);
    if (c > 0) nb.push(i - 1);
    if (c < size - 1) nb.push(i + 1);
    for (const j of nb) {
      if (!seen[j] && board[j] === color) { seen[j] = true; stack.push(j); }
    }
  }
  return cells;
}
function isFlooded(board) {
  return board.every(v => v === board[0]);
}
// Apply one tap: change the patch to the new color. Connected squares of
// that color join the patch automatically, because the patch is always
// re-derived as the top-left connected region.
function applyTap(board, size, colorIdx) {
  const next = board.slice();
  for (const i of patchCells(board, size)) next[i] = colorIdx;
  return next;
}

// ---------- Breadth-first search (proven best) ----------
// Tries every tap order, shortest first. Returns one shortest color
// sequence that floods the board, or null if none is found within maxDepth.
function solveBoard(board, size, colorCount, maxDepth) {
  if (isFlooded(board)) return [];
  const startKey = board.join(",");
  const visited = new Set([startKey]);
  let frontier = [{ board: board.slice(), seq: [] }];
  while (frontier.length) {
    const nextFrontier = [];
    for (const node of frontier) {
      if (node.seq.length >= (maxDepth || 99)) continue;
      const current = node.board[0];
      for (let c = 0; c < colorCount; c++) {
        if (c === current) continue;
        const nb = applyTap(node.board, size, c);
        const seq = node.seq.concat(c);
        if (isFlooded(nb)) return seq;
        const key = nb.join(",");
        if (!visited.has(key)) { visited.add(key); nextFrontier.push({ board: nb, seq }); }
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

// ---------- Puzzle generation ----------
function generateBoard(rng, size, colorCount) {
  const board = new Array(size * size);
  for (let i = 0; i < board.length; i++) board[i] = Math.floor(rng() * colorCount);
  return board;
}
function makePuzzle(seedText, size, colorCount, minBest, maxBest) {
  const base = hashString(seedText);
  for (let attempt = 0; attempt < 500; attempt++) {
    const rng = mulberry32((base + attempt * 2654435761) >>> 0);
    const board = generateBoard(rng, size, colorCount);
    if (isFlooded(board)) continue;
    const solution = solveBoard(board, size, colorCount, maxBest);
    if (!solution) continue;
    if (solution.length < minBest || solution.length > maxBest) continue;
    return { size, colorCount, board, solution, best: solution.length, attempt };
  }
  return null;
}
function utcDateString(date) {
  const d = date || new Date();
  return d.toISOString().slice(0, 10);
}
// Daily board: 6 by 6, 4 colors, proven best kept between 6 and 10 taps.
function dailyPuzzle(dateStr) {
  return makePuzzle("daily:" + dateStr, 6, 4, 6, 10);
}
const PRACTICE_SIZES = {
  small: { size: 5, colorCount: 3, label: "Small (5 by 5, 3 colors)" },
  medium: { size: 6, colorCount: 4, label: "Medium (6 by 6, 4 colors)" },
  large: { size: 7, colorCount: 4, label: "Large (7 by 7, 4 colors)" }
};
function practicePuzzle(sizeKey, counter) {
  const p = PRACTICE_SIZES[sizeKey];
  return makePuzzle("practice:" + sizeKey + ":" + counter, p.size, p.colorCount, 1, 14);
}

// ---------- Game state ----------
function newGame(puzzle, kind, key) {
  return {
    kind, key,
    size: puzzle.size,
    colorCount: puzzle.colorCount,
    board: puzzle.board.slice(),
    startBoard: puzzle.board.slice(),
    solution: puzzle.solution.slice(),
    best: puzzle.best,
    taps: 0,
    history: [],
    hintsLeft: 2,
    won: false
  };
}
function tapColor(state, colorIdx) {
  if (state.won) return { ok: false, message: "The day is finished." };
  if (colorIdx === state.board[0]) return { ok: false, message: SAME_COLOR_LINE };
  state.history.push(state.board.slice());
  state.board = applyTap(state.board, state.size, colorIdx);
  state.taps += 1;
  if (isFlooded(state.board)) state.won = true;
  return { ok: true, message: state.won ? "The whole board is one color. The day is finished." : "" };
}
function undo(state) {
  if (state.won || state.history.length === 0) return { ok: false, message: "Nothing to undo." };
  state.board = state.history.pop();
  state.taps -= 1;
  return { ok: true, message: "" };
}
function restart(state) {
  state.board = state.startBoard.slice();
  state.history = [];
  state.taps = 0;
  state.won = false;
  return { ok: true, message: "" };
}
// A hint runs a fresh search from the current board and names the next
// color on a shortest finishing sequence. Spent only when it names one.
function useHint(state) {
  if (state.won) return { ok: false, message: "The day is finished.", colorIdx: null };
  if (state.hintsLeft <= 0) return { ok: false, message: "No hints left.", colorIdx: null };
  const seq = solveBoard(state.board, state.size, state.colorCount, 99);
  if (!seq || seq.length === 0) return { ok: false, message: "The day is finished.", colorIdx: null };
  state.hintsLeft -= 1;
  return { ok: true, message: "Next, tap " + COLORS[seq[0]].name + ".", colorIdx: seq[0] };
}
// Share card: only after a win, never shows the color sequence.
function shareCard(state) {
  if (!state.won) return null;
  let text;
  if (state.taps === state.best) {
    text = SHARE_TEXT_BEST;
  } else {
    text = "I flooded today's board in " + state.taps + " taps in Color Flood Daily — proven best is " + state.best + ". Can you match it?";
  }
  return { taps: state.taps, best: state.best, text };
}

// ---------- Save / load (tamper-checked) ----------
function checksum(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
function freshSave() {
  return { version: 1, finishedDays: {}, settings: { bigText: false, adsRemoved: false }, practiceCounter: 0 };
}
function serializeSave(save) {
  const payload = JSON.stringify(save);
  return JSON.stringify({ payload, check: checksum(payload) });
}
function parseSave(str) {
  try {
    const outer = JSON.parse(str);
    if (!outer || typeof outer.payload !== "string" || outer.check !== checksum(outer.payload)) return null;
    const save = JSON.parse(outer.payload);
    if (!save || save.version !== 1 || typeof save.finishedDays !== "object" || !save.settings) return null;
    return save;
  } catch (e) {
    return null;
  }
}

// ---------- Exports for Node tests ----------
const API = {
  HOOK_LINE, SHARE_TEXT_BEST, SAME_COLOR_LINE, REQUIRED_LINES, COLORS,
  hashString, patchCells, isFlooded, applyTap, solveBoard,
  dailyPuzzle, practicePuzzle, PRACTICE_SIZES,
  newGame, tapColor, undo, restart, useHint, shareCard,
  freshSave, serializeSave, parseSave, utcDateString
};
if (typeof module !== "undefined" && module.exports) module.exports = API;

// ---------- Browser wiring ----------
if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const SAVE_KEY = "color-flood-daily-save";
  let save = freshSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) save = parseSave(raw) || freshSave();
  } catch (e) { save = freshSave(); }
  let game = null;

  function persist() {
    try { localStorage.setItem(SAVE_KEY, serializeSave(save)); } catch (e) {}
  }
  function show(screenId) {
    for (const id of ["homeScreen", "gameScreen", "monthScreen"]) {
      $(id).style.display = id === screenId ? "block" : "none";
    }
    window.scrollTo(0, 0);
  }
  function applyBigText() {
    document.body.classList.toggle("big", !!save.settings.bigText);
    $("bigTextToggle").checked = !!save.settings.bigText;
  }
  function renderBoard() {
    const wrap = $("board");
    wrap.innerHTML = "";
    wrap.style.gridTemplateColumns = "repeat(" + game.size + ", 1fr)";
    const patch = new Set(patchCells(game.board, game.size));
    game.board.forEach((c, i) => {
      const cell = document.createElement("div");
      cell.className = "cell" + (patch.has(i) ? " patch" : "");
      cell.style.background = COLORS[c].css;
      cell.textContent = COLORS[c].glyph;
      wrap.appendChild(cell);
    });
    const btns = $("colorButtons");
    btns.innerHTML = "";
    for (let c = 0; c < game.colorCount; c++) {
      const b = document.createElement("button");
      b.className = "colorBtn";
      b.style.background = COLORS[c].css;
      b.textContent = COLORS[c].glyph + " " + COLORS[c].name;
      b.disabled = game.won;
      b.addEventListener("click", () => {
        const r = tapColor(game, c);
        $("resultLine").textContent = r.message;
        afterMove();
      });
      btns.appendChild(b);
    }
    $("gameTitle").textContent = game.kind === "daily" ? "Today's board" : "Practice board";
    $("tapsLine").textContent = "Taps taken: " + game.taps + " · Proven best: " + game.best + " · Hints left: " + game.hintsLeft;
    $("shareCard").style.display = "none";
  }
  function afterMove() {
    renderBoard();
    if (game.won) {
      if (game.kind === "daily") {
        save.finishedDays[game.key] = { taps: game.taps, best: game.best };
        persist();
      }
      const card = shareCard(game);
      $("shareText").textContent = card.text;
      $("shareLine").textContent = "You used " + card.taps + " taps. Proven best: " + card.best + ".";
      $("shareCard").style.display = "block";
    }
  }
  function startDaily() {
    const today = utcDateString();
    const puzzle = dailyPuzzle(today);
    game = newGame(puzzle, "daily", today);
    if (save.finishedDays[today]) {
      // A finished day cannot be replayed as the daily; replay the stored
      // solution to show the finished board and its share card.
      for (const c of puzzle.solution) tapColor(game, c);
      game.taps = save.finishedDays[today].taps;
    }
    $("resultLine").textContent = "";
    show("gameScreen");
    renderBoard();
    if (game.won) afterMove();
  }
  function startPractice(sizeKey) {
    save.practiceCounter += 1;
    persist();
    const puzzle = practicePuzzle(sizeKey, save.practiceCounter);
    game = newGame(puzzle, "practice", sizeKey + ":" + save.practiceCounter);
    $("resultLine").textContent = "";
    show("gameScreen");
    renderBoard();
  }
  function renderMonth() {
    const now = new Date();
    const year = now.getFullYear(), month = now.getMonth();
    $("monthTitle").textContent = now.toLocaleString(undefined, { month: "long", year: "numeric" });
    const grid = $("monthGrid");
    grid.innerHTML = "";
    const days = new Date(year, month + 1, 0).getDate();
    for (let d = 1; d <= days; d++) {
      const key = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
      const cell = document.createElement("div");
      cell.className = "day" + (save.finishedDays[key] ? " done" : "");
      cell.textContent = save.finishedDays[key] ? d + " ✓" : String(d);
      grid.appendChild(cell);
    }
    show("monthScreen");
  }
  document.addEventListener("DOMContentLoaded", () => {
    $("hookLine").textContent = HOOK_LINE;
    $("playDailyBtn").addEventListener("click", startDaily);
    $("practiceSmallBtn").addEventListener("click", () => startPractice("small"));
    $("practiceMediumBtn").addEventListener("click", () => startPractice("medium"));
    $("practiceLargeBtn").addEventListener("click", () => startPractice("large"));
    $("monthBtn").addEventListener("click", renderMonth);
    $("monthBackBtn").addEventListener("click", () => show("homeScreen"));
    $("gameHomeBtn").addEventListener("click", () => show("homeScreen"));
    $("practiceBtn").addEventListener("click", () => startPractice("medium"));
    $("hintBtn").addEventListener("click", () => {
      const r = useHint(game);
      $("resultLine").textContent = r.message;
      renderBoard();
    });
    $("undoBtn").addEventListener("click", () => {
      const r = undo(game);
      $("resultLine").textContent = r.message;
      renderBoard();
    });
    $("restartBtn").addEventListener("click", () => { restart(game); $("resultLine").textContent = ""; renderBoard(); });
    $("shareBtn").addEventListener("click", () => {
      const card = shareCard(game);
      if (card && navigator.clipboard) navigator.clipboard.writeText(card.text);
      $("resultLine").textContent = "Share text copied.";
    });
    $("bigTextToggle").addEventListener("change", e => { save.settings.bigText = e.target.checked; persist(); applyBigText(); });
    $("removeAdsBtn").addEventListener("click", () => {
      save.settings.adsRemoved = true;
      persist();
      $("adBox").style.display = "none";
      $("removeAdsBtn").textContent = "Ads removed (test)";
    });
    if (save.settings.adsRemoved) { $("adBox").style.display = "none"; $("removeAdsBtn").textContent = "Ads removed (test)"; }
    applyBigText();
    show("homeScreen");
  });
}
