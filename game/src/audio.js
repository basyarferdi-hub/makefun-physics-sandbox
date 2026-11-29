// audio.js — every sound is synthesized with WebAudio at the moment it is
// needed; the game ships no audio files. The context is created lazily on
// the first user gesture, and every entry point is a no-op until then, so
// staged screenshots and autoplay policies never trip over it.

let ctx = null;
let master = null;
let lastThudAt = 0;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type, gainValue, when = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + seconds + 0.02);
}

function noiseBurst(seconds, gainValue, filterFreq, when = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  filter.frequency.exponentialRampToValueAtTime(60, t0 + seconds);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  source.connect(filter); filter.connect(gain); gain.connect(master);
  source.start(t0);
}

export function uiClick() { tone(660, 440, 0.07, 'square', 0.08); }
export function spawnPop() { tone(240, 520, 0.12, 'sine', 0.16); noiseBurst(0.05, 0.05, 2400); }
export function eraseZap() { tone(900, 140, 0.14, 'sawtooth', 0.07); }
export function nailClink() { tone(1900, 1500, 0.06, 'triangle', 0.14); noiseBurst(0.03, 0.06, 5000); }
export function ropeCreak() { tone(140, 210, 0.16, 'triangle', 0.06); }

// A collision thud whose weight follows the impact speed; throttled so a
// collapsing tower is a rumble, not a machine gun.
export function thud(strength) {
  if (!ctx) return;
  const now = performance.now();
  if (now - lastThudAt < 55) return;
  lastThudAt = now;
  const s = Math.min(1, strength / 14);
  if (s < 0.08) return;
  tone(120 - s * 40, 45, 0.13 + s * 0.1, 'sine', 0.12 + s * 0.3);
  noiseBurst(0.06, 0.05 + s * 0.12, 900 + s * 600);
}

export function boomSound() {
  if (!ctx) return;
  noiseBurst(0.65, 0.65, 3200);
  tone(160, 30, 0.6, 'sine', 0.6);
  tone(90, 24, 0.8, 'triangle', 0.3, 0.03);
}

export function fuseHiss() { noiseBurst(0.5, 0.05, 6000); }

// Glass breaking: a bright crash and a scatter of high tinkling notes
// landing at slightly different moments, like shards hitting the street.
export function glassSound() {
  if (!ctx) return;
  noiseBurst(0.16, 0.22, 8000);
  tone(2350, 1700, 0.10, 'triangle', 0.12);
  tone(3150, 2400, 0.09, 'triangle', 0.09, 0.03);
  tone(2650, 1900, 0.12, 'triangle', 0.08, 0.07);
  tone(3600, 2800, 0.08, 'triangle', 0.06, 0.12);
}

export function successChime() {
  if (!ctx) return;
  tone(523, 523, 0.14, 'triangle', 0.16);
  tone(659, 659, 0.14, 'triangle', 0.16, 0.11);
  tone(784, 784, 0.24, 'triangle', 0.18, 0.22);
}
