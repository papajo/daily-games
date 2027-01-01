# Color Flood Daily

One color flood board a day, the same worldwide. You start with the patch in the top-left corner. Tap a color button and the patch floods into every touching square of that color. Make the whole board one color and the day ends — no timer, no lives, no endless levels. The fewest possible taps is worked out in code before the board is shown and printed up front as the proven best.

## Required lines (word for word from the plan)

- Hook (3 seconds): Flood the whole board in the fewest taps — the proven best is printed up front, so you know the target before you start.
- Share text: I flooded today's board in the proven best taps in Color Flood Daily — one board, then it ends. Can you match it?
- The Itch: restlessness at the moment you see a messy patchwork board and want it all one clean color.
- Core action: tap a color button to flood your patch in 1 tap.
- Next step: the big button is Play a practice board.
- Home hook line: "Flood the whole board in the fewest taps."
- Tapping the patch's current color shows exactly: "Pick a different color - your patch is already that color." and spends no tap.
- A hint says: "Next, tap COLOR." with the real color name in place of COLOR.

## How to play

1. Open `index.html` and tap Play Today's Board.
2. Your patch (outlined on the board) starts in the top-left corner. Tap one of the color buttons: the patch changes to that color and absorbs every connected square of that color.
3. Each square also prints a shape symbol — circle, triangle, square, diamond — so color is never the only clue.
4. You get 2 free hints and free undo (takes back exactly one tap). Restart puts the board back to its start.
5. When the whole board is one color, the day ends: the board locks, the finished day is saved, and a share card shows your tap count against the proven best. The card never shows the color sequence, so it cannot spoil the day for others. If you used more taps than the proven best, the card shows both real numbers instead of the words "the proven best".
6. Practice boards come in 3 sizes: small 5 by 5 with 3 colors, medium 6 by 6 with 4 colors, large 7 by 7 with 4 colors. The Month View marks finished daily boards. Settings has a big-text toggle. A finished day cannot be replayed as the daily; reopening it shows the finished board and its share card.

## How the proven best works

- The daily board (6 by 6, 4 colors) is generated from a seeded random picker keyed to the Coordinated Universal Time (UTC) date, so the same date always gives the same board.
- The patch is the connected region of squares sharing the top-left square's color. A tap recolors the whole patch; connected squares of the new color join the patch automatically.
- Before the board is shown, a breadth-first search (a search that tries every tap order, shortest first) finds the shortest color sequence that floods the whole board. That sequence is stored as the proven solution and its length is printed as the proven best.
- The daily proven best is kept between 6 and 10 taps: if a generated board's shortest solution falls outside that band, the board is discarded and the next seed value is tried.
- A hint does not reuse the stored solution: it runs a fresh search from the board as it stands now and names the first color of a shortest finishing sequence. A hint is spent only when it names a real next color; after a win it spends nothing and says the day is finished.

## How to run the tests

```
node tests/run-tests.mjs
```

The tests cover: the plan's required lines word for word in the code and on the page; no external requests; 365 consecutive dates (same date = same board; board is 6 by 6 with 4 colors; proven best always 6 to 10; the stored solution replayed through the real tap rules floods the board in exactly the proven-best count; and an independent search, written separately from the game's solver, confirms no shorter sequence floods the board); practice boards at all 3 sizes passing the same checks; the same-color tap line with state unchanged; hint rules, including a hint after a win spending nothing; the share card (absent before a win, exact share text at the proven best, both real numbers when over); undo taking back exactly one tap; the win locking the board; save/load round trip identical with tampered and garbage saves refused; and every element id the script uses existing in the page.

## Framework swap note

The plan named Phaser (a free JavaScript framework for two-dimensional browser games), with a Capacitor wrap at store stage. This version 0 is instead plain vanilla JavaScript on one static page (`index.html` + `game.js`), fully offline with no installs and no external requests — the same swap used by the earlier daily builds. Rules, numbers, bands, and required lines follow the plan exactly. The store-stage steps (Capacitor wrap, Google Play closed test, Apple review) are unchanged and still ahead.

## Known limits

- An in-progress board is not saved if the page closes mid-game; only finished days are recorded (the month view reads those from the browser's local storage).
- The month view shows the current calendar month only.
- The advertising box is a labeled placeholder and the remove-ads button is a test that only flips a saved flag. Nothing is charged, there are no accounts, and no data leaves the device.
- One wording note: the plan's product requirements document writes the share text with an em dash ("Daily — one board") while its feeder prompt writes the same line with a plain hyphen. This build uses the product requirements document version for the share text, and the feeder prompt's exact hyphen version for the same-color line, which only appears in that one place in the plan.
