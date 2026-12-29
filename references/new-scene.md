# Writing a scene from zero

A scene is a folder in `scenes/` with an `index.html` (copy one) and a `scene.js` that sets three globals:

```js
import * as THREE from 'three';
import { makeAccum } from 'accum';
const A = makeAccum(document.getElementById('c')); // 1080 x 1920
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 60);
function update(t) { /* pose EVERYTHING from t (seconds): objects, lights, camera */ }
window.DURATION = 5;                      // optional, seconds
window.ready = Promise.resolve();         // or a promise that resolves once files are loaded
window.renderFrame = (t, q = 1) => A.frame(t, {
  scene, camera, update,
  N: Math.max(6, Math.round(48 * q)),     // passes averaged into one frame
  shutter: 1 / 60,                        // motion blur, seconds. 0 = none
  aperture: 0.03, focus: () => 10,        // depth of field: lens radius and distance
  jitter: (i, N, h) => { /* move the lights a little with h[0..3]: soft shadows */ },
  grade: { mode: 1, exposure: 1, bloom: 0.06, threshold: 0.9, vig: 0.25, grain: 0.02 },
});
```

Rules that keep it working:
- **Only `t`.** No `Math.random()` while rendering, no `Date`, no physics stepping, no memory of the previous frame. Use a seeded random at load time.
- `grade.mode`: 1 = film curve, 0 = none (flat, printed looks), 2 = keeps the hue of bright colours. Use 2 when brand colours must stay true.
- `renderer.info`, `OrbitControls`, `requestAnimationFrame` are not needed: the render script asks for each frame.
- With `shutter` set, `update` runs once per pass. If the pose is heavy, reuse it for several passes (see `jitter` in `scenes/porcelain`).

## Subjects
- **Logo or word**: `lib/subject.js` traces the file, `fit()` puts it at exact pixels on the frame.
- **Object** (bottle, shoe, chair): build it from `LatheGeometry`, `ExtrudeGeometry`, `TubeGeometry`, boxes with rounded edges. Two or three correct proportions matter more than detail. Ask for a photo with the measures.
- **Creature or character**: copy the method of the dragon. `dragon/flight.js` holds one curve and the timing, `dragon/anatomy.js` holds the shape in body coordinates, `scenes/*` holds only the material. For another long creature (snake, eel, koi, ribbon) change the anatomy and keep the flight. A walking or two-legged character needs its own pose function: say clearly that this takes many review rounds.

## Dragon timing (seconds), the six films
Release 1.12, breath 2.95, roar 3.62, lunge 4.2, end 5. All six films share it, so you can cut from one material to another in mid-flight. `--slow` stretches the hanging moment (6.8 s) while the camera circles.
