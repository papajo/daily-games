'use strict';
/* Ring Stack Daily — pure logic + page wiring.
   Pure logic is importable by Node for tests; DOM code is guarded at the bottom. */

// ---------- Required lines (word for word from the plan) ----------
const LINES = {
  hook: "Rebuild today's scattered ring stack on the gold peg in the fewest moves — the best score is proven before you start.",
  shareText: "I rebuilt today's ring stack in 13 moves — proven best was 12. Can you match it? Play Ring Stack Daily.",
  itch: "The Itch: restlessness at the moment the stack is almost rebuilt and one big ring is sitting on the wrong peg.",
  coreAction: "Core action: tap the top ring, then tap the peg it should land on in 2 taps.",
  nextStep: "Next step: the big button is Share your stack card and see tomorrow's stack."
};

const GOLD_PEG = 2; // peg indexes: 0 left, 1 middle, 2 gold (right)
const PEG_NAMES = ['the left peg', 'the middle peg', 'the gold peg'];
const DAILY_RINGS = 5;
const DAILY_BEST_MIN = 10;
const DAILY_BEST_MAX = 16;
const DAILY_SCATTER_MOVES = 30;
const MAX_HINTS = 2;
const RING_COLORS = ['#e63946', '#f4842b', '#f2c41b', '#3fae5a', '#2b7de0', '#7d4fc9'];

// ---------- Small helpers ----------
function clonePegs(pegs) { return pegs.map(p => p.slice()); }
function pegsKey(pegs) { return pegs.map(p => p.join(',')).join('|'); }
function todayUTC() { return new Date().toISOString().slice(0, 10); }

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function makeRng(seedStr) {
  let a = hashString(seedStr) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Core rules ----------
function finishedPegs(ringCount) {
  const pegs = [[], [], []];
  for (let s = ringCount; s >= 1; s--) pegs[GOLD_PEG].push(s); // bottom..top
  return pegs;
}
function isLegal(pegs) {
  for (const peg of pegs) {
    for (let i = 1; i < peg.length; i++) {
      if (peg[i] > peg[i - 1]) return false; // a bigger ring sits on a smaller one
    }
  }
  return true;
}
function isFinished(pegs, ringCount) {
  if (pegs[GOLD_PEG].length !== ringCount) return false;
  for (let peg = 0; peg < 3; peg++) if (peg !== GOLD_PEG && pegs[peg].length !== 0) return false;
  for (let i = 0; i < ringCount; i++) if (pegs[GOLD_PEG][i] !== ringCount - i) return false;
  return true;
}
function topRing(pegs, peg) { const p = pegs[peg]; return p.length ? p[p.length - 1] : null; }

// All legal moves from a position: [{ring, from, to}]
function legalMoves(pegs) {
  const moves = [];
  for (let from = 0; from < 3; from++) {
    const ring = topRing(pegs, from);
    if (ring === null) continue;
    for (let to = 0; to < 3; to++) {
      if (to === from) continue;
      const dest = topRing(pegs, to);
      if (dest === null || dest > ring) moves.push({ ring, from, to });
    }
  }
  return moves;
}
function applyMove(pegs, move) {
  const next = clonePegs(pegs);
  const ring = next[move.from].pop();
  next[move.to].push(ring);
  return next;
}

// Breadth-first search: fewest-move path from start to the finished stack.
// Returns an array of moves, or null if unreachable.
function bfsSolve(startPegs, ringCount) {
  const startKey = pegsKey(startPegs);
  if (isFinished(startPegs, ringCount)) return [];
  const prev = new Map(); // key -> {fromKey, move}
  const queue = [clonePegs(startPegs)];
  prev.set(startKey, null);
  while (queue.length) {
    const cur = queue.shift();
    const curKey = pegsKey(cur);
    for (const move of legalMoves(cur)) {
      const next = applyMove(cur, move);
      const key = pegsKey(next);
      if (prev.has(key)) continue;
      prev.set(key, { fromKey: curKey, move });
      if (isFinished(next, ringCount)) {
        const path = [];
        let k = key;
        while (prev.get(k)) { path.unshift(prev.get(k).move); k = prev.get(k).fromKey; }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

// ---------- Generation (plan order: finished stack -> scatter -> BFS proof) ----------
function scatter(ringCount, scatterMoves, rng) {
  let pegs = finishedPegs(ringCount);
  let last = null;
  for (let i = 0; i < scatterMoves; i++) {
    let options = legalMoves(pegs);
    if (last) {
      const filtered = options.filter(m => !(m.from === last.to && m.to === last.from && m.ring === last.ring));
      if (filtered.length) options = filtered;
    }
    const move = options[Math.floor(rng() * options.length)];
    pegs = applyMove(pegs, move);
    last = move;
  }
  return pegs;
}

function generateStack(ringCount, seedStr, scatterMoves, bestMin, bestMax) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const rng = makeRng(seedStr + '#' + attempt);
    const start = scatter(ringCount, scatterMoves, rng);
    if (isFinished(start, ringCount)) continue;
    const solution = bfsSolve(start, ringCount);
    if (!solution) continue;
    if (solution.length < bestMin || solution.length > bestMax) continue;
    return { rings: ringCount, start, solution, provenBest: solution.length };
  }
  return null;
}

function generateDaily(dateStr) {
  return generateStack(DAILY_RINGS, 'daily:' + dateStr, DAILY_SCATTER_MOVES, DAILY_BEST_MIN, DAILY_BEST_MAX);
}
function generatePractice(ringCount, seedStr) {
  // Practice keeps the same generation and proof; band is wider than the daily's.
  return generateStack(ringCount, 'practice:' + seedStr, ringCount * 6, 4, 40);
}

// ---------- Game state ----------
function createGame(gen, mode, dateStr) {
  return {
    mode,                       // 'daily' | 'practice'
    dateStr: dateStr || null,   // daily only
    rings: gen.rings,
    start: clonePegs(gen.start),
    pegs: clonePegs(gen.start),
    solution: gen.solution.map(m => ({ ring: m.ring, from: m.from, to: m.to })),
    provenBest: gen.provenBest,
    moves: 0,
    history: [],                // moves the player made: {ring, from, to}
    selected: null,             // peg index whose top ring is selected
    hintsUsed: 0,
    won: false
  };
}

// Tap a ring: only the top ring of a peg can be selected.
function tapRing(state, pegIndex, ringSize) {
  if (state.won) return { ok: false, message: '' };
  const top = topRing(state.pegs, pegIndex);
  if (top === null || ringSize !== top) {
    return { ok: false, message: '' }; // selects nothing, changes nothing
  }
  state.selected = pegIndex;
  return { ok: true, message: '' };
}

// Tap a peg: with a selection, try to move the selected ring there.
function tapPeg(state, pegIndex) {
  if (state.won) return { ok: false, message: '' };
  if (state.selected === null) return { ok: false, message: '' };
  const from = state.selected;
  if (pegIndex === from) { state.selected = null; return { ok: true, message: '' }; }
  const ring = topRing(state.pegs, from);
  const dest = topRing(state.pegs, pegIndex);
  if (dest !== null && dest < ring) {
    // Refused: state (including selection) is left exactly as it was? Plan: nothing moves,
    // state unchanged, one plain line. We clear nothing and move nothing.
    return { ok: false, message: 'Ring ' + ring + ' cannot sit on ring ' + dest + '.' };
  }
  const move = { ring, from, to: pegIndex };
  state.pegs = applyMove(state.pegs, move);
  state.history.push(move);
  state.moves += 1;
  state.selected = null;
  if (isFinished(state.pegs, state.rings)) {
    state.won = true;
    return { ok: true, message: 'Stack rebuilt in ' + state.moves + ' moves — proven best was ' + state.provenBest + '.' };
  }
  return { ok: true, message: '' };
}

function undo(state) {
  if (!state.history.length) return { ok: false, message: '' };
  const last = state.history.pop();
  state.pegs = applyMove(state.pegs, { ring: last.ring, from: last.to, to: last.from });
  state.moves -= 1;
  state.selected = null;
  state.won = false;
  return { ok: true, message: '' };
}

function useHint(state) {
  if (state.won) return { ok: false, spent: false, message: '' }; // not spent after a win
  if (state.hintsUsed >= MAX_HINTS) return { ok: false, spent: false, message: '' };
  const path = bfsSolve(state.pegs, state.rings);
  if (!path || !path.length) return { ok: false, spent: false, message: '' };
  const move = path[0];
  state.hintsUsed += 1;
  return {
    ok: true, spent: true, move,
    message: 'Move ring ' + move.ring + ' to ' + PEG_NAMES[move.to] + '.'
  };
}

function shareCard(state) {
  if (!state.won) return null;
  return {
    moves: state.moves,
    provenBest: state.provenBest,
    text: 'I rebuilt today\'s ring stack in ' + state.moves + ' moves — proven best was ' + state.provenBest + '. Can you match it? Play Ring Stack Daily.'
  };
}

// ---------- Storage (device only) ----------
const STORE_KEY = 'ring-stack-daily-v1';
function emptyStore() { return { days: {} }; } // days[dateStr] = {mark:'rebuilt'|'practice-only', moves, provenBest}
function loadStore(storage) {
  try {
    const raw = storage.getItem(STORE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.days) return emptyStore();
    return parsed;
  } catch (e) { return emptyStore(); }
}
function saveStore(storage, store) { storage.setItem(STORE_KEY, JSON.stringify(store)); }
function recordWin(storage, dateStr, state) {
  const store = loadStore(storage);
  const prev = store.days[dateStr];
  if (state.mode === 'daily') {
    store.days[dateStr] = { mark: 'rebuilt', moves: state.moves, provenBest: state.provenBest };
  } else if (!prev || prev.mark !== 'rebuilt') {
    store.days[dateStr] = { mark: 'practice-only', moves: state.moves, provenBest: state.provenBest };
  }
  saveStore(storage, store);
  return store;
}
// Full game-state round trip (used by tests and for save/load checks).
function serializeGame(state) { return JSON.stringify(state); }
function deserializeGame(json) { return JSON.parse(json); }

// ---------- Exports for Node tests ----------
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    LINES, GOLD_PEG, PEG_NAMES, DAILY_RINGS, DAILY_BEST_MIN, DAILY_BEST_MAX, MAX_HINTS, RING_COLORS,
    clonePegs, pegsKey, todayUTC, hashString, makeRng,
    finishedPegs, isLegal, isFinished, topRing, legalMoves, applyMove, bfsSolve,
    generateDaily, generatePractice, createGame, tapRing, tapPeg, undo, useHint, shareCard,
    loadStore, saveStore, recordWin, serializeGame, deserializeGame, STORE_KEY
  };
}

// ---------- Page wiring ----------
if (typeof document !== 'undefined' && document.getElementById('home-screen')) {
  const $ = id => document.getElementById(id);
  const storage = window.localStorage;
  let game = null;

  const screens = ['home-screen', 'stack-screen', 'month-screen'];
  function show(id) { screens.forEach(s => { $(s).style.display = (s === id) ? 'block' : 'none'; }); }

  function renderHome() {
    $('today-line').textContent = "Today's stack — " + todayUTC();
    show('home-screen');
  }

  function startDaily() {
    const dateStr = todayUTC();
    const store = loadStore(storage);
    if (store.days[dateStr] && store.days[dateStr].mark === 'rebuilt') {
      $('home-result').textContent = 'You already rebuilt today\'s stack in ' + store.days[dateStr].moves + ' moves — proven best was ' + store.days[dateStr].provenBest + '. A finished day cannot be replayed as the daily.';
      return;
    }
    $('home-result').textContent = '';
    game = createGame(generateDaily(dateStr), 'daily', dateStr);
    renderStack();
    show('stack-screen');
  }

  function startPractice(ringCount) {
    const seed = 'p' + ringCount + '-' + Date.now() + '-' + Math.floor(Math.random() * 1e9);
    game = createGame(generatePractice(ringCount, seed), 'practice', null);
    renderStack();
    show('stack-screen');
  }

  function renderStack() {
    $('stack-title').textContent = game.mode === 'daily' ? "Today's stack" : 'Practice stack — ' + game.rings + ' rings';
    $('best-line').textContent = 'Proven best: ' + game.provenBest + ' moves. Rebuild the full stack on the gold peg.';
    $('moves-line').textContent = 'Your moves: ' + game.moves + ' · Hints left: ' + (MAX_HINTS - game.hintsUsed);
    const board = $('pegs');
    board.innerHTML = '';
    for (let peg = 0; peg < 3; peg++) {
      const col = document.createElement('div');
      col.className = 'peg' + (peg === GOLD_PEG ? ' gold' : '');
      const label = document.createElement('div');
      label.className = 'peg-label';
      label.textContent = peg === GOLD_PEG ? 'Gold peg' : (peg === 0 ? 'Left peg' : 'Middle peg');
      col.appendChild(label);
      const stack = document.createElement('div');
      stack.className = 'peg-stack';
      // Render top-first so the top ring appears at the top of the column.
      const ringsTopFirst = game.pegs[peg].slice().reverse();
      ringsTopFirst.forEach((ring, idx) => {
        const el = document.createElement('button');
        el.className = 'ring' + (game.selected === peg && idx === 0 ? ' selected' : '');
        el.textContent = ring;
        el.style.width = (34 + ring * 11) + '%';
        el.style.background = RING_COLORS[ring - 1];
        el.addEventListener('click', ev => {
          ev.stopPropagation();
          const r = tapRing(game, peg, ring);
          if (!r.ok && ring !== topRing(game.pegs, peg)) setResult('Only the top ring of a peg can move.');
          renderStack();
        });
        stack.appendChild(el);
      });
      if (!game.pegs[peg].length) {
        const empty = document.createElement('div');
        empty.className = 'empty-peg';
        empty.textContent = 'empty';
        stack.appendChild(empty);
      }
      col.appendChild(stack);
      col.addEventListener('click', () => {
        if (game.selected === null) return;
        const r = tapPeg(game, peg);
        if (r.message) setResult(r.message);
        afterMove();
      });
      board.appendChild(col);
    }
    $('share-card').style.display = 'none';
  }

  function setResult(msg) { $('result-line').textContent = msg || ''; }

  function afterMove() {
    renderStack();
    if (game.won) {
      recordWin(storage, todayUTC(), game);
      const card = shareCard(game);
      $('share-text').textContent = card.text;
      $('share-moves').textContent = 'Your moves: ' + card.moves + ' · Proven best: ' + card.provenBest;
      $('share-card').style.display = 'block';
      setResult('Stack rebuilt in ' + game.moves + ' moves — proven best was ' + game.provenBest + '.');
    }
  }

  function renderMonth() {
    const now = new Date();
    const year = now.getUTCFullYear(), month = now.getUTCMonth();
    const store = loadStore(storage);
    $('month-title').textContent = now.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }) + ' ' + year;
    const grid = $('month-grid');
    grid.innerHTML = '';
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      const cell = document.createElement('div');
      cell.className = 'day-cell';
      const rec = store.days[dateStr];
      let label = d + '';
      if (rec && rec.mark === 'rebuilt') { label += ' ✓ rebuilt'; cell.classList.add('rebuilt'); }
      else if (rec && rec.mark === 'practice-only') { label += ' · practice'; cell.classList.add('practice'); }
      cell.textContent = label;
      grid.appendChild(cell);
    }
    show('month-screen');
  }

  $('play-daily').addEventListener('click', startDaily);
  document.querySelectorAll('.practice-btn').forEach(btn => {
    btn.addEventListener('click', () => startPractice(parseInt(btn.dataset.rings, 10)));
  });
  $('month-btn').addEventListener('click', renderMonth);
  $('month-back').addEventListener('click', renderHome);
  $('stack-home').addEventListener('click', renderHome);
  $('undo-btn').addEventListener('click', () => { if (game) { undo(game); setResult(''); renderStack(); } });
  $('hint-btn').addEventListener('click', () => {
    if (!game) return;
    const before = game.hintsUsed;
    const r = useHint(game);
    if (r.ok) setResult(r.message);
    else if (game.won) setResult('The stack is already rebuilt — no hint needed.');
    else if (before >= MAX_HINTS) setResult('No hints left today.');
    renderStack();
    if (r.ok) setResult(r.message);
  });
  $('share-btn').addEventListener('click', () => {
    const card = shareCard(game);
    if (!card) return;
    const done = () => setResult('Share text copied — paste it anywhere.');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(card.text).then(done, done);
    } else { done(); }
  });

  renderHome();
}
