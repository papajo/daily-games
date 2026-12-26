# Slide Out Daily

One sliding-block puzzle a day, the same for everyone worldwide. A red block sits trapped behind other blocks on a 6 by 6 board, with one exit gap on the right edge. Each other block slides only along its own length. Slide blocks out of the way, slide the red block out of the exit, and the day ends. No timer, no lives, no endless levels.

## Required lines (from the plan, word for word)

- Hook (3 seconds): Free the red block from today's jam in the fewest slides you can.
- Share text: I freed the red block in 14 slides — today's proven best in Slide Out Daily is 11. Beat that?
- The Itch: restlessness at the moment a quiet break starts and a tidy little jam is sitting there waiting to be untangled.
- Core action: slide a block in 2 taps.
- Next step: the big button is Play a Practice Jam.
- Blocked slide refusal: "That way is blocked."
- Share card line: "I freed the red block in Slide Out Daily." (shown with your slide count and the proven best)

## How to run it

1. Open `index.html` in any browser — it works fully offline, no installs, no server.
2. Tap **Play Today's Jam**.
3. Run the tests with `node tests/run-tests.mjs` (takes about two minutes; it proves a full year of daily puzzles).

## How to play

- Tap a block to pick it, then tap one of its two glowing end arrows to slide it one square. Keep tapping the same arrow to slide further — one slide can cover one or more squares and still counts as one slide.
- A block slides only along its own length and only into empty squares. If the way is blocked, nothing moves: "That way is blocked."
- Slide the red block right, out of the exit gap in its row, to finish the day. The board then locks.
- The **proven best** — the fewest slides any player could need — is printed up front, before you start.
- **Hint** (2 free per day) names the next slide on a shortest path from where you stand now. It never moves a block for you.
- **Undo** is free and takes back a whole slide at once. **Restart** returns the board to the starting layout (hints are not refilled).
- Practice jams come in three sizes: Easy, Daily Size, Hard. The month view shows your finished days, saved on the device only.

## How a day is built (proven in code, so a win always exists)

1. A seeded random generator is built from the Coordinated Universal Time (UTC) date string, so the same date always builds the same puzzle, for everyone.
2. The red block (2 squares long, lying flat) is placed in its row, then 7 to 9 other blocks (2 or 3 squares long, lying flat or standing tall) are placed on empty squares, each with its own colour and letter.
3. A breadth-first search (a search that tries every reachable board in order of slide count) runs from the starting board. The first time the red block can slide out of the exit, that slide list is the proven solution and its length is the proven best. Because the search works in order of slide count, the first solution found is a shortest one — no shorter solution exists.
4. The board is kept only if a solution exists and the proven best is between 8 and 20 slides. Otherwise the board is thrown away and another is built with the next seeded values.
5. Hints run the same search again from the board as it stands now, so a hint is always on a shortest path from the player's current position.

## Tests

`tests/run-tests.mjs` covers: the plan's required lines word for word in the code and on the home screen; every element id the script uses exists in the page; 365 consecutive daily dates — same date = same puzzle, proven best inside 8–20, no overlapping blocks, the search finds no solution shorter than the proven best, and the proven solution replays through the real tap rules (tap a block, tap an end arrow) to a win in exactly the proven-best slide count on every date; practice sizes proven the same way; a blocked slide and an edge slide are refused with the plan's line and leave the state byte-identical; a multi-square slide counts as one slide; hint rules (a hint lies on a shortest path from the current board, never moves a block, a third hint is refused, a hint after a win is refused and unspent); undo round trip; the win locks the board; the share card appears only after a win and never contains the solution; save/load round trips for both the game state and the finished-day records.

Latest run: 5,201 checks passed, 0 failed.

## Known limits

- Version 1 only: the advertisement box is a labelled placeholder and the remove-ads button is a test button — no real ads and no real payments. Google AdMob and the $4.99 remove-ads purchase arrive only at the store stage.
- An in-progress jam is not saved if the page is closed; only finished days are recorded (on the device, in browser storage).
- Practice jam sizes (block counts and proven-best bands for Easy and Hard) are set in the code; the plan fixes only the daily band of 8–20 slides and the three size names.
- After a win, the red block is drawn at the exit mouth on the result screen rather than half outside the board edge.

## Framework swap note

The plan names Phaser (a free JavaScript 2-dimensional game framework). This version 1 is built instead in plain vanilla JavaScript with one static page (`index.html` + `game.js`), fully offline with no external requests and no installs — the same swap the feeder prompt allows when Phaser causes trouble, taken up front to keep the build light. All rules, numbers, and required lines follow the plan exactly. A later store build can wrap this same page with Capacitor (a tool that wraps a web game into iPhone and Android apps).
