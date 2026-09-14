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
- Jack and Mary, with idle, six running frames, crouch, jumping, aiming, firing, hit reactions, and defeat effects.
- Eleven purchasable reinforcement groups: riflemen, assault soldiers, bazooka operators, cavalry, motorcycles, armored cars, medium tanks, heavy tanks, assault guns, VTOL fighters, and VTOL bombers.
- Twenty-three named weapons plus the combat knife; mission loadouts and four special weapon pickups. Includes electrical projectiles, tracking missiles, penetrating explosive shells, shotguns, machine guns, grenade volleys, drill thrust, and combined gun/rocket fire.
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
| Change weapon | Q/E, mouse wheel, or 1–6 |
| Deploy selected squad | Space |
| Select reinforcement | Click its card; AUTO selects strongest affordable group |
| Deploy by mouse | Double-click its card |
| Pause | Escape or P |
| Mute / full screen | M / F |

This version targets desktop keyboard and mouse play. A browser requires an initial interaction before it can play audio.

## Source layout

- `dist/index.html`, `dist/style.css`: game menus, mission briefing, armory, controls and settings.
- `dist/app.js`: input, UI, save data and the game loop.
- `dist/simulation.js`: movement, squads, weapons, collisions, combat economy, waves, bosses and mission outcomes.
- `dist/render.js`, `dist/assets.js`: drawing, animation, measured atlas cropping and effects.
- `dist/audio.js`: original procedural score and sound effects.
- `dist/data.js`: mission, weapon, unit, boss and difficulty definitions.
- `dist/assets/`: all runtime art and measured crop metadata. No game asset is referenced from outside the project.
- `docs/art-prompts/`: exact image-generation prompts; built-in ImageGen was used.
- `docs/research.md`: reference sources and reconstruction decisions.
- `tests/`: deterministic gameplay checks.

## Verification

```sh
npm test
npm run check
node scripts/balance.mjs
```

The optional `scripts/render-art.mjs` produces offline battlefield images through the same Canvas renderer. It needs `@napi-rs/canvas` (the path to an installed module can be passed as its first argument).

## Reconstruction scope

This is new code and new artwork. It does not embed the original Flash game or redistribute its extracted sprites, soundtrack, or code. Mission themes, front counts, controls, unit categories, costs/cohort counts and weapon names are reference-based. Exact coordinates, damage values, timing, enemy wave composition and music are newly authored; this is not a frame-identical or physics-identical archival restoration. The enemy roster includes officers, traitors, swordsmen, swordmasters, karate fighters, boxers and patrolmen alongside the infantry and vehicle forces.
