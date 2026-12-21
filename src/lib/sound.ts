// Sound design, synthesised live with WebAudio (no audio files, like jyxdi): a party through the wall, the
// shutter, the dye-sub printer, the iris. Off by default; the nav toggle turns it on and remembers.
import { create } from "zustand";

const KEY = "astro:sound";

let ctx: AudioContext | null = null;
let master: GainNode;
let noise: AudioBuffer | null = null;
let ambientStop: (() => void) | null = null;

function init(): AudioContext {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void ctx?.suspend();
    else if (useSound.getState().enabled) void ctx?.resume();
  });
  return ctx;
}

const getNoise = (c: AudioContext) => {
  if (noise) return noise;
  noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
};

/** A filtered noise hit: the raw material of clicks, hiss and crowd. */
function hit(c: AudioContext, out: AudioNode, t: number, dur: number, freq: number, q: number, gain: number, type: BiquadFilterType = "bandpass") {
  const src = c.createBufferSource();
  src.buffer = getNoise(c);
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 1.5);
  src.stop(t + dur + 0.02);
}

function thump(c: AudioContext, out: AudioNode, t: number, from: number, to: number, dur: number, gain: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.8);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const on = () => useSound.getState().enabled && !!ctx;

/** Distant party: a four-on-the-floor kick and bass through a wall, and a murmuring crowd. */
function startAmbient(c: AudioContext) {
  if (ambientStop) return;
  const bus = c.createGain();
  bus.gain.setValueAtTime(0, c.currentTime);
  bus.gain.linearRampToValueAtTime(0.55, c.currentTime + 2.5);
  const wall = c.createBiquadFilter();
  wall.type = "lowpass";
  wall.frequency.value = 170;
  bus.connect(wall).connect(master);

  const crowd = c.createBufferSource();
  crowd.buffer = getNoise(c);
  crowd.loop = true;
  const cf = c.createBiquadFilter();
  cf.type = "bandpass";
  cf.frequency.value = 480;
  cf.Q.value = 0.6;
  const cg = c.createGain();
  cg.gain.value = 0.035;
  crowd.connect(cf).connect(cg).connect(master);
  crowd.start();

  const beat = 60 / 122;
  const bass = [55, 55, 65.41, 49];
  let next = c.currentTime + 0.1;
  let step = 0;
  const timer = setInterval(() => {
    while (next < c.currentTime + 0.25) {
      thump(c, bus, next, 120, 42, 0.3, 0.8);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sawtooth";
      o.frequency.value = bass[Math.floor(step / 4) % bass.length];
      g.gain.setValueAtTime(0, next + beat / 2);
      g.gain.linearRampToValueAtTime(0.22, next + beat / 2 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, next + beat / 2 + beat * 0.45);
      o.connect(g).connect(bus);
      o.start(next + beat / 2);
      o.stop(next + beat);
      next += beat;
      step++;
    }
  }, 90);

  ambientStop = () => {
    clearInterval(timer);
    const t = c.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setTargetAtTime(0, t, 0.3);
    cg.gain.setTargetAtTime(0, t, 0.3);
    crowd.stop(t + 1.5);
    ambientStop = null;
  };
}

export const sound = {
  shutter() {
    if (!on()) return;
    const c = ctx!, t = c.currentTime;
    hit(c, master, t, 0.045, 3200, 0.9, 0.5); // first curtain
    hit(c, master, t + 0.055, 0.07, 1800, 1.2, 0.42); // second curtain, mirror slap
    thump(c, master, t, 150, 60, 0.11, 0.22);
  },
  /** The dye-sub printer: four passes (yellow, magenta, cyan, overcoat) of stepper whirr and paper hiss. */
  printer(ms = 2400) {
    if (!on()) return;
    const c = ctx!, t = c.currentTime, pass = ms / 1000 / 4;
    for (let p = 0; p < 4; p++) {
      const s = t + p * pass, e = s + pass * 0.82;
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 92 + p * 7;
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 850;
      const g = c.createGain();
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.05, s + 0.03);
      g.gain.setValueAtTime(0.05, e - 0.05);
      g.gain.linearRampToValueAtTime(0, e);
      const lfo = c.createOscillator();
      lfo.type = "square";
      lfo.frequency.value = 38;
      const lg = c.createGain();
      lg.gain.value = 0.025;
      lfo.connect(lg).connect(g.gain);
      o.connect(lp).connect(g).connect(master);
      o.start(s);
      o.stop(e);
      lfo.start(s);
      lfo.stop(e);
      hit(c, master, s, pass * 0.8, 5200, 0.6, 0.02, "highpass");
    }
  },
  iris() {
    if (!on()) return;
    const c = ctx!, t = c.currentTime;
    hit(c, master, t, 0.03, 4200, 2, 0.28);
    hit(c, master, t + 0.08, 0.28, 900, 0.7, 0.07, "lowpass");
  },
  /** A soft tick for small UI moments (chips, flips). */
  tick() {
    if (!on()) return;
    hit(ctx!, master, ctx!.currentTime, 0.018, 6000, 3, 0.12);
  },
};

interface SoundState {
  enabled: boolean;
  toggle: () => void;
}

export const useSound = create<SoundState>((set, get) => ({
  enabled: false,
  toggle: () => {
    const enabled = !get().enabled;
    set({ enabled });
    try {
      localStorage.setItem(KEY, enabled ? "1" : "0");
    } catch {}
    if (enabled) {
      const c = init();
      void c.resume();
      startAmbient(c);
    } else ambientStop?.();
  },
}));

/** Restore the visitor's choice; audio can only start on their first gesture. */
export function restoreSound() {
  let saved = false;
  try {
    saved = localStorage.getItem(KEY) === "1";
  } catch {}
  if (!saved) return;
  useSound.setState({ enabled: true });
  const start = () => {
    const c = init();
    void c.resume();
    if (useSound.getState().enabled) startAmbient(c);
  };
  addEventListener("pointerdown", start, { once: true });
  addEventListener("keydown", start, { once: true });
}
