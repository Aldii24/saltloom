import { PART_SPECS } from "./catalog.js";
import { reviewCommission } from "./jobs.js";

const STEP_MS = 1000 / 60;
let NEXT_ID = 1;

export function createYard(seed = 1) {
  const Matter = globalThis.Matter;
  const engine = Matter.Engine.create({ enableSleeping: false });
  engine.gravity.y = 0.9;
  engine.positionIterations = 10;
  engine.velocityIterations = 8;
  const yard = {
    Matter,
    engine,
    parts: [],
    lashes: [],
    stones: [],
    particles: [],
    mode: "build",
    time: 0.4,
    boreShift: 0,
    acc: 0,
    wind: 0.72,
    squall: 0,
    grit: 22,
    gritMax: 28,
    job: "ember",
    progress: 0,
    hold: 0,
    ledger: {},
    keptFlash: 0,
    note: "Lash a craft, then run the tide.",
    nest: { x: 1148, y: 476, r: 38 },
    brokenSalt: 0,
    stacked: false,
    shake: 0,
    rng: createRng(seed),
    sampleWater: (x) => 560,
    hits: [],
    puff: [],
  };
  yard.sampleWater = (x) => waterLine(yard, x);
  addShelfStones(yard);
  Matter.Events.on(engine, "collisionStart", (event) => noteImpacts(yard, event));
  return yard;
}

export function createRng(seed) {
  let state = seed >>> 0 || 1;
  return function rng() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function addShelfStones(yard) {
  const { Bodies } = yard.Matter;
  const stones = [
    { kind: "quay", x: 190, y: 600, w: 360, h: 200 },
    { kind: "isle", x: 1132, y: 598, w: 296, h: 216 },
    { kind: "floor", x: 640, y: 760, w: 1400, h: 80 },
    { kind: "ramp", x: 392, y: 528, w: 168, h: 18, angle: 0.42 },
    { kind: "reef", x: 560, y: 548, w: 86, h: 28, angle: -0.2 },
    { kind: "reef", x: 690, y: 566, w: 120, h: 36 },
    { kind: "reef", x: 830, y: 552, w: 74, h: 26, angle: 0.18 },
  ];
  for (const stone of stones) {
    const body = Bodies.rectangle(stone.x, stone.y, stone.w, stone.h, {
      isStatic: true,
      angle: stone.angle ?? 0,
      friction: 0.9,
      restitution: 0.02,
      label: stone.kind,
    });
    yard.stones.push({ ...stone, body });
    yard.Matter.Composite.add(yard.engine.world, body);
  }
}

export function clearBuiltParts(yard) {
  for (const part of [...yard.parts]) removePart(yard, part, false);
  yard.particles.length = 0;
  yard.brokenSalt = 0;
  yard.stacked = false;
  yard.progress = 0;
  yard.hold = 0;
  yard.note = "The shelf is clear.";
}

export function spawnPart(yard, kind, x, y, angle = 0, opts = {}) {
  const spec = PART_SPECS[kind];
  if (!spec) return null;
  if (!opts.free && yard.parts.filter((part) => !part.dead && part.kind !== "shard").length >= 56) {
    yard.note = "The shelf is full. Scrap something.";
    return null;
  }
  if (kind === "nut" && yard.parts.some((part) => part.kind === "nut" && !part.dead)) {
    yard.note = "One ember nut is the whole errand.";
    return null;
  }
  if (!opts.free && yard.grit < spec.cost) {
    yard.note = "Not enough grit. Scrap, or keep a commission.";
    return null;
  }
  const { Bodies, Body, Composite } = yard.Matter;
  const options = {
    angle,
    density: spec.density,
    friction: spec.friction,
    restitution: spec.restitution,
    frictionAir: kind === "vane" || kind === "lung" ? 0.02 : 0.012,
    chamfer: spec.chamfer ? { radius: spec.chamfer } : undefined,
    isStatic: spec.fixed === true,
    label: kind,
  };
  const body = spec.radius
    ? Bodies.circle(x, y, spec.radius, options)
    : Bodies.rectangle(x, y, spec.w, spec.h, options);
  if (opts.velocity) Body.setVelocity(body, opts.velocity);
  const part = {
    id: NEXT_ID++,
    kind,
    body,
    heat: kind === "lantern" ? 0.85 : 0.2,
    salt: opts.salt ?? 0,
    wet: 0,
    wasWet: false,
    cracked: false,
    dead: false,
    life: opts.life ?? Infinity,
    leftShelf: x < 420,
    hw: spec.radius ?? spec.w / 2,
    hh: spec.radius ?? spec.h / 2,
    lift: spec.lift,
  };
  yard.parts.push(part);
  Composite.add(yard.engine.world, body);
  if (!opts.free) yard.grit -= spec.cost;
  return part;
}

export function lashKelpBetween(yard, partA, partB, opts = {}) {
  if (!partA || !partB || partA === partB || partA.dead || partB.dead) return null;
  const ax = partA.body.position.x;
  const ay = partA.body.position.y;
  const bx = partB.body.position.x;
  const by = partB.body.position.y;
  const rest = Math.hypot(ax - bx, ay - by);
  if (rest < 8 || rest > (opts.max ?? 360)) {
    yard.note = "That kelp will not reach.";
    return null;
  }
  if (!opts.free && yard.grit < 1) {
    yard.note = "Kelp costs a grit.";
    return null;
  }
  const stiff = opts.stiff === true;
  const constraint = yard.Matter.Constraint.create({
    bodyA: partA.body,
    bodyB: partB.body,
    stiffness: stiff ? 0.42 : 0.06,
    damping: stiff ? 0.25 : 0.08,
    length: rest * (opts.slack ?? 1),
  });
  const lash = {
    id: NEXT_ID++,
    constraint,
    rest,
    salt: opts.salt ?? 0,
    stretch: 1,
    stiff,
    partA,
    partB,
  };
  yard.lashes.push(lash);
  yard.Matter.Composite.add(yard.engine.world, constraint);
  if (!opts.free) yard.grit -= 1;
  return lash;
}

export function scrapAt(yard, x, y) {
  const part = pickPart(yard, x, y);
  if (!part) return null;
  const refund = part.kind === "shard" ? 0 : 1;
  removePart(yard, part, true);
  yard.grit = Math.min(yard.gritMax, yard.grit + refund);
  yard.note = "Scrapped. A grit comes back.";
  return part;
}

export function pickPart(yard, x, y) {
  const found = yard.Matter.Query.point(
    yard.parts.filter((part) => !part.dead).map((part) => part.body),
    { x, y },
  );
  if (found.length === 0) return null;
  const body = found[found.length - 1];
  return yard.parts.find((part) => part.body === body) ?? null;
}

export function removePart(yard, part, burst) {
  part.dead = true;
  const lashes = yard.lashes.filter((lash) => lash.partA === part || lash.partB === part);
  for (const lash of lashes) dropLash(yard, lash, false);
  yard.Matter.Composite.remove(yard.engine.world, part.body);
  yard.parts = yard.parts.filter((item) => item !== part);
  if (burst) burstParticles(yard, part.body.position.x, part.body.position.y, part.kind === "lantern" ? "ember" : "fiber", 10);
}

function dropLash(yard, lash, burst) {
  yard.Matter.Composite.remove(yard.engine.world, lash.constraint);
  yard.lashes = yard.lashes.filter((item) => item !== lash);
  if (!burst) return;
  const mid = lashMidpoint(lash);
  burstParticles(yard, mid.x, mid.y, lash.salt > 0.45 ? "salt" : "fiber", 8);
  yard.shake = Math.max(yard.shake, 0.35);
}

export function triggerSquall(yard) {
  if (yard.mode !== "run") {
    yard.note = "Run the yard before you call a squall.";
    return;
  }
  yard.squall = 1.7;
  yard.shake = 1;
  yard.note = "Squall on the shelf.";
  for (const part of yard.parts) {
    if (part.dead || part.body.isStatic) continue;
    const height = Math.max(0, 540 - part.body.position.y);
    yard.Matter.Body.applyForce(part.body, part.body.position, {
      x: 0.018 + height * 0.00004,
      y: -0.008,
    });
  }
}

export function puffBellows(yard, part) {
  if (!part || part.kind !== "bellows" || part.dead) return;
  const angle = part.body.angle;
  const force = { x: Math.cos(angle) * 0.11, y: Math.sin(angle) * 0.11 };
  yard.Matter.Body.applyForce(part.body, part.body.position, { x: -force.x * 0.25, y: -force.y * 0.25 });
  for (const other of yard.parts) {
    if (other === part || other.dead || other.body.isStatic) continue;
    const dx = other.body.position.x - part.body.position.x;
    const dy = other.body.position.y - part.body.position.y;
    const along = dx * Math.cos(angle) + dy * Math.sin(angle);
    const side = Math.abs(-dx * Math.sin(angle) + dy * Math.cos(angle));
    if (along > 0 && along < 150 && side < 48) {
      yard.Matter.Body.applyForce(other.body, other.body.position, {
        x: force.x * (1.15 - along / 150),
        y: force.y * (1.15 - along / 150),
      });
    }
  }
  const nose = {
    x: part.body.position.x + Math.cos(angle) * 28,
    y: part.body.position.y + Math.sin(angle) * 28,
  };
  burstParticles(yard, nose.x, nose.y, "puff", 14);
  yard.note = "The bellows coughs.";
}

export function stepYard(yard, dtMs) {
  if (yard.mode === "build") {
    yard.time += dtMs / 1000 * 0.18;
    ageParticles(yard, dtMs / 1000);
    yard.keptFlash = Math.max(0, yard.keptFlash - dtMs / 1000);
    return;
  }
  yard.acc += dtMs;
  let guard = 0;
  while (yard.acc >= STEP_MS && guard < 3) {
    yard.acc -= STEP_MS;
    guard += 1;
    const dt = STEP_MS / 1000;
    yard.time += dt;
    yard.squall = Math.max(0, yard.squall - dt * 0.55);
    shareLanternHeat(yard, dt);
    applyTideBuoyancy(yard);
    applyWindOnVanes(yard);
    yard.Matter.Engine.update(yard.engine, STEP_MS);
    crustSaltOnLashings(yard, dt);
    snapOvertensedKelp(yard);
    resolveImpacts(yard);
    ageShards(yard, dt);
    ageParticles(yard, dt);
    reviewCommission(yard, dt);
    yard.keptFlash = Math.max(0, yard.keptFlash - dt);
    yard.shake = Math.max(0, yard.shake - dt * 1.4);
  }
}

export function waterLine(yard, x) {
  const cycle = 34;
  const phase = (yard.time % cycle) / cycle;
  const tide = 568 - (0.5 - 0.5 * Math.cos(phase * Math.PI * 2)) * 158;
  const boreX = boreCenter(yard);
  const bore = Math.exp(-((x - boreX) ** 2) / 14000) * (118 + yard.squall * 30);
  const ripple = Math.sin(x * 0.02 + yard.time * 2.1) * 5 + Math.sin(x * 0.047 - yard.time * 1.3) * 2.5;
  return tide - bore + ripple;
}

export function boreCenter(yard) {
  return ((yard.time * 96 + (yard.boreShift ?? 0)) % 1680) - 180;
}

function shareLanternHeat(yard, dt) {
  const lamps = yard.parts.filter((part) => part.kind === "lantern" && !part.cracked && !part.dead);
  for (const part of yard.parts) {
    if (part.dead) continue;
    if (part.kind === "lantern" && !part.cracked) {
      part.heat = Math.min(1, part.heat + dt * 0.35);
      continue;
    }
    let warm = 0;
    for (const lamp of lamps) {
      const distance = Math.hypot(part.body.position.x - lamp.body.position.x, part.body.position.y - lamp.body.position.y);
      if (distance < 170) warm += (1 - distance / 170) * lamp.heat;
    }
    const cool = part.wet > 0.2 ? 0.55 : 0.08;
    part.heat = Math.min(1, Math.max(0, part.heat + warm * dt * 0.7 - cool * dt));
  }
}

function applyTideBuoyancy(yard) {
  const { Body } = yard.Matter;
  for (const part of yard.parts) {
    if (part.dead || part.body.isStatic) continue;
    const body = part.body;
    const points = [
      { x: body.position.x - part.hw * 0.6, y: body.position.y },
      { x: body.position.x + part.hw * 0.6, y: body.position.y },
      { x: body.position.x, y: body.position.y - part.hh * 0.5 },
      { x: body.position.x, y: body.position.y + part.hh * 0.6 },
    ];
    let under = 0;
    let depth = 0;
    for (const point of points) {
      const line = waterLine(yard, point.x);
      if (point.y > line) {
        under += 1;
        depth += Math.min(90, point.y - line);
      }
    }
    part.wet = under / points.length;
    if (part.wet > 0.45 && !part.wasWet) {
      burstParticles(yard, body.position.x, waterLine(yard, body.position.x), "spray", 8);
    }
    part.wasWet = part.wet > 0.25;
    if (under === 0) continue;
    let lift = part.lift * (0.65 + depth / 120);
    if (part.kind === "lung") lift = 0.00035 + part.heat * 0.0024;
    if (part.kind === "lung" && part.heat > 0.72) Body.setDensity(body, 0.00028);
    else if (part.kind === "lung") Body.setDensity(body, 0.00125);
    const boreX = boreCenter(yard);
    const borePush = Math.exp(-((body.position.x - boreX) ** 2) / 14000) * 0.012 * part.wet;
    Body.applyForce(body, body.position, { x: borePush + yard.squall * 0.004 * part.wet, y: -lift * part.wet });
  }
}

function applyWindOnVanes(yard) {
  const gust = yard.wind + Math.sin(yard.time * 1.6) * 0.18 + yard.squall * 1.35;
  for (const part of yard.parts) {
    if (part.kind !== "vane" || part.dead || part.body.isStatic) continue;
    const angle = part.body.angle;
    const nose = {
      x: part.body.position.x + Math.cos(angle) * 36,
      y: part.body.position.y + Math.sin(angle) * 36,
    };
    const face = 0.4 + Math.abs(Math.sin(angle));
    const mag = gust * 0.0048 * face;
    yard.Matter.Body.applyForce(part.body, nose, { x: mag, y: -Math.abs(mag) * 0.42 });
  }
}

function crustSaltOnLashings(yard, dt) {
  for (const lash of yard.lashes) {
    const mid = lashMidpoint(lash);
    const line = waterLine(yard, mid.x);
    const inSplash = mid.y > line - 20 && mid.y < line + 48;
    if (inSplash) lash.salt = Math.min(1, lash.salt + dt * 0.085);
    if (yard.squall > 0.2) lash.salt = Math.min(1, lash.salt + dt * 0.2);
    const stiff = lash.salt < 0.82 ? 0.03 + lash.salt * 0.22 : 0.05;
    lash.constraint.stiffness = stiff;
    const dist = lashLength(lash);
    lash.stretch = dist / lash.rest;
  }
}

function snapOvertensedKelp(yard) {
  for (const lash of [...yard.lashes]) {
    const crusted = lash.salt >= 0.82;
    const limit = lash.stiff ? 2.4 : crusted ? 1.08 : 1.45 + Math.min(lash.salt, 0.8) * 0.2;
    const shock = yard.squall > 0.4 && lash.salt > 0.55 && lash.stretch > 1.04;
    if (lash.stretch > limit || shock) dropLash(yard, lash, true);
  }
}

function noteImpacts(yard, event) {
  for (const pair of event.pairs) {
    const speed = Math.hypot(
      pair.bodyA.velocity.x - pair.bodyB.velocity.x,
      pair.bodyA.velocity.y - pair.bodyB.velocity.y,
    );
    if (speed < 4.5) continue;
    yard.hits.push({ a: pair.bodyA, b: pair.bodyB, speed });
  }
}

function resolveImpacts(yard) {
  const hits = yard.hits.splice(0, yard.hits.length);
  for (const hit of hits) {
    for (const body of [hit.a, hit.b]) {
      const part = yard.parts.find((item) => item.body === body && !item.dead);
      if (!part) continue;
      if (part.kind === "salt" && (hit.speed > 7.5 || (part.salt > 0.5 && hit.speed > 5))) shatterSaltBrick(yard, part);
      else if (part.kind === "lantern" && hit.speed > 6.5) crackLantern(yard, part);
      else if (part.kind === "lung" && hit.speed > 9) crackLung(yard, part);
    }
  }
}

function shatterSaltBrick(yard, part) {
  if (part.cracked) return;
  part.cracked = true;
  yard.brokenSalt += 1;
  const { x, y } = part.body.position;
  const angle = part.body.angle;
  removePart(yard, part, false);
  burstParticles(yard, x, y, "salt", 16);
  yard.shake = Math.max(yard.shake, 0.55);
  for (let i = 0; i < 3; i += 1) {
    const shard = spawnPart(yard, "salt", x + (i - 1) * 10, y, angle + (i - 1) * 0.4, {
      free: true,
      life: 2.8,
      velocity: { x: (i - 1) * 2.2, y: -2 - i },
    });
    if (!shard) continue;
    shard.kind = "shard";
    shard.lift = 0.0002;
    yard.Matter.Body.scale(shard.body, 0.42, 0.36);
  }
}

function crackLantern(yard, part) {
  if (part.cracked) return;
  part.cracked = true;
  part.heat = 0.2;
  burstParticles(yard, part.body.position.x, part.body.position.y, "ember", 12);
  yard.note = "A lantern cage splits.";
}

function crackLung(yard, part) {
  if (part.cracked) return;
  part.cracked = true;
  part.heat = 0;
  part.lift = 0.0002;
  yard.Matter.Body.setDensity(part.body, 0.002);
  burstParticles(yard, part.body.position.x, part.body.position.y, "spray", 10);
}

function ageShards(yard, dt) {
  for (const part of [...yard.parts]) {
    if (part.life === Infinity) continue;
    part.life -= dt;
    if (part.life <= 0) removePart(yard, part, false);
  }
}

export function burstParticles(yard, x, y, kind, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = yard.rng() * Math.PI * 2;
    const speed = 20 + yard.rng() * 90;
    yard.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 20,
      life: 0.35 + yard.rng() * 0.55,
      max: 0.9,
      kind,
      size: 1.5 + yard.rng() * 2.8,
    });
  }
  if (yard.particles.length > 260) yard.particles.splice(0, yard.particles.length - 260);
}

function ageParticles(yard, dt) {
  for (const speck of yard.particles) {
    speck.life -= dt;
    speck.vy += 140 * dt;
    speck.x += speck.vx * dt;
    speck.y += speck.vy * dt;
  }
  yard.particles = yard.particles.filter((speck) => speck.life > 0);
}

function lashMidpoint(lash) {
  return {
    x: (lash.constraint.bodyA.position.x + lash.constraint.bodyB.position.x) / 2,
    y: (lash.constraint.bodyA.position.y + lash.constraint.bodyB.position.y) / 2,
  };
}

function lashLength(lash) {
  const a = lash.constraint.bodyA.position;
  const b = lash.constraint.bodyB.position;
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function movePart(yard, part, x, y) {
  yard.Matter.Body.setPosition(part.body, { x, y });
  yard.Matter.Body.setVelocity(part.body, { x: 0, y: 0 });
  yard.Matter.Body.setAngularVelocity(part.body, 0);
}

export function turnPart(yard, part, angle) {
  yard.Matter.Body.setAngle(part.body, angle);
  yard.Matter.Body.setAngularVelocity(part.body, 0);
}

export function dramaScore(yard) {
  let score = yard.particles.length * 0.2 + yard.squall * 8;
  for (const part of yard.parts) {
    if (part.dead || part.body.isStatic) continue;
    score += Math.hypot(part.body.velocity.x, part.body.velocity.y);
    if (part.body.position.y < 340) score += 3;
  }
  return score;
}
