/* Buddy Grove — Focus Together. Pure game logic.
 * No DOM, no direct storage access: storage is always passed in as an
 * object with getItem/setItem. Loads in Node (module.exports) and in the
 * browser as window.BuddyGrove. */
(function (root) {
  'use strict';

  /* ---------- exact texts from the plan ---------- */

  var HOOK_TEXT = 'Focus for 15 minutes with a friend and grow a tree neither of you wants to let down.';
  var PAUSED_TEXT = 'Paused as a sapling — grow it next time.';
  var PREMIUM_LABEL = 'Premium — $4.99 per month, coming later.';

  /* ---------- session lengths ---------- */

  var LENGTHS = [
    { id: 'm10', label: '10 minutes', ms: 10 * 60 * 1000, test: false },
    { id: 'm15', label: '15 minutes', ms: 15 * 60 * 1000, test: false },
    { id: 'm25', label: '25 minutes', ms: 25 * 60 * 1000, test: false },
    { id: 'test15s', label: 'Quick test — 15 seconds', ms: 15 * 1000, test: true }
  ];

  function lengthById(id) {
    for (var i = 0; i < LENGTHS.length; i++) if (LENGTHS[i].id === id) return LENGTHS[i];
    return null;
  }

  /* ---------- dates ---------- */

  // The day key is the UTC date, the same for everyone on the same day.
  function utcDateString(date) {
    var y = date.getUTCFullYear();
    var m = String(date.getUTCMonth() + 1).padStart(2, '0');
    var d = String(date.getUTCDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  /* ---------- growth (pure function of elapsed / length) ---------- */

  function growthFraction(elapsedMs, lengthMs) {
    if (lengthMs <= 0) return 1;
    var f = elapsedMs / lengthMs;
    if (f < 0) return 0;
    if (f > 1) return 1;
    return f;
  }

  /* ---------- the grove (saved history) ----------
   * Shape: { days: { 'YYYY-MM-DD': { trees: n, saplings: n } } } */

  function emptyGrove() {
    return { days: {} };
  }

  function cloneGrove(grove) {
    var out = { days: {} };
    Object.keys(grove.days || {}).forEach(function (d) {
      out.days[d] = { trees: grove.days[d].trees || 0, saplings: grove.days[d].saplings || 0 };
    });
    return out;
  }

  // kind is 'tree' or 'sapling'. Returns a new grove; the old one is untouched.
  function addResult(grove, dateStr, kind) {
    var out = cloneGrove(grove);
    if (!out.days[dateStr]) out.days[dateStr] = { trees: 0, saplings: 0 };
    if (kind === 'tree') out.days[dateStr].trees += 1;
    else if (kind === 'sapling') out.days[dateStr].saplings += 1;
    else throw new Error('unknown result kind: ' + kind);
    return out;
  }

  function totalTrees(grove) {
    var n = 0;
    Object.keys(grove.days || {}).forEach(function (d) { n += grove.days[d].trees || 0; });
    return n;
  }

  function treesOn(grove, dateStr) {
    var day = (grove.days || {})[dateStr];
    return day ? (day.trees || 0) : 0;
  }

  /* ---------- solo sessions ---------- */

  // finished=true -> one grown tree. finished=false -> one paused sapling.
  function recordSoloResult(grove, dateStr, finished) {
    return addResult(grove, dateStr, finished ? 'tree' : 'sapling');
  }

  /* ---------- pairing codes ----------
   * Exactly 6 uppercase letters. The alphabet leaves out O, I and L
   * (and digits are not used at all), so no character can be confused
   * with 0, 1 or another letter. */

  var CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // 23 letters: no I, no L, no O
  var CODE_LENGTH = 6;

  function generatePairingCode(rng) {
    var rand = rng || Math.random;
    var code = '';
    for (var i = 0; i < CODE_LENGTH; i++) {
      code += CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)];
    }
    return code;
  }

  function isValidCodeFormat(code) {
    if (typeof code !== 'string' || code.length !== CODE_LENGTH) return false;
    for (var i = 0; i < code.length; i++) {
      if (CODE_ALPHABET.indexOf(code[i]) === -1) return false;
    }
    return true;
  }

  /* ---------- buddy sessions (v0: same device demo) ----------
   * Session shape: { code, joined, readyA, readyB, status }
   * status: 'pairing' -> 'ready' (both ready) -> finished via
   * completeBuddySession / stopBuddySession, which record the result. */

  function createBuddySession(code) {
    return { code: code, joined: false, readyA: false, readyB: false, status: 'pairing' };
  }

  // A wrong code is refused and the session comes back unchanged.
  function joinBuddy(session, code) {
    var attempt = typeof code === 'string' ? code.trim().toUpperCase() : '';
    if (!session || attempt !== session.code) {
      return { ok: false, session: session };
    }
    var next = {
      code: session.code, joined: true,
      readyA: session.readyA, readyB: session.readyB, status: session.status
    };
    return { ok: true, session: next };
  }

  function buddyReady(session, who) {
    var next = {
      code: session.code, joined: session.joined,
      readyA: session.readyA, readyB: session.readyB, status: session.status
    };
    if (who === 'a') next.readyA = true;
    else if (who === 'b') next.readyB = true;
    if (next.readyA && next.readyB) next.status = 'ready';
    return next;
  }

  // Both finished -> one grown tree in the grove.
  function completeBuddySession(grove, dateStr) {
    return addResult(grove, dateStr, 'tree');
  }

  // Either player stopped -> one paused sapling in the grove.
  function stopBuddySession(grove, dateStr) {
    return addResult(grove, dateStr, 'sapling');
  }

  /* ---------- ordinals and share text ---------- */

  function ordinal(n) {
    var mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 13) return n + 'th';
    switch (n % 10) {
      case 1: return n + 'st';
      case 2: return n + 'nd';
      case 3: return n + 'rd';
      default: return n + 'th';
    }
  }

  function shareText(treeCount) {
    return 'We grew our ' + ordinal(treeCount) + ' tree together in Buddy Grove — 15 minutes, phones down, both showed up';
  }

  /* ---------- storage helpers (storage is passed in) ---------- */

  var GROVE_KEY = 'buddygrove.grove.v0';
  var SETTINGS_KEY = 'buddygrove.settings.v0';

  function saveGrove(storage, grove) {
    storage.setItem(GROVE_KEY, JSON.stringify(grove));
    return grove;
  }

  function loadGrove(storage) {
    try {
      var raw = storage.getItem(GROVE_KEY);
      if (!raw) return emptyGrove();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || typeof parsed.days !== 'object') return emptyGrove();
      return cloneGrove(parsed);
    } catch (e) {
      return emptyGrove();
    }
  }

  function saveSettings(storage, settings) {
    storage.setItem(SETTINGS_KEY, JSON.stringify({ bigText: !!settings.bigText }));
    return settings;
  }

  function loadSettings(storage) {
    try {
      var raw = storage.getItem(SETTINGS_KEY);
      if (!raw) return { bigText: false };
      var parsed = JSON.parse(raw);
      return { bigText: !!(parsed && parsed.bigText) };
    } catch (e) {
      return { bigText: false };
    }
  }

  /* ---------- export ---------- */

  var api = {
    HOOK_TEXT: HOOK_TEXT,
    PAUSED_TEXT: PAUSED_TEXT,
    PREMIUM_LABEL: PREMIUM_LABEL,
    LENGTHS: LENGTHS,
    lengthById: lengthById,
    utcDateString: utcDateString,
    growthFraction: growthFraction,
    emptyGrove: emptyGrove,
    addResult: addResult,
    totalTrees: totalTrees,
    treesOn: treesOn,
    recordSoloResult: recordSoloResult,
    CODE_ALPHABET: CODE_ALPHABET,
    CODE_LENGTH: CODE_LENGTH,
    generatePairingCode: generatePairingCode,
    isValidCodeFormat: isValidCodeFormat,
    createBuddySession: createBuddySession,
    joinBuddy: joinBuddy,
    buddyReady: buddyReady,
    completeBuddySession: completeBuddySession,
    stopBuddySession: stopBuddySession,
    ordinal: ordinal,
    shareText: shareText,
    GROVE_KEY: GROVE_KEY,
    SETTINGS_KEY: SETTINGS_KEY,
    saveGrove: saveGrove,
    loadGrove: loadGrove,
    saveSettings: saveSettings,
    loadSettings: loadSettings
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.BuddyGrove = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
