// — MOTH —
// Hold still → she trusts you → she lands
// When landed → iridescent wings, slow ride
// Flowers unfurl petal by petal

let handPose, video, hands = [];
let handX, handY, prevHandX, prevHandY;
let handSpeed = 0, handPresent = false;
let trust = 0;
let moth, flowers = [], debris = [];

let timeOfDay = 0;
let timeDir = 1;
let timeCycleSpeed = 0.0003;

let osc, noiseOsc;
let lastAmp = 0;
let audioStarted = false;

// Intro
let introState = 'showing'; // 'showing' | 'fading' | 'done'
let introAlpha = 0;         // fades in
let introFadeOut = 0;       // fades out
let introTimer = 0;
let introDuration = 380;    // frames before fade begins
let lines = [
  { text: 'somewhere on the forest floor',  delay: 40,  size: 13, italic: true  },
  { text: 'she lives.',                      delay: 90,  size: 13, italic: true  },
  { text: '',                                delay: 140, size: 0,  italic: false },
  { text: 'raise your hand.',                delay: 160, size: 11, italic: false },
  { text: 'hold very still.',                delay: 210, size: 11, italic: false },
  { text: 'wait.',                           delay: 270, size: 11, italic: false },
  { text: '',                                delay: 300, size: 0,  italic: false },
  { text: 'she will come to you',            delay: 320, size: 10, italic: true  },
  { text: 'when she is ready.',              delay: 350, size: 10, italic: true  },
];
let lineAlphas = [];

function preload() {
  handPose = ml5.handPose({ flipped: true });
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  video = createCapture(VIDEO, { flipped: true });
  video.size(640, 480);
  video.hide();
  handPose.detectStart(video, function(results) { hands = results; });
  moth = new Moth(width / 2, height / 2);

  for (let i = 0; i < 200; i++) {
    debris.push({
      x: random(width), y: random(height),
      w: random(4, 16), h: random(1, 4),
      angle: random(TWO_PI),
      r: random(20, 55), g: random(35, 70), b: random(10, 35),
      a: random(40, 90)
    });
  }

  osc = new p5.Oscillator('sine');
  osc.amp(0); osc.start();
  noiseOsc = new p5.Noise('pink');
  noiseOsc.amp(0); noiseOsc.start();

  for (let i = 0; i < lines.length; i++) lineAlphas.push(0);
}

function mousePressed() {
  if (!audioStarted) { getAudioContext().resume(); audioStarted = true; }
  if (introState === 'showing' && introTimer > 60) introState = 'fading';
}

function draw() {
  timeOfDay += timeCycleSpeed * timeDir;
  if (timeOfDay >= 1) { timeOfDay = 1; timeDir = -1; }
  if (timeOfDay <= 0) { timeOfDay = 0; timeDir = 1; }

  let bgR = lerp(8, 45, timeOfDay);
  let bgG = lerp(14, 38, timeOfDay);
  let bgB = lerp(10, 28, timeOfDay);
  background(bgR, bgG, bgB);

  if (timeOfDay > 0.3) {
    noStroke();
    fill(255, 220, 150, map(timeOfDay, 0.3, 1, 0, 18));
    rect(0, 0, width, height);
  }

  drawFloor();
  updateHand();
  updateTrust();
  updateSound();

  for (let i = flowers.length - 1; i >= 0; i--) {
    flowers[i].update();
    flowers[i].show();
    if (flowers[i].dead()) flowers.splice(i, 1);
  }

  moth.update();
  moth.show();
  drawHandGlow();
  drawStars();
  drawUI();

  if (introState !== 'done') drawIntro();
}

function drawStars() {
  if (timeOfDay > 0.8) return;
  let starAlpha = map(timeOfDay, 0, 0.8, 100, 0);
  randomSeed(42);
  noStroke();
  for (let i = 0; i < 120; i++) {
    let sx = random(width), sy = random(height * 0.7), ss = random(0.5, 2);
    fill(255, 250, 220, starAlpha * random(0.4, 1));
    ellipse(sx, sy, ss, ss);
  }
  randomSeed();
}

function drawIntro() {
  introTimer++;

  // Fade entire overlay out after duration
  if (introTimer > introDuration && introState === 'showing') {
    introState = 'fading';
  }

  if (introState === 'fading') {
    introFadeOut += 2.5;
    if (introFadeOut >= 255) { introState = 'done'; return; }
  }

  let overlayAlpha = introState === 'fading' ? map(introFadeOut, 0, 255, 210, 0) : 210;

  // Dark overlay
  noStroke();
  fill(8, 12, 8, overlayAlpha);
  rect(0, 0, width, height);

  // Tiny floating particles in bg during intro
  randomSeed(99);
  for (let i = 0; i < 40; i++) {
    let px = random(width);
    let py = random(height);
    let pa = sin((introTimer * 0.01 + i) * 0.7) * 0.5 + 0.5;
    fill(180, 200, 160, overlayAlpha * pa * 0.15);
    ellipse(px, py, random(1, 3), random(1, 3));
  }
  randomSeed();

  // Lines
  let cx = width / 2;
  let cy = height / 2 - 60;
  let lineHeight = 36;

  textAlign(CENTER);
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];
    if (l.size === 0) continue;
    if (introTimer >= l.delay) {
      lineAlphas[i] = min(lineAlphas[i] + 3, 255);
    }
    let a = lineAlphas[i] * (overlayAlpha / 210);
    if (a <= 0) continue;

    if (l.italic) {
      textFont('Georgia');
      textStyle(ITALIC);
    } else {
      textFont('monospace');
      textStyle(NORMAL);
    }
    textSize(l.size * (width / 800) + l.size); // responsive
    fill(220, 215, 200, a);
    text(l.text, cx, cy + i * lineHeight);
  }

  // Click to begin — pulses at bottom
  if (introTimer > 300) {
    let pulse = map(sin(introTimer * 0.06), -1, 1, 60, 160);
    let pa = pulse * (overlayAlpha / 210);
    textFont('monospace');
    textStyle(NORMAL);
    textSize(9);
    fill(180, 175, 160, pa);
    text('click anywhere to begin', cx, height - 40);
  }

  textAlign(LEFT);
  textStyle(NORMAL);
}

function drawFloor() {
  noStroke();
  let fb = map(timeOfDay, 0, 1, 1, 1.8);
  for (let d of debris) {
    fill(d.r * fb, d.g * fb, d.b * fb, d.a);
    push();
    translate(d.x, d.y);
    rotate(d.angle);
    ellipse(0, 0, d.w, d.h);
    pop();
  }
}

function updateHand() {
  prevHandX = handX;
  prevHandY = handY;
  if (hands.length > 0) {
    let tip = hands[0].keypoints[8];
    handX = map(tip.x, 0, video.width, 0, width);
    handY = map(tip.y, 0, video.height, 0, height);
    handPresent = true;
    if (prevHandX !== undefined) {
      handSpeed = dist(handX, handY, prevHandX, prevHandY);
    }
  } else {
    handPresent = false;
    handSpeed = 0;
  }
}

function updateTrust() {
  if (!handPresent) { trust = lerp(trust, 0, 0.01); return; }
  let stillness = max(0, 1 - handSpeed / 12);
  trust = lerp(trust, stillness, handSpeed > 8 ? 0.04 : 0.005);
  trust = constrain(trust, 0, 1);
}

function updateSound() {
  if (!audioStarted) return;
  let baseFreq = map(trust, 0, 1, 80, 220) + map(timeOfDay, 0, 1, 0, 40);
  osc.freq(baseFreq);
  let targetAmp = handPresent
    ? (moth.scared ? 0.02 : map(trust, 0, 1, 0, 0.12))
    : map(timeOfDay, 0, 1, 0.02, 0.06);
  lastAmp = lerp(lastAmp, targetAmp, 0.05);
  osc.amp(lastAmp);
  let noiseAmp = moth.scared ? map(moth.vel.mag(), 0, 5, 0.01, 0.06) : 0.004;
  noiseOsc.amp(lerp(noiseOsc.getLevel ? noiseOsc.getLevel() : noiseAmp, noiseAmp, 0.08));
}

function drawHandGlow() {
  if (!handPresent) return;
  noStroke();
  // Glow shifts iridescent when moth is landed
  let gr, gg, gb;
  if (moth && moth.landed) {
    let t = (frameCount * 0.015) % 1;
    gr = 150 + 105 * sin(t * TWO_PI);
    gg = 150 + 105 * sin(t * TWO_PI + TWO_PI / 3);
    gb = 150 + 105 * sin(t * TWO_PI + 2 * TWO_PI / 3);
  } else {
    gr = map(timeOfDay, 0, 1, 200, 240);
    gg = map(timeOfDay, 0, 1, 175, 210);
    gb = map(timeOfDay, 0, 1, 110, 140);
  }
  for (let r = map(trust, 0, 1, 40, 110); r > 0; r -= 8) {
    fill(gr, gg, gb, map(trust, 0, 1, 3, 16) * (r / 110));
    ellipse(handX, handY, r * 2, r * 2);
  }
}

function drawUI() {
  noStroke();
  fill(255, 255, 255, 12);
  rect(20, height - 34, 100, 5, 3);
  fill(220, 200, 140, 90);
  rect(20, height - 34, trust * 100, 5, 3);
  fill(255, 255, 255, 12);
  rect(20, height - 24, 100, 3, 2);
  fill(255, 220, 130, 80);
  rect(20, height - 24, timeOfDay * 100, 3, 2);
  fill(255, 255, 255, 55);
  textSize(9); textFont('monospace');
  let statusText = moth.landed ? 'landed ♡' : (handPresent ? (handSpeed < 3 ? 'still...' : 'too fast') : 'no hand');
  text(statusText, 20, height - 42);
  text('click to enable sound', 20, height - 56);
}

// ── MOTH ──────────────────────────────────────────

class Moth {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.angle = 0;
    this.targetAngle = 0;
    this.wingAngle = 0;
    this.wingSpeed = 0.08;
    this.wingOpen = 0.5;
    this.scared = false;
    this.landed = false;
    this.landedTime = 0;
    this.landT = 0;        // 0→1 landing transition
    this.iridescentT = 0;  // cycles for color shift
    this.lastFlower = createVector(x, y);
    this.wanderAngle = random(TWO_PI);
    this.landOffsetY = -12;
    this.destination = createVector(random(80, width - 80), random(80, height - 80));
    this.destTimer = 0;
    this.destInterval = floor(random(80, 160));
  }

  update() {
    this.iridescentT += 0.018;

    // ── Landing logic ──
    if (handPresent && !this.scared) {
      let d = dist(this.pos.x, this.pos.y, handX, handY);
      if (!this.landed && trust > 0.85 && d < 38 && handSpeed < 2.5) {
        this.landed = true;
        this.landedTime = frameCount;
      }
      if (this.landed && handSpeed > 7) {
        this.landed = false;
        this.scared = true;
        this.landT = 0;
        this.vel = createVector(random(-3, 3), random(-3, 3));
      }
    }
    if (!handPresent && this.landed) {
      this.landed = false;
      this.landT = 0;
    }

    // Smooth landing transition
    this.landT = lerp(this.landT, this.landed ? 1 : 0, 0.04);

    // ── Movement ──
    if (this.landed) {
      let targetX = handX;
      let targetY = handY + this.landOffsetY;
      this.pos.x = lerp(this.pos.x, targetX, 0.07);
      this.pos.y = lerp(this.pos.y, targetY, 0.07);
      this.vel.mult(0.4);
      this.targetAngle = -HALF_PI;
    } else if (handPresent) {
      let toHand = p5.Vector.sub(createVector(handX, handY), this.pos);
      let d = toHand.mag();
      if (handSpeed > 10) {
        this.scared = true;
        this.acc.add(toHand.copy().normalize().mult(-3.5));
      } else if (trust > 0.4 && d < 320) {
        this.scared = false;
        this.acc.add(toHand.copy().normalize().mult(map(trust, 0.4, 1, 0.3, 1.6)));
      } else if (d < 120 && trust < 0.3) {
        this.scared = true;
        this.acc.add(toHand.copy().normalize().mult(-1.2));
      } else {
        this.scared = false;
        this.wander();
      }
    } else {
      this.scared = false;
      this.wander();
    }

    if (!this.landed) {
      this.vel.add(this.acc);
      this.vel.limit(this.scared ? 4.5 : map(trust, 0, 1, 2.0, 3.2));
      this.vel.mult(0.88);
      this.pos.add(this.vel);
      let m = 60;
      if (this.pos.x < m) this.vel.x += 0.5;
      if (this.pos.x > width - m) this.vel.x -= 0.5;
      if (this.pos.y < m) this.vel.y += 0.5;
      if (this.pos.y > height - m) this.vel.y -= 0.5;
      if (this.vel.mag() > 0.3) this.targetAngle = this.vel.heading() + HALF_PI;
    }

    this.acc.mult(0);

    let da = this.targetAngle - this.angle;
    while (da > PI) da -= TWO_PI;
    while (da < -PI) da += TWO_PI;
    this.angle += da * 0.08;

    // ── Wings ──
    if (this.landed) {
      // Gently open and hold — slow breathing flutter
      this.wingAngle += 0.025;
      let breathe = 0.55 + 0.2 * sin(this.wingAngle);
      this.wingOpen = lerp(this.wingOpen, breathe, 0.04);
    } else if (this.scared) {
      this.wingAngle += 0.22;
      this.wingOpen = lerp(this.wingOpen, abs(sin(this.wingAngle)), 0.15);
    } else {
      this.wingAngle += map(trust, 0, 1, 0.07, 0.05);
      this.wingOpen = lerp(this.wingOpen, abs(sin(this.wingAngle)), 0.1);
    }

    if (!this.landed && !this.scared &&
        dist(this.pos.x, this.pos.y, this.lastFlower.x, this.lastFlower.y) > 30) {
      flowers.push(new Flower(this.pos.x, this.pos.y));
      this.lastFlower = this.pos.copy();
    }
  }

  wander() {
    this.destTimer++;
    let dToDest = dist(this.pos.x, this.pos.y, this.destination.x, this.destination.y);
    if (this.destTimer > this.destInterval || dToDest < 30) {
      this.destination.x = random(80, width - 80);
      this.destination.y = random(80, height - 80);
      this.destInterval = floor(random(80, 180));
      this.destTimer = 0;
    }
    // Steer toward destination
    let dx = this.destination.x - this.pos.x;
    let dy = this.destination.y - this.pos.y;
    let d = sqrt(dx * dx + dy * dy);
    let force = map(d, 0, 300, 0.2, 1.4);
    this.acc.x += (dx / d) * force;
    this.acc.y += (dy / d) * force;
    // Slight organic flutter on path
    this.wanderAngle += random(-0.2, 0.2);
    this.acc.x += cos(this.wanderAngle) * 0.2;
    this.acc.y += sin(this.wanderAngle) * 0.2;
  }

  // Iridescent color: cycles through hues smoothly
  iridescentColor(offset, alpha) {
    let t = this.iridescentT + offset;
    let r = 160 + 95 * sin(t);
    let g = 160 + 95 * sin(t + TWO_PI / 3);
    let b = 160 + 95 * sin(t + 2 * TWO_PI / 3);
    return [r, g, b, alpha];
  }

  show() {
    let flutter = this.wingOpen;

    // Night glow
    let glowAmt = map(timeOfDay, 0, 1, 38, 0);
    if (glowAmt > 0) {
      noStroke();
      fill(200, 190, 150, glowAmt * flutter);
      ellipse(this.pos.x, this.pos.y, 38, 38);
    }

    // Landing shimmer halo
    if (this.landT > 0.05) {
      noStroke();
      let ic = this.iridescentColor(0, this.landT * 30);
      for (let r = 50; r > 0; r -= 10) {
        fill(ic[0], ic[1], ic[2], this.landT * 12 * (r / 50));
        ellipse(this.pos.x, this.pos.y, r * 2, r * 2);
      }
    }

    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.angle);

    // Wing colors: blend from natural to iridescent on landing
    let naturalR = map(trust, 0, 1, 150, 210);
    let naturalG = map(trust, 0, 1, 140, 190);
    let naturalB = map(trust, 0, 1, 105, 150);

    // Draw each wing panel with slightly offset iridescent hue
    // Shadow
    fill(0, 0, 0, 40);
    this.drawWings(flutter, 5, 0, 0, 0, 40);

    // Upper wings — two panels with color offset
    this.drawUpperWingPair(flutter, naturalR, naturalG, naturalB);

    // Lower wings
    this.drawLowerWingPair(flutter, naturalR, naturalG, naturalB);

    // Wing markings
    noStroke();
    let ws = flutter * 22;
    if (this.landT > 0.1) {
      let mc = this.iridescentColor(1.5, 160);
      fill(mc[0], mc[1], mc[2]);
    } else {
      fill(60, 40, 25, 110);
    }
    ellipse(-ws * 0.48, -2, 5, 3);
    ellipse(ws * 0.48, -2, 5, 3);

    // Body
    noStroke();
    fill(42, 36, 28, 245);
    ellipse(0, 2, 5, 16);
    fill(58, 50, 40, 245);
    ellipse(0, -6, 6, 6);

    // Antennae
    let sway = this.landed ? 0 : flutter * 4;
    stroke(175, 155, 115, 130);
    strokeWeight(0.8);
    noFill();
    beginShape(); vertex(0, -6); quadraticVertex(-6 - sway, -14, -9, -20); endShape();
    beginShape(); vertex(0, -6); quadraticVertex(6 + sway, -14, 9, -20); endShape();
    noStroke();
    // Iridescent antenna tips when landed
    if (this.landT > 0.1) {
      let tc = this.iridescentColor(2.0, 180 * this.landT);
      fill(tc[0], tc[1], tc[2], tc[3]);
    } else {
      fill(210, 185, 130, 160);
    }
    ellipse(-9, -20, 3, 3);
    ellipse(9, -20, 3, 3);

    pop();
  }

  drawUpperWingPair(flutter, nr, ng, nb) {
    let w = flutter * 26, h = 18;
    // Left upper
    let lc = this.landT > 0.05 ? this.iridescentColor(0, 210) : [nr, ng, nb, 210];
    fill(lc[0], lc[1], lc[2], lc[3]);
    noStroke();
    beginShape();
    vertex(0, 0);
    quadraticVertex(-w, -h * 0.3, -w * 0.7, h * 0.6);
    quadraticVertex(-w * 0.2, h * 0.8, 0, 0);
    endShape(CLOSE);
    // Right upper — slightly offset hue
    let rc = this.landT > 0.05 ? this.iridescentColor(0.4, 210) : [nr, ng, nb, 210];
    fill(rc[0], rc[1], rc[2], rc[3]);
    beginShape();
    vertex(0, 0);
    quadraticVertex(w, -h * 0.3, w * 0.7, h * 0.6);
    quadraticVertex(w * 0.2, h * 0.8, 0, 0);
    endShape(CLOSE);
  }

  drawLowerWingPair(flutter, nr, ng, nb) {
    let w = flutter * 26, h = 18;
    let lc = this.landT > 0.05 ? this.iridescentColor(0.8, 190) : [nr * 0.9, ng * 0.9, nb * 0.9, 190];
    fill(lc[0], lc[1], lc[2], lc[3]);
    noStroke();
    beginShape();
    vertex(0, 4);
    quadraticVertex(-w * 0.7, h * 0.5, -w * 0.4, h);
    quadraticVertex(-w * 0.1, h * 1.1, 0, 4);
    endShape(CLOSE);
    let rc = this.landT > 0.05 ? this.iridescentColor(1.2, 190) : [nr * 0.9, ng * 0.9, nb * 0.9, 190];
    fill(rc[0], rc[1], rc[2], rc[3]);
    beginShape();
    vertex(0, 4);
    quadraticVertex(w * 0.7, h * 0.5, w * 0.4, h);
    quadraticVertex(w * 0.1, h * 1.1, 0, 4);
    endShape(CLOSE);
  }

  drawWings(open, offsetY, r, g, b, a) {
    let w = open * 26, h = 18;
    fill(r, g, b, a);
    noStroke();
    beginShape(); vertex(0, offsetY); quadraticVertex(-w, -h * 0.3 + offsetY, -w * 0.7, h * 0.6 + offsetY); quadraticVertex(-w * 0.2, h * 0.8 + offsetY, 0, offsetY); endShape(CLOSE);
    beginShape(); vertex(0, offsetY); quadraticVertex(w, -h * 0.3 + offsetY, w * 0.7, h * 0.6 + offsetY); quadraticVertex(w * 0.2, h * 0.8 + offsetY, 0, offsetY); endShape(CLOSE);
    beginShape(); vertex(0, offsetY + 4); quadraticVertex(-w * 0.7, h * 0.5 + offsetY, -w * 0.4, h + offsetY); quadraticVertex(-w * 0.1, h * 1.1 + offsetY, 0, offsetY + 4); endShape(CLOSE);
    beginShape(); vertex(0, offsetY + 4); quadraticVertex(w * 0.7, h * 0.5 + offsetY, w * 0.4, h + offsetY); quadraticVertex(w * 0.1, h * 1.1 + offsetY, 0, offsetY + 4); endShape(CLOSE);
  }
}

// ── FLOWER ────────────────────────────────────────

class Flower {
  constructor(x, y) {
    this.x = x + random(-10, 10);
    this.y = y + random(-10, 10);
    this.age = 0;
    this.lifespan = random(700, 1400);
    this.petalCount = floor(random(4, 7));
    this.maxSize = random(5, 13);
    this.baseAngle = random(TWO_PI);
    this.stemHeight = 0;
    this.maxStem = random(14, 42);
    this.leaves = [
      { side: random() > 0.5 ? 1 : -1, pos: random(0.3, 0.6), size: random(6, 14), angle: random(-0.4, 0.4) },
      { side: random() > 0.5 ? 1 : -1, pos: random(0.5, 0.8), size: random(5, 11), angle: random(-0.4, 0.4) }
    ];
    // Each petal gets its own unfurl progress and delay
    this.petalProgress = [];
    for (let i = 0; i < this.petalCount; i++) {
      this.petalProgress.push(0);
    }
    let p = random([[210,130,170],[240,210,130],[160,190,220],[200,150,190],[180,220,160],[230,180,140]]);
    this.r = p[0]; this.g = p[1]; this.b = p[2];

    // Gentle sway
    this.swayPhase = random(TWO_PI);
    this.swaySpeed = random(0.008, 0.018);
    this.swayAmt = random(0.02, 0.06);
  }

  update() {
    this.age++;
    this.swayPhase += this.swaySpeed;

    let growPhase = this.age / (this.lifespan * 0.3);
    this.stemHeight = min(this.maxStem, this.maxStem * growPhase);
    this.currentStem = this.stemHeight * map(timeOfDay, 0, 1, 1, 1.4);

    // Petals unfurl one by one with staggered delays
    let bloomStart = this.lifespan * 0.05;
    for (let i = 0; i < this.petalCount; i++) {
      let delay = i * (this.lifespan * 0.04); // each petal delayed
      let petalAge = this.age - bloomStart - delay;
      let unfurlDuration = this.lifespan * 0.12;
      if (petalAge > 0) {
        this.petalProgress[i] = min(1, petalAge / unfurlDuration);
      }
    }
  }

  show() {
    let progress = this.age / this.lifespan;
    // Overall fade — petals handle their own bloom, just fade at end
    let fade = progress > 0.8 ? map(progress, 0.8, 1, 1, 0) : 1;
    if (fade <= 0) return;

    let stemH = this.currentStem || this.stemHeight;
    let sway = sin(this.swayPhase) * this.swayAmt;

    push();
    translate(this.x, this.y);
    rotate(sway);

    // Stem
    if (stemH > 2) {
      stroke(55, 95, 42, fade * 180);
      strokeWeight(1.2);
      line(0, 0, 0, -stemH);
      noStroke();
      for (let leaf of this.leaves) {
        let leafY = -stemH * leaf.pos;
        let ls = leaf.size * min(1, this.age / (this.lifespan * 0.25));
        fill(62, 110, 48, fade * 155);
        push();
        translate(0, leafY);
        rotate(leaf.angle + leaf.side * 0.6);
        ellipse(leaf.side * ls * 0.5, 0, ls, ls * 0.4);
        pop();
      }
    }

    // Flower head
    push();
    translate(0, -stemH);

    // Draw each petal individually — unfurling from center outward
    noStroke();
    for (let i = 0; i < this.petalCount; i++) {
      let pp = this.petalProgress[i];
      if (pp <= 0) continue;

      let petalAngle = this.baseAngle + (TWO_PI / this.petalCount) * i;
      // Size grows as it unfurls
      let s = this.maxSize * pp;
      // Petal starts folded (close to center) and opens outward
      let reach = pp; // 0=closed, 1=fully open
      let alpha = fade * min(1, pp * 2) * 190;

      push();
      rotate(petalAngle);
      // Slight scale/rotate unfurl effect
      let unfurlAngle = (1 - pp) * 0.8; // starts slightly rotated inward
      rotate(unfurlAngle);
      fill(this.r, this.g, this.b, alpha);
      ellipse(s * 0.55 * reach, 0, s * 1.1, s * 0.6);
      pop();
    }

    // Center — pops in after petals start
    let centerProgress = min(1, max(0, (this.petalProgress[0] - 0.3) / 0.4));
    if (centerProgress > 0) {
      fill(245, 230, 150, fade * centerProgress * 210);
      ellipse(0, 0, this.maxSize * 0.5 * centerProgress, this.maxSize * 0.5 * centerProgress);
    }

    pop();
    pop();
  }

  dead() { return this.age >= this.lifespan; }
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function keyPressed() {
  if (key === 'f' || key === 'F') {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else document.exitFullscreen();
  }
}