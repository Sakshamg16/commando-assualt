# Gameplay revision verification

Verified 15 September 2026. Run `npm test`, `npm run check` and `npm run balance:check` from the project directory.

## Automated checks

All 37 deterministic tests pass. Coverage includes every mission/front jump, visible landing surfaces, sustained drill thrust, swept collision, every weapon, ownership and inventory replacement, enemy aim locking, crouch evasion, finite firing ranges, tower health, armor penetration, mixed waves, complete highlighted deployment waves and their single total charge, respawns and all five victory conditions. Large armies cannot evict live HQs during debris cleanup. New checks cover all eleven unit types across front boundaries, projectile and blast isolation, tower pattern order/aim/recovery, shield flanking and guard breaks, medic treatment and interruption, death cues/ejected equipment, low-health heartbeat timing, the six-slot mouse selector, and reinforcement routing to active fronts.

The static check validates nine JavaScript modules, fifteen PNG images, 207 atlas cells, local entrypoint references and the existing hosting manifest. This static project has no dependency installation or compilation step.

## Complete siege comparisons

The fixed scripted policy collects rewards, conserves ammunition, selects weapons, crouches/jumps, changes fronts to support its troops, and spends normal battle funds. It also dodges marked mortar impact zones, stays behind armor and avoids walking into a live HQ to pursue a target behind it. It receives no extra funds, health, damage, unlocked weapons or invulnerability. Army-disabled runs use the same aiming, loot and weapon logic; they do not deploy or follow friendly units between fronts.

| Mission | Seed | With army | Time | Waves deployed | Damage from deployed units | Without army |
| --- | --- | --- | --- | --- | --- | --- |
| Grassland | 91 | Victory, 2 lives left | 3:57 | 3 | 71% | Defeat at 3:00 |
| Frozen | 42 | Victory, 3 lives left | 3:48 | 3 | 93% | Defeat at 2:03 |
| Military Complex | 42 | Victory, 3 lives left | 7:36 | 6 | 80% | Defeat at 2:02 |
| Volcanic | 91 | Victory, 1 life left | 6:41 | 6 | 84% | Defeat at 3:36 |
| Final Battle | 91 | Victory, 3 lives left | 3:19 | 4 | 79% | Defeat at 2:24 |

These are reproducible regression fixtures, not a population estimate or proof that every human must deploy. Difficulty remains sensitive to positioning, ammo and deployment choices. The final battle check includes defeating the Warlord Samurai.

`npm run balance:check` writes the complete results to `artifacts/balance-report.json`. The five victories and five unsupported comparison outcomes are asserted.

## Rendering and browser contracts

Offline rendering uses the actual Canvas game renderer and local sprite atlases. Inspected the revised projectiles, minimap, hover weapon selector, jump apex and mission battlefields. Additional renders show both commando rigs aiming left/right/up/down with recoil, food/ammo pickups, the new enemy roles and low-health treatment. Images can be regenerated with `scripts/render-art.mjs` and a local `@napi-rs/canvas` installation. The bottom deployment controls are DOM content and are therefore absent from the offline canvas images.

The local browser's WebMCP surface registered all five intended tools with their schemas and annotations. Checked mission start, deployments and fund deduction, pause/resume, owned-weapon selection and read-back. After the full-wave correction, the $20,000 preview reported six types and 17 units; the deployment charged $20,000 once and the read-back showed all 17 allied units and one wave deployed. Selecting an empty weapon slot, starting an invalid mission and deploying while paused failed intentionally; funds, inventory and paused time remained intact. This was a focused tool contract check, not a full manual browser playthrough.

The original footage was inspected at the timestamps in `research.md`. Geometry, combat numbers and attack timing remain authored reconstruction choices; no frame-perfect or original-source equivalence is claimed.

## Previous browser check — 14 September 2026

On the local preview, started Mission 3 in practice mode, opened the large current-weapon panel by mouse, selected MC-5 Defender, and pressed Space. The read-back confirmed 23 allied units from nine highlighted types for one $40,000 wave, followed by a successful pause. No campaign progress was modified. This was a focused live interaction check, not a complete manual run through all five missions. Original synthesized audio code was reviewed; it was not compared to an original audio recording.


## Spacing and death revision — 15 September 2026

The six new tests cover mirrored fort separation and camera limits, the full infantry death sequence, explosive versus bullet knockback and impact direction, single landing cues and front-local settling, player death/input/loot/respawn state, aircraft crashes, and removal of a captured HQ’s reinforcement share. Cosmetic landing particles use a separate random stream from combat.

Inspected fresh offline renders of all eight infantry identities at six times, a commando death within the actual battlefield, and all fort positions across three fronts. Six consistent generated identities use five death poses; the grenadier, medic and melee enemies use articulated original sprites. Background clipping uses the existing atlas mask mechanism and the bitmap remains unchanged.

All original balance fixture seeds were retained. Enemy health and damage were preserved; wave intervals increased by 40% for the longer march, and destroying an HQ now removes its front’s reinforcement share instead of redistributing it. No new browser interaction testing was performed for this revision. The new landing sound cue was validated in simulation and syntax checks; no listening comparison or replacement soundtrack is claimed.
