# Stay Tuned

[Play in the browser](https://kevintngo.github.io/stay-tuned/) · [Watch the 35-second gameplay trailer](https://kevintngo.github.io/stay-tuned/#trailer)

![Stay Tuned. Flick peers out from a yellow corridor.](docs/opengraph.jpg)

A first-person found-footage horror game. Five tapes, three cartoon hunters, one way out. Expect sudden close-ups, pursuit, brief lighting changes and sharp sounds. The soundtrack changes with the room, your actions and the distance to the hunters.

## Play on this Mac

Open **index.html** in Chrome or Safari with WebGL 2 enabled. The game, music and fonts are inside that one file. There is no installation step. Select **Play tape**. If the pointer stays visible, click the scene to capture the mouse. Drag to look or use the arrow keys if capture is unavailable.

Tune the television, then escape through the red door. Each tape starts a new checkpoint. Retry keeps that layout. Stop tape returns to the title and Continue loads the beginning of your current area. New tape generates a new route and replaces the checkpoint. Saves use browser storage when available and stay with that browser and address.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | W A S D | Left stick or tap a direction |
| Look | Mouse or arrows | Drag the scene or tap the sides to turn. Tap above or below center to tilt. Tap center to level the view. |
| Sprint | Hold Shift | Toggle Run |
| Trace the next turn | Hold Q or Space | Toggle Track |
| Flashlight | F | Toggle Light |
| Tune or leave | E | Use |
| Pause | Esc or P | Pause button |
| Guided play | G or activate the focused button | Follow signal, then Tune TV or Leave area |

Tracking makes noise. Sprinting uses stamina. Hunter behavior changes with each tape. Read the opening message and watch for direction captions.

## Play on iPhone

Open [Stay Tuned](https://kevintngo.github.io/stay-tuned/) in Safari in portrait or landscape. Tap **Play tape** for the game or **Trailer** for the video. The trailer includes English sound captions and a written description.

### Optional local Wi-Fi launcher

1. Connect the Mac and iPhone to the same trusted private Wi-Fi.
2. On the Mac, double-click **Play on iPhone.command**. It runs the local Python 3 launcher and prints a QR code and link in Terminal.
3. Scan the code with the phone camera and open the link in Safari. You can also type the address printed above the code. Keep the Terminal window open while loading or reloading.
4. Press Control-C in Terminal to stop sharing. Anyone on the network with the temporary link can load the game while it is running.

The optional launcher serves only the game at a randomly generated address on the first available private network interface. macOS may ask for local network access. If the network separates devices, the link may not work. For static hosting, the only file needed is **index.html**.

## Accessibility and graphics

Settings includes master and score volume, look sensitivity, brightness, camera motion, tape effects, direction captions and Guided Play. When reduced motion is selected at the operating system level, camera motion and tape effects start off on the first visit. You can change these independently. Guided Play keeps the hunters from catching you and adds a single control for navigating and interacting. You can stop walking at any time. Wait for the label to change when you reach a television or exit, then activate the same button.

On touch devices the game limits pixel count, adapts resolution under load, reduces the reflection buffer and uses fewer shader samples. The controls use screen safe areas and support portrait and landscape. The game keeps its graphics and audio on the device.

## Web release

GitHub Pages serves the **docs** directory on **main**. The video loads only when the trailer is opened. The 1080p trailer uses staged, first-person in-engine footage, a new mix of the CC0 instruments, and original sound effects.

The build writes the offline game to **index.html** and the hosted version to **docs/**. Run `node brand.mjs` after building to regenerate the Open Graph title card and icons in Chrome. Keep the canonical URL and image addresses in `src/social.html` in sync if the site moves. The trailer file and WebVTT captions live in **docs/**.

## Edit or rebuild

The shipped file is ready to play. To change the game, use Node.js and run `npm ci` followed by `npm run build` from this folder. The build packs the Three.js application and all assets into index.html. The browser loads no third-party services.

- `src/maze.js` creates the connected floor plan, objectives and tracking paths.
- `src/places.js`, `src/prints.js` and `src/optics.js` generate the rooms, materials, light maps, water reflections and viewfinder effects.
- `src/hunt.js` and `src/characters.js` control behavior, cel shading, faces and animation.
- `art/Characters.blend` contains the three base character models. The runtime adds facial artwork and joint animation. Rebuild the meshes and JSON from the generator with `blender -b --factory-startup --python art/cast.py`. Running it replaces the generated Blender file and mesh data. Save manual edits separately.
- `src/score.js` schedules the sampled score, spatial cues and room noise in Web Audio.
- `npm test` checks reachability and follows the tracker over 2,500 generated maps.
- `npm run smoke` requires Chrome. It checks the offline production build, controls, saving and automated WCAG rules at desktop and touch sizes. Automated tests cannot establish full accessibility conformance.

## Assets and credits

Eight CC0 recordings are from [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE), recorded by Sam Gossner and Simon Dalzell, with sample cutting by Elan Hickler. The files are trimmed, normalized, downmixed and resampled to 24 kHz mono PCM. See [source recording paths](assets/sources.json) and the [CC0 dedication](assets/CC0.txt).

The original title illustration is [broadcast.png](assets/broadcast.png). Its built-in imagegen [prompt](ART.txt) is included. Three.js, Anton and IBM Plex Mono notices are in [LICENSES.txt](LICENSES.txt). The optional local launcher uses [Segno](phone/segno/LICENSE).
