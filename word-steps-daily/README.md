# Word Steps Daily

One small word ladder puzzle a day, the same for everyone worldwide. You get a start word and an end word. Each step changes exactly one letter and must be a real word from the built-in list. Pick the next word from 3 choices, step by step, until you reach the end word. The shortest path is proven in code before the puzzle is shown, and that count is printed up front as the proven best. No timer, no lives, no endless pack.

## Required lines (word for word from the plan)

- Hook (3 seconds): Turn COLD into WARM, one letter at a time, in the fewest steps.
- Share text: I turned COLD into WARM in 4 steps in Word Steps Daily — proven best is 4. Can you match it?
- The Itch: stuck feeling at the moment a start word and an end word look impossible to connect.
- Core action: tap the next word in 1 tap.
- Next step: the big button is Play a Practice Ladder.

## How to play

1. Tap **Play Today's Ladder** on the home screen.
2. The start word, the end word, the proven best, your steps taken, and your hints left are all shown up front.
3. Tap one of the 3 choice words. A right choice is a real word in the list that changes exactly one letter — it moves onto the ladder. A wrong choice changes nothing and says why in plain words (for example, "That changes two letters.").
4. Reach the end word to win the day. The share card then shows the real start word, end word, your step count, and the proven best.
5. You have 2 free hints per ladder; a hint names the next word on the stored proven path. Restart is always free and clears the ladder back to the start word.
6. Practice ladders run at 3 word lengths (3-letter, 4-letter, and 5-letter words), and the month view lists your finished ladders, saved on the device only.

## How the graph and search proof works

- The game carries built-in lists of common plain English words, split by length: 88 words of 3 letters, 180 words of 4 letters, and 117 words of 5 letters (the plan's minimums are 60, 120, and 80). Every word the game shows comes from these lists — nothing is invented or fetched.
- In code, the words of one length form a graph: two words link when they differ by exactly one letter.
- A breadth-first search (a search that tries the fewest steps first) runs from the start word to the end word. The first path it finds is a shortest path, so its step count is the proven best. That path is stored as the proven solution.
- The daily ladder (4-letter words) is kept only when the proven best is 3 to 5 steps. Practice bands are 2 to 4 steps for 3-letter, 3 to 5 for 4-letter, and 3 to 6 for 5-letter words.
- The daily pick is seeded by the Coordinated Universal Time (UTC) date string, so the same date always gives the same ladder for everyone.
- The 3 choices at each step are built in code: the next word on the stored proven path, plus 2 decoys picked from the list that each differ from the current word by two or more letters. So there is exactly one valid next word at every step — never a hidden second right answer.
- The automated tests re-run the search on 365 generated dates and confirm the stored path is a shortest path, every step changes exactly one letter, and every word is in the list.

Worked example from the plan: COLD → CORD → CARD → WARD → WARM is 4 steps, and the search confirms no shorter path exists.

## How to run it

1. Open `index.html` in any browser. It works fully offline — no server, no installs, no network calls.
2. Run the tests with Node: `node tests/run-tests.mjs`
3. All tests should pass: the run prints "Word Steps Daily tests: 189 passed, 0 failed" (the count can change as tests are added).

## Framework swap note

The plan named Phaser (a free JavaScript 2-dimensional game framework). This version 0 build is plain vanilla JavaScript instead — one static page (`index.html` + `game.js`), no framework, no build step — the same swap the plan's feeder prompt allowed if Phaser caused trouble. Rules, numbers, bands, and required lines follow the plan exactly. A store build can still wrap this page with Capacitor later.

## Known limits

- Version 0 is a web page only: the advertisement box is a labeled placeholder and the remove-ads button is a disabled test button. Nobody is charged anything, and there are no real ads.
- The choice buttons mean there is exactly one right next word at each step by design; free typing of your own next word is out of scope for version 1, per the plan.
- Because only the proven-path word is ever a valid choice, a finished ladder always takes exactly the proven-best number of steps. The honest contest is finishing with no hints and no wrong taps.
- An in-progress ladder is not saved if the page closes mid-game; only finished ladders are recorded, in the month view, on the device only.
- The month view shows the current calendar month only.
- Word lists are common plain English only, in American English spelling; theme packs are a later add, per the plan.
