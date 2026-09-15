# Gameplay revision verification

Verified 15 September 2026. Run `npm test`, `npm run check` and `npm run balance:check` from the project directory.

## Automated checks

All 54 deterministic tests pass. Coverage includes every mission/front jump, visible landing surfaces, sustained drill thrust, swept collision, every weapon, ownership and inventory replacement, enemy aim locking, crouch evasion, finite firing ranges, tower health, armor penetration, mixed waves, complete highlighted deployment waves and their single total charge, respawns and all five victory conditions. Large armies cannot evict live HQs during debris cleanup. New checks cover all eleven unit types across front boundaries, projectile and blast isolation, tower pattern order/aim/recovery, shield flanking and guard breaks, medic treatment and interruption, death cues/ejected equipment, low-health heartbeat timing, the six-slot mouse selector, and reinforcement routing to active fronts.

The static check validates eleven JavaScript modules and their local imports, sixteen PNG images, 231 atlas cells, local entrypoint references and the existing hosting manifest. This static project has no dependency installation or compilation step.

## Current campaign comparisons

The fixed scripted controller uses normal funds, health, ammunition, rewards, movement, and deployment rules. It gets no extra resources or invulnerability. It collects supplies, switches weapons, follows armor, changes fronts, crouches/jumps, and dodges marked mortar impact zones. It is a simple repeatable policy, not an expert human player.

| Mission | Recruit with army (seed 91) | Lives left | Regular with army | Regular without army |
| --- | --- | --- | --- | --- |
| 1 | Victory at 3:10 | 3 | Victory at 4:36 | Defeat at 3:23 |
| 2 | Victory at 4:03 | 3 | Defeat at 5:04 | Defeat at 3:15 |
| 3 | Victory at 4:35 | 3 | Defeat at 9:02 | Defeat at 3:05 |
| 4 | Victory at 4:35 | 3 | Defeat at 6:14 | Defeat at 3:10 |
| 5 | Victory at 3:17 | 3 | Defeat at 3:04 | Defeat at 1:29 |

Regular uses the previous fixture seeds: 91, 42, 42, 91, 91. The final scripted policy clears all five Recruit missions and the introductory Regular mission. It loses the four later Regular missions, which remain demanding; those outcomes are reported as defeats, not evidence of human completion. Deployed troops contribute 70–92% of total damage in the Recruit clears and 66–83% in supported Regular runs. The mandatory Warlord Samurai is included in the final Recruit victory.

`npm run balance:check` passes the retained progression criteria: five Recruit victories, an introductory Regular victory, substantial army contribution, greater supported combat progress/survival in every Regular mission, and five unsupported Regular defeats. All 15 unaltered final scenario results are written to `artifacts/balance-report.json`. No fixture seeds or acceptance thresholds were changed. These deterministic probes are not a population estimate or a substitute for human difficulty feedback.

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

## Weapon, hit-feedback and difficulty revision — 15 September 2026

Six added tests exercise reduced allied armor damage and full cohorts; increasing tower/HQ/boss/army stats and wave pressure; actual player damage after caps; muzzle/trajectory agreement in both directions and every tower pattern; instantaneous ALX penetration, single damage application and fixed visual origin; and projectile/melee/splash hit reactions without input lock. All 43 tests pass.

Fresh offline sheets exercise seven fortification rigs at six angles, twelve representative weapon effects, and player feedback at impact, 0.06, 0.13 and 0.25 seconds. Buildings remain stationary while barrel assemblies rotate. The mortar trajectory solves against its moving muzzle and keeps the original target committed through a volley. Existing generated art is reused; no new bitmap or external dependency is required. Static validation covers all eleven modules and their imported local paths.

No browser gameplay QA was performed during this revision. Browser use was limited to the user-requested original gameplay research and the preview/deployment handoff. Reference inspection and its limits are recorded in `research.md`.


## Front controls, fort collisions and specialist enemies — 15 September 2026

Eleven additional tests cover W versus WW, the 280 ms tap window, top/front bounds and pausing, player visibility throughout climbs, clipping of neighboring fronts, exact tower-face projectile and ALX endpoints in both directions, marksman aim/interruption/retreat, raider strafing/ballistic satchels, infantry counterfire against low flying raiders, interruptible sapper planting, mine arming/fuse/jump/shoot counterplay, mine blast isolation, campaign appearances, and new identities settling on their original front after death. Updated the existing movement and explosive penetration expectations to match the requested controls and tower blocking. All 54 tests pass.

Offline inspection covers the occupied-front view, ordinary jump versus WW climb, three specialist identities in standing/stride/attack/impact/fall/landed poses, and all three new attacks together with mines. A detected hovering-raider gun/face overlap was corrected by matching the weapon pose to the tucked-leg hover stance. New atlas references and all 231 mapped cells pass static validation. No browser gameplay QA was performed in this revision.

The final campaign controller retains the previous strategy and fixture seeds. Its input adaptation sends two separate W presses to climb and permits ordinary defensive hops on every front. It still uses ordinary funds, health, ammunition, damage and player actions. The existing completion assertions are retained, so failures are reported rather than hidden by changing seeds or acceptance thresholds.


The new collider tests caught an explosion mismatch: projectiles could contact a widened tower edge while small blast radii still used the old narrower rectangle, reducing or even losing direct-hit damage. Projectiles and splash now use the same bounds, with a dedicated full-impact-damage regression test. Difficulty testing also caught identical capped heavy hits on Recruit and Regular; the cap now retains the selected damage multiplier. Regular's cap is unchanged.


All cosmetic variation (spark counts, smoke, shell casings, pose/death variation and pickup art variants) now uses a separate random stream. A 30-second mirrored combat regression with radically different cosmetic randomness produces identical entities, health, funds, loot decisions and combat RNG. This prevents visual changes from inadvertently changing balance through random-number consumption.


The final economy adjustment removes the quarter-rate combat-income penalty from deployed units; owned troops now earn the same damage income as the commando, while passive fortification income remains reduced. This funds replacements when the larger specialist roster and existing armored formations destroy a deployed wave. A dedicated regression checks player/army reward parity and reduced passive fort rewards. Weapon rewards still require kill drops and collection; no guns or army waves are granted for free.
