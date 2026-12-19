"use strict";
/*
 * Balance It Daily — game logic + page wiring.
 * Pure logic (generator, placing, check, hints, storage, share card) is kept
 * separate from the DOM code at the bottom so Node can import and test it.
 * No network calls. No external assets. Progress is saved on the device only.
 */

/* ---------------- Required lines (word for word from the plan) ---------------- */
var REQUIRED_LINES = {
  hook: "Balance the scale in a few taps and watch it settle level.",
  shareText: "It balanced! Left 14, right 14 in Balance It Daily.",
  itch: "uneasy tilt at the moment the scale tips and you are one weight away from level.",
  coreAction: "tap a weight, then tap the right pan to place it in 2 taps.",
  nextStep: "Share your balanced card and see tomorrow's scale."
};

var HINTS_PER_DAY = 2;
var ITEM_NAMES = ["melon", "pumpkin", "cheese wheel", "water jar", "stone", "kettle", "toolbox", "book stack"];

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

/* ---------------- Scale generation (plan's exact order) ----------------
 * (a) pick the target weight
 * (b) build the stored solution — tray weights that add up exactly to the target
 * (c) add up to 3 decoy weights that are not needed
 * The stored solution is then replayed through the checker; a scale that
 * fails is regenerated with a new seed, never shown broken.
 */
function buildScale(rng, targetMin, targetMax) {
  // (a) target
  var target = randInt(rng, targetMin, targetMax);
  // (b) stored solution: split the target into 3–5 positive weights
  var count = randInt(rng, 3, 5);
  if (count > target) count = target;
  var parts = [];
  var i;
  for (i = 0; i < count; i++) parts.push(1);
  var rest = target - count;
  while (rest > 0) {
    parts[randInt(rng, 0, count - 1)]++;
    rest--;
  }
  parts = shuffle(rng, parts);
  // (c) decoys: up to 3, keeping the tray at 5–8 weights total
  var minDecoys = Math.max(0, 5 - count);
  var maxDecoys = Math.min(3, 8 - count);
  var decoyCount = randInt(rng, minDecoys, maxDecoys);
  var entries = parts.map(function (v) { return { value: v, solution: true }; });
  for (i = 0; i < decoyCount; i++) {
    entries.push({ value: randInt(rng, 1, target), solution: false });
  }
  entries = shuffle(rng, entries);
  var tray = entries.map(function (e) { return e.value; });
  var solution = [];
  entries.forEach(function (e, idx) { if (e.solution) solution.push(idx); });
  var item = ITEM_NAMES[randInt(rng, 0, ITEM_NAMES.length - 1)];
  return { target: target, item: item, tray: tray, solution: solution };
}

function solutionSum(scale) {
  return scale.solution.reduce(function (sum, idx) { return sum + scale.tray[idx]; }, 0);
}

function generateScaleWithSeed(seedText, targetMin, targetMax) {
  for (var attempt = 0; attempt < 100; attempt++) {
    var rng = mulberry32(hashString(seedText + "#" + attempt));
    var scale = buildScale(rng, targetMin, targetMax);
    if (solutionSum(scale) === scale.target &&
        scale.tray.length >= 5 && scale.tray.length <= 8 &&
        scale.tray.length - scale.solution.length <= 3) {
      scale.seed = seedText + "#" + attempt;
      return scale;
    }
  }
  throw new Error("Could not generate a proven scale for seed " + seedText);
}

/* Daily scale: picked by calendar date in Coordinated Universal Time (UTC),
 * the same for every player worldwide. */
function utcDateString(date) {
  var d = date || new Date();
  return d.toISOString().slice(0, 10);
}

function generateDailyScale(dateStr) {
  var scale = generateScaleWithSeed("daily:" + dateStr, 10, 30);
  scale.date = dateStr;
  scale.practice = false;
  return scale;
}

var PRACTICE_RANGES = {
  small: { min: 6, max: 12 },
  medium: { min: 13, max: 24 },
  large: { min: 25, max: 40 }
};

function generatePracticeScale(size, seedText) {
  var range = PRACTICE_RANGES[size];
  if (!range) throw new Error("Unknown practice size: " + size);
  var scale = generateScaleWithSeed("practice:" + size + ":" + seedText, range.min, range.max);
  scale.practice = true;
  scale.size = size;
  return scale;
}

/* ---------------- Play state: placing, totals, check, hints ---------------- */
function createPlayState(scale) {
  return { placed: [], hintsUsed: 0, won: false, checks: 0, lastMessage: "" };
}

function rightTotal(scale, state) {
  return state.placed.reduce(function (sum, idx) { return sum + scale.tray[idx]; }, 0);
}

function placeWeight(scale, state, trayIndex) {
  if (state.won) return { ok: false, reason: "finished" };
  if (trayIndex < 0 || trayIndex >= scale.tray.length) return { ok: false, reason: "no-such-weight" };
  if (state.placed.indexOf(trayIndex) !== -1) return { ok: false, reason: "already-placed" };
  state.placed.push(trayIndex);
  return { ok: true };
}

function removeWeight(scale, state, trayIndex) {
  var at = state.placed.indexOf(trayIndex);
  if (at === -1) return { ok: false, reason: "not-placed" };
  state.placed.splice(at, 1);
  return { ok: true };
}

function differenceLine(scale, state) {
  var diff = scale.target - rightTotal(scale, state);
  if (diff === 0) return "Level — the two sides match.";
  if (diff > 0) return "Right side is " + diff + " light.";
  return "Right side is " + (-diff) + " heavy.";
}

function checkBalance(scale, state) {
  var total = rightTotal(scale, state);
  var diff = scale.target - total;
  state.checks++;
  if (diff === 0) {
    state.won = true;
    state.lastMessage = "It balanced! Left " + scale.target + ", right " + total + ".";
    return { won: true, message: state.lastMessage };
  }
  state.lastMessage = diff > 0
    ? "Right side is " + diff + " light."
    : "Right side is " + (-diff) + " heavy.";
  return { won: false, message: state.lastMessage };
}

function useHint(scale, state) {
  if (state.hintsUsed >= HINTS_PER_DAY) {
    return { ok: false, spent: false, message: "No hints left today." };
  }
  var missing = scale.solution.filter(function (idx) { return state.placed.indexOf(idx) === -1; });
  if (missing.length === 0) {
    return { ok: false, spent: false, message: "Every weight from the solution is already on the right pan." };
  }
  state.hintsUsed++;
  return { ok: true, spent: true, message: "Try the " + scale.tray[missing[0]] + " weight." };
}

/* ---------------- Progress storage (device only) ----------------
 * progress = {
 *   daily:    { "YYYY-MM-DD": { won: true, left: n, right: n } },
 *   practice: { "YYYY-MM-DD": { wins: n } }
 * }
 */
function emptyProgress() { return { daily: {}, practice: {} }; }

function recordDailyWin(progress, dateStr, scale, state) {
  progress.daily[dateStr] = { won: true, left: scale.target, right: rightTotal(scale, state) };
  return progress;
}

function recordPracticeWin(progress, dateStr) {
  if (!progress.practice[dateStr]) progress.practice[dateStr] = { wins: 0 };
  progress.practice[dateStr].wins++;
  return progress;
}

function dayMark(progress, dateStr) {
  if (progress.daily[dateStr] && progress.daily[dateStr].won) return "balanced";
  if (progress.practice[dateStr] && progress.practice[dateStr].wins > 0) return "practice-only";
  return "not-yet";
}

function serializeProgress(progress) { return JSON.stringify(progress); }

function deserializeProgress(json) {
  if (!json) return emptyProgress();
  var parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== "object") return emptyProgress();
  if (!parsed.daily) parsed.daily = {};
  if (!parsed.practice) parsed.practice = {};
  return parsed;
}

/* ---------------- Share card ----------------
 * Offered only after a balance. Shows both totals and the share text.
 * Never contains the stored solution.
 */
function buildShareCard(scale, state) {
  if (!state.won) return null;
  var right = rightTotal(scale, state);
  return {
    title: "Balance It Daily",
    leftTotal: scale.target,
    rightTotal: right,
    item: scale.item,
    shareText: "It balanced! Left " + scale.target + ", right " + right + " in Balance It Daily."
  };
}

/* ---------------- Exports for Node tests ---------------- */
var BalanceIt = {
  REQUIRED_LINES: REQUIRED_LINES,
  HINTS_PER_DAY: HINTS_PER_DAY,
  PRACTICE_RANGES: PRACTICE_RANGES,
  hashString: hashString,
  mulberry32: mulberry32,
  generateDailyScale: generateDailyScale,
  generatePracticeScale: generatePracticeScale,
  solutionSum: solutionSum,
  utcDateString: utcDateString,
  createPlayState: createPlayState,
  rightTotal: rightTotal,
  placeWeight: placeWeight,
  removeWeight: removeWeight,
  differenceLine: differenceLine,
  checkBalance: checkBalance,
  useHint: useHint,
  emptyProgress: emptyProgress,
  recordDailyWin: recordDailyWin,
  recordPracticeWin: recordPracticeWin,
  dayMark: dayMark,
  serializeProgress: serializeProgress,
  deserializeProgress: deserializeProgress,
  buildShareCard: buildShareCard
};
if (typeof module !== "undefined" && module.exports) module.exports = BalanceIt;
if (typeof globalThis !== "undefined") globalThis.BalanceIt = BalanceIt;

/* ================= Page wiring (browser only) ================= */
if (typeof document !== "undefined" && document.getElementById("home-screen")) {
  (function () {
    var STORAGE_KEY = "balance-it-daily-progress-v1";
    var progress;
    try {
      progress = BalanceIt.deserializeProgress(window.localStorage.getItem(STORAGE_KEY));
    } catch (e) {
      progress = BalanceIt.emptyProgress();
    }
    function saveProgress() {
      try { window.localStorage.setItem(STORAGE_KEY, BalanceIt.serializeProgress(progress)); } catch (e) { /* storage unavailable */ }
    }

    var els = {
      home: document.getElementById("home-screen"),
      scale: document.getElementById("scale-screen"),
      month: document.getElementById("month-screen"),
      todayLabel: document.getElementById("today-label"),
      alreadyNote: document.getElementById("already-note"),
      itemLabel: document.getElementById("item-label"),
      leftTotal: document.getElementById("left-total"),
      rightTotalEl: document.getElementById("right-total"),
      diffLine: document.getElementById("diff-line"),
      beam: document.getElementById("beam"),
      leftPanItems: document.getElementById("left-pan-items"),
      rightPanItems: document.getElementById("right-pan-items"),
      tray: document.getElementById("tray"),
      resultLine: document.getElementById("result-line"),
      hintBtn: document.getElementById("hint-btn"),
      shareCard: document.getElementById("share-card"),
      shareText: document.getElementById("share-text"),
      monthGrid: document.getElementById("month-grid"),
      monthTitle: document.getElementById("month-title"),
      scaleTitle: document.getElementById("scale-title")
    };

    var current = null;   // current scale
    var state = null;     // current play state
    var selected = -1;    // tray index selected, waiting for a pan tap
    var practiceCounter = 0;

    function show(screen) {
      [els.home, els.scale, els.month].forEach(function (s) { s.style.display = "none"; });
      screen.style.display = "block";
    }

    function renderScale() {
      els.scaleTitle.textContent = current.practice
        ? "Practice scale — " + current.size
        : "Today's scale — " + current.date;
      els.itemLabel.textContent = "On the left pan: one " + current.item + ", weight " + current.target + ".";
      els.leftTotal.textContent = String(current.target);
      var right = BalanceIt.rightTotal(current, state);
      els.rightTotalEl.textContent = String(right);
      els.diffLine.textContent = state.won ? "Level — the scale settled." : BalanceIt.differenceLine(current, state);
      var diff = current.target - right;
      var tilt = Math.max(-12, Math.min(12, diff * 1.2));
      els.beam.style.transform = "rotate(" + (state.won ? 0 : tilt) + "deg)";
      els.leftPanItems.textContent = current.item + " · " + current.target;
      els.rightPanItems.innerHTML = "";
      state.placed.forEach(function (idx) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "weight placed-weight";
        b.textContent = String(current.tray[idx]);
        b.setAttribute("aria-label", "Return the " + current.tray[idx] + " weight to the tray");
        b.addEventListener("click", function () {
          BalanceIt.removeWeight(current, state, idx);
          selected = -1;
          renderScale();
        });
        els.rightPanItems.appendChild(b);
      });
      els.tray.innerHTML = "";
      current.tray.forEach(function (value, idx) {
        if (state.placed.indexOf(idx) !== -1) return;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "weight" + (selected === idx ? " selected" : "");
        b.textContent = String(value);
        b.setAttribute("aria-label", "Pick up the " + value + " weight");
        b.addEventListener("click", function () {
          selected = (selected === idx) ? -1 : idx;
          renderScale();
        });
        els.tray.appendChild(b);
      });
      els.hintBtn.textContent = "Hint — " + (BalanceIt.HINTS_PER_DAY - state.hintsUsed) + " left";
      els.hintBtn.disabled = state.hintsUsed >= BalanceIt.HINTS_PER_DAY || state.won;
      if (state.won) {
        var card = BalanceIt.buildShareCard(current, state);
        els.shareText.textContent = card.shareText;
        els.shareCard.style.display = "block";
      } else {
        els.shareCard.style.display = "none";
      }
    }

    function openScale(scale) {
      current = scale;
      state = BalanceIt.createPlayState(scale);
      selected = -1;
      els.resultLine.textContent = "";
      show(els.scale);
      renderScale();
    }

    document.getElementById("play-today-btn").addEventListener("click", function () {
      var today = BalanceIt.utcDateString(new Date());
      var scale = BalanceIt.generateDailyScale(today);
      openScale(scale);
      if (progress.daily[today] && progress.daily[today].won) {
        // Replay the stored solution onto the pan so the finished day shows settled.
        scale.solution.forEach(function (idx) { BalanceIt.placeWeight(scale, state, idx); });
        BalanceIt.checkBalance(scale, state);
        els.resultLine.textContent = "You already balanced today's scale. Here it is, settled.";
        renderScale();
      }
    });

    ["small", "medium", "large"].forEach(function (size) {
      document.getElementById("practice-" + size + "-btn").addEventListener("click", function () {
        practiceCounter++;
        var seed = BalanceIt.utcDateString(new Date()) + ":" + practiceCounter + ":" + Date.now();
        openScale(BalanceIt.generatePracticeScale(size, seed));
      });
    });

    document.getElementById("right-pan").addEventListener("click", function () {
      if (selected === -1 || !current) return;
      BalanceIt.placeWeight(current, state, selected);
      selected = -1;
      renderScale();
    });

    document.getElementById("check-btn").addEventListener("click", function () {
      if (!current || state.won) return;
      var res = BalanceIt.checkBalance(current, state);
      els.resultLine.textContent = res.message;
      if (res.won) {
        var today = BalanceIt.utcDateString(new Date());
        if (current.practice) {
          BalanceIt.recordPracticeWin(progress, today);
        } else {
          BalanceIt.recordDailyWin(progress, current.date, current, state);
        }
        saveProgress();
      }
      renderScale();
    });

    els.hintBtn.addEventListener("click", function () {
      if (!current) return;
      var res = BalanceIt.useHint(current, state);
      els.resultLine.textContent = res.message;
      renderScale();
    });

    document.getElementById("back-home-btn").addEventListener("click", function () { show(els.home); refreshHome(); });
    document.getElementById("share-back-btn").addEventListener("click", function () { show(els.home); refreshHome(); });
    document.getElementById("month-back-btn").addEventListener("click", function () { show(els.home); refreshHome(); });

    document.getElementById("month-btn").addEventListener("click", function () {
      renderMonth();
      show(els.month);
    });

    document.getElementById("copy-share-btn").addEventListener("click", function () {
      var text = els.shareText.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          els.resultLine.textContent = "Share text copied.";
        }, function () { /* clipboard unavailable */ });
      }
    });

    function renderMonth() {
      var now = new Date();
      var year = now.getUTCFullYear();
      var month = now.getUTCMonth();
      var first = new Date(Date.UTC(year, month, 1));
      els.monthTitle.textContent = first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
      var daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      els.monthGrid.innerHTML = "";
      for (var d = 1; d <= daysInMonth; d++) {
        var ds = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
        var mark = BalanceIt.dayMark(progress, ds);
        var cell = document.createElement("div");
        cell.className = "day-cell " + mark;
        cell.textContent = d + (mark === "balanced" ? " ✓" : mark === "practice-only" ? " P" : "");
        cell.title = ds + ": " + mark;
        els.monthGrid.appendChild(cell);
      }
    }

    function refreshHome() {
      var today = BalanceIt.utcDateString(new Date());
      els.todayLabel.textContent = "Today's scale — " + today;
      els.alreadyNote.textContent = (progress.daily[today] && progress.daily[today].won)
        ? "You already balanced today's scale. It is waiting for you, settled."
        : "";
    }

    refreshHome();
    show(els.home);
  })();
}
