# The particles

Every picture in the exhibition is made of the same 12,500 to 43,000 points of light, depending on the device. When a scene changes, the points that are no longer needed fly to the new drawing.

## How it works

1. A scene describes pieces: a drawing on a small canvas, or a list of points with depth (`volume.js`).
2. `sample.js` spreads points evenly over whatever was drawn. Red in the drawing means “in action now”.
3. `cast.js` decides which particle goes to which point. Only what changed moves, and particles that are free become dust.
4. On the graphics card, one texture keeps the positions and another the velocities (`engine-gpu.js`, `shaders.js`). Each particle is pulled by a spring to its place in the piece, so moving a piece costs a few numbers and not thousands.
5. The simulation always advances 1/60 s at a time, so it looks the same on 60 and 144 Hz screens.
6. If the frame rate drops, the engine lowers the resolution in steps and, last of all, halves the number of particles.

Without WebGL, or with the system set to less motion, `engine-canvas.js` draws the same pieces in 2D.

## What we learned from Google Antigravity

The ring of particles from its launch is no longer on the home page (checked on 25 December 2026). These notes come from what other people read in an old copy of the site, not from Google: [WL2SAA/Antigravity-webapp](https://github.com/WL2SAA/Antigravity-webapp) and [wisemonkey1990/antigravity-particles](https://github.com/wisemonkey1990/antigravity-particles).

- The state lives in a texture and a shader updates it every frame.
- Points are spread by Poisson disc, so the spacing is even.
- A ring follows the pointer slowly, breathes, and pushes only what is in its band.
- Each particle is a capsule that points somewhere, not a circle.
- Simplex noise gives drift and colour.

What we did differently: real depth, with dust that passes the camera and that you can fly through (`flyThrough`); real velocity, with capsules that stretch as they speed up; and a jittered grid in place of the Poisson disc, which looks about the same and is fast enough to run for every scene. We also read the [Codrops tutorial](https://tympanus.net/codrops/2024/12/19/crafting-a-dreamy-particle-effect-with-three-js-and-gpgpu/) on GPGPU particles.

## What we learned from other projects

We read the code, understood the technique and wrote our own. Nothing was copied.

| Reference                                                                                                                                                                                            | Technique                                                                                                            | Where it is here                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [The Atlas](https://github.com/SurceBeats/Atlas) (PolyForm Noncommercial, so do not copy)                                                                                                            | A film curve, `1 - exp(-light)`, that keeps the colour; a grain with a core and a halo; radial blur while travelling | `developing` and `fragment` in `shaders.js`; the tunnel between chapters |
| [Cosmic Particles](https://adamharte.com/labs/cosmic-particles/) (licence not confirmed, so do not copy) and [drawrange](https://threejs.org/examples/#webgl_buffergeometry_drawrange) from three.js | Points tied to a limited number of neighbours                                                                        | `weave` in `cast.js`, used by the globe                                  |
| [PCD](https://threejs.org/examples/#webgl_loader_pcd) from three.js                                                                                                                                  | A cloud of points with real volume                                                                                   | The turn and depth of the pieces; the portraits                          |
| [ASCII](https://threejs.org/examples/#webgl_effects_ascii) from three.js                                                                                                                             | The image becomes its own symbols                                                                                    | `magnifier`: the photo turns into the 0 to 255 values of its pixels      |

The drawrange example looks for neighbours on the CPU every frame. Here the pairs are found once, when the piece is built, and each end of a thread reads its position straight from the simulation texture.

The [WebGPU fluid](https://threejs.org/examples/#webgpu_compute_particles_fluid) stayed out because not every browser can run it yet.

## Portraits

- The density of points follows the light in the photo. Contrast is stretched using only what is inside the outline.
- The outlines were drawn by hand, one per photo. A new photo needs a new outline.
- The relief is estimated from the light and the outline. It is not a measurement of the face.
- Points follow a sequence that covers the area evenly. Plain random points left clumps and erased the eyes.
