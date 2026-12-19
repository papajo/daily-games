# Balance It Daily

A daily balance-scale puzzle. One item sits on the left pan with its weight shown as a plain number. A tray holds 5 to 8 numbered weights. You place weights on the right pan until the two totals match exactly, tap Check, and watch the scale settle level. One scale a day, then it ends. No timer, no lives, no sound.

Every day is generated in code from a stored solution that is proven before the day is shown, in this exact order: (a) pick the target weight, (b) build the stored solution — a set of tray weights that adds up exactly to the target, (c) add up to 3 decoy weights that are not needed. An automated test adds up the stored solution for 365 consecutive days and proves it equals the target, so no day can be impossible. A day that fails is regenerated with a new seed, never shown broken.

## Required lines (word for word from the plan)

Hook (3 seconds): Balance the scale in a few taps and watch it settle level.
Share text: It balanced! Left 14, right 14 in Balance It Daily.
The Itch: uneasy tilt at the moment the scale tips and you are one weight away from level.
Core action: tap a weight, then tap the right pan to place it in 2 taps.
Next step: the big button is Share your balanced card and see tomorrow's scale.

## How to play

1. Open `index.html` in any browser — it works fully offline, no installs, no network.
2. Tap **Play today's scale**. The same scale is given to every player worldwide for that calendar day in Coordinated Universal Time (UTC).
3. Tap a weight in the tray to pick it up, then tap the right pan to place it (2 taps). The screen always shows the left total, the right total, and how far apart they are, for example "Right side is 3 light."
4. Tap a placed weight to return it to the tray (1 tap). Placing and removing are free and unlimited.
5. Tap the big **Check** button. If the right total equals the target, the scale settles level, the day is won, and the day ends. If not, one plain line says how far off you are.
6. Stuck? Each day gives 2 free hints. A hint names one weight from the stored solution that is not on the pan yet, for example "Try the 5 weight." Hints are never sold and never place a weight for you. If every solution weight is already placed, the hint says so and is not spent.
7. After a win, a share card shows the settled scale and both totals — never the stored solution.
8. **Practice scales** come in 3 sizes (small, medium, large target) and can be played any time. Practice wins are marked as practice in the month view. The **month view** shows balanced, practice-only, and not-yet days, saved on the device only.

## How to run the tests

```
node tests/run-tests.mjs
```

Current result: 1378 passed, 0 failed. The tests cover: the required lines word for word; 365 consecutive dates returning the same target, tray, and stored solution in two runs; the stored solution adding up exactly to the target on every generated day (daily and practice, all 3 sizes); tray size 5 to 8 with at most 3 decoys; placing and removal rules, including a refused re-place leaving state unchanged; the check messages for an exact win, 1 light, and 1 heavy; hint rules, including the refused third hint and the unspent hint when every solution weight is placed; a save-and-reload round trip keeping the win totals and the practice mark; and the share card appearing only after a win, carrying both totals and the share text, and never containing the stored solution.

## Files

- `index.html` — the whole game on one page: home screen (hook line, Play today's scale, practice at 3 sizes, month view, help with the required lines, ad placeholder, remove-ads placeholder), scale screen (two pans, weight tray, live left and right totals and difference line, big Check button, Hint button), result line, and the share card after a balance.
- `game.js` — all game logic. The pure logic (daily scale generation in the plan's exact order, stored solution, balance checker, hints, storage) is kept separate from the page wiring at the bottom, so Node can import and test it.
- `tests/run-tests.mjs` — the automated tests above.

## Money placeholders (version 1 only)

A labelled banner placeholder on the home screen only ("Ad placeholder — Google AdMob at store stage") and a "Remove ads — $4.99, coming later" placeholder button. No real ads, no real payments, nothing is charged.

## Framework swap note

The plan names Phaser (a free JavaScript framework for two-dimensional games) with a Capacitor wrap for the stores. This version 0 build is instead a single-page vanilla JavaScript build: no framework, no installs, no external requests, fully offline. All of the plan's rules, numbers, generation order, and required lines are followed exactly; only the framework differs. The Phaser and Capacitor route stays open for a store version later.

## Known limits

- The scale is drawn with page elements and a tilting beam bar, not drawn game art; the left-pan item is named in text (for example "melon · 14").
- The daily scale is picked from the device clock read as Coordinated Universal Time (UTC); a device with a wrong clock shows that clock's day.
- Progress (balanced days and practice marks) is saved in the browser's on-device storage only; clearing browser data clears the month view. There is no account and no server.
- One judgement call: when you open a day you already balanced, the game replays the stored solution onto the pan so you see the settled scale and the share card again. The win is not counted twice.
- Practice scales are seeded from the current time, so each practice tap gives a fresh scale; they are not shared between players.
- No human click-through has been done in a real browser yet — the first phone test is the real one.
