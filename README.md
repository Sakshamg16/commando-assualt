# Commando Assault

A standalone browser recreation of the 2010 Miniclip Flash game, built with a deterministic JavaScript combat simulation, Canvas 2D, newly generated sprite artwork, and original Web Audio music/effects.

## Play locally

Requires Node.js 20.11 or newer. No application dependencies or installation are required.

```sh
npm start
```

Open http://127.0.0.1:4173. The static `dist/` directory can also be served by any ordinary HTTP server.

## Included

- Five playable missions: Grassland Front, Frozen Front, Military Complex, Volcanic Siege, and The Last Stronghold.
- One, two, three, three, and one combat fronts respectively; allied and enemy headquarters and four barbettes per side per front.
- Jack and Mary, with articulated shoulders, elbows and wrists, measured weapon grips, stride/crouch poses, recoil, muzzle flashes and ejected casings. Fatal hits now have recoil, collapse, airborne and grounded poses; explosives throw bodies farther and aircraft crash into wrecks. The commando remains visible before respawning.
- Eleven reinforcement tiers: riflemen, assault soldiers, bazooka operators, cavalry, motorcycles, armored cars, medium tanks, heavy tanks, assault guns, VTOL fighters, and VTOL bombers.
- Space dispatches every highlighted troop type together. The selected tier price buys the whole wave: the $20,000 wave sends 17 units across six types; the $75,000 wave sends all 27 units across eleven types.
- Twenty-three named weapons plus the combat knife. Begin with the mission's pistol and rifle; earn stronger guns from defeated troops, vehicles, barbettes and bosses. Five firearm slots plus a retained knife; collecting into a full rack replaces the equipped firearm (or the last slot if the knife/pistol is selected).
- Distinct electrical bolts, player-only tracking missiles, penetrating explosive shells, shotgun spreads, machinegun tracers, grenade volleys, limited drill thrust and combined gun/rocket fire. Enemy shots have finite travel and commit to their direction before firing.
- Fortified towers resist small arms and outrange basic rifles. Mixed enemy formations, armor and aircraft require a sustained push with deployed troops; health and ammo rewards support that push.
- Four progressive tower attacks per front: aimed cannon bursts, suppressive sweeps, marked mortar barrages and alternating rocket/plasma volleys.
- All five battlefields span 5,200 world units, with 420 units between neighboring towers on both sides and 1,680 units between the leading forts. Enemy wave timing accounts for the longer siege without reducing unit health or damage.
- Shield troopers with breakable directional guards, ballistic grenadiers, interruptible field medics and flame troopers with volatile fuel packs. New deployments concentrate on active fronts; existing troops, their shots and their explosions cannot attack another front.
- Food and cartridge pickups, a low-health vignette and heartbeat, distinct infantry death voices and vehicle destruction sounds. A larger three-part HUD shows health/funds, the current gun/ammo and the map; hover or click the gun to open the weapon selector.
- Seven boss types: Armored Helicopter, Sling Raider, Doomtraxx, Machinegun Robot, Crabocolypse, Hell Bearer, and Warlord Samurai.
- Recruit, Regular, and Veteran difficulty; campaign unlocks and scores saved on this device; practice mode makes every mission immediately available.
- Original layered music with five mission arrangements, weapon effects, explosions, pickups, alerts, separate volume controls, mute, and full screen.

## Controls

| Action | Control |
| --- | --- |
| Move | A/D or left/right arrows |
| Jump | W or up arrow |
| Crouch / drop to lower front | S/down; tap twice to drop |
| Aim / shoot | Mouse / left click |
| Change weapon | Control, Q/E, mouse wheel, 1–6, or hover/click the current gun and choose a slot |
| Deploy all highlighted troops | Space |
| Choose highest reinforcement tier | Click its card; AUTO highlights the full affordable wave |
| Deploy wave by mouse | Double-click a tier card or click the deployment prompt |
| Pause | Escape or P |
| Mute / full screen | M / F |

This version targets desktop keyboard and mouse play. A browser requires an initial interaction before it can play audio.

## Source layout

- `dist/index.html`, `dist/style.css`: game menus, mission briefing, armory, controls and settings.
- `dist/app.js`: input, UI, save data and the game loop.
- `dist/simulation.js`: movement, squads, weapons, collisions, combat economy, waves, bosses and mission outcomes.
- `dist/render.js`, `dist/actor-renderer.js`, `dist/combat-geometry.js`, `dist/assets.js`: drawing, animation, measured atlas cropping and effects.
- `dist/audio.js`: original procedural score and sound effects.
- `dist/death-animation.js`: cosmetic corpse trajectories, ground impacts and pose timing.
- `dist/data.js`: mission, weapon, unit, boss and difficulty definitions.
- `dist/assets/`: all runtime art and measured crop metadata. No game asset is referenced from outside the project.
- `docs/art-prompts/`: exact image-generation prompts; built-in ImageGen was used.
- `docs/research.md`: reference sources and reconstruction decisions.
- `tests/`: deterministic gameplay checks.

## Verification

```sh
npm test
npm run check
npm run balance:check
```

The optional `scripts/render-art.mjs` produces offline battlefield images through the same Canvas renderer. It needs `@napi-rs/canvas` (the path to an installed module can be passed as its first argument).

The balance check compares complete sieges with and without deployments using a fixed scripted policy. `node scripts/balance.mjs regular army 3` runs an individual mission diagnostically; see `docs/verification.md` for the scope and limits of these checks.

## Reconstruction scope

This is new code and new artwork. It does not embed the original Flash game or redistribute its extracted sprites, soundtrack, or code. Mission themes, front counts, controls, unit categories, costs/cohort counts and weapon names are reference-based. Exact coordinates, damage values, timing, enemy wave composition and music are newly authored; this is not a frame-identical or physics-identical archival restoration. The enemy roster includes officers, traitors, swordsmen, swordmasters, karate fighters, boxers and patrolmen alongside the infantry and vehicle forces.
