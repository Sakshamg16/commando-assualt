# Research and reconstruction notes

Research date: 14 September 2026. The user confirmed **Commando Assault**, not Commando 3, and accepted newly created sprites with a relatively similar appearance.

## References

- [Miniclip's original developer listing on Kongregate](https://www.kongregate.com/en/games/miniclip/commando-assault) confirms WASD movement, mouse aiming/firing, Q/E or wheel weapon switching, double S to descend, and Space to dispatch troops.
- [Free Games Explorer — Commando Assault Game](https://www.youtube.com/watch?v=KKCGw8W34WE), 2014. Visually inspected the menu, first grassland front, unit bar, health/money display, barbettes and vehicles.
- [LogixGenic — Commando Assault (Full Game)](https://www.youtube.com/watch?v=W-mOaYlAmWo), 2019. Mission chapter starts: 00:17, 08:42, 23:30, 48:56, 1:21:02. Inspected gameplay from all five settings, including stacked snow platforms, the dark industrial interior, volcanic combat and snowy final front.
- [Commando Assault reference](https://commando2.fandom.com/wiki/Commando_Assault): campaign structure, boss lists, funds, reinforcements and costs.
- [Weapon roster](https://commando2.fandom.com/wiki/List_of_Weapons): Flash-era mission loadouts and special pickups. Some indexed variants describe the later Steam collection; this recreation follows the Flash list with Double-barreled shotgun, Big Lester, Metal Driller and Kee-Jerk Terminator.
- Specific behaviors cross-checked: [ALX-W30 electricity](https://commando2.fandom.com/wiki/ALX-W30), [Dragon Destructor explosive penetration](https://commando2.fandom.com/wiki/Dragon_Destructor), [C25 Marrugo homing](https://commando2.fandom.com/wiki/C25_Marrugo), [Dominator triple missiles](https://commando2.fandom.com/wiki/Dominator), [Big Lester twin machinegun fire](https://commando2.fandom.com/wiki/Big_Lester), [Metal Driller melee/thrust](https://commando2.fandom.com/wiki/Metal_Driller), [Kee-Jerk Terminator hybrid](https://commando2.fandom.com/wiki/Kee-Jerk_Terminator).

## Campaign reference mapping

| Mission | Setting | Fronts | Starting funds |
| --- | --- | --- | --- |
| 1 | Grassland battlefield, pink/purple sky and ochre earth | 1 | 20,000 |
| 2 | Snowy military front and firs | 2 | 30,000 |
| 3 | Military building with dark metal platforms | 3 | 40,000 |
| 4 | Volcano, lava and dark rocky platforms | 3 | 75,000 |
| Final Battle | Snow near volcanic mountains | 1 | 75,000 |

Reinforcements retain the documented 1,000 / 5,000 / 7,500 / 10,000 / 15,000 / 20,000 / 25,000 / 30,000 / 40,000 / 50,000 / 75,000 costs. Infantry/cavalry/motorcycle groups contain three units; armor and aircraft groups contain two.

## Original implementation choices

The world's exact geometry and combat numbers are authored for this engine. Defeat occurs when all allied HQs fall or the commando loses all lives. Destroy every enemy HQ to advance; the final mission additionally requires defeating the Samurai. Bosses arrive as the battle continues, so a fast early victory can avoid later reinforcements, as in a siege game.

The engine uses fixed 60 Hz updates, swept projectile collision, independent projectile travel, per-front ground AI, aircraft targeting, optional camera shake, authored procedural audio, and device-local save data. Practice mode is an added way to inspect all five missions immediately.

Art uses newly generated military cartoon raster sprites with dark outlines, exaggerated soldier proportions and detailed painted equipment. The provided bounds and alpha masks avoid atlas bleed. Backgrounds and ground materials are separately generated. All prompts are saved in `art-prompts/`.

Known departures: art and map coordinates are approximate; enemy timing and weapon balance are new; individual enemy attack animations are newly authored; soundtrack and effects are newly composed/synthesized rather than matched recordings.
