export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PLANK_Y = 624;

export const TOOL_ORDER = [
  "select",
  "cork",
  "rib",
  "lung",
  "lantern",
  "salt",
  "vane",
  "bellows",
  "pin",
  "lash",
  "nut",
  "scrap",
];

export const TOOL_KEY = {
  select: "1",
  cork: "2",
  rib: "3",
  lung: "4",
  lantern: "5",
  salt: "6",
  vane: "7",
  bellows: "8",
  pin: "9",
  lash: "0",
  nut: "-",
  scrap: "X",
};

const SLOT_W = 78;
const SLOT_GAP = 6;

export function plankLayout() {
  const run = { x: 16, y: PLANK_Y + 10, w: 92, h: 76 };
  const squall = { x: VIEW_W - 108, y: PLANK_Y + 10, w: 92, h: 76 };
  const innerLeft = run.x + run.w + 12;
  const innerRight = squall.x - 12;
  const total = TOOL_ORDER.length * SLOT_W + (TOOL_ORDER.length - 1) * SLOT_GAP;
  const x0 = innerLeft + (innerRight - innerLeft - total) / 2;
  const slots = TOOL_ORDER.map((id, index) => ({
    id,
    x: x0 + index * (SLOT_W + SLOT_GAP),
    y: PLANK_Y + 8,
    w: SLOT_W,
    h: 80,
  }));
  return { run, squall, slots };
}

export function slipLayout() {
  return { x: 20, y: 16, w: 372, h: 196 };
}

export function tideDialLayout() {
  return { x: 1196, y: 78, r: 46 };
}

export function hitRect(rect, x, y) {
  return x >= rect.x && y >= rect.y && x <= rect.x + rect.w && y <= rect.y + rect.h;
}
