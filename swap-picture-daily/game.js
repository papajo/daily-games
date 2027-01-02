"use strict";

/* Swap Picture Daily — pure logic first, browser wiring at the bottom.
   The pure logic can be imported by Node for the tests (module.exports). */

// ---------- Required lines (word for word from the plan) ----------
const HOOK_LINE = "Put today's chopped-up picture back together in the proven fewest swaps — the target is printed before you start.";
const HOME_HOOK_LINE = "Put today's chopped-up picture back together in the fewest swaps.";
const SHARE_TEXT = "I rebuilt today's picture in the proven best swaps in Swap Picture Daily — one picture, then it ends. Can you match it?";
const ITCH_LINE = "The Itch: irritation at the moment you see a picture you almost recognize, chopped up and out of place.";
const CORE_ACTION_LINE = "Core action: tap a tile, then tap a second tile to swap them in 2 taps.";
const NEXT_STEP_LINE = "Next step: the big button is Play a practice picture.";
const AD_PLACEHOLDER_TEXT = "Advertisement placeholder — Google AdMob at store stage";
const DAY_FINISHED_LINE = "The day is finished.";

// ---------- Seeded random ----------
function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Permutation helpers ----------
// board[i] is the home index of the tile sitting at position i.
// A tile is home when board[i] === i.
function shuffledPerm(rng, n) {
  const perm = [];
  for (let i = 0; i < n; i++) perm.push(i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = perm[i]; perm[i] = perm[j]; perm[j] = tmp;
  }
  return perm;
}

function isSolved(board) {
  for (let i = 0; i < board.length; i++) if (board[i] !== i) return false;
  return true;
}

// Cycles of the mapping i -> board[i]. Fixed points count as cycles of length 1.
function cyclesOf(board) {
  const n = board.length;
  const seen = new Array(n).fill(false);
  const cycles = [];
  for (let i = 0; i < n; i++) {
    if (seen[i]) continue;
    const cycle = [];
    let cur = i;
    while (!seen[cur]) {
      seen[cur] = true;
      cycle.push(cur);
      cur = board[cur];
    }
    cycles.push(cycle);
  }
  return cycles;
}

// The proven best: fewest swaps = tiles - cycles.
function provenBest(board) {
  return board.length - cyclesOf(board).length;
}

// A stored swap list that sorts the board in exactly provenBest swaps.
// For each cycle [c0, c1, ..., ck], swapping positions (c0, c1), (c0, c2), ...
// in that order puts the whole cycle home.
function provenSolution(board) {
  const swaps = [];
  for (const cycle of cyclesOf(board)) {
    for (let j = 1; j < cycle.length; j++) swaps.push([cycle[0], cycle[j]]);
  }
  return swaps;
}

function applySwap(board, a, b) {
  const next = board.slice();
  const tmp = next[a]; next[a] = next[b]; next[b] = tmp;
  return next;
}

// ---------- Scenes (drawn in code, 400 by 400 canvas, no image files) ----------
const SCENES = [
  {
    name: "Lighthouse",
    draw() {
      return `<rect width="400" height="400" fill="#aee2ff"/><rect y="280" width="400" height="120" fill="#2e7fc2"/>
      <polygon points="40,90 190,150 40,190" fill="#fff6b8" opacity="0.8"/>
      <rect x="168" y="120" width="64" height="180" fill="#ffffff"/><rect x="168" y="170" width="64" height="34" fill="#e23b3b"/><rect x="168" y="238" width="64" height="34" fill="#e23b3b"/>
      <rect x="158" y="88" width="84" height="32" fill="#37474f"/><rect x="182" y="98" width="36" height="22" fill="#ffd94d"/>
      <path d="M0 300 Q 50 285 100 300 T 200 300 T 300 300 T 400 300 V 400 H 0 Z" fill="#4da3dd"/>`;
    },
  },
  {
    name: "Cat",
    draw() {
      return `<rect width="400" height="400" fill="#ffe9c9"/>
      <polygon points="90,150 120,60 180,120" fill="#f39c3d"/><polygon points="310,150 280,60 220,120" fill="#f39c3d"/>
      <polygon points="105,140 122,85 160,118" fill="#ffb3b3"/><polygon points="295,140 278,85 240,118" fill="#ffb3b3"/>
      <circle cx="200" cy="230" r="130" fill="#f6a83f"/>
      <circle cx="150" cy="215" r="14" fill="#263238"/><circle cx="250" cy="215" r="14" fill="#263238"/>
      <polygon points="188,258 212,258 200,272" fill="#e56b6b"/>
      <path d="M200 272 Q 185 288 168 280 M200 272 Q 215 288 232 280" stroke="#263238" stroke-width="5" fill="none"/>
      <path d="M60 240 H 130 M66 268 L 128 262 M340 240 H 270 M334 268 L 272 262" stroke="#8d6e63" stroke-width="5"/>`;
    },
  },
  {
    name: "Rocket",
    draw() {
      return `<rect width="400" height="400" fill="#1d2a5e"/>
      <circle cx="60" cy="60" r="4" fill="#ffffff"/><circle cx="330" cy="50" r="5" fill="#ffffff"/><circle cx="360" cy="150" r="4" fill="#ffffff"/><circle cx="40" cy="200" r="4" fill="#ffffff"/><circle cx="310" cy="300" r="4" fill="#ffffff"/><circle cx="80" cy="330" r="5" fill="#ffffff"/>
      <polygon points="140,290 200,90 260,290 230,310 170,310" fill="#f5f5f5"/>
      <polygon points="200,90 230,160 170,160" fill="#e23b3b"/>
      <circle cx="200" cy="215" r="26" fill="#7ecbf2"/><circle cx="200" cy="215" r="26" fill="none" stroke="#90a4ae" stroke-width="6"/>
      <polygon points="140,290 105,345 150,330" fill="#e23b3b"/><polygon points="260,290 295,345 250,330" fill="#e23b3b"/>
      <polygon points="178,315 222,315 200,385" fill="#ffb52e"/><polygon points="188,315 212,315 200,355" fill="#ff7847"/>`;
    },
  },
  {
    name: "House",
    draw() {
      return `<rect width="400" height="400" fill="#bfe8ff"/><circle cx="330" cy="70" r="38" fill="#ffd94d"/>
      <rect y="310" width="400" height="90" fill="#7cc46a"/>
      <rect x="110" y="190" width="180" height="130" fill="#fff3d6"/>
      <polygon points="85,195 200,95 315,195" fill="#c65b39"/>
      <rect x="178" y="245" width="44" height="75" fill="#7a4a2b"/>
      <rect x="128" y="215" width="36" height="36" fill="#7ecbf2"/><rect x="236" y="215" width="36" height="36" fill="#7ecbf2"/>
      <rect x="188" y="120" width="24" height="40" fill="#90a4ae"/>`;
    },
  },
  {
    name: "Tree",
    draw() {
      return `<rect width="400" height="400" fill="#cdeffd"/><rect y="320" width="400" height="80" fill="#7cc46a"/>
      <rect x="182" y="215" width="36" height="115" fill="#8a5a33"/>
      <circle cx="200" cy="150" r="85" fill="#3f9e4d"/><circle cx="130" cy="195" r="55" fill="#4cb25c"/><circle cx="270" cy="195" r="55" fill="#359245"/>
      <circle cx="165" cy="130" r="11" fill="#e23b3b"/><circle cx="235" cy="165" r="11" fill="#e23b3b"/><circle cx="200" cy="200" r="11" fill="#e23b3b"/><circle cx="140" cy="205" r="11" fill="#e23b3b"/><circle cx="262" cy="120" r="11" fill="#e23b3b"/>`;
    },
  },
  {
    name: "Boat",
    draw() {
      return `<rect width="400" height="400" fill="#bfe8ff"/><circle cx="70" cy="65" r="34" fill="#ffd94d"/>
      <rect y="285" width="400" height="115" fill="#2e7fc2"/>
      <polygon points="196,275 196,120 300,275" fill="#ffffff"/><polygon points="204,275 204,160 130,275" fill="#ffdf6b"/>
      <rect x="192" y="105" width="8" height="180" fill="#7a4a2b"/>
      <polygon points="105,285 295,285 262,335 138,335" fill="#c65b39"/>
      <path d="M0 320 Q 50 305 100 320 T 200 320 T 300 320 T 400 320" stroke="#7ecbf2" stroke-width="8" fill="none"/>`;
    },
  },
  {
    name: "Sunflower",
    draw() {
      return `<rect width="400" height="400" fill="#bfe8ff"/><rect y="330" width="400" height="70" fill="#7cc46a"/>
      <path d="M200 400 V 235" stroke="#359245" stroke-width="14"/>
      <path d="M200 320 Q 150 295 125 320 Q 160 345 200 335" fill="#4cb25c"/>
      <g fill="#ffb52e"><circle cx="200" cy="105" r="26"/><circle cx="255" cy="125" r="26"/><circle cx="272" cy="180" r="26"/><circle cx="248" cy="228" r="26"/><circle cx="200" cy="245" r="26"/><circle cx="152" cy="228" r="26"/><circle cx="128" cy="180" r="26"/><circle cx="145" cy="125" r="26"/></g>
      <circle cx="200" cy="175" r="52" fill="#7a4a2b"/><circle cx="185" cy="165" r="6" fill="#5d3a1f"/><circle cx="215" cy="185" r="6" fill="#5d3a1f"/><circle cx="205" cy="155" r="6" fill="#5d3a1f"/><circle cx="190" cy="190" r="6" fill="#5d3a1f"/>`;
    },
  },
  {
    name: "Fish",
    draw() {
      return `<rect width="400" height="400" fill="#2e7fc2"/><rect width="400" height="90" fill="#4da3dd"/>
      <ellipse cx="185" cy="215" rx="120" ry="72" fill="#ff8c42"/>
      <polygon points="295,215 360,160 360,270" fill="#f6a83f"/>
      <path d="M120 150 Q 200 120 285 165" stroke="#e56b2e" stroke-width="10" fill="none"/>
      <circle cx="140" cy="200" r="13" fill="#263238"/><circle cx="144" cy="196" r="4" fill="#ffffff"/>
      <path d="M215 262 Q 235 245 255 262" stroke="#e56b2e" stroke-width="6" fill="none"/>
      <circle cx="70" cy="130" r="12" fill="#bfe8ff" opacity="0.8"/><circle cx="95" cy="95" r="8" fill="#bfe8ff" opacity="0.8"/><circle cx="330" cy="320" r="10" fill="#bfe8ff" opacity="0.8"/>`;
    },
  },
  {
    name: "Mountain",
    draw() {
      return `<rect width="400" height="400" fill="#cdeffd"/><circle cx="60" cy="60" r="32" fill="#ffd94d"/>
      <rect y="330" width="400" height="70" fill="#8fae94"/>
      <polygon points="-20,340 130,140 280,340" fill="#78909c"/><polygon points="130,140 168,190 148,205 128,182 108,205 92,190" fill="#ffffff"/>
      <polygon points="140,340 290,105 430,340" fill="#607d8b"/><polygon points="290,105 332,160 312,178 292,148 272,178 252,160" fill="#ffffff"/>`;
    },
  },
  {
    name: "Kite",
    draw() {
      return `<rect width="400" height="400" fill="#bfe8ff"/>
      <ellipse cx="80" cy="80" rx="55" ry="22" fill="#ffffff"/><ellipse cx="320" cy="300" rx="60" ry="24" fill="#ffffff"/>
      <polygon points="200,45 275,150 200,265 125,150" fill="#e23b3b"/>
      <polygon points="200,45 275,150 200,150" fill="#ffb52e"/><polygon points="200,150 200,265 125,150" fill="#ffb52e"/>
      <path d="M200 265 Q 160 310 205 330 Q 245 348 215 385" stroke="#37474f" stroke-width="4" fill="none"/>
      <polygon points="182,308 205,300 200,322" fill="#e23b3b"/><polygon points="222,338 242,332 234,352" fill="#ffb52e"/>`;
    },
  },
  {
    name: "Apple",
    draw() {
      return `<rect width="400" height="400" fill="#fdf3d8"/>
      <path d="M200 120 C 150 70 60 105 60 200 C 60 300 130 360 200 340 C 270 360 340 300 340 200 C 340 105 250 70 200 120 Z" fill="#e23b3b"/>
      <path d="M200 120 C 195 85 210 60 235 48" stroke="#7a4a2b" stroke-width="12" fill="none"/>
      <path d="M232 52 Q 290 20 305 70 Q 262 100 232 52 Z" fill="#3f9e4d"/>
      <ellipse cx="135" cy="185" rx="24" ry="42" fill="#ff8a80" opacity="0.7"/>`;
    },
  },
  {
    name: "Owl",
    draw() {
      return `<rect width="400" height="400" fill="#27355e"/><circle cx="345" cy="55" r="26" fill="#f5f0c9"/>
      <circle cx="60" cy="70" r="4" fill="#ffffff"/><circle cx="110" cy="40" r="3" fill="#ffffff"/><circle cx="300" cy="130" r="3" fill="#ffffff"/>
      <rect x="40" y="318" width="320" height="16" rx="8" fill="#7a4a2b"/>
      <ellipse cx="200" cy="215" rx="95" ry="115" fill="#8a5a33"/>
      <ellipse cx="200" cy="245" rx="58" ry="72" fill="#d9b98c"/>
      <polygon points="118,140 140,95 172,128" fill="#8a5a33"/><polygon points="282,140 260,95 228,128" fill="#8a5a33"/>
      <circle cx="163" cy="185" r="26" fill="#ffffff"/><circle cx="237" cy="185" r="26" fill="#ffffff"/>
      <circle cx="163" cy="185" r="11" fill="#263238"/><circle cx="237" cy="185" r="11" fill="#263238"/>
      <polygon points="188,215 212,215 200,232" fill="#ffb52e"/>`;
    },
  },
];

// ---------- Puzzle generation ----------
const DAILY_BAND = { min: 4, max: 6 };
const PRACTICE_SIZES = {
  small: { label: "Small (2 by 3)", rows: 2, cols: 3, band: { min: 2, max: 4 } },
  medium: { label: "Medium (3 by 3)", rows: 3, cols: 3, band: { min: 4, max: 6 } },
  large: { label: "Large (4 by 4)", rows: 4, cols: 4, band: { min: 8, max: 13 } },
};

function generateFromSeed(seedText, n, band) {
  for (let attempt = 0; attempt < 10000; attempt++) {
    const rng = mulberry32(hashSeed(seedText + ":" + attempt));
    const board = shuffledPerm(rng, n);
    const best = provenBest(board);
    if (best >= band.min && best <= band.max) {
      return { board, best, solution: provenSolution(board), attempt };
    }
  }
  throw new Error("Could not generate a puzzle inside the band for seed " + seedText);
}

function dailyPuzzle(dateStr) {
  const sceneIndex = hashSeed("scene:" + dateStr) % SCENES.length;
  const gen = generateFromSeed("daily:" + dateStr, 9, DAILY_BAND);
  return {
    kind: "daily",
    dateStr,
    rows: 3,
    cols: 3,
    sceneIndex,
    board: gen.board,
    best: gen.best,
    solution: gen.solution,
  };
}

function practicePuzzle(sizeKey, counter) {
  const size = PRACTICE_SIZES[sizeKey];
  if (!size) throw new Error("Unknown practice size " + sizeKey);
  const n = size.rows * size.cols;
  const sceneIndex = hashSeed("practice-scene:" + sizeKey + ":" + counter) % SCENES.length;
  const gen = generateFromSeed("practice:" + sizeKey + ":" + counter, n, size.band);
  return {
    kind: "practice",
    sizeKey,
    counter,
    rows: size.rows,
    cols: size.cols,
    sceneIndex,
    board: gen.board,
    best: gen.best,
    solution: gen.solution,
  };
}

// ---------- Game state and the real tap rules ----------
function createGame(puzzle) {
  return {
    puzzle,
    board: puzzle.board.slice(),
    swaps: 0,
    hintsLeft: 2,
    marked: -1,
    history: [],
    won: false,
    resultLine: "",
  };
}

function tapTile(state, pos) {
  if (state.won) return state;
  if (pos < 0 || pos >= state.board.length) return state;
  if (state.marked === -1) {
    state.marked = pos;
    return state;
  }
  if (state.marked === pos) {
    state.marked = -1;
    return state;
  }
  const a = state.marked;
  state.board = applySwap(state.board, a, pos);
  state.history.push([a, pos]);
  state.swaps += 1;
  state.marked = -1;
  if (isSolved(state.board)) {
    state.won = true;
    state.resultLine = "Picture complete! You used " + state.swaps + " swaps. Proven best: " + state.puzzle.best + ".";
  }
  return state;
}

function undo(state) {
  if (state.history.length === 0) return state;
  const last = state.history.pop();
  state.board = applySwap(state.board, last[0], last[1]);
  state.swaps -= 1;
  state.marked = -1;
  if (state.won && !isSolved(state.board)) state.won = false;
  return state;
}

function rowCol(pos, cols) {
  return { row: Math.floor(pos / cols) + 1, col: (pos % cols) + 1 };
}

// A hint names two tiles in the same cycle of the current board.
function hintPair(board) {
  for (const cycle of cyclesOf(board)) {
    if (cycle.length >= 2) return [cycle[0], cycle[1]];
  }
  return null;
}

function useHint(state) {
  if (state.won) {
    return { spent: false, message: DAY_FINISHED_LINE };
  }
  if (state.hintsLeft <= 0) {
    return { spent: false, message: "No hints left." };
  }
  const pair = hintPair(state.board);
  if (!pair) {
    return { spent: false, message: DAY_FINISHED_LINE };
  }
  state.hintsLeft -= 1;
  const a = rowCol(pair[0], state.puzzle.cols);
  const b = rowCol(pair[1], state.puzzle.cols);
  return {
    spent: true,
    message: "Swap the tile in row " + a.row + ", column " + a.col +
      " with the tile in row " + b.row + ", column " + b.col + ".",
  };
}

// ---------- Share card ----------
function shareCardFor(state) {
  if (!state.won) return null;
  if (state.swaps <= state.puzzle.best) {
    return { swaps: state.swaps, best: state.puzzle.best, text: SHARE_TEXT };
  }
  return {
    swaps: state.swaps,
    best: state.puzzle.best,
    text: "I rebuilt today's picture in " + state.swaps + " swaps in Swap Picture Daily — proven best was " +
      state.puzzle.best + ". Can you match it?",
  };
}

// ---------- Save / load (checksummed; a tampered save is refused) ----------
const SAVE_KEY = "swapPictureDailySaveV1";

function freshSave() {
  return {
    finishedDays: {},
    settings: { bigText: false, adsRemoved: false },
    practiceCounter: 0,
  };
}

function checksum(text) {
  let h = 5381 >>> 0;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

function serializeSave(save) {
  const body = JSON.stringify(save);
  return JSON.stringify({ body, check: checksum(body) });
}

function deserializeSave(text) {
  if (typeof text !== "string" || text.length === 0) return null;
  let outer;
  try { outer = JSON.parse(text); } catch (e) { return null; }
  if (!outer || typeof outer.body !== "string" || outer.check !== checksum(outer.body)) return null;
  let save;
  try { save = JSON.parse(outer.body); } catch (e) { return null; }
  if (!save || typeof save !== "object") return null;
  if (!save.finishedDays || typeof save.finishedDays !== "object") return null;
  if (!save.settings || typeof save.settings.bigText !== "boolean" || typeof save.settings.adsRemoved !== "boolean") return null;
  if (typeof save.practiceCounter !== "number" || !(save.practiceCounter >= 0)) return null;
  for (const key of Object.keys(save.finishedDays)) {
    const d = save.finishedDays[key];
    if (!d || typeof d.swaps !== "number" || typeof d.best !== "number" || typeof d.sceneIndex !== "number") return null;
  }
  return save;
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const save = deserializeSave(raw);
    return save || freshSave();
  } catch (e) {
    return freshSave();
  }
}

function storeSave(save) {
  try { localStorage.setItem(SAVE_KEY, serializeSave(save)); } catch (e) { /* storage full or blocked */ }
}

// ---------- Date helpers ----------
function utcDateStr(date) {
  return date.toISOString().slice(0, 10);
}

const api = {
  HOOK_LINE, HOME_HOOK_LINE, SHARE_TEXT, ITCH_LINE, CORE_ACTION_LINE, NEXT_STEP_LINE,
  AD_PLACEHOLDER_TEXT, DAY_FINISHED_LINE,
  hashSeed, mulberry32, shuffledPerm, isSolved, cyclesOf, provenBest, provenSolution, applySwap,
  SCENES, DAILY_BAND, PRACTICE_SIZES, generateFromSeed, dailyPuzzle, practicePuzzle,
  createGame, tapTile, undo, rowCol, hintPair, useHint, shareCardFor,
  SAVE_KEY, freshSave, serializeSave, deserializeSave, utcDateStr,
};
if (typeof module !== "undefined" && module.exports) module.exports = api;

// ---------- Browser wiring ----------
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  let save = loadSave();
  let state = null;
  let currentScreen = "home";

  function applySettings() {
    document.body.classList.toggle("big-text", !!save.settings.bigText);
    $("bigTextToggle").checked = !!save.settings.bigText;
    $("adBox").style.display = save.settings.adsRemoved ? "none" : "block";
    $("removeAdsBtn").textContent = save.settings.adsRemoved
      ? "Ads removed (test) — tap to bring the placeholder back"
      : "Remove ads — $4.99 (test button, nothing is charged)";
  }

  function show(screen) {
    currentScreen = screen;
    for (const name of ["home", "game", "how", "month"]) {
      $("screen-" + name).style.display = name === screen ? "block" : "none";
    }
    if (screen === "month") renderMonth();
    if (screen === "home") renderHome();
  }

  function renderHome() {
    const today = utcDateStr(new Date());
    const done = save.finishedDays[today];
    $("playDailyBtn").textContent = done ? "See today's finished picture" : "Play Today's Picture";
    $("homeStatus").textContent = done
      ? "Today is finished: " + done.swaps + " swaps, proven best " + done.best + "."
      : "Today's picture is waiting. Proven best is printed before you start.";
  }

  function startDaily() {
    const today = utcDateStr(new Date());
    const puzzle = dailyPuzzle(today);
    state = createGame(puzzle);
    const done = save.finishedDays[today];
    if (done) {
      // A finished day cannot be replayed as the daily: show it finished.
      state.board = puzzle.board.slice();
      for (const pair of puzzle.solution) {
        state.board = applySwap(state.board, pair[0], pair[1]);
        state.history.push(pair);
      }
      state.swaps = done.swaps;
      state.history = [];
      state.won = true;
      state.resultLine = "Today is finished: " + done.swaps + " swaps. Proven best: " + done.best + ".";
    }
    show("game");
    renderGame();
  }

  function startPractice(sizeKey) {
    save.practiceCounter += 1;
    storeSave(save);
    state = createGame(practicePuzzle(sizeKey, save.practiceCounter));
    show("game");
    renderGame();
  }

  function renderGame() {
    const p = state.puzzle;
    const scene = SCENES[p.sceneIndex];
    $("gameTitle").textContent = p.kind === "daily"
      ? "Today's picture: " + scene.name
      : "Practice picture: " + scene.name + " (" + PRACTICE_SIZES[p.sizeKey].label + ")";
    $("provenBestLine").textContent = "Proven best: " + p.best + " swaps";
    $("swapsLine").textContent = "Swaps taken: " + state.swaps;
    $("hintsLine").textContent = "Hints left: " + state.hintsLeft;
    $("resultLine").textContent = state.resultLine || "";
    $("hintMessage").textContent = state.hintMessage || "";

    const boardEl = $("board");
    boardEl.innerHTML = "";
    boardEl.style.gridTemplateColumns = "repeat(" + p.cols + ", 1fr)";
    const tileW = 400 / p.cols;
    const tileH = 400 / p.rows;
    state.board.forEach((tile, pos) => {
      const homeRow = Math.floor(tile / p.cols);
      const homeCol = tile % p.cols;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tile" + (state.marked === pos ? " marked" : "") + (state.won ? " won" : "");
      btn.style.aspectRatio = tileW + " / " + tileH;
      btn.setAttribute("aria-label", "Tile at row " + (Math.floor(pos / p.cols) + 1) + ", column " + ((pos % p.cols) + 1) + ", home number " + (tile + 1));
      btn.innerHTML =
        '<svg viewBox="' + (homeCol * tileW) + " " + (homeRow * tileH) + " " + tileW + " " + tileH +
        '" preserveAspectRatio="none" aria-hidden="true">' + scene.draw() + "</svg>" +
        '<span class="home-number">' + (tile + 1) + "</span>";
      btn.addEventListener("click", () => {
        tapTile(state, pos);
        afterMove();
        renderGame();
      });
      boardEl.appendChild(btn);
    });

    const card = shareCardFor(state);
    if (card) {
      $("shareCard").style.display = "block";
      $("shareScene").innerHTML =
        '<svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + scene.draw() + "</svg>";
      $("shareLine").textContent = "Your swaps: " + card.swaps + " — Proven best: " + card.best;
      $("shareText").textContent = card.text;
    } else {
      $("shareCard").style.display = "none";
    }
    $("nextStepBtn").style.display = state.won ? "block" : "none";
  }

  function afterMove() {
    if (state.won && state.puzzle.kind === "daily") {
      const today = state.puzzle.dateStr;
      if (!save.finishedDays[today]) {
        save.finishedDays[today] = {
          swaps: state.swaps,
          best: state.puzzle.best,
          sceneIndex: state.puzzle.sceneIndex,
        };
        storeSave(save);
      }
    }
  }

  function renderMonth() {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth();
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    $("monthTitle").textContent = monthNames[month] + " " + year;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const grid = $("monthGrid");
    grid.innerHTML = "";
    for (let day = 1; day <= daysInMonth; day++) {
      const ds = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
      const done = save.finishedDays[ds];
      const cell = document.createElement("div");
      cell.className = "month-cell" + (done ? " done" : "");
      cell.textContent = done ? day + " ✓ " + SCENES[done.sceneIndex].name : String(day);
      grid.appendChild(cell);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("hookLine").textContent = HOME_HOOK_LINE;
    $("adText").textContent = AD_PLACEHOLDER_TEXT;
    applySettings();
    renderHome();
    show("home");

    $("playDailyBtn").addEventListener("click", startDaily);
    $("practiceSmallBtn").addEventListener("click", () => startPractice("small"));
    $("practiceMediumBtn").addEventListener("click", () => startPractice("medium"));
    $("practiceLargeBtn").addEventListener("click", () => startPractice("large"));
    $("monthBtn").addEventListener("click", () => show("month"));
    $("howBtn").addEventListener("click", () => show("how"));
    $("howBackBtn").addEventListener("click", () => show("home"));
    $("monthBackBtn").addEventListener("click", () => show("home"));
    $("gameBackBtn").addEventListener("click", () => show("home"));
    $("nextStepBtn").addEventListener("click", () => startPractice("medium"));

    $("hintBtn").addEventListener("click", () => {
      const res = useHint(state);
      state.hintMessage = res.message;
      renderGame();
    });
    $("undoBtn").addEventListener("click", () => { undo(state); renderGame(); });
    $("restartBtn").addEventListener("click", () => {
      if (state.puzzle.kind === "daily" && save.finishedDays[state.puzzle.dateStr]) {
        startDaily();
        return;
      }
      state = createGame(state.puzzle);
      renderGame();
    });
    $("shareBtn").addEventListener("click", () => {
      const card = shareCardFor(state);
      if (!card) return;
      const done = () => { $("shareNote").textContent = "Share text copied."; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(card.text).then(done, () => { $("shareNote").textContent = card.text; });
      } else {
        $("shareNote").textContent = card.text;
      }
    });
    $("bigTextToggle").addEventListener("change", () => {
      save.settings.bigText = $("bigTextToggle").checked;
      storeSave(save);
      applySettings();
    });
    $("removeAdsBtn").addEventListener("click", () => {
      save.settings.adsRemoved = !save.settings.adsRemoved;
      storeSave(save);
      applySettings();
    });
  });
}
