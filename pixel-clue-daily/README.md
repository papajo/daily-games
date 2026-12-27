# Pixel Clue Daily

One small picture-cross puzzle a day, the same for everyone worldwide. A blank 7 by 7 grid hides a simple pixel picture. Number clues on each row and column say how many filled squares run together in that line. Fill squares from the clues alone, the picture appears in colour, and the day ends. No timer, no lives, no endless pack.

## Required lines (word for word from the plan)

Hook (3 seconds): Reveal today's hidden pixel picture from number clues alone.
Share text: I revealed today's hidden pixel picture in Pixel Clue Daily — 7 by 7, no guessing needed. Can you?
The Itch: curiosity at the moment the morning coffee lands and a blank grid is hiding a picture.
Core action: fill a square in 1 tap.
Next step: the big button is Play a Practice Picture.

## How to play

- Tap a square to fill it. Tap a filled square to mark it known-empty. Tap a marked square to clear it.
- The day is won when every filled square matches the hidden picture and no wrong square is filled. The grid then locks and the picture shows in colour.
- 2 free hints per day. A hint names one square that is filled in the stored solution and still blank, from a row or column you have started. A hint never fills a square for you.
- Restart clears the grid back to blank, free, any time.
- Practice pictures at 5 by 5, 7 by 7, and 9 by 9, and a month view of your finished pictures in colour.
- Wrong fills are never punished. No timer, no lives, no fail state, no random rewards, no streak loss.
- Finished days are saved on the device only (browser local storage). No account, no server, no data leaves the device.

## How the unique-solution proof works

1. Each day's picture is drawn first, from a hand-checked bank of 12 pictures (heart, cat face, boat, house, tree, star, fish, rocket, apple, key, umbrella, flower), each stored as 7 rows of 7 characters.
2. The row and column clues are counted from that stored picture in code — never typed in by hand.
3. A solver then proves the puzzle before it can be used: it generates every row pattern that fits the row clues, combines rows, and keeps only the combinations that also fit the column clues. A picture is used only if exactly one solution exists and that solution is the stored picture. The daily pick is seeded by the Coordinated Universal Time (UTC) date, so the same date always gives the same puzzle, and every daily puzzle is guess-free by proof, not by promise.
4. Practice pictures are built the same way and must pass the same solver check at their size.

Three first-draft pictures (cat face, star, key) failed the unique-solution check — their clues allowed more than one solution — so their pixel layouts were redrawn fuller until each passed. The final bank is 12 of 12 passing, and the test suite re-proves every picture on every run.

## Run it

1. Open `index.html` in any browser. That is all — it works fully offline.
2. (Optional, for the tests) You need Node.js installed.
3. Run the tests: `node tests/run-tests.mjs`

## Files

- `index.html` — the whole game on one page: home screen (hook line, Play Today's Picture, practice sizes, month view, help, advertisement placeholder, test remove-ads button), game screen (grid with big row and column clues, hints left, restart), share card after a win showing the finished coloured picture.
- `game.js` — all game logic. The pure logic (picture bank, clue counting, unique-solution solver, tap cycle, hints, win check, save/load) is separable from the page wiring at the bottom, so Node can import and test it.
- `tests/run-tests.mjs` — Node tests: same date = same puzzle across 365 dates; clue counting hand-checked on the heart and the house; the solver proves exactly one solution, equal to the stored picture, for every bank picture and every one of the 365 daily dates; tap cycle fill/mark/clear; hint rules, including an unspent hint after a win; win lock; save/load round trips; share card only after a win; every element id the script uses exists in the page.

## Known limits

- Version 1 is a static web page. The advertisement box is a labelled placeholder and the remove-ads button is a test button — no real ads and no payments until the store stage.
- An in-progress daily grid is not saved if the page is closed mid-game; only finished days are recorded. Reopening a finished day shows the finished picture.
- The daily bank has 12 pictures, so a picture comes back on a later date. More pictures are a later add.
- The month view shows the current calendar month only.

## Framework swap note

The plan named Phaser (a free JavaScript 2-dimensional game framework). This build is plain vanilla JavaScript with no framework, no installs, and no external requests, so the single page works offline by simply opening the file. Rules, numbers, and required lines follow the plan exactly; only the rendering tool changed.
