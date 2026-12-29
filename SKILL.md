---
name: code-dragon
description: Render or change a dragon animated entirely in code with three.js, flying through ten worlds - neon, paper, porcelain, balloons, lava, ice, flowers, stardust, graffiti, wall of TVs - as an endless flight of any length or as six short films, also in slow motion, vertical (1080x1920 mp4). No AI video, no Blender, no downloaded models. Use when the user wants the dragon, a new version of it (colours, background, camera, speed), or their own object, character, word or logo in one of these materials.
---

# Code Dragon

Every frame is drawn by code in a headless Chrome and saved as an mp4. You write or edit a scene, look at contact sheets at low quality, fix, then render once at full quality.

## 0. Set up (once per project)

1. Copy this whole skill folder to a working folder in the user's project, e.g. `./code-film`, and work there. Never edit the installed skill.
2. In that folder run `npm install`. Needs Node 20+, Google Chrome and ffmpeg (see README.md). If Chrome is in an unusual place set `CHROME_PATH`.
3. Test: `node render.mjs logo-neon --sheet=0,1,3 --q=.2`, then open `out/logo-neon/sheet.jpg`. The line `GPU:` must name a real graphics card.

On Windows, a few "process not found" lines may appear when Chrome closes. They are harmless; the `done:` line is what counts.

## 1. Brief: ask only what is missing

- **Subject**: logo file (SVG best, or a PNG of 1000 px or more), a word, an object, or a creature.
- **Material**: show the six in the table of `references/materials.md`. If the user has no preference, propose one and say why.
- **Use**: opener, end card, or background with a person or text in front? If something goes in front, ask where, and keep that area empty.
- **Length**: default 5 s, 30 fps, silent. Add a sound file later with `--audio=`.
- Use the user's own logo or one they have the right to use. Never redraw it: trace the file.

## 2. Choose the path

| Subject | Path |
|---|---|
| Logo or word, neon | copy `scenes/logo-neon` to `scenes/<name>`, edit `config.js` |
| Logo or word, porcelain / paper / flowers | copy `scenes/logo-solid` to `scenes/<name>`, edit `config.js` |
| The dragon flying, any length, ten worlds | `scenes/fly-neon`, `fly-paper`, `fly-porcelain`, `fly-balloons`, `fly-lava`, `fly-ice`, `fly-flowers`, `fly-stardust`, `fly-graffiti`, `fly-tv` |
| Several worlds in one video | section "Cut between worlds" below |
| The dragon in a 5 s film with a roar | `scenes/neon`, `origami`, `porcelain`, `flowers`, `graffiti`, `tv` |
| Flying dragon in a new world | add an `S.<name>` to `lib/worlds.js`, copy a `scenes/fly-*` folder, set `window.STYLE` |
| Dragon film in a new material | copy `scenes/grey`, change only the material |
| Object, character, logo in graffiti or TVs | write a scene: read `references/new-scene.md` and the recipe in `references/materials.md` |

Be honest about the last row: a new object or character takes several review rounds. The dragon took seven.

### Cut between worlds
All `fly-*` scenes share one pose for the same second, so the dragon does not jump at a cut. Give each world its own stretch of the same clock, then join:

```
node render.mjs fly-ice --video --dur=4 --from=0 --to=60 --noenc --q=.5       # frames 0-59 at 30 fps
node render.mjs fly-lava --video --dur=4 --from=60 --to=120 --noenc --q=.5    # frames 60-119
```

Frames are in `out/<scene>/frames/f_0000.png`. Copy each stretch into one new folder, keeping the numbers, then:
`ffmpeg -framerate 30 -i all/f_%04d.png -c:v libx264 -crf 16 -pix_fmt yuv420p flight.mp4`

Speed, height and camera of the flight are in `run`, at the top of `dragon/fly.js`. The body repeats every `run.P` seconds; the scenery is endless.

### Logo paths in practice
1. Put the file inside the new scene folder and set `subject: { src: 'logo.svg' }`. Do not convert or redraw it.
2. The render prints what it traced: `subject: 3 colours #ff003c (1 outlines), ...`. Check colours and number of outlines against the real logo. A flat background colour is removed by itself. Gradient logo: add `single: '#hex'`.
3. Black or very dark parts do not glow: with neon, swap them with `colors: { '#000000': '#fff4e0' }`, using the light version from the user's brand guide when it exists.
4. `place` is the centre and the width of the logo on the frame, in pixels. Height follows. Keep away from the top 110 px and the bottom 320 px, which apps cover, unless the user gives exact positions.
5. Neon: thin letters need `rows: 1`. Wide solid shapes look empty with one outline: use `rows: 2` to `4` and a `gap` of about 4 to 6 times `tube`. Brand colours that must stay exact: `core` 0.15 to 0.3. Every tube strikes on its own, so more rows means more flicker inside the same `ignite` time.

## 3. Storyboard first

Write 3 to 5 lines with times before touching code, and show them to the user. What is on screen at 0.0 (it must already say something)? What changes, and when? What is the one strong moment? How does it end: hold, exit, or loop?

## 4. Look, fix, repeat (low quality)

```
node render.mjs <scene> --sheet=0,0.5,1,1.5,2.5,4 --q=.2     # out/<scene>/sheet.jpg
node render.mjs <scene> --sheet=1.0-1.4 --q=.2                # every frame of a fast moment
node render.mjs <scene> --sheet=3 --q=1                       # one still at final quality: out/<scene>/t_3.000.png (no sheet.jpg)
```

Open the images and really look. For each round write the three weakest points, fix those, render the sheet again. Check:
- Does it read at phone size, in half a second?
- Is the logo faithful: outlines, proportions, colours, spacing? Open the original file (an SVG opens in Chrome) and compare.
- Is one thing brighter than everything else? If all is bright, lower the light before adding more.
- Is the area for the person or the text really empty?
- In fast moments, is there a jump between two frames?

Judge brand colours on the `t_*.png` stills, not on the jpg sheets, which shift them slightly.

Low quality is grainy and shadows are rough: judge composition and motion there, light and texture on the `--q=1` still.

## 5. Final render

```
node render.mjs <scene> --video --q=1        # out/<scene>.mp4 and out/<scene>_check.jpg
```

- Estimate first: time of one `--q=1` still x number of frames. Tell the user. Run it in the background if it takes more than two minutes.
- Interrupted? Same command with `--resume`, only if the scene has not changed since. If it has, delete `out/<scene>/frames`.
- `--q=.7` is often enough: compare one still. `--workers=2` helps only scenes that spend their time on the processor; try it on 10 frames (`--from= --to= --noenc`) before trusting it.
- Open `_check.jpg` before saying it is done, and give the user the path of the mp4.

## Files

- `render.mjs`: opens the scene, saves frames, encodes. All options are in its first lines.
- `lib/accum.js`: every frame is the average of many passes: soft shadows, motion blur, depth of field, bloom, colour grade.
- `lib/light.js`: tube light, wet surfaces and haze (GLSL). `lib/subject.js`: traces logos and words.
- `dragon/fly.js` endless flight, `lib/worlds.js` its ten worlds, `lib/kit.js` turns the pose into solid geometry.
- `dragon/flight.js` motion of the six films, `dragon/anatomy.js` shape. No material in them.
- License: MIT. Keep the `LICENSE` file, with both names, in anything you pass on that contains this code.
