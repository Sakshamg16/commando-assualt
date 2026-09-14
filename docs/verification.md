# Gameplay revision verification

Verified 14 September 2026. Run `npm test`, `npm run check` and `npm run balance:check` from the project directory.

## Automated checks

All 31 deterministic tests pass. Coverage includes every mission/front jump, visible landing surfaces, sustained drill thrust, swept collision, every weapon, ownership and inventory replacement, enemy aim locking, crouch evasion, finite firing ranges, tower health, armor penetration, mixed waves, complete highlighted deployment waves and their single total charge, respawns and all five victory conditions. Large armies cannot evict live HQs during debris cleanup. New checks cover all eleven unit types across front boundaries, projectile and blast isolation, tower pattern order/aim/recovery, shield flanking and guard breaks, medic treatment and interruption, death cues/ejected equipment, low-health heartbeat timing, the six-slot mouse selector, and reinforcement routing to active fronts.

The static check validates eight JavaScript modules, fourteen PNG images, 172 atlas cells, local entrypoint references and the existing hosting manifest. This static project has no dependency installation or compilation step.

## Complete siege comparisons

The fixed scripted policy collects rewards, conserves ammunition, selects weapons, crouches/jumps, changes fronts to support its troops, and spends normal battle funds. It also dodges marked mortar impact zones, stays behind armor and avoids walking into a live HQ to pursue a target behind it. It receives no extra funds, health, damage, unlocked weapons or invulnerability. Army-disabled runs use the same aiming, loot and weapon logic; they do not deploy or follow friendly units between fronts.

| Mission | Seed | With army | Time | Waves deployed | Damage from deployed units | Without army |
| --- | --- | --- | --- | --- | --- | --- |
| Grassland | 91 | Victory, 2 lives left | 3:08 | 2 | 66% | Defeat at 2:27 |
| Frozen | 42 | Victory, 3 lives left | 3:21 | 3 | 85% | Defeat at 2:26 |
| Military Complex | 42 | Victory, 3 lives left | 6:50 | 8 | 80% | Defeat at 2:18 |
| Volcanic | 91 | Victory, 3 lives left | 4:07 | 6 | 86% | Defeat at 1:43 |
| Final Battle | 91 | Victory, 3 lives left | 3:18 | 5 | 81% | Defeat at 2:13 |

These are reproducible regression fixtures, not a population estimate or proof that every human must deploy. Difficulty remains sensitive to positioning, ammo and deployment choices. The final battle check includes defeating the Warlord Samurai.

`npm run balance:check` writes the complete results to `artifacts/balance-report.json`. The five victories and five unsupported comparison outcomes are asserted.

## Rendering and browser contracts

Offline rendering uses the actual Canvas game renderer and local sprite atlases. Inspected the revised projectiles, minimap, hover weapon selector, jump apex and mission battlefields. Additional renders show both commando rigs aiming left/right/up/down with recoil, food/ammo pickups, the new enemy roles and low-health treatment. Images can be regenerated with `scripts/render-art.mjs` and a local `@napi-rs/canvas` installation. The bottom deployment controls are DOM content and are therefore absent from the offline canvas images.

The local browser's WebMCP surface registered all five intended tools with their schemas and annotations. Checked mission start, deployments and fund deduction, pause/resume, owned-weapon selection and read-back. After the full-wave correction, the $20,000 preview reported six types and 17 units; the deployment charged $20,000 once and the read-back showed all 17 allied units and one wave deployed. Selecting an empty weapon slot, starting an invalid mission and deploying while paused failed intentionally; funds, inventory and paused time remained intact. This was a focused tool contract check, not a full manual browser playthrough.

The original footage was inspected at the timestamps in `research.md`. Geometry, combat numbers and attack timing remain authored reconstruction choices; no frame-perfect or original-source equivalence is claimed.

## Latest browser check

On the local preview, started Mission 3 in practice mode, opened the large current-weapon panel by mouse, selected MC-5 Defender, and pressed Space. The read-back confirmed 23 allied units from nine highlighted types for one $40,000 wave, followed by a successful pause. No campaign progress was modified. This was a focused live interaction check, not a complete manual run through all five missions. Original synthesized audio code was reviewed; it was not compared to an original audio recording.
