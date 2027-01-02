# Swap Picture Daily

One picture per day, the same worldwide, cut into 9 square tiles and shuffled. Tap two tiles to swap them. Put the picture back together and the day ends — no timer, no lives, no endless picture library.

## Required lines (word for word from the plan)

- Hook (3 seconds): Put today's chopped-up picture back together in the proven fewest swaps — the target is printed before you start.
- Home screen hook line: Put today's chopped-up picture back together in the fewest swaps.
- Share text: I rebuilt today's picture in the proven best swaps in Swap Picture Daily — one picture, then it ends. Can you match it?
- The Itch: irritation at the moment you see a picture you almost recognize, chopped up and out of place.
- Core action: tap a tile, then tap a second tile to swap them in 2 taps.
- Next step: the big button is Play a practice picture.

## How to open it

Open `index.html` in any browser. It works fully offline from this one folder — no server, no installs, no network calls. It loads only the local `game.js`.

## How to play

- Tap a tile to mark it, then tap a second tile to swap them: 2 taps, one swap.
- Tapping the marked tile again unmarks it and spends no swap.
- Each tile carries its home number in a corner, small and plain, so position is never only a guess from the artwork.
- The proven best is printed before you start. Tiles are shown slightly muted while you play; when every tile is home, the day ends, the board locks, and the picture shows whole in full color.
- 2 free hints. A hint names two tiles that are in the same cycle of the current shuffle, in this form: "Swap the tile in row R, column C with the tile in row R2, column C2." A hint is spent only when it names a real pair. After a win, a hint tap spends nothing and says "The day is finished."
- Undo is free and takes back exactly one swap. Restart starts the same puzzle over.
- After a win, a share card shows the finished picture only (so it does not spoil the shuffle for others), your swap count against the proven best, and a Share button that copies the share text. If you used more swaps than the proven best, the card shows both real numbers instead of the words "the proven best".
- Practice at 3 sizes: small 2 by 3 with 6 tiles, medium 3 by 3 with 9 tiles, large 4 by 4 with 16 tiles. Practice pictures are made the same proven way, seeded by size plus a practice counter.
- Month view shows the current calendar month with finished daily pictures marked, read from the browser's local storage. A finished day cannot be replayed as the daily — opening it shows the finished picture; practice stays open.
- Settings: a big-text toggle. The home screen carries a labeled advertising placeholder box and a test remove-ads button that only flips a saved flag. Nothing is charged.

## How the proven best works

The shuffle is a permutation: each position holds some tile, and a tile is home when it sits in its own position. Following "the tile in this position belongs over there" from any position traces a ring called a cycle (tiles already home are cycles of length 1).

- The fewest swaps that can sort a shuffle of N tiles is N minus the number of cycles. One swap can increase the number of cycles by at most one (a swap either merges two cycles into one or splits one cycle into two — the tests verify this directly on random boards), and the solved board has N cycles, so no shorter swap list can finish.
- Swapping two tiles from the same cycle always makes progress, so that count is reachable. The game stores a swap list built cycle by cycle that reaches it exactly, and prints the count up front as the proven best.
- The daily board (3 by 3) keeps its proven best between 4 and 6 swaps. If a generated shuffle falls outside that band, it is discarded and the next shuffle is generated from the next seed value. The picture and shuffle are seeded from the Coordinated Universal Time (UTC) calendar date, so the same date always gives the same picture and shuffle, worldwide.
- The 12 scenes (Lighthouse, Cat, Rocket, House, Tree, Boat, Sunflower, Fish, Mountain, Kite, Apple, Owl) are drawn in code as simple vector shapes — no photo files, no images from the web, no licensing.

## How to run the tests

```
node tests/run-tests.mjs
```

The tests cover: the required lines word for word, in the code and on the page; no external requests; at least 12 scenes; 365 dates of daily puzzles (same date = same picture and shuffle, proven best always 4 to 6, the stored solution replayed through the real tap rules putting every tile home in exactly the proven-best count); an independent brute-force shortest-swap search — a breadth-first search over every permutation, indexed by the factorial number system and written separately from the game's cycle method — confirming no shorter swap list finishes any daily board or any small or medium practice board; for the 16-tile large practice boards (too many permutations for a full search), a proof check that one swap changes the cycle count by exactly one, plus a check that the stored solution gains exactly one cycle per swap and finishes; practice boards at all 3 sizes passing the same replay checks; unmarking the marked tile spending no swap and leaving the state unchanged; hint rules (a hint names two tiles in the same cycle of the current board, and a hint after a win spends nothing); undo taking back exactly one swap; the win locking the board; share card rules, including both real numbers when the player goes over the proven best; save/load round trip identical, with tampered, garbage, empty, and wrong-shape saves refused; and every element id the script uses existing in the page.

Latest run: 4,498 passed, 0 failed.

## Known limits

- An in-progress game is not saved if the page closes mid-game. Only finished days, settings, and the practice counter are saved; reopening a finished day shows the finished board and its share card rather than a replayable puzzle.
- The month view shows the current calendar month only.
- Practice proven-best bands are a build choice where the plan fixed only the daily band (4 to 6): small 2 to 4, medium 4 to 6, large 8 to 13.
- Wording call: the plan's product requirements document writes the share text with an em dash while its feeder prompt writes the same line with a plain hyphen. This build uses the product requirements document (em dash) version everywhere.
- The advertising box is a labeled placeholder and the remove-ads button is a test that only flips a saved flag. Nothing is charged, and there are no accounts, no chat, and no leaderboards.

## Framework swap note

The plan names Phaser (a free JavaScript framework for 2-dimensional browser games) with a Capacitor wrap for the store stage. This v0 is instead a single-page vanilla JavaScript build that works fully offline with no installs and no external requests — the same swap used by the earlier daily games. Rules, numbers, bands, and required lines follow the plan exactly. The Phaser and Capacitor path stays open for the store stage.
