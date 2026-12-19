# Real or Render? Daily — version 0

A daily picture game. Each day, everyone gets the same 5 pairs of pictures.
Each pair shows the same subject twice: one "real photo" and one picture made
by AI (Artificial Intelligence). Tap the fake. After each tap, one short line
explains the tell — the clue that gave it away. After 5 pairs the day ends
with a score out of 5. There is no endless mode.

Version 0 uses sample pictures drawn in code (simple shapes and lines, each
labelled "SAMPLE" in the corner), so the game can be tested with no photo
licence risk. The real versions have small uneven, hand-drawn-feeling details;
each AI version carries exactly one tell, drawn into the picture:

1. Cat — two whiskers bend through the window frame bar.
2. Coffee cup — the sleeve letters melt into dripping shapes.
3. Bicycle — two spokes of the front wheel join into one.
4. Oranges — two shadows fall the opposite way from the rest.
5. Dog — an extra toe pad floats beside the front paw.
6. Lighthouse — the railing bars stop, then restart at a lower height.
7. Hands — the lower hand has six fingers.
8. Market stall — the price sign is letter-shaped scribbles, not numbers.
9. Cabin — the chimney smoke rises, then bends sharply sideways (trees still).
10. Pancakes — the fork handle crosses straight over the plate's rim.
11. Parrot — one foot grips empty air where the branch has a gap.
12. Bus — the route sign is a yellow scribble, not a place name.
13. Sunflowers — two flower centres swirl like fingerprints.
14. Kettle — the shadow falls toward the window light, not away from it.
15. Fridge — two magnets melt, dripping down the door.

## How to play (3 steps)

1. Open `index.html` in any web browser. No install, no internet needed —
   everything runs from this folder.
2. Tap **Play Today's 5**. For each pair, tap the picture you think was made
   by AI. One tap is the whole answer.
3. Read the tell, tap **Next Pair**. After pair 5, tap **See My Score**,
   then **Share My Score** if you want the picture card (a PNG —
   Portable Network Graphics — file).

## Rules baked in

- The daily set is picked by the **UTC (Coordinated Universal Time) date**:
  day number since January 1, 2026, starting pair = day number mod 15, then
  5 pairs in order, wrapping around the list of 15. Same date = same 5 pairs,
  same order, on every device.
- Which side the AI picture sits on is picked from a fixed pattern by date,
  and the pattern can never put all 5 AI pictures on the same side.
- A finished day **cannot be replayed** for a new score. Opening the game
  again that day shows the saved score.
- Past scores and the remove-ads choice are saved in the browser's local
  storage on this device only. No account, no server, nothing is sent
  anywhere.
- The "Remove ads — $4.99" button is a **test button**: it hides the ad
  placeholder box and saves that choice. No real payment happens.
- The end screen says it plainly: "Clues help, but they are not proof. A good
  fake can have no visible clue — checking the source still matters."

## Files

- `index.html` — the whole game page, including the 15 drawn scenes.
- `game.js` — the pure logic and the 15 pairs (subjects + tell lines, taken
  word-for-word from the plan). The same file is loaded by the page and by
  the tests.
- `tests/run-tests.mjs` — dependency-free Node tests. Run them with:
  `node tests/run-tests.mjs`

## What is NOT in version 0

- **No Expo / phone-app build.** The plan's store route uses Expo (a
  framework for building one app for iPhone, Android, and web). Version 0
  swaps that for plain HTML + JavaScript so it runs anywhere offline with no
  install. The Expo build is the later store step.
- No real photos and no real AI-made images — code-drawn samples only.
- No real advertisements (a labelled placeholder box on the home screen only)
  and no real purchases.
- No accounts, no chat, no leaderboards, no server.

## Before a store launch (from the plan)

1. Swap the sample pairs for real photos from Pexels (free under its licence;
   record each photo's source page in the pair's credits field) plus AI-made
   twins made ahead of time and bundled — no live generation.
2. Build the phone apps with Expo and its cloud build service.
3. Turn on AdMob for the home-screen banner only, and the real $4.99
   remove-advertisements purchase.
4. Store fees at that point: Google Play $25 one time, Apple Developer
   Program $99 per year.
