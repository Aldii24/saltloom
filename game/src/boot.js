import { drawScene } from "./draw.js";
import { VIEW_H, VIEW_W } from "./layout.js";
import { createYard, puffBellows, stepYard, triggerSquall } from "./sim.js";
import { applyStamp, chooseTool, createHand, dragHand, keyHand, pointHand, pressHand, releaseHand, turnHand } from "./tools.js";
import { toggleMute, unlockTone } from "./tone.js";

const canvas = document.querySelector("#yard");
const ctx = canvas.getContext("2d");
const hand = createHand();
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const yard = createYard(Number(params.get("seed") ?? 7));
yard.hand = hand;
let shotArmedAt = yard.time;

if (shot) {
  document.body.classList.add("shot");
  armShot(shot);
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(40, now - last);
  last = now;
  stepYard(yard, dt);
  directShot(yard, shot);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawScene(ctx, yard, hand);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

canvas.addEventListener("pointerdown", (event) => {
  const point = canvasPoint(event);
  unlockTone();
  pressHand(yard, hand, point.x, point.y);
});

canvas.addEventListener("pointermove", (event) => {
  const point = canvasPoint(event);
  dragHand(yard, hand, point.x, point.y);
});

canvas.addEventListener("pointerup", () => releaseHand(yard, hand));
canvas.addEventListener("pointerleave", () => {
  hand.pointer = false;
  releaseHand(yard, hand);
});

canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  turnHand(hand, yard, event.deltaY > 0 ? 0.08 : -0.08);
}, { passive: false });

window.addEventListener("keydown", (event) => {
  if (event.key === "m" || event.key === "M") {
    toggleMute();
    return;
  }
  if (keyHand(yard, hand, event.key)) event.preventDefault();
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * canvas.width / rect.width,
    y: (event.clientY - rect.top) * canvas.height / rect.height,
  };
}

function armShot(name) {
  const stamp = name === "cover" ? "ferry" : name === "flight" ? "kite" : name === "collapse" ? "spine" : name === "kept" ? "bridge" : name;
  applyStamp(yard, hand, stamp);
  yard.mode = "run";
  hand.pointer = false;
  chooseTool(hand, "select");
  if (name === "collapse") triggerSquall(yard);
  if (name === "kept") {
    yard.ledger.ember = true;
    yard.progress = 1;
    yard.note = "The span kept. The nut sits in the bowl.";
  }
  shotArmedAt = yard.time;
  globalThis.__saltloomShot = "pending";
}

function directShot(yard, name) {
  if (!name || globalThis.__saltloomShot === "ready") return;
  const elapsed = yard.time - shotArmedAt;
  if ((name === "flight" || name === "cover") && elapsed > 0.18 && !yard.shotPuffed) {
    const bellows = yard.parts.find((part) => part.kind === "bellows" && !part.dead);
    puffBellows(yard, bellows);
    yard.shotPuffed = true;
  }
  const moving = yard.parts.filter((part) => !part.dead && !part.body.isStatic);
  const aloft = moving.some((part) => part.body.position.y < 340 && part.body.position.x > 520 && part.body.position.x < 980);
  const crossing = moving.some((part) => part.body.position.x > 560 && part.body.position.x < 860 && Math.hypot(part.body.velocity.x, part.body.velocity.y) > 1.2);
  if (name === "cover" && elapsed > 0.35 && crossing) globalThis.__saltloomShot = "ready";
  if (name === "flight" && elapsed > 0.28 && aloft) globalThis.__saltloomShot = "ready";
  if (name === "collapse" && elapsed > 0.45 && yard.brokenSalt > 0 && yard.particles.length > 12) globalThis.__saltloomShot = "ready";
  if (name === "kept" && elapsed > 0.85) globalThis.__saltloomShot = "ready";
  if (elapsed > 2.4) globalThis.__saltloomShot = "ready";
}

globalThis.__saltloom = yard;
