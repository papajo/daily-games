"use strict";
/* Hidden Words Daily — pure logic separable from DOM code.
   Node can import this file; the browser wiring at the bottom is guarded. */

var HOOK_LINE = "Find 3 hidden words, then stop.";
var HOOK_FULL = "Find 3 hidden words, then stop — a word search that ends in about two minutes.";
var SHARE_TEXT = "I found all 3 hidden words in today's Hidden Words Daily — no endless levels, it just ends. Play today's grid with me.";
var WRONG_LINE = "That is not one of today's words.";
var SYMBOLS = ["★", "●", "▲", "◆"];

var WORD_BANK = {
  "Kitchen": ["OVEN", "FORK", "BOWL", "PLATE", "SPOON", "KNIFE", "STOVE", "MIXER", "APRON", "LADLE", "KETTLE", "PANTRY", "GRILL", "BLENDER", "TOASTER"],
  "Garden": ["SEED", "ROSE", "SOIL", "RAKE", "HOSE", "WEED", "TULIP", "BLOOM", "PETAL", "GLOVE", "WATER", "SHOVEL"],
  "Beach": ["SAND", "WAVE", "TIDE", "DUNE", "SHELL", "CORAL", "PEARL", "SHORE", "COAST", "TOWEL", "SUNNY"],
  "Space": ["STAR", "MOON", "MARS", "HARP", "ORBIT", "COMET", "SOLAR", "LUNAR", "VENUS", "PLUTO", "METEOR", "ROCKET", "GALAXY"],
  "Music": ["SONG", "DRUM", "HARP", "FLUTE", "PIANO", "BANJO", "GUITAR", "VIOLIN", "MELODY", "RHYTHM", "CHORUS", "TRUMPET"],
  "Weather": ["RAIN", "SNOW", "WIND", "HAIL", "CLOUD", "STORM", "SUNNY", "FOGGY", "FROST", "MISTY", "BREEZE", "THUNDER"],
  "Animals": ["LION", "BEAR", "WOLF", "FROG", "DUCK", "HORSE", "TIGER", "ZEBRA", "MOUSE", "SNAKE", "EAGLE", "PANDA"]
};
// Remove accidental duplicates across themes (HARP/SUNNY/BEACH words appear once, first theme wins).
(function dedupeBank() {
  var seen = {};
  Object.keys(WORD_BANK).forEach(function (theme) {
    WORD_BANK[theme] = WORD_BANK[theme].filter(function (w) {
      if (seen[w]) return false;
      seen[w] = true;
      return true;
    });
  });
})();

var PRACTICE_SIZES = {
  small: { size: 6, wordCount: 2, label: "Small" },
  medium: { size: 8, wordCount: 3, label: "Medium" },
  large: { size: 10, wordCount: 4, label: "Large" }
};

/* ---------- seeded random ---------- */
function hashString(str) {
  var h = 2166136261 >>> 0;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function makeRng(seedStr) {
  var a = hashString(String(seedStr)) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rng) {
  var out = arr.slice();
  for (var i = out.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

/* ---------- puzzle building (words placed first = proven solution) ---------- */
function tryPlace(grid, size, word, rng) {
  for (var attempt = 0; attempt < 50; attempt++) {
    var dir = rng() < 0.5 ? "across" : "down";
    var maxRow = dir === "down" ? size - word.length : size - 1;
    var maxCol = dir === "across" ? size - word.length : size - 1;
    if (maxRow < 0 || maxCol < 0) return null;
    var row = Math.floor(rng() * (maxRow + 1));
    var col = Math.floor(rng() * (maxCol + 1));
    var ok = true;
    for (var k = 0; k < word.length; k++) {
      var r = dir === "down" ? row + k : row;
      var c = dir === "across" ? col + k : col;
      var cell = grid[r][c];
      if (cell !== null && cell !== word[k]) { ok = false; break; }
    }
    if (!ok) continue;
    for (var m = 0; m < word.length; m++) {
      var rr = dir === "down" ? row + m : row;
      var cc = dir === "across" ? col + m : col;
      grid[rr][cc] = word[m];
    }
    return { word: word, row: row, col: col, dir: dir };
  }
  return null;
}

function createPuzzle(options) {
  var seedStr = options.seedStr;
  var size = options.size;
  var wordCount = options.wordCount;
  var rng = makeRng(seedStr);
  var themeNames = Object.keys(WORD_BANK);
  var theme = themeNames[Math.floor(rng() * themeNames.length)];
  var candidates = shuffle(WORD_BANK[theme], rng);
  var grid = [];
  var r, c;
  for (r = 0; r < size; r++) { grid.push(new Array(size).fill(null)); }
  var placements = [];
  for (var i = 0; i < candidates.length && placements.length < wordCount; i++) {
    var placed = tryPlace(grid, size, candidates[i], rng);
    if (placed) {
      placed.symbol = SYMBOLS[placements.length % SYMBOLS.length];
      placements.push(placed);
    }
  }
  if (placements.length < wordCount) throw new Error("Could not place enough words for seed " + seedStr);
  var letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (r = 0; r < size; r++) {
    for (c = 0; c < size; c++) {
      if (grid[r][c] === null) grid[r][c] = letters[Math.floor(rng() * 26)];
    }
  }
  return {
    seedStr: seedStr,
    size: size,
    theme: theme,
    grid: grid.map(function (rowArr) { return rowArr.join(""); }),
    placements: placements
  };
}

function utcDateString(date) {
  var d = date || new Date();
  return d.toISOString().slice(0, 10);
}
function createDailyPuzzle(dateStr) {
  return createPuzzle({ seedStr: "daily-" + dateStr, size: 8, wordCount: 3 });
}
function createPracticePuzzle(sizeKey, counter) {
  var spec = PRACTICE_SIZES[sizeKey];
  if (!spec) throw new Error("Unknown practice size: " + sizeKey);
  return createPuzzle({ seedStr: "practice-" + sizeKey + "-" + counter, size: spec.size, wordCount: spec.wordCount });
}

function placementEnd(p) {
  var len = p.word.length;
  return {
    row: p.dir === "down" ? p.row + len - 1 : p.row,
    col: p.dir === "across" ? p.col + len - 1 : p.col
  };
}
function placementCells(p) {
  var cells = [];
  for (var k = 0; k < p.word.length; k++) {
    cells.push({
      row: p.dir === "down" ? p.row + k : p.row,
      col: p.dir === "across" ? p.col + k : p.col
    });
  }
  return cells;
}

/* ---------- game state and play rules ---------- */
function newGame(puzzle, mode, dateStr) {
  return {
    version: 1,
    mode: mode || "daily",
    dateStr: dateStr || null,
    puzzle: puzzle,
    found: puzzle.placements.map(function () { return false; }),
    hintsLeft: 2,
    selected: null,
    locked: false,
    won: false,
    message: ""
  };
}
function createDailyGame(dateStr) {
  return newGame(createDailyPuzzle(dateStr), "daily", dateStr);
}
function createPracticeGame(sizeKey, counter) {
  return newGame(createPracticePuzzle(sizeKey, counter), "practice", null);
}

function sameSquare(a, b) { return a && b && a.row === b.row && a.col === b.col; }

function tapSquare(state, row, col) {
  if (state.locked) {
    state.message = "The day is finished.";
    return state;
  }
  var tapped = { row: row, col: col };
  if (!state.selected) {
    state.selected = tapped;
    state.message = "";
    return state;
  }
  if (sameSquare(state.selected, tapped)) {
    state.selected = null;
    state.message = "";
    return state;
  }
  var first = state.selected;
  state.selected = null;
  for (var i = 0; i < state.puzzle.placements.length; i++) {
    if (state.found[i]) continue;
    var p = state.puzzle.placements[i];
    var start = { row: p.row, col: p.col };
    var end = placementEnd(p);
    var forward = sameSquare(first, start) && sameSquare(tapped, end);
    var backward = sameSquare(first, end) && sameSquare(tapped, start);
    if (forward || backward) {
      state.found[i] = true;
      state.message = "Found: " + p.word + ".";
      if (state.found.every(function (f) { return f; })) {
        state.won = true;
        state.locked = true;
        state.message = "You found all " + state.puzzle.placements.length + " hidden words.";
      }
      return state;
    }
  }
  state.message = WRONG_LINE;
  return state;
}

function useHint(state) {
  if (state.won || state.locked) {
    state.message = "The day is finished.";
    return state;
  }
  if (state.hintsLeft <= 0) {
    state.message = "No hints left.";
    return state;
  }
  for (var i = 0; i < state.puzzle.placements.length; i++) {
    if (!state.found[i]) {
      var p = state.puzzle.placements[i];
      state.hintsLeft -= 1;
      state.message = "One word starts at row " + (p.row + 1) + ", column " + (p.col + 1) + ".";
      return state;
    }
  }
  state.message = "The day is finished.";
  return state;
}

function shareCard(state) {
  if (!state.won) return null;
  return {
    grid: state.puzzle.grid.slice(),
    foundWords: state.puzzle.placements.map(function (p) { return p.word; }),
    shareText: SHARE_TEXT
  };
}

/* ---------- save / load with tamper check ---------- */
function checksum(str) {
  var h = hashString(str);
  return h.toString(36);
}
function saveGame(state) {
  var payload = JSON.stringify(state);
  return JSON.stringify({ app: "hidden-words-daily", version: 1, payload: payload, check: checksum(payload) });
}
function loadGame(text) {
  try {
    var outer = JSON.parse(text);
    if (!outer || outer.app !== "hidden-words-daily" || outer.version !== 1) return null;
    if (typeof outer.payload !== "string" || checksum(outer.payload) !== outer.check) return null;
    var state = JSON.parse(outer.payload);
    if (!state || !state.puzzle || !Array.isArray(state.puzzle.grid) || !Array.isArray(state.puzzle.placements)) return null;
    if (!Array.isArray(state.found) || state.found.length !== state.puzzle.placements.length) return null;
    return state;
  } catch (e) {
    return null;
  }
}

var api = {
  HOOK_LINE: HOOK_LINE, HOOK_FULL: HOOK_FULL, SHARE_TEXT: SHARE_TEXT, WRONG_LINE: WRONG_LINE,
  SYMBOLS: SYMBOLS, WORD_BANK: WORD_BANK, PRACTICE_SIZES: PRACTICE_SIZES,
  hashString: hashString, makeRng: makeRng, createPuzzle: createPuzzle,
  createDailyPuzzle: createDailyPuzzle, createPracticePuzzle: createPracticePuzzle,
  placementEnd: placementEnd, placementCells: placementCells,
  newGame: newGame, createDailyGame: createDailyGame, createPracticeGame: createPracticeGame,
  tapSquare: tapSquare, useHint: useHint, shareCard: shareCard,
  saveGame: saveGame, loadGame: loadGame, utcDateString: utcDateString
};
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.HiddenWords = api;

/* ---------- browser wiring (guarded) ---------- */
if (typeof document !== "undefined" && typeof window !== "undefined" && window.HiddenWords) {
  (function () {
    var G = window.HiddenWords;
    var FINISHED_KEY = "hidden-words-daily-finished";
    var BIGTEXT_KEY = "hidden-words-daily-bigtext";
    var ADS_KEY = "hidden-words-daily-remove-ads-test";
    var PRACTICE_KEY = "hidden-words-daily-practice-counter";
    var state = null;

    function $(id) { return document.getElementById(id); }
    function show(id) {
      ["screen-home", "screen-game", "screen-month", "screen-how", "screen-settings"].forEach(function (s) {
        $(s).style.display = s === id ? "block" : "none";
      });
    }
    function finishedDates() {
      try { return JSON.parse(window.localStorage.getItem(FINISHED_KEY) || "[]"); } catch (e) { return []; }
    }
    function markFinished(dateStr) {
      var list = finishedDates();
      if (list.indexOf(dateStr) === -1) { list.push(dateStr); window.localStorage.setItem(FINISHED_KEY, JSON.stringify(list)); }
    }
    function applyBigText() {
      var on = window.localStorage.getItem(BIGTEXT_KEY) === "1";
      document.body.classList.toggle("big-text", on);
      var box = $("bigtext-toggle"); if (box) box.checked = on;
    }
    function renderAdsFlag() {
      var off = window.localStorage.getItem(ADS_KEY) === "1";
      $("ad-box").style.display = off ? "none" : "block";
      $("remove-ads-btn").textContent = off ? "Ads removed (test only)" : "Remove ads — $4.99, coming later";
    }
    function foundCellMap() {
      var map = {};
      state.puzzle.placements.forEach(function (p, idx) {
        if (!state.found[idx]) return;
        G.placementCells(p).forEach(function (cell) { map[cell.row + "," + cell.col] = idx; });
      });
      return map;
    }
    function gridHtml(interactive) {
      var lit = foundCellMap();
      var html = '<div class="grid" style="--n:' + state.puzzle.size + '">';
      for (var r = 0; r < state.puzzle.size; r++) {
        for (var c = 0; c < state.puzzle.size; c++) {
          var cls = "cell";
          if (lit[r + "," + c] !== undefined) cls += " lit lit" + lit[r + "," + c];
          if (state.selected && state.selected.row === r && state.selected.col === c) cls += " selected";
          html += '<button type="button" class="' + cls + '" data-row="' + r + '" data-col="' + c + '"' + (interactive ? "" : " disabled") + ">" + state.puzzle.grid[r][c] + "</button>";
        }
      }
      return html + "</div>";
    }
    function renderGame() {
      $("game-theme").textContent = "Theme: " + state.puzzle.theme;
      var list = "";
      state.puzzle.placements.forEach(function (p, idx) {
        list += '<li class="' + (state.found[idx] ? "found-word" : "") + '"><span class="sym sym' + idx + '">' + p.symbol + '</span> ' + p.word + (state.found[idx] ? " — found" : "") + "</li>";
      });
      $("word-list").innerHTML = list;
      $("grid-wrap").innerHTML = gridHtml(true);
      $("hints-left").textContent = "Hints left: " + state.hintsLeft;
      $("result-line").textContent = state.message || "";
      var card = G.shareCard(state);
      if (card) {
        $("share-card").style.display = "block";
        $("share-grid").innerHTML = gridHtml(false);
        $("share-text").textContent = card.shareText;
      } else {
        $("share-card").style.display = "none";
      }
      Array.prototype.forEach.call(document.querySelectorAll("#grid-wrap .cell"), function (btn) {
        btn.addEventListener("click", function () {
          G.tapSquare(state, Number(btn.getAttribute("data-row")), Number(btn.getAttribute("data-col")));
          if (state.won && state.mode === "daily" && state.dateStr) markFinished(state.dateStr);
          renderGame();
        });
      });
    }
    function startDaily() {
      var today = G.utcDateString(new Date());
      state = G.createDailyGame(today);
      if (finishedDates().indexOf(today) !== -1) {
        state.found = state.found.map(function () { return true; });
        state.won = true; state.locked = true;
        state.message = "You found all 3 hidden words.";
      }
      show("screen-game"); renderGame();
    }
    function startPractice(sizeKey) {
      var counter = Number(window.localStorage.getItem(PRACTICE_KEY) || "0") + 1;
      window.localStorage.setItem(PRACTICE_KEY, String(counter));
      state = G.createPracticeGame(sizeKey, counter);
      show("screen-game"); renderGame();
    }
    function renderMonth() {
      var now = new Date();
      var year = now.getFullYear(), month = now.getMonth();
      var first = new Date(year, month, 1);
      var days = new Date(year, month + 1, 0).getDate();
      var done = finishedDates();
      var html = "<h2>" + first.toLocaleString("en-US", { month: "long", year: "numeric" }) + "</h2><div class='month'>";
      for (var i = 0; i < first.getDay(); i++) html += "<span class='day empty'></span>";
      for (var d = 1; d <= days; d++) {
        var ds = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
        html += "<span class='day" + (done.indexOf(ds) !== -1 ? " done" : "") + "'>" + d + "</span>";
      }
      $("month-wrap").innerHTML = html + "</div>";
      show("screen-month");
    }
    document.addEventListener("DOMContentLoaded", function () {
      applyBigText(); renderAdsFlag();
      $("play-daily-btn").addEventListener("click", startDaily);
      $("practice-small-btn").addEventListener("click", function () { startPractice("small"); });
      $("practice-medium-btn").addEventListener("click", function () { startPractice("medium"); });
      $("practice-large-btn").addEventListener("click", function () { startPractice("large"); });
      $("month-btn").addEventListener("click", renderMonth);
      $("how-btn").addEventListener("click", function () { show("screen-how"); });
      $("settings-btn").addEventListener("click", function () { show("screen-settings"); });
      $("hint-btn").addEventListener("click", function () { if (state) { G.useHint(state); renderGame(); } });
      $("share-btn").addEventListener("click", function () {
        var text = G.SHARE_TEXT;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
        $("share-text").textContent = text;
      });
      $("remove-ads-btn").addEventListener("click", function () {
        var off = window.localStorage.getItem(ADS_KEY) === "1";
        window.localStorage.setItem(ADS_KEY, off ? "0" : "1");
        renderAdsFlag();
      });
      $("bigtext-toggle").addEventListener("change", function () {
        window.localStorage.setItem(BIGTEXT_KEY, this.checked ? "1" : "0");
        applyBigText();
      });
      Array.prototype.forEach.call(document.querySelectorAll(".home-btn"), function (btn) {
        btn.addEventListener("click", function () { show("screen-home"); });
      });
    });
  })();
}
