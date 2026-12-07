# Commando Assault

A desktop browser fan recreation of the Miniclip game. Lead a commando across five battlefields, collect weapons and deploy an army to destroy the enemy headquarters on each front. The last mission also requires defeating the Warlord Samurai. The project includes original sprites, animations, music and effects.

## Run locally

1. Install Node.js 20.11 or newer with npm. Use a current desktop browser, keyboard and mouse.
2. Download and extract the project, or clone it. Open a terminal in the folder containing `package.json`.
3. Start the local server.

   ```sh
   npm start
   ```

4. Open [the local game](http://127.0.0.1:4173/), choose **Deploy to the front**, select a difficulty, then **Start mission**. **Mission Select → Practice** lets you try any mission without changing campaign progress.

The server uses Node's standard library. You can run `node serve.mjs` directly. Everything needed for play is included in the checkout, so you can play offline. No package installation, build command, account, API key or Sites service is required.

Press **Ctrl+C** in the terminal to stop the server. If the port is busy, run `npm start -- 4174` and open the address it prints. Use the HTTP address when playing, since the browser loads modules and sprite maps over HTTP. Progress and volume settings are stored in the browser for that address. Changing browser, hostname or port starts with a separate save.

If you already have Python 3, you can also play with `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist` from the project directory. Use Node.js for the automated tests.

## Controls

| Action | Keyboard or mouse |
| --- | --- |
| Move | A/D or left/right arrows |
| Jump on this front | W or up arrow |
| Climb to the next front | Tap W or up twice in quick succession |
| Crouch / drop a front | Hold S or down to crouch, double tap to drop |
| Aim and fire | Point and hold the left mouse button |
| Switch gun | Mouse wheel, Q/E, Control, 1–6, or the weapon selector in the HUD |
| Deploy | Space sends every highlighted tier for the displayed total price |
| Choose troops | Click a tier or use AUTO to select the strongest affordable wave |
| Pause / resume | Escape or P |
| Mute / fullscreen | M / F |

Start with a pistol, rifle and knife. Damage an enemy before it dies to earn its bounty and eligible pickups. Troops fight on their own front. Your gun does full damage against a fort when friendly troops are within that fort's range. Bosses first become eligible at 2½ minutes and share one reinforcement timer across all fronts. Listen for the alarm and look for **B** on the map.

## How the game runs

The playable source lives in `dist/`. JavaScript ES modules drive a fixed 60 Hz simulation, Canvas 2D draws the scene, and Web Audio synthesizes the soundtrack and effects. A static HTTP server can serve the contents of this directory at its root or under a project subdirectory.

| File or directory | Purpose |
| --- | --- |
| `dist/data.js` | Missions, difficulties, weapons, unit rosters and fortifications |
| `dist/simulation.js` | Movement, targeting, damage, reinforcements, rewards and mission outcomes |
| `dist/app.js` | Input, menus, campaign saves and the browser game loop |
| `dist/render.js`, `dist/actor-renderer.js`, `dist/assets/` | Battlefield, characters, sprite sheets and frame maps |
| `dist/audio.js` | Music and sound effects |
| `tests/`, `scripts/balance.mjs` | Combat regressions and a deterministic player controller |

## Verify a checkout

Run these commands from the same directory as `package.json`.

```sh
npm test
npm run check
npm run balance:check
```

The first two commands check gameplay rules, module imports and asset files. The third runs 40 full mission simulations. It plays every mission on all three difficulties with two fixed seeds, then compares a solo player and an unattended starting army on Regular. It writes the outcomes, elapsed game times, damage contributions, funds and surviving headquarters to `artifacts/balance-report.json`. A run ends at victory or defeat, with a 20-minute simulated time limit to catch stalemates.

For an individual run, use `node scripts/balance.mjs regular army 3`. The arguments are difficulty (`recruit`, `regular`, `veteran`), reinforcement policy (`army` or `solo`), and mission number (1–5). See [verification notes](docs/verification.md) for measured results and test limits, and [research notes](docs/research.md) for the original game references.
