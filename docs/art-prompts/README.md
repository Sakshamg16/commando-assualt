# Art generation record

All raster artwork was created with the built-in ImageGen tool. The text files in this directory retain the exact submitted prompts. No original game sprite sheets or soundtrack were extracted.

| Runtime asset | Prompt record |
| --- | --- |
| infantry.png | infantry.prompt.txt |
| vehicles.png | vehicles.prompt.txt |
| structures.png | structures.prompt.txt |
| weapons.png | weapons-corrected.generate.prompt.txt |
| enemies.png | enemies.prompt.txt |
| terrain.png | terrain.prompt.txt |
| mission1.png through mission5.png | matching mission1.prompt.txt through mission5.prompt.txt |

The original weapon prompt and subsequent edit prompts are preserved as design history. The final corrected sheet replaced the initial weapon image. Atlas JSON files measure the final PNGs; cell-local alpha masks keep adjacent silhouettes from bleeding into a frame. Enemy animation uses one reference height per row to maintain a consistent scale.


## Combat revision assets

Generated with the built-in ImageGen tool in three independent requests (no CLI fallback). Original generated pixels and alpha are preserved; crop metadata defines sprite frames.

- [Articulated infantry sheet](../../dist/assets/infantry-rig.png): eight identities, four body poses and two limb pieces each (48 cells).
- [Loot sheet](../../dist/assets/loot.png): four food items and four ammunition pickups (8 cells).
- [Fortifications sheet](../../dist/assets/fortifications.png): four tower tiers, three HQs and a riot shield (8 cells).
- [Exact final prompt set](combat-revision.json).

Saved in `/Users/saksham/Code/blender/commando-assaults/dist/assets/`; prompt set in `/Users/saksham/Code/blender/commando-assaults/docs/art-prompts/combat-revision.json`.
