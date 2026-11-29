export const JOBS = [
  {
    id: "ember",
    title: "Ember Errand",
    line: "Carry the ember nut into the nest bowl before the bore takes it.",
  },
  {
    id: "sister",
    title: "Sister Lamp",
    line: "Keep one lantern clear of the water through a long rise.",
  },
  {
    id: "leap",
    title: "Reef Leap",
    line: "Throw a craft higher than the moon's reflection.",
  },
  {
    id: "spine",
    title: "Brittle Spine",
    line: "Stack salt, crust the lashings, then break the spine on purpose.",
  },
  {
    id: "kite",
    title: "Gap Kite",
    line: "Fly a vaned craft from the west quay onto the nest isle.",
  },
];

export function jobById(id) {
  return JOBS.find((job) => job.id === id) ?? JOBS[0];
}

export function cycleJob(id, step) {
  const index = Math.max(0, JOBS.findIndex((job) => job.id === id));
  return JOBS[(index + step + JOBS.length) % JOBS.length].id;
}

export function reviewCommission(yard, dt) {
  const job = yard.job;
  if (!job || yard.mode !== "run") return;
  if (yard.ledger[job]) {
    yard.progress = 1;
    return;
  }
  if (job === "ember") reviewEmberErrand(yard, dt);
  else if (job === "sister") reviewSisterLamp(yard, dt);
  else if (job === "leap") reviewReefLeap(yard);
  else if (job === "spine") reviewBrittleSpine(yard);
  else if (job === "kite") reviewGapKite(yard);
}

function reviewEmberErrand(yard, dt) {
  const nut = yard.parts.find((part) => part.kind === "nut" && !part.dead);
  if (!nut) {
    yard.progress = Math.max(0, yard.progress - dt * 0.15);
    return;
  }
  const nest = yard.nest;
  const distance = Math.hypot(nut.body.position.x - nest.x, nut.body.position.y - nest.y);
  const dry = nut.body.position.y < nest.y + 8;
  if (distance < nest.r && dry) yard.hold += dt;
  else yard.hold = Math.max(0, yard.hold - dt * 0.35);
  yard.progress = Math.min(1, yard.hold / 1.6);
  if (yard.hold > 1.6) markKept(yard);
}

function reviewSisterLamp(yard, dt) {
  const line = yard.sampleWater;
  let clear = false;
  for (const part of yard.parts) {
    if (part.kind !== "lantern" || part.cracked || part.dead) continue;
    const surface = line(part.body.position.x);
    if (part.body.position.y < surface - 16) clear = true;
  }
  if (clear) yard.hold += dt;
  else yard.hold = Math.max(0, yard.hold - dt * 0.45);
  yard.progress = Math.min(1, yard.hold / 7);
  if (yard.hold > 7) markKept(yard);
}

function reviewReefLeap(yard) {
  let best = 0;
  for (const part of yard.parts) {
    if (part.dead || part.body.isStatic) continue;
    const height = (520 - part.body.position.y) / 320;
    if (height > best) best = height;
  }
  yard.progress = Math.max(yard.progress, Math.min(1, best));
  if (best >= 1) markKept(yard);
}

function reviewBrittleSpine(yard) {
  const salts = yard.parts.filter((part) => part.kind === "salt" && !part.dead);
  if (salts.length >= 4) yard.stacked = true;
  const broken = yard.brokenSalt;
  if (yard.stacked) yard.progress = Math.min(1, 0.35 + broken / 3);
  if (yard.stacked && broken >= 3) markKept(yard);
}

function reviewGapKite(yard) {
  for (const part of yard.parts) {
    if (part.kind !== "vane" || part.dead) continue;
    if (part.body.position.x < 420) part.leftShelf = true;
    if (part.leftShelf && part.body.position.x > 1020 && part.body.position.y < 520) {
      yard.progress = 1;
      markKept(yard);
    } else if (part.leftShelf) {
      const span = Math.min(1, (part.body.position.x - 420) / 600);
      yard.progress = Math.max(yard.progress, span * 0.85);
    }
  }
}

function markKept(yard) {
  if (yard.ledger[yard.job]) return;
  yard.ledger[yard.job] = true;
  yard.keptFlash = 1;
  yard.grit = Math.min(yard.gritMax, yard.grit + 6);
  yard.note = "Kept. The cooper marks your slip.";
}
