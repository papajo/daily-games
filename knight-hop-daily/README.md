# Knight Hop Daily

One small chess knight puzzle a day, the same for everyone worldwide. A knight sits on a 5 by 5 board, a star sits on another square, and a few squares are blocked. The knight moves only in its L shape: 2 squares one way, then 1 square to the side. Tap a glowing legal square to hop there. Reach the star in the fewest hops. The shortest path is proven in code before the puzzle is shown, and that count is printed up front as the proven best. No timer, no opponent, no lives, no fail state.

## Required lines (word for word from the plan)

- Hook (3 seconds): Get the knight to the star in the fewest L-shaped hops — the proven best is shown up front.
- Share text: I got the knight to the star in 4 hops in Knight Hop Daily — proven best is 4. Can you match it?
- The Itch: restless feeling at the moment a knight looks stuck far from its star with no clear first hop.
- Core action: tap the next glowing square in 1 tap.
- Next step: the big button is Play a Practice Board.
- Home hook line: Get the knight to the star in the fewest L-shaped hops.
- Not-a-legal-move line: A knight hops in an L shape.
- Ad placeholder — Google AdMob at store stage
- Remove ads — $4.99, coming later

The share text is a pattern: the real hop count and the day's real proven best are substituted in, never a fixed example.

## Run it in 3 commands

1. Open `index.html` in any browser — the whole game is one page and works fully offline.
2. Or serve the folder: `python3 -m http.server` in this folder, then open the local address it prints.
3. Run the tests: `node tests/run-tests.mjs`.

## How to play

- Home: Play Today's Board, practice at 4 by 4, 5 by 5, and 6 by 6, month view of finished boards, help, an ad placeholder box (home screen only), and a disabled remove-ads test button. No real payments in version 1.
- Game: the board shows the knight, the star, and the blocked squares, plus hops taken, the proven best, and hints left. Every legal next square glows; tap one in 1 tap and the knight hops there. Tapping any other square changes nothing and says why in plain words: "A knight hops in an L shape."
- Landing on the star wins the day: the board locks and the win line shows your hops against the proven best. A share card then appears with your real hop count and the proven best — no board picture, so it cannot spoil the day for others.
- 2 free hints a day: a hint names the next square on the proven path from the current square, using a plain label (column letter plus row number, for example C3). A hint used after a win, or when none are left, is never spent.
- Undo takes back exactly one hop; restart puts the knight back on its start square. Both are free.
- Finished days are saved on the device only (browser local storage). No account, no server, no data collected.

## How the graph and search proof works

- A seeded picker turns the Coordinated Universal Time (UTC) date string into a stream of picks: start square, star square, and 0 to 3 blocked squares (the start and star squares are never blocked and never the same square).
- The board graph is built in code: two squares link when a knight can hop between them in one L-shaped move and the landing square is not blocked.
- A breadth-first search (a search that tries the fewest hops first) runs from the start square to the star square. Because it explores in order of hop count, the first path it finds is a shortest path. The daily board is kept only when that path exists and runs 3 to 6 hops; the path is stored as the proven solution and its hop count is printed up front as the proven best.
- Practice boards use the same proof at their size, with proven-best bands of 2 to 4 hops for 4 by 4, 3 to 6 for 5 by 5, and 3 to 7 for 6 by 6.
- The Node test suite re-runs an independent search on all 365 dates of a year and confirms the stored path is a shortest path, every hop is a legal knight move, and no hop lands on a blocked square — and replays the stored path through the real tap rules to a win in exactly the proven best.

## Framework swap note

The plan named Phaser (a free JavaScript 2-dimensional game framework). This build is plain vanilla JavaScript instead — one page, `index.html` plus `game.js`, fully offline, no installs and no external requests. The swap is deliberate: the game needs no engine features, and the plain build keeps the daily puzzle, the search proof, and the tests in one small file set that any browser opens directly. All rules, numbers, bands, and required lines follow the plan exactly.

## Known limits

- An in-progress board is not saved if the page closes mid-game; only finished days are recorded.
- The month view shows the current calendar month only.
- If the knight wanders off the stored proven path, a hint names the next square on a shortest path from where the knight stands now (found by a fresh search); on the proven path it names the stored path's own next square.
- After a win the board locks; undo and hints stop there too — start a practice board to keep playing.
- The ad box is a labeled placeholder and the remove-ads button is disabled; real ads and purchases arrive only at the store stage.
