/*
 * Quiet Noise | After Ashley Hi's Noise Shapes, DN3008 Generative Art, 2026.
 *
 * The original drew a 26 px cosine wave as point clouds in three positions.
 * The canvas grows from 512 × 512 to 760 × 760 px, and 64 phase-shifted
 * contours fold those clouds into a single tide. Brighter teal ridges and
 * a narrow rose band make the folds easier to follow.
 *
 * The original minimum of three random samples biased points to the left.
 * It now biases the vertical offset toward each contour. Most grains use
 * a range of up to 1.7 px on either side, with a 22% chance of a wider
 * 13 px range for loose silt.
 *
 * Setup now uses seed 12 to prepare the grains and 110-segment profiles
 * once. The wave advances by elapsed time at a target of 30 fps,
 * and each grain moves with its contour. A stippled rose moon replaces the
 * five pink clusters and gives the moving tide a fixed point of reference.
 *
 * Drag with a mouse or finger to lift or lower the tide. The bend tapers
 * away from the pointer and eases back to zero after release. Press S to
 * save quiet-noise.png.
 */

const contourCount = 64;
const profileSteps = 110;
let sky;
let contours = [];
let phase = 0;
let tideX = 0.5;
let bend = 0;
let targetBend = 0;
let activePointer = null;

function setup() {
  const canvas = createCanvas(760, 760);
  pixelDensity(1);
  frameRate(30);
  randomSeed(12);
  sky = makeSky();
  for (let row = 0; row < contourCount; row++) {
    contours.push(makeContour(row / (contourCount - 1), row));
  }

  const surface = canvas.elt;
  surface.style.touchAction = "none";
  function pullTide(event) {
    const bounds = surface.getBoundingClientRect();
    tideX = constrain((event.clientX - bounds.left) / bounds.width, 0, 1);
    const y = (event.clientY - bounds.top) / bounds.height;
    targetBend = constrain((y - 0.57) * 0.65, -0.19, 0.19);
  }
  surface.addEventListener("pointerdown", (event) => {
    if (activePointer !== null || event.button !== 0) return;
    activePointer = event.pointerId;
    surface.setPointerCapture(event.pointerId);
    pullTide(event);
  });
  surface.addEventListener("pointermove", (event) => {
    if (event.pointerId === activePointer) pullTide(event);
  });
  surface.addEventListener("lostpointercapture", (event) => {
    if (event.pointerId === activePointer) {
      activePointer = null;
      targetBend = 0;
    }
  });
}

function makeSky() {
  const layer = createGraphics(width, height);
  layer.pixelDensity(1);
  layer.background(10, 23, 27);
  const ink = layer.drawingContext;
  ink.fillStyle = "rgba(169, 195, 181, 0.10)";
  for (let i = 0; i < 11000; i++) {
    ink.fillRect(random(width), random(height), random(0.45, 1.1), 0.8);
  }

  const moonX = width * 0.68;
  const moonY = height * 0.255;
  const radius = width * 0.063;
  for (let i = 0; i < 11500; i++) {
    const angle = random(TWO_PI);
    const r = sqrt(random());
    const x = r * cos(angle);
    const y = r * sin(angle);
    const z = sqrt(1 - r * r);
    const light = max(0, -0.7 * x - 0.55 * y + 0.35 * z);
    if (random() > 0.075 + light * light) continue;
    ink.fillStyle = random() < 0.8 ? "#c19599" : "#ebbfad";
    ink.fillRect(moonX + x * radius, moonY + y * radius, 1.1, 0.85);
  }
  return layer;
}

// A minimum of independent samples puts most of the dust close to its contour.
function getMinBiasRand(minimum, maximum, iterations) {
  let value = maximum;
  for (let i = 0; i < iterations; i++) {
    value = min(value, random(minimum, maximum));
  }
  return value;
}

function makeContour(depth, row) {
  const grains = [];
  for (let i = 0; i < 560; i++) {
    const u = (i + random()) / 560;
    const strand = sin(PI * u);
    if (random() > 0.12 + pow(strand, 0.52)) continue;
    const mist = random() < 0.22;
    const spread = mist ? 13 : 1.7;
    const offset = getMinBiasRand(0, spread, 3) * random([-1, 1]);
    const sample = u * profileSteps;
    const index = floor(sample);
    const x = width * (0.055 + 0.89 * u + (depth - 0.5) * (0.055 + 0.055 * strand));
    grains.push({ x, index, fraction: sample - index, offset, size: mist ? random(0.5, 1) : random(0.8, 1.65) });
  }

  const profile = [];
  for (let i = 0; i <= profileSteps; i++) {
    const u = i / profileSteps;
    const envelope = sin(PI * u);
    const twist = TWO_PI * (1.19 * u - 0.16) + depth * 2.2;
    const baseY = 0.606 - 0.08 * u + 0.064 * cos(TWO_PI * u + 0.25)
      + 0.046 * cos(2 * twist - depth) * envelope
      + (depth - 0.5) * (0.05 + 0.122 * envelope);
    const x = 0.055 + 0.89 * u + (depth - 0.5) * (0.055 + 0.055 * envelope);
    profile.push({ x, baseY, twist, amplitude: 0.18 * envelope, drift: 2.9 * u + depth, y: 0 });
  }

  const rose = row >= 43 && row <= 49;
  const ridge = row % 8 === 0 || row === 49;
  const pigment = rose ? "219, 157, 157" : ridge ? "171, 214, 200" : "100, 177, 176";
  const alpha = ridge ? 0.88 : 0.4 + 0.18 * sin(depth * TWO_PI + 0.4);
  return { depth, profile, grains, ink: `rgba(${pigment}, ${alpha})` };
}

function draw() {
  phase += min(deltaTime, 80) * 0.00019;
  bend = lerp(bend, targetBend, 0.095);
  image(sky, 0, 0);
  const ctx = drawingContext;

  for (const contour of contours) {
    const { depth, profile, grains, ink } = contour;
    for (const anchor of profile) {
      const rock = sin(phase + anchor.drift) * 0.12;
      const distance = (anchor.x - tideX) / 0.145;
      const pull = bend * exp(-distance * distance) * (0.36 + 0.64 * depth);
      anchor.y = height * (anchor.baseY + anchor.amplitude * sin(anchor.twist + rock) + pull);
    }

    ctx.fillStyle = ink;
    for (const grain of grains) {
      const y0 = profile[grain.index].y;
      const y1 = profile[grain.index + 1].y;
      const y = y0 + (y1 - y0) * grain.fraction + grain.offset;
      ctx.fillRect(grain.x, y, grain.size, grain.size * 0.82);
    }
  }
}

function keyPressed() {
  if (key === "s" || key === "S") saveCanvas("quiet-noise", "png");
}
