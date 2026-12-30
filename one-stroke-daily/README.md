# One Stroke Daily

One small drawing puzzle a day, the same for everyone worldwide. A picture is made of dots joined by lines. Trace every line exactly once, without lifting and without going over any line twice, by tapping the next dot. The puzzle is proven in code before it is shown: a stored path uses every line exactly once, so a win is always possible. No timer, no lives, no fail state, no random rewards, no streak loss.

## Required lines (word for word from the plan)

- Hook (3 seconds): Trace every line in today's picture in one stroke — never lift, never retrace.
- Share text: I traced today's picture in one stroke in One Stroke Daily — every line once, no lifting. Can you do it?
- The Itch: that stuck feeling at the moment you are halfway through a drawing and one line is stranded on the far side.
- Core action: tap the next dot in 1 tap.
- Next step: the big button is Play a Practice Picture.
- Home hook line: "Trace every line in today's picture in one stroke."
- Share card text: "I traced today's picture in one stroke in One Stroke Daily."
- Refusal line: "No unused line joins those dots."
- Ad placeholder: "Ad placeholder — Google AdMob at store stage"
- Remove-ads placeholder: "Remove ads — $4.99, coming later"

## Run it in 3 commands

1. Open `index.html` in any browser — the game runs fully offline, no server, no installs.
2. Or serve the folder: `python3 -m http.server` in this folder, then open the local address it prints.
3. Run the tests: `node tests/run-tests.mjs`

## How to play

- Tap a dot to start. After that, every dot joined to the current dot by an unused line glows.
- Tap a glowing dot in 1 tap and that line is drawn. Drawn lines change color and cannot be drawn again.
- Tapping a dot with no unused line from the current dot changes nothing and says why in plain words: "No unused line joins those dots."
- Drawing the last line wins the day: the picture locks and the win line shows.
- 2 free hints per day. A hint searches from the current position, using only the unused lines, for a path that finishes the picture, and names the next dot on that path by its plain label (column letter plus row number, for example C3). If no finishing path exists from the current position, the hint is not spent and the game says so in plain words and names Undo as the fix. A hint used after a win changes nothing and says so.
- Free Undo takes back the last drawn line. Free Restart clears every drawn line.
- Practice pictures come in 3 sizes (Small 5 to 7 lines, Medium 8 to 14 lines, Large 15 to 20 lines) and use the same graph proof.
- The month view shows this month's finished pictures, stored on the device only. The share card appears only after a win and shows the finished picture and the date, with no path order, so it cannot spoil the solution.

## How the graph and one-stroke test work

- The picture is a graph in code: dots are points on a 5 by 4 grid, lines join two dots. No line joins a dot to itself, and there are no duplicate lines.
- One-stroke test: a picture is kept only if every dot that has lines is in one connected piece, and the count of dots with an odd number of lines is 0 or 2. A graph that passes this test always has a path that uses every line exactly once.
- Generation: the daily picture is built as a walk over grid dots, seeded from the Coordinated Universal Time (UTC) date string, that never reuses a line. The walk itself is a one-stroke path, so the picture passes the test by construction and the walk is stored as the proven solution. Daily pictures have 6 to 10 dots and 8 to 14 lines.
- An automated test runs this on 365 generated dates and confirms: each picture passes the one-stroke test, the stored path uses every line exactly once with no line repeated, the same date always gives the same picture, and replaying the stored path through the real tap rules wins.
- Hints use the same proof from where you stand: a depth-first search over the unused lines, pruned by the one-stroke conditions on the remaining graph, either finds a finishing path or proves none exists.

## Framework swap note

The plan named Phaser (a free JavaScript 2-dimensional game framework). This version 0 is built in plain vanilla JavaScript instead — one static page, fully offline, no external requests, no installs — and the game logic in `game.js` is kept separate from the page wiring so Node can import and test it. Rules, numbers, and required lines follow the plan exactly.

## Known limits

- An in-progress picture is not saved if the page closes mid-game; only finished days are recorded (on the device only, in browser local storage).
- The month view shows the current calendar month only.
- After a win the picture locks fully — Undo and hints stop there too.
- The remove-ads button is a disabled placeholder and the ad box is a labeled placeholder; no real ads or payments exist in version 1. Google AdMob and the $4.99 remove-ads purchase arrive only at the store stage.
- The board is drawn as dots and lines on a grid, not as a pictorial image; dot labels are the column letter plus row number.
- No human click-through has been done in a real browser yet; the Node tests cover the logic and the page wiring (every element id the script uses exists in the page).

## Files

- `index.html` — the whole game on one page (home, game, month view, help, share card).
- `game.js` — all game logic plus the page wiring.
- `tests/run-tests.mjs` — Node tests, run with `node tests/run-tests.mjs`.
