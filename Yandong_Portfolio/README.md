# Generative Art

Three p5.js studies by Yandong Li for DN3008 Generative Art. Open any project's `code/index.html` in a browser to play with it. The pages load p5.js from a CDN and need an internet connection.

## Week 6 · Quiet Noise

![A stippled rose moon hangs just above the crest of a teal wave.](Week6_Random_noiseShapes/documentation/quiet-noise.png)

- **How it works** — Grains gather along 64 folded cosine curves. Each grain keeps its place as the wave moves. Taking the smallest of three random offsets packs more grains against each ridge.
- **Inspiration** — The fine line of silt left by a retreating tide, with a dusty pink moon held still above it.
- **How to interact** — Press and drag to lift or lower the tide under your pointer. Release to let it settle. Press `S` to save a PNG.

## Week 7 · Crosswind

![Deep teal and iron-red flight paths cross and curl across ivory paper.](Week7_boids/documentation/0921boids.png)

- **How it works** — 144 boids follow two crossing wind paths. Each bird steers in response to its neighbours. Its trail records where it flew, and short hatch marks pick out the turns.
- **Inspiration** — A flock changing direction in a crosswind, drawn in the fine lines of a copperplate etching.
- **How to interact** — Hold or drag to attract the flock. Press `S` for separation, `A` for alignment or `C` for cohesion. Press `R` to reset or `P` to save a PNG.

## Week 9 · Quiet Orbits

![A graduated circular rim encloses nested teal and rose rings with hatched moons at their centres.](Week9_FractalsRecursion_nestedCircles/documentation/quiet-orbits.png)

- **How it works** — Each ring sprouts four smaller rings that touch it from the inside. Their sizes differ slightly. Alternating branches turn in opposite directions as the radius ratio slowly rises and falls.
- **Inspiration** — Engraved lunar charts and the graduated rims of astronomical instruments. Hatched moons mark the centres of the largest rings.
- **How to interact** — Move down the canvas to add levels of detail, or up to remove them. Drag sideways to change the child rings' size. Release to resume the slow pulse. Press `S` to save a PNG.
