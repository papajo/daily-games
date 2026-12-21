# Domino Chain Daily

A daily domino chain puzzle. One starter tile is already placed. You get a tray of domino tiles, each with a number of dots (pips) on each end, from 0 to 6. Build one long chain where touching ends must match, using every tile in the tray exactly once. One puzzle a day, then it ends. No timer, no opponent, no lives.

Every day is generated in code and proven solvable before it is shown: the generator first builds a finished chain in code, records that chain as the stored solution, then shuffles the remaining tiles into the tray. An automated test replays the stored chain for every generated day and proves every tile is used once and every touching pair matches, so no day can be impossible. Each number also has its own colour and shape mark, so the game is playable without reading dots alone.

## Required lines

Hook (3 seconds): Use every domino to build one perfect chain — touching ends must match.
Share text: I used all 10 dominoes in today's chain with no tile left over — can you finish yours? Play Domino Chain Daily.
The Itch: restlessness at the moment one tile is left in the tray and nothing seems to fit.
Core action: tap a domino, then tap the glowing chain end it fits in 2 taps.
Next step: the big button is Share your chain card and see tomorrow's chain.

## How to play

1. Open `index.html` in a phone browser (or any browser). It works fully offline — no installs, no network.
2. Tap **Play today's chain**. Everyone worldwide gets the same chain for the calendar day (picked by Coordinated Universal Time — UTC — date): 10 tiles in the tray plus 1 starter tile already placed, 11 tiles in total.
3. Tap a tile in the tray, then tap the left or right chain end (or the glowing end tile). The tile turns itself around if that is the way it fits, and the turn is shown with a "turned" badge. If it fits, it locks in with a plain match line, for example "4 meets 4."
4. If the tile does not fit that end, nothing moves and one plain line says why, for example "That end needs a 4."
5. Tap the most recently placed end tile, or the Undo button, to take a tile back into the tray — no penalty, as many times as you like, back to the starter tile. The starter tile cannot be undone.
6. You get 2 free hints per day. A hint searches from the current chain ends and the remaining tray for a tile that fits an end now and still lets the rest of the tray finish the chain, then names it, for example "Place the 4–6 tile on the right end." A hint never places the tile for you, and hints are never sold.
7. When the last tray tile is placed, the day ends: "Chain complete — all 10 tiles used." A big button offers your share card with the finished chain picture, the tile count, and the share text. The stored solution is never shown. A finished day cannot be replayed as the daily — opening it again shows the finished chain.
8. **Practice chains** (7, 10, or 13 tray tiles) can be played any time, with the same rules. The **month view** shows which days you chained and which were practice-only, saved on the device only.

Progress is saved on the device only (in the browser's local storage). No account, no sign-in, nothing is collected.

## Files

- `index.html` — the whole game on one page: home screen, chain screen, month view, share card.
- `game.js` — all game logic (chain generator, stored solution, placing and turning, undo, live hint search, daily picker, practice mode, month records, share card) plus the page wiring. The logic half has no page access and is importable by Node (the JavaScript runtime used for the tests).
- `tests/run-tests.mjs` — the automated tests.

## How to run the tests

```
node tests/run-tests.mjs
```

Expected result: `Domino Chain Daily tests: 18799 passed, 0 failed` (the count grows if more checks are added). The tests cover: the required lines word for word; 365 consecutive dates returning the same starter, tray, and stored solution in two runs; replaying the stored solution for every generated day and every practice size, proving every tray tile is used exactly once and every touching pair matches; placing rules including automatic turning and refusal with state unchanged and the exact refusal line; undo back to the starter, which cannot be undone; hints that fit an end now and keep the chain finishable, the third hint refused with state unchanged, and a hint after a win not spent; save and load round trips for the game and the month records, including the practice mark; the share card offered only after a win, carrying the tile count and share text, never containing the stored solution; and every screen element the script uses being present in the page.

## Money placeholders (version 1 only)

The home screen shows a labelled banner placeholder ("Ad placeholder — Google AdMob at store stage") and a "Remove ads — $4.99, coming later" placeholder button. No real advertisements (ads) and no real payments are wired up.

## Framework swap note

The plan named Phaser (a free JavaScript framework for two-dimensional games) for the web version, with a Capacitor wrap for the phone stores later. This v0 build is instead plain ("vanilla") JavaScript in a single page — `index.html` plus `game.js`, no framework, no build step, no external requests — so it runs offline by simply opening the file. All rules, numbers, generation order, and required lines follow the plan exactly. A Phaser and Capacitor version can still be made for the store stage without changing the game logic, which is kept separate from the page code for that reason.

## Known limits

- Tiles are drawn in code (dots, numbers, colour and shape marks); there is no artwork, animation, or sound.
- If you place tiles in an order that makes the chain impossible to finish, a hint cannot fix it: the hint button says so in plain words ("No hint can finish this chain from here — try undoing a tile.") and the hint is not spent. Undo is always available to recover.
- The share card is shown on screen only — there is no image export and no real share sheet yet, and the share text is the daily one even after a practice win.
- Practice chains are seeded from the clock, so a practice chain cannot be replayed or shared by code yet (the plan lists a make-a-chain mode as later work).
- Progress lives in one browser's local storage; clearing browser data clears the month view.
- The month view starts on the current month; previous and next month buttons are included.
- Nothing is published or pushed anywhere by this build; it is a sandbox v0.
