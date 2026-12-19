/*
 * Real or Render? Daily — version 0
 * Pure game logic + the 15 sample pairs. No display code in this file.
 * The pair data (subjects and tell lines) comes word-for-word from the plan:
 * ~/workspace/goals/daily-build-idea/files/idea-11-real-or-render-daily.md
 * Pictures are drawn in code in index.html; credits stay "sample — drawn in code".
 */
(function (global) {
  'use strict';

  var EPOCH_UTC = '2026-01-01'; // fixed epoch date for the day count (UTC)
  var PAIRS_PER_DAY = 5;

  var PAIRS = [
    { id: 1,  scene: 'cat',       subject: 'Cat on a windowsill',
      tell: 'Look at the whiskers: two of them bend through the window frame.',
      credits: 'sample — drawn in code' },
    { id: 2,  scene: 'coffee',    subject: 'Coffee cup on a cafe table',
      tell: 'Read the cup sleeve: the letters melt into shapes that spell nothing.',
      credits: 'sample — drawn in code' },
    { id: 3,  scene: 'bicycle',   subject: 'Bicycle leaning on a wall',
      tell: 'Count the spokes near the hub: two spokes join into one.',
      credits: 'sample — drawn in code' },
    { id: 4,  scene: 'oranges',   subject: 'Bowl of oranges',
      tell: 'Look at the shadows: the oranges cast shadows in two different directions.',
      credits: 'sample — drawn in code' },
    { id: 5,  scene: 'dog',       subject: 'Dog in a park',
      tell: 'Look at the paws: one paw has an extra toe pad floating beside it.',
      credits: 'sample — drawn in code' },
    { id: 6,  scene: 'lighthouse', subject: 'Lighthouse by the sea',
      tell: 'Look at the railing: the bars stop and restart at different heights.',
      credits: 'sample — drawn in code' },
    { id: 7,  scene: 'hands',     subject: 'Hands holding a phone',
      tell: 'Count the fingers on the lower hand: there are six.',
      credits: 'sample — drawn in code' },
    { id: 8,  scene: 'market',    subject: 'Street market stall',
      tell: 'Read the price sign: the numbers are letter-shaped scribbles.',
      credits: 'sample — drawn in code' },
    { id: 9,  scene: 'cabin',     subject: 'Snowy mountain cabin',
      tell: 'Look at the smoke: it rises, then bends sideways with no wind in the trees.',
      credits: 'sample — drawn in code' },
    { id: 10, scene: 'pancakes',  subject: 'Plate of pancakes',
      tell: 'Look at the fork: its handle passes through the plate edge.',
      credits: 'sample — drawn in code' },
    { id: 11, scene: 'parrot',    subject: 'Parrot on a branch',
      tell: 'Look at the feet: one foot grips a branch that is not there.',
      credits: 'sample — drawn in code' },
    { id: 12, scene: 'bus',       subject: 'Old red bus',
      tell: 'Read the route sign above the windshield: it is scribble, not a place name.',
      credits: 'sample — drawn in code' },
    { id: 13, scene: 'sunflowers', subject: 'Garden with sunflowers',
      tell: 'Look at the flower centres: two of them swirl like fingerprints.',
      credits: 'sample — drawn in code' },
    { id: 14, scene: 'kettle',    subject: 'Kitchen counter with a kettle',
      tell: 'Look at the kettle shadow: it falls toward the window light, not away from it.',
      credits: 'sample — drawn in code' },
    { id: 15, scene: 'fridge',    subject: "Child's drawing pinned to a fridge",
      tell: 'Look at the fridge magnets: two magnets melt into the door.',
      credits: 'sample — drawn in code' }
  ];

  /* ---------- dates (all UTC) ---------- */

  // 'YYYY-MM-DD' for a Date, in UTC.
  function utcDateString(date) {
    var d = date || new Date();
    var m = '' + (d.getUTCMonth() + 1);
    var day = '' + d.getUTCDate();
    if (m.length < 2) m = '0' + m;
    if (day.length < 2) day = '0' + day;
    return d.getUTCFullYear() + '-' + m + '-' + day;
  }

  // Whole days between the epoch date and the given 'YYYY-MM-DD' date (UTC).
  function dayIndexForDate(dateStr) {
    var a = Date.parse(EPOCH_UTC + 'T00:00:00Z');
    var b = Date.parse(dateStr + 'T00:00:00Z');
    return Math.round((b - a) / 86400000);
  }

  function addDays(dateStr, n) {
    var t = Date.parse(dateStr + 'T00:00:00Z') + n * 86400000;
    return utcDateString(new Date(t));
  }

  /* ---------- side mixing ----------
   * 30 patterns: every 5-bit pattern except all-left and all-right.
   * Pattern picked by dayIndex mod 30, so on ANY date the 5 AI sides
   * can never all be the same side. Bit i of the pattern is pair i's side
   * (0 = AI on the left, 1 = AI on the right). */
  var SIDE_PATTERNS = [];
  for (var p = 1; p < 31; p++) SIDE_PATTERNS.push(p);

  function aiSidesForDate(dateStr) {
    var idx = dayIndexForDate(dateStr);
    var pattern = SIDE_PATTERNS[((idx % 30) + 30) % 30];
    var sides = [];
    for (var i = 0; i < PAIRS_PER_DAY; i++) {
      sides.push(((pattern >> i) & 1) === 1 ? 'right' : 'left');
    }
    return sides;
  }

  /* ---------- the daily set ---------- */

  // 5 pairs for a date: start = dayIndex mod 15, take 5 in order, wrapping.
  function dailySet(dateStr) {
    var idx = dayIndexForDate(dateStr);
    var start = ((idx % PAIRS.length) + PAIRS.length) % PAIRS.length;
    var sides = aiSidesForDate(dateStr);
    var set = [];
    for (var i = 0; i < PAIRS_PER_DAY; i++) {
      var pair = PAIRS[(start + i) % PAIRS.length];
      set.push({ pair: pair, aiSide: sides[i], position: i + 1 });
    }
    return set;
  }

  /* ---------- game session (pure state, no storage, no display) ---------- */

  function newGame(dateStr) {
    return {
      date: dateStr,
      set: dailySet(dateStr),
      index: 0,          // which pair we are on (0-based)
      score: 0,
      answers: [],       // { pairId, pickedSide, correct }
      finished: false
    };
  }

  // Answer the current pair. pickedSide is 'left' or 'right'.
  // Returns { correct, state } — state is a new object; the old one is untouched.
  function answer(state, pickedSide) {
    if (state.finished) return { correct: null, state: state, refused: true };
    var current = state.set[state.index];
    var correct = pickedSide === current.aiSide;
    var next = {
      date: state.date,
      set: state.set,
      index: state.index + 1,
      score: state.score + (correct ? 1 : 0),
      answers: state.answers.concat([{
        pairId: current.pair.id, pickedSide: pickedSide, correct: correct
      }]),
      finished: false
    };
    if (next.index >= next.set.length) next.finished = true;
    return { correct: correct, state: next };
  }

  /* ---------- scores storage ----------
   * `storage` is anything with getItem/setItem (localStorage in the page,
   * a plain mock in tests). Scores are a JSON object: { 'YYYY-MM-DD': score }. */

  var SCORES_KEY = 'ror.scores.v0';
  var ADS_KEY = 'ror.adsRemoved.v0';

  function loadScores(storage) {
    try {
      var raw = storage.getItem(SCORES_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveScore(storage, dateStr, score) {
    var scores = loadScores(storage);
    scores[dateStr] = score;
    storage.setItem(SCORES_KEY, JSON.stringify(scores));
    return scores;
  }

  // Start play for a date: a finished day cannot be replayed for a new score.
  function startPlay(storage, dateStr) {
    var scores = loadScores(storage);
    if (Object.prototype.hasOwnProperty.call(scores, dateStr)) {
      return { mode: 'finished', score: scores[dateStr], date: dateStr };
    }
    return { mode: 'play', state: newGame(dateStr) };
  }

  // Finish a game: saves the score once and returns the saved scores object.
  function finishGame(storage, state) {
    if (!state.finished) return null;
    return saveScore(storage, state.date, state.score);
  }

  function loadAdsRemoved(storage) {
    try { return storage.getItem(ADS_KEY) === '1'; } catch (e) { return false; }
  }

  function saveAdsRemoved(storage) {
    storage.setItem(ADS_KEY, '1');
  }

  function shareText(score) {
    return "I scored " + score + "/5 on today's Real or Render? — can you spot all 5 fakes?";
  }

  var api = {
    EPOCH_UTC: EPOCH_UTC,
    PAIRS_PER_DAY: PAIRS_PER_DAY,
    PAIRS: PAIRS,
    utcDateString: utcDateString,
    dayIndexForDate: dayIndexForDate,
    addDays: addDays,
    aiSidesForDate: aiSidesForDate,
    dailySet: dailySet,
    newGame: newGame,
    answer: answer,
    loadScores: loadScores,
    saveScore: saveScore,
    startPlay: startPlay,
    finishGame: finishGame,
    loadAdsRemoved: loadAdsRemoved,
    saveAdsRemoved: saveAdsRemoved,
    shareText: shareText,
    SCORES_KEY: SCORES_KEY,
    ADS_KEY: ADS_KEY
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.RealOrRender = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
