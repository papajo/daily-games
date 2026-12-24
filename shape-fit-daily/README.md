# Shape Fit Daily

One shape puzzle a day, the same for everyone worldwide. A picture outline — a cat, a boat, a house — is split into 5 labelled slots. Below it sit 5 flat pieces. Tap a piece, then tap its slot, and it snaps in. Fill every slot and the picture fills with colour. The day ends there. No timer, no lives, no endless levels.

## The plan's lines, word for word

- Hook (3 seconds): One picture a day — fit 5 shapes into today's outline and watch it come alive in colour.
- Share text: I finished today's picture in Shape Fit Daily.
- The Itch: restlessness at the moment a quiet break starts and your hands want one small, finishable job.
- Core action: tap a piece, then tap its slot to place it in 2 taps.
- Next step: the big button is Play Practice — one more outline, or close the app, your call.
- Wrong-slot refusal, in the game: That piece does not fit this slot.

## How to play

1. Tap **Play Today's Picture** on the home screen.
2. Tap a piece in the tray, then tap its slot. A piece only snaps into a slot of its own shape; a wrong slot is refused in plain words and nothing moves.
3. Tap a placed piece (or its filled slot) to send it back to the tray.
4. You get 2 free hints each day. A hint names one unplaced piece and its slot, taken from the proven solution from your current position. A hint never places a piece for you.
5. When the last slot fills, the picture fills with colour, the board locks, and the share card appears.
6. Practice at 3, 5, and 7 pieces, and a month view of finished days, are on the home screen. **Restart** returns every piece to the tray (hints already used stay used).

Each piece also carries a shape symbol (circle, triangle, square, star, moon, diamond, heart) and its slot shows the same symbol, so colour is never the only clue.

## How a day is built (solution-first, so a win always exists)

1. A seeded random generator is built from the Coordinated Universal Time (UTC) date string, so the same date always builds the same puzzle, for everyone.
2. The generator picks one outline from a small hand-checked bank in `game.js`. Each outline is a finished picture split into slot polygons that tile the picture exactly — they share full edges, never overlap, and leave no gap. The bank holds 5 outlines of 5 pieces for the daily game (Cat, House, Boat, Tree, Rocket), 2 outlines of 3 pieces, and 2 outlines of 7 pieces for practice.
3. The proven solution is the stored piece-to-slot pairing from that bank: each piece belongs in exactly one slot — its own shape.
4. The generator shuffles the tray order. That is all it changes; the solution is never shuffled.
5. An automated test replays the proven solution through the real tap rules and reaches the win on 365 generated dates.

## How to run it

1. Open `index.html` in a browser — it works fully offline, no server, no installs.
2. Run the tests: `node tests/run-tests.mjs`
3. That is all — there is no step 3.

## What the tests cover

- The plan's required lines appear word for word in the code and on the page.
- Every outline in the bank: slot count matches its size, symbols and colours are unique, every slot has real area, and no two slots overlap (checked by fine point sampling).
- Same date = same puzzle across 365 consecutive dates; the stored solution replayed through the real tap rules (tap piece, tap slot) wins on every one of those dates, and at every practice size (3, 5, 7 pieces).
- A wrong slot returns the refusal line and leaves the game state byte-identical.
- A placed piece returns to the tray, both by tapping the piece and by tapping its filled slot.
- Hint rules: a hint names an unplaced piece and its proven slot from the current position, never places a piece, the third hint is refused with nothing changed, and a hint after a win is refused and unspent.
- A win locks the board; the share card exists only after a win.
- Save/load round trips for both the game state and the finished-day records.
- Every element id the script uses exists in the page, and neither file makes any external request.

Latest run: 2,763 passed, 0 failed.

## Known limits

- The daily bank has 5 outlines, so the same picture comes back on later dates (with a different tray order). More outlines can be added to the bank in `game.js` later.
- The 7-piece practice outlines use two extra shape symbols (diamond and heart) beyond the five named in the plan, because 7 pieces need 7 different symbols.
- An in-progress daily game is not saved if the page is closed mid-game; only finished days are recorded (on the device only, in browser local storage).
- The month view shows the current calendar month only.
- The remove-ads button is a test placeholder — no real payments in version 1. The ad box is a labelled placeholder; Google AdMob comes only at the store stage.
- Pictures are drawn in code as flat polygons with printed labels and symbols, not artwork.

## Framework swap note

The plan named Phaser (a free JavaScript 2D game framework). This v0 is built instead in plain vanilla JavaScript with inline SVG (Scalable Vector Graphics) for the picture, on one static page — fully offline, no external requests, no installs. Rules, numbers, and required lines follow the plan exactly.
