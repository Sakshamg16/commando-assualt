# Proposed soundtrack direction

The current soundtrack is a procedural WebAudio score built from oscillators and noise: a short repeating bass progression, square-wave lead and synthesized drums. The spacing/death revision adds a grounded body-impact sound but does not claim to replace the music.

Recommended direction: instrumental arcade military action, with punchy drums, a driving bass line, rhythmic guitar/synth textures and short brass accents. Use longer arrangements with quieter traversal sections, additional combat layers, and a separate boss theme. Keep melodic parts out of the way of weapon and warning sounds. Give the five missions related but distinguishable themes.

The strongest asset package would contain five 60–120 second level loops, one boss loop and short victory/defeat cues. Separate drum, bass and melody/tension tracks are useful for synchronized dynamic mixing, but stereo mixes are sufficient to begin. WAV masters or high-quality OGG/MP3 files with permission for distribution inside the game can be placed directly in this project. No streaming-account access is needed.

An alternative is authorized generation through a music service. ElevenLabs documents a paid Music API and stem separation: https://elevenlabs.io/docs/eleven-api/guides/cookbooks/music and https://elevenlabs.io/docs/api-reference/music/separate-stems (checked 15 September 2026). This would require the user’s paid API access, a key configured locally as a secret, and an agreed generation budget. Check the chosen plan’s game-use terms before selecting assets. No account was connected and no paid music generation was requested during this revision.

Once assets are selected, integration includes loop boundaries, synchronized layer starts, fades between battle states, volume balancing and preserving existing music/SFX controls.
