/**
 * One shared Web Audio player for every bell ring and step grid on the site.
 * Steps are scheduled a little ahead on the audio clock, and the visible step
 * follows the audio clock, so sound and dots stay together.
 */
export interface PlayableTrack {
  role: "bell" | "shaker" | "support" | "lead";
  steps: number[];
}
export interface Playable {
  id: string;
  meter: "12/8" | "4/4";
  bpm: number;
  stepCount: number;
  tracks: PlayableTrack[];
}
export interface PlayerState {
  id: string | null;
  step: number;
  bpm: number;
  muted: number[];
}

const IDLE: PlayerState = { id: null, step: -1, bpm: 0, muted: [] };
let state: PlayerState = IDLE;
const listeners = new Set<() => void>();

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let current: Playable | null = null;
let nextTime = 0;
let nextStep = 0;
let timer: ReturnType<typeof setInterval> | undefined;
let raf = 0;
const queue: Array<{ step: number; time: number }> = [];

function emit(next: Partial<PlayerState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const getState = () => state;
export const getServerState = () => IDLE;

function stepSeconds(p: Playable, bpm: number) {
  return 60 / bpm / (p.meter === "12/8" ? 3 : 4);
}

function tone(freq: number, to: number, peak: number, decay: number, when: number) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.setValueAtTime(freq, when);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, when + decay);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
  osc.connect(gain).connect(master);
  osc.start(when);
  osc.stop(when + decay + 0.02);
}

function hiss(peak: number, decay: number, when: number) {
  if (!ctx || !master || !noise) return;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = noise;
  filter.type = "highpass";
  filter.frequency.value = 5200;
  gain.gain.setValueAtTime(peak, when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
  src.connect(filter).connect(gain).connect(master);
  src.start(when);
  src.stop(when + decay + 0.02);
}

function voice(role: PlayableTrack["role"], level: number, when: number) {
  const loud = level === 2;
  if (role === "bell") {
    const base = loud ? 620 : 930;
    tone(base, base, loud ? 0.22 : 0.12, 0.34, when);
    tone(base * 2.72, base * 2.72, loud ? 0.07 : 0.04, 0.22, when);
    tone(base * 5.4, base * 5.4, 0.025, 0.1, when);
  } else if (role === "shaker") {
    hiss(loud ? 0.16 : 0.08, loud ? 0.09 : 0.05, when);
  } else if (role === "support") {
    tone(loud ? 300 : 340, 240, loud ? 0.3 : 0.18, 0.12, when);
  } else {
    tone(loud ? 150 : 190, 100, loud ? 0.5 : 0.3, 0.24, when);
    hiss(0.03, 0.02, when);
  }
}

function schedule() {
  if (!ctx || !current) return;
  const dur = stepSeconds(current, state.bpm);
  while (nextTime < ctx.currentTime + 0.12) {
    current.tracks.forEach((track, i) => {
      const level = track.steps[nextStep];
      if (level && !state.muted.includes(i)) voice(track.role, level, nextTime);
    });
    queue.push({ step: nextStep, time: nextTime });
    nextStep = (nextStep + 1) % current.stepCount;
    nextTime += dur;
  }
}

function draw() {
  if (!ctx) return;
  let step = state.step;
  while (queue.length && queue[0].time <= ctx.currentTime) step = queue.shift()!.step;
  if (step !== state.step) emit({ step });
  raf = requestAnimationFrame(draw);
}

export function stop() {
  if (timer) clearInterval(timer);
  timer = undefined;
  cancelAnimationFrame(raf);
  queue.length = 0;
  current = null;
  if (master && ctx) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
  if (state.id !== null) emit({ id: null, step: -1 });
}

export function play(p: Playable, start: { muted?: number[]; bpm?: number } = {}) {
  stop();
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctor();
    master = ctx.createGain();
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  void ctx.resume();
  master!.gain.cancelScheduledValues(ctx.currentTime);
  master!.gain.setTargetAtTime(0.9, ctx.currentTime, 0.01);
  current = p;
  nextStep = 0;
  nextTime = ctx.currentTime + 0.06;
  emit({ id: p.id, step: -1, bpm: start.bpm ?? p.bpm, muted: start.muted ?? [] });
  schedule();
  timer = setInterval(schedule, 25);
  raf = requestAnimationFrame(draw);
}

export function toggle(p: Playable, start?: { muted?: number[]; bpm?: number }) {
  if (state.id === p.id) stop();
  else play(p, start);
}

export function setTempo(bpm: number) {
  emit({ bpm });
}

export function toggleMute(index: number) {
  emit({ muted: state.muted.includes(index) ? state.muted.filter((i) => i !== index) : [...state.muted, index] });
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
}
