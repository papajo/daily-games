'use strict';

/*
 * Pipe Connect Daily — pure logic + page wiring.
 * Pure logic (generation, connection walk, hints, storage) is separable from
 * the DOM code and is exported for Node tests. The DOM wiring at the bottom
 * only runs in a browser.
 *
 * Directions: 0 = North, 1 = East, 2 = South, 3 = West.
 * A piece rotation is a count of clockwise quarter-turns (0..3).
 * Turning a piece adds 1 to its rotation (mod 4); version 1 turns one way only.
 */

// ---------------------------------------------------------------------------
// Piece geometry
// ---------------------------------------------------------------------------

// Openings of each piece type at rotation 0.
const BASE_OPENINGS = {
  straight: [3, 1], // West, East
  bend: [0, 1],     // North, East
  tee: [0, 1, 3],   // North, East, West
};

const PIECE_TYPES = ['straight', 'bend', 'tee'];

const DIR_DELTA = [
  { dr: -1, dc: 0 }, // North
  { dr: 0, dc: 1 },  // East
  { dr: 1, dc: 0 },  // South
  { dr: 0, dc: -1 }, // West
];

function openingsFor(type, rot) {
  return BASE_OPENINGS[type]
    .map((d) => (d + rot) % 4)
    .sort((a, b) => a - b);
}

function oppositeDir(d) {
  return (d + 2) % 4;
}

// ---------------------------------------------------------------------------
// Seeded random generator (same seed string -> same numbers, everywhere)
// ---------------------------------------------------------------------------

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rand, n) {
  return Math.floor(rand() * n);
}

function shuffled(rand, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(rand, i + 1);
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

// ---------------------------------------------------------------------------
// Puzzle generation — solution-first, in the plan's exact order:
//   1. lay one working pipe path from the tap cell to the flower cell
//   2. record the correct turn for every path piece
//   3. fill the remaining cells with decoration pieces
//   4. scramble each path piece by a random non-zero number of quarter-turns
// ---------------------------------------------------------------------------

// Randomised depth-first search for a simple path across the grid.
function findPath(size, startRow, startCol, endRow, endCol, rand) {
  const visited = new Set();
  const path = [];
  function dfs(r, c) {
    const key = r * size + c;
    if (visited.has(key)) return false;
    visited.add(key);
    path.push([r, c]);
    if (r === endRow && c === endCol) return true;
    const order = shuffled(rand, [0, 1, 2, 3]);
    for (const d of order) {
      const nr = r + DIR_DELTA[d].dr;
      const nc = c + DIR_DELTA[d].dc;
      if (nr < 0 || nc < 0 || nr >= size || nc >= size) continue;
      if (dfs(nr, nc)) return true;
    }
    path.pop();
    return false;
  }
  dfs(startRow, startCol);
  return path;
}

// Direction from cell (r1,c1) toward the adjacent cell (r2,c2).
function dirBetween(r1, c1, r2, c2) {
  for (let d = 0; d < 4; d++) {
    if (r1 + DIR_DELTA[d].dr === r2 && c1 + DIR_DELTA[d].dc === c2) return d;
  }
  return -1;
}

// Find the rotation at which `type` has exactly the openings `needed`.
function rotationFor(type, needed) {
  const want = needed.slice().sort((a, b) => a - b).join(',');
  for (let rot = 0; rot < 4; rot++) {
    if (openingsFor(type, rot).join(',') === want) return rot;
  }
  return -1;
}

// Replaying the stored solution in path order must reach the win on the
// very last solution tap — never earlier (an early alternate route would
// lock the board and make the printed proven fewest wrong in play).
function replayWinsExactlyAtEnd(puzzle) {
  const rotations = puzzle.startRotations.slice();
  let tapCount = 0;
  for (const idx of puzzle.pathCells) {
    for (let i = 0; i < puzzle.solution[idx]; i++) {
      rotations[idx] = (rotations[idx] + 1) % 4;
      tapCount++;
      const open = connectionWalk(puzzle, rotations).flowerOpen;
      if (open !== (tapCount === puzzle.provenFewest)) return false;
    }
  }
  return tapCount === puzzle.provenFewest;
}

function generatePuzzle(options) {
  const size = options.size;
  const seedStr = String(options.seed);
  // Guards: never hand out a puzzle that already starts in the won position,
  // or whose stored solution wins before its last tap.
  for (let attempt = 0; attempt < 50; attempt++) {
    const puzzle = buildPuzzle(size, attempt === 0 ? seedStr : seedStr + '#' + attempt);
    const start = createState(puzzle);
    if (!start.won && replayWinsExactlyAtEnd(puzzle)) return puzzle;
  }
  return buildPuzzle(size, seedStr + '#final');
}

function buildPuzzle(size, seedStr) {
  const rand = mulberry32(hashSeed(seedStr));
  const tapRow = randInt(rand, size);
  const flowerRow = randInt(rand, size);

  // Step 1: lay one working pipe path from the tap cell to the flower cell.
  const path = findPath(size, tapRow, 0, flowerRow, size - 1, rand);
  const pathCells = path.map(([r, c]) => r * size + c);
  const pathSet = new Set(pathCells);

  const cells = new Array(size * size).fill(null);
  const solution = {}; // cell index -> taps that return it to its correct turn

  // Steps 2 + 4: record each path piece's correct turn, then scramble it.
  for (let i = 0; i < path.length; i++) {
    const [r, c] = path[i];
    const idx = r * size + c;
    // Opening toward where the water comes from (the tap for the first cell).
    const inDir = i === 0 ? 3 : dirBetween(r, c, path[i - 1][0], path[i - 1][1]);
    // Opening toward where the water goes next (the flower for the last cell).
    const outDir =
      i === path.length - 1 ? 1 : dirBetween(r, c, path[i + 1][0], path[i + 1][1]);
    const type = oppositeDir(inDir) === outDir ? 'straight' : 'bend';
    const correctRot = rotationFor(type, [inDir, outDir]);
    // Non-zero scramble. A straight piece turned by 2 has the same openings
    // as its correct turn, so straights only scramble by 1 or 3; bends by
    // 1, 2 or 3. Every path piece therefore starts truly off its solution.
    const scramble = type === 'straight' ? (rand() < 0.5 ? 1 : 3) : 1 + randInt(rand, 3);
    const startRot = (correctRot + scramble) % 4;
    solution[idx] = (4 - scramble) % 4;
    cells[idx] = { type, correctRot, startRot, isPath: true };
  }

  // Step 3: fill the remaining cells with decoration pieces and random turns.
  for (let idx = 0; idx < cells.length; idx++) {
    if (cells[idx]) continue;
    cells[idx] = {
      type: PIECE_TYPES[randInt(rand, PIECE_TYPES.length)],
      correctRot: null, // decoration has no correct turn; it is never required
      startRot: randInt(rand, 4),
      isPath: false,
    };
  }

  // Step 5: proven fewest turns = sum of the taps that undo every scramble.
  let provenFewest = 0;
  for (const idx of pathCells) provenFewest += solution[idx];

  return {
    size,
    seed: seedStr,
    tapRow,
    flowerRow,
    cells,
    pathCells,
    solution,
    provenFewest,
    startRotations: cells.map((cell) => cell.startRot),
  };
}

function dailyPuzzle(dateStr) {
  // The daily puzzle is always a 5 by 5 grid, seeded by the UTC date string.
  return generatePuzzle({ size: 5, seed: 'daily:' + dateStr });
}

function practicePuzzle(size, seedStr) {
  return generatePuzzle({ size, seed: 'practice:' + seedStr });
}

// ---------------------------------------------------------------------------
// Play state and rules
// ---------------------------------------------------------------------------

function createState(puzzle) {
  const state = {
    rotations: puzzle.startRotations.slice(),
    turns: 0,
    hintsLeft: 2,
    won: false,
  };
  state.won = connectionWalk(puzzle, state.rotations).flowerOpen;
  return state;
}

function tapsToCorrect(puzzle, state, idx) {
  const correct = puzzle.cells[idx].correctRot;
  if (correct === null) return 0;
  return (correct - state.rotations[idx] + 4) % 4;
}

// Walk the pipe connections from the tap. Returns the set of connected cell
// indexes and whether the walk reaches the flower.
function connectionWalk(puzzle, rotations) {
  const size = puzzle.size;
  const connected = new Set();
  const startIdx = puzzle.tapRow * size + 0;
  const endIdx = puzzle.flowerRow * size + (size - 1);
  // The tap feeds the first cell from the West; it must have a West opening.
  if (!openingsFor(puzzle.cells[startIdx].type, rotations[startIdx]).includes(3)) {
    return { connected, flowerOpen: false };
  }
  const queue = [startIdx];
  connected.add(startIdx);
  while (queue.length > 0) {
    const idx = queue.shift();
    const r = Math.floor(idx / size);
    const c = idx % size;
    for (const d of openingsFor(puzzle.cells[idx].type, rotations[idx])) {
      const nr = r + DIR_DELTA[d].dr;
      const nc = c + DIR_DELTA[d].dc;
      if (nr < 0 || nc < 0 || nr >= size || nc >= size) continue;
      const nIdx = nr * size + nc;
      if (connected.has(nIdx)) continue;
      if (openingsFor(puzzle.cells[nIdx].type, rotations[nIdx]).includes(oppositeDir(d))) {
        connected.add(nIdx);
        queue.push(nIdx);
      }
    }
  }
  const flowerOpen =
    connected.has(endIdx) &&
    openingsFor(puzzle.cells[endIdx].type, rotations[endIdx]).includes(1);
  return { connected, flowerOpen };
}

function tapPiece(puzzle, state, idx) {
  if (state.won) {
    // The board is locked after a win.
    return { moved: false, won: true, reason: 'locked' };
  }
  state.rotations[idx] = (state.rotations[idx] + 1) % 4;
  state.turns += 1;
  const walk = connectionWalk(puzzle, state.rotations);
  if (walk.flowerOpen) state.won = true;
  return { moved: true, won: state.won, connected: walk.connected };
}

function restart(puzzle, state) {
  state.rotations = puzzle.startRotations.slice();
  state.turns = 0;
  state.hintsLeft = 2;
  state.won = false;
  return state;
}

// A hint comes from the stored proven solution, read from the current
// position: the first path piece (in path order) that is not yet at its
// correct turn, and how many more taps return it there.
function useHint(puzzle, state) {
  if (state.won) {
    return { ok: false, message: 'The flower is already open — no hint needed, and no hint was used.' };
  }
  if (state.hintsLeft <= 0) {
    return { ok: false, message: 'No hints left for this puzzle.' };
  }
  for (const idx of puzzle.pathCells) {
    const taps = tapsToCorrect(puzzle, state, idx);
    if (taps > 0) {
      state.hintsLeft -= 1;
      const r = Math.floor(idx / puzzle.size) + 1;
      const c = (idx % puzzle.size) + 1;
      return {
        ok: true,
        cellIndex: idx,
        taps,
        message:
          'Hint: turn this piece ' + taps + ' more ' + (taps === 1 ? 'time' : 'times') +
          ' — it is the piece at row ' + r + ', column ' + c + '.',
      };
    }
  }
  return { ok: false, message: 'Every path piece is already in place — no hint was used.' };
}

// Share card text only (no puzzle picture, so no spoilers). Only after a win.
function buildShareText(puzzle, state) {
  if (!state.won) return null;
  return (
    "I opened today's flower in Pipe Connect Daily in " + state.turns +
    ' turns. Proven fewest: ' + puzzle.provenFewest + '.'
  );
}

// ---------------------------------------------------------------------------
// Storage — finished days, saved on the device only
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'pipe-connect-daily-v1';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function loadRecord(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { finished: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.finished) return parsed;
    return { finished: {} };
  } catch (err) {
    return { finished: {} };
  }
}

function saveRecord(storage, record) {
  storage.setItem(STORAGE_KEY, JSON.stringify(record));
}

function recordWin(storage, dateStr, turns, fewest) {
  const record = loadRecord(storage);
  record.finished[dateStr] = { turns, fewest };
  saveRecord(storage, record);
  return record;
}

// ---------------------------------------------------------------------------
// Exports (Node tests) — the DOM wiring below only runs in a browser.
// ---------------------------------------------------------------------------

const PipeConnectApi = {
  BASE_OPENINGS,
  openingsFor,
  oppositeDir,
  hashSeed,
  mulberry32,
  generatePuzzle,
  dailyPuzzle,
  practicePuzzle,
  createState,
  tapsToCorrect,
  connectionWalk,
  tapPiece,
  restart,
  useHint,
  buildShareText,
  STORAGE_KEY,
  createMemoryStorage,
  loadRecord,
  saveRecord,
  recordWin,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PipeConnectApi;
}
if (typeof globalThis !== 'undefined') {
  globalThis.PipeConnect = PipeConnectApi;
}

// ---------------------------------------------------------------------------
// Page wiring (browser only)
// ---------------------------------------------------------------------------

if (typeof document !== 'undefined') {
  const el = (id) => document.getElementById(id);

  const screens = {
    home: el('screen-home'),
    game: el('screen-game'),
    month: el('screen-month'),
  };

  let storage = null;
  try {
    storage = window.localStorage;
    storage.getItem(STORAGE_KEY);
  } catch (err) {
    storage = createMemoryStorage();
  }

  let current = null; // { puzzle, state, mode, dateStr }

  function showScreen(name) {
    for (const key of Object.keys(screens)) {
      screens[key].style.display = key === name ? 'block' : 'none';
    }
  }

  function todayUtcString() {
    return new Date().toISOString().slice(0, 10);
  }

  function cellSvg(type, rot, connected) {
    const color = connected ? '#1f7ae0' : '#8a8a8a';
    let shape = '';
    if (type === 'straight') {
      shape = '<line x1="2" y1="20" x2="38" y2="20"/>';
    } else if (type === 'bend') {
      shape = '<path d="M20 2 L20 20 L38 20" fill="none"/>';
    } else {
      shape = '<path d="M2 20 L38 20 M20 20 L20 2" fill="none"/>';
    }
    return (
      '<svg viewBox="0 0 40 40" aria-hidden="true">' +
      '<g transform="rotate(' + rot * 90 + ' 20 20)" stroke="' + color +
      '" stroke-width="7" stroke-linecap="round">' + shape + '</g>' +
      '<circle cx="20" cy="20" r="3.5" fill="' + color + '"/></svg>'
    );
  }

  function flowerSvg(open) {
    const petal = open ? '#e86aa8' : '#9db38a';
    const center = open ? '#f7c948' : '#7d8f6e';
    let petals = '';
    const spots = [[30, 12], [42, 22], [38, 36], [22, 36], [18, 22]];
    for (const [cx, cy] of spots) {
      petals += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (open ? 8 : 6) + '" fill="' + petal + '"/>';
    }
    return (
      '<svg viewBox="0 0 60 80" aria-hidden="true">' +
      '<path d="M30 44 L30 76" stroke="#4c8a3f" stroke-width="5" stroke-linecap="round"/>' +
      petals +
      '<circle cx="30" cy="24" r="6" fill="' + center + '"/></svg>'
    );
  }

  function renderGame(message) {
    const { puzzle, state } = current;
    const walk = connectionWalk(puzzle, state.rotations);
    el('game-title').textContent =
      current.mode === 'daily'
        ? "Today's puzzle — " + current.dateStr
        : 'Practice — ' + puzzle.size + ' by ' + puzzle.size;
    el('meta-line').textContent =
      'Turns: ' + state.turns +
      ' · Proven fewest: ' + puzzle.provenFewest +
      ' · Hints left: ' + state.hintsLeft;
    el('flower-box').innerHTML =
      flowerSvg(state.won) +
      '<div class="side-label">' + (state.won ? 'Flower open!' : 'Flower') + '</div>';

    const grid = el('grid');
    grid.style.gridTemplateColumns = 'repeat(' + puzzle.size + ', 1fr)';
    grid.innerHTML = '';
    puzzle.cells.forEach((cell, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell';
      btn.innerHTML = cellSvg(cell.type, state.rotations[idx], walk.connected.has(idx));
      btn.setAttribute(
        'aria-label',
        'Pipe piece, row ' + (Math.floor(idx / puzzle.size) + 1) +
          ', column ' + ((idx % puzzle.size) + 1)
      );
      btn.addEventListener('click', () => {
        if (state.won) {
          renderGame('This puzzle is finished — the board is locked.');
          return;
        }
        const before = walk.connected.size;
        tapPiece(puzzle, state, idx);
        if (state.won) {
          onWin();
          renderGame(
            'The water flows and the flower opens! You used ' + state.turns +
              ' turns. Proven fewest: ' + puzzle.provenFewest + '.'
          );
        } else {
          const now = connectionWalk(puzzle, state.rotations).connected.size;
          renderGame(now > before ? 'That piece is connected to the tap.' : '');
        }
      });
      grid.appendChild(btn);
    });

    el('result-line').textContent = message || '';
    const share = el('share-card');
    const text = buildShareText(puzzle, state);
    if (text) {
      share.style.display = 'block';
      el('share-text').textContent = text;
    } else {
      share.style.display = 'none';
    }
  }

  function onWin() {
    if (current.mode === 'daily') {
      recordWin(storage, current.dateStr, current.state.turns, current.puzzle.provenFewest);
    }
  }

  function startDaily() {
    const dateStr = todayUtcString();
    const puzzle = dailyPuzzle(dateStr);
    current = { puzzle, state: createState(puzzle), mode: 'daily', dateStr };
    showScreen('game');
    renderGame('');
  }

  function startPractice(size) {
    const seed = size + ':' + Date.now() + ':' + Math.floor(Math.random() * 1e9);
    const puzzle = practicePuzzle(size, seed);
    current = { puzzle, state: createState(puzzle), mode: 'practice', dateStr: null };
    showScreen('game');
    renderGame('');
  }

  function renderMonth() {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth();
    const record = loadRecord(storage);
    el('month-title').textContent =
      now.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' }) + ' ' + year;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const grid = el('month-grid');
    grid.innerHTML = '';
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr =
        year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      const cell = document.createElement('div');
      cell.className = 'month-cell';
      const entry = record.finished[dateStr];
      if (entry) {
        cell.classList.add('done');
        cell.textContent = day + ' ✓ ' + entry.turns;
        cell.title = 'Finished in ' + entry.turns + ' turns (proven fewest ' + entry.fewest + ')';
      } else {
        cell.textContent = String(day);
      }
      grid.appendChild(cell);
    }
    showScreen('month');
  }

  function init() {
    el('today-line').textContent = "Today's puzzle — " + todayUtcString();
    el('play-daily').addEventListener('click', startDaily);
    document.querySelectorAll('.practice-btn').forEach((btn) => {
      btn.addEventListener('click', () => startPractice(parseInt(btn.dataset.size, 10)));
    });
    el('month-btn').addEventListener('click', renderMonth);
    el('month-back').addEventListener('click', () => showScreen('home'));
    el('game-back').addEventListener('click', () => showScreen('home'));
    el('hint-btn').addEventListener('click', () => {
      if (!current) return;
      const result = useHint(current.puzzle, current.state);
      renderGame(result.message);
    });
    el('restart-btn').addEventListener('click', () => {
      if (!current) return;
      restart(current.puzzle, current.state);
      renderGame('Back to the start — every piece is at its starting turn.');
    });
    el('remove-ads-btn').addEventListener('click', () => {
      el('ad-box').style.display = 'none';
      el('remove-ads-btn').textContent = 'Ads removed (test) — thank you!';
      el('remove-ads-btn').disabled = true;
    });
    el('copy-share-btn').addEventListener('click', () => {
      const text = el('share-text').textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
    });
    showScreen('home');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}
