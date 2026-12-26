'use strict';
/*
 * Slide Out Daily — pure logic + page wiring.
 * Pure logic is exported for Node tests (module.exports at the bottom);
 * the DOM wiring at the very bottom only runs in a browser.
 *
 * Board model: 6x6 grid. Each block is either horizontal ('h', slides along
 * columns) or vertical ('v', slides along rows). A block's variable
 * coordinate ("coord") is its left column for 'h' blocks and its top row
 * for 'v' blocks; the other coordinate is fixed (row for 'h', col for 'v').
 * The red block is blocks[0]: horizontal, length 2, in the exit row (row 2).
 * The red block has "exited" when its coord is 5 (its left cell sits in the
 * last column and the rest is out through the exit gap).
 */

var BOARD = 6;
var EXIT_ROW = 2;
var RED_EXIT_COORD = 5; // coord value meaning "slid out of the exit"
var HINTS_PER_DAY = 2;
var DAILY_BAND = { min: 8, max: 20 };
var RECORDS_KEY = 'slide-out-daily.records.v1';

var REQUIRED_LINES = [
  "Free the red block from today's jam in the fewest slides you can.",
  'That way is blocked.',
  'I freed the red block in Slide Out Daily.'
];

var HOOK_LINE = REQUIRED_LINES[0];
var BLOCKED_LINE = REQUIRED_LINES[1];
var SHARE_LINE = REQUIRED_LINES[2];

var OTHER_COLORS = [
  '#2e86ab', '#f6ae2d', '#6a994e', '#9b5de5', '#ef6461',
  '#00b4d8', '#e07a5f', '#3d405b', '#81b29a', '#f2cc8f', '#577590'
];

/* ---------------- seeded random ---------------- */

function hashSeed(str) {
  var h = 2166136261 >>> 0;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRng(seedStr) {
  return mulberry32(hashSeed(String(seedStr)));
}

function randInt(rng, lo, hi) { // inclusive
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function utcDateStr(date) {
  var d = date || new Date();
  return d.toISOString().slice(0, 10); // UTC YYYY-MM-DD
}

/* ---------------- board geometry ---------------- */

// Cells occupied by a block at a given coord, as cell indices row*6+col.
// Cells outside the board (the part of the red block that has exited) are
// skipped.
function blockCells(block, coord) {
  var cells = [];
  for (var k = 0; k < block.len; k++) {
    var r, c;
    if (block.orient === 'h') { r = block.fixed; c = coord + k; }
    else { r = coord + k; c = block.fixed; }
    if (r >= 0 && r < BOARD && c >= 0 && c < BOARD) cells.push(r * BOARD + c);
  }
  return cells;
}

function occupancySet(blocks, pos, skipIdx) {
  var set = new Set();
  for (var i = 0; i < blocks.length; i++) {
    if (i === skipIdx) continue;
    var cells = blockCells(blocks[i], pos[i]);
    for (var j = 0; j < cells.length; j++) set.add(cells[j]);
  }
  return set;
}

// Try to move block i one square in direction dir (-1 or +1 along its axis).
// Returns the new coord, or null if blocked by another block or the edge.
// The red block sliding right from coord 4 exits: returns RED_EXIT_COORD.
function slideOneCoord(blocks, pos, i, dir) {
  var b = blocks[i];
  var coord = pos[i];
  var leadR, leadC;
  if (b.orient === 'h') {
    leadR = b.fixed;
    leadC = dir > 0 ? coord + b.len : coord - 1;
  } else {
    leadC = b.fixed;
    leadR = dir > 0 ? coord + b.len : coord - 1;
  }
  if (b.red && dir > 0 && leadC === BOARD) {
    return RED_EXIT_COORD; // the square past the edge is the exit gap
  }
  if (leadR < 0 || leadR >= BOARD || leadC < 0 || leadC >= BOARD) return null;
  var occ = occupancySet(blocks, pos, i);
  if (occ.has(leadR * BOARD + leadC)) return null;
  return coord + dir;
}

function isWonPos(pos) {
  return pos[0] === RED_EXIT_COORD;
}

/* ---------------- breadth-first search ---------------- */

function packKey(pos) {
  var key = 0;
  for (var i = pos.length - 1; i >= 0; i--) key = key * BOARD + pos[i];
  return key;
}

// Cells of every block at every possible coord, precomputed once per
// search so the inner loop is plain array lookups.
function cellsTable(blocks) {
  var table = [];
  for (var i = 0; i < blocks.length; i++) {
    var byCoord = [];
    for (var c = 0; c <= RED_EXIT_COORD; c++) byCoord.push(blockCells(blocks[i], c));
    table.push(byCoord);
  }
  return table;
}

// Breadth-first search from startPos. Returns the shortest list of moves
// [{block, dir, dist, exit}] that frees the red block, or null if no
// solution exists within maxDepth slides / maxExpand states.
// Because the search expands boards in order of slide count, the first
// solution found is a shortest one — no shorter solution exists.
function solveBFS(blocks, startPos, maxDepth, maxExpand) {
  if (maxDepth == null) maxDepth = Infinity;
  if (maxExpand == null) maxExpand = 600000;
  if (isWonPos(startPos)) return [];
  var table = cellsTable(blocks);
  var n = blocks.length;
  var startKey = packKey(startPos);
  var indexOf = new Map();
  var nodes = []; // {pos, parent, move, depth}
  indexOf.set(startKey, 0);
  nodes.push({ pos: startPos.slice(), parent: -1, move: null, depth: 0 });
  var queue = [0];
  var head = 0;
  var expanded = 0;
  var occ = new Int8Array(BOARD * BOARD);
  while (head < queue.length) {
    var nodeIdx = queue[head++];
    var node = nodes[nodeIdx];
    if (node.depth >= maxDepth) continue;
    if (++expanded > maxExpand) return null;
    // Occupancy of this board: occ[cell] = block index + 1, 0 = empty.
    occ.fill(0);
    for (var bi = 0; bi < n; bi++) {
      var bc = table[bi][node.pos[bi]];
      for (var bj = 0; bj < bc.length; bj++) occ[bc[bj]] = bi + 1;
    }
    for (var i = 0; i < n; i++) {
      var b = blocks[i];
      var startCoord = node.pos[i];
      // Lift block i out of the occupancy grid while it slides.
      var myCells = table[i][startCoord];
      for (var mj = 0; mj < myCells.length; mj++) occ[myCells[mj]] = 0;
      for (var d = 0; d < 2; d++) {
        var dir = d === 0 ? -1 : 1;
        var coord = startCoord;
        var dist = 0;
        while (true) {
          var leadR, leadC;
          if (b.orient === 'h') { leadR = b.fixed; leadC = dir > 0 ? coord + b.len : coord - 1; }
          else { leadC = b.fixed; leadR = dir > 0 ? coord + b.len : coord - 1; }
          if (b.red && dir > 0 && leadC === BOARD) {
            coord = RED_EXIT_COORD;
          } else {
            if (leadR < 0 || leadR >= BOARD || leadC < 0 || leadC >= BOARD) break;
            if (occ[leadR * BOARD + leadC] !== 0) break;
            coord = coord + dir;
          }
          dist++;
          var newPos = node.pos.slice();
          newPos[i] = coord;
          var newKey = packKey(newPos);
          if (!indexOf.has(newKey)) {
            var move = { block: i, dir: dir, dist: dist, exit: b.red && isWonPos(newPos) };
            var childIdx = nodes.length;
            indexOf.set(newKey, childIdx);
            nodes.push({ pos: newPos, parent: nodeIdx, move: move, depth: node.depth + 1 });
            if (isWonPos(newPos)) {
              var moves = [];
              var cur = nodes[childIdx];
              while (cur.move) { moves.unshift(cur.move); cur = nodes[cur.parent]; }
              return moves;
            }
            queue.push(childIdx);
          }
          if (coord === RED_EXIT_COORD) break;
        }
      }
      // Put block i back before the next block is lifted.
      for (var rj = 0; rj < myCells.length; rj++) occ[myCells[rj]] = i + 1;
    }
  }
  return null;
}

function bfsDistance(blocks, pos) {
  var sol = solveBFS(blocks, pos);
  return sol === null ? null : sol.length;
}

/* ---------------- puzzle generation ---------------- */

function cellsFree(blocks, pos, candCells) {
  var occ = occupancySet(blocks, pos, -1);
  for (var j = 0; j < candCells.length; j++) if (occ.has(candCells[j])) return false;
  return true;
}

// One candidate board: red block plus otherCount other blocks placed at
// random on empty squares. Returns {blocks, pos} or null if placement fails.
function buildCandidate(rng, otherCount) {
  var blocks = [];
  var pos = [];
  var letterIdx = 0;
  function nextLetter() {
    var ch = String.fromCharCode(65 + letterIdx);
    letterIdx++;
    if (ch === 'R') { ch = String.fromCharCode(65 + letterIdx); letterIdx++; }
    return ch;
  }
  var red = { id: 'R', letter: 'R', color: '#d7263d', len: 2, orient: 'h', fixed: EXIT_ROW, red: true };
  blocks.push(red);
  pos.push(randInt(rng, 0, 3)); // red starts somewhere left of the exit
  for (var n = 0; n < otherCount; n++) {
    var placed = false;
    for (var t = 0; t < 80 && !placed; t++) {
      var orient = rng() < 0.5 ? 'h' : 'v';
      var len = rng() < 0.5 ? 2 : 3;
      var fixed = randInt(rng, 0, BOARD - 1);
      var coord = randInt(rng, 0, BOARD - len);
      var cand = { id: 'b' + n, letter: '', color: '', len: len, orient: orient, fixed: fixed, red: false };
      if (cellsFree(blocks, pos, blockCells(cand, coord))) {
        cand.letter = nextLetter();
        cand.color = OTHER_COLORS[(n + (letterIdx % 3)) % OTHER_COLORS.length];
        blocks.push(cand);
        pos.push(coord);
        placed = true;
      }
    }
    if (!placed) return null;
  }
  return { blocks: blocks, pos: pos };
}

// Generate a proven puzzle: keep building candidates until one has a
// proven solution whose length is inside the band.
function generatePuzzle(seedStr, opts) {
  var rng = makeRng(seedStr);
  var minOthers = opts.minOthers, maxOthers = opts.maxOthers;
  var band = opts.band;
  for (var attempt = 0; attempt < 600; attempt++) {
    var otherCount = randInt(rng, minOthers, maxOthers);
    var cand = buildCandidate(rng, otherCount);
    if (!cand) continue;
    var sol = solveBFS(cand.blocks, cand.pos, band.max);
    if (sol && sol.length >= band.min && sol.length <= band.max) {
      return {
        blocks: cand.blocks,
        startPos: cand.pos.slice(),
        solution: sol,
        best: sol.length
      };
    }
  }
  return null;
}

function generateDaily(dateStr) {
  return generatePuzzle('daily:' + dateStr, {
    minOthers: 7, maxOthers: 9, band: DAILY_BAND
  });
}

var PRACTICE_SIZES = {
  easy: { label: 'Easy', minOthers: 5, maxOthers: 6, band: { min: 4, max: 14 } },
  daily: { label: 'Daily Size', minOthers: 7, maxOthers: 9, band: DAILY_BAND },
  hard: { label: 'Hard', minOthers: 10, maxOthers: 11, band: { min: 10, max: 28 } }
};

function generatePractice(sizeName, seedStr) {
  var size = PRACTICE_SIZES[sizeName] || PRACTICE_SIZES.daily;
  return generatePuzzle('practice:' + sizeName + ':' + seedStr, size);
}

/* ---------------- play state ---------------- */

function newPlayState(puzzle, opts) {
  opts = opts || {};
  return {
    mode: opts.mode || 'daily',
    dateStr: opts.dateStr || null,
    sizeName: opts.sizeName || null,
    blocks: JSON.parse(JSON.stringify(puzzle.blocks)),
    startPos: puzzle.startPos.slice(),
    pos: puzzle.startPos.slice(),
    solution: JSON.parse(JSON.stringify(puzzle.solution)),
    best: puzzle.best,
    slides: 0,
    hintsLeft: HINTS_PER_DAY,
    won: false,
    selected: null,   // block index or null
    lastKey: null,    // "blockIndex:dir" of the slide in progress
    history: [],      // snapshots {pos, slides} taken when a new slide begins
    message: ''
  };
}

function blockIndexById(state, id) {
  for (var i = 0; i < state.blocks.length; i++) if (state.blocks[i].id === id) return i;
  return -1;
}

// Tap a block to select it. Returns {ok, message}. Changes nothing else.
function tapBlock(state, id) {
  if (state.won) { state.message = 'That jam is done — the red block is out.'; return { ok: false, message: state.message }; }
  var idx = blockIndexById(state, id);
  if (idx < 0) return { ok: false, message: 'No such block.' };
  state.selected = idx;
  var b = state.blocks[idx];
  state.message = 'Block ' + b.letter + ' picked. Tap one of its glowing end arrows to slide it.';
  return { ok: true, message: state.message };
}

// Tap an end arrow of the selected block: slide it one square in direction
// dir (-1 or +1 along its axis). Consecutive one-square moves of the same
// block in the same direction count as ONE slide (a slide may cover one or
// more squares). A blocked slide is refused and changes nothing at all.
function tapArrow(state, dir) {
  if (state.won) { state.message = 'That jam is done — the red block is out.'; return { ok: false, message: state.message }; }
  if (state.selected === null || state.selected === undefined) {
    state.message = 'Tap a block first, then tap an end arrow.';
    return { ok: false, message: state.message };
  }
  var i = state.selected;
  var next = slideOneCoord(state.blocks, state.pos, i, dir);
  if (next === null) {
    // Refusal: state stays byte-identical apart from nothing at all.
    return { ok: false, message: BLOCKED_LINE, blocked: true };
  }
  var key = i + ':' + dir;
  if (state.lastKey !== key) {
    state.history.push({ pos: state.pos.slice(), slides: state.slides });
    state.slides++;
    state.lastKey = key;
  }
  state.pos[i] = next;
  if (state.blocks[i].red && isWonPos(state.pos)) {
    state.won = true;
    state.message = 'You freed the red block in ' + state.slides +
      (state.slides === 1 ? ' slide' : ' slides') + '. Proven best: ' + state.best + '.';
  } else {
    state.message = '';
  }
  return { ok: true, message: state.message, won: state.won };
}

// Undo the last slide (all of its squares at once). Free, any time before
// the win. After the win the board is locked and undo changes nothing.
function undo(state) {
  if (state.won) { state.message = 'That jam is done — the red block is out.'; return { ok: false, message: state.message }; }
  var snap = state.history.pop();
  if (!snap) { state.message = 'Nothing to undo.'; return { ok: false, message: state.message }; }
  state.pos = snap.pos.slice();
  state.slides = snap.slides;
  state.lastKey = null;
  state.message = 'Undone. Slides: ' + state.slides + '.';
  return { ok: true, message: state.message };
}

// Restart: board returns to the starting layout. Hints are not refilled.
function restart(state) {
  state.pos = state.startPos.slice();
  state.slides = 0;
  state.history = [];
  state.lastKey = null;
  state.selected = null;
  state.won = false;
  state.message = 'Back to the start. Proven best: ' + state.best + '.';
  return { ok: true, message: state.message };
}

function dirName(block, dir) {
  if (block.orient === 'h') return dir > 0 ? 'right' : 'left';
  return dir > 0 ? 'down' : 'up';
}

// A hint runs a fresh breadth-first search from the CURRENT board and
// names the first slide of a shortest path from here. It never moves a
// block. After a win, or with no hints left, it changes nothing (and the
// hint is not spent).
function getHint(state) {
  if (state.won) {
    state.message = 'That jam is done — no hint needed.';
    return { ok: false, message: state.message, move: null };
  }
  if (state.hintsLeft <= 0) {
    state.message = 'No hints left today.';
    return { ok: false, message: state.message, move: null };
  }
  var sol = solveBFS(state.blocks, state.pos);
  if (!sol || sol.length === 0) {
    state.message = 'No hint from here.';
    return { ok: false, message: state.message, move: null };
  }
  var mv = sol[0];
  var b = state.blocks[mv.block];
  state.hintsLeft--;
  state.message = 'Hint: slide block ' + b.letter + ' ' + dirName(b, mv.dir) +
    ' ' + mv.dist + (mv.dist === 1 ? ' square' : ' squares') +
    (mv.exit ? ' — out of the exit' : '') + '.';
  return { ok: true, message: state.message, move: mv };
}

/* ---------------- share card ---------------- */

// Null until the day is won. Shows the player's slide count and the
// proven best, plus the plan's share line. Never contains the solution.
function shareText(state) {
  if (!state.won) return null;
  return SHARE_LINE + ' I used ' + state.slides +
    (state.slides === 1 ? ' slide' : ' slides') +
    ' — proven best: ' + state.best + '.';
}

/* ---------------- save / load ---------------- */

function serializeState(state) {
  return JSON.stringify(state);
}

function parseState(json) {
  var s = JSON.parse(json);
  if (!s || !Array.isArray(s.blocks) || !Array.isArray(s.pos)) throw new Error('Bad save data.');
  return s;
}

// Finished-day records: { 'YYYY-MM-DD': {slides, best} } kept in the
// injected storage (localStorage in the browser, a fake in tests).
function loadRecords(storage) {
  try {
    var raw = storage.getItem(RECORDS_KEY);
    if (!raw) return {};
    var obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : {};
  } catch (e) {
    return {};
  }
}

function saveRecord(storage, dateStr, slides, best) {
  var records = loadRecords(storage);
  records[dateStr] = { slides: slides, best: best };
  storage.setItem(RECORDS_KEY, JSON.stringify(records));
  return records;
}

/* ---------------- exports for Node tests ---------------- */

var api = {
  BOARD: BOARD, EXIT_ROW: EXIT_ROW, RED_EXIT_COORD: RED_EXIT_COORD,
  HINTS_PER_DAY: HINTS_PER_DAY, DAILY_BAND: DAILY_BAND,
  REQUIRED_LINES: REQUIRED_LINES, HOOK_LINE: HOOK_LINE,
  BLOCKED_LINE: BLOCKED_LINE, SHARE_LINE: SHARE_LINE,
  RECORDS_KEY: RECORDS_KEY, PRACTICE_SIZES: PRACTICE_SIZES,
  hashSeed: hashSeed, makeRng: makeRng, randInt: randInt, utcDateStr: utcDateStr,
  blockCells: blockCells, occupancySet: occupancySet, slideOneCoord: slideOneCoord,
  isWonPos: isWonPos, packKey: packKey, solveBFS: solveBFS, bfsDistance: bfsDistance,
  buildCandidate: buildCandidate, generatePuzzle: generatePuzzle,
  generateDaily: generateDaily, generatePractice: generatePractice,
  newPlayState: newPlayState, blockIndexById: blockIndexById,
  tapBlock: tapBlock, tapArrow: tapArrow, undo: undo, restart: restart,
  dirName: dirName, getHint: getHint, shareText: shareText,
  serializeState: serializeState, parseState: parseState,
  loadRecords: loadRecords, saveRecord: saveRecord
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;

/* ---------------- page wiring (browser only) ---------------- */

if (typeof document !== 'undefined') {
  (function () {
    function $(id) { return document.getElementById(id); }
    var storage = window.localStorage;
    var state = null;
    var recordSaved = false;

    function show(screenId) {
      var screens = ['home-screen', 'game-screen', 'month-screen'];
      for (var i = 0; i < screens.length; i++) {
        $(screens[i]).style.display = screens[i] === screenId ? 'block' : 'none';
      }
    }

    function startGame(puzzle, opts) {
      state = newPlayState(puzzle, opts);
      recordSaved = false;
      show('game-screen');
      $('game-title').textContent = opts.mode === 'daily' ? 'Today\'s jam' : 'Practice jam — ' + (PRACTICE_SIZES[opts.sizeName] ? PRACTICE_SIZES[opts.sizeName].label : '');
      render();
    }

    function startDaily() {
      var ds = utcDateStr(new Date());
      var puzzle = generateDaily(ds);
      if (!puzzle) { $('home-message').textContent = 'Today\'s jam could not be built. Try again.'; return; }
      $('home-message').textContent = '';
      startGame(puzzle, { mode: 'daily', dateStr: ds });
    }

    function startPractice(sizeName) {
      var seed = String(Date.now());
      var puzzle = generatePractice(sizeName, seed);
      if (!puzzle) { $('home-message').textContent = 'That practice jam could not be built. Try again.'; return; }
      $('home-message').textContent = '';
      startGame(puzzle, { mode: 'practice', sizeName: sizeName });
    }

    function blockRect(b, coord) {
      var cell = 100 / BOARD;
      if (b.orient === 'h') {
        return { left: coord * cell, top: b.fixed * cell, width: b.len * cell, height: cell };
      }
      return { left: b.fixed * cell, top: coord * cell, width: cell, height: b.len * cell };
    }

    function render() {
      if (!state) return;
      $('best-line').textContent = 'Proven best: ' + state.best + ' slides';
      $('slides-line').textContent = 'Your slides: ' + state.slides;
      $('hints-line').textContent = 'Hints left: ' + state.hintsLeft;
      $('message-line').textContent = state.message || '';
      var board = $('blocks-layer');
      board.innerHTML = '';
      var i, b, coord, rect, el;
      for (i = 0; i < state.blocks.length; i++) {
        b = state.blocks[i];
        coord = state.pos[i];
        if (b.red && state.won) coord = 4; // draw the red block at the exit mouth once out
        rect = blockRect(b, coord);
        el = document.createElement('button');
        el.type = 'button';
        el.className = 'block' + (b.red ? ' red' : '') + (state.selected === i ? ' selected' : '');
        el.style.left = rect.left + '%';
        el.style.top = rect.top + '%';
        el.style.width = rect.width + '%';
        el.style.height = rect.height + '%';
        el.style.background = b.color;
        el.textContent = b.letter;
        el.setAttribute('aria-label', 'Block ' + b.letter);
        (function (idx) {
          el.addEventListener('click', function () {
            tapBlock(state, state.blocks[idx].id);
            render();
          });
        })(i);
        board.appendChild(el);
      }
      // Glowing end arrows for the selected block.
      $('arrow-neg').style.display = 'none';
      $('arrow-pos').style.display = 'none';
      if (state.selected !== null && !state.won) {
        b = state.blocks[state.selected];
        coord = state.pos[state.selected];
        rect = blockRect(b, coord);
        var cell = 100 / BOARD;
        var neg = $('arrow-neg'), posA = $('arrow-pos');
        neg.textContent = b.orient === 'h' ? '◀' : '▲';
        posA.textContent = b.orient === 'h' ? '▶' : '▼';
        if (b.orient === 'h') {
          neg.style.left = (rect.left - cell) + '%'; neg.style.top = rect.top + '%';
          posA.style.left = (rect.left + rect.width) + '%'; posA.style.top = rect.top + '%';
        } else {
          neg.style.left = rect.left + '%'; neg.style.top = (rect.top - cell) + '%';
          posA.style.left = rect.left + '%'; posA.style.top = (rect.top + rect.height) + '%';
        }
        neg.style.width = cell + '%'; neg.style.height = cell + '%';
        posA.style.width = cell + '%'; posA.style.height = cell + '%';
        neg.style.display = 'block';
        posA.style.display = 'block';
      }
      // Share card only after a win.
      var txt = shareText(state);
      if (txt) {
        $('share-card').style.display = 'block';
        $('share-text').textContent = txt;
        if (state.mode === 'daily' && state.dateStr && !recordSaved) {
          saveRecord(storage, state.dateStr, state.slides, state.best);
          recordSaved = true;
        }
      } else {
        $('share-card').style.display = 'none';
      }
    }

    function renderMonth() {
      var records = loadRecords(storage);
      var now = new Date();
      var year = now.getUTCFullYear(), month = now.getUTCMonth();
      var monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      $('month-title').textContent = monthNames[month] + ' ' + year;
      var grid = $('month-grid');
      grid.innerHTML = '';
      var days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      for (var d = 1; d <= days; d++) {
        var ds = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        var cell = document.createElement('div');
        cell.className = 'day' + (records[ds] ? ' done' : '');
        cell.textContent = records[ds] ? d + ' ✓ ' + records[ds].slides : String(d);
        grid.appendChild(cell);
      }
    }

    document.addEventListener('DOMContentLoaded', function () {
      $('play-daily').addEventListener('click', startDaily);
      var pbtns = document.querySelectorAll('.practice-btn');
      for (var i = 0; i < pbtns.length; i++) {
        (function (btn) {
          btn.addEventListener('click', function () { startPractice(btn.getAttribute('data-size')); });
        })(pbtns[i]);
      }
      $('month-btn').addEventListener('click', function () { renderMonth(); show('month-screen'); });
      $('month-back').addEventListener('click', function () { show('home-screen'); });
      $('home-btn').addEventListener('click', function () { show('home-screen'); });
      $('arrow-neg').addEventListener('click', function () { var r = tapArrow(state, -1); if (r.blocked) state.message = BLOCKED_LINE; render(); });
      $('arrow-pos').addEventListener('click', function () { var r = tapArrow(state, 1); if (r.blocked) state.message = BLOCKED_LINE; render(); });
      $('undo-btn').addEventListener('click', function () { undo(state); render(); });
      $('restart-btn').addEventListener('click', function () { restart(state); render(); });
      $('hint-btn').addEventListener('click', function () { getHint(state); render(); });
      $('share-btn').addEventListener('click', function () {
        var txt = shareText(state);
        if (txt && navigator.clipboard) navigator.clipboard.writeText(txt);
        if (txt) $('share-note').textContent = 'Share text copied.';
      });
      $('remove-ads-btn').addEventListener('click', function () {
        $('home-message').textContent = 'Remove ads — $4.99, coming later. No real payments in version 1.';
      });
    });
  })();
}
