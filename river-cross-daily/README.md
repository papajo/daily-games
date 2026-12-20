# River Cross Daily

A daily river-crossing puzzle. A ferryman and a group of passengers and cargo start on one bank of a river. The boat carries the ferryman plus one passenger at a time. Some pairs cannot be left alone on a bank without the ferryman — the fox would chase the chicken, the chicken would eat the corn. Work out who rides in which order until everyone is safe on the far bank. One puzzle a day, then it ends. No timer, no lives, nobody is eaten.

Every day's river is generated in code and proven solvable before it is shown, so no day can be impossible.

## Required lines (word for word from the plan)

Hook (3 seconds): Get everyone across the river without leaving the wrong pair alone.
Share text: I crossed today's river in 9 trips with nobody eaten — can you do it in fewer? Play River Cross Daily.
The Itch: worry at the moment the boat pulls away and you realise who you just left together.
Core action: tap a passenger to load the boat, then tap Sail in 2 taps.
Next step: the big button is Share your crossing card and see tomorrow's river.

## How to play

1. Open the game and tap **Play today's river**. Everyone starts on the near bank. The day's unsafe pairs are listed at the top, one plain line each, for example "The fox and the chicken cannot be left alone."
2. Tap a passenger on the boat's bank to load it into the boat (the boat holds one passenger), then tap **Sail**. That is the whole core action: 2 taps per trip. Tap the passenger in the boat to unload it again — unloading counts no trip.
3. Before any sailing, the game checks the bank the boat is leaving. If that bank would hold an unsafe pair with no ferryman, the sailing is stopped before it happens, nothing changes, and one plain line names the pair. Pick a different passenger and try again. There is no penalty.
4. The ferryman can also sail alone when the bank being left is safe — you will need that to come back for the next passenger.
5. You get **2 free hints** per river. A hint runs a fresh shortest-path search from where you are now and names the next passenger to carry, for example "Take the chicken next." Hints are never sold and never sail the boat for you.
6. When everyone is on the far bank, the day is crossed. You see your trip count next to the proven shortest trip count, and a share card with both counts and the share text (your real trip count filled in). A finished day cannot be replayed as the daily.
7. **Practice rivers** (3, 4, or 5 passengers) can be played any time and follow the same rules. The **month view** shows which days you crossed, which days have a practice win only, and which are not yet played. Progress is saved on the device only.

## How a day is made (the proof)

Each day is generated in this exact order:

1. Pick the passengers (3 to 5) and the unsafe pairs (1 to 3) from a fixed pool. Passenger pool: fox, chicken, corn, dog, cat, mouse, cheese, farmer's lunch. Unsafe-pair pool: fox–chicken, chicken–corn, dog–cat, cat–mouse, mouse–cheese, fox–mouse.
2. Run a breadth-first search (a search that tries trips in order, shortest first) over bank states to find the shortest safe trip list.
3. Store that list and its trip count as the proven solution. It powers the hints and the "proven shortest" number on the share card.

A pick with no solution is regenerated with a new seed and never shown broken. A pick whose shortest solution never makes an unsafe pair bind (just one trip per passenger) is passed over for a pick that makes the player think, when one turns up within the attempt limit; the classic fox / chicken / corn river (7 trips) is the final fallback, so a river always exists. The daily river is seeded by the Coordinated Universal Time (UTC) date, so the whole world gets the same river on the same day.

## Files

- `index.html` — the whole game on one page: home screen, river screen, month view. Works offline by opening the file; the only thing it loads is the local `game.js`.
- `game.js` — all game logic plus page wiring. The pure logic (generator, breadth-first search proof, safety check, loading/sailing, hints, storage, share card) sits above the page wiring and can be imported by Node for testing.
- `tests/run-tests.mjs` — automated tests, no installs needed.

## Run the tests

```
node tests/run-tests.mjs
```

The tests cover: the required lines word for word; the classic fox / chicken / corn river's known shortest of 7 trips; 365 consecutive dates giving the same river in two runs, with the stored solution replayed through the real loading and sailing rules on every day — everyone ends on the far bank, the bank without the ferryman is never left holding an unsafe pair, and the replay trip count equals the stored shortest; practice rivers at 3 sizes; loading, sailing, and unloading rules, including refused loads leaving state unchanged; the safety check stopping an unsafe sailing with state unchanged and the exact pair named; hint rules, including the third hint refused and a hint after a win not spent; a save/load round trip for wins, trip counts, and practice marks; and the share card appearing only after a win and never containing the solution. The tests also check that every element identity (id) the script uses exists in the page.

## Money placeholders (version 1 only)

The home screen carries a labelled placeholder banner ("Ad placeholder — Google AdMob at store stage") and a disabled "Remove ads — $4.99, coming later" button. No real ads and no real payments are wired. Nothing is charged.

## Framework swap note

The plan named Phaser (a free JavaScript framework for two-dimensional games) for the web version, with a Capacitor wrap for the phone stores later. This version 0 is instead a single-page vanilla JavaScript build: no framework, no installs, no external requests, works fully offline by opening `index.html`. The rules, passenger pool, unsafe pairs, generation order, and required lines follow the plan exactly. A Capacitor wrap can still be added at store stage, the same as planned.

## Known limits

- Passengers are drawn as simple coloured shapes (circle, square, triangle) with name labels, not pictures. No picture files are used.
- The two banks and the boat sit side by side; the boat does not animate across the river. The boat's bank is marked with a "Boat is here" line.
- A hint asked while a passenger is already loaded is worked out from the bank positions; if it names a different passenger, unload first (unloading is free and counts no trip).
- Practice rivers are seeded fresh each time you tap a practice button, so the same size is a new river every visit.
- Reopening a day you already crossed shows the river already crossed, with your saved trip count — it cannot be replayed as the daily.
- Progress lives in the browser's on-device storage (localStorage) under one key. Clearing the browser's site data clears the month view.
- No human click-through has been done in a real browser yet; the automated tests cover the logic, and the page wiring is checked by matching every element identity the script uses against the page.

## Rules kept

No dark patterns: no random or variable rewards, no endless feed, no streak loss, no fake lock-in, no guilt text. No timer, no lives, no leaderboard, no account, no sign-in, no chat, no data collected from anyone. Paying never buys a passenger, a hint, or a win.
