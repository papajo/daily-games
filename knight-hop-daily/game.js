// Knight Hop Daily — game logic + page wiring.
// Pure logic is separable from the DOM (page) code so Node can import and
// test it: in Node this file exports its logic with module.exports; in the
// browser the wiring at the bottom runs only when a document exists.
"use strict";

// ---------- Required lines (word for word from the plan) ----------
const HOOK_LINE =
  "Get the knight to the star in the fewest L-shaped hops — the proven best is shown up front.";
const HOME_HOOK_LINE = "Get the knight to the star in the fewest L-shaped hops.";
const ITCH_LINE =
  "The Itch: restless feeling at the moment a knight looks stuck far from its star with no clear first hop.";
const CORE_ACTION_LINE = "Core action: tap the next glowing square in 1 tap.";
const NEXT_STEP_LINE = "Next step: the big button is Play a Practice Board.";
const NOT_LEGAL_LINE = "A knight hops in an L shape.";
const AD_PLACEHOLDER_LINE = "Ad placeholder — Google AdMob at store stage";
const REMOVE_ADS_LINE = "Remove ads — $4.99, coming later";

function shareText(hops, best) {
  return (
    "I got the knight to the star in " + hops + " hops in Knight Hop Daily — proven best is " + best + ". Can you match it?"
  );
}

// ---------- Seeded random picker ----------
// Small deterministic hash of a string seed -> unsigned 32-bit integer.
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// mulberry32: tiny seeded random generator, returns floats in [0, 1).
function makeRng(seedInt) {
  let a = seedInt >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng, n) {
  return Math.floor(rng() * n);
}

// ---------- Squares ----------
// A square is { x, y } with x = column 0..size-1, y = row 0..size-1.
function sameSquare(a, b) {
  return a.x === b.x && a.y === b.y;
}
function squareKey(sq) {
  return sq.x + "," + sq.y;
}
// Plain label: column letter plus row number, for example C3.
function squareLabel(sq) {
  return String.fromCharCode(65 + sq.x) + String(sq.y + 1);
}
function isBlocked(board, sq) {
  return board.blocked.some((b) => sameSquare(b, sq));
}
function inBounds(size, sq) {
  return sq.x >= 0 && sq.y >= 0 && sq.x < size && sq.y < size;
}

const KNIGHT_DELTAS = [
  [1, 2], [2, 1], [2, -1], [1, -2],
  [-1, -2], [-2, -1], [-2, 1], [-1, 2],
];

// Is (dx, dy) an L-shaped knight move: 2 squares one way, 1 to the side?
function isKnightDelta(dx, dy) {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  return (ax === 2 && ay === 1) || (ax === 1 && ay === 2);
}
function isLegalKnightMove(from, to) {
  return isKnightDelta(to.x - from.x, to.y - from.y);
}

// Every square the knight can legally hop to from `from` on this board:
// in bounds, a knight move away, and not blocked.
function legalMoves(board, from) {
  const out = [];
  for (const [dx, dy] of KNIGHT_DELTAS) {
    const to = { x: from.x + dx, y: from.y + dy };
    if (inBounds(board.size, to) && !isBlocked(board, to)) out.push(to);
  }
  return out;
}

// ---------- Breadth-first search (fewest hops first) ----------
// Returns one shortest path from start to star as an array of squares
// including both ends, or null when no path exists.
function bfsShortestPath(size, blocked, start, star) {
  const blockedSet = new Set(blocked.map(squareKey));
  const prev = new Map();
  const seen = new Set([squareKey(start)]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    if (sameSquare(cur, star)) {
      const path = [cur];
      let k = squareKey(cur);
      while (prev.has(k)) {
        const p = prev.get(k);
        path.unshift(p);
        k = squareKey(p);
      }
      return path;
    }
    for (const [dx, dy] of KNIGHT_DELTAS) {
      const nxt = { x: cur.x + dx, y: cur.y + dy };
      if (!inBounds(size, nxt)) continue;
      const k = squareKey(nxt);
      if (seen.has(k) || blockedSet.has(k)) continue;
      seen.add(k);
      prev.set(k, cur);
      queue.push(nxt);
    }
  }
  return null;
}

// ---------- Board generation (solution first, proven in code) ----------
// Try seeded picks until a board's proven shortest path lands in the band.
// Daily: 5 by 5, 0 to 3 blocked squares, proven best 3 to 6 hops.
// Practice bands: 4 by 4 -> 2 to 4, 5 by 5 -> 3 to 6, 6 by 6 -> 3 to 7.
const DAILY_SIZE = 5;
const DAILY_MIN_HOPS = 3;
const DAILY_MAX_HOPS = 6;
const DAILY_MAX_BLOCKED = 3;
const PRACTICE_BANDS = {
  4: { minHops: 2, maxHops: 4 },
  5: { minHops: 3, maxHops: 6 },
  6: { minHops: 3, maxHops: 7 },
};

function generateBoard(seedStr, size, minHops, maxHops, maxBlocked) {
  const rng = makeRng(hashSeed(seedStr));
  for (let attempt = 0; attempt < 20000; attempt++) {
    const start = { x: randInt(rng, size), y: randInt(rng, size) };
    let star = { x: randInt(rng, size), y: randInt(rng, size) };
    if (sameSquare(start, star)) continue;
    const blockedCount = randInt(rng, maxBlocked + 1);
    const blocked = [];
    let guard = 0;
    while (blocked.length < blockedCount && guard < 200) {
      guard++;
      const b = { x: randInt(rng, size), y: randInt(rng, size) };
      if (sameSquare(b, start) || sameSquare(b, star)) continue;
      if (blocked.some((o) => sameSquare(o, b))) continue;
      blocked.push(b);
    }
    if (blocked.length < blockedCount) continue;
    const path = bfsShortestPath(size, blocked, start, star);
    if (!path) continue;
    const hops = path.length - 1;
    if (hops < minHops || hops > maxHops) continue;
    return {
      size,
      start,
      star,
      blocked,
      solution: path,
      best: hops,
    };
  }
  return null;
}

function dailyBoard(dateStr) {
  return generateBoard(
    "knight-hop-daily:" + dateStr,
    DAILY_SIZE,
    DAILY_MIN_HOPS,
    DAILY_MAX_HOPS,
    DAILY_MAX_BLOCKED
  );
}

function practiceBoard(seedStr, size) {
  const band = PRACTICE_BANDS[size];
  return generateBoard(
    "knight-hop-practice:" + seedStr + ":" + size,
    size,
    band.minHops,
    band.maxHops,
    DAILY_MAX_BLOCKED
  );
}

// ---------- Game state ----------
function newGame(board, meta) {
  return {
    board,
    current: { x: board.start.x, y: board.start.y },
    history: [{ x: board.start.x, y: board.start.y }],
    hops: 0,
    hintsLeft: 2,
    hintsUsed: 0,
    won: false,
    message: "",
    isDaily: !!(meta && meta.isDaily),
    dateStr: meta && meta.dateStr ? meta.dateStr : null,
    practiceSize: meta && meta.practiceSize ? meta.practiceSize : null,
  };
}

// Tap a square. A legal glowing square hops the knight there. Anything
// else changes nothing but the message, which says why in plain words.
function tapSquare(state, sq) {
  if (state.won) {
    state.message = "You already reached the star. Start a new board to play again.";
    return { ok: false, reason: state.message };
  }
  const legal = legalMoves(state.board, state.current);
  const hit = legal.find((m) => sameSquare(m, sq));
  if (!hit) {
    state.message = NOT_LEGAL_LINE;
    return { ok: false, reason: NOT_LEGAL_LINE };
  }
  state.current = { x: hit.x, y: hit.y };
  state.history.push({ x: hit.x, y: hit.y });
  state.hops += 1;
  if (sameSquare(state.current, state.board.star)) {
    state.won = true;
    state.message =
      "You reached the star in " + state.hops + " hops. Proven best: " + state.board.best + ".";
  } else {
    state.message = "Knight is on " + squareLabel(state.current) + ".";
  }
  return { ok: true, reason: state.message };
}

// The next square on the proven path from the current square. When the
// knight stands on the stored proven path, that is the stored path's own
// next square; off the path, a fresh search finds a shortest way back to
// the star from here.
function nextProvenSquare(state) {
  const sol = state.board.solution;
  const idx = sol.findIndex((s) => sameSquare(s, state.current));
  if (idx >= 0 && idx < sol.length - 1) return sol[idx + 1];
  const path = bfsShortestPath(state.board.size, state.board.blocked, state.current, state.board.star);
  if (path && path.length > 1) return path[1];
  return null;
}

// Use one hint: names the next square on the proven path. A hint used
// after a win, or when none are left, is never spent.
function useHint(state) {
  if (state.won) {
    state.message = "You already reached the star — no hint needed.";
    return { ok: false, reason: state.message, label: null };
  }
  if (state.hintsLeft <= 0) {
    state.message = "No hints left today.";
    return { ok: false, reason: state.message, label: null };
  }
  const nxt = nextProvenSquare(state);
  if (!nxt) {
    state.message = "No hint from here.";
    return { ok: false, reason: state.message, label: null };
  }
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  const label = squareLabel(nxt);
  state.message = "Hint: hop to " + label + " next.";
  return { ok: true, reason: state.message, label };
}

// Free undo: takes back exactly one hop.
function undo(state) {
  if (state.won) {
    state.message = "You already reached the star. Start a new board to play again.";
    return { ok: false, reason: state.message };
  }
  if (state.history.length <= 1) {
    state.message = "Nothing to undo yet.";
    return { ok: false, reason: state.message };
  }
  state.history.pop();
  state.current = { ...state.history[state.history.length - 1] };
  state.hops -= 1;
  state.message = "Undone. Knight is back on " + squareLabel(state.current) + ".";
  return { ok: true, reason: state.message };
}

// Free restart: the knight goes back to its start square.
function restartGame(state) {
  state.current = { x: state.board.start.x, y: state.board.start.y };
  state.history = [{ x: state.board.start.x, y: state.board.start.y }];
  state.hops = 0;
  state.won = false;
  state.message = "Back to the start. Knight is on " + squareLabel(state.current) + ".";
  return state;
}

// Share card: only after a win, built from the day's real hop count.
function shareCard(state) {
  if (!state.won) return null;
  return {
    hops: state.hops,
    best: state.board.best,
    text: shareText(state.hops, state.board.best),
  };
}

// ---------- Storage (finished days on the device only) ----------
const FINISHED_KEY = "knightHopDaily.finished.v1";

function loadFinished(storage) {
  try {
    const raw = storage.getItem(FINISHED_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    return data;
  } catch (e) {
    return {};
  }
}

function recordFinished(storage, dateStr, state) {
  if (!state.won) return loadFinished(storage);
  const all = loadFinished(storage);
  all[dateStr] = {
    hops: state.hops,
    best: state.board.best,
    hintsUsed: state.hintsUsed,
  };
  try {
    storage.setItem(FINISHED_KEY, JSON.stringify(all));
  } catch (e) {
    /* storage full or blocked — the game still works */
  }
  return all;
}

// Save / load one game state as plain JSON data.
function serializeState(state) {
  return JSON.stringify(state);
}
function deserializeState(json) {
  try {
    const s = JSON.parse(json);
    if (!s || !s.board || !s.board.solution || !s.current || !Array.isArray(s.history)) return null;
    return s;
  } catch (e) {
    return null;
  }
}

// ---------- Dates ----------
function todayStr(now) {
  const d = now ? new Date(now) : new Date();
  return d.toISOString().slice(0, 10); // UTC date, same worldwide
}
function dateStrDaysFrom(baseStr, offset) {
  const d = new Date(baseStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

const api = {
  HOOK_LINE, HOME_HOOK_LINE, ITCH_LINE, CORE_ACTION_LINE, NEXT_STEP_LINE,
  NOT_LEGAL_LINE, AD_PLACEHOLDER_LINE, REMOVE_ADS_LINE,
  shareText, hashSeed, makeRng,
  sameSquare, squareKey, squareLabel, isBlocked, inBounds,
  isKnightDelta, isLegalKnightMove, legalMoves, bfsShortestPath,
  generateBoard, dailyBoard, practiceBoard, PRACTICE_BANDS,
  DAILY_SIZE, DAILY_MIN_HOPS, DAILY_MAX_HOPS, DAILY_MAX_BLOCKED,
  newGame, tapSquare, useHint, undo, restartGame, nextProvenSquare, shareCard,
  loadFinished, recordFinished, serializeState, deserializeState,
  todayStr, dateStrDaysFrom, FINISHED_KEY,
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = api;
}

// ---------- Page wiring (browser only) ----------
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  let state = null;
  let practiceCounter = 0;

  function show(id) {
    document.querySelectorAll("section.screen").forEach((s) => {
      s.style.display = s.id === id ? "" : "none";
    });
  }

  function startDaily() {
    const dateStr = todayStr();
    state = newGame(dailyBoard(dateStr), { isDaily: true, dateStr });
    renderGame();
    show("game-screen");
  }

  function startPractice(size) {
    practiceCounter += 1;
    const seed = todayStr() + "#" + practiceCounter + "#" + Date.now();
    state = newGame(practiceBoard(seed, size), { isDaily: false, practiceSize: size });
    renderGame();
    show("game-screen");
  }

  function renderGame() {
    const b = state.board;
    $("game-title").textContent = state.isDaily ? "Today's Board" : "Practice Board";
    $("stat-hops").textContent = "Hops taken: " + state.hops;
    $("stat-best").textContent = "Proven best: " + b.best;
    $("stat-hints").textContent = "Hints left: " + state.hintsLeft;
    $("result-line").textContent = state.message || "";
    const grid = $("board-grid");
    grid.innerHTML = "";
    grid.style.gridTemplateColumns = "repeat(" + b.size + ", 1fr)";
    const legal = state.won ? [] : legalMoves(b, state.current);
    // Draw top row first so row numbers read like a real board.
    for (let y = b.size - 1; y >= 0; y--) {
      for (let x = 0; x < b.size; x++) {
        const sq = { x, y };
        const cell = document.createElement("button");
        cell.className = "cell";
        cell.type = "button";
        let label = squareLabel(sq);
        let face = "";
        if (isBlocked(b, sq)) { cell.classList.add("blocked"); face = "✕"; }
        if (sameSquare(sq, b.star)) { cell.classList.add("star"); face = "★"; label += " star"; }
        if (sameSquare(sq, state.current)) { cell.classList.add("knight"); face = "♞"; label += " knight"; }
        if (legal.some((m) => sameSquare(m, sq))) cell.classList.add("glow");
        cell.textContent = face || "";
        cell.setAttribute("aria-label", label);
        cell.addEventListener("click", () => {
          tapSquare(state, sq);
          if (state.won && state.isDaily) {
            recordFinished(window.localStorage, state.dateStr, state);
          }
          renderGame();
        });
        grid.appendChild(cell);
      }
    }
    const card = shareCard(state);
    if (card) {
      $("share-card").style.display = "";
      $("share-text").textContent = card.text;
      $("share-meta").textContent = "Your hops: " + card.hops + " · Proven best: " + card.best;
    } else {
      $("share-card").style.display = "none";
    }
  }

  function renderMonth() {
    const all = loadFinished(window.localStorage);
    const now = new Date();
    const ym = now.toISOString().slice(0, 7);
    const list = $("month-list");
    list.innerHTML = "";
    const dates = Object.keys(all).filter((d) => d.startsWith(ym)).sort();
    if (!dates.length) {
      const li = document.createElement("li");
      li.textContent = "No finished boards this month yet.";
      list.appendChild(li);
      return;
    }
    for (const d of dates) {
      const li = document.createElement("li");
      li.textContent = d + " — finished in " + all[d].hops + " hops (proven best " + all[d].best + ")";
      list.appendChild(li);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("today-line").textContent = "Today: " + todayStr();
    $("play-daily").addEventListener("click", startDaily);
    document.querySelectorAll(".practice-btn").forEach((btn) => {
      btn.addEventListener("click", () => startPractice(Number(btn.getAttribute("data-size"))));
    });
    $("month-btn").addEventListener("click", () => { renderMonth(); show("month-screen"); });
    $("month-back").addEventListener("click", () => show("home-screen"));
    $("game-home").addEventListener("click", () => show("home-screen"));
    $("hint-btn").addEventListener("click", () => { useHint(state); renderGame(); });
    $("undo-btn").addEventListener("click", () => { undo(state); renderGame(); });
    $("restart-btn").addEventListener("click", () => { restartGame(state); renderGame(); });
    $("play-practice-big").addEventListener("click", () => show("home-screen"));
  });
}
