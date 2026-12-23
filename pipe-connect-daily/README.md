# Pipe Connect Daily

One pipe puzzle a day, the same for everyone worldwide. A tap on the left, a dry flower on the right, and a grid of pipe pieces in between. Tap a piece to turn it 90 degrees. When the pipes join from tap to flower, water flows and the flower opens. The day ends there. No timer, no lives, no endless levels.

Hook (3 seconds): One pipe puzzle a day — turn the pipes, flow the water, open the flower.
Share text: I opened today's flower in Pipe Connect Daily in 14 turns. Can you do it in fewer?
The Itch: restlessness at the moment a quiet break starts and your hands want one small job to finish.
Core action: tap a pipe piece to turn it in 1 tap.
Next step: the big button is Play Practice — one more grid, or close the app, your call.

## How to run

1. Open `index.html` in a browser — double-click the file, or serve the folder with any static file server. It works fully offline; there is nothing to install.
2. Tap **Play Today's Puzzle**, or pick a practice size (4 by 4, 5 by 5, 6 by 6).
3. Run the tests any time with: `node tests/run-tests.mjs`

## How to play

- Tap a pipe piece: it turns 90 degrees clockwise and the turn count goes up by 1. Turning again is the undo — there is no separate undo button.
- After each turn, the game walks the pipe connections from the tap. Connected pieces light up blue. When the walk reaches the flower, the water flows, the flower opens, and the board locks.
- The proven fewest turns is printed up front, before you start.
- You get 2 free hints per puzzle. A hint names one piece from the proven solution — "turn this piece N more times" — read from where you are now. A hint asked for after a win, or when none are left, changes nothing and says so in plain words.
- **Restart** puts every piece back at its starting turn and restores the turn count and hints.
- After a win, a share card shows text only — your turns against the proven fewest, no puzzle picture, so no spoilers.
- The month view shows the days you finished. Finished days are saved in the browser's storage on this device only. No account, no server.

## How a day is built (solution-first, so a win always exists)

Every puzzle is generated in code in this exact order:

1. A seeded random generator is built from the Coordinated Universal Time (UTC) date string, so the same date always builds the same puzzle. The daily grid is 5 by 5.
2. One working pipe path is laid from the tap cell (left edge) to the flower cell (right edge) by a randomised search. Piece types are straight, bend, and tee (a three-way piece); path pieces are straights and bends. The correct turn (0, 1, 2, or 3 quarter-turns) is recorded for every path piece.
3. The remaining cells are filled with random pieces at random turns as decoration. Decoration pieces are never required for the win.
4. Each path piece is scrambled by a random non-zero number of quarter-turns. A straight piece turned by 2 has the same openings as its correct turn, so straights scramble by 1 or 3 only; bends by 1, 2, or 3. The stored proven solution is, for each path piece, how many taps return it to its correct turn.
5. Proven fewest turns = the sum of (4 − scramble) mod 4 over the path pieces. Version 1 turns one way only. The number is printed up front and comes from the code's own count, never typed in by hand.
6. Two generation guards: a puzzle that already starts in the won position, or whose stored solution replayed in path order wins before its very last tap (an early alternate route would lock the board and make the printed fewest wrong in play), is discarded and regenerated with a new seed.

An automated test replays the proven solution through the real tap rules and reaches the win — in exactly the proven fewest turns — on 365 generated dates.

## Files

- `index.html` — the whole game on one page: home screen, game screen, month view.
- `game.js` — all game logic. The pure logic (puzzle generation, connection walk, proven fewest, hints, storage) is separate from the page wiring and is exported so Node can test it.
- `tests/run-tests.mjs` — the automated tests (same date = same puzzle, solution replay on 365 dates, a hand-checked small case for the proven fewest, hint rules, win lock, save/load round trip, share card, page wiring).

## Framework swap note

The plan named Phaser (a free JavaScript framework for two-dimensional games). This version 1 is built instead in plain vanilla JavaScript with inline scalable vector graphics (SVG) for the pieces — one static web page, fully offline, no external requests, no installs, nothing to load from a content delivery network. Rules, numbers, and required lines follow the plan exactly; only the rendering tool changed.

## Known limits

- Version 1 turns pieces one way only (clockwise). The proven fewest is the plan's formula — the total taps that return every path piece to its correct turn. A player who finds a different working route through decoration pieces may finish in a different number of turns; the share card always reports the player's real turn count next to the proven fewest.
- The month view shows the current calendar month only.
- Finished days are stored per browser on one device; clearing browser storage clears the record.
- The remove-ads button is a test placeholder: it hides the ad placeholder box on this device and takes no payment. The ad box itself is a labelled placeholder — no real ads, no real payments in version 1.
- Sound for the water flow is a later idea from the plan, not in version 1.
- No human click-through has been done yet; the automated tests cover the logic, and a real phone test is the first hands-on check.
