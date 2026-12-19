# Buddy Grove — Focus Together (version 0 test build)

A calm focus timer for two people. Invite one buddy, both tap start, focus
for 15 minutes, and a shared tree grows only if you both finish. If one
person stops early, the tree stays a sapling — it does not die, and there
is no shame message. Your grove is your own saved history.

**The swap, plainly:** the plan (Idea #14) names an Expo / React Native
app for the stores. This version 0 is a deliberate web-first swap: one
plain web page (vanilla JavaScript, HTML and CSS), fully offline, no
frameworks, no installs, no network requests. It tests the game before
any store money is spent. The Expo app is the later step, unchanged in
the plan.

## How to open it

Open `index.html` in any browser. That is all — no server, no build step.
State (your grove and the big-text setting) is saved in the browser's
local storage on that device.

Run the tests with Node:

```
node tests/run-tests.mjs
```

## Required lines (from the plan, word for word)

- Hook (3 seconds): Focus for 15 minutes with a friend and grow a tree neither of you wants to let down.
- Share text: We grew our 7th tree together in Buddy Grove — 15 minutes, phones down, both showed up
  (the app uses this pattern with the real tree count in place of 7 —
  1st, 2nd, 3rd, 4th, and so on.)
- The Itch: restlessness at the moment you sit down to study and reach for your phone instead.
- Core action: start a shared focus session in 2 taps.
- Next step: the big button is Grow another tree with the same buddy.
- Paused text: "Paused as a sapling — grow it next time."
- Premium placeholder button: "Premium — $4.99 per month, coming later."

## The rules this build follows

- The tree never dies. There is no streak, no loss, no penalty language
  and no guilt text anywhere in the app.
- No random or variable rewards, no endless feed, no fake lock-in.
- No ads, no analytics, no accounts, no chat, no contacts access, no
  location, no public profiles.
- Solo lengths: 10, 15 and 25 minutes. Plus one clearly labelled test
  length, "Quick test — 15 seconds", so the whole loop can be tried fast.
- Pairing codes are exactly 6 uppercase letters from an alphabet with no
  confusing characters (no O, I or L; digits are not used at all, so
  nothing can be mixed up with 0 or 1).

## What is faked or test-only in version 0

- **Buddy mode is a same-device demo**, labelled on screen as "Buddy demo
  on this device — two-phone sync comes later". Player A makes a code,
  Player B types it on the same device, both tap their own Ready button,
  and each player has their own Stop button. Two-phone sync (Supabase in
  the plan) is not in this build; there is no server at all.
- **Premium is a placeholder button only.** Tapping it shows a note that
  premium is not on sale in this test build. No payment exists.
- **The 15-second length is a test length**, labelled as one wherever it
  appears. It is not a real focus length.
- The share card is drawn in code on a canvas; the download button saves
  a PNG (Portable Network Graphics) picture and the copy button copies
  the share text. There is no image service and no system share sheet in
  a plain web page.

## Files

- `index.html` — all markup, styles and page wiring; loads `game.js`.
- `game.js` — pure game logic (sessions, pairing, grove, storage
  helpers). Loads in Node for tests and in the browser as
  `window.BuddyGrove`. It touches no DOM and no storage directly.
- `tests/run-tests.mjs` — Node tests: session maths, buddy maths,
  pairing code format over 500 codes, ordinals and share text, save/load
  round-trip, growth fraction, and the exact plan texts.

## Store steps (later, from the plan — not done in v0)

1. Build the store app with Expo and test in Expo Go and the web build.
2. Make store builds with Expo Application Services (EAS) cloud builds —
   no local Xcode install.
3. Google Play: $25 one time; new personal accounts need a closed test
   with at least 12 testers opted in continuously for 14 days before
   applying for production access.
4. Apple App Store: $99 per year for the Apple Developer Program; submit
   through App Store Connect.
First-year store fees together: $124. Store cut is 15% for small
developers in the small business programs, otherwise 30%. Most apps earn
little — this only earns if pairs actually return together.
