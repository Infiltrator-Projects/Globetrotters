# Globetrotters — Godot 4 development build

This is a real source project for a Windows-capable Godot 4 game. It is an **incomplete development build**, not a finished or authenticated digital edition of the 1984 board game.

## Run
1. Install Godot 4.2+.
2. Extract this folder.
3. Open `project.godot` in Godot.
4. Press F6/F5 (Play).

No Godot executable is installed in the build environment, so the project has not been engine-compiled or runtime-tested here.

## Implemented in source
- Two-to-six player game-state setup (the current UI starts with two).
- 12-outcome movement die: 1–10, X, airplane.
- Overland graph path search and legal destination list.
- Work for $200 and turn-ending action.
- $300 allowance on later turns, with manual claim control.
- 70 transcribed ticket pairs and shuffled ticket deck.
- Draw a free ticket on airplane face.
- Buy one ticket for $200; sell a ticket for $100.
- Basic air-ticket use guard (requires red-dot departure; complete original city map still absent).
- Basic landing costs, Wasteland ticket surrender, Tropical Island Special Memory.
- Player cash, tickets, keys, memories, game log and Jackpot state.
- Basic city/continent KEY and Memory helper methods.
- Endgame trigger/check helper.
- Clear separation between game engine and UI.

## Still not complete
The original board's full location inventory, red-dot locations, land/water route edges and continent chart are not digitised in this project. The visible network is an illustrative test fixture, **not original board data**. The complete original 60 Adventure card texts/effects are also not transcribed. Therefore this build cannot yet truthfully be called a faithful, complete Globetrotters recreation.

Not yet implemented to complete-rule standard:
- Original board rendering and exact route network.
- Original 60 Adventure cards and both decks.
- Full adventure choice/deferral/travel-bonus resolution.
- Correct forced-movement choice after bump, failed challenge or Jackpot loss.
- Water routes / Cruise Island two-turn state.
- Full ticket endpoint air travel and ticket pair purchase timing.
- KEY challenges, continent KEY transfers, complete Special Memory chart.
- Jackpot gambling and its full asset transfers/reset logic.
- Complete bankruptcy, deportation and turn-order corner cases.
- Full endgame race and win verification.
- AI opponents, online multiplayer, save/load, settings, both complete visual editions.
- Automated tests and engine-verified build.

## Source integrity
Where original content is not established, the game labels it as missing or uses a clearly named test fixture. Do not silently substitute invented routes or Adventure card wording and call it original.
