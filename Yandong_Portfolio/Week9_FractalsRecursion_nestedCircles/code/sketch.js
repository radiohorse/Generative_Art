/*
 * Quiet Orbits — based on Ashley Hi's Nested Worlds, DN3008 Generative Art, 2026.
 *
 * The original placed four equal circles tangent to the inside of each
 * parent. The new recursion uses the same placement with four size multipliers
 * of 1.10, 0.77, 1.00, and 0.87. The animated base radius ratio drops from
 * 0.43–0.48 to 0.36–0.40. The smaller rings and alternating branch twists
 * open gaps between the clusters as the main branches rotate.
 *
 * The outer radius drops from 330 to 305 px to make room for a fixed,
 * 120-tick rim. The animated hue sweep gives way to fixed teal-to-rose
 * inks, with stroke widths tapering from 1.5 to 0.65 px (formerly 2.2 to
 * 0.45 px). Inset arcs and hatched moons mark the first three levels.
 * Together with the grainy backdrop, they evoke an engraved lunar chart.
 *
 * Rotation now uses elapsed time, with the main branches turning at
 * 0.026 radians per second. Rings at the same depth are drawn as one path
 * to reduce the number of canvas strokes at higher recursion settings.
 *
 * Move vertically to set the recursion depth from 2 to 6 (default 5).
 * Drag sideways to set the base radius ratio from 0.30 to 0.46. Release
 * to resume the automatic pulse. Press S to save quiet-orbits.png.
 */

const PLATE_RADIUS = 305;
const BRANCH_SCALE = [1.10, 0.77, 1.00, 0.87];
const INKS = [
  "rgba(167, 207, 188, .92)", "rgba(135, 202, 192, .91)",
  "rgba(109, 178, 183, .88)", "rgba(170, 170, 174, .78)",
  "rgba(214, 151, 158, .80)", "rgba(204, 141, 153, .64)",
  "rgba(204, 141, 153, .52)"
];
const LINE_WEIGHTS = [1.5, 1.25, 1.03, 0.85, 0.79, 0.70, 0.65];

let plate;
let depth = 5;
let draggingRatio = false;

function setup() {
  createCanvas(800, 800);
  pixelDensity(1);
  frameRate(30);
  plate = makePlate();
}

function makePlate() {
  const paper = createGraphics(width, height);
  paper.pixelDensity(1);
  paper.loadPixels();
  randomSeed(1967);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = 4 * (y * width + x);
      const glow = max(0, 1 - ((x - 350) ** 2 + (y - 315) ** 2) / 240000);
      const grain = random(-3, 3);
      paper.pixels[index] = 12 + glow * 5 + grain;
      paper.pixels[index + 1] = 24 + glow * 10 + grain;
      paper.pixels[index + 2] = 28 + glow * 11 + grain;
      paper.pixels[index + 3] = 255;
    }
  }
  paper.updatePixels();

  const ctx = paper.drawingContext;
  ctx.translate(width / 2, height / 2);
  for (let i = 0; i < 220; i++) {
    const x = random(-width / 2, width / 2);
    const y = random(-height / 2, height / 2);
    const size = random(0.5, 1.5);
    ctx.fillStyle = i % 7 === 0 ? "#947c73" : "#506462";
    ctx.fillRect(x, y, size, size);
  }

  // Major divisions extend towards the outer hairline of the fixed scale.
  ctx.strokeStyle = "rgba(138, 176, 161, .60)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(0, 0, PLATE_RADIUS + 13, 0, TWO_PI);
  for (let i = 0; i < 120; i++) {
    const angle = i * TWO_PI / 120;
    const inner = PLATE_RADIUS + (i % 10 === 0 ? 3 : i % 5 === 0 ? 6 : 9);
    ctx.moveTo(cos(angle) * inner, sin(angle) * inner);
    ctx.lineTo(cos(angle) * (PLATE_RADIUS + 13), sin(angle) * (PLATE_RADIUS + 13));
  }
  ctx.stroke();
  return paper;
}

function draw() {
  image(plate, 0, 0);
  const time = millis() / 1000;
  const ratio = draggingRatio
    ? map(mouseX, 0, width, 0.30, 0.46, true)
    : 0.38 + 0.02 * sin(time * 0.16);

  // Batch the fine rings by ink so the deepest setting still rotates smoothly.
  const rings = Array.from({ length: depth + 1 }, () => new Path2D());
  const moons = [];
  drawRings(0, 0, PLATE_RADIUS, 0, ratio, -0.58 + time * 0.026, 1, time, rings, moons);

  const ctx = drawingContext;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  for (let level = depth; level >= 0; level--) {
    ctx.strokeStyle = INKS[level];
    ctx.lineWidth = LINE_WEIGHTS[level];
    ctx.stroke(rings[level]);
  }
  for (const moon of moons) {
    drawMoon(ctx, moon);
  }
  ctx.restore();
}

function drawRings(x, y, radius, level, ratio, spin, hand, time, rings, moons) {
  const path = rings[level];
  path.moveTo(x + radius, y);
  path.arc(x, y, radius, 0, TWO_PI);

  if (level <= 2) {
    // The short second impression catches light on one edge of a large orbit.
    const inset = radius - (level === 0 ? 4.3 : 2.8);
    const start = spin + 0.13;
    path.moveTo(x + cos(start) * inset, y + sin(start) * inset);
    path.arc(x, y, inset, start, start + (level === 0 ? 0.79 : 1.15));
    moons.push({ x, y, radius: radius * 0.11, spin, shade: 0.44 * sin(spin + 0.8 * level), level });
  }
  if (level === depth || radius < 3) return;

  for (let i = 0; i < 4; i++) {
    const angle = spin + i * HALF_PI;
    const childRadius = radius * min(0.48, ratio * BRANCH_SCALE[i]);
    const offset = radius - childRadius;
    const childHand = i % 2 === 0 ? hand : -hand;
    const turn = angle + childHand * (0.52 + 0.20 * sin(time * 0.10 + level));
    drawRings(x + cos(angle) * offset, y + sin(angle) * offset,
      childRadius, level + 1, ratio, turn, childHand, time, rings, moons);
  }
}

function drawMoon(ctx, { x, y, radius, spin, shade, level }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin - 0.68);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TWO_PI);
  ctx.fillStyle = "#17272c";
  ctx.fill();
  ctx.strokeStyle = level === 0 ? "#cba4a0" : "#9bb8af";
  ctx.lineWidth = level === 0 ? 1.0 : 0.7;
  ctx.stroke();

  // Across each latitude, the illuminated edge traces half an ellipse.
  ctx.beginPath();
  const spacing = level === 0 ? 2.4 : 1.8;
  for (let row = -radius + spacing / 2; row < radius; row += spacing) {
    const halfChord = sqrt(radius * radius - row * row);
    ctx.moveTo(shade * halfChord, row);
    ctx.lineTo(halfChord, row);
  }
  ctx.lineWidth = level === 0 ? 1.45 : 0.95;
  ctx.strokeStyle = level === 0 ? "#e7b8a8" : "#a5c3ae";
  ctx.stroke();
  ctx.restore();
}

function insidePlate() {
  return mouseX >= 0 && mouseX < width && mouseY >= 0 && mouseY < height;
}

function mouseMoved() {
  if (insidePlate()) depth = min(6, 2 + floor(5 * mouseY / height));
}

function mousePressed() {
  draggingRatio = insidePlate();
  if (draggingRatio) mouseMoved();
}

function mouseDragged() {
  if (draggingRatio) mouseMoved();
}

function mouseReleased() {
  draggingRatio = false;
}

function keyPressed() {
  if (key === "s" || key === "S") saveCanvas("quiet-orbits", "png");
}
