"use strict";
/*
 * River Cross Daily — game logic + page wiring.
 * Pure logic (river generator, breadth-first search proof, safety check,
 * loading/sailing, hints, storage, share card) is kept separate from the
 * DOM code at the bottom so Node can import and test it.
 * No network calls. No external assets. Progress is saved on the device only.
 */

/* ---------------- Required lines (word for word from the plan) ---------------- */
var REQUIRED_LINES = {
  hook: "Get everyone across the river without leaving the wrong pair alone.",
  shareText: "I crossed today's river in 9 trips with nobody eaten — can you do it in fewer? Play River Cross Daily.",
  itch: "worry at the moment the boat pulls away and you realise who you just left together.",
  coreAction: "tap a passenger to load the boat, then tap Sail in 2 taps.",
  nextStep: "Share your crossing card and see tomorrow's river."
};

var HINTS_PER_DAY = 2;
var STORAGE_KEY = "river-cross-daily-progress-v1";

/* ---------------- Fixed passenger pool and unsafe-pair pool (from the plan) ---------------- */
var POOL = [
  { id: "fox",     name: "fox",           color: "#e07b39", shape: "triangle" },
  { id: "chicken", name: "chicken",       color: "#f5f0e6", shape: "circle" },
  { id: "corn",    name: "corn",          color: "#f2c230", shape: "square" },
  { id: "dog",     name: "dog",           color: "#9c6644", shape: "square" },
  { id: "cat",     name: "cat",           color: "#8d99ae", shape: "circle" },
  { id: "mouse",   name: "mouse",         color: "#adb5bd", shape: "circle" },
  { id: "cheese",  name: "cheese",        color: "#ffd23f", shape: "triangle" },
  { id: "lunch",   name: "farmer's lunch", color: "#bc6c25", shape: "square" }
];
/* Pairs that cannot be left alone on a bank without the ferryman. */
var PAIR_POOL = [
  ["fox", "chicken"],
  ["chicken", "corn"],
  ["dog", "cat"],
  ["cat", "mouse"],
  ["mouse", "cheese"],
  ["fox", "mouse"]
];

function passengerById(id) {
  for (var i = 0; i < POOL.length; i++) if (POOL[i].id === id) return POOL[i];
  return null;
}
function nameOf(id) { return passengerById(id).name; }

/* The one plain line that names an unsafe pair, e.g.
 * "The fox and the chicken cannot be left alone." */
function pairMessage(pair) {
  return "The " + nameOf(pair[0]) + " and the " + nameOf(pair[1]) + " cannot be left alone.";
}

/* ---------------- Seeded random number generator ---------------- */
function hashString(str) {
  var h = 0x811c9dc5;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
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

function randInt(rng, min, max) { // inclusive both ends
  return min + Math.floor(rng() * (max - min + 1));
}

function shuffle(rng, arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

/* ---------------- Safety check ----------------
 * A bank is safe if the ferryman is on it, or it holds no unsafe pair.
 * Returns the first unsafe pair found on the bank, or null when safe. */
function unsafePairOnBank(bankIds, unsafePairs) {
  for (var i = 0; i < unsafePairs.length; i++) {
    if (bankIds.indexOf(unsafePairs[i][0]) !== -1 && bankIds.indexOf(unsafePairs[i][1]) !== -1) {
      return unsafePairs[i];
    }
  }
  return null;
}
function isBankSafe(bankIds, unsafePairs) {
  return unsafePairOnBank(bankIds, unsafePairs) === null;
}

/* ---------------- Breadth-first search (shortest safe trip list) ----------------
 * A state is: which passengers are on the far (right) bank + which bank the
 * boat is on. The ferryman is always with the boat. A trip is: choose one
 * passenger on the boat's bank (or nobody) and sail to the other bank.
 * A trip is allowed only if the bank left behind, with no ferryman, holds
 * no unsafe pair. The bank sailed to gains the ferryman, so it is safe.
 * Returns { trips: [{passenger, from, to}, ...] } or null if unsolvable. */
function solveFrom(passengerIds, unsafePairs, startRight, startBoat) {
  function key(right, boat) { return right.slice().sort().join(",") + "|" + boat; }
  var startKey = key(startRight, startBoat);
  var prev = {}; // key -> { fromKey, trip }
  var seen = {};
  seen[startKey] = true;
  var queue = [{ right: startRight.slice(), boat: startBoat }];
  var goalKey = null;
  while (queue.length) {
    var cur = queue.shift();
    var curKey = key(cur.right, cur.boat);
    if (cur.right.length === passengerIds.length && cur.boat === "right") { goalKey = curKey; break; }
    var onBoatBank = cur.boat === "left"
      ? passengerIds.filter(function (id) { return cur.right.indexOf(id) === -1; })
      : cur.right.slice();
    var candidates = [null].concat(onBoatBank);
    for (var c = 0; c < candidates.length; c++) {
      var p = candidates[c];
      var leftBehind = onBoatBank.filter(function (id) { return id !== p; });
      if (!isBankSafe(leftBehind, unsafePairs)) continue;
      var newRight = cur.right.slice();
      if (p !== null) {
        if (cur.boat === "left") newRight.push(p); else newRight.splice(newRight.indexOf(p), 1);
      }
      var newBoat = cur.boat === "left" ? "right" : "left";
      var k = key(newRight, newBoat);
      if (seen[k]) continue;
      seen[k] = true;
      prev[k] = { fromKey: curKey, trip: { passenger: p, from: cur.boat, to: newBoat } };
      queue.push({ right: newRight, boat: newBoat });
    }
  }
  if (goalKey === null) return null;
  var trips = [];
  var k2 = goalKey;
  while (k2 !== startKey) {
    trips.unshift(prev[k2].trip);
    k2 = prev[k2].fromKey;
  }
  return { trips: trips, length: trips.length };
}

function solveRiver(passengerIds, unsafePairs) {
  return solveFrom(passengerIds, unsafePairs, [], "left");
}

/* ---------------- River generation (plan's exact order) ----------------
 * (a) pick the passengers and the unsafe pairs from the fixed pools
 * (b) run a breadth-first search to find the shortest safe trip list
 * (c) store that list and its trip count as the proven solution
 * A pick with no solution is regenerated with a new seed, never shown broken.
 * Picks whose shortest solution is just one trip per passenger (no pair ever
 * binds) are passed over for a pick that makes the player think, when one is
 * found within the attempt limit; the classic fox/chicken/corn river is the
 * final fallback so a river always exists. */
function generateRiver(seedStr, fixedCount) {
  var best = null;
  for (var attempt = 0; attempt < 300; attempt++) {
    var rng = mulberry32(hashString(seedStr + "#" + attempt));
    var n = fixedCount || randInt(rng, 3, 5);
    var ids = shuffle(rng, POOL.map(function (p) { return p.id; })).slice(0, n);
    var candidates = PAIR_POOL.filter(function (pair) {
      return ids.indexOf(pair[0]) !== -1 && ids.indexOf(pair[1]) !== -1;
    });
    if (!candidates.length) continue;
    var pairCount = randInt(rng, 1, Math.min(3, candidates.length));
    var pairs = shuffle(rng, candidates).slice(0, pairCount);
    var sol = solveRiver(ids, pairs);
    if (!sol) continue;
    var river = { passengers: ids, unsafePairs: pairs, solution: sol.trips, shortest: sol.trips.length };
    if (sol.trips.length >= 2 * n + 1) return river;
    if (!best || sol.trips.length > best.shortest) best = river;
  }
  if (best) return best;
  var classicIds = ["fox", "chicken", "corn"];
  var classicPairs = [["fox", "chicken"], ["chicken", "corn"]];
  var classicSol = solveRiver(classicIds, classicPairs);
  return { passengers: classicIds, unsafePairs: classicPairs, solution: classicSol.trips, shortest: classicSol.trips.length };
}

function utcDateString(date) {
  return date.toISOString().slice(0, 10);
}

function dailyRiver(dateStr) {
  return generateRiver("river-cross-daily:" + dateStr, null);
}

function practiceRiver(seedStr, passengerCount) {
  return generateRiver("river-cross-daily-practice:" + seedStr, passengerCount);
}

/* ---------------- Play session ---------------- */
function newSession(river, mode, key) {
  return {
    river: river,
    mode: mode,           // "daily" or "practice"
    key: key,             // date string for daily, seed label for practice
    left: river.passengers.slice(),
    right: [],
    boatSide: "left",
    loaded: null,
    trips: 0,
    hintsUsed: 0,
    won: false
  };
}

function snapshot(session) {
  return JSON.stringify({
    left: session.left, right: session.right, boatSide: session.boatSide,
    loaded: session.loaded, trips: session.trips,
    hintsUsed: session.hintsUsed, won: session.won
  });
}

function boatBank(session) {
  return session.boatSide === "left" ? session.left : session.right;
}

/* Tap a passenger on the boat's bank to load it (the boat holds at most 1). */
function loadPassenger(session, id) {
  if (session.won) return { ok: false, reason: "won" };
  if (session.loaded !== null) return { ok: false, reason: "boat-full" };
  var bank = boatBank(session);
  var idx = bank.indexOf(id);
  if (idx === -1) return { ok: false, reason: "not-on-boat-bank" };
  bank.splice(idx, 1);
  session.loaded = id;
  return { ok: true };
}

/* Tap the loaded passenger to unload it. Trip count does not change. */
function unloadPassenger(session) {
  if (session.won) return { ok: false, reason: "won" };
  if (session.loaded === null) return { ok: false, reason: "boat-empty" };
  boatBank(session).push(session.loaded);
  session.loaded = null;
  return { ok: true };
}

/* Sail to the other bank. Before sailing, the bank being left is checked:
 * if it would hold an unsafe pair with no ferryman, the sailing is stopped,
 * all state is left unchanged, and the result names that pair. */
function sail(session) {
  if (session.won) return { ok: false, reason: "won" };
  var pair = unsafePairOnBank(boatBank(session), session.river.unsafePairs);
  if (pair) return { ok: false, reason: "unsafe", pair: pair, message: pairMessage(pair) };
  var dest = session.boatSide === "left" ? session.right : session.left;
  if (session.loaded !== null) {
    dest.push(session.loaded);
    session.loaded = null;
  }
  session.boatSide = session.boatSide === "left" ? "right" : "left";
  session.trips += 1;
  if (session.right.length === session.river.passengers.length) session.won = true;
  return { ok: true, won: session.won };
}

/* A free hint: a fresh breadth-first search from the current position names
 * the next passenger to carry. Never sails the boat. Not spent after a win
 * or when no hints remain. */
function getHint(session) {
  if (session.won) return { ok: false, reason: "won", spent: false };
  if (session.hintsUsed >= HINTS_PER_DAY) return { ok: false, reason: "no-hints-left", spent: false };
  var startRight = session.right.slice();
  if (session.loaded !== null && session.boatSide === "right") startRight.push(session.loaded);
  if (session.loaded !== null && session.boatSide === "left") {
    // loaded passenger is in the boat on the left bank: still counts as left
  }
  var sol = solveFrom(session.river.passengers, session.river.unsafePairs, startRight, session.boatSide);
  if (!sol || !sol.trips.length) return { ok: false, reason: "no-path", spent: false };
  var first = sol.trips[0];
  session.hintsUsed += 1;
  if (first.passenger !== null) {
    return { ok: true, spent: true, passenger: first.passenger, message: "Take the " + nameOf(first.passenger) + " next." };
  }
  return { ok: true, spent: true, passenger: null, message: "Sail alone next — nobody rides this trip." };
}

/* ---------------- Share card ----------------
 * Offered only after a win. Carries both trip counts and the share text
 * with the player's real trip count filled in. Never contains the solution. */
function shareCardData(session) {
  if (!session.won) return null;
  var text = "I crossed today's river in " + session.trips + " trips with nobody eaten — can you do it in fewer? Play River Cross Daily.";
  return { trips: session.trips, shortest: session.river.shortest, text: text };
}

/* ---------------- Progress storage (device only) ---------------- */
function emptyProgress() { return { daily: {}, practice: {} }; }

function recordDailyWin(progress, dateStr, trips, shortest) {
  progress.daily[dateStr] = { won: true, trips: trips, shortest: shortest };
}

function recordPracticeWin(progress, dateStr) {
  progress.practice[dateStr] = { won: true };
}

function monthMark(progress, dateStr) {
  if (progress.daily[dateStr] && progress.daily[dateStr].won) return "crossed";
  if (progress.practice[dateStr] && progress.practice[dateStr].won) return "practice-only";
  return "not-yet";
}

function serializeProgress(progress) { return JSON.stringify(progress); }

function parseProgress(str) {
  try {
    var p = JSON.parse(str);
    if (p && p.daily && p.practice) return p;
  } catch (e) { /* fall through to empty */ }
  return emptyProgress();
}

function loadProgress() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return parseProgress(raw);
  } catch (e) { /* storage unavailable: play without saving */ }
  return emptyProgress();
}

function saveProgress(progress) {
  try { localStorage.setItem(STORAGE_KEY, serializeProgress(progress)); } catch (e) { /* ignore */ }
}

var RiverCross = {
  REQUIRED_LINES: REQUIRED_LINES,
  HINTS_PER_DAY: HINTS_PER_DAY,
  STORAGE_KEY: STORAGE_KEY,
  POOL: POOL,
  PAIR_POOL: PAIR_POOL,
  passengerById: passengerById,
  nameOf: nameOf,
  pairMessage: pairMessage,
  unsafePairOnBank: unsafePairOnBank,
  isBankSafe: isBankSafe,
  solveFrom: solveFrom,
  solveRiver: solveRiver,
  generateRiver: generateRiver,
  dailyRiver: dailyRiver,
  practiceRiver: practiceRiver,
  utcDateString: utcDateString,
  newSession: newSession,
  snapshot: snapshot,
  boatBank: boatBank,
  loadPassenger: loadPassenger,
  unloadPassenger: unloadPassenger,
  sail: sail,
  getHint: getHint,
  shareCardData: shareCardData,
  emptyProgress: emptyProgress,
  recordDailyWin: recordDailyWin,
  recordPracticeWin: recordPracticeWin,
  monthMark: monthMark,
  serializeProgress: serializeProgress,
  parseProgress: parseProgress,
  loadProgress: loadProgress,
  saveProgress: saveProgress
};

if (typeof module !== "undefined" && module.exports) module.exports = RiverCross;

/* ---------------- Page wiring (browser only) ---------------- */
if (typeof document !== "undefined" && document.getElementById("home-screen")) {
  (function () {
    var RC = RiverCross;
    var progress = RC.loadProgress();
    var session = null;

    var els = {
      home: document.getElementById("home-screen"),
      river: document.getElementById("river-screen"),
      month: document.getElementById("month-screen"),
      todayLabel: document.getElementById("today-label"),
      alreadyNote: document.getElementById("already-note"),
      playTodayBtn: document.getElementById("play-today-btn"),
      practice3Btn: document.getElementById("practice-3-btn"),
      practice4Btn: document.getElementById("practice-4-btn"),
      practice5Btn: document.getElementById("practice-5-btn"),
      monthBtn: document.getElementById("month-btn"),
      removeAdsBtn: document.getElementById("remove-ads-btn"),
      riverTitle: document.getElementById("river-title"),
      rulesList: document.getElementById("rules-list"),
      leftBank: document.getElementById("left-bank"),
      rightBank: document.getElementById("right-bank"),
      leftBoatMark: document.getElementById("left-boat-mark"),
      rightBoatMark: document.getElementById("right-boat-mark"),
      boatBox: document.getElementById("boat-box"),
      tripsLine: document.getElementById("trips-line"),
      resultLine: document.getElementById("result-line"),
      sailBtn: document.getElementById("sail-btn"),
      hintBtn: document.getElementById("hint-btn"),
      riverBackBtn: document.getElementById("river-back-btn"),
      shareCard: document.getElementById("share-card"),
      shareText: document.getElementById("share-text"),
      copyShareBtn: document.getElementById("copy-share-btn"),
      shareHomeBtn: document.getElementById("share-home-btn"),
      monthTitle: document.getElementById("month-title"),
      monthGrid: document.getElementById("month-grid"),
      monthBackBtn: document.getElementById("month-back-btn")
    };

    function show(screen) {
      [els.home, els.river, els.month].forEach(function (s) {
        s.style.display = (s === screen) ? "block" : "none";
      });
    }

    function passengerButton(id, onTap) {
      var p = RC.passengerById(id);
      var btn = document.createElement("button");
      btn.className = "passenger";
      var shape = document.createElement("span");
      shape.className = "shape shape-" + p.shape;
      shape.style.background = p.color;
      btn.appendChild(shape);
      var label = document.createElement("span");
      label.className = "passenger-name";
      label.textContent = p.name;
      btn.appendChild(label);
      btn.addEventListener("click", onTap);
      return btn;
    }

    function renderBank(container, ids) {
      container.innerHTML = "";
      if (!ids.length) {
        var empty = document.createElement("p");
        empty.className = "bank-empty";
        empty.textContent = "Nobody here.";
        container.appendChild(empty);
        return;
      }
      ids.forEach(function (id) {
        container.appendChild(passengerButton(id, function () { onPassengerTap(id); }));
      });
    }

    function renderRiver(message) {
      els.riverTitle.textContent = session.mode === "daily"
        ? "Today's river — " + session.key
        : "Practice river — " + session.river.passengers.length + " passengers";
      els.rulesList.innerHTML = "";
      session.river.unsafePairs.forEach(function (pair) {
        var li = document.createElement("li");
        li.textContent = RC.pairMessage(pair);
        els.rulesList.appendChild(li);
      });
      renderBank(els.leftBank, session.left);
      renderBank(els.rightBank, session.right);
      els.leftBoatMark.textContent = session.boatSide === "left" ? "⛵ Boat is here" : "";
      els.rightBoatMark.textContent = session.boatSide === "right" ? "⛵ Boat is here" : "";
      els.boatBox.innerHTML = "";
      var ferry = document.createElement("p");
      ferry.className = "ferryman-line";
      ferry.textContent = "Ferryman (always rows)";
      els.boatBox.appendChild(ferry);
      if (session.loaded !== null) {
        els.boatBox.appendChild(passengerButton(session.loaded, function () { onLoadedTap(); }));
        var hint = document.createElement("p");
        hint.className = "boat-note";
        hint.textContent = "Tap the passenger in the boat to unload.";
        els.boatBox.appendChild(hint);
      } else {
        var none = document.createElement("p");
        none.className = "boat-note";
        none.textContent = "Boat is empty. Tap a passenger on the boat's bank to load, or sail with the ferryman alone.";
        els.boatBox.appendChild(none);
      }
      els.tripsLine.textContent = "Trips so far: " + session.trips;
      els.hintBtn.textContent = "Hint (" + (RC.HINTS_PER_DAY - session.hintsUsed) + " left)";
      els.hintBtn.disabled = session.won || session.hintsUsed >= RC.HINTS_PER_DAY;
      els.sailBtn.disabled = session.won;
      if (typeof message === "string") els.resultLine.textContent = message;
      var card = RC.shareCardData(session);
      if (card) {
        els.shareCard.style.display = "block";
        els.shareText.textContent = card.text + " (Your trips: " + card.trips + " · Proven shortest: " + card.shortest + ")";
      } else {
        els.shareCard.style.display = "none";
      }
    }

    function onPassengerTap(id) {
      var res = RC.loadPassenger(session, id);
      if (res.ok) {
        renderRiver(RC.nameOf(id) + " is in the boat. Tap Sail when ready.");
      } else if (res.reason === "boat-full") {
        renderRiver("The boat already holds one passenger. Unload first, or sail.");
      } else if (res.reason === "not-on-boat-bank") {
        renderRiver("That passenger is not on the boat's bank.");
      } else {
        renderRiver("");
      }
    }

    function onLoadedTap() {
      var res = RC.unloadPassenger(session);
      if (res.ok) renderRiver("Passenger unloaded. No trip counted.");
    }

    function onSail() {
      var res = RC.sail(session);
      if (!res.ok) {
        if (res.reason === "unsafe") renderRiver(res.message + " Pick a different passenger.");
        return;
      }
      if (res.won) {
        var today = RC.utcDateString(new Date());
        if (session.mode === "daily") {
          RC.recordDailyWin(progress, session.key, session.trips, session.river.shortest);
        } else {
          RC.recordPracticeWin(progress, today);
        }
        RC.saveProgress(progress);
        renderRiver("Everyone is across! You took " + session.trips + " trips. The proven shortest is " + session.river.shortest + " trips.");
      } else {
        renderRiver("Across! Trip " + session.trips + " done.");
      }
    }

    function onHint() {
      var res = RC.getHint(session);
      if (res.ok) renderRiver("Hint: " + res.message);
      else if (res.reason === "no-hints-left") renderRiver("No hints left for this river.");
      else renderRiver("");
    }

    function startDaily() {
      var today = RC.utcDateString(new Date());
      var river = RC.dailyRiver(today);
      session = RC.newSession(river, "daily", today);
      var done = progress.daily[today];
      if (done && done.won) {
        // A finished day cannot be replayed as the daily: show it crossed.
        session.right = river.passengers.slice();
        session.left = [];
        session.boatSide = "right";
        session.trips = done.trips;
        session.won = true;
        renderRiver("You already crossed today's river in " + done.trips + " trips. The proven shortest is " + done.shortest + " trips.");
      } else {
        renderRiver("Tap a passenger to load the boat, then tap Sail.");
      }
      show(els.river);
    }

    function startPractice(count) {
      var seed = count + "-" + Date.now() + "-" + Math.floor(Math.random() * 1000000);
      var river = RC.practiceRiver(seed, count);
      session = RC.newSession(river, "practice", seed);
      renderRiver("Practice river. Tap a passenger to load the boat, then tap Sail.");
      show(els.river);
    }

    function renderMonth() {
      var now = new Date();
      var year = now.getUTCFullYear();
      var month = now.getUTCMonth();
      var monthName = now.toLocaleString("en-US", { month: "long", timeZone: "UTC" });
      els.monthTitle.textContent = monthName + " " + year;
      els.monthGrid.innerHTML = "";
      var days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      for (var d = 1; d <= days; d++) {
        var ds = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
        var mark = RC.monthMark(progress, ds);
        var cell = document.createElement("div");
        cell.className = "day-cell " + mark;
        cell.textContent = d + (mark === "crossed" ? " ✓" : mark === "practice-only" ? " P" : "");
        cell.title = ds + ": " + mark;
        els.monthGrid.appendChild(cell);
      }
    }

    function refreshHome() {
      var today = RC.utcDateString(new Date());
      els.todayLabel.textContent = "Today's river — " + today;
      els.alreadyNote.textContent = (progress.daily[today] && progress.daily[today].won)
        ? "You already crossed today's river. Come back tomorrow for a new one."
        : "";
    }

    els.playTodayBtn.addEventListener("click", startDaily);
    els.practice3Btn.addEventListener("click", function () { startPractice(3); });
    els.practice4Btn.addEventListener("click", function () { startPractice(4); });
    els.practice5Btn.addEventListener("click", function () { startPractice(5); });
    els.monthBtn.addEventListener("click", function () { renderMonth(); show(els.month); });
    els.sailBtn.addEventListener("click", onSail);
    els.hintBtn.addEventListener("click", onHint);
    els.riverBackBtn.addEventListener("click", function () { refreshHome(); show(els.home); });
    els.shareHomeBtn.addEventListener("click", function () { refreshHome(); show(els.home); });
    els.monthBackBtn.addEventListener("click", function () { refreshHome(); show(els.home); });
    els.copyShareBtn.addEventListener("click", function () {
      var card = session ? RC.shareCardData(session) : null;
      if (!card) return;
      function done() { els.resultLine.textContent = "Share text copied."; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(card.text).then(done, done);
      } else { done(); }
    });

    refreshHome();
    show(els.home);
  })();
}
