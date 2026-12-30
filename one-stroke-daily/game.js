"use strict";

/*
 * One Stroke Daily — pure logic + page wiring.
 * Pure logic is exported for Node tests (module.exports at the bottom).
 * Page wiring runs only in a browser (guarded by typeof document check).
 *
 * A picture is a graph: dots are points, lines join two dots.
 * One-stroke test: every dot that has lines is in one connected piece, and
 * the count of dots with an odd number of lines is 0 or 2.
 * A picture that passes that test always has a path that uses every line
 * exactly once. The daily picture is generated AS such a path (a walk that
 * never reuses a line), so the stored solution is proven by construction
 * and re-checked by the tests.
 */

// ---- Required lines (word for word from the plan) ----
const HOOK_LINE = "Trace every line in today's picture in one stroke — never lift, never retrace.";
const HOME_HOOK_LINE = "Trace every line in today's picture in one stroke.";
const SHARE_TEXT = "I traced today's picture in one stroke in One Stroke Daily — every line once, no lifting. Can you do it?";
const SHARE_CARD_TEXT = "I traced today's picture in one stroke in One Stroke Daily.";
const ITCH_LINE = "that stuck feeling at the moment you are halfway through a drawing and one line is stranded on the far side.";
const CORE_ACTION_LINE = "tap the next dot in 1 tap.";
const NEXT_STEP_LINE = "the big button is Play a Practice Picture.";
const NO_LINE_REASON = "No unused line joins those dots.";
const HINT_DEAD_END_MESSAGE = "No way to finish from here. Undo is the fix — take back a line and try another way.";
const HINT_AFTER_WIN_MESSAGE = "The picture is finished — no hint needed.";
const HINT_NONE_LEFT_MESSAGE = "No hints left today.";
const HINT_START_PREFIX = "Start at dot ";
const HINT_NEXT_PREFIX = "Draw to dot ";
const WIN_LINE = "You traced every line in one stroke.";
const AD_PLACEHOLDER_TEXT = "Ad placeholder — Google AdMob at store stage";
const REMOVE_ADS_TEXT = "Remove ads — $4.99, coming later";

const MAX_HINTS = 2;

// ---- Seeded random picker ----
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

function utcDateString(date) {
  const d = date || new Date();
  return d.toISOString().slice(0, 10);
}

// ---- Graph helpers ----
// Dots sit on a grid: x = column (0-based), y = row (0-based).
// A dot's plain label is the column letter plus the row number, e.g. C3.
function dotLabel(x, y) {
  return String.fromCharCode(65 + x) + String(y + 1);
}

function edgeKey(a, b) {
  return a < b ? a + "-" + b : b + "-" + a;
}

function degrees(picture) {
  const deg = picture.dots.map(() => 0);
  for (const [a, b] of picture.edges) { deg[a]++; deg[b]++; }
  return deg;
}

function oddDegreeDots(picture) {
  const deg = degrees(picture);
  const out = [];
  deg.forEach((d, i) => { if (d % 2 === 1) out.push(i); });
  return out;
}

// One-stroke test: one connected piece (over dots that have lines)
// and 0 or 2 dots with an odd number of lines.
function passesOneStrokeTest(picture) {
  const deg = degrees(picture);
  const withLines = [];
  deg.forEach((d, i) => { if (d > 0) withLines.push(i); });
  if (withLines.length === 0) return false;
  const adj = picture.dots.map(() => []);
  for (const [a, b] of picture.edges) { adj[a].push(b); adj[b].push(a); }
  const seen = new Set([withLines[0]]);
  const stack = [withLines[0]];
  while (stack.length) {
    const cur = stack.pop();
    for (const nxt of adj[cur]) {
      if (!seen.has(nxt)) { seen.add(nxt); stack.push(nxt); }
    }
  }
  for (const i of withLines) if (!seen.has(i)) return false;
  const odd = oddDegreeDots(picture).length;
  return odd === 0 || odd === 2;
}

// Find a path that uses every unused line exactly once, starting at
// `current`. Returns an array of dot indexes (the dots to tap, in order,
// not including `current`), or null when no finishing path exists.
// Prunes with the one-stroke conditions on the remaining graph.
function findCompletion(picture, usedEdges, current) {
  const total = picture.edges.length;
  const used = new Set(usedEdges);
  if (used.size >= total) return [];
  const edgeIndexByKey = new Map();
  picture.edges.forEach(([a, b], i) => edgeIndexByKey.set(edgeKey(a, b), i));

  function remainingInfo() {
    const deg = picture.dots.map(() => 0);
    const adj = picture.dots.map(() => []);
    let left = 0;
    picture.edges.forEach(([a, b], i) => {
      if (!used.has(i)) { deg[a]++; deg[b]++; adj[a].push(b); adj[b].push(a); left++; }
    });
    return { deg, adj, left };
  }

  function possibleFrom(cur) {
    const { deg, adj, left } = remainingInfo();
    if (left === 0) return true;
    if (deg[cur] === 0) return false;
    // Every remaining line must be reachable from cur over unused lines.
    const seen = new Set([cur]);
    const stack = [cur];
    while (stack.length) {
      const c = stack.pop();
      for (const n of adj[c]) if (!seen.has(n)) { seen.add(n); stack.push(n); }
    }
    for (let i = 0; i < deg.length; i++) if (deg[i] > 0 && !seen.has(i)) return false;
    // Odd-degree count must be 0, or 2 with cur on an odd dot.
    let odd = 0; let curOdd = false;
    deg.forEach((d, i) => { if (d % 2 === 1) { odd++; if (i === cur) curOdd = true; } });
    if (odd === 0) return true;
    if (odd === 2) return curOdd;
    return false;
  }

  let budget = 400000;
  function dfs(cur, path) {
    if (used.size >= total) return path;
    if (budget-- <= 0) return null;
    if (!possibleFrom(cur)) return null;
    const { adj } = remainingInfo();
    for (const nxt of adj[cur]) {
      const ei = edgeIndexByKey.get(edgeKey(cur, nxt));
      if (used.has(ei)) continue;
      used.add(ei);
      const res = dfs(nxt, path.concat(nxt));
      if (res) return res;
      used.delete(ei);
      if (budget <= 0) return null;
    }
    return null;
  }

  if (!possibleFrom(current)) return null;
  return dfs(current, []);
}

// A stored proven solution: a path (list of dots) that uses every line
// exactly once. Found by search from an odd dot (or any dot with lines
// when the odd count is 0).
function findSolution(picture) {
  const odd = oddDegreeDots(picture);
  let start;
  if (odd.length > 0) start = odd[0];
  else {
    const deg = degrees(picture);
    start = deg.findIndex((d) => d > 0);
  }
  const rest = findCompletion(picture, [], start);
  if (!rest) return null;
  return [start].concat(rest);
}

// Check a candidate solution path against a picture: every step follows a
// line, no line is used twice, and every line is used.
function solutionIsValid(picture, path) {
  if (!path || path.length !== picture.edges.length + 1) return false;
  const edgeIndexByKey = new Map();
  picture.edges.forEach(([a, b], i) => edgeIndexByKey.set(edgeKey(a, b), i));
  const used = new Set();
  for (let i = 0; i + 1 < path.length; i++) {
    const ei = edgeIndexByKey.get(edgeKey(path[i], path[i + 1]));
    if (ei === undefined || used.has(ei)) return false;
    used.add(ei);
  }
  return used.size === picture.edges.length;
}

// ---- Picture generation ----
// A picture is generated as a walk over grid dots that never reuses a
// line. The walk itself is a one-stroke path, so the picture always
// passes the one-stroke test and the walk is the stored solution.
const GRID_COLS = 5;
const GRID_ROWS = 4;

function generatePicture(seedStr, opts) {
  const minEdges = opts.minEdges, maxEdges = opts.maxEdges;
  const minDots = opts.minDots, maxDots = opts.maxDots;
  const cells = [];
  for (let y = 0; y < GRID_ROWS; y++) for (let x = 0; x < GRID_COLS; x++) cells.push({ x, y });

  for (let attempt = 0; attempt < 600; attempt++) {
    const rng = mulberry32(hashString(seedStr + "#" + attempt));
    const targetEdges = minEdges + Math.floor(rng() * (maxEdges - minEdges + 1));
    const startCell = cells[Math.floor(rng() * cells.length)];
    const walkCells = [startCell];
    const usedKeys = new Set();
    while (walkCells.length - 1 < targetEdges) {
      const cur = walkCells[walkCells.length - 1];
      const cands = [];
      for (const c of cells) {
        if (c === cur) continue;
        const dx = c.x - cur.x, dy = c.y - cur.y;
        const dist = dx * dx + dy * dy;
        // Cell indexes in the full grid, for the duplicate-line check.
        const ci = cur.y * GRID_COLS + cur.x;
        const ni = c.y * GRID_COLS + c.x;
        if (usedKeys.has(edgeKey(ci, ni))) continue;
        cands.push({ c, dist });
      }
      if (!cands.length) break;
      cands.sort((p, q) => p.dist - q.dist);
      const near = cands.slice(0, 6);
      const pick = near[Math.floor(rng() * near.length)].c;
      const ci = cur.y * GRID_COLS + cur.x;
      const ni = pick.y * GRID_COLS + pick.x;
      usedKeys.add(edgeKey(ci, ni));
      walkCells.push(pick);
    }
    if (walkCells.length - 1 !== targetEdges) continue;
    const distinct = new Set(walkCells.map((c) => c.y * GRID_COLS + c.x));
    if (distinct.size < minDots || distinct.size > maxDots) continue;

    // Compact the used cells into dot indexes, keeping walk order stable.
    const dotIndexByCell = new Map();
    const dots = [];
    for (const c of walkCells) {
      const ci = c.y * GRID_COLS + c.x;
      if (!dotIndexByCell.has(ci)) {
        dotIndexByCell.set(ci, dots.length);
        dots.push({ x: c.x, y: c.y, label: dotLabel(c.x, c.y) });
      }
    }
    const solution = walkCells.map((c) => dotIndexByCell.get(c.y * GRID_COLS + c.x));
    const edges = [];
    const seenEdge = new Set();
    for (let i = 0; i + 1 < solution.length; i++) {
      const k = edgeKey(solution[i], solution[i + 1]);
      if (!seenEdge.has(k)) { seenEdge.add(k); edges.push([solution[i], solution[i + 1]]); }
    }
    const picture = { id: seedStr, dots, edges, solution };
    if (edges.length !== targetEdges) continue;
    if (!passesOneStrokeTest(picture)) continue;
    if (!solutionIsValid(picture, picture.solution)) continue;
    return picture;
  }
  return null;
}

const DAILY_OPTS = { minEdges: 8, maxEdges: 14, minDots: 6, maxDots: 10 };
const PRACTICE_OPTS = {
  small: { minEdges: 5, maxEdges: 7, minDots: 4, maxDots: 8 },
  medium: { minEdges: 8, maxEdges: 14, minDots: 6, maxDots: 10 },
  large: { minEdges: 15, maxEdges: 20, minDots: 8, maxDots: 12 },
};

function dailyPicture(dateStr) {
  return generatePicture("daily:" + dateStr, DAILY_OPTS);
}

function practicePicture(size, seedStr) {
  return generatePicture("practice:" + size + ":" + seedStr, PRACTICE_OPTS[size]);
}

// ---- Game state ----
function newGame(picture) {
  return {
    pictureId: picture.id,
    path: [],          // dots tapped, in order; empty = not started
    drawnEdges: [],    // edge indexes, in draw order
    hintsLeft: MAX_HINTS,
    won: false,
  };
}

function currentDot(state) {
  return state.path.length ? state.path[state.path.length - 1] : null;
}

function linesLeft(state, picture) {
  return picture.edges.length - state.drawnEdges.length;
}

// Dots that can be tapped next: joined to the current dot by an unused
// line. Before the start, every dot with a line can be tapped.
function legalNextDots(state, picture) {
  if (state.won) return [];
  const cur = currentDot(state);
  const used = new Set(state.drawnEdges);
  if (cur === null) {
    const deg = degrees(picture);
    const out = [];
    deg.forEach((d, i) => { if (d > 0) out.push(i); });
    return out;
  }
  const out = [];
  picture.edges.forEach(([a, b], i) => {
    if (used.has(i)) return;
    if (a === cur) out.push(b);
    else if (b === cur) out.push(a);
  });
  return out;
}

function tapDot(state, picture, dot) {
  if (state.won) return { ok: false, reason: "The picture is finished." };
  const cur = currentDot(state);
  if (cur === null) {
    const deg = degrees(picture);
    if (deg[dot] === 0) return { ok: false, reason: NO_LINE_REASON };
    state.path.push(dot);
    return { ok: true };
  }
  if (dot === cur) return { ok: false, reason: NO_LINE_REASON };
  const used = new Set(state.drawnEdges);
  let found = -1;
  picture.edges.forEach(([a, b], i) => {
    if (used.has(i)) return;
    if ((a === cur && b === dot) || (a === dot && b === cur)) found = i;
  });
  if (found === -1) return { ok: false, reason: NO_LINE_REASON };
  state.drawnEdges.push(found);
  state.path.push(dot);
  if (state.drawnEdges.length === picture.edges.length) state.won = true;
  return { ok: true };
}

function undo(state) {
  if (state.won) return { ok: false, reason: "The picture is finished." };
  if (!state.path.length) return { ok: false, reason: "Nothing to undo." };
  if (state.drawnEdges.length) state.drawnEdges.pop();
  state.path.pop();
  return { ok: true };
}

function restart(state) {
  state.path = [];
  state.drawnEdges = [];
  state.won = false;
  return { ok: true };
}

// A hint searches from the current position, using only unused lines,
// for a path that finishes the picture. It is spent only when such a
// path exists; the named dot is the next dot on that path.
function useHint(state, picture) {
  if (state.won) return { ok: false, spent: false, message: HINT_AFTER_WIN_MESSAGE };
  if (state.hintsLeft <= 0) return { ok: false, spent: false, message: HINT_NONE_LEFT_MESSAGE };
  const cur = currentDot(state);
  if (cur === null) {
    // Not started: find a starting dot that has a finishing path.
    const odd = oddDegreeDots(picture);
    const deg = degrees(picture);
    const starts = odd.length ? odd : deg.map((d, i) => (d > 0 ? i : -1)).filter((i) => i >= 0);
    for (const s of starts) {
      const rest = findCompletion(picture, [], s);
      if (rest) {
        state.hintsLeft--;
        return { ok: true, spent: true, dot: s, message: HINT_START_PREFIX + picture.dots[s].label + "." };
      }
    }
    return { ok: false, spent: false, message: HINT_DEAD_END_MESSAGE };
  }
  const rest = findCompletion(picture, state.drawnEdges, cur);
  if (!rest || !rest.length) {
    return { ok: false, spent: false, message: HINT_DEAD_END_MESSAGE };
  }
  state.hintsLeft--;
  const dot = rest[0];
  return { ok: true, spent: true, dot, message: HINT_NEXT_PREFIX + picture.dots[dot].label + "." };
}

// Share card data: only after a win, so the card cannot spoil the path.
function shareCard(state, picture, dateStr) {
  if (!state.won) return null;
  return { text: SHARE_CARD_TEXT, date: dateStr, pictureId: picture.id };
}

// ---- Save / load (device only) ----
function stateToSave(state) {
  return JSON.stringify({
    pictureId: state.pictureId,
    path: state.path,
    drawnEdges: state.drawnEdges,
    hintsLeft: state.hintsLeft,
    won: state.won,
  });
}

function stateFromSave(json, picture) {
  let data;
  try { data = JSON.parse(json); } catch (e) { return null; }
  if (!data || data.pictureId !== picture.id) return null;
  if (!Array.isArray(data.path) || !Array.isArray(data.drawnEdges)) return null;
  // Replay the saved path through the real tap rules; refuse anything
  // that does not replay cleanly.
  const state = newGame(picture);
  state.hintsLeft = typeof data.hintsLeft === "number" ? data.hintsLeft : MAX_HINTS;
  for (let i = 0; i < data.path.length; i++) {
    const res = tapDot(state, picture, data.path[i]);
    if (!res.ok) return null;
  }
  if (state.won !== !!data.won) return null;
  if (state.drawnEdges.length !== data.drawnEdges.length) return null;
  return state;
}

// Finished-day records: { "2026-12-30": true, ... }
function recordWin(records, dateStr) {
  const out = Object.assign({}, records || {});
  out[dateStr] = true;
  return out;
}

function finishedInMonth(records, yearMonth) {
  return Object.keys(records || {}).filter((d) => d.startsWith(yearMonth)).sort();
}

// ---- Exports for Node tests ----
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    HOOK_LINE, HOME_HOOK_LINE, SHARE_TEXT, SHARE_CARD_TEXT, ITCH_LINE,
    CORE_ACTION_LINE, NEXT_STEP_LINE, NO_LINE_REASON, HINT_DEAD_END_MESSAGE,
    HINT_AFTER_WIN_MESSAGE, HINT_NONE_LEFT_MESSAGE, WIN_LINE,
    AD_PLACEHOLDER_TEXT, REMOVE_ADS_TEXT, MAX_HINTS,
    hashString, mulberry32, utcDateString, dotLabel, edgeKey, degrees,
    oddDegreeDots, passesOneStrokeTest, findCompletion, findSolution,
    solutionIsValid, generatePicture, dailyPicture, practicePicture,
    DAILY_OPTS, PRACTICE_OPTS, newGame, currentDot, linesLeft,
    legalNextDots, tapDot, undo, restart, useHint, shareCard,
    stateToSave, stateFromSave, recordWin, finishedInMonth,
  };
}

// ---- Page wiring (browser only) ----
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const SVGNS = "http://www.w3.org/2000/svg";

  let mode = "daily";           // "daily" or "practice"
  let picture = null;
  let state = null;
  let gameDateStr = utcDateString();
  let practiceSeed = 0;

  function showScreen(name) {
    for (const n of ["home", "game", "month"]) {
      $("screen-" + n).style.display = n === name ? "block" : "none";
    }
  }

  function dotXY(dot) {
    return { cx: 60 + dot.x * 95, cy: 60 + dot.y * 95 };
  }

  function drawPicture(svg, pic, st) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const drawn = st ? new Set(st.drawnEdges) : new Set();
    const glow = st ? new Set(legalNextDots(st, pic)) : new Set();
    const cur = st ? currentDot(st) : null;
    pic.edges.forEach(([a, b], i) => {
      const p = dotXY(pic.dots[a]), q = dotXY(pic.dots[b]);
      const line = document.createElementNS(SVGNS, "line");
      line.setAttribute("x1", p.cx); line.setAttribute("y1", p.cy);
      line.setAttribute("x2", q.cx); line.setAttribute("y2", q.cy);
      line.setAttribute("class", drawn.has(i) ? "edge drawn" : "edge");
      svg.appendChild(line);
    });
    pic.dots.forEach((dot, i) => {
      const p = dotXY(dot);
      const c = document.createElementNS(SVGNS, "circle");
      c.setAttribute("cx", p.cx); c.setAttribute("cy", p.cy); c.setAttribute("r", 17);
      let cls = "dot";
      if (glow.has(i)) cls += " glow";
      if (cur === i) cls += " current";
      c.setAttribute("class", cls);
      c.addEventListener("click", () => onTapDot(i));
      svg.appendChild(c);
      const t = document.createElementNS(SVGNS, "text");
      t.setAttribute("x", p.cx); t.setAttribute("y", p.cy + 34);
      t.setAttribute("class", "dot-label");
      t.textContent = dot.label;
      svg.appendChild(t);
    });
  }

  function renderGame(message) {
    drawPicture($("board"), picture, state);
    $("stat-drawn").textContent = state.drawnEdges.length;
    $("stat-left").textContent = linesLeft(state, picture);
    $("stat-hints").textContent = state.hintsLeft;
    $("game-title").textContent = mode === "daily" ? "Today's picture — " + gameDateStr : "Practice picture";
    if (state.won) {
      $("result-line").textContent = WIN_LINE;
      const card = shareCard(state, picture, gameDateStr);
      $("share-card").style.display = "block";
      $("share-date").textContent = card.date;
      $("share-text").textContent = card.text;
      drawPicture($("share-board"), picture, state);
    } else {
      $("result-line").textContent = message || "";
      $("share-card").style.display = "none";
    }
  }

  function onTapDot(i) {
    const res = tapDot(state, picture, i);
    if (!res.ok) { renderGame(res.reason); return; }
    if (state.won && mode === "daily") {
      let records = {};
      try { records = JSON.parse(localStorage.getItem("oneStrokeDaily.finished") || "{}"); } catch (e) { records = {}; }
      records = recordWin(records, gameDateStr);
      try { localStorage.setItem("oneStrokeDaily.finished", JSON.stringify(records)); } catch (e) {}
    }
    renderGame(state.won ? WIN_LINE : "");
  }

  function startDaily() {
    mode = "daily";
    gameDateStr = utcDateString();
    picture = dailyPicture(gameDateStr);
    state = newGame(picture);
    showScreen("game");
    renderGame("");
  }

  function startPractice(size) {
    mode = "practice";
    practiceSeed++;
    gameDateStr = utcDateString();
    picture = practicePicture(size, "seed-" + practiceSeed + "-" + Date.now());
    state = newGame(picture);
    showScreen("game");
    renderGame("");
  }

  function renderMonth() {
    let records = {};
    try { records = JSON.parse(localStorage.getItem("oneStrokeDaily.finished") || "{}"); } catch (e) { records = {}; }
    const ym = utcDateString().slice(0, 7);
    const days = finishedInMonth(records, ym);
    const list = $("month-list");
    list.innerHTML = "";
    if (!days.length) {
      const p = document.createElement("p");
      p.textContent = "No finished pictures yet this month.";
      list.appendChild(p);
    }
    for (const d of days) {
      const wrap = document.createElement("div");
      wrap.setAttribute("class", "month-item");
      const cap = document.createElement("p");
      cap.textContent = d;
      wrap.appendChild(cap);
      const svg = document.createElementNS(SVGNS, "svg");
      svg.setAttribute("viewBox", "0 0 500 400");
      svg.setAttribute("class", "board small");
      const pic = dailyPicture(d);
      const st = newGame(pic);
      st.drawnEdges = pic.edges.map((_, i) => i);
      st.won = true;
      drawPictureInto(svg, pic);
      wrap.appendChild(svg);
      list.appendChild(wrap);
    }
    showScreen("month");
  }

  function drawPictureInto(svg, pic) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    pic.edges.forEach(([a, b]) => {
      const p = dotXY(pic.dots[a]), q = dotXY(pic.dots[b]);
      const line = document.createElementNS(SVGNS, "line");
      line.setAttribute("x1", p.cx); line.setAttribute("y1", p.cy);
      line.setAttribute("x2", q.cx); line.setAttribute("y2", q.cy);
      line.setAttribute("class", "edge drawn");
      svg.appendChild(line);
    });
    pic.dots.forEach((dot) => {
      const p = dotXY(dot);
      const c = document.createElementNS(SVGNS, "circle");
      c.setAttribute("cx", p.cx); c.setAttribute("cy", p.cy); c.setAttribute("r", 17);
      c.setAttribute("class", "dot");
      svg.appendChild(c);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("btn-play-today").addEventListener("click", startDaily);
    $("btn-practice-small").addEventListener("click", () => startPractice("small"));
    $("btn-practice-medium").addEventListener("click", () => startPractice("medium"));
    $("btn-practice-large").addEventListener("click", () => startPractice("large"));
    $("btn-month").addEventListener("click", renderMonth);
    $("btn-back-home").addEventListener("click", () => showScreen("home"));
    $("btn-back-home-month").addEventListener("click", () => showScreen("home"));
    $("btn-hint").addEventListener("click", () => {
      const res = useHint(state, picture);
      renderGame(res.message);
    });
    $("btn-undo").addEventListener("click", () => {
      const res = undo(state);
      renderGame(res.ok ? "" : res.reason);
    });
    $("btn-restart").addEventListener("click", () => { restart(state); renderGame(""); });
    $("btn-share-copy").addEventListener("click", () => {
      const card = shareCard(state, picture, gameDateStr);
      if (card && navigator.clipboard) navigator.clipboard.writeText(SHARE_TEXT);
    });
  });
}
