# Moonmart sprite animation pack

Open [preview.html](preview.html) in a browser. Pick a character and animation, then use **Play** or **Next frame** to check the motion. **Open sprite sheet** shows the source PNG.

[Cast preview](cast-preview.png) shows all character groups. [Miso’s pounce](miso-pounce-preview.gif) shows an eight-frame clip with a longer anticipation and landing hold.

New transparent PNGs live in [sheets](sheets/). The preview also indexes existing Moonmart poses and cycles where they cover a requested action. Left-facing side views reuse the corresponding right-facing sheet with a horizontal flip.

The browser game uses the pack for the shopkeeper, companions, visitors, and story interactions. To use any clip in a scene, choose a character and an **Animation** in the World Editor or in the game’s placement tool. The placement plays the selected clip in-game. A placement with no selection uses the character’s default pose.

## Frame data

[animations.js](animations.js) lists the source PNG, playback rate, loop setting, and frame order for every clip. Each `rect` contains source pixel coordinates in `[x, y, width, height]` order. Each `pivot` gives the anchor in pixels relative to the top-left corner of that rectangle. Use the rectangles from the manifest when slicing a sheet. The transparent gutters vary in width. Draw mirrored clips around their anchor. `referenceHeight` sets the preview scale, and `bob` gives Pip a continuous vertical float during playback.

In gameplay, walk, run, and carry cycles advance by distance traveled. Stationary actions use elapsed time and the clip’s frame rate. The generated sheets were made with built-in ImageGen using the existing Moonmart paintings as references. The prompt for each generated sheet is recorded under `generatedSheets`.
