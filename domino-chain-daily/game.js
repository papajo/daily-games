'use strict';
/*
 * Domino Chain Daily — pure game logic plus browser wiring.
 * The logic half (DominoChain) has no DOM access and can be imported by Node
 * for the automated tests in tests/run-tests.mjs. The wiring at the bottom
 * only runs in a browser (guarded by typeof document).
 */
const DominoChain = (() => {
  const LINES = {
    hook: 'Use every domino to build one perfect chain — touching ends must match.',
    shareText: "I used all 10 dominoes in today's chain with no tile left over — can you finish yours? Play Domino Chain Daily.",
    itch: 'restlessness at the moment one tile is left in the tray and nothing seems to fit.',
    coreAction: 'tap a domino, then tap the glowing chain end it fits in 2 taps.',
    nextStep: "the big button is Share your chain card and see tomorrow's chain."
  };

  // Fixed colour and shape mark for each pip value 0-6 (plan: each number has
  // its own colour and shape mark, so the game is playable without dots alone).
  const NUMBER_STYLE = {
    0: { color: '#8a8a8a', shape: '○' },
    1: { color: '#c62828', shape: '●' },
    2: { color: '#ef6c00', shape: '▲' },
    3: { color: '#c9a100', shape: '■' },
    4: { color: '#2e7d32', shape: '◆' },
    5: { color: '#1565c0', shape: '★' },
    6: { color: '#6a1b9a', shape: '⬟' }
  };

  const MAX_HINTS = 2;
  const DAILY_TRAY_SIZE = 10;
  const PRACTICE_SIZES = [7, 10, 13];

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  // Deterministic seed hash (FNV-1a) and PRNG (mulberry32) so a date always
  // produces the same puzzle in every run, on every device.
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
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function verifySolution(tiles, solution) {
    if (!Array.isArray(solution) || solution.length !== tiles.length) return false;
    const ids = new Set(tiles.map(t => t.id));
    const seen = new Set();
    for (let i = 0; i < solution.length; i++) {
      const s = solution[i];
      if (!ids.has(s.id) || seen.has(s.id)) return false;
      seen.add(s.id);
      const src = tiles.find(t => t.id === s.id);
      const okFwd = s.left === src.a && s.right === src.b;
      const okRev = s.left === src.b && s.right === src.a;
      if (!okFwd && !okRev) return false;
      if (i > 0 && solution[i - 1].right !== s.left) return false;
    }
    return seen.size === tiles.length;
  }

  /*
   * Generation, in the plan's exact order:
   * (a) build a finished chain first — a starter tile, then keep adding a tile
   *     whose one end matches the current open end (here: a value sequence
   *     v0..vn, tile i is (v[i], v[i+1]), so each new tile matches by
   *     construction, turned as needed);
   * (b) record that finished chain, in order with its turned directions, as
   *     the stored solution;
   * (c) shuffle the non-starter tiles into the tray.
   * The built chain is verified before use; if verification ever failed, the
   * set would be discarded and regenerated with a new seed, never shown broken.
   */
  function generateChain(seed, traySize) {
    let attempt = 0;
    while (true) {
      const useSeed = (seed + attempt) >>> 0;
      const rng = mulberry32(useSeed);
      const total = traySize + 1; // tray tiles + 1 starter tile
      const seq = [];
      for (let i = 0; i <= total; i++) seq.push(Math.floor(rng() * 7));
      const tiles = [];
      for (let i = 0; i < total; i++) tiles.push({ id: 't' + i, a: seq[i], b: seq[i + 1] });
      const solution = tiles.map(t => ({
        id: t.id, a: t.a, b: t.b,
        left: t.a, right: t.b,
        flipped: false
      }));
      if (verifySolution(tiles, solution)) {
        const tray = tiles.slice(1).map(t => ({ id: t.id, a: t.a, b: t.b }));
        for (let i = tray.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          const tmp = tray[i]; tray[i] = tray[j]; tray[j] = tmp;
        }
        return {
          seed: useSeed,
          traySize: traySize,
          starter: { id: tiles[0].id, a: tiles[0].a, b: tiles[0].b },
          tray: tray,
          solution: solution
        };
      }
      attempt++;
    }
  }

  function getDailyPuzzle(dateStr) {
    return generateChain(hashSeed('domino-chain-daily:' + dateStr), DAILY_TRAY_SIZE);
  }
  function getPracticePuzzle(size, seed) {
    return generateChain(seed >>> 0, size);
  }

  function newGame(puzzle, opts) {
    opts = opts || {};
    const starter = puzzle.solution[0];
    return {
      mode: opts.mode || 'daily',
      dateStr: opts.dateStr || null,
      practiceSize: opts.practiceSize || null,
      traySize: puzzle.traySize,
      seed: puzzle.seed,
      chain: [clone(starter)],
      tray: clone(puzzle.tray),
      hintsUsed: 0,
      status: 'playing',
      history: [],
      solution: clone(puzzle.solution)
    };
  }

  function leftEnd(state) { return state.chain[0].left; }
  function rightEnd(state) { return state.chain[state.chain.length - 1].right; }

  // Work out how a tray tile would sit on an end, turning it if needed.
  // Returns the placed entry, or null if the tile does not fit that end.
  function orientationFor(tile, end, needed) {
    if (end === 'right') {
      if (tile.a === needed) return { id: tile.id, a: tile.a, b: tile.b, left: tile.a, right: tile.b, flipped: false };
      if (tile.b === needed) return { id: tile.id, a: tile.a, b: tile.b, left: tile.b, right: tile.a, flipped: true };
      return null;
    }
    // left end: the placed tile's right side must equal the needed value
    if (tile.b === needed) return { id: tile.id, a: tile.a, b: tile.b, left: tile.a, right: tile.b, flipped: false };
    if (tile.a === needed) return { id: tile.id, a: tile.a, b: tile.b, left: tile.b, right: tile.a, flipped: true };
    return null;
  }

  function placeTile(state, tileId, end) {
    if (state.status === 'won') {
      return { ok: false, state: state, message: 'This chain is already complete.' };
    }
    const idx = state.tray.findIndex(t => t.id === tileId);
    if (idx === -1) {
      return { ok: false, state: state, message: 'That tile is not in the tray.' };
    }
    if (end !== 'left' && end !== 'right') {
      return { ok: false, state: state, message: 'Pick the left or the right chain end.' };
    }
    const tile = state.tray[idx];
    const needed = end === 'left' ? leftEnd(state) : rightEnd(state);
    const placed = orientationFor(tile, end, needed);
    if (!placed) {
      return { ok: false, state: state, message: 'That end needs a ' + needed + '.' };
    }
    const s = clone(state);
    s.tray.splice(idx, 1);
    if (end === 'left') s.chain.unshift(placed); else s.chain.push(placed);
    s.history.push({ id: tileId, end: end });
    let message = needed + ' meets ' + needed + '.';
    if (s.tray.length === 0) {
      s.status = 'won';
      message = 'Chain complete — all ' + s.traySize + ' tiles used.';
    }
    return { ok: true, state: s, message: message, placed: placed };
  }

  function undo(state) {
    if (state.status === 'won') {
      return { ok: false, state: state, message: 'This chain is already complete.' };
    }
    if (state.history.length === 0) {
      return { ok: false, state: state, message: 'The starter tile cannot be undone.' };
    }
    const s = clone(state);
    const last = s.history.pop();
    let removed = null;
    if (last.end === 'left') removed = s.chain.shift(); else removed = s.chain.pop();
    if (!removed || removed.id !== last.id) {
      return { ok: false, state: state, message: 'Nothing to undo.' };
    }
    s.tray.push({ id: removed.id, a: removed.a, b: removed.b });
    return { ok: true, state: s, message: 'Tile returned to the tray.', tileId: removed.id };
  }

  /*
   * Live completability check used by hints: can the remaining tiles extend a
   * chain whose two open ends are endA and endB, using every tile exactly
   * once? Backtracking search with memoisation; the two ends are an unordered
   * pair, so the memo key sorts them.
   */
  function canComplete(endA, endB, tiles) {
    const memo = new Map();
    function tileKey(t) { return t.a <= t.b ? t.a + '-' + t.b : t.b + '-' + t.a; }
    function solve(x, y, arr) {
      if (arr.length === 0) return true;
      const lo = Math.min(x, y), hi = Math.max(x, y);
      const key = lo + ',' + hi + '|' + arr.map(tileKey).sort().join(',');
      if (memo.has(key)) return memo.get(key);
      let ok = false;
      const seen = new Set();
      for (let i = 0; i < arr.length && !ok; i++) {
        const t = arr[i];
        const rest = arr.slice(0, i).concat(arr.slice(i + 1));
        for (const endVal of [x, y]) {
          if (t.a !== endVal && t.b !== endVal) continue;
          const newEnd = t.a === endVal ? t.b : t.a;
          const other = endVal === x ? y : x;
          const sig = tileKey(t) + '@' + endVal + '>' + newEnd;
          if (seen.has(sig)) continue;
          seen.add(sig);
          if (solve(newEnd, other, rest)) { ok = true; break; }
        }
      }
      memo.set(key, ok);
      return ok;
    }
    return solve(endA, endB, tiles.slice());
  }

  function getHint(state) {
    if (state.status === 'won') {
      return { ok: false, spent: false, state: state, message: 'This chain is already complete — no hint needed.' };
    }
    if (state.hintsUsed >= MAX_HINTS) {
      return { ok: false, spent: false, state: state, message: 'No hints left for this chain.' };
    }
    const L = leftEnd(state), R = rightEnd(state);
    for (const tile of state.tray) {
      for (const end of ['left', 'right']) {
        const needed = end === 'left' ? L : R;
        if (tile.a !== needed && tile.b !== needed) continue;
        const newEnd = tile.a === needed ? tile.b : tile.a;
        const remaining = state.tray.filter(t => t.id !== tile.id);
        const stillFinishable = end === 'left'
          ? canComplete(newEnd, R, remaining)
          : canComplete(L, newEnd, remaining);
        if (stillFinishable) {
          const s = clone(state);
          s.hintsUsed += 1;
          return {
            ok: true, spent: true, state: s,
            tileId: tile.id, end: end,
            message: 'Place the ' + tile.a + '–' + tile.b + ' tile on the ' + end + ' end.'
          };
        }
      }
    }
    return { ok: false, spent: false, state: state, message: 'No hint can finish this chain from here — try undoing a tile.' };
  }

  function buildShareCard(state) {
    if (!state || state.status !== 'won') return null;
    return {
      text: LINES.shareText,
      tileCount: state.traySize,
      chainPicture: state.chain.map(p => [p.left, p.right])
    };
  }

  // ---- Saved records (month view): plain data, serialised by the browser layer.
  function emptyRecords() { return { days: {} }; }
  function recordResult(records, dateStr, opts) {
    const r = clone(records);
    const prev = r.days[dateStr];
    if (opts.practice) {
      if (!prev) r.days[dateStr] = { mark: 'practice-only', tileCount: opts.tileCount };
    } else {
      r.days[dateStr] = { mark: 'chained', tileCount: opts.tileCount };
    }
    return r;
  }
  function markForDate(records, dateStr) {
    const d = records.days[dateStr];
    return d ? d.mark : null;
  }
  function serializeRecords(records) { return JSON.stringify(records); }
  function parseRecords(json) {
    try {
      const r = JSON.parse(json);
      if (r && typeof r === 'object' && r.days && typeof r.days === 'object') return r;
    } catch (e) { /* fall through */ }
    return emptyRecords();
  }
  function serializeGame(state) { return JSON.stringify(state); }
  function parseGame(json) {
    try {
      const s = JSON.parse(json);
      if (s && Array.isArray(s.chain) && Array.isArray(s.tray) && Array.isArray(s.solution)) return s;
    } catch (e) { /* fall through */ }
    return null;
  }

  return {
    LINES: LINES,
    NUMBER_STYLE: NUMBER_STYLE,
    MAX_HINTS: MAX_HINTS,
    DAILY_TRAY_SIZE: DAILY_TRAY_SIZE,
    PRACTICE_SIZES: PRACTICE_SIZES,
    hashSeed: hashSeed,
    mulberry32: mulberry32,
    verifySolution: verifySolution,
    generateChain: generateChain,
    getDailyPuzzle: getDailyPuzzle,
    getPracticePuzzle: getPracticePuzzle,
    newGame: newGame,
    leftEnd: leftEnd,
    rightEnd: rightEnd,
    orientationFor: orientationFor,
    placeTile: placeTile,
    undo: undo,
    canComplete: canComplete,
    getHint: getHint,
    buildShareCard: buildShareCard,
    emptyRecords: emptyRecords,
    recordResult: recordResult,
    markForDate: markForDate,
    serializeRecords: serializeRecords,
    parseRecords: parseRecords,
    serializeGame: serializeGame,
    parseGame: parseGame
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DominoChain;
}

/* ================= Browser wiring (never runs in Node) ================= */
if (typeof document !== 'undefined') {
  const G = DominoChain;
  const RECORDS_KEY = 'dominoChainDaily.records.v1';
  const GAME_KEY = 'dominoChainDaily.game.v1';

  const el = id => document.getElementById(id);
  const screens = { home: el('screen-home'), game: el('screen-game'), month: el('screen-month') };

  let records = G.parseRecords(localStorage.getItem(RECORDS_KEY) || '');
  let game = null;          // current game state
  let selectedTileId = null;
  let winRecorded = false;  // guard: record this game's win only once
  let monthOffset = 0;      // months away from the current month, for the month view

  function todayStr() { return new Date().toISOString().slice(0, 10); }
  function saveRecords() { localStorage.setItem(RECORDS_KEY, G.serializeRecords(records)); }
  function saveGame() {
    if (game) localStorage.setItem(GAME_KEY, G.serializeGame(game));
    else localStorage.removeItem(GAME_KEY);
  }

  function showScreen(name) {
    for (const k of Object.keys(screens)) {
      screens[k].style.display = k === name ? 'block' : 'none';
    }
  }

  // ---- Tile rendering: pips on a 3x3 grid + colour/shape mark per number.
  const PIP_POSITIONS = {
    0: [],
    1: [[1, 1]],
    2: [[0, 0], [2, 2]],
    3: [[0, 0], [1, 1], [2, 2]],
    4: [[0, 0], [0, 2], [2, 0], [2, 2]],
    5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
    6: [[0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]]
  };
  function halfEl(value) {
    const half = document.createElement('div');
    half.className = 'half';
    const style = G.NUMBER_STYLE[value];
    half.style.borderTop = '6px solid ' + style.color;
    const pips = document.createElement('div');
    pips.className = 'pips';
    const pos = PIP_POSITIONS[value];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const cell = document.createElement('span');
        cell.className = 'pip-cell';
        if (pos.some(p => p[0] === r && p[1] === c)) {
          cell.className = 'pip-cell pip-on';
          cell.style.background = style.color;
        }
        pips.appendChild(cell);
      }
    }
    half.appendChild(pips);
    const mark = document.createElement('div');
    mark.className = 'mark';
    mark.style.color = style.color;
    mark.textContent = style.shape + ' ' + value;
    half.appendChild(mark);
    return half;
  }
  function tileEl(leftVal, rightVal, extraClass) {
    const t = document.createElement('div');
    t.className = 'tile' + (extraClass ? ' ' + extraClass : '');
    t.appendChild(halfEl(leftVal));
    const divider = document.createElement('div');
    divider.className = 'divider';
    t.appendChild(divider);
    t.appendChild(halfEl(rightVal));
    return t;
  }

  function setResult(msg) { el('result-line').textContent = msg || ''; }

  function renderGame() {
    if (!game) return;
    el('game-title').textContent = game.mode === 'daily'
      ? "Today's chain — " + game.dateStr
      : 'Practice chain — ' + game.practiceSize + ' tiles';
    // Chain
    const chainRow = el('chain-row');
    chainRow.innerHTML = '';
    game.chain.forEach((p, i) => {
      const isEnd = i === 0 || i === game.chain.length - 1;
      const t = tileEl(p.left, p.right, isEnd ? 'chain-end' : '');
      if (p.flipped) {
        const badge = document.createElement('span');
        badge.className = 'turned';
        badge.textContent = 'turned';
        t.appendChild(badge);
      }
      if (i === 0) t.title = 'Left end — needs ' + p.left;
      if (i === game.chain.length - 1) t.title = 'Right end — needs ' + p.right;
      t.addEventListener('click', () => onChainTileTap(i));
      chainRow.appendChild(t);
    });
    el('btn-end-left').textContent = 'Left end needs ' + G.leftEnd(game);
    el('btn-end-right').textContent = 'Right end needs ' + G.rightEnd(game);
    el('btn-end-left').disabled = game.status === 'won';
    el('btn-end-right').disabled = game.status === 'won';
    // Tray
    const trayRow = el('tray-row');
    trayRow.innerHTML = '';
    if (game.tray.length === 0) {
      const done = document.createElement('p');
      done.textContent = 'Tray is empty.';
      trayRow.appendChild(done);
    }
    game.tray.forEach(tile => {
      const t = tileEl(tile.a, tile.b, tile.id === selectedTileId ? 'selected' : '');
      t.addEventListener('click', () => {
        selectedTileId = selectedTileId === tile.id ? null : tile.id;
        renderGame();
      });
      trayRow.appendChild(t);
    });
    el('hint-count').textContent = String(G.MAX_HINTS - game.hintsUsed);
    el('btn-hint').disabled = game.status === 'won' || game.hintsUsed >= G.MAX_HINTS;
    el('btn-undo').disabled = game.history.length === 0 || game.status === 'won';
    // Win area
    const won = game.status === 'won';
    el('win-area').style.display = won ? 'block' : 'none';
    if (won) {
      el('win-line').textContent = 'Chain complete — all ' + game.traySize + ' tiles used.';
      el('share-card').style.display = 'none';
    }
  }

  function afterMove(result) {
    if (result.state) game = result.state;
    setResult(result.message);
    if (game && game.status === 'won' && !winRecorded) {
      winRecorded = true;
      records = G.recordResult(records, todayStr(), {
        practice: game.mode === 'practice',
        tileCount: game.traySize
      });
      saveRecords();
    }
    saveGame();
    renderGame();
  }

  function tryPlace(end) {
    if (!game) return;
    if (!selectedTileId) { setResult('Tap a tile in the tray first.'); return; }
    const res = G.placeTile(game, selectedTileId, end);
    if (res.ok) selectedTileId = null;
    afterMove(res);
  }

  function onChainTileTap(index) {
    if (!game || game.status === 'won') return;
    const isLeft = index === 0;
    const isRight = index === game.chain.length - 1;
    if (!isLeft && !isRight) return;
    if (selectedTileId) { tryPlace(isLeft ? 'left' : 'right'); return; }
    // No tray tile selected: tapping the most recently placed end tile undoes it.
    const last = game.history[game.history.length - 1];
    if (last) {
      const placedIndex = last.end === 'left' ? 0 : game.chain.length - 1;
      if (index === placedIndex) afterMove(G.undo(game));
    }
  }

  function startDaily() {
    const dateStr = todayStr();
    selectedTileId = null;
    winRecorded = false;
    const saved = G.parseGame(localStorage.getItem(GAME_KEY) || '');
    if (saved && saved.mode === 'daily' && saved.dateStr === dateStr) {
      game = saved;
      winRecorded = game.status === 'won';
      showScreen('game');
      setResult(game.status === 'won' ? 'Chain complete — all ' + game.traySize + ' tiles used.' : 'Welcome back — keep building.');
      renderGame();
      return;
    }
    const puzzle = G.getDailyPuzzle(dateStr);
    if (G.markForDate(records, dateStr) === 'chained') {
      // A finished day cannot be replayed as the daily: show the proven chain.
      game = G.newGame(puzzle, { mode: 'daily', dateStr: dateStr });
      game.chain = JSON.parse(JSON.stringify(puzzle.solution));
      game.tray = [];
      game.status = 'won';
      game.history = puzzle.solution.slice(1).map(s => ({ id: s.id, end: 'right' }));
      winRecorded = true;
      showScreen('game');
      setResult('Chain complete — all ' + game.traySize + ' tiles used.');
      saveGame();
      renderGame();
      return;
    }
    game = G.newGame(puzzle, { mode: 'daily', dateStr: dateStr });
    showScreen('game');
    setResult('The starter tile is placed. Tap a tile in the tray, then tap the chain end it fits.');
    saveGame();
    renderGame();
  }

  function startPractice(size) {
    selectedTileId = null;
    winRecorded = false;
    const seed = (Date.now() ^ (size * 7919)) >>> 0;
    const puzzle = G.getPracticePuzzle(size, seed);
    game = G.newGame(puzzle, { mode: 'practice', practiceSize: size });
    showScreen('game');
    setResult('Practice chain. Tap a tile in the tray, then tap the chain end it fits.');
    saveGame();
    renderGame();
  }

  function renderMonth() {
    const now = new Date();
    const base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + monthOffset, 1));
    const year = base.getUTCFullYear();
    const month = base.getUTCMonth();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    el('month-title').textContent = monthNames[month] + ' ' + year;
    const grid = el('month-grid');
    grid.innerHTML = '';
    const firstDow = base.getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    for (let i = 0; i < firstDow; i++) {
      const blank = document.createElement('div');
      blank.className = 'day blank';
      grid.appendChild(blank);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      const cell = document.createElement('div');
      cell.className = 'day';
      const mark = G.markForDate(records, ds);
      let label = '';
      if (mark === 'chained') { label = '✓ chained'; cell.classList.add('chained'); }
      else if (mark === 'practice-only') { label = 'practice'; cell.classList.add('practice'); }
      cell.innerHTML = '';
      const num = document.createElement('div');
      num.className = 'day-num';
      num.textContent = String(d);
      cell.appendChild(num);
      const lab = document.createElement('div');
      lab.className = 'day-mark';
      lab.textContent = label;
      cell.appendChild(lab);
      grid.appendChild(cell);
    }
  }

  // ---- Wire up controls.
  el('btn-play-daily').addEventListener('click', startDaily);
  document.querySelectorAll('.practice-btn').forEach(btn => {
    btn.addEventListener('click', () => startPractice(parseInt(btn.getAttribute('data-size'), 10)));
  });
  el('btn-month').addEventListener('click', () => { monthOffset = 0; renderMonth(); showScreen('month'); });
  el('btn-month-home').addEventListener('click', () => showScreen('home'));
  el('btn-month-prev').addEventListener('click', () => { monthOffset--; renderMonth(); });
  el('btn-month-next').addEventListener('click', () => { monthOffset++; renderMonth(); });
  el('btn-end-left').addEventListener('click', () => tryPlace('left'));
  el('btn-end-right').addEventListener('click', () => tryPlace('right'));
  el('btn-hint').addEventListener('click', () => { if (game) afterMove(G.getHint(game)); });
  el('btn-undo').addEventListener('click', () => { if (game) { selectedTileId = null; afterMove(G.undo(game)); } });
  el('btn-quit').addEventListener('click', () => { saveGame(); showScreen('home'); });
  el('btn-share').addEventListener('click', () => {
    const card = G.buildShareCard(game);
    if (!card) return;
    const pic = el('share-chain');
    pic.innerHTML = '';
    card.chainPicture.forEach(pair => pic.appendChild(tileEl(pair[0], pair[1], 'small')));
    el('share-count').textContent = 'Tiles used: ' + card.tileCount + '.';
    el('share-text').textContent = card.text;
    el('share-card').style.display = 'block';
  });

  showScreen('home');
}
