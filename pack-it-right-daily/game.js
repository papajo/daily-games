/* Pack It Right Daily — pure game logic.
 * No DOM access in here. Storage is only touched through objects passed in
 * (anything with getItem/setItem). Loads in Node (module.exports) and in the
 * browser as window.PackItRight. */
(function (global) {
  'use strict';

  var HOOK = 'Pack the whole trip into one tiny case — every item fits, if you turn it right.';
  var BLOCKED_HINT_TEXT = 'No hint from here — undo or restart.';
  var AD_PLACEHOLDER = 'Ad placeholder — nothing real runs here';
  var REMOVE_ADS_LABEL = 'Remove ads — $4.99 (test button, no payment)';
  var HINTS_PER_CASE = 3;

  var ITEM_NAMES = ['shoes', 'book', 'bottle', 'hat', 'camera', 'snacks',
    'towel', 'charger', 'toy', 'umbrella', 'gloves', 'cap'];

  var DAILY_SIZE = { cols: 6, rows: 5 };
  var SIZES = {
    small: { cols: 5, rows: 4 },
    medium: { cols: 6, rows: 5 },
    large: { cols: 7, rows: 6 }
  };
  /* Canonical item shapes (width x height), before rotation. */
  var SHAPES = [[3, 2], [3, 1], [2, 2], [2, 1], [1, 1]];

  /* ---------- seeded random ---------- */

  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- dates (UTC) ---------- */

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function utcDateString(date) {
    return date.getUTCFullYear() + '-' + pad2(date.getUTCMonth() + 1) + '-' + pad2(date.getUTCDate());
  }

  function nextDateString(ds) {
    var d = new Date(ds + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + 1);
    return utcDateString(d);
  }

  /* ---------- case generation ----------
   * A case is built by tiling the empty grid with rectangles (recursive fill
   * with backtracking). That tiling IS the proven solution; the tray is the
   * same items in shuffled order. Never random placement alone. */

  function generateCase(cols, rows, rng) {
    var grid = [];
    var i, x, y;
    for (i = 0; i < cols * rows; i++) grid.push(false);
    var placed = []; // {x, y, w, h} in placed orientation

    function fits(px, py, w, h) {
      if (px + w > cols || py + h > rows) return false;
      for (var yy = py; yy < py + h; yy++)
        for (var xx = px; xx < px + w; xx++)
          if (grid[yy * cols + xx]) return false;
      return true;
    }
    function setCells(px, py, w, h, v) {
      for (var yy = py; yy < py + h; yy++)
        for (var xx = px; xx < px + w; xx++) grid[yy * cols + xx] = v;
    }
    function fill() {
      var idx = -1;
      for (var k = 0; k < grid.length; k++) if (!grid[k]) { idx = k; break; }
      if (idx < 0) return true;
      var cx = idx % cols, cy = Math.floor(idx / cols);
      var cands = [];
      SHAPES.forEach(function (s) {
        cands.push([s[0], s[1]]);
        if (s[0] !== s[1]) cands.push([s[1], s[0]]);
      });
      cands = shuffle(cands, rng);
      for (var k = 0; k < cands.length; k++) {
        var w = cands[k][0], h = cands[k][1];
        if (fits(cx, cy, w, h)) {
          setCells(cx, cy, w, h, true);
          placed.push({ x: cx, y: cy, w: w, h: h });
          if (fill()) return true;
          placed.pop();
          setCells(cx, cy, w, h, false);
        }
      }
      return false;
    }

    if (!fill()) return null;

    var names = shuffle(ITEM_NAMES, rng);
    var items = [], solution = [];
    placed.forEach(function (p, n) {
      var id = 'item-' + (n + 1);
      items.push({
        id: id,
        name: names[n % names.length],
        w: Math.max(p.w, p.h),
        h: Math.min(p.w, p.h)
      });
      solution.push({ itemId: id, x: p.x, y: p.y, w: p.w, h: p.h });
    });
    var trayOrder = shuffle(items.map(function (it) { return it.id; }), rng);
    return { cols: cols, rows: rows, items: items, solution: solution, trayOrder: trayOrder };
  }

  function dailyCase(dateStr) {
    return generateCase(DAILY_SIZE.cols, DAILY_SIZE.rows,
      createRng(hashSeed('pack-it-right-daily:' + dateStr)));
  }

  function practiceCase(sizeName, seed) {
    var size = SIZES[sizeName];
    if (!size) return null;
    var s = (typeof seed === 'number') ? seed : Math.floor(Math.random() * 1000000000);
    return generateCase(size.cols, size.rows, createRng(s));
  }

  /* ---------- play state ---------- */

  function itemById(caseObj, id) {
    for (var i = 0; i < caseObj.items.length; i++)
      if (caseObj.items[i].id === id) return caseObj.items[i];
    return null;
  }

  function newPlayState(caseObj) {
    return { case: caseObj, placements: [], hintsLeft: HINTS_PER_CASE, history: [] };
  }

  function placedItemIds(state) {
    var out = {};
    state.placements.forEach(function (p) { out[p.itemId] = true; });
    return out;
  }

  function dimsFor(item, rotated) {
    return rotated ? { w: item.h, h: item.w } : { w: item.w, h: item.h };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  }

  /* Why a placement fails, or null if it is legal. */
  function placementProblem(state, itemId, x, y, w, h) {
    var c = state.case;
    var item = itemById(c, itemId);
    if (!item) return 'That item is not in this case.';
    var dimsOk = (w === item.w && h === item.h) || (w === item.h && h === item.w);
    if (!dimsOk) return 'That item does not have that shape.';
    if (placedItemIds(state)[itemId]) return 'That item is already in the case.';
    if (x < 0 || y < 0 || x + w > c.cols || y + h > c.rows)
      return 'That does not fit there — it sticks out of the case.';
    var probe = { x: x, y: y, w: w, h: h };
    for (var i = 0; i < state.placements.length; i++)
      if (overlaps(probe, state.placements[i]))
        return 'That does not fit there — something is already in the way.';
    return null;
  }

  function canPlace(state, itemId, x, y, w, h) {
    return placementProblem(state, itemId, x, y, w, h) === null;
  }

  function snapshot(state) {
    state.history.push(state.placements.map(function (p) {
      return { itemId: p.itemId, x: p.x, y: p.y, w: p.w, h: p.h };
    }));
  }

  function placeItem(state, itemId, x, y, rotated) {
    var item = itemById(state.case, itemId);
    if (!item) return { ok: false, reason: 'That item is not in this case.' };
    var d = dimsFor(item, !!rotated);
    var problem = placementProblem(state, itemId, x, y, d.w, d.h);
    if (problem) return { ok: false, reason: problem };
    snapshot(state);
    state.placements.push({ itemId: itemId, x: x, y: y, w: d.w, h: d.h });
    return { ok: true };
  }

  function removeItem(state, itemId) {
    for (var i = 0; i < state.placements.length; i++) {
      if (state.placements[i].itemId === itemId) {
        snapshot(state);
        state.placements.splice(i, 1);
        return { ok: true };
      }
    }
    return { ok: false, reason: 'That item is not in the case.' };
  }

  function undo(state) {
    if (!state.history.length) return false;
    state.placements = state.history.pop();
    return true;
  }

  function restart(state) {
    if (!state.placements.length) return;
    snapshot(state);
    state.placements = [];
  }

  function isWon(state) {
    return state.placements.length === state.case.items.length;
  }

  /* ---------- hints ---------- */

  /* The next solution entry (in solution order) whose item is not placed yet
   * and whose solution squares are all still free. Null if there is none. */
  function findHint(state) {
    var placed = placedItemIds(state);
    for (var i = 0; i < state.case.solution.length; i++) {
      var s = state.case.solution[i];
      if (placed[s.itemId]) continue;
      if (canPlace(state, s.itemId, s.x, s.y, s.w, s.h)) return s;
    }
    return null;
  }

  function useHint(state) {
    if (state.hintsLeft <= 0) return { ok: false, reason: 'No hints left for this case.' };
    var s = findHint(state);
    if (!s) return { ok: false, blocked: true, message: BLOCKED_HINT_TEXT };
    snapshot(state);
    state.placements.push({ itemId: s.itemId, x: s.x, y: s.y, w: s.w, h: s.h });
    state.hintsLeft -= 1;
    return { ok: true, itemId: s.itemId };
  }

  /* ---------- case codes ----------
   * Format: PIR1.<cols>x<rows>.<entry>;<entry>;...
   * Entry: nameIndex,itemW,itemH,x,y,placedW,placedH (solution order). */

  function encodeCase(caseObj) {
    var entries = caseObj.solution.map(function (s) {
      var item = itemById(caseObj, s.itemId);
      return [ITEM_NAMES.indexOf(item.name), item.w, item.h, s.x, s.y, s.w, s.h].join(',');
    });
    return 'PIR1.' + caseObj.cols + 'x' + caseObj.rows + '.' + entries.join(';');
  }

  function isShape(w, h) {
    return SHAPES.some(function (s) { return s[0] === w && s[1] === h; });
  }

  function decodeCase(code) {
    var bad = { ok: false, error: 'That code does not work. Check it and try again.' };
    if (typeof code !== 'string') return bad;
    var parts = code.trim().split('.');
    if (parts.length !== 3 || parts[0] !== 'PIR1') return bad;
    var sizeParts = parts[1].split('x');
    if (sizeParts.length !== 2) return bad;
    var cols = Number(sizeParts[0]), rows = Number(sizeParts[1]);
    if (!isFinite(cols) || !isFinite(rows) || cols < 1 || rows < 1 || cols > 12 || rows > 12) return bad;

    var entryStrs = parts[2].split(';');
    var items = [], solution = [], grid = [];
    var i, j;
    for (i = 0; i < cols * rows; i++) grid.push(false);

    for (i = 0; i < entryStrs.length; i++) {
      var f = entryStrs[i].split(',').map(Number);
      if (f.length !== 7 || f.some(function (n) { return !isFinite(n) || Math.floor(n) !== n; })) return bad;
      var nameIdx = f[0], iw = f[1], ih = f[2], x = f[3], y = f[4], pw = f[5], ph = f[6];
      if (nameIdx < 0 || nameIdx >= ITEM_NAMES.length) return bad;
      if (!isShape(iw, ih)) return bad;
      if (!((pw === iw && ph === ih) || (pw === ih && ph === iw))) return bad;
      if (x < 0 || y < 0 || x + pw > cols || y + ph > rows) return bad;
      for (var yy = y; yy < y + ph; yy++)
        for (var xx = x; xx < x + pw; xx++) {
          if (grid[yy * cols + xx]) return bad; // overlap
          grid[yy * cols + xx] = true;
        }
      var id = 'item-' + (i + 1);
      items.push({ id: id, name: ITEM_NAMES[nameIdx], w: iw, h: ih });
      solution.push({ itemId: id, x: x, y: y, w: pw, h: ph });
    }
    for (j = 0; j < grid.length; j++) if (!grid[j]) return bad; // must fill exactly

    var rng = createRng(hashSeed('pack-it-right-code:' + code.trim()));
    var trayOrder = shuffle(items.map(function (it) { return it.id; }), rng);
    return {
      ok: true,
      case: { cols: cols, rows: rows, items: items, solution: solution, trayOrder: trayOrder }
    };
  }

  /* ---------- storage (month chart + ads flag) ---------- */

  var FINISHED_KEY = 'pir.finishedDays.v0';
  var ADS_KEY = 'pir.adsRemoved.v0';

  function loadFinishedDays(storage) {
    try {
      var raw = storage.getItem(FINISHED_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (d) { return typeof d === 'string'; }).sort();
    } catch (e) {
      return [];
    }
  }

  function saveFinishedDays(storage, days) {
    var clean = Array.from(new Set(days)).sort();
    storage.setItem(FINISHED_KEY, JSON.stringify(clean));
    return clean;
  }

  function markFinished(storage, dateStr) {
    var days = loadFinishedDays(storage);
    if (days.indexOf(dateStr) < 0) days.push(dateStr);
    return saveFinishedDays(storage, days);
  }

  function loadAdsRemoved(storage) {
    try { return storage.getItem(ADS_KEY) === '1'; } catch (e) { return false; }
  }

  function saveAdsRemoved(storage) {
    storage.setItem(ADS_KEY, '1');
  }

  /* ---------- share text ---------- */

  function shareText(itemCount) {
    return 'I packed all ' + itemCount + ' things into one tiny case in Pack It Right Daily — can you?';
  }

  var api = {
    HOOK: HOOK,
    BLOCKED_HINT_TEXT: BLOCKED_HINT_TEXT,
    AD_PLACEHOLDER: AD_PLACEHOLDER,
    REMOVE_ADS_LABEL: REMOVE_ADS_LABEL,
    HINTS_PER_CASE: HINTS_PER_CASE,
    ITEM_NAMES: ITEM_NAMES,
    DAILY_SIZE: DAILY_SIZE,
    SIZES: SIZES,
    SHAPES: SHAPES,
    hashSeed: hashSeed,
    createRng: createRng,
    utcDateString: utcDateString,
    nextDateString: nextDateString,
    generateCase: generateCase,
    dailyCase: dailyCase,
    practiceCase: practiceCase,
    itemById: itemById,
    newPlayState: newPlayState,
    dimsFor: dimsFor,
    canPlace: canPlace,
    placementProblem: placementProblem,
    placeItem: placeItem,
    removeItem: removeItem,
    undo: undo,
    restart: restart,
    isWon: isWon,
    findHint: findHint,
    useHint: useHint,
    encodeCase: encodeCase,
    decodeCase: decodeCase,
    loadFinishedDays: loadFinishedDays,
    saveFinishedDays: saveFinishedDays,
    markFinished: markFinished,
    loadAdsRemoved: loadAdsRemoved,
    saveAdsRemoved: saveAdsRemoved,
    shareText: shareText
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.PackItRight = api;
})(typeof window !== 'undefined' ? window : globalThis);
