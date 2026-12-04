# Globetrotters 0.15.0 — Cinematic Game Feel Edition

Open `playtest/Globetrotters.html` in a modern browser for the offline playable edition. No server is needed. The title screen provides New Game, Continue Journey, Load Game and Options. Progress is automatically checkpointed after completed actions. Return to the main menu from Pause to resume the same journey later. A checkpoint is not written during an unfinished event sequence. Browser persistence depends on the host's localStorage support; export a save file for durable cross-device storage.

The interface now features a dedicated title screen, illustrated board artwork, restyled controls and distinct event dialogs for dice, cards, tickets, Keys, Memories, cash and losses. Event dialogs retain click-through acknowledgement. The Adventure text is still the current provisional playable instruction, not a finished transcription of the original deck. The 0.13.0 AI levels, pause clock, settings, keybinds, camera and original board graph are retained.

## Desktop application

Requires Node.js 22 and npm on a build machine. Run:

    npm install
    npm start

The game opens in an independent application window through Electron. Desktop-specific save/open dialogs and atomic checkpoint files in the application's user-data directory are supplied via the isolated preload bridge. Renderer Node integration is disabled. `npm run package:win` builds a Windows x64 portable executable; `npm run package:linux` builds an x64 AppImage. The included GitHub Actions desktop packaging workflow builds both targets. The executable binaries are NOT included in this archive. Electron could not be installed in the test environment; desktop integration and package configuration are source-level only and have not been runtime-verified. The game is not yet ported to a native 3D engine.

## Validation

`npm run test:game`: 13 rules tests, board structure, 60 baseline AI games and 16 mixed-skill games passed. `python playtest/browser_test_140.py`: title screen, setup, options, checkpoint/restore, pause, dice, Adventure and ticket dialogs passed in headless Chromium. Test uses a localStorage test double and DOM clicks for the software-rendered game screen; desktop persistence and real device performance remain unverified. Headless screenshots of the active game timed out, so only the title/setup/options screenshots are available. Original route verification and card transcription remain outstanding.

## 0.15.0 presentation update

The 0.14.0 browser checkpoint remains unchanged. New event ribbons, a separate object stage, illuminated reward effects, single animated dice rolls, Adventure card back-to-face transitions and animated ticket presentation use the actual game outcomes. All events still require acknowledgement. The 3D camera now uses time-based wheel zoom easing, cursor anchoring and short pan momentum; reduced-motion mode retains immediate controls. Tickets, AI, saved-game format, rules and route data are unchanged.

Validation: 13 rules tests, 60 baseline and 16 mixed-skill games; browser_test_140.py and browser_test_150.py passed. The new test verifies the wheel event and easing calculation, dice result and geometry, Adventure card face/back and ownership. Full-motion GPU rendering and frame-rate on target machines are not verified; the software-rendered full-motion test timed out. No compiled desktop binary is included.

## 0.16.0 — Board-first HUD

Compact portrait cards above the board, turn and Jackpot statistics in the top-right HUD, and map controls moved to Options > Display. Keyboard and mouse gestures remain available. Overhead view fits the entire board at 100% zoom. City Key labels combine the city name and ownership in a local badge rather than an independently placed plaque. The label algorithm penalises route crossings and avoids placing text over other names or movement markers; in dense areas the fallback can still require a leader that passes other features. Home and deportation-recovery destinations are explicitly distinguished. Options > Popups independently toggles event categories; Memories, Keys and challenges are enabled by default. Other events use non-modal feedback and the Travel Journal. Existing rules and route data are unchanged.

### Windows quick launch (no installation)

Extract the Windows portable launcher ZIP to a normal folder and double-click `Globetrotters.exe`. Keep `Globetrotters.html` beside the launcher. The x64 launcher opens an installed Microsoft Edge application window with no navigation bar or browser tabs. It requires Edge, does not bundle a rendering engine, and does not install or download anything. Keep the extracted folder in the same location for local automatic save recovery. The executable is unsigned and was cross-compiled and inspected as a Windows GUI PE; execution on Windows has not been verified. If it cannot launch, open `Globetrotters.html` directly. Source for the native launcher is in `desktop/portable-launcher/launcher.c`.

The full Electron Windows portable build (`npm run package:win`) remains the self-contained desktop target. It could not be built here because the Electron runtime download is unavailable. The Windows launcher is not a substitute for a fully bundled desktop game.

Validation: 13 rules tests, 60 baseline and 16 mixed-difficulty games passed. Browser regression `browser_test_160.py` passed: actual Return Home Adventure, separate deportation recovery, 140 city labels, ten nearby City Key badges, portrait HUD, default popup filters and persisted popup settings. Full-motion GPU performance and Windows launcher runtime are unverified.

## 0.17.0 — Compact board layout

Player portraits are inside the map frame in a shallow top strip, with location, home, cash and collection counts. This reserves room for the portraits instead of covering any city or deck. The action panel begins level with the map frame, above the event rail. Overhead mode uses direct SVG layout-size rendering and a fixed map viewport with cursor-centred wheel zoom; Find Player preserves overhead mode. City labels use a cleaner font and contrast treatment. Special Memory rewards and losses use the affected player's colour with contrast-aware star lettering. No changes to the game engine, routes or deck data.

Validation: 13 rule tests, 76 simulated games and browser_test_170.py / browser_test_170_layout.py passed, including actual Special Memory gain and loss for two different colours, overhead zoom, 140 city labels, ten nearby city Keys, Home fix, popup preferences and six-player layout at 1280x800. Full-motion 3D rendering performance remains unverified. The Windows QuickLaunch package uses the existing compiled Edge launcher; it is not a self-contained executable and Windows runtime is untested.

## Approved Windows desktop packaging

The 0.17.0 browser game is frozen byte-for-byte (SHA-256 `093f7e418b1d1701039d2455e2a0acf4b61b1893958033bcce27b1937fb4a661`). The Windows build workflow now packages the entire Electron runtime into an extract-and-run ZIP. Extract all files and double-click `Globetrotters.exe`; no separately installed browser or Node.js is needed. The package is unsigned. The release is gated on browser and actual Windows executable launch, checkpoint persistence and restart tests. The build has not been run locally because the runtime cannot be downloaded in this environment.

## Online multiplayer

Version 0.18.1 includes an authoritative multiplayer server with public rooms, private codes and quick matchmaking. See [server setup](online/README.md). A running server is required; GitHub Pages alone does not provide matchmaking.

### Host friends (0.19.0)

Use the Windows application's **Online multiplayer → Host internet game**, then send the generated invitation link. See [hosting instructions](online/README.md#host-friends-from-windows).
