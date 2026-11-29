let audio = null;
let master = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.18;
  return muted;
}

function context() {
  if (muted) return null;
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctx) return null;
  if (!audio) {
    audio = new Ctx();
    master = audio.createGain();
    master.gain.value = 0.18;
    master.connect(audio.destination);
  }
  if (audio.state === "suspended") audio.resume();
  return audio;
}

export function unlockTone() {
  context();
}

export function playTone(kind) {
  const ctx = context();
  if (!ctx || !master) return;
  const now = ctx.currentTime;
  if (kind === "place") blip(ctx, now, 210, 0.06, "square");
  else if (kind === "lash") blip(ctx, now, 140, 0.09, "triangle");
  else if (kind === "snap") noise(ctx, now, 0.12, 900);
  else if (kind === "splash") noise(ctx, now, 0.16, 500);
  else if (kind === "squall") noise(ctx, now, 0.45, 240);
  else if (kind === "kept") {
    blip(ctx, now, 392, 0.12, "sine");
    blip(ctx, now + 0.1, 523, 0.16, "sine");
  } else if (kind === "puff") noise(ctx, now, 0.08, 1400);
}

function blip(ctx, when, freq, dur, type) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(0.8, when + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

function noise(ctx, when, dur, cutoff) {
  const length = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.5, when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(when);
  source.stop(when + dur + 0.02);
}
