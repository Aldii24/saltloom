import { clearBuiltParts, lashKelpBetween, spawnPart } from "./sim.js";

export const STAMP_IDS = ["ferry", "spine", "kite", "bridge"];

export function stampFerryOntoYard(yard) {
  clearBuiltParts(yard);
  yard.wind = 1.25;
  yard.time = 8.2;
  yard.boreShift = 420;
  yard.job = "ember";
  yard.note = "The bore is already in the channel.";
  const velocity = { x: 3.2, y: -0.4 };
  const deckA = spawnPart(yard, "cork", 430, 470, -0.08, { free: true, velocity });
  const deckB = spawnPart(yard, "cork", 530, 478, 0.05, { free: true, velocity });
  const mast = spawnPart(yard, "rib", 470, 410, -1.35, { free: true, velocity });
  const vane = spawnPart(yard, "vane", 530, 360, -0.4, { free: true, velocity });
  const lamp = spawnPart(yard, "lantern", 500, 446, 0, { free: true, velocity });
  const lung = spawnPart(yard, "lung", 575, 500, 0, { free: true, velocity });
  const nut = spawnPart(yard, "nut", 490, 440, 0, { free: true, velocity });
  const bellows = spawnPart(yard, "bellows", 400, 488, -0.3, { free: true, velocity });
  lashMany(yard, [
    [deckA, deckB, { stiff: true }],
    [deckA, mast, { stiff: true }],
    [mast, vane, { stiff: true }],
    [deckB, lamp, { stiff: true }],
    [deckB, lung, { stiff: true }],
    [deckA, nut, { stiff: true }],
    [deckA, bellows, { stiff: true }],
  ]);
  if (lung) lung.heat = 0.8;
  return { bellows, vane };
}

export function stampSpineOntoYard(yard) {
  clearBuiltParts(yard);
  yard.wind = 0.45;
  yard.time = 3.1;
  yard.boreShift = 200;
  yard.job = "spine";
  yard.note = "The spine is crusted. Call the squall.";
  const bricks = [];
  for (let i = 0; i < 6; i += 1) {
    bricks.push(spawnPart(yard, "salt", 620 + (i % 2 === 0 ? -8 : 10), 470 - i * 56, (i % 2 === 0 ? 0.12 : -0.08), { free: true }));
  }
  const rib = spawnPart(yard, "rib", 640, 300, -1.2, { free: true });
  const lamp = spawnPart(yard, "lantern", 636, 150, 0, { free: true });
  const pin = spawnPart(yard, "pin", 560, 500, 0, { free: true });
  for (let i = 0; i < bricks.length - 1; i += 1) {
    lashKelpBetween(yard, bricks[i], bricks[i + 1], { free: true, salt: 0.9, slack: 1.02 });
  }
  lashKelpBetween(yard, bricks[0], pin, { free: true, salt: 0.88 });
  lashKelpBetween(yard, bricks[3], rib, { free: true, salt: 0.92 });
  lashKelpBetween(yard, bricks[5], lamp, { free: true, salt: 0.4 });
  lashKelpBetween(yard, rib, lamp, { free: true, salt: 0.5 });
  return { bricks, lamp };
}

export function stampKiteOntoYard(yard) {
  clearBuiltParts(yard);
  yard.wind = 1.8;
  yard.time = 8.4;
  yard.boreShift = 980;
  yard.job = "kite";
  yard.note = "Wind on the ramp. Loose the bellows.";
  const velocity = { x: 4.2, y: -3.4 };
  const board = spawnPart(yard, "cork", 390, 430, -0.7, { free: true, velocity });
  const wing = spawnPart(yard, "vane", 455, 372, -0.85, { free: true, velocity });
  const lung = spawnPart(yard, "lung", 430, 400, 0, { free: true, velocity });
  const bellows = spawnPart(yard, "bellows", 350, 455, -0.75, { free: true, velocity });
  const lamp = spawnPart(yard, "lantern", 410, 390, 0, { free: true, velocity });
  lashMany(yard, [
    [board, wing, { stiff: true }],
    [board, lung, { stiff: true }],
    [wing, lung, { stiff: true }],
    [board, bellows, { stiff: true }],
    [wing, lamp, { stiff: true }],
  ]);
  if (lung) lung.heat = 0.92;
  return { bellows, wing };
}

export function stampBridgeOntoYard(yard) {
  clearBuiltParts(yard);
  yard.wind = 0.22;
  yard.time = 17;
  yard.boreShift = 200;
  yard.job = "ember";
  yard.note = "The span kept. The nut is in the bowl.";
  const west = spawnPart(yard, "pin", 300, 492, 0, { free: true });
  const east = spawnPart(yard, "pin", 1088, 478, 0, { free: true });
  const deck = [360, 490, 620, 750, 880, 1010].map((x, index) =>
    spawnPart(yard, "cork", x, 500, index % 2 === 0 ? -0.03 : 0.03, { free: true }),
  );
  const lamps = [
    spawnPart(yard, "lantern", 490, 468, 0, { free: true }),
    spawnPart(yard, "lantern", 750, 468, 0, { free: true }),
  ];
  const lung = spawnPart(yard, "lung", 620, 534, 0, { free: true });
  const nut = spawnPart(yard, "nut", yard.nest.x - 4, yard.nest.y + 2, 0, { free: true });
  lashKelpBetween(yard, east, nut, { free: true, stiff: true });
  lashKelpBetween(yard, west, deck[0], { free: true, stiff: true, salt: 0.45 });
  lashKelpBetween(yard, east, deck[5], { free: true, stiff: true, salt: 0.45 });
  for (let i = 0; i < deck.length - 1; i += 1) {
    lashKelpBetween(yard, deck[i], deck[i + 1], { free: true, stiff: true, salt: 0.35 });
  }
  lashKelpBetween(yard, deck[1], lamps[0], { free: true, stiff: true });
  lashKelpBetween(yard, deck[3], lamps[1], { free: true, stiff: true });
  lashKelpBetween(yard, deck[2], lung, { free: true, stiff: true });
  if (lung) lung.heat = 0.74;
  return { nut };
}

function lashMany(yard, pairs) {
  for (const [a, b, opts] of pairs) {
    if (!a || !b) continue;
    lashKelpBetween(yard, a, b, { free: true, ...(opts ?? {}) });
  }
}
