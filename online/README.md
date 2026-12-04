# Online multiplayer (0.18.1)

The browser and bundled Windows editions connect to the same server. The single-player game remains available without a server. A room supports 2–6 human travellers. The server uses the existing game engine and owns the random draws, rules, turns and private tickets. Public rooms are listed; private rooms are joinable by an eight-character code. Quick matchmaking fills a public room of the selected size and starts automatically. Room hosts can start non-matchmaking rooms with at least two travellers.

## Run the server

For release downloads, extract the server ZIP, install Node.js 22 or newer on the host, then run `npm start` inside the extracted Globetrotters-Server folder. The game and server source needed at runtime are included. Players do not need Node.js. The source checkout procedure below is for development.

On a machine with Node.js 22 or newer, clone this repository and run:

    npm run build:playtest
    npm run server

Open http://127.0.0.1:8787/ in a browser on the server machine. For other computers, run with HOST=0.0.0.0 and PORT=8787 (set the environment variables in your operating system), and configure the firewall to allow the port on the intended network. Use the server's address in Online Multiplayer. For internet use, deploy behind an HTTPS reverse proxy with the port accessible only from the proxy. The GitHub Pages site is static and cannot host this service.

The server has no runtime npm dependencies. It stores live rooms in memory, expires them after two hours without activity, and loses them on server restart. Each seat has a cryptographically random credential saved locally for reconnection. A disconnected player's seat stays reserved; turns wait for that player. Do not share a seat credential. There is no account system, persistent world, ranked matchmaking, chat or automatic disconnected-player replacement yet.

Online games currently synchronize board state, actions and the travel log, rather than replaying the offline cinematic effects. The pause menu is local only. Online saves are maintained on the server and are not written into single-player checkpoints.

## Tests

    npm run test:online
    npm run test:online-browser

The latter requires Playwright and Chromium. The release workflow runs both tests, offline regression tests and the bundled Windows checks before publishing.
