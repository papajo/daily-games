# Ring Stack Daily

A daily ring-stacking puzzle. Three pegs stand in a row. Rings of different sizes start scattered across the pegs in a legal pile — a bigger ring never sits on a smaller one. You move one top ring at a time to another peg, and a ring may never land on a smaller ring. Move the whole stack onto the gold peg, biggest at the bottom, smallest on top. One puzzle a day, then it ends. No timer.

Each day starts from a scattered legal position, generated in code and proven solvable before it is shown. The generator starts from the finished stack, makes a set number of random legal moves backwards, then runs a breadth-first search (a search that tries moves level by level and finds the fewest-move path) to prove the shortest way back. That fewest-move count is the proven best, printed up front, and it powers the free hints.

Required lines (word for word from the plan):
Hook (3 seconds): Rebuild today's scattered ring stack on the gold peg in the fewest moves — the best score is proven before you start.
Share text: I rebuilt today's ring stack in 13 moves — proven best was 12. Can you match it? Play Ring Stack Daily.
The Itch: restlessness at the moment the stack is almost rebuilt and one big ring is sitting on the wrong peg.
Core action: tap the top ring, then tap the peg it should land on in 2 taps.
Next step: the big button is Share your stack card and see tomorrow's stack.

## How to play

- Tap **Play today's stack**. The daily stack has 5 rings and is the same for every player worldwide, picked by the calendar date in Coordinated Universal Time (UTC). The proven best for the day (between 10 and 16 moves) is shown before you start.
- Tap the top ring of a peg, then tap the peg it should land on. If the ring would land on a smaller ring, nothing moves and one plain line says why, for example: "Ring 4 cannot sit on ring 2."
- **Undo** takes back the last move, free, as many times as you need.
- **Hint** (2 free per day, never sold) names the next move on a proven fewest-move path from where you are now, for example: "Move ring 2 to the middle peg." A hint never moves the ring for you.
- Rebuild the full stack on the gold peg to finish the day. A finished day cannot be replayed as the daily.
- Practice stacks (4, 5, or 6 rings) are playable any time, with their own proven best. Practice wins are marked as practice in the month view.
- After a win, the share card shows your move count next to the proven best — never the stored solution as a step list.

Progress is saved on the device only (browser local storage). No account, no sign-in, no data collected.

## How the proof works

Generation follows the plan's order: (a) start from the finished stack on the gold peg; (b) make a fixed count of random legal moves; (c) record the scattered position as the start; (d) run the breadth-first search from that start to the finished stack and record the path as the stored solution and its length as the proven best. A start that is already finished, or whose proven best is outside 10 to 16 moves for the daily, is discarded and regenerated with a new seed, never shown broken.

## Run it

Open `index.html` in any browser. It works fully offline — no installs, no network, no server.

## Run the tests

```
node tests/run-tests.mjs
```

The tests cover: 365 consecutive dates (deterministic daily stack; start legal and not finished; proven best between 10 and 16; the stored solution replayed through the real tap rules ends with the full stack on the gold peg in exactly the proven-best count); practice stacks at 4, 5, and 6 rings; moving rules (a move onto a smaller ring is refused with state unchanged and a line naming both ring sizes; tapping a ring that is not on top selects nothing and changes nothing); undo; hints (the hinted move lies on a fewest-move path; the third hint is refused; a hint after a win is not spent); save and load round trips; and the share card (only after a win, carrying your moves and the proven best, never the stored solution).

## Files

- `index.html` — the whole game on one page: home screen, stack screen, month view, help text, ad placeholder, remove-ads placeholder.
- `game.js` — all game logic. The pure logic (generator, breadth-first search, move and legality rules, undo, hints, storage) is separable from the page code and importable by Node for tests.
- `tests/run-tests.mjs` — the automated tests.

## Known limits

- Version 1 placeholders only: the home-screen ad banner is a labelled placeholder and the remove-ads button is disabled ("coming later"). No real ads or payments are wired.
- The month view shows the current calendar month only.
- An in-progress daily stack is not saved if you leave the page; only finished days and practice wins are recorded in the month view.
- Practice stacks accept a wider proven-best range (4 to 40 moves) than the daily's 10 to 16, because the plan only fixes the band for the daily.

## Framework swap note

The plan names Phaser (a free JavaScript framework for two-dimensional games) with a Capacitor wrap for the app stores. This v0 is instead a single-page vanilla JavaScript build: it works fully offline by opening the file, needs no installs and makes no external requests, and the same `index.html` / `game.js` can be wrapped with Capacitor at store stage. All rules, numbers, generation order, and required lines follow the plan exactly.
