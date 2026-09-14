# Gameplay revision verification

Verified 14 September 2026. Run `npm test`, `npm run check` and `npm run balance:check` from the project directory.

## Automated checks

All 23 deterministic tests pass. Coverage includes every mission/front jump, visible landing surfaces, sustained drill thrust, swept collision, every weapon, ownership and inventory replacement, enemy aim locking, crouch evasion, finite firing ranges, tower health, armor penetration, mixed waves, complete highlighted deployment waves and their single total charge, respawns and all five victory conditions. Large armies cannot evict live HQs during debris cleanup.

The static check validates six JavaScript modules, eleven PNG images, 108 atlas cells, local entrypoint references and the existing hosting manifest. This static project has no dependency installation or compilation step.

## Complete siege comparisons

The fixed scripted policy collects rewards, conserves ammunition, selects weapons, crouches/jumps, changes fronts to support its troops, and spends normal battle funds. It receives no extra funds, health, damage, unlocked weapons or invulnerability. Army-disabled runs use the same aiming, loot and weapon logic; they do not deploy or follow friendly units between fronts.

| Mission | Seed | With army | Time | Waves deployed | Damage from deployed units | Without army |
| --- | --- | --- | --- | --- | --- | --- |
| Grassland | 91 | Victory, 2 lives left | 3:08 | 3 | 78% | Defeat at 1:38 |
| Frozen | 42 | Victory, 3 lives left | 2:14 | 2 | 90% | Defeat at 1:52 |
| Military Complex | 42 | Victory, 2 lives left | 8:43 | 10 | 72% | Defeat at 2:58 |
| Volcanic | 91 | Victory, 3 lives left | 3:12 | 5 | 89% | Defeat at 2:55 |
| Final Battle | 91 | Victory, 3 lives left | 2:31 | 4 | 81% | Defeat at 2:35 |

These are reproducible regression fixtures, not a population estimate or proof that every human must deploy. Difficulty remains sensitive to positioning, ammo and deployment choices. The final battle check includes defeating the Warlord Samurai.

`npm run balance:check` writes the complete results to `artifacts/balance-report.json`. The five victories and five unsupported comparison outcomes are asserted.

## Rendering and browser contracts

Offline rendering uses the actual Canvas game renderer and local sprite atlases. Inspected the revised projectiles, minimap, weapon rack, jump apex and mission battlefields. Images can be regenerated with `scripts/render-art.mjs` and a local `@napi-rs/canvas` installation. The bottom deployment controls are DOM content and are therefore absent from the offline canvas images.

The local browser's WebMCP surface registered all five intended tools with their schemas and annotations. Checked mission start, deployments and fund deduction, pause/resume, owned-weapon selection and read-back. After the full-wave correction, the $20,000 preview reported six types and 17 units; the deployment charged $20,000 once and the read-back showed all 17 allied units and one wave deployed. Selecting an empty weapon slot, starting an invalid mission and deploying while paused failed intentionally; funds, inventory and paused time remained intact. This was a focused tool contract check, not a full manual browser playthrough.

The original footage was inspected at the timestamps in `research.md`. Geometry, combat numbers and attack timing remain authored reconstruction choices; no frame-perfect or original-source equivalence is claimed.
