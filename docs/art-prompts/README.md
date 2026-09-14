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
