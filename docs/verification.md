# Gameplay revision verification

Verified 15 September 2026. Run `npm test`, `npm run check` and `npm run balance:check` from the project directory.

## Automated checks

All 43 deterministic tests pass. Coverage includes every mission/front jump, visible landing surfaces, sustained drill thrust, swept collision, every weapon, ownership and inventory replacement, enemy aim locking, crouch evasion, finite firing ranges, tower health, armor penetration, mixed waves, complete highlighted deployment waves and their single total charge, respawns and all five victory conditions. Large armies cannot evict live HQs during debris cleanup. New checks cover all eleven unit types across front boundaries, projectile and blast isolation, tower pattern order/aim/recovery, shield flanking and guard breaks, medic treatment and interruption, death cues/ejected equipment, low-health heartbeat timing, the six-slot mouse selector, and reinforcement routing to active fronts.

The static check validates eleven JavaScript modules and their local imports, fifteen PNG images, 207 atlas cells, local entrypoint references and the existing hosting manifest. This static project has no dependency installation or compilation step.

## Current campaign comparisons

The fixed scripted controller uses normal funds, health, ammunition, rewards, movement, and deployment rules. It gets no extra resources or invulnerability. It collects supplies, switches weapons, follows armor, changes fronts, crouches/jumps, and dodges marked mortar impact zones. It is a simple repeatable policy, not an expert human player.

| Mission | Recruit with army (seed 91) | Lives left | Regular with army | Regular without army |
| --- | --- | --- | --- | --- |
| 1 | Victory at 3:15 | 3 | Victory at 5:56 | Defeat at 2:47 |
| 2 | Victory at 5:02 | 3 | Defeat at 5:22 | Defeat at 1:55 |
| 3 | Victory at 12:52 | 1 | Defeat at 4:27 | Defeat at 1:46 |
| 4 | Victory at 8:53 | 2 | Defeat at 4:55 | Defeat at 1:49 |
| 5 | Victory at 5:12 | 1 | Defeat at 3:19 | Defeat at 1:51 |

Regular uses the previous fixture seeds: 91, 42, 42, 91, 91. This revision deliberately raises difficulty: the same controller now loses later Regular missions instead of clearing all five. Those defeats are retained in the report; they are not presented as victories or proof of human playability. Recruit still clears the entire campaign, including the mandatory Warlord Samurai. Deployed troops contribute 49–90% of total damage in the Recruit clears and 65–74% in the supported Regular runs.

The old all-Regular-victories assertion was replaced to reflect the user's requested difficulty increase. `npm run balance:check` now asserts five complete Recruit victories, an introductory Regular victory, substantial army contribution, greater supported combat progress/survival in each Regular mission, and five unsupported Regular defeats. It writes all 15 unaltered scenario results to `artifacts/balance-report.json`. These are deterministic probes, not a population estimate or a substitute for human difficulty feedback.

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
