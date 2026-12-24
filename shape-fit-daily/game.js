"use strict";
/*
 * Shape Fit Daily — pure logic + page wiring.
 * Pure logic is separable from the DOM code and can be imported by Node
 * (see tests/run-tests.mjs). The page wiring at the bottom only runs in a
 * browser (guarded by `typeof document !== "undefined"`).
 *
 * A day is built solution-first: a hand-checked outline bank holds finished
 * pictures split into slot polygons that tile the picture exactly. The
 * stored piece-to-slot pairing IS the proven solution. The seeded generator
 * (from the UTC date string) only picks which outline is today's and
 * shuffles the tray order.
 */

const HOOK_LINE = "One picture a day — fit 5 shapes into today's outline and watch it come alive in colour.";
const SHARE_TEXT = "I finished today's picture in Shape Fit Daily.";
const REFUSAL_LINE = "That piece does not fit this slot.";
const HINTS_PER_DAY = 2;
const STORAGE_KEY = "shape-fit-daily-finished-v1";

const SYMBOLS = ["circle", "triangle", "square", "star", "moon", "diamond", "heart"];
const SYMBOL_MARKS = {
  circle: "●",
  triangle: "▲",
  square: "■",
  star: "★",
  moon: "☾",
  diamond: "◆",
  heart: "♥",
};
const COLOURS = ["#e4572e", "#17a398", "#f2a104", "#5b8e7d", "#7c5cbf", "#d1495b", "#3a7ca5"];

/*
 * Hand-checked outline bank. Each slot is a polygon (points on a 0–10 grid,
 * y down). Within one outline the slot polygons tile the picture exactly:
 * they share full edges, never overlap, and leave no gap inside the union.
 * The tests verify the no-overlap tiling by fine point sampling.
 * Each slot's `shape` is its own unique shape id — a piece only fits the
 * slot of its own shape.
 */
function slot(id, name, points) {
  return { id, name, points };
}

const OUTLINES = [
  {
    id: "cat",
    name: "Cat",
    size: 5,
    slots: [
      slot("cat-ear-left", "Left ear", [[1, 3], [2, 0], [4, 3]]),
      slot("cat-ear-right", "Right ear", [[6, 3], [8, 0], [9, 3]]),
      slot("cat-head-top", "Head top", [[1, 3], [9, 3], [9, 5.5], [1, 5.5]]),
      slot("cat-head-left", "Head left", [[1, 5.5], [5, 5.5], [5, 10], [1, 10]]),
      slot("cat-head-right", "Head right", [[5, 5.5], [9, 5.5], [9, 10], [5, 10]]),
    ],
  },
  {
    id: "house",
    name: "House",
    size: 5,
    slots: [
      slot("house-roof-left", "Roof left", [[0, 4], [5, 0], [5, 4]]),
      slot("house-roof-right", "Roof right", [[5, 0], [10, 4], [5, 4]]),
      slot("house-wall-upper-left", "Upper left wall", [[1, 4], [5, 4], [5, 6.5], [1, 6.5]]),
      slot("house-wall-lower-left", "Lower left wall", [[1, 6.5], [5, 6.5], [5, 9], [1, 9]]),
      slot("house-wall-right", "Right wall", [[5, 4], [9, 4], [9, 9], [5, 9]]),
    ],
  },
  {
    id: "boat",
    name: "Boat",
    size: 5,
    slots: [
      slot("boat-hull", "Hull", [[1, 6], [9, 6], [7, 9], [3, 9]]),
      slot("boat-mast", "Mast", [[4.6, 1], [5.4, 1], [5.4, 6], [4.6, 6]]),
      slot("boat-sail-left", "Left sail", [[4.6, 1.5], [4.6, 5.5], [2, 5.5]]),
      slot("boat-sail-right", "Right sail", [[5.4, 2], [5.4, 5.5], [8, 5.5]]),
      slot("boat-flag", "Flag", [[5.4, 0.8], [6.8, 1.3], [5.4, 1.8]]),
    ],
  },
  {
    id: "tree",
    name: "Tree",
    size: 5,
    slots: [
      slot("tree-canopy-left", "Canopy left", [[1, 6], [5, 1], [5, 6]]),
      slot("tree-canopy-upper", "Canopy upper", [[5, 1], [7, 3.5], [5, 3.5]]),
      slot("tree-canopy-lower", "Canopy lower", [[5, 3.5], [7, 3.5], [9, 6], [5, 6]]),
      slot("tree-trunk-top", "Trunk top", [[4.4, 6], [5.6, 6], [5.6, 8], [4.4, 8]]),
      slot("tree-trunk-bottom", "Trunk bottom", [[4.4, 8], [5.6, 8], [5.6, 10], [4.4, 10]]),
    ],
  },
  {
    id: "rocket",
    name: "Rocket",
    size: 5,
    slots: [
      slot("rocket-nose", "Nose", [[3, 3], [5, 0], [7, 3]]),
      slot("rocket-body-left", "Body left", [[3, 3], [5, 3], [5, 8], [3, 8]]),
      slot("rocket-body-right", "Body right", [[5, 3], [7, 3], [7, 8], [5, 8]]),
      slot("rocket-fin-left", "Left fin", [[3, 5], [1.5, 8], [3, 8]]),
      slot("rocket-fin-right", "Right fin", [[7, 5], [8.5, 8], [7, 8]]),
    ],
  },
  {
    id: "sailboat-small",
    name: "Sailboat",
    size: 3,
    slots: [
      slot("sailboat-small-hull", "Hull", [[1, 6], [7, 6], [6, 8.5], [2, 8.5]]),
      slot("sailboat-small-mast", "Mast", [[3.8, 1.5], [4.2, 1.5], [4.2, 6], [3.8, 6]]),
      slot("sailboat-small-sail", "Sail", [[4.2, 2], [4.2, 5.5], [6.5, 5.5]]),
    ],
  },
  {
    id: "tree-small",
    name: "Pine tree",
    size: 3,
    slots: [
      slot("tree-small-canopy-left", "Canopy left", [[1, 5], [5, 0], [5, 5]]),
      slot("tree-small-canopy-right", "Canopy right", [[5, 0], [9, 5], [5, 5]]),
      slot("tree-small-trunk", "Trunk", [[4.3, 5], [5.7, 5], [5.7, 9], [4.3, 9]]),
    ],
  },
  {
    id: "house-big",
    name: "Big house",
    size: 7,
    slots: [
      slot("house-big-roof-left-a", "Roof left A", [[0, 4], [2.5, 2], [2.5, 4]]),
      slot("house-big-roof-left-b", "Roof left B", [[2.5, 2], [5, 0], [5, 4], [2.5, 4]]),
      slot("house-big-roof-right", "Roof right", [[5, 0], [10, 4], [5, 4]]),
      slot("house-big-wall-upper-left", "Upper left wall", [[1, 4], [5, 4], [5, 6.5], [1, 6.5]]),
      slot("house-big-wall-lower-left", "Lower left wall", [[1, 6.5], [5, 6.5], [5, 9], [1, 9]]),
      slot("house-big-wall-right-top", "Right wall top", [[5, 4], [9, 4], [9, 6.5], [5, 6.5]]),
      slot("house-big-wall-right-bottom", "Right wall bottom", [[5, 6.5], [9, 6.5], [9, 9], [5, 9]]),
    ],
  },
  {
    id: "rocket-big",
    name: "Big rocket",
    size: 7,
    slots: [
      slot("rocket-big-nose", "Nose", [[3, 3], [5, 0], [7, 3]]),
      slot("rocket-big-body-left-top", "Body left top", [[3, 3], [5, 3], [5, 5.5], [3, 5.5]]),
      slot("rocket-big-body-left-bottom", "Body left bottom", [[3, 5.5], [5, 5.5], [5, 8], [3, 8]]),
      slot("rocket-big-body-right-top", "Body right top", [[5, 3], [7, 3], [7, 5.5], [5, 5.5]]),
      slot("rocket-big-body-right-bottom", "Body right bottom", [[5, 5.5], [7, 5.5], [7, 8], [5, 8]]),
      slot("rocket-big-fin-left", "Left fin", [[3, 5], [1.5, 8], [3, 8]]),
      slot("rocket-big-fin-right", "Right fin", [[7, 5], [8.5, 8], [7, 8]]),
    ],
  },
];

/* Give each slot in an outline its colour and shape symbol, by position. */
for (const outline of OUTLINES) {
  outline.slots.forEach((s, i) => {
    s.symbol = SYMBOLS[i];
    s.colour = COLOURS[i];
  });
}

/* ---------- Seeded random generator (from a string seed) ---------- */

function hashSeed(str) {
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
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(ids, rng) {
  const arr = ids.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/* ---------- Puzzle building (solution-first) ---------- */

function buildPuzzle(outline, rng) {
  const pieceIds = outline.slots.map((s) => s.id);
  const solution = {};
  for (const s of outline.slots) solution[s.id] = s.id; // piece id == its slot id
  return {
    outlineId: outline.id,
    outlineName: outline.name,
    size: outline.size,
    slots: outline.slots.map((s) => ({
      id: s.id,
      name: s.name,
      symbol: s.symbol,
      colour: s.colour,
      points: s.points.map((p) => p.slice()),
    })),
    trayOrder: shuffled(pieceIds, rng),
    solution,
  };
}

function outlinesOfSize(size) {
  return OUTLINES.filter((o) => o.size === size);
}

/* Daily puzzle: same for everyone worldwide on a UTC date ("YYYY-MM-DD"). */
function dailyPuzzle(dateStr) {
  const rng = mulberry32(hashSeed("shape-fit-daily:" + dateStr));
  const bank = outlinesOfSize(5);
  const outline = bank[Math.floor(rng() * bank.length)];
  const puzzle = buildPuzzle(outline, rng);
  puzzle.dateStr = dateStr;
  puzzle.mode = "daily";
  return puzzle;
}

/* Practice puzzle at 3, 5, or 7 pieces, from an explicit seed string. */
function practicePuzzle(size, seedStr) {
  const rng = mulberry32(hashSeed("shape-fit-practice:" + seedStr));
  const bank = outlinesOfSize(size);
  const outline = bank[Math.floor(rng() * bank.length)];
  const puzzle = buildPuzzle(outline, rng);
  puzzle.mode = "practice";
  puzzle.seedStr = seedStr;
  return puzzle;
}

/* ---------- Game state and tap rules ---------- */

function newGame(puzzle) {
  return {
    puzzle,
    placed: {}, // slotId -> pieceId
    selected: null, // pieceId currently selected from the tray
    hintsLeft: HINTS_PER_DAY,
    won: false,
  };
}

function slotOf(state, slotId) {
  return state.puzzle.slots.find((s) => s.id === slotId) || null;
}

function isPlaced(state, pieceId) {
  return Object.prototype.hasOwnProperty.call(state.placed, pieceId);
}

function placedCount(state) {
  return Object.keys(state.placed).length;
}

function trayPieces(state) {
  return state.puzzle.trayOrder.filter((id) => !isPlaced(state, id));
}

/*
 * Tap a piece. If it is placed, it goes back to the tray. If it is in the
 * tray, it becomes the selected piece (tapping it again unselects it).
 * Returns a plain-words message, or null when there is nothing to say.
 */
function tapPiece(state, pieceId) {
  if (state.won) return "Today's picture is finished.";
  if (isPlaced(state, pieceId)) {
    delete state.placed[pieceId];
    if (state.selected === pieceId) state.selected = null;
    const s = slotOf(state, pieceId);
    return s.name + " is back in the tray.";
  }
  state.selected = state.selected === pieceId ? null : pieceId;
  return null;
}

/*
 * Tap a slot. With a selected tray piece: it snaps in only if it is that
 * slot's own piece; otherwise the refusal line is returned and nothing
 * changes. With no selection: tapping a filled slot sends its piece back
 * to the tray; tapping an empty slot does nothing.
 */
function tapSlot(state, slotId) {
  if (state.won) return "Today's picture is finished.";
  const target = slotOf(state, slotId);
  if (!target) return null;
  if (state.selected !== null) {
    const pieceId = state.selected;
    if (state.puzzle.solution[pieceId] === slotId) {
      state.placed[slotId] = pieceId;
      state.selected = null;
      if (placedCount(state) === state.puzzle.size) {
        state.won = true;
        return (
          "You finished today's picture — all " +
          placedCount(state) +
          " pieces placed."
        );
      }
      return target.name + " is in.";
    }
    return REFUSAL_LINE; // wrong slot: change nothing
  }
  if (isPlaced(state, slotId)) {
    const pieceId = state.placed[slotId];
    delete state.placed[slotId];
    return slotOf(state, pieceId).name + " is back in the tray.";
  }
  return null;
}

/*
 * One hint: names one unplaced piece and its slot, taken from the proven
 * solution from the current position. After a win, or when none are left,
 * it changes nothing and says so in plain words.
 */
function useHint(state) {
  if (state.won) {
    return { message: "No hint needed — today's picture is finished.", pieceId: null, slotId: null };
  }
  if (state.hintsLeft <= 0) {
    return { message: "No hints left today.", pieceId: null, slotId: null };
  }
  const next = state.puzzle.trayOrder.find((id) => !isPlaced(state, id));
  if (!next) {
    return { message: "No hint needed — every piece is placed.", pieceId: null, slotId: null };
  }
  state.hintsLeft -= 1;
  const piece = slotOf(state, next);
  const target = slotOf(state, state.puzzle.solution[next]);
  return {
    message: "Hint: the " + piece.name + " piece (" + piece.symbol + ") goes in the " + target.name + " slot.",
    pieceId: next,
    slotId: target.id,
  };
}

/* Restart: every piece back to the tray. Hints already used stay used. */
function restart(state) {
  state.placed = {};
  state.selected = null;
  state.won = false;
  return "Every piece is back in the tray.";
}

/* Share card data: only after a win, never an unfinished outline. */
function shareCard(state) {
  if (!state.won) return null;
  return {
    text: SHARE_TEXT,
    outlineId: state.puzzle.outlineId,
    outlineName: state.puzzle.outlineName,
    pieces: placedCount(state),
  };
}

/* ---------- Save / load (device only) ---------- */

function serializeState(state) {
  return JSON.stringify(state);
}

function deserializeState(json) {
  return JSON.parse(json);
}

/* Finished-day records: { "YYYY-MM-DD": { outlineId, outlineName } }. */
function loadRecords(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (e) {
    return {};
  }
}

function recordFinished(storage, dateStr, outlineId, outlineName) {
  const records = loadRecords(storage);
  records[dateStr] = { outlineId, outlineName };
  storage.setItem(STORAGE_KEY, JSON.stringify(records));
  return records;
}

/* ---------- Exports for Node tests ---------- */

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    HOOK_LINE,
    SHARE_TEXT,
    REFUSAL_LINE,
    HINTS_PER_DAY,
    STORAGE_KEY,
    SYMBOLS,
    SYMBOL_MARKS,
    OUTLINES,
    hashSeed,
    mulberry32,
    dailyPuzzle,
    practicePuzzle,
    newGame,
    tapPiece,
    tapSlot,
    useHint,
    restart,
    shareCard,
    placedCount,
    trayPieces,
    isPlaced,
    serializeState,
    deserializeState,
    loadRecords,
    recordFinished,
  };
}

/* ---------- Page wiring (browser only) ---------- */

if (typeof document !== "undefined") {
  const el = (id) => document.getElementById(id);

  let storage = null;
  try {
    storage = window.localStorage;
  } catch (e) {
    storage = null;
  }
  const memoryStorage = {
    _data: {},
    getItem(k) {
      return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null;
    },
    setItem(k, v) {
      this._data[k] = String(v);
    },
  };
  if (!storage) storage = memoryStorage;

  let state = null;
  let currentDateStr = null;
  let practiceCounter = 0;

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function show(screenId) {
    for (const id of ["home-screen", "game-screen", "month-screen"]) {
      el(id).style.display = id === screenId ? "block" : "none";
    }
  }

  function pointsAttr(points) {
    return points.map((p) => p[0] + "," + p[1]).join(" ");
  }

  function centroid(points) {
    let x = 0,
      y = 0;
    for (const p of points) {
      x += p[0];
      y += p[1];
    }
    return [x / points.length, y / points.length];
  }

  /* A piece polygon normalised into a 0–10 box, for the tray. */
  function normalisedPoints(points) {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const minX = Math.min.apply(null, xs);
    const maxX = Math.max.apply(null, xs);
    const minY = Math.min.apply(null, ys);
    const maxY = Math.max.apply(null, ys);
    const w = maxX - minX || 1;
    const h = maxY - minY || 1;
    const scale = Math.min(9 / w, 9 / h);
    const offX = (10 - w * scale) / 2;
    const offY = (10 - h * scale) / 2;
    return points.map((p) => [
      Math.round(((p[0] - minX) * scale + offX) * 100) / 100,
      Math.round(((p[1] - minY) * scale + offY) * 100) / 100,
    ]);
  }

  function renderGame(message) {
    const p = state.puzzle;
    el("game-title").textContent =
      (p.mode === "daily" ? "Today's picture: " : "Practice picture: ") + p.outlineName;
    el("placed-line").textContent =
      "Pieces placed: " + placedCount(state) + " of " + p.size;
    el("hints-line").textContent = "Hints left: " + state.hintsLeft;

    let svg = "";
    for (const s of p.slots) {
      const filled = isPlaced(state, s.id);
      const c = centroid(s.points);
      svg +=
        '<polygon class="slot" data-slot="' +
        s.id +
        '" points="' +
        pointsAttr(s.points) +
        '" fill="' +
        (filled ? s.colour : "#ffffff") +
        '" stroke="#333" stroke-width="0.12"/>';
      svg +=
        '<text class="slot-mark" x="' +
        c[0] +
        '" y="' +
        c[1] +
        '" text-anchor="middle" dominant-baseline="middle" font-size="0.9" fill="' +
        (filled ? "#ffffff" : "#888") +
        '">' +
        SYMBOL_MARKS[s.symbol] +
        "</text>";
      svg +=
        '<text class="slot-label" x="' +
        c[0] +
        '" y="' +
        (c[1] + 0.95) +
        '" text-anchor="middle" font-size="0.55" fill="' +
        (filled ? "#ffffff" : "#888") +
        '">' +
        s.name +
        "</text>";
    }
    el("board").innerHTML = svg;

    let tray = "";
    for (const pieceId of trayPieces(state)) {
      const s = p.slots.find((x) => x.id === pieceId);
      const pts = normalisedPoints(s.points);
      const c = centroid(pts);
      tray +=
        '<button type="button" class="piece' +
        (state.selected === pieceId ? " selected" : "") +
        '" data-piece="' +
        pieceId +
        '"><svg viewBox="0 0 10 10" width="72" height="72"><polygon points="' +
        pointsAttr(pts) +
        '" fill="' +
        s.colour +
        '" stroke="#333" stroke-width="0.2"/><text x="' +
        c[0] +
        '" y="' +
        c[1] +
        '" text-anchor="middle" dominant-baseline="middle" font-size="2" fill="#ffffff">' +
        SYMBOL_MARKS[s.symbol] +
        "</text></svg><span>" +
        s.name +
        " (" +
        s.symbol +
        ")</span></button>";
    }
    el("tray").innerHTML =
      tray === "" ? "<p>Every piece is placed.</p>" : tray;

    el("result-line").textContent = message || "";
    el("share-card").style.display = state.won ? "block" : "none";
    if (state.won) {
      el("share-text").textContent = SHARE_TEXT;
    }

    for (const node of document.querySelectorAll("#board .slot")) {
      node.addEventListener("click", () => {
        const msg = tapSlot(state, node.getAttribute("data-slot"));
        afterMove(msg);
      });
    }
    for (const node of document.querySelectorAll("#tray .piece")) {
      node.addEventListener("click", () => {
        const msg = tapPiece(state, node.getAttribute("data-piece"));
        renderGame(msg);
      });
    }
  }

  function afterMove(message) {
    if (state.won && state.puzzle.mode === "daily" && currentDateStr) {
      recordFinished(storage, currentDateStr, state.puzzle.outlineId, state.puzzle.outlineName);
    }
    renderGame(message);
  }

  function startDaily() {
    currentDateStr = todayStr();
    state = newGame(dailyPuzzle(currentDateStr));
    show("game-screen");
    renderGame(null);
  }

  function startPractice(size) {
    practiceCounter += 1;
    const seed = todayStr() + "-" + size + "-" + practiceCounter + "-" + Date.now();
    state = newGame(practicePuzzle(size, seed));
    show("game-screen");
    renderGame(null);
  }

  function renderMonth() {
    const records = loadRecords(storage);
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth();
    const monthName = now.toLocaleString("en-US", { month: "long", timeZone: "UTC" });
    el("month-title").textContent = monthName + " " + year;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    let html = "";
    for (let d = 1; d <= daysInMonth; d++) {
      const key =
        year +
        "-" +
        String(month + 1).padStart(2, "0") +
        "-" +
        String(d).padStart(2, "0");
      const rec = records[key];
      html +=
        '<div class="day' +
        (rec ? " done" : "") +
        '"><b>' +
        d +
        "</b>" +
        (rec ? "<span>" + rec.outlineName + "</span>" : "") +
        "</div>";
    }
    el("month-grid").innerHTML = html;
  }

  document.addEventListener("DOMContentLoaded", () => {
    el("play-daily").addEventListener("click", startDaily);
    for (const btn of document.querySelectorAll(".practice-btn")) {
      btn.addEventListener("click", () => startPractice(Number(btn.getAttribute("data-size"))));
    }
    el("month-btn").addEventListener("click", () => {
      renderMonth();
      show("month-screen");
    });
    el("month-back").addEventListener("click", () => show("home-screen"));
    el("game-home").addEventListener("click", () => show("home-screen"));
    el("hint-btn").addEventListener("click", () => {
      const hint = useHint(state);
      renderGame(hint.message);
    });
    el("restart-btn").addEventListener("click", () => {
      renderGame(restart(state));
    });
    el("share-btn").addEventListener("click", () => {
      const card = shareCard(state);
      if (!card) return;
      const text = card.text;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
      }
      renderGame("Share text copied: " + text);
    });
    el("remove-ads-btn").addEventListener("click", () => {
      el("home-result").textContent = "Remove ads is a test button — no real payments in version 1.";
    });
  });
}
