# Hidden Words Daily

One word search grid per day, the same worldwide. Three words are hidden in an 8 by 8 letter grid. Find all three and the day ends — no endless levels, no timer.

## Required lines (from the plan, word for word)

- Hook (3 seconds): Find 3 hidden words, then stop — a word search that ends in about two minutes.
- Share text: I found all 3 hidden words in today's Hidden Words Daily — no endless levels, it just ends. Play today's grid with me.
- The Itch: restlessness at the morning coffee moment, wanting a quick win that actually ends.
- Core action: tap the first letter and the last letter of a hidden word in 2 taps.
- Next step: the big button is Share today's card.
- Home hook line: Find 3 hidden words, then stop.
- Wrong pick line: "That is not one of today's words."
- Hint form: "One word starts at row R, column C." (with the real row and column filled in)

## How to play

1. Open `index.html` and tap Play Today's Grid.
2. The theme name and the 3 hidden words are listed above the grid. Each word has a small symbol (star, circle, triangle, diamond) so color is never the only clue.
3. Tap the first letter of a word, then tap its last letter (2 taps). A right pick lights the whole word and crosses it off the list. Reading a word backward also counts if it matches a stored placement in reverse.
4. A wrong pick shows "That is not one of today's words." and changes nothing else.
5. Two free hints. A hint names the first-letter square of one unfound word, for example "One word starts at row 2, column 5." A hint is spent only when it names a real unfound word; after a win, a hint tap spends nothing and says the day is finished.
6. Find all 3 words and the day ends: the grid locks, the finished day is saved, and a share card shows the finished grid (words lit, no word list) with the share text.
7. Practice mode: Small (6 by 6, 2 words), Medium (8 by 8, 3 words), Large (10 by 10, 4 words). Month View marks finished daily grids. Settings has a big text toggle. A finished day cannot be replayed as the daily; practice stays open.

## How the proven placement works

Words are placed first, and the stored placement is the proven solution:

1. A seeded random generator is built from the Coordinated Universal Time (UTC) calendar date, so the same date always gives the same grid and the same words, worldwide.
2. The generator picks one theme from the built-in word bank (85 common words, 4 to 7 letters each, in 7 themes: Kitchen, Garden, Beach, Space, Music, Weather, Animals) and picks 3 words from that theme.
3. Each word is placed left to right or top to bottom. A placement is accepted only if every square it covers is empty or already holds the same letter, so words never overlap in a way that changes a letter. If a word cannot be placed after 50 tries, the next word from the theme is tried. Each placement (word, start row, start column, direction) is stored.
4. Every empty square is then filled with a random letter from the same seeded generator.
5. Because the words were placed before the filler letters, the stored placements always match the grid. The automated tests prove this on 365 dates: each stored word's letters match the grid at its placement, and tapping its first and last squares through the real play rules finds it.

Practice grids are built the same proven way, seeded by size plus a practice counter.

## How to run the tests

```
cd tests
node run-tests.mjs
```

Or from this folder: `node tests/run-tests.mjs`. The tests cover: same date = same grid and words across 365 dates; each stored word's letters match the grid at its placement; tapping first and last squares through the real play rules finds it (forward and backward); finding all 3 ends and locks the day; practice grids at all 3 sizes pass the same placement check; a wrong tap pair shows the exact line and leaves the state unchanged; a hint names a real unfound word's start square and is unspent after a win; save and load round-trip is identical and a tampered save is refused.

Current result: 1,894 passed, 0 failed.

## Files

- `index.html` — the whole game on one page: home screen (hook line, Play Today's Grid, practice at 3 sizes, Month View, How to Play, Settings with big text toggle, advertisement placeholder, test remove-ads button), game screen (theme name, word list with a symbol per word, letter grid, hints left, result line), and the share card after a win.
- `game.js` — all game logic. The pure logic (word bank, seeded puzzle building, placements, play rules, hints, save/load) is separate from the browser wiring at the bottom, so Node can import and test it.
- `tests/run-tests.mjs` — the Node tests.

## Framework swap note

The plan named Phaser (a free JavaScript framework for 2-dimensional browser games). This version 0 is built in plain vanilla JavaScript instead, with no framework install, so the single page works fully offline with no external requests and no installs. Rules, numbers, and required lines follow the plan exactly. Phaser and Capacitor (a tool that wraps a web game into a phone app) remain the store-stage path in the plan.

## Known limits

- Version 1 places words left to right and top to bottom only; diagonal placements are a later nice-to-have in the plan.
- The advertisement box is a labeled placeholder and the remove-ads button is a test button that only flips a saved flag. Nothing is charged, and no real payments exist in this build.
- An in-progress grid is not saved if the page closes mid-game; only finished days are recorded (the month view reads them from the browser's local storage and survives a reload).
- The month view shows the current calendar month only.
- No accounts, no chat, no leaderboards, no server, no random rewards, no endless feed.
