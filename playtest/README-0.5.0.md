# Globetrotters 0.5.0 — owner-board trace and movement effects

This branch preserves the tested board-and-animation revision separately from concurrent main-branch component art work. Open `playtest/Globetrotters.html` in a modern browser. The 140 named destinations, 212 intermediate spaces, 351 land links and 34 water routes form a first-pass transcription, not a certified 1:1 board. Original Adventure card effects remain provisional. Animations show actual game rolls and movement. Old saves must be restarted because the board graph changed. Local verification: 13 rule tests, 60 seeded games and Chromium interactions. Build with `node playtest/build.js`; run `npm run test:game` and `node playtest/browser_test.js` (Playwright installed).

Main retains its component-art changes; the separate branch has not been integrated with those changes or released via Pages.
