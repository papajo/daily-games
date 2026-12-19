// Pocket Reef Idle — pure game logic (no display code in this file).
// Runs in the browser (window.PocketReef) and in Node for tests (module.exports).
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.PocketReef = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // GAME DATA — exactly from the plan (idea-10-pocket-reef-idle.md). Do not invent others.
  var FISH = [
    { id: 'guppy',     name: 'Guppy',     price: 15,    rate: 1,   color: '#f2a541', size: 0.8 },
    { id: 'clownfish', name: 'Clownfish', price: 60,    rate: 4,   color: '#f2762e', size: 0.9 },
    { id: 'blue-tang', name: 'Blue Tang', price: 250,   rate: 15,  color: '#3a6fd8', size: 1.0 },
    { id: 'angelfish', name: 'Angelfish', price: 900,   rate: 50,  color: '#e8e3a1', size: 1.1 },
    { id: 'seahorse',  name: 'Seahorse',  price: 3200,  rate: 170, color: '#d86fb0', size: 1.0 },
    { id: 'turtle',    name: 'Turtle',    price: 11000, rate: 550, color: '#5da85f', size: 1.5 }
  ];
  var CORAL = [
    { id: 'sea-fan',    name: 'Sea Fan',    price: 40,   rate: 2,   color: '#b07fd8' },
    { id: 'brain-coral', name: 'Brain Coral', price: 300, rate: 16,  color: '#d87f7f' },
    { id: 'anemone',    name: 'Anemone',    price: 1500, rate: 80,  color: '#7fd8b0' },
    { id: 'pearl-clam', name: 'Pearl Clam', price: 6000, rate: 300, color: '#d8d3c3' }
  ];
  var CATALOG = {};
  FISH.forEach(function (f) { CATALOG[f.id] = Object.assign({ kind: 'fish' }, f); });
  CORAL.forEach(function (c) { CATALOG[c.id] = Object.assign({ kind: 'coral' }, c); });

  var AWAY_CAP_MINUTES = 480; // 8 hours
  var START_SHELLS = 20;

  function createState(nowMs) {
    var owned = {};
    owned['guppy'] = 1;
    return {
      shells: START_SHELLS,        // float; display floors it, fraction is kept
      owned: owned,                // itemId -> count (every copy counts)
      lastSeen: nowMs,             // ms timestamp of last save/tick
      adsRemoved: false,
      lastAwayEarnings: 0          // shells from the most recent collected away period
    };
  }

  function totalRate(state) {
    var total = 0;
    Object.keys(state.owned).forEach(function (id) {
      var item = CATALOG[id];
      if (item) total += item.rate * state.owned[id];
    });
    return total;
  }

  // Earnings while the game is open: rate is shells per minute.
  function accrue(state, seconds) {
    state.shells += (totalRate(state) * seconds) / 60;
    return state.shells;
  }

  function minutesAway(lastSeenMs, nowMs) {
    var mins = Math.floor((nowMs - lastSeenMs) / 60000);
    return mins > 0 ? mins : 0;
  }

  // Exact away-earnings maths, shown to the player word for word.
  function awayEarnings(state, nowMs) {
    var mins = minutesAway(state.lastSeen, nowMs);
    var capped = Math.min(mins, AWAY_CAP_MINUTES);
    return {
      minutes: mins,
      cappedMinutes: capped,
      capHit: mins > AWAY_CAP_MINUTES,
      rate: totalRate(state),
      earnings: totalRate(state) * capped
    };
  }

  function canAfford(state, itemId) {
    var item = CATALOG[itemId];
    return !!item && state.shells >= item.price;
  }

  // Returns true on success. On failure nothing changes.
  function buy(state, itemId) {
    var item = CATALOG[itemId];
    if (!item) return false;
    if (state.shells < item.price) return false;
    state.shells -= item.price;
    state.owned[itemId] = (state.owned[itemId] || 0) + 1;
    return true;
  }

  function serialize(state) {
    return JSON.stringify({
      shells: state.shells,
      owned: state.owned,
      lastSeen: state.lastSeen,
      adsRemoved: state.adsRemoved,
      lastAwayEarnings: state.lastAwayEarnings
    });
  }

  function deserialize(json) {
    var raw = JSON.parse(json);
    var owned = {};
    Object.keys(raw.owned || {}).forEach(function (id) {
      if (CATALOG[id]) owned[id] = raw.owned[id];
    });
    return {
      shells: typeof raw.shells === 'number' ? raw.shells : START_SHELLS,
      owned: owned,
      lastSeen: typeof raw.lastSeen === 'number' ? raw.lastSeen : 0,
      adsRemoved: !!raw.adsRemoved,
      lastAwayEarnings: typeof raw.lastAwayEarnings === 'number' ? raw.lastAwayEarnings : 0
    };
  }

  return {
    FISH: FISH,
    CORAL: CORAL,
    CATALOG: CATALOG,
    AWAY_CAP_MINUTES: AWAY_CAP_MINUTES,
    START_SHELLS: START_SHELLS,
    createState: createState,
    totalRate: totalRate,
    accrue: accrue,
    minutesAway: minutesAway,
    awayEarnings: awayEarnings,
    canAfford: canAfford,
    buy: buy,
    serialize: serialize,
    deserialize: deserialize
  };
});
