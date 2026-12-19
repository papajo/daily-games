# Tiny Trains Daily — version 0

A calm train-routing puzzle. Trains roll out on their own, one at a time.
You tap track switches to send each train to the station that matches its
colour **and** its shape. A wrong station is not the end: the train loops
back to the start and you lose one star (you always keep at least 1 star).
Finish every train to win the map. No timer, no game-over.

This is daily build idea #9, built as a small playable test version.

## How to open and play

1. Put `index.html` and `game.js` in the same folder (they already are).
2. Open `index.html` in any phone or computer browser. No internet is
   needed after the page loads — there are no downloads, no accounts, and
   no server. Everything runs on the device.
3. Pick **Play today's daily map**, a **Practice** size, **a share code**
   from a friend, or the **simple maker**.
4. On the map: tap a numbered switch to flip which way the next train
   turns. The red tick on a switch shows the way it is set right now; the
   faint dashed line is the other way. You can flip switches at any time,
   even while a train is rolling.
5. Buttons: **Pause**, **Restart map**, and **Hint** (3 free hints per
   map — a hint rings the next switch to flip in orange, or tells you
   "You are set — let the train roll").

The daily map is the same for everyone in the world on the same day: its
seed comes from the date in Coordinated Universal Time (UTC). Finish it
and that day lights up gold on the route chart on the home screen. Your
finished days are saved in the browser's local storage on that device
only — nothing is sent anywhere.

## How it works, in plain words

- The track is a diagram drawn with SVG (Scalable Vector Graphics —
  pictures the browser draws from numbers, so there are no image files).
  Under the drawing, the track is a list of points joined by lines: one
  start point, plain points, switch points with exactly two ways out, and
  station points where a route ends.
- **Every map is guaranteed finishable.** Before a map is shown, the game
  tries every possible combination of switch settings (at most
  2 × 2 × 2 × 2 × 2 × 2 = 64 on the biggest maps) for each train, in
  order, and keeps the map only if a working combination exists for
  every train. That working combination is stored with the map as its
  plan, and hints are taken from a fresh check of the same kind.
- Three hand-checked track layouts ship with the game: easy (2 stations,
  2 switches), medium (3 stations, 4 switches), hard (4 stations,
  6 switches). In every layout, every switch setting sends a train to
  some station, and every station can be reached somehow.
- Stations and trains carry a colour **and** a shape (circle, square,
  triangle, star), so nobody has to rely on colour alone.
- A **share code** (starts with `TT1-`) carries a whole map as plain
  text: the layout, the station colours and shapes, and the train list.
  Typing a code in rebuilds that exact map — after checking the code is
  sound and the map can be finished. A damaged code gets a plain error
  message, never a crash.
- The **simple maker** lets you pick a layout size, tap stations to
  change their colour and shape, and choose how many trains run. The
  game checks the map can be finished, then shows its share code.

## Files

| File | What it is |
|---|---|
| `index.html` | The game page: screens, drawing, animation. Open this. |
| `game.js` | All the rules: layouts, map maker (generator), solver, share codes. Shared by the page and the tests. |
| `tests/run-tests.mjs` | Checks that run in Node (a JavaScript runner), no downloads needed. |

Run the tests with:

```
node tests/run-tests.mjs
```

They prove: 500 generated maps across all three sizes are all finished
by replaying their stored plans; the same date always makes the same
daily map; a share code round-trips back to the same map and bad codes
are rejected; and a wrong-station loop-back costs exactly one star.

## What is NOT in version 0

- **No app stores.** This is a web page, not an iPhone or Android app.
  Wrapping it for the stores (the plan names Capacitor, a tool that
  wraps a web app as a phone app) is a later step, and the store fees
  ($25 once for Google Play, $99 a year for Apple's developer programme)
  are not spent yet.
- **No real adverts and no real payments.** The home screen has a clearly
  labelled advert placeholder box, and its "Remove ads" button is a test
  button — it just hides the box on that device. No money moves.
- **The maker is simple on purpose:** fixed layouts only. You cannot
  draw your own track in this version.
- **No accounts, no log-in, no chat, no leaderboards, no timers.**
- Progress lives in one browser on one device. Clear the browser's site
  data and the route chart starts over.
- Not yet tested by clicking through in a real browser in the sandbox
  (no browser is installed there). The game rules are test-proven in
  Node; the page code passed a syntax check and an element-by-element
  cross-check against the markup. First real check: open it on a phone.
