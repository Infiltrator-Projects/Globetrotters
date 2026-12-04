# Online multiplayer (0.19.3)

The browser and bundled Windows editions connect to the same server. The single-player game remains available without a server. A room supports 2–6 human travellers. The server uses the existing game engine and owns the random draws, rules, turns and private tickets. Public rooms are listed; private rooms are joinable by an eight-character code. Quick matchmaking fills a public room of the selected size and starts automatically. Room hosts can start non-matchmaking rooms with at least two travellers.

## Host friends from Windows

1. Extract the official Windows ZIP and launch Globetrotters.exe.
2. Choose Online multiplayer, enter your traveller name and room size, and click Host internet game.
3. Wait for the app to verify the temporary HTTPS address. Click Copy invitation link and send it to friends.
4. Friends open the link, enter a traveller name, and select Join by code. The room code and server are already filled. Desktop players can paste the entire invitation into the game server address field.
5. Click Start game when everyone has joined. Keep the host game running. Stop hosting or quit to end the room.

The Windows application includes a private loopback server and Cloudflare's cloudflared 2026.11.2 (Apache-2.0), downloaded from the official release and SHA-256 verified during packaging. It creates an outbound Quick Tunnel; no incoming router ports, domain or Cloudflare account are required. Hosting automatically negotiates the tunnel transport, retries once using HTTP/2 on eligible startup failures, and reports the tunnel's actual error. The release tests exercise internet hosting from the extracted Windows executable itself. Quick Tunnels are intended for temporary testing, have no uptime guarantee, and get a new address on restart. Internet connectivity and access to Cloudflare are required. Only the game service is exposed, not your PC's other services. The room code is the invitation secret; share it only with intended players. Host local test is available for testing on the same computer without internet. The browser cannot start a native tunnel, but can join or use a separately hosted server.

## Run the server

For release downloads, extract the server ZIP, install Node.js 22 or newer on the host, then run `npm start` inside the extracted Globetrotters-Server folder. The game and server source needed at runtime are included. Players do not need Node.js. The source checkout procedure below is for development.

On a machine with Node.js 22 or newer, clone this repository and run:

    npm run build:playtest
    npm run server

Open http://127.0.0.1:8787/ in a browser on the server machine. For other computers, run with HOST=0.0.0.0 and PORT=8787 (set the environment variables in your operating system), and configure the firewall to allow the port on the intended network. Use the server's address in Online Multiplayer. For internet use, deploy behind an HTTPS reverse proxy with the port accessible only from the proxy. The GitHub Pages site is static and cannot host this service.

The server has no runtime npm dependencies. It stores live rooms in memory, expires them after two hours without activity, and loses them on server restart. Each seat has a cryptographically random credential saved locally for reconnection. A disconnected player's seat stays reserved; turns wait for that player. Do not share a seat credential. There is no account system, persistent world, ranked matchmaking, chat or automatic disconnected-player replacement yet.

Online games replay authoritative dice, Adventure cards, rewards and travel using each client's own popup preferences. Follow the current traveller, pin a particular player, or choose Free camera in the online action panel. The server retains 32 recent actions for catch-up; reconnecting starts from the latest board. The pause menu is local only. Online saves are maintained on the server and are not written into single-player checkpoints.

## Tests

    npm run test:online
    npm run test:online-browser

The latter requires Playwright and Chromium. The release workflow runs both tests, offline regression tests and the bundled Windows checks before publishing.
