import { PART_SPECS } from "./catalog.js";
import { TOOL_ORDER, hitRect, plankLayout, slipLayout } from "./layout.js";
import { STAMP_IDS, stampBridgeOntoYard, stampFerryOntoYard, stampKiteOntoYard, stampSpineOntoYard } from "./stamps.js";
import { lashKelpBetween, movePart, pickPart, puffBellows, scrapAt, spawnPart, triggerSquall, turnPart } from "./sim.js";
import { cycleJob } from "./jobs.js";
import { playTone } from "./tone.js";

export function createHand() {
  return {
    tool: "cork",
    angle: -0.12,
    x: 420,
    y: 360,
    pointer: false,
    lashFrom: null,
    selected: null,
    drag: null,
    stamp: "ferry",
  };
}

export function pointHand(hand, x, y) {
  hand.x = x;
  hand.y = y;
  hand.pointer = true;
}

export function chooseTool(hand, tool) {
  if (!TOOL_ORDER.includes(tool)) return;
  hand.tool = tool;
  hand.lashFrom = null;
}

export function turnHand(hand, yard, delta) {
  hand.angle += delta;
  if (hand.selected && yard.mode === "build") turnPart(yard, hand.selected, hand.selected.body.angle + delta);
}

export function pressHand(yard, hand, x, y) {
  pointHand(hand, x, y);
  const layout = plankLayout();
  if (hitRect(layout.run, x, y)) {
    yard.mode = yard.mode === "run" ? "build" : "run";
    yard.note = yard.mode === "run" ? "The tide has the yard." : "Build freezes the yard.";
    playTone("place");
    return;
  }
  if (hitRect(layout.squall, x, y)) {
    triggerSquall(yard);
    playTone("squall");
    return;
  }
  const slot = layout.slots.find((item) => hitRect(item, x, y));
  if (slot) {
    chooseTool(hand, slot.id);
    yard.note = toolNote(slot.id);
    return;
  }
  const slip = slipLayout();
  if (hitRect({ x: slip.x, y: slip.y, w: slip.w, h: 36 }, x, y)) {
    yard.job = cycleJob(yard.job, 1);
    yard.progress = 0;
    yard.hold = 0;
    yard.note = "A new slip from the Night Cooper.";
    return;
  }
  const stampHit = stampButtonAt(slip, x, y);
  if (stampHit) {
    applyStamp(yard, hand, stampHit);
    return;
  }
  if (y > 616) return;
  useTool(yard, hand, x, y);
}

export function dragHand(yard, hand, x, y) {
  pointHand(hand, x, y);
  if (!hand.drag) return;
  if (yard.mode === "build") movePart(yard, hand.drag, x, y);
  else if (hand.spring) hand.spring.pointA = { x, y };
}

export function releaseHand(yard, hand) {
  if (hand.spring) {
    yard.Matter.Composite.remove(yard.engine.world, hand.spring);
    hand.spring = null;
  }
  hand.drag = null;
}

export function keyHand(yard, hand, key) {
  const lower = key.length === 1 ? key.toLowerCase() : key;
  const byKey = {
    1: "select",
    2: "cork",
    3: "rib",
    4: "lung",
    5: "lantern",
    6: "salt",
    7: "vane",
    8: "bellows",
    9: "pin",
    0: "lash",
    "-": "nut",
    x: "scrap",
    Backspace: "scrap",
  };
  if (byKey[lower] || byKey[key]) {
    chooseTool(hand, byKey[lower] || byKey[key]);
    yard.note = toolNote(hand.tool);
    return true;
  }
  if (lower === "q") {
    turnHand(hand, yard, -0.12);
    return true;
  }
  if (lower === "e") {
    turnHand(hand, yard, 0.12);
    return true;
  }
  if (key === " " || lower === " ") {
    yard.mode = yard.mode === "run" ? "build" : "run";
    yard.note = yard.mode === "run" ? "The tide has the yard." : "Build freezes the yard.";
    return true;
  }
  if (lower === "f") {
    triggerSquall(yard);
    playTone("squall");
    return true;
  }
  if (lower === "[") {
    yard.job = cycleJob(yard.job, -1);
    yard.progress = 0;
    yard.hold = 0;
    return true;
  }
  if (lower === "]") {
    yard.job = cycleJob(yard.job, 1);
    yard.progress = 0;
    yard.hold = 0;
    return true;
  }
  if (lower === "c") {
    applyStamp(yard, hand, hand.stamp || "ferry");
    return true;
  }
  return false;
}

function useTool(yard, hand, x, y) {
  const part = pickPart(yard, x, y);
  if (hand.tool === "select") {
    hand.selected = part;
    if (!part) return;
    hand.drag = part;
    if (yard.mode === "run" && !part.body.isStatic) {
      hand.spring = yard.Matter.Constraint.create({
        pointA: { x, y },
        bodyB: part.body,
        stiffness: 0.18,
        damping: 0.06,
        length: 0,
      });
      yard.Matter.Composite.add(yard.engine.world, hand.spring);
    }
    yard.note = PART_SPECS[part.kind]?.name ?? "Piece";
    return;
  }
  if (hand.tool === "scrap") {
    scrapAt(yard, x, y);
    playTone("snap");
    return;
  }
  if (hand.tool === "lash") {
    if (!part) {
      hand.lashFrom = null;
      return;
    }
    if (!hand.lashFrom) {
      hand.lashFrom = part;
      yard.note = "Kelp waits for a second piece.";
      return;
    }
    const lash = lashKelpBetween(yard, hand.lashFrom, part);
    hand.lashFrom = null;
    if (lash) playTone("lash");
    return;
  }
  if (yard.mode === "run" && part?.kind === "bellows" && hand.tool === "bellows") {
    puffBellows(yard, part);
    playTone("puff");
    return;
  }
  if (part && yard.mode === "run") {
    yard.note = "Freeze the yard to build. Space does it.";
    return;
  }
  const spawned = spawnPart(yard, hand.tool, x, y, hand.angle);
  if (spawned) {
    hand.selected = spawned;
    playTone("place");
    yard.note = `${PART_SPECS[hand.tool].name} set.`;
  }
}

export function applyStamp(yard, hand, id) {
  hand.stamp = id;
  hand.lashFrom = null;
  hand.selected = null;
  releaseHand(yard, hand);
  if (id === "ferry") stampFerryOntoYard(yard);
  else if (id === "spine") stampSpineOntoYard(yard);
  else if (id === "kite") stampKiteOntoYard(yard);
  else stampBridgeOntoYard(yard);
  yard.mode = "build";
  playTone("place");
}

export function stampButtonAt(slip, x, y) {
  const row = STAMP_IDS.map((id, index) => ({
    id,
    x: slip.x + 16 + index * 86,
    y: slip.y + slip.h - 34,
    w: 80,
    h: 24,
  }));
  return row.find((button) => hitRect(button, x, y))?.id ?? null;
}

export function stampButtons(slip) {
  return STAMP_IDS.map((id, index) => ({
    id,
    x: slip.x + 16 + index * 86,
    y: slip.y + slip.h - 34,
    w: 80,
    h: 24,
  }));
}

function toolNote(tool) {
  if (tool === "select") return "Drag a piece. In a run, you can pull it.";
  if (tool === "lash") return "Click two pieces to lash them with kelp.";
  if (tool === "scrap") return "Click a piece to scrap it.";
  if (tool === "bellows") return "Place it, run the yard, then click it to puff.";
  return PART_SPECS[tool]?.blurb ?? "Choose a piece.";
}
