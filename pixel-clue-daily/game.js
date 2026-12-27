"use strict";
/* Pixel Clue Daily — pure logic + page wiring.
   Pure logic is separable from the DOM code so Node can import and test it.
   No network calls, no external requests, fully offline. */

// ---------- Required lines (word for word from the plan) ----------
const HOOK_LINE = "Reveal today's hidden pixel picture from number clues alone.";
const SHARE_TEXT = "I revealed today's hidden pixel picture in Pixel Clue Daily.";
const HELP_LINES = [
  "Hook (3 seconds): Reveal today's hidden pixel picture from number clues alone.",
  "Share text: I revealed today's hidden pixel picture in Pixel Clue Daily — 7 by 7, no guessing needed. Can you?",
  "The Itch: curiosity at the moment the morning coffee lands and a blank grid is hiding a picture.",
  "Core action: fill a square in 1 tap.",
  "Next step: the big button is Play a Practice Picture."
];

// ---------- Picture bank ----------
// Each picture: name, colour used when the picture is revealed, and rows of
// "X" (filled) and "." (empty). Daily pictures are 7 by 7. Practice banks
// hold 5 by 5 and 9 by 9 pictures built the same way. A picture is only
// used if the solver proves its clues have exactly one solution and that
// solution is the stored picture (see validatedBank / validatedPractice).

const DAILY_BANK = [
  { name: "Heart", color: "#d43d5a", rows: [
    ".XX.XX.",
    "XXXXXXX",
    "XXXXXXX",
    ".XXXXX.",
    "..XXX..",
    "..XXX..",
    "...X..."
  ]},
  { name: "Cat face", color: "#e08a2e", rows: [
    "XX...XX",
    "XX...XX",
    "XXXXXXX",
    "XX.X.XX",
    "XXXXXXX",
    ".XXXXX.",
    "..XXX.."
  ]},
  { name: "Boat", color: "#2e6fd4", rows: [
    "...X...",
    "...XX..",
    "...XXX.",
    "...XX..",
    "XXXXXXX",
    ".XXXXX.",
    "..XXX.."
  ]},
  { name: "House", color: "#b0562f", rows: [
    "...X...",
    "..XXX..",
    ".XXXXX.",
    "XXXXXXX",
    "XX.X.XX",
    "XX.X.XX",
    "XX.X.XX"
  ]},
  { name: "Tree", color: "#2f9e4f", rows: [
    "...X...",
    "..XXX..",
    ".XXXXX.",
    "XXXXXXX",
    ".XXXXX.",
    "...X...",
    "..XXX.."
  ]},
  { name: "Star", color: "#e0b62e", rows: [
    "...X...",
    "..XXX..",
    "XXXXXXX",
    "XXXXXXX",
    ".XX.XX.",
    ".X.X.X.",
    "X..X..X"
  ]},
  { name: "Fish", color: "#2ea8c9", rows: [
    "X......",
    "XX...X.",
    "XXX.XXX",
    "XXXXXXX",
    "XXX.XXX",
    "XX...X.",
    "X......"
  ]},
  { name: "Rocket", color: "#7a4fd0", rows: [
    "...X...",
    "..XXX..",
    "..XXX..",
    ".XXXXX.",
    ".XXXXX.",
    "..X.X..",
    ".X...X."
  ]},
  { name: "Apple", color: "#c9332e", rows: [
    "...X...",
    "..XX...",
    ".XXXXX.",
    "XXXXXXX",
    "XXXXXXX",
    ".XXXXX.",
    "..XXX.."
  ]},
  { name: "Key", color: "#c9a227", rows: [
    "XXX....",
    "X..X...",
    "XXX.XXX",
    "....X..",
    "....XX.",
    "....X..",
    "....XX."
  ]},
  { name: "Umbrella", color: "#3f7fbf", rows: [
    "..XXX..",
    ".XXXXX.",
    "XXXXXXX",
    "...X...",
    "...X...",
    "X..X...",
    ".XX...."
  ]},
  { name: "Flower", color: "#d467b0", rows: [
    ".X.X.X.",
    "..XXX..",
    "X.XXX.X",
    "..XXX..",
    ".X.X.X.",
    "...X...",
    "..XXX.."
  ]}
];

const PRACTICE_BANKS = {
  5: [
    { name: "Heart", color: "#d43d5a", rows: [
      "XX.XX",
      "XXXXX",
      "XXXXX",
      ".XXX.",
      "..X.."
    ]},
    { name: "Star", color: "#e0b62e", rows: [
      "..X..",
      ".XXX.",
      "XXXXX",
      ".X.X.",
      "X...X"
    ]},
    { name: "House", color: "#b0562f", rows: [
      "..X..",
      ".XXX.",
      "XXXXX",
      "XX.XX",
      "XX.XX"
    ]},
    { name: "Tree", color: "#2f9e4f", rows: [
      "..X..",
      ".XXX.",
      "XXXXX",
      "..X..",
      ".XXX."
    ]}
  ],
  9: [
    { name: "Heart", color: "#d43d5a", rows: [
      ".XXX.XXX.",
      "XXXXXXXXX",
      "XXXXXXXXX",
      "XXXXXXXXX",
      ".XXXXXXX.",
      "..XXXXX..",
      "..XXXXX..",
      "...XXX...",
      "....X...."
    ]},
    { name: "House", color: "#b0562f", rows: [
      "....X....",
      "...XXX...",
      "..XXXXX..",
      ".XXXXXXX.",
      "XXXXXXXXX",
      "XXX.X.XXX",
      "XXX.X.XXX",
      "XXX.X.XXX",
      "XXX.X.XXX"
    ]},
    { name: "Tree", color: "#2f9e4f", rows: [
      "....X....",
      "...XXX...",
      "..XXXXX..",
      ".XXXXXXX.",
      "XXXXXXXXX",
      ".XXXXXXX.",
      "....X....",
      "....X....",
      "..XXXXX.."
    ]},
    { name: "Rocket", color: "#7a4fd0", rows: [
      "....X....",
      "...XXX...",
      "...XXX...",
      "..XXXXX..",
      "..XXXXX..",
      ".XXXXXXX.",
      ".XX.X.XX.",
      ".X..X..X.",
      "....X...."
    ]}
  ]
};

// ---------- Small helpers ----------

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function utcDateString(date) {
  const d = date || new Date();
  return d.toISOString().slice(0, 10); // YYYY-MM-DD in UTC
}

function parsePicture(entry) {
  return entry.rows.map(row => row.split("").map(ch => (ch === "X" ? 1 : 0)));
}

function gridsEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let r = 0; r < a.length; r++) {
    if (a[r].length !== b[r].length) return false;
    for (let c = 0; c < a[r].length; c++) if (a[r][c] !== b[r][c]) return false;
  }
  return true;
}

// ---------- Clue counting (always counted from the stored picture) ----------

function cluesForLine(line) {
  const clues = [];
  let run = 0;
  for (const v of line) {
    if (v === 1) run++;
    else if (run > 0) { clues.push(run); run = 0; }
  }
  if (run > 0) clues.push(run);
  return clues.length ? clues : [0];
}

function pictureClues(grid) {
  const size = grid.length;
  const rowClues = grid.map(row => cluesForLine(row));
  const colClues = [];
  for (let c = 0; c < size; c++) {
    const col = [];
    for (let r = 0; r < size; r++) col.push(grid[r][c]);
    colClues.push(cluesForLine(col));
  }
  return { rowClues, colClues };
}

// ---------- Unique-solution solver ----------
// Generate every 0/1 pattern of the given length that matches a clue list.
function linePatterns(clues, length) {
  const runs = clues.filter(n => n > 0);
  if (runs.length === 0) return [new Array(length).fill(0)];
  const out = [];
  function minAfter(i) {
    let s = 0;
    for (let j = i + 1; j < runs.length; j++) s += runs[j] + 1;
    return s;
  }
  function rec(i, built) {
    if (i === runs.length) {
      const row = built.slice();
      while (row.length < length) row.push(0);
      out.push(row);
      return;
    }
    const need = runs[i] + minAfter(i);
    for (let start = built.length; start + need <= length; start++) {
      const next = built.slice();
      while (next.length < start) next.push(0);
      for (let k = 0; k < runs[i]; k++) next.push(1);
      if (i < runs.length - 1) next.push(0);
      rec(i + 1, next);
    }
  }
  rec(0, []);
  return out;
}

// Find up to `limit` solutions for the given clues. Returns an array of grids.
function solvePuzzle(rowClues, colClues, size, limit) {
  const max = limit || 2;
  const rowPats = rowClues.map(c => linePatterns(c, size));
  const colPats = colClues.map(c => linePatterns(c, size));
  if (rowPats.some(p => p.length === 0) || colPats.some(p => p.length === 0)) return [];
  const solutions = [];
  const grid = new Array(size);
  function colOk(col, upto) {
    return colPats[col].some(p => {
      for (let r = 0; r <= upto; r++) if (p[r] !== grid[r][col]) return false;
      return true;
    });
  }
  function dfs(r) {
    if (solutions.length >= max) return;
    if (r === size) { solutions.push(grid.map(row => row.slice())); return; }
    for (const pat of rowPats[r]) {
      grid[r] = pat;
      let ok = true;
      for (let c = 0; c < size; c++) if (!colOk(c, r)) { ok = false; break; }
      if (ok) dfs(r + 1);
      if (solutions.length >= max) return;
    }
  }
  dfs(0);
  return solutions;
}

// A picture passes only if its clues have exactly one solution, and that
// solution is the stored picture itself.
function picturePasses(entry) {
  const grid = parsePicture(entry);
  const size = grid.length;
  const { rowClues, colClues } = pictureClues(grid);
  const solutions = solvePuzzle(rowClues, colClues, size, 2);
  return solutions.length === 1 && gridsEqual(solutions[0], grid);
}

let _validDaily = null;
function validatedDailyBank() {
  if (!_validDaily) _validDaily = DAILY_BANK.filter(picturePasses);
  return _validDaily;
}

const _validPractice = {};
function validatedPracticeBank(size) {
  if (!_validPractice[size]) {
    _validPractice[size] = (PRACTICE_BANKS[size] || []).filter(picturePasses);
  }
  return _validPractice[size];
}

// ---------- Daily and practice picks ----------

function dailyEntry(dateStr) {
  const bank = validatedDailyBank();
  const idx = hashString("daily:" + dateStr) % bank.length;
  return bank[idx];
}

function practiceEntry(size, n) {
  if (size === 7) {
    const bank = validatedDailyBank();
    return bank[hashString("practice:7:" + n) % bank.length];
  }
  const bank = validatedPracticeBank(size);
  return bank[hashString("practice:" + size + ":" + n) % bank.length];
}

// ---------- Game state ----------
// Cell values: 0 = blank, 1 = filled, 2 = marked known-empty.

function createGame(entry, meta) {
  const grid = parsePicture(entry);
  const { rowClues, colClues } = pictureClues(grid);
  const size = grid.length;
  return {
    name: entry.name,
    color: entry.color,
    size,
    picture: grid,
    rowClues,
    colClues,
    cells: Array.from({ length: size }, () => new Array(size).fill(0)),
    hintsLeft: 2,
    won: false,
    mode: (meta && meta.mode) || "daily",
    dateStr: (meta && meta.dateStr) || null
  };
}

function filledMatches(state) {
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      const filled = state.cells[r][c] === 1;
      if (filled !== (state.picture[r][c] === 1)) return false;
    }
  }
  return true;
}

// Tap cycle: blank -> filled -> marked -> blank. Returns a plain message.
function tapCell(state, r, c) {
  if (state.won) return "That picture is finished.";
  if (r < 0 || c < 0 || r >= state.size || c >= state.size) return "Outside the grid.";
  state.cells[r][c] = (state.cells[r][c] + 1) % 3;
  if (filledMatches(state)) {
    state.won = true;
    return "You revealed the " + state.name + "!";
  }
  return "";
}

function restartGame(state) {
  if (state.won) return "That picture is finished.";
  state.cells = Array.from({ length: state.size }, () => new Array(state.size).fill(0));
  return "Grid cleared.";
}

function rowStarted(state, r) {
  return state.cells[r].some(v => v !== 0);
}
function colStarted(state, c) {
  for (let r = 0; r < state.size; r++) if (state.cells[r][c] !== 0) return true;
  return false;
}

// A hint names one square that is filled in the stored solution and still
// blank, from a row or column the player has started. It never fills a
// square. After a win, or with none left, it changes nothing.
function useHint(state) {
  if (state.won) return { message: "The picture is finished — no hint needed.", spent: false };
  if (state.hintsLeft <= 0) return { message: "No hints left for this picture.", spent: false };
  for (let r = 0; r < state.size; r++) {
    for (let c = 0; c < state.size; c++) {
      if (state.picture[r][c] === 1 && state.cells[r][c] === 0 &&
          (rowStarted(state, r) || colStarted(state, c))) {
        state.hintsLeft--;
        return {
          message: "Hint: row " + (r + 1) + ", column " + (c + 1) + " is filled.",
          spent: true, row: r, col: c
        };
      }
    }
  }
  return { message: "Start a row or column first, then ask for a hint.", spent: false };
}

function shareData(state) {
  if (!state.won) return null;
  return { text: SHARE_TEXT, name: state.name, color: state.color, picture: state.picture };
}

// ---------- Save / load (device only) ----------

function serializeGame(state) {
  return JSON.stringify({
    name: state.name, color: state.color, size: state.size,
    picture: state.picture, cells: state.cells,
    hintsLeft: state.hintsLeft, won: state.won,
    mode: state.mode, dateStr: state.dateStr
  });
}

function deserializeGame(json) {
  const o = JSON.parse(json);
  const { rowClues, colClues } = pictureClues(o.picture);
  return {
    name: o.name, color: o.color, size: o.size,
    picture: o.picture, rowClues, colClues,
    cells: o.cells, hintsLeft: o.hintsLeft, won: o.won,
    mode: o.mode, dateStr: o.dateStr
  };
}

const RECORDS_KEY = "pixel-clue-daily-records";

function loadRecords(storage) {
  try {
    const raw = storage.getItem(RECORDS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function saveRecord(storage, dateStr, entry) {
  const records = loadRecords(storage);
  records[dateStr] = { name: entry.name, color: entry.color, picture: parsePicture(entry) };
  storage.setItem(RECORDS_KEY, JSON.stringify(records));
  return records;
}

function serializeRecords(records) {
  return JSON.stringify(records);
}

function deserializeRecords(json) {
  return JSON.parse(json);
}

// ---------- Exports for Node tests ----------

const api = {
  HOOK_LINE, SHARE_TEXT, HELP_LINES,
  DAILY_BANK, PRACTICE_BANKS,
  hashString, utcDateString, parsePicture, gridsEqual,
  cluesForLine, pictureClues, linePatterns, solvePuzzle, picturePasses,
  validatedDailyBank, validatedPracticeBank,
  dailyEntry, practiceEntry,
  createGame, tapCell, restartGame, useHint, filledMatches, shareData,
  serializeGame, deserializeGame,
  RECORDS_KEY, loadRecords, saveRecord, serializeRecords, deserializeRecords
};
if (typeof module !== "undefined" && module.exports) module.exports = api;

// ---------- Page wiring (browser only) ----------

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  let state = null;
  let practiceCount = 0;
  try { practiceCount = parseInt(localStorage.getItem("pixel-clue-daily-practice-count") || "0", 10) || 0; } catch (e) {}

  function storage() { return localStorage; }

  function showScreen(name) {
    for (const s of ["home", "game", "month"]) {
      $(s + "-screen").style.display = (s === name) ? "block" : "none";
    }
  }

  function miniPicture(container, picture, color, cellPx) {
    container.innerHTML = "";
    const size = picture.length;
    const wrap = document.createElement("div");
    wrap.style.display = "grid";
    wrap.style.gridTemplateColumns = "repeat(" + size + ", " + cellPx + "px)";
    wrap.style.gap = "1px";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const d = document.createElement("div");
        d.style.width = cellPx + "px";
        d.style.height = cellPx + "px";
        d.style.background = picture[r][c] === 1 ? color : "#e8e4da";
        wrap.appendChild(d);
      }
    }
    container.appendChild(wrap);
  }

  function renderGame() {
    const size = state.size;
    $("game-title").textContent = state.mode === "daily" ? "Today's picture" : "Practice picture";
    $("hints-line").textContent = "Hints left: " + state.hintsLeft;
    $("result-line").textContent = state.won ? "You revealed the " + state.name + "!" : "";
    const grid = $("grid");
    grid.innerHTML = "";
    grid.style.gridTemplateColumns = "auto repeat(" + size + ", 44px)";
    // Corner cell
    const corner = document.createElement("div");
    grid.appendChild(corner);
    // Column clues
    for (let c = 0; c < size; c++) {
      const d = document.createElement("div");
      d.className = "clue col-clue";
      d.textContent = state.colClues[c].join("\n");
      grid.appendChild(d);
    }
    for (let r = 0; r < size; r++) {
      const rc = document.createElement("div");
      rc.className = "clue row-clue";
      rc.textContent = state.rowClues[r].join(" ");
      grid.appendChild(rc);
      for (let c = 0; c < size; c++) {
        const b = document.createElement("button");
        b.className = "cell";
        const v = state.cells[r][c];
        if (state.won && state.picture[r][c] === 1) {
          b.style.background = state.color;
          b.textContent = "";
        } else if (v === 1) {
          b.classList.add("filled");
          b.textContent = "";
        } else if (v === 2) {
          b.classList.add("marked");
          b.textContent = "×";
        } else {
          b.textContent = "";
        }
        b.disabled = state.won;
        b.setAttribute("aria-label", "row " + (r + 1) + " column " + (c + 1));
        (function (rr, cc) {
          b.addEventListener("click", () => {
            const msg = tapCell(state, rr, cc);
            if (state.won && state.mode === "daily" && state.dateStr) {
              saveRecord(storage(), state.dateStr, { name: state.name, color: state.color, rows: state.picture.map(row => row.map(v => (v === 1 ? "X" : ".")).join("")) });
            }
            if (msg && !state.won) $("result-line").textContent = msg;
            renderGame();
          });
        })(r, c);
        grid.appendChild(b);
      }
    }
    // Share card
    const share = shareData(state);
    if (share) {
      $("share-card").style.display = "block";
      $("share-text").textContent = share.text;
      miniPicture($("share-pic"), share.picture, share.color, 22);
    } else {
      $("share-card").style.display = "none";
    }
  }

  function startDaily() {
    const today = utcDateString();
    state = createGame(dailyEntry(today), { mode: "daily", dateStr: today });
    // If today is already finished on this device, show it finished.
    const records = loadRecords(storage());
    if (records[today]) {
      state.cells = state.picture.map(row => row.slice());
      state.won = true;
    }
    showScreen("game");
    renderGame();
  }

  function startPractice(size) {
    practiceCount++;
    try { localStorage.setItem("pixel-clue-daily-practice-count", String(practiceCount)); } catch (e) {}
    state = createGame(practiceEntry(size, practiceCount), { mode: "practice", dateStr: null });
    showScreen("game");
    renderGame();
  }

  function renderMonth() {
    const now = new Date();
    const ym = now.toISOString().slice(0, 7);
    $("month-title").textContent = "Finished pictures — " + ym;
    const records = loadRecords(storage());
    const box = $("month-list");
    box.innerHTML = "";
    const dates = Object.keys(records).filter(d => d.startsWith(ym)).sort();
    if (!dates.length) {
      box.textContent = "No finished pictures this month yet.";
      return;
    }
    for (const d of dates) {
      const item = document.createElement("div");
      item.className = "month-item";
      const label = document.createElement("div");
      label.textContent = d + " — " + records[d].name;
      item.appendChild(label);
      const pic = document.createElement("div");
      miniPicture(pic, records[d].picture, records[d].color, 16);
      item.appendChild(pic);
      box.appendChild(item);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("hook-line").textContent = HOOK_LINE;
    $("help-lines").innerHTML = HELP_LINES.map(l => "<div>" + l + "</div>").join("");
    $("play-daily").addEventListener("click", startDaily);
    document.querySelectorAll(".practice-btn").forEach(btn => {
      btn.addEventListener("click", () => startPractice(parseInt(btn.getAttribute("data-size"), 10)));
    });
    $("month-btn").addEventListener("click", () => { renderMonth(); showScreen("month"); });
    $("month-back").addEventListener("click", () => showScreen("home"));
    $("game-home").addEventListener("click", () => showScreen("home"));
    $("hint-btn").addEventListener("click", () => {
      const res = useHint(state);
      $("result-line").textContent = res.message;
      $("hints-line").textContent = "Hints left: " + state.hintsLeft;
    });
    $("restart-btn").addEventListener("click", () => {
      const msg = restartGame(state);
      $("result-line").textContent = msg;
      renderGame();
    });
    $("remove-ads-btn").addEventListener("click", () => {
      $("remove-ads-note").textContent = "Remove ads is a test button in version 1 — no payment is taken.";
    });
    showScreen("home");
  });
}
