/*
 * Crosswind — DN3008 Generative Art, modified by Yandong Li, 2026.
 *
 * The original scattered 100 boids across the canvas and wrapped them at
 * its edges. Crosswind starts 144 boids along two crossing splines. The
 * lanes fan out along the curves and leave open paper around the ink
 * ribbons. Each boid re-enters near the start of its spline.
 *
 * The separation radius drops from 100 to 19 px, and alignment and cohesion
 * now use a 44 px radius in place of 50 px. Each neighbouring pair is checked
 * once to update both boids' steering data before either moves. All three
 * forces act together. S, A and C give extra weight to separation,
 * alignment, and cohesion, respectively.
 *
 * The original green and blue steering marks become 0.7–1.5 px teal and
 * iron-red trails on grainy ivory. The trails join successive positions,
 * with short etching-like hatches that lengthen on sharper turns. A 210-step
 * warm-up makes the flight paths visible from the first frame. The ink layer
 * loses 2.5% opacity every 12 steps so fresh trajectories stay legible.
 *
 * Hold or drag to attract the flock. Press R to reset the seeded flight or
 * P to save crosswind.png.
 */

const FLOCK_SIZE = 144;
const HEAD_START = 210;
const CRUISE = { separation: 0.13, alignment: 0.06, cohesion: 0.015 };
const RULES = {
  s: { separation: 0.58, alignment: 0.035, cohesion: 0.01 },
  a: { separation: 0.05, alignment: 0.64, cohesion: 0.01 },
  c: { separation: 0.07, alignment: 0.05, cohesion: 0.48 }
};

let flock;
let flightPaths;
let paper;
let ink;
let mode = CRUISE;
let stepNumber = 0;
let pointer = null;

function setup() {
  const canvas = createCanvas(1000, 1000);
  pixelDensity(1);
  frameRate(30);
  describe("Dark teal and iron-red flocks curl into overlapping ribbons of fine ink on ivory paper.");
  canvas.elt.style.touchAction = "none";

  function locate(event) {
    const rect = canvas.elt.getBoundingClientRect();
    pointer = { x: (event.clientX - rect.left) * width / rect.width,
                y: (event.clientY - rect.top) * height / rect.height };
  }
  canvas.elt.addEventListener("pointerdown", event => {
    canvas.elt.setPointerCapture(event.pointerId);
    locate(event);
  });
  canvas.elt.addEventListener("pointermove", event => {
    if (canvas.elt.hasPointerCapture(event.pointerId)) locate(event);
  });
  canvas.elt.addEventListener("lostpointercapture", () => { pointer = null; });

  flightPaths = [
    makeFlightPath([[55, 717], [185, 769], [336, 698], [464, 539], [539, 359],
      [647, 222], [749, 204], [789, 267], [716, 374], [578, 461],
      [478, 553], [483, 643], [613, 707], [793, 648], [936, 506]]),
    makeFlightPath([[92, 507], [217, 453], [347, 470], [445, 561], [541, 631],
      [668, 578], [747, 461], [785, 351], [847, 266], [921, 237]])
  ];

  randomSeed(37);
  paper = createGraphics(width, height);
  paper.pixelDensity(1);
  paper.loadPixels();
  for (let i = 0; i < paper.pixels.length; i += 4) {
    const grain = Math.round(random(-5, 5));
    paper.pixels[i] = 242 + grain;
    paper.pixels[i + 1] = 236 + grain;
    paper.pixels[i + 2] = 218 + grain;
    paper.pixels[i + 3] = 255;
  }
  paper.updatePixels();
  ink = createGraphics(width, height);
  ink.pixelDensity(1);
  resetFlight();
}

// Resample the spline at equal distances so a bird cruises through wide turns
// at the same speed as it follows a tight bend.
function makeFlightPath(points) {
  const path = [];
  let previous = points[0];
  let remaining = 3;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[i];
    const c = points[i + 1];
    const d = points[Math.min(points.length - 1, i + 2)];
    for (let j = 1; j <= 64; j++) {
      const t = j / 64;
      const x = curvePoint(a[0], b[0], c[0], d[0], t);
      const y = curvePoint(a[1], b[1], c[1], d[1], t);
      const dx = x - previous[0];
      const dy = y - previous[1];
      const length = Math.hypot(dx, dy);
      while (remaining <= length) {
        path.push({ x: previous[0] + dx * remaining / length,
                    y: previous[1] + dy * remaining / length,
                    nx: -dy / length, ny: dx / length });
        remaining += 3;
      }
      remaining -= length;
      previous = [x, y];
    }
  }
  return path;
}

function resetFlight() {
  randomSeed(508);
  pointer = null;
  mode = CRUISE;
  stepNumber = 0;
  ink.clear();
  flock = Array.from({ length: FLOCK_SIZE }, (_, i) => new Boid(i));
  for (let i = 0; i < HEAD_START; i++) advanceFlock();
}

class Boid {
  constructor(index) {
    const warm = index >= 100;
    this.path = flightPaths[warm ? 1 : 0];
    this.lane = random(-1, 1);
    this.phase = random(TWO_PI);
    this.speed = random(2, 3.35);
    this.weight = random(0.7, 1.5);
    this.quill = index % 5 === 0;
    this.beat = Math.floor(random(60));
    const darks = ["#173e43", "#205251", "#46706b", "#697b68"];
    const warms = ["#94482e", "#af6742", "#9d7454"];
    this.colour = random(warm ? warms : darks);
    this.distance = random(this.path.length - 2);
    this.place();
  }

  // Lanes fan apart and fold back into the wind as their shared path bends.
  guide(distance) {
    const along = Math.min(this.path.length - 2, distance);
    const i = Math.floor(along);
    const a = this.path[i];
    const b = this.path[i + 1];
    const part = along - i;
    const t = along / this.path.length;
    const fan = 23 + 56 * Math.pow(Math.sin(TWO_PI * (t * 1.37 + 0.08)), 2);
    const offset = this.lane * fan * Math.cos(t * 7.1 - 0.45)
                 + 6 * Math.sin(t * 13 + this.phase);
    return { x: a.x + (b.x - a.x) * part + a.nx * offset,
             y: a.y + (b.y - a.y) * part + a.ny * offset };
  }

  place() {
    this.position = this.guide(this.distance);
    const ahead = this.guide(this.distance + 1);
    this.velocity = { x: ahead.x - this.position.x, y: ahead.y - this.position.y };
  }

  collect(dx, dy, squared, other) {
    this.count++;
    this.alignX += other.velocity.x;
    this.alignY += other.velocity.y;
    this.cohereX += dx;
    this.cohereY += dy;
    if (squared < 19 * 19) {
      this.separateX -= dx / (squared + 1);
      this.separateY -= dy / (squared + 1);
    }
  }

  fly(ctx) {
    this.distance += this.speed / 3;
    if (this.distance >= this.path.length - 4) {
      this.distance = random(0, 12);
      this.place();
      return;
    }

    const { x, y } = this.position;
    const guide = this.guide(this.distance + 4);
    const dx = guide.x - x;
    const dy = guide.y - y;
    const distance = Math.hypot(dx, dy) || 1;
    const velocity = this.velocity;
    let ax = (this.speed * dx / distance - velocity.x) * 0.16;
    let ay = (this.speed * dy / distance - velocity.y) * 0.16;

    if (this.count) {
      const repel = Math.max(0.15, Math.hypot(this.separateX, this.separateY));
      ax += mode.separation * this.separateX / repel;
      ay += mode.separation * this.separateY / repel;
      ax += mode.alignment * (this.alignX / this.count - velocity.x);
      ay += mode.alignment * (this.alignY / this.count - velocity.y);
      ax += mode.cohesion * this.cohereX / (this.count * 12);
      ay += mode.cohesion * this.cohereY / (this.count * 12);
    }
    if (pointer) {
      const px = pointer.x - x;
      const py = pointer.y - y;
      const length = Math.hypot(px, py) || 1;
      ax += 0.44 * (3.4 * px / length - velocity.x);
      ay += 0.44 * (3.4 * py / length - velocity.y);
    }

    const turn = Math.abs(velocity.x * ay - velocity.y * ax);
    velocity.x += ax;
    velocity.y += ay;
    const limit = Math.max(1, Math.hypot(velocity.x, velocity.y) / 3.65);
    velocity.x /= limit;
    velocity.y /= limit;
    this.position.x += velocity.x;
    this.position.y += velocity.y;

    const tip = Math.min(1, this.distance / 38, (this.path.length - this.distance) / 30);
    ctx.globalAlpha = 0.62 * tip;
    ctx.lineWidth = this.weight;
    ctx.strokeStyle = this.colour;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(this.position.x, this.position.y);
    if (this.quill && (stepNumber + this.beat) % 6 === 0) {
      const barb = Math.min(4.5, 1 + turn * 3);
      ctx.lineTo(x - velocity.x * 1.3 - velocity.y * barb,
                 y - velocity.y * 1.3 + velocity.x * barb);
    }
    ctx.stroke();
  }
}

function advanceFlock() {
  stepNumber++;
  for (const bird of flock) {
    bird.count = 0;
    bird.separateX = bird.separateY = 0;
    bird.alignX = bird.alignY = 0;
    bird.cohereX = bird.cohereY = 0;
  }
  // Each pair contributes once to both birds before either bird moves.
  for (let i = 0; i < flock.length; i++) {
    const a = flock[i];
    for (let j = i + 1; j < flock.length; j++) {
      const b = flock[j];
      const dx = b.position.x - a.position.x;
      const dy = b.position.y - a.position.y;
      const squared = dx * dx + dy * dy;
      if (squared < 44 * 44) {
        a.collect(dx, dy, squared, b);
        b.collect(-dx, -dy, squared, a);
      }
    }
  }

  const ctx = ink.drawingContext;
  ctx.lineCap = "round";
  // Lift older ink to keep new trajectories legible during long sessions.
  if (stepNumber % 12 === 0) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 0.025;
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "source-over";
  }
  for (const bird of flock) bird.fly(ctx);
  ctx.globalAlpha = 1;
}

function draw() {
  advanceFlock();
  image(paper, 0, 0);
  image(ink, 0, 0);
}

function keyPressed() {
  const choice = key.toLowerCase();
  if (RULES[choice]) mode = RULES[choice];
  if (choice === "r") resetFlight();
  if (choice === "p") saveCanvas("crosswind", "png");
}
