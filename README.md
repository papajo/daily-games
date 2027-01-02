# Daily Games — monorepo

All of papajo's daily games in one repo. One folder per game, one hub page at the root.

Live: https://papajo.github.io/daily-games/

## Games

| Folder | Game | Play |
|---|---|---|
| `swap-picture-daily/` | Swap Picture Daily | https://papajo.github.io/daily-games/swap-picture-daily/ |
| `color-flood-daily/` | Color Flood Daily | https://papajo.github.io/daily-games/color-flood-daily/ |
| `blood-serpent/` | Blood Serpent (joshi's own build) | https://papajo.github.io/daily-games/blood-serpent/ |
| `hidden-words-daily/` | Hidden Words Daily | https://papajo.github.io/daily-games/hidden-words-daily/ |
| `one-stroke-daily/` | One Stroke Daily | https://papajo.github.io/daily-games/one-stroke-daily/ |
| `knight-hop-daily/` | Knight Hop Daily | https://papajo.github.io/daily-games/knight-hop-daily/ |
| `word-steps-daily/` | Word Steps Daily | https://papajo.github.io/daily-games/word-steps-daily/ |
| `pixel-clue-daily/` | Pixel Clue Daily | https://papajo.github.io/daily-games/pixel-clue-daily/ |
| `slide-out-daily/` | Slide Out Daily | https://papajo.github.io/daily-games/slide-out-daily/ |
| `shape-fit-daily/` | Shape Fit Daily | https://papajo.github.io/daily-games/shape-fit-daily/ |
| `pipe-connect-daily/` | Pipe Connect Daily | https://papajo.github.io/daily-games/pipe-connect-daily/ |
| `ring-stack-daily/` | Ring Stack Daily | https://papajo.github.io/daily-games/ring-stack-daily/ |
| `domino-chain-daily/` | Domino Chain Daily | https://papajo.github.io/daily-games/domino-chain-daily/ |
| `river-cross-daily/` | River Cross Daily | https://papajo.github.io/daily-games/river-cross-daily/ |
| `balance-it-daily/` | Balance It Daily | https://papajo.github.io/daily-games/balance-it-daily/ |
| `tiny-bridge-daily/` | Tiny Bridge Daily | https://papajo.github.io/daily-games/tiny-bridge-daily/ |
| `tiny-putt-daily/` | Tiny Putt Daily | https://papajo.github.io/daily-games/tiny-putt-daily/ |
| `pack-it-right-daily/` | Pack It Right Daily | https://papajo.github.io/daily-games/pack-it-right-daily/ |
| `buddy-grove/` | Buddy Grove | https://papajo.github.io/daily-games/buddy-grove/ |
| `real-or-render-daily/` | Real or Render? Daily | https://papajo.github.io/daily-games/real-or-render-daily/ |
| `pocket-reef-idle/` | Pocket Reef Idle | https://papajo.github.io/daily-games/pocket-reef-idle/ |
| `tiny-trains-daily/` | Tiny Trains Daily | https://papajo.github.io/daily-games/tiny-trains-daily/ |
| `snapsplit/` | SnapSplit | https://papajo.github.io/daily-games/snapsplit/ |

## How a new game gets added

1. Build the game in its own sandbox first (one `index.html` + one `game.js`, plain JavaScript, fully offline, relative paths only — no leading `/` in any `src` or `href`, so it works under a subfolder).
2. Run its tests until they all pass.
3. Copy `index.html`, `game.js`, and `README.md` into a new folder here named with the game's slug.
4. Add one link line for it in the root `index.html` hub page and one row in the table above.
5. Push. GitHub Pages serves the whole repo from the root.

## Notes

- Each game keeps its own tests in its sandbox build folder; this repo holds the playable copies.
- The older single-game repos (papajo/tiny-putt-daily, etc.) stay live as they are — links already shared from them keep working. This monorepo is the home for new games from Dec 19, 2026 on.
- Mind Meadow is not here: it is an Expo (React Native) project, not a static web page, so it cannot live in this Pages repo as a plain folder.
- Mystery Isle is not here: it is a server app in its own repo (papajo/mystery-isle).
