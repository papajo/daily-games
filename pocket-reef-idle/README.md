# Pocket Reef Idle — version 0

A calm idle aquarium. Buy fish and coral with shells. Fish earn shells on their own, even while the page is closed. No forced ads, ever.

## How to open and play (3 steps)

1. Open `index.html` in any web browser. No server, no install, no internet needed — it works fully offline.
2. Watch your shells grow, then buy fish and coral in the shop. Every price and earning rate is shown before you buy.
3. Close the page and come back later. A welcome-back panel shows the exact maths for what your reef earned while you were away, and a Collect button adds it.

## How it works, in plain words

- You start with 20 shells and 1 Guppy.
- Every fish and coral earns shells per minute. The total rate is the sum over everything you own — owning 2 copies of a fish earns twice as much.
- While the page is open, shells are added once per second (total rate ÷ 60 each second). The number on screen is rounded down; the fraction is kept, not lost.
- While you are away: away earnings = total rate × whole minutes away, **capped at 480 minutes (8 hours)**. The welcome-back panel writes that maths out in full, including a note when the cap was hit. Nothing is added until you tap Collect.
- Your reef (shells, items, last-visit time, ad choice) is saved in the browser's local storage after every change. Nothing leaves the device.
- The Share button draws your reef plus the line "My pocket aquarium earned … shells while I slept. No forced ads, ever. Try Pocket Reef Idle." onto a picture and downloads it as a PNG (Portable Network Graphics) file.

## Game data (exactly as planned — nothing invented)

Fish (price in shells / shells per minute): Guppy 15/1 · Clownfish 60/4 · Blue Tang 250/15 · Angelfish 900/50 · Seahorse 3,200/170 · Turtle 11,000/550.
Coral: Sea Fan 40/2 · Brain Coral 300/16 · Anemone 1,500/80 · Pearl Clam 6,000/300.

## Ads and purchases in v0

- One placeholder box on the reef screen, labelled "Ad placeholder — nothing real runs here". No real ad code, no pop-ups, and no reward is ever tied to watching an ad.
- "Remove ads — $4.99" is a test button only: it hides the placeholder and saves that choice. No payment is taken.
- Paying never buys speed. Purchases are decorations or ad removal only — that rule is in the code, not just this file.

## One change from the plan, stated plainly

The plan's feeder prompt said Phaser (a JavaScript game framework) loaded from a CDN (content delivery network — a public file host). Version 0 instead uses **plain HTML + vanilla JavaScript + a canvas element, with no framework and no network calls at all**, so the game works offline from a single folder and nothing is downloaded. The game rules, data, and maths are exactly the plan's; only the drawing tool changed.

## Files

- `index.html` — the page: reef canvas, shop, welcome-back panel, share button.
- `game.js` — all the money/state logic (rates, accrual, away earnings, buying, save/load), kept separate from the display code so tests use the exact same code as the game.
- `tests/run-tests.mjs` — dependency-free Node tests. Run: `node tests/run-tests.mjs`

## What is NOT in v0

- No stores, no real ads (AdMob comes later), no real payments, no decoration packs yet.
- No accounts, no server, no sound.
- Fish are drawn with simple canvas shapes — no pictures, no emoji.

## Tests (run Dec 4, 2026)

10 passed, 0 failed — including: starting state (20 shells, 1 Guppy, rate 1/minute); rate 60/minute adds exactly 1 shell per second; away earnings exact (rate 10 × 30 min = 300) and capped (rate 10 × 1,000 min away → 4,800, not 10,000); affordable buy deducts and raises the rate, unaffordable buy changes nothing; multiple copies stack; save/load round-trip is identical; and the catalog matches the plan's prices and rates exactly.
