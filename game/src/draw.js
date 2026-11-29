import { PART_SPECS } from "./catalog.js";
import { jobById } from "./jobs.js";
import { plankLayout, slipLayout, tideDialLayout, TOOL_KEY, VIEW_H, VIEW_W } from "./layout.js";
import { boreCenter, waterLine } from "./sim.js";
import { stampButtons } from "./tools.js";

const INK = "#1c140f";
const PAPER = "#f3e0c2";
const SEA = "#1c5563";
const DEEP = "#0d3038";
const FOAM = "#e9f4f3";
const CORK = "#d4893d";
const CORK_DARK = "#8b5424";
const IRON = "#66727a";
const IRON_DARK = "#2b3338";
const GLASS = "#d5f3f0";
const SALT = "#f7f2ea";
const PINK = "#e7b6ae";
const KELP = "#2f6b45";
const FLAME = "#ffb15a";
const COPPER = "#c56a34";

export function drawScene(ctx, yard, hand) {
  ctx.save();
  if (yard.shake > 0) {
    const kick = yard.shake * 5;
    ctx.translate(Math.sin(yard.time * 40) * kick, Math.cos(yard.time * 33) * kick * 0.6);
  }
  drawSky(ctx, yard);
  drawFarIsles(ctx, yard);
  drawWaterBody(ctx, yard);
  for (const stone of yard.stones) drawStone(ctx, stone);
  drawNestBowl(ctx, yard);
  for (const lash of yard.lashes) drawKelpCurve(ctx, lash);
  for (const part of yard.parts) drawBuiltPart(ctx, yard, part);
  drawSpeedLines(ctx, yard);
  drawParticles(ctx, yard);
  drawFoam(ctx, yard);
  drawGhost(ctx, yard, hand);
  drawLashPreview(ctx, yard, hand);
  ctx.restore();
  drawCommissionSlip(ctx, yard, hand);
  drawTideDial(ctx, yard);
  drawToolbar(ctx, yard, hand);
}

function drawSky(ctx, yard) {
  const sky = ctx.createLinearGradient(0, 0, 0, 520);
  sky.addColorStop(0, "#243044");
  sky.addColorStop(0.55, "#35506a");
  sky.addColorStop(1, "#e7a06a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = "#f4e2c4";
  ctx.beginPath();
  ctx.arc(1040, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#243044";
  ctx.beginPath();
  ctx.arc(1052, 86, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(244,226,196,0.85)";
  for (let i = 0; i < 28; i += 1) {
    const x = (i * 97 + 20) % 1100;
    const y = (i * 53) % 180 + 16;
    ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1.4, i % 4 === 0 ? 2 : 1.4);
  }
  ctx.strokeStyle = "rgba(28,20,15,0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const x = ((yard.time * 18 + i * 240) % 1400) - 40;
    const y = 70 + i * 18;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 14, y - 6);
    ctx.lineTo(x + 28, y);
    ctx.stroke();
  }
}

function drawFarIsles(ctx) {
  ctx.fillStyle = "#1a3344";
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(80, 390);
  ctx.lineTo(160, 418);
  ctx.lineTo(230, 360);
  ctx.lineTo(310, 420);
  ctx.lineTo(0, 420);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(980, 430);
  ctx.lineTo(1080, 372);
  ctx.lineTo(1180, 410);
  ctx.lineTo(1280, 360);
  ctx.lineTo(1280, 430);
  ctx.fill();
}

function drawWaterBody(ctx, yard) {
  ctx.beginPath();
  moveWater(ctx, yard);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  const wash = ctx.createLinearGradient(0, 400, 0, 680);
  wash.addColorStop(0, "#2f7f8f");
  wash.addColorStop(0.45, SEA);
  wash.addColorStop(1, DEEP);
  ctx.fillStyle = wash;
  ctx.fill();
}

function moveWater(ctx, yard) {
  ctx.moveTo(0, waterLine(yard, 0));
  for (let x = 16; x <= VIEW_W; x += 16) ctx.lineTo(x, waterLine(yard, x));
}

function drawFoam(ctx, yard) {
  ctx.beginPath();
  moveWater(ctx, yard);
  ctx.strokeStyle = FOAM;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(233,244,243,0.45)";
  ctx.lineWidth = 1;
  for (let x = 0; x < VIEW_W; x += 28) {
    const y = waterLine(yard, x);
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x + 10, y + 16);
    ctx.stroke();
  }
  const bore = boreCenter(yard);
  ctx.fillStyle = "rgba(233,244,243,0.55)";
  ctx.beginPath();
  ctx.ellipse(bore, waterLine(yard, bore) + 6, 54, 16, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawStone(ctx, stone) {
  if (stone.kind === "floor") return;
  if (stone.kind === "reef") {
    const bounds = stone.body.bounds;
    const cx = (bounds.min.x + bounds.max.x) / 2;
    const cy = (bounds.min.y + bounds.max.y) / 2;
    ctx.fillStyle = "#24343c";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, (bounds.max.x - bounds.min.x) / 2, (bounds.max.y - bounds.min.y) / 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  traceBody(ctx, stone.body);
  ctx.fillStyle = stone.kind === "reef" ? "#3e4c55" : stone.kind === "ramp" ? "#6a5344" : "#7a6554";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = "rgba(28,20,15,0.25)";
  ctx.lineWidth = 2;
  const bounds = stone.body.bounds;
  for (let y = bounds.min.y; y < bounds.max.y; y += 16) {
    ctx.beginPath();
    ctx.moveTo(bounds.min.x, y);
    ctx.lineTo(bounds.max.x, y + 4);
    ctx.stroke();
  }
  ctx.restore();
  traceBody(ctx, stone.body);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawNestBowl(ctx, yard) {
  const { x, y, r } = yard.nest;
  ctx.fillStyle = "#8d4b32";
  ctx.beginPath();
  ctx.ellipse(x, y + 8, r, r * 0.48, 0, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = "#e7c39a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, r * 0.7, r * 0.28, 0, 0, Math.PI);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = "12px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("nest", x, y + 28);
}

function drawKelpCurve(ctx, lash) {
  const a = lash.constraint.bodyA.position;
  const b = lash.constraint.bodyB.position;
  const sag = 10 + Math.max(0, 1.2 - lash.stretch) * 26;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 + sag;
  const crusted = lash.salt > 0.72;
  ctx.strokeStyle = "#143226";
  ctx.lineWidth = crusted ? 7 : 6;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(mx, my, b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = crusted ? "#f4f0ea" : lash.stretch > 1.2 ? "#9c2f2f" : KELP;
  ctx.lineWidth = crusted ? 4 : 3.5;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(mx, my, b.x, b.y);
  ctx.stroke();
  if (lash.salt > 0.25) {
    ctx.fillStyle = lash.salt > 0.72 ? PINK : "#f7f3ee";
    for (let i = 1; i <= 3; i += 1) {
      const t = i / 4;
      const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x;
      const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * my + t * t * b.y;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.6);
      ctx.fillRect(-2, -3, 4, 6);
      ctx.restore();
    }
  }
}

function drawBuiltPart(ctx, yard, part) {
  if (part.dead) return;
  if (part.kind === "shard") {
    traceBody(ctx, part.body);
    ctx.fillStyle = SALT;
    ctx.fill();
    ctx.strokeStyle = PINK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    return;
  }
  if (part.kind === "cork") drawCorkGrain(ctx, part);
  else if (part.kind === "rib") drawIronRib(ctx, part);
  else if (part.kind === "lung") drawGlassLung(ctx, part);
  else if (part.kind === "lantern") drawLanternFlame(ctx, yard, part);
  else if (part.kind === "salt") drawSaltBrick(ctx, part);
  else if (part.kind === "vane") drawWindVane(ctx, part);
  else if (part.kind === "bellows") drawBellows(ctx, part);
  else if (part.kind === "pin") drawAnchorPin(ctx, part);
  else if (part.kind === "nut") drawEmberNut(ctx, yard, part);
}

function drawCorkGrain(ctx, part) {
  traceBody(ctx, part.body);
  ctx.fillStyle = CORK;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = CORK_DARK;
  ctx.lineWidth = 2;
  const b = part.body.bounds;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(b.min.x, b.min.y + 8 + i * 6);
    ctx.lineTo(b.max.x, b.min.y + 5 + i * 6);
    ctx.stroke();
  }
  ctx.restore();
  traceBody(ctx, part.body);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawIronRib(ctx, part) {
  traceBody(ctx, part.body);
  ctx.fillStyle = IRON;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const body = part.body;
  ctx.fillStyle = IRON_DARK;
  for (const end of [-0.38, 0.38]) {
    const px = body.position.x + Math.cos(body.angle) * end * 100;
    const py = body.position.y + Math.sin(body.angle) * end * 100;
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGlassLung(ctx, part) {
  const { x, y } = part.body.position;
  const r = 28;
  ctx.fillStyle = part.cracked ? "rgba(180,210,214,0.45)" : part.heat > 0.55 ? "rgba(255,196,140,0.82)" : "rgba(213,243,240,0.82)";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x - 8, y - 8, 8, 0.4, 2.2);
  ctx.stroke();
  if (part.heat > 0.45 && !part.cracked) {
    ctx.fillStyle = "rgba(255,177,90,0.8)";
    ctx.beginPath();
    ctx.arc(x + 6, y - 4, 3 + part.heat * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLanternFlame(ctx, yard, part) {
  const { x, y } = part.body.position;
  if (!part.cracked) {
    ctx.fillStyle = "rgba(255,177,90,0.28)";
    ctx.beginPath();
    ctx.arc(x, y, 34 + Math.sin(yard.time * 8) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#3a2a22";
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = FLAME;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (!part.cracked) {
    ctx.fillStyle = FLAME;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.quadraticCurveTo(x + 7, y, x, y + 8);
    ctx.quadraticCurveTo(x - 7, y, x, y - 10);
    ctx.fill();
  } else {
    ctx.strokeStyle = PINK;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 6);
    ctx.lineTo(x + 7, y + 8);
    ctx.stroke();
  }
}

function drawSaltBrick(ctx, part) {
  traceBody(ctx, part.body);
  ctx.fillStyle = SALT;
  ctx.fill();
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const { x, y } = part.body.position;
  ctx.fillStyle = PINK;
  ctx.fillRect(x - 4, y - 4, 3, 3);
  ctx.fillRect(x + 6, y + 2, 2, 2);
  ctx.fillRect(x - 8, y + 6, 2, 4);
}

function drawWindVane(ctx, part) {
  const body = part.body;
  traceBody(ctx, body);
  ctx.fillStyle = "#efe2cf";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  const angle = body.angle;
  const tipX = body.position.x + Math.cos(angle) * 48;
  const tipY = body.position.y + Math.sin(angle) * 48;
  ctx.fillStyle = COPPER;
  ctx.beginPath();
  ctx.moveTo(body.position.x, body.position.y);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(tipX - Math.sin(angle) * 22, tipY + Math.cos(angle) * 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function drawBellows(ctx, part) {
  traceBody(ctx, part.body);
  ctx.fillStyle = "#8d3d32";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const { x, y } = part.body.position;
  ctx.strokeStyle = "#f0d2a4";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 14, y);
  ctx.lineTo(x - 4, y - 8);
  ctx.lineTo(x + 6, y);
  ctx.lineTo(x + 16, y - 8);
  ctx.stroke();
}

function drawAnchorPin(ctx, part) {
  const { x, y } = part.body.position;
  ctx.strokeStyle = IRON_DARK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y - 16);
  ctx.lineTo(x, y + 16);
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x + 12, y);
  ctx.stroke();
  ctx.fillStyle = IRON;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawEmberNut(ctx, yard, part) {
  const { x, y } = part.body.position;
  ctx.fillStyle = "rgba(255,150,70,0.35)";
  ctx.beginPath();
  ctx.arc(x, y, 22 + Math.sin(yard.time * 6) * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a2e22";
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = FLAME;
  ctx.beginPath();
  ctx.arc(x - 3, y - 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.stroke();
}

function drawSpeedLines(ctx, yard) {
  ctx.strokeStyle = "rgba(255,244,230,0.7)";
  ctx.lineWidth = 1.5;
  for (const part of yard.parts) {
    if (part.dead || part.body.isStatic) continue;
    const speed = Math.hypot(part.body.velocity.x, part.body.velocity.y);
    if (speed < 5) continue;
    const vx = part.body.velocity.x / speed;
    const vy = part.body.velocity.y / speed;
    const { x, y } = part.body.position;
    ctx.beginPath();
    ctx.moveTo(x - vx * 26, y - vy * 26);
    ctx.lineTo(x - vx * (36 + speed * 2), y - vy * (36 + speed * 2));
    ctx.stroke();
  }
}

function drawParticles(ctx, yard) {
  for (const speck of yard.particles) {
    const alpha = Math.max(0, speck.life / speck.max);
    if (speck.kind === "spray") ctx.fillStyle = `rgba(233,244,243,${alpha})`;
    else if (speck.kind === "ember") ctx.fillStyle = `rgba(255,177,90,${alpha})`;
    else if (speck.kind === "salt") ctx.fillStyle = `rgba(247,242,234,${alpha})`;
    else if (speck.kind === "puff") ctx.fillStyle = `rgba(244,226,196,${alpha * 0.8})`;
    else ctx.fillStyle = `rgba(47,107,69,${alpha})`;
    ctx.beginPath();
    ctx.arc(speck.x, speck.y, speck.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGhost(ctx, yard, hand) {
  if (!hand.pointer || yard.mode !== "build") return;
  if (hand.y > 616) return;
  const spec = PART_SPECS[hand.tool];
  if (!spec) return;
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(hand.angle);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (spec.radius) ctx.arc(0, 0, spec.radius, 0, Math.PI * 2);
  else roundRect(ctx, -spec.w / 2, -spec.h / 2, spec.w, spec.h, spec.chamfer ?? 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLashPreview(ctx, yard, hand) {
  if (hand.tool !== "lash" || !hand.lashFrom) return;
  const a = hand.lashFrom.body.position;
  ctx.strokeStyle = COPPER;
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawCommissionSlip(ctx, yard, hand) {
  const slip = slipLayout();
  const job = jobById(yard.job);
  roundRect(ctx, slip.x, slip.y, slip.w, slip.h, 8);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = COPPER;
  ctx.fillRect(slip.x, slip.y, 8, slip.h);
  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.font = "700 22px Georgia";
  ctx.fillText("Saltloom", slip.x + 20, slip.y + 30);
  ctx.font = "700 18px Georgia";
  ctx.fillText(job.title, slip.x + 20, slip.y + 56);
  ctx.font = "15px Georgia";
  wrapText(ctx, job.line, slip.x + 20, slip.y + 78, slip.w - 40, 18);
  ctx.fillStyle = "#e4d0b0";
  ctx.fillRect(slip.x + 20, slip.y + 118, slip.w - 40, 8);
  ctx.fillStyle = COPPER;
  ctx.fillRect(slip.x + 20, slip.y + 118, (slip.w - 40) * Math.max(0, Math.min(1, yard.progress)), 8);
  ctx.fillStyle = INK;
  ctx.font = "13px Georgia";
  ctx.fillText(`grit ${yard.grit}`, slip.x + 20, slip.y + 144);
  ctx.fillText(yard.mode === "run" ? "tide running" : "yard frozen", slip.x + 120, slip.y + 144);
  for (const button of stampButtons(slip)) {
    const on = hand.stamp === button.id;
    roundRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fillStyle = on ? "#1c140f" : "#efe0c8";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = on ? PAPER : INK;
    ctx.font = "12px Georgia";
    ctx.textAlign = "center";
    ctx.fillText(button.id, button.x + button.w / 2, button.y + 16);
  }
  if (yard.ledger[yard.job]) drawWaxSeal(ctx, slip.x + slip.w - 46, slip.y + 36);
}

function drawWaxSeal(ctx, x, y) {
  ctx.fillStyle = "#9c2f2f";
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f3e0c2";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.font = "700 11px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("KEPT", x, y + 4);
}

function drawTideDial(ctx, yard) {
  const dial = tideDialLayout();
  ctx.beginPath();
  ctx.arc(dial.x, dial.y, dial.r, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(13,48,56,0.72)";
  ctx.fill();
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 2;
  ctx.stroke();
  const level = (568 - waterLine(yard, 640)) / 160;
  ctx.strokeStyle = "#7ec8c4";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(dial.x, dial.y, dial.r - 8, Math.PI * 0.15, Math.PI * (0.15 + 0.7 * Math.max(0, Math.min(1, level))));
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.font = "12px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("tide", dial.x, dial.y + 4);
}

function drawToolbar(ctx, yard, hand) {
  const layout = plankLayout();
  ctx.fillStyle = "#6b4a32";
  ctx.fillRect(0, 624, VIEW_W, 96);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 624);
  ctx.lineTo(VIEW_W, 624);
  ctx.stroke();
  drawPlankButton(ctx, layout.run, yard.mode === "run" ? "FREEZE" : "RUN", yard.mode === "run");
  drawPlankButton(ctx, layout.squall, "SQUALL", yard.squall > 0.2);
  for (const slot of layout.slots) {
    const on = hand.tool === slot.id;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fillStyle = on ? PAPER : "#8d6244";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = on ? 3 : 1.5;
    ctx.stroke();
    drawToolIcon(ctx, slot);
    ctx.fillStyle = on ? INK : PAPER;
    ctx.font = "12px Georgia";
    ctx.textAlign = "center";
    const name = slot.id === "lantern" ? "lamp" : slot.id === "bellows" ? "blow" : slot.id;
    ctx.fillText(name, slot.x + slot.w / 2, slot.y + 68);
    ctx.font = "10px Georgia";
    ctx.fillText(TOOL_KEY[slot.id], slot.x + 12, slot.y + 14);
  }
}

function drawPlankButton(ctx, rect, label, hot) {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fillStyle = hot ? "#9c2f2f" : PAPER;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = hot ? PAPER : INK;
  ctx.font = "700 14px Georgia";
  ctx.textAlign = "center";
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 5);
}

function drawToolIcon(ctx, slot) {
  const x = slot.x + slot.w / 2;
  const y = slot.y + 34;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = INK;
  ctx.fillStyle = CORK;
  ctx.lineWidth = 2;
  if (slot.id === "cork") {
    roundRect(ctx, -18, -6, 36, 12, 4);
    ctx.fill();
    ctx.stroke();
  } else if (slot.id === "rib") {
    ctx.fillStyle = IRON;
    ctx.fillRect(-20, -3, 40, 6);
    ctx.strokeRect(-20, -3, 40, 6);
  } else if (slot.id === "lung") {
    ctx.fillStyle = GLASS;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (slot.id === "lantern") {
    ctx.fillStyle = FLAME;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (slot.id === "salt") {
    ctx.fillStyle = SALT;
    ctx.fillRect(-10, -10, 20, 20);
    ctx.strokeRect(-10, -10, 20, 20);
  } else if (slot.id === "vane") {
    ctx.fillStyle = COPPER;
    ctx.beginPath();
    ctx.moveTo(-8, 4);
    ctx.lineTo(16, -8);
    ctx.lineTo(4, 8);
    ctx.fill();
    ctx.stroke();
  } else if (slot.id === "bellows") {
    ctx.fillStyle = "#8d3d32";
    ctx.fillRect(-12, -8, 24, 16);
    ctx.strokeRect(-12, -8, 24, 16);
  } else if (slot.id === "pin") {
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(0, 12);
    ctx.stroke();
  } else if (slot.id === "lash") {
    ctx.beginPath();
    ctx.moveTo(-16, 6);
    ctx.quadraticCurveTo(0, -10, 16, 6);
    ctx.stroke();
  } else if (slot.id === "nut") {
    ctx.fillStyle = "#7a2e22";
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (slot.id === "scrap") {
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(8, 8);
    ctx.moveTo(8, -8);
    ctx.lineTo(-8, 8);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNote() {}

function traceBody(ctx, body) {
  const vertices = body.vertices;
  ctx.beginPath();
  ctx.moveTo(vertices[0].x, vertices[0].y);
  for (let i = 1; i < vertices.length; i += 1) ctx.lineTo(vertices[i].x, vertices[i].y);
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, width, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let drawY = y;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width) {
      ctx.fillText(line, x, drawY);
      line = word;
      drawY += lineHeight;
    } else line = next;
  }
  if (line) ctx.fillText(line, x, drawY);
}

void drawNote;
