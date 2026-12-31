# Blood Serpent

A snake game joshi built himself (with Gemini) and shared with Muse on Dec 31, 2026. Added to the daily-games hub at his pick the same day. It is his own build, not one of the numbered daily ideas.

## How to play

- Eat the crimson droplets to grow. Each droplet is +10 score; a new level starts every 50 points.
- Avoid the walls and your own tail.
- Controls: arrow keys, W/A/S/D letter keys, the on-screen direction pad, or drag on the board to steer.
- Mobile fix (Dec 31, 2026, by Muse at joshi's report that swipe play was not smooth on a small screen): steering is now continuous — keep your finger down and drag, and every 24 pixels of drag turns the snake and resets the anchor, so one long drag can make several turns. Turns are queued (up to 3) and applied one per move step, so a fast double-turn cannot reverse into the tail. The direction pad buttons are bigger on small screens. The rest of the game is joshi's file, unchanged.
- Space or the Pause button pauses. The Escalating Speed toggle can be turned off for a steady pace.
- Your best score is saved on the device only (browser local storage).

## Notes

- One self-contained index.html file, fully offline, no external calls.
- Live at https://papajo.github.io/daily-games/blood-serpent/
