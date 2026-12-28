"use strict";

/*
 * Word Steps Daily — pure logic + page wiring.
 * Pure logic is separable from the DOM code so Node can import and test it.
 * No network calls. Everything runs on the device.
 */

// ---------------------------------------------------------------------------
// Required lines (word for word from the plan)
// ---------------------------------------------------------------------------
const HOOK_LINE = "Turn COLD into WARM, one letter at a time, in the fewest steps.";
const SHARE_TEXT_EXAMPLE =
  "I turned COLD into WARM in 4 steps in Word Steps Daily — proven best is 4. Can you match it?";
const ITCH_LINE =
  "The Itch: stuck feeling at the moment a start word and an end word look impossible to connect.";
const CORE_ACTION_LINE = "Core action: tap the next word in 1 tap.";
const NEXT_STEP_LINE = "Next step: the big button is Play a Practice Ladder.";

// ---------------------------------------------------------------------------
// Built-in word lists — common plain English only, American English spelling.
// Every word the game shows comes from these lists, never from anywhere else.
// ---------------------------------------------------------------------------
const WORDS_3 = [
  "cat", "bat", "hat", "mat", "rat", "pat", "sat", "fat", "can", "man",
  "pan", "ran", "van", "fan", "tan", "ban", "car", "bar", "far", "jar",
  "tar", "war", "dog", "log", "fog", "cog", "bog", "hog", "jog", "sun",
  "run", "fun", "bun", "gun", "nun", "top", "hop", "pop", "mop", "cop",
  "bed", "red", "led", "fed", "wed", "big", "pig", "dig", "wig", "fig",
  "hot", "pot", "dot", "lot", "cot", "not", "cup", "pup", "ten", "pen",
  "hen", "men", "den", "sit", "hit", "bit", "pit", "box", "fox", "egg",
  "leg", "beg", "peg", "bus", "bug", "hug", "rug", "dug", "mug", "tub",
  "rub", "sub", "web", "net", "wet", "set", "pet", "let",
];

const WORDS_4 = [
  "cold", "cord", "card", "ward", "warm", "word", "work", "worm", "worn",
  "corn", "core", "care", "cart", "cast", "cost", "lost", "last", "fast",
  "fact", "face", "lace", "race", "rice", "nice", "dice", "mice", "cake",
  "lake", "make", "take", "bake", "wake", "sake", "sale", "same", "game",
  "name", "came", "dame", "tame", "time", "dime", "lime", "mime", "home",
  "come", "dome", "some", "bone", "cone", "done", "gone", "tone", "lone",
  "line", "pine", "dine", "fine", "mine", "nine", "wine", "wind", "wild",
  "mild", "mile", "milk", "silk", "fire", "hire", "wire", "tire", "fish",
  "dish", "wish", "wash", "cash", "dash", "lash", "rash", "hand", "land",
  "sand", "band", "wand", "want", "went", "west", "best", "rest", "test",
  "nest", "pest", "book", "cook", "look", "took", "hook", "door", "poor",
  "moor", "moon", "noon", "soon", "room", "boom", "zoom", "tree", "free",
  "flee", "flea", "plea", "play", "clay", "gray", "tray", "stay", "star",
  "scar", "spar", "bear", "dear", "fear", "gear", "hear", "near", "pear",
  "tear", "wear", "year", "boat", "coat", "goat", "moat", "road", "load",
  "toad", "rain", "pain", "gain", "main", "rail", "mail", "tail", "sail",
  "nail", "fail", "ball", "call", "fall", "hall", "mall", "tall", "wall",
  "bell", "cell", "fell", "heel", "sell", "tell", "well", "bill", "fill",
  "hill", "mill", "pill", "will", "gold", "hold", "fold", "sold", "told",
  "bold", "mold", "colt", "bolt", "volt", "help", "kelp", "yelp", "self",
];

const WORDS_5 = [
  "house", "mouse", "horse", "nurse", "purse", "curse", "curve", "serve",
  "nerve", "bread", "break", "bleak", "bleat", "blend", "blind", "blink",
  "blank", "black", "block", "clock", "click", "climb", "crane", "plane",
  "place", "plate", "slate", "state", "stale", "scale", "scare", "share",
  "shore", "short", "shirt", "light", "night", "right", "sight", "tight",
  "sound", "round", "bound", "found", "wound", "water", "later", "laser",
  "layer", "payer", "paver", "saver", "waver", "wafer", "safer", "apple",
  "apply", "ample", "angle", "ankle", "table", "cable", "fable", "maple",
  "stone", "atone", "alone", "clone", "close", "chose", "chase", "chasm",
  "plant", "slant", "grant", "grand", "brand", "bland", "gland", "glade",
  "grade", "grape", "graph", "grasp", "grass", "glass", "class", "crass",
  "brass", "train", "brain", "drain", "grain", "groan", "grown", "brown",
  "crown", "frown", "drown", "drawn", "prawn", "spawn", "heart", "heard",
  "beard", "beast", "feast", "least", "yeast", "beach", "teach", "reach",
  "peach", "leach", "coach", "roach", "poach",
];

const WORD_LISTS = {
  3: Array.from(new Set(WORDS_3.filter((w) => /^[a-z]{3}$/.test(w)))),
  4: Array.from(new Set(WORDS_4.filter((w) => /^[a-z]{4}$/.test(w)))),
  5: Array.from(new Set(WORDS_5.filter((w) => /^[a-z]{5}$/.test(w)))),
};

const HINTS_PER_GAME = 2;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seedStr) {
  let a = hashString(String(seedStr)) || 1;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function letterDiff(a, b) {
  if (a.length !== b.length) return Infinity;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six"];

// ---------------------------------------------------------------------------
// Word graph + breadth-first search (the proof)
// ---------------------------------------------------------------------------
const graphCache = {};

function buildGraph(length) {
  if (graphCache[length]) return graphCache[length];
  const words = WORD_LISTS[length];
  const adj = new Map();
  for (const w of words) adj.set(w, []);
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      if (letterDiff(words[i], words[j]) === 1) {
        adj.get(words[i]).push(words[j]);
        adj.get(words[j]).push(words[i]);
      }
    }
  }
  graphCache[length] = adj;
  return adj;
}

// Shortest path from start to end (fewest steps), or null. BFS tries the
// fewest steps first, so the first path found is a shortest path.
function shortestPath(start, end) {
  if (start === end) return [start];
  const adj = buildGraph(start.length);
  if (!adj.has(start) || !adj.has(end)) return null;
  const prev = new Map([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    for (const next of adj.get(cur)) {
      if (prev.has(next)) continue;
      prev.set(next, cur);
      if (next === end) {
        const path = [end];
        let p = cur;
        while (p !== null) {
          path.unshift(p);
          p = prev.get(p);
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

function bfsDistances(start) {
  const adj = buildGraph(start.length);
  const dist = new Map([[start, 0]]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    for (const next of adj.get(cur)) {
      if (!dist.has(next)) {
        dist.set(next, dist.get(cur) + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

// ---------------------------------------------------------------------------
// Puzzle picking — seeded, proven before it is ever shown
// ---------------------------------------------------------------------------
const BANDS = {
  daily: { length: 4, min: 3, max: 5 },
  practice: {
    3: { min: 2, max: 4 },
    4: { min: 3, max: 5 },
    5: { min: 3, max: 6 },
  },
};

function pickPuzzle(seedKey, length, minSteps, maxSteps) {
  const words = WORD_LISTS[length];
  const rng = makeRng(seedKey + "|" + length);
  // Seeded attempts first.
  for (let attempt = 0; attempt < 300; attempt++) {
    const start = words[Math.floor(rng() * words.length)];
    const dist = bfsDistances(start);
    const candidates = [];
    for (const [w, d] of dist) {
      if (d >= minSteps && d <= maxSteps) candidates.push(w);
    }
    if (!candidates.length) continue;
    const end = candidates[Math.floor(rng() * candidates.length)];
    const path = shortestPath(start, end);
    if (path && path.length - 1 >= minSteps && path.length - 1 <= maxSteps) {
      return {
        seedKey: String(seedKey),
        length,
        start,
        end,
        path,
        provenBest: path.length - 1,
      };
    }
  }
  // Deterministic fallback scan (should not be needed with these lists).
  for (const start of words) {
    const dist = bfsDistances(start);
    for (const [end, d] of dist) {
      if (d >= minSteps && d <= maxSteps) {
        const path = shortestPath(start, end);
        if (path) {
          return {
            seedKey: String(seedKey),
            length,
            start,
            end,
            path,
            provenBest: path.length - 1,
          };
        }
      }
    }
  }
  return null;
}

function dailyPuzzle(dateStr) {
  const band = BANDS.daily;
  return pickPuzzle("daily|" + dateStr, band.length, band.min, band.max);
}

function practicePuzzle(seedStr, length) {
  const band = BANDS.practice[length];
  return pickPuzzle("practice|" + seedStr + "|" + length, length, band.min, band.max);
}

// ---------------------------------------------------------------------------
// Game state
// ---------------------------------------------------------------------------
function createGame(puzzle) {
  return {
    seedKey: puzzle.seedKey,
    length: puzzle.length,
    start: puzzle.start,
    end: puzzle.end,
    path: puzzle.path.slice(),
    provenBest: puzzle.provenBest,
    ladder: [puzzle.start],
    steps: 0,
    hintsLeft: HINTS_PER_GAME,
    won: false,
    message: "",
  };
}

function currentWord(state) {
  return state.ladder[state.ladder.length - 1];
}

function isValidStep(state, word) {
  const list = WORD_LISTS[state.length];
  return (
    typeof word === "string" &&
    list.includes(word) &&
    letterDiff(currentWord(state), word) === 1
  );
}

function wrongReason(state, word) {
  const list = WORD_LISTS[state.length];
  if (!list.includes(word)) return "That word is not in the word list.";
  const d = letterDiff(currentWord(state), word);
  if (d === 0) return "That is the word you are already on.";
  const word2 = NUMBER_WORDS[d] || String(d);
  return "That changes " + word2 + (d === 1 ? " letter." : " letters.");
}

// The next word on the stored proven path from the current word.
function nextOnProvenPath(state) {
  const cur = currentWord(state);
  const idx = state.path.indexOf(cur);
  if (idx >= 0 && idx < state.path.length - 1) return state.path[idx + 1];
  // Not on the stored path (cannot happen through the choice buttons, but
  // stay honest): fall back to a fresh shortest path.
  const p = shortestPath(cur, state.end);
  return p && p.length > 1 ? p[1] : null;
}

// Build the 3 choices: the next word on the proven path + 2 decoys from the
// list that each differ from the current word by two or more letters, so
// there is exactly one valid next word. Order is seeded and stable.
function getChoices(state) {
  if (state.won) return [];
  const correct = nextOnProvenPath(state);
  const cur = currentWord(state);
  const rng = makeRng(
    state.seedKey + "|choices|" + state.steps + "|" + cur
  );
  const pool = WORD_LISTS[state.length].filter(
    (w) => w !== cur && w !== correct && w !== state.end && letterDiff(cur, w) >= 2
  );
  const decoys = [];
  while (decoys.length < 2 && pool.length) {
    const i = Math.floor(rng() * pool.length);
    decoys.push(pool.splice(i, 1)[0]);
  }
  const choices = [correct, ...decoys];
  // Seeded shuffle.
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices;
}

function tapChoice(state, word) {
  if (state.won) {
    state.message = "This ladder is already finished.";
    return state;
  }
  if (isValidStep(state, word)) {
    state.ladder.push(word);
    state.steps += 1;
    if (word === state.end) {
      state.won = true;
      state.message =
        "You did it! You turned " +
        state.start.toUpperCase() +
        " into " +
        state.end.toUpperCase() +
        " in " +
        state.steps +
        (state.steps === 1 ? " step" : " steps") +
        ". Proven best is " +
        state.provenBest +
        ".";
    } else {
      state.message = "Good step. " + word.toUpperCase() + " is on the ladder.";
    }
    return state;
  }
  // Wrong tap: ladder, steps and hints do not change — only the reason shows.
  state.message = wrongReason(state, word);
  return state;
}

function useHint(state) {
  if (state.won) {
    state.message = "This ladder is already finished — no hint needed.";
    return state;
  }
  if (state.hintsLeft <= 0) {
    state.message = "No hints left.";
    return state;
  }
  const next = nextOnProvenPath(state);
  if (!next) {
    state.message = "No hint can help from here.";
    return state;
  }
  state.hintsLeft -= 1;
  state.message = "Hint: try " + next.toUpperCase() + " next.";
  return state;
}

function restartGame(state) {
  const fresh = createGame({
    seedKey: state.seedKey,
    length: state.length,
    start: state.start,
    end: state.end,
    path: state.path,
    provenBest: state.provenBest,
  });
  Object.assign(state, fresh);
  state.message = "Back to the start word.";
  return state;
}

function shareCard(state) {
  if (!state.won) return null;
  const start = state.start.toUpperCase();
  const end = state.end.toUpperCase();
  return {
    start,
    end,
    steps: state.steps,
    provenBest: state.provenBest,
    text:
      "I turned " +
      start +
      " into " +
      end +
      " in " +
      state.steps +
      (state.steps === 1 ? " step" : " steps") +
      " in Word Steps Daily.",
  };
}

// ---------------------------------------------------------------------------
// Save / load (device only)
// ---------------------------------------------------------------------------
function serializeState(state) {
  return JSON.stringify({
    seedKey: state.seedKey,
    length: state.length,
    start: state.start,
    end: state.end,
    path: state.path,
    provenBest: state.provenBest,
    ladder: state.ladder,
    steps: state.steps,
    hintsLeft: state.hintsLeft,
    won: state.won,
  });
}

function deserializeState(json) {
  let data;
  try {
    data = JSON.parse(json);
  } catch (e) {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const list = WORD_LISTS[data.length];
  if (!list) return null;
  const wordsOk = (arr) =>
    Array.isArray(arr) && arr.every((w) => list.includes(w));
  if (!wordsOk(data.path) || !wordsOk(data.ladder)) return null;
  if (data.path[0] !== data.start || data.path[data.path.length - 1] !== data.end)
    return null;
  if (data.ladder[0] !== data.start) return null;
  if (data.provenBest !== data.path.length - 1) return null;
  const state = createGame(data);
  state.ladder = data.ladder.slice();
  state.steps = data.steps;
  state.hintsLeft = data.hintsLeft;
  state.won = data.won === true;
  state.message = "";
  return state;
}

function serializeRecords(records) {
  return JSON.stringify(records);
}

function parseRecords(json) {
  try {
    const data = JSON.parse(json);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

const api = {
  HOOK_LINE,
  SHARE_TEXT_EXAMPLE,
  ITCH_LINE,
  CORE_ACTION_LINE,
  NEXT_STEP_LINE,
  WORD_LISTS,
  HINTS_PER_GAME,
  BANDS,
  letterDiff,
  buildGraph,
  shortestPath,
  dailyPuzzle,
  practicePuzzle,
  pickPuzzle,
  createGame,
  currentWord,
  isValidStep,
  wrongReason,
  nextOnProvenPath,
  getChoices,
  tapChoice,
  useHint,
  restartGame,
  shareCard,
  serializeState,
  deserializeState,
  serializeRecords,
  parseRecords,
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = api;
}

// ---------------------------------------------------------------------------
// Page wiring (browser only)
// ---------------------------------------------------------------------------
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const STORE_KEY = "word-steps-daily-records-v1";

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function loadRecords() {
    try {
      return parseRecords(localStorage.getItem(STORE_KEY) || "[]");
    } catch (e) {
      return [];
    }
  }

  function saveRecord(rec) {
    const records = loadRecords().filter(
      (r) => !(r.date === rec.date && r.mode === rec.mode)
    );
    records.push(rec);
    try {
      localStorage.setItem(STORE_KEY, serializeRecords(records));
    } catch (e) {
      /* storage unavailable — the game still plays */
    }
  }

  let state = null;
  let mode = "daily";
  let recordDate = todayStr();

  function show(screenId) {
    for (const id of ["home-screen", "game-screen", "month-screen"]) {
      $(id).style.display = id === screenId ? "block" : "none";
    }
  }

  function renderGame() {
    $("game-title").textContent =
      mode === "daily" ? "Today's Ladder" : "Practice Ladder";
    $("start-word").textContent = state.start.toUpperCase();
    $("end-word").textContent = state.end.toUpperCase();
    $("best-line").textContent = "Proven best: " + state.provenBest + " steps";
    $("steps-line").textContent = "Steps taken: " + state.steps;
    $("hints-line").textContent = "Hints left: " + state.hintsLeft;
    $("ladder-view").innerHTML = "";
    state.ladder.forEach((w, i) => {
      const div = document.createElement("div");
      div.className = "ladder-word" + (i === state.ladder.length - 1 ? " current" : "");
      div.textContent = w.toUpperCase();
      $("ladder-view").appendChild(div);
    });
    $("choices").innerHTML = "";
    if (!state.won) {
      for (const choice of getChoices(state)) {
        const btn = document.createElement("button");
        btn.className = "choice-btn";
        btn.textContent = choice.toUpperCase();
        btn.addEventListener("click", () => {
          tapChoice(state, choice);
          if (state.won) {
            saveRecord({
              date: recordDate,
              mode,
              start: state.start,
              end: state.end,
              steps: state.steps,
              provenBest: state.provenBest,
            });
          }
          renderGame();
        });
        $("choices").appendChild(btn);
      }
    }
    $("result-line").textContent = state.message || "";
    const card = shareCard(state);
    if (card) {
      $("share-card").style.display = "block";
      $("share-text").textContent =
        card.text + " Proven best: " + card.provenBest + ".";
    } else {
      $("share-card").style.display = "none";
    }
  }

  function startDaily() {
    mode = "daily";
    recordDate = todayStr();
    state = createGame(dailyPuzzle(recordDate));
    show("game-screen");
    renderGame();
  }

  function startPractice(length) {
    mode = "practice";
    recordDate = todayStr();
    const seed = recordDate + "|" + Date.now();
    state = createGame(practicePuzzle(seed, length));
    show("game-screen");
    renderGame();
  }

  function renderMonth() {
    const now = new Date();
    const ym =
      now.getUTCFullYear() + "-" + String(now.getUTCMonth() + 1).padStart(2, "0");
    $("month-title").textContent = "Finished ladders — " + ym;
    const list = $("month-list");
    list.innerHTML = "";
    const records = loadRecords()
      .filter((r) => r.date && r.date.startsWith(ym))
      .sort((a, b) => (a.date < b.date ? -1 : 1));
    if (!records.length) {
      const li = document.createElement("li");
      li.textContent = "No finished ladders yet this month.";
      list.appendChild(li);
      return;
    }
    for (const r of records) {
      const li = document.createElement("li");
      li.textContent =
        r.date +
        ": " +
        String(r.start).toUpperCase() +
        " → " +
        String(r.end).toUpperCase() +
        " in " +
        r.steps +
        " steps (proven best " +
        r.provenBest +
        ")";
      list.appendChild(li);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("today-line").textContent = "Today: " + todayStr();
    $("play-daily").addEventListener("click", startDaily);
    document.querySelectorAll(".practice-btn").forEach((btn) => {
      btn.addEventListener("click", () =>
        startPractice(Number(btn.getAttribute("data-length")))
      );
    });
    $("month-btn").addEventListener("click", () => {
      renderMonth();
      show("month-screen");
    });
    $("month-back").addEventListener("click", () => show("home-screen"));
    $("game-home").addEventListener("click", () => show("home-screen"));
    $("hint-btn").addEventListener("click", () => {
      useHint(state);
      renderGame();
    });
    $("restart-btn").addEventListener("click", () => {
      restartGame(state);
      renderGame();
    });
    $("play-practice-big").addEventListener("click", () => {
      show("home-screen");
    });
  });
}
