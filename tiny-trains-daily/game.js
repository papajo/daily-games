/*
 * Tiny Trains Daily — game.js
 * Pure game logic: seeded random generator, hand-checked track layouts,
 * map generator, brute-force solver, share-code encode/decode.
 * No browser code in here, so Node can load the same file for tests
 * (see the export guard at the bottom).
 *
 * Model:
 * - A track is a directed graph of nodes. One entry node.
 * - Switch nodes have exactly 2 outgoing edges; the switch state (0 or 1)
 *   picks which edge a train follows when it arrives.
 * - Station nodes are terminals (no outgoing edges).
 * - Plain nodes have exactly 1 outgoing edge.
 * - All layouts below are hand-checked: every switch combination sends a
 *   train to some station, and every station can be reached by some
 *   switch combination. Edges never form a cycle.
 */
(function (global) {
  'use strict';

  /* ---------- Seeded random generator (mulberry32) ---------- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Small string hash (FNV-1a) so a date string becomes a numeric seed. */
  function hashSeed(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* ---------- Colour + shape pairs (colour alone is never required) ---------- */
  var PAIRS = [
    { name: 'Red',    hex: '#d43d2a', shape: 'circle'   },
    { name: 'Blue',   hex: '#2563eb', shape: 'square'   },
    { name: 'Green',  hex: '#1e9e4f', shape: 'triangle' },
    { name: 'Orange', hex: '#f08c00', shape: 'star'     },
    { name: 'Purple', hex: '#7c3aed', shape: 'circle'   },
    { name: 'Teal',   hex: '#0e9594', shape: 'square'   }
  ];

  /* ---------- Hand-checked layouts ----------
   * Node: { id, x, y, type: 'entry'|'plain'|'switch'|'station', out: [ids] }
   * x/y are grid units; the page scales them up for drawing.
   */
  var LAYOUTS = [
    {
      id: 'easy-1', size: 'easy', width: 14, height: 8,
      nodes: [
        { id: 'E',   x: 0,  y: 4, type: 'entry',  out: ['A'] },
        { id: 'A',   x: 2,  y: 4, type: 'plain',  out: ['S1'] },
        { id: 'S1',  x: 4,  y: 4, type: 'switch', out: ['B', 'C'] },
        { id: 'B',   x: 6,  y: 2, type: 'plain',  out: ['S2'] },
        { id: 'C',   x: 6,  y: 6, type: 'plain',  out: ['ST2'] },
        { id: 'S2',  x: 8,  y: 2, type: 'switch', out: ['D', 'F'] },
        { id: 'D',   x: 10, y: 1, type: 'plain',  out: ['ST1'] },
        { id: 'F',   x: 10, y: 4, type: 'plain',  out: ['ST2'] },
        { id: 'ST1', x: 12, y: 1, type: 'station', out: [] },
        { id: 'ST2', x: 12, y: 6, type: 'station', out: [] }
      ]
    },
    {
      id: 'medium-1', size: 'medium', width: 15, height: 10,
      nodes: [
        { id: 'E',   x: 0,  y: 5, type: 'entry',  out: ['A'] },
        { id: 'A',   x: 2,  y: 5, type: 'plain',  out: ['S1'] },
        { id: 'S1',  x: 4,  y: 5, type: 'switch', out: ['U1', 'D1'] },
        { id: 'U1',  x: 6,  y: 3, type: 'plain',  out: ['S2'] },
        { id: 'D1',  x: 6,  y: 7, type: 'plain',  out: ['S3'] },
        { id: 'S2',  x: 8,  y: 3, type: 'switch', out: ['T1', 'M1'] },
        { id: 'T1',  x: 10, y: 1, type: 'plain',  out: ['ST1'] },
        { id: 'M1',  x: 10, y: 4, type: 'plain',  out: ['ST2'] },
        { id: 'S3',  x: 8,  y: 7, type: 'switch', out: ['M2', 'B1'] },
        { id: 'M2',  x: 10, y: 6, type: 'plain',  out: ['S4'] },
        { id: 'B1',  x: 10, y: 9, type: 'plain',  out: ['ST3'] },
        { id: 'S4',  x: 11, y: 6, type: 'switch', out: ['ST3', 'M3'] },
        { id: 'M3',  x: 12, y: 5, type: 'plain',  out: ['ST2'] },
        { id: 'ST1', x: 13, y: 1, type: 'station', out: [] },
        { id: 'ST2', x: 14, y: 4, type: 'station', out: [] },
        { id: 'ST3', x: 13, y: 8, type: 'station', out: [] }
      ]
    },
    {
      id: 'hard-1', size: 'hard', width: 17, height: 11,
      nodes: [
        { id: 'E',   x: 0,  y: 5,  type: 'entry',  out: ['A'] },
        { id: 'A',   x: 2,  y: 5,  type: 'plain',  out: ['S1'] },
        { id: 'S1',  x: 4,  y: 5,  type: 'switch', out: ['U1', 'D1'] },
        { id: 'U1',  x: 6,  y: 3,  type: 'plain',  out: ['S2'] },
        { id: 'D1',  x: 6,  y: 8,  type: 'plain',  out: ['S3'] },
        { id: 'S2',  x: 8,  y: 3,  type: 'switch', out: ['T1', 'M1'] },
        { id: 'T1',  x: 10, y: 1,  type: 'plain',  out: ['S4'] },
        { id: 'M1',  x: 10, y: 4,  type: 'plain',  out: ['ST2'] },
        { id: 'S4',  x: 11, y: 1,  type: 'switch', out: ['ST1', 'M2'] },
        { id: 'M2',  x: 13, y: 2,  type: 'plain',  out: ['ST2'] },
        { id: 'S3',  x: 8,  y: 8,  type: 'switch', out: ['M3', 'B1'] },
        { id: 'M3',  x: 10, y: 6,  type: 'plain',  out: ['S5'] },
        { id: 'B1',  x: 10, y: 10, type: 'plain',  out: ['S6'] },
        { id: 'S5',  x: 12, y: 6,  type: 'switch', out: ['ST3', 'M4'] },
        { id: 'M4',  x: 14, y: 5,  type: 'plain',  out: ['ST2'] },
        { id: 'S6',  x: 12, y: 10, type: 'switch', out: ['ST4', 'M5'] },
        { id: 'M5',  x: 14, y: 8,  type: 'plain',  out: ['ST3'] },
        { id: 'ST1', x: 15, y: 1,  type: 'station', out: [] },
        { id: 'ST2', x: 16, y: 3,  type: 'station', out: [] },
        { id: 'ST3', x: 15, y: 7,  type: 'station', out: [] },
        { id: 'ST4', x: 15, y: 10, type: 'station', out: [] }
      ]
    }
  ];

  function getLayout(layoutId) {
    for (var i = 0; i < LAYOUTS.length; i++) {
      if (LAYOUTS[i].id === layoutId) return LAYOUTS[i];
    }
    return null;
  }
  function layoutsForSize(size) {
    return LAYOUTS.filter(function (l) { return l.size === size; });
  }
  function nodeById(layout, id) {
    for (var i = 0; i < layout.nodes.length; i++) {
      if (layout.nodes[i].id === id) return layout.nodes[i];
    }
    return null;
  }
  function switchIds(layout) {
    return layout.nodes.filter(function (n) { return n.type === 'switch'; })
                       .map(function (n) { return n.id; });
  }
  function stationIds(layout) {
    return layout.nodes.filter(function (n) { return n.type === 'station'; })
                       .map(function (n) { return n.id; });
  }
  function entryId(layout) {
    for (var i = 0; i < layout.nodes.length; i++) {
      if (layout.nodes[i].type === 'entry') return layout.nodes[i].id;
    }
    return null;
  }
  function zeroStates(layout) {
    var s = {};
    switchIds(layout).forEach(function (id) { s[id] = 0; });
    return s;
  }

  /* ---------- Routing ----------
   * Follow edges from the entry, using switchStates at each switch.
   * Returns { path: [nodeIds...], station: nodeId or null }.
   * Layouts have no cycles, but a step cap guards against bad data.
   */
  function routeTrain(layout, states) {
    var path = [entryId(layout)];
    var current = nodeById(layout, entryId(layout));
    var steps = 0;
    while (current && current.type !== 'station' && steps < 200) {
      var nextId;
      if (current.type === 'switch') {
        nextId = current.out[states[current.id] ? 1 : 0];
      } else {
        nextId = current.out[0];
      }
      if (!nextId) return { path: path, station: null };
      path.push(nextId);
      current = nodeById(layout, nextId);
      steps++;
    }
    return { path: path, station: current && current.type === 'station' ? current.id : null };
  }

  /* Simulate one train: did it reach its target station? */
  function simulateTrain(layout, states, targetStationId) {
    var r = routeTrain(layout, states);
    return { station: r.station, path: r.path, home: r.station === targetStationId };
  }

  /* ---------- Solver ----------
   * Brute force every switch-state combination (at most 2^6 = 64) and
   * return the first combination that routes a train from the entry to
   * the target station. Returns null when no combination works.
   */
  function findCombo(layout, targetStationId) {
    var ids = switchIds(layout);
    var total = 1 << ids.length;
    for (var mask = 0; mask < total; mask++) {
      var states = {};
      for (var i = 0; i < ids.length; i++) states[ids[i]] = (mask >> i) & 1;
      if (simulateTrain(layout, states, targetStationId).home) return states;
    }
    return null;
  }

  /*
   * Work out a full plan for a train list. Switches persist between
   * trains: each train's combination is applied, then the next train is
   * solved from there (any full combination is allowed each time, since
   * the player can flip switches freely between trains).
   * Returns an array of switch-state objects, one per train, or null.
   */
  function solveMap(layout, trains) {
    var plan = [];
    for (var i = 0; i < trains.length; i++) {
      var combo = findCombo(layout, trains[i].targetNodeId);
      if (!combo) return null;
      plan.push(combo);
    }
    return plan;
  }

  /* Star rule: a wrong-station loop-back costs 1 star, never below 1. */
  function scoreAfterLoop(stars) {
    return Math.max(1, stars - 1);
  }

  /* ---------- Map generator ---------- */
  function shuffledIndices(rng, n) {
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    for (var j = n - 1; j > 0; j--) {
      var k = Math.floor(rng() * (j + 1));
      var tmp = arr[j]; arr[j] = arr[k]; arr[k] = tmp;
    }
    return arr;
  }

  /*
   * Build a map object:
   * { layoutId, size, seed,
   *   stations: [{ nodeId, pair }],           // pair = index into PAIRS
   *   trains:   [{ targetSlot, targetNodeId, pair }],
   *   plan:     [ {switchId: 0|1, ...} ] }    // one entry per train
   * Returns null if no solvable map was found within the attempt limit.
   */
  function buildMap(layout, pairIdxs, trainTargets, seed) {
    var stIds = stationIds(layout);
    var stations = stIds.map(function (nodeId, slot) {
      return { nodeId: nodeId, pair: pairIdxs[slot] };
    });
    var trains = trainTargets.map(function (slot) {
      return { targetSlot: slot, targetNodeId: stIds[slot], pair: pairIdxs[slot] };
    });
    var plan = solveMap(layout, trains);
    if (!plan) return null;
    return {
      layoutId: layout.id, size: layout.size, seed: seed,
      stations: stations, trains: trains, plan: plan
    };
  }

  function generateMap(size, seed) {
    var rng = mulberry32(seed >>> 0);
    var choices = layoutsForSize(size);
    if (!choices.length) return null;
    for (var attempt = 0; attempt < 200; attempt++) {
      var layout = choices[Math.floor(rng() * choices.length)];
      var stCount = stationIds(layout).length;
      var pairIdxs = shuffledIndices(rng, PAIRS.length).slice(0, stCount);
      var trainCount = 5 + Math.floor(rng() * 4); // 5 to 8 trains
      var targets = [];
      for (var t = 0; t < trainCount; t++) targets.push(Math.floor(rng() * stCount));
      // Shuffle the train order as well.
      targets = shuffledIndices(rng, targets.length).map(function (i) { return targets[i]; });
      var map = buildMap(layout, pairIdxs, targets, seed);
      if (map) return map;
    }
    return null;
  }

  var SIZES = ['easy', 'medium', 'hard'];

  /* Daily map: seed comes from the UTC date string, e.g. "2026-12-03".
   * The same date gives the same map everywhere. Size rotates by date. */
  function dailyMap(dateStr) {
    var seed = hashSeed('tiny-trains-daily:' + dateStr);
    var size = SIZES[seed % SIZES.length];
    var map = generateMap(size, seed);
    if (map) { map.date = dateStr; map.kind = 'daily'; }
    return map;
  }

  /* ---------- Share codes ----------
   * Code = "TT1-" + base64 of a small JSON payload:
   * { v:1, l:layoutId, p:[pairIdx per station slot], t:[target slot per train] }
   * The JSON is plain ASCII (letters, digits, brackets), so the tiny
   * base64 helpers below are safe in both the browser and Node.
   */
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function b64encode(str) {
    var out = '';
    for (var i = 0; i < str.length; i += 3) {
      var a = str.charCodeAt(i);
      var b = i + 1 < str.length ? str.charCodeAt(i + 1) : 0;
      var c = i + 2 < str.length ? str.charCodeAt(i + 2) : 0;
      out += B64[a >> 2];
      out += B64[((a & 3) << 4) | (b >> 4)];
      out += i + 1 < str.length ? B64[((b & 15) << 2) | (c >> 6)] : '=';
      out += i + 2 < str.length ? B64[c & 63] : '=';
    }
    return out;
  }
  function b64decode(str) {
    var clean = str.replace(/[^A-Za-z0-9+/=]/g, '');
    if (clean.length % 4 !== 0) return null;
    var out = '';
    for (var i = 0; i < clean.length; i += 4) {
      var a = B64.indexOf(clean[i]);
      var b = B64.indexOf(clean[i + 1]);
      var c = clean[i + 2] === '=' ? 0 : B64.indexOf(clean[i + 2]);
      var d = clean[i + 3] === '=' ? 0 : B64.indexOf(clean[i + 3]);
      if (a < 0 || b < 0 || c < 0 || d < 0) return null;
      out += String.fromCharCode((a << 2) | (b >> 4));
      if (clean[i + 2] !== '=') out += String.fromCharCode(((b & 15) << 4) | (c >> 2));
      if (clean[i + 3] !== '=') out += String.fromCharCode(((c & 3) << 6) | d);
    }
    return out;
  }

  function encodeCode(map) {
    var payload = {
      v: 1,
      l: map.layoutId,
      p: map.stations.map(function (s) { return s.pair; }),
      t: map.trains.map(function (t) { return t.targetSlot; })
    };
    return 'TT1-' + b64encode(JSON.stringify(payload));
  }

  /*
   * Decode and validate a share code. Returns { ok:true, map } or
   * { ok:false, error }. Validation: known layout, station pairs unique
   * and in range, 1 to 12 trains, every train target is a real station
   * slot, and the whole map is solvable by the same solver the
   * generator uses.
   */
  function decodeCode(code) {
    if (typeof code !== 'string') return { ok: false, error: 'That code is not text.' };
    var trimmed = code.trim();
    if (trimmed.indexOf('TT1-') !== 0) return { ok: false, error: 'That code does not start with TT1-.' };
    var json = b64decode(trimmed.slice(4));
    if (!json) return { ok: false, error: 'That code is damaged. Check for missing letters and try again.' };
    var payload;
    try { payload = JSON.parse(json); } catch (e) {
      return { ok: false, error: 'That code is damaged. Check for missing letters and try again.' };
    }
    if (!payload || payload.v !== 1) return { ok: false, error: 'That code is from a different version of the game.' };
    var layout = getLayout(payload.l);
    if (!layout) return { ok: false, error: 'That code names a track layout this game does not have.' };
    var stCount = stationIds(layout).length;
    if (!Array.isArray(payload.p) || payload.p.length !== stCount) {
      return { ok: false, error: 'That code has the wrong number of stations for its layout.' };
    }
    var seen = {};
    for (var i = 0; i < payload.p.length; i++) {
      var p = payload.p[i];
      if (typeof p !== 'number' || p < 0 || p >= PAIRS.length || seen[p]) {
        return { ok: false, error: 'That code gives two stations the same colour and shape, or one this game does not have.' };
      }
      seen[p] = true;
    }
    if (!Array.isArray(payload.t) || payload.t.length < 1 || payload.t.length > 12) {
      return { ok: false, error: 'That code must carry between 1 and 12 trains.' };
    }
    for (var j = 0; j < payload.t.length; j++) {
      var t = payload.t[j];
      if (typeof t !== 'number' || Math.floor(t) !== t || t < 0 || t >= stCount) {
        return { ok: false, error: 'That code sends a train to a station that does not exist.' };
      }
    }
    var map = buildMap(layout, payload.p, payload.t, null);
    if (!map) return { ok: false, error: 'That map cannot be solved, so the game will not load it.' };
    map.kind = 'shared';
    return { ok: true, map: map };
  }

  /* ---------- Exports (browser global + Node module) ---------- */
  var api = {
    PAIRS: PAIRS,
    LAYOUTS: LAYOUTS,
    SIZES: SIZES,
    mulberry32: mulberry32,
    hashSeed: hashSeed,
    getLayout: getLayout,
    layoutsForSize: layoutsForSize,
    nodeById: nodeById,
    switchIds: switchIds,
    stationIds: stationIds,
    entryId: entryId,
    zeroStates: zeroStates,
    routeTrain: routeTrain,
    simulateTrain: simulateTrain,
    findCombo: findCombo,
    solveMap: solveMap,
    scoreAfterLoop: scoreAfterLoop,
    buildMap: buildMap,
    generateMap: generateMap,
    dailyMap: dailyMap,
    encodeCode: encodeCode,
    decodeCode: decodeCode
  };
  global.TinyTrains = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
