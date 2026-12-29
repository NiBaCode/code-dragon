# Materials: how each look is built

Read the recipe for the chosen material, then open the matching scene for the real code. All scenes share `lib/accum.js`; pass their grade settings through `grade`.

| Material | Reuse for a logo | Full example |
|---|---|---|
| Neon | `scenes/logo-neon` | `scenes/neon` (+ `alley.js`, `lib/light.js`) |
| Porcelain and gold | `scenes/logo-solid`, `material: 'porcelain'` | `scenes/porcelain` |
| Paper | `scenes/logo-solid`, `material: 'paper'` | `scenes/origami` |
| Flowers | `scenes/logo-solid`, `material: 'flowers'` | `scenes/flowers` |
| Graffiti | build it from the recipe | `scenes/graffiti` |
| Wall of TVs | build it from the recipe | `scenes/tv` |

## Neon
- A tube is a line of points plus a radius. Emission: saturated colour across the glass, a thin whiter core, darker at the ends where it bends into the wall.
- The tubes are the only light. Place 42 point lights along the glass and slide them every pass (`jitter`): the average is a continuous tube of light, not dots.
- Unlit tubes must still be visible as grey glass. Strike = 0.17 s of random on/off, then a short overshoot, then steady.
- Too much light flattens everything to one colour. The wall right behind the tubes should stay darker than the tubes.

## Porcelain and gold
- Glaze: `MeshPhysicalMaterial`, roughness about 0.25, clearcoat 1. Gold: metalness 1, roughness 0.2, colour `#ffb43a`. Both need an environment map (`RoomEnvironment` through `PMREMGenerator`) or gold turns black.
- Breaking: cut the surface into Voronoi cells, give each cell real thickness, move each one with closed-form ballistics (`p + v*a - 4.9*a*a`), never with a step-by-step simulation. Frames are rendered in any order, so everything must depend only on `t`.

## Paper and origami
- Flat shading, roughness above 0.9, a grain of fibres in the normal, a slightly lighter colour on the cut edge, a cream back. Soft shadows do most of the work.
- Origami: build faces from shared points and move the points; add thin pale lines on the folds. It looks folded; it is not a real single-sheet crease pattern, so do not claim it is.

## Flowers
- Two or three flower shapes, thousands of copies with `InstancedMesh`, each with its own turn, tilt, size and colour shift. Without that variation it looks like plastic.
- Growth: scale from 0 with a small overshoot, start time from the position. Put dark green under the petals so gaps look deep.

## Graffiti
- Draw the subject on the wall in the wall shader first (same outline, projected), with a spray edge: distance to the outline plus noise. Then swell the mesh out of the wall.
- Black outline = a second copy of the mesh, pushed out along the normals, back faces only. Two flat tones plus halftone dots plus a white highlight. `grade.mode: 0`.
- Drips: thin vertical lines that start when the paint reaches them.

## Wall of TVs
- Render the subject to a texture, then let each screen show its own crop: `uv` of the set inside the whole wall. Add scanlines, a small colour offset, and a delay for each set.
- Bezels, knobs and a glossy floor sell it. Snow on the screens that are off signal. To leave the wall: hide some sets, throw glass, and draw the real mesh in front.

## The endless worlds (`lib/worlds.js`)
Each world is one function: it builds the scenery once and returns `{ dragon(po, lp), grade }`.
- **Lava**: Voronoi cells, dark crust and bright cracks, the same shader on skin and ground. Light only from the cracks.
- **Ice**: clear shell over a blue back-face copy, bright rim, pale cracks. A sky with an aurora gives the colour of the reflections.
- **Balloons**: metal foil with clearcoat, the body pinched every 0.72 m, folds only at the pinches. It needs an environment made of big soft lights.
- **Stardust**: 150,000 points fixed to the triangles of the skin, additive, over an almost black body so the far side does not show through.
- `scatter()` scenery repeats by itself. A single object needs `loop(mesh, period)`, a strip of ground or hills needs `strip(mesh, from, to)`.

## A new material
Start from `scenes/grey` (dragon) or `scenes/logo-solid` (logo) and change only the material. Decide in this order: what reflects, what is the light source, what is the ground, what flies off when it moves.
