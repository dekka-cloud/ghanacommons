/**
 * One shared player for every bell ring and step grid on the site.
 *
 * A rhythm is drawn into sound ahead of time, eight cycles of it, and played through an ordinary audio element on a
 * loop. A phone treats that as music, so it plays with the silent switch on, carries on with the screen locked, and
 * shows on the lock screen with a pause button. The visible step is read from the element's own clock, so the dots
 * stay with the sound.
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
  name?: string;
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

let el: HTMLAudioElement | null = null;
let current: Playable | null = null;
let title = "";
let url = "";
let cycle = 0;
let raf = 0;
/** Counts renders, so a slow one that finishes after a newer one is thrown away. */
let ticket = 0;

const RATE = 44100;
const CYCLES = 8;
/** A short silent sound, played inside the tap so the phone lets the element play later, once the rhythm is ready. */
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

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

/** The instruments, drawn into an offline context: a two-tone bell, a shaker of filtered noise and two drums. */
function voice(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer, role: PlayableTrack["role"], level: number, when: number) {
  const tone = (freq: number, to: number, peak: number, decay: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(freq, when);
    if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, when + decay);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak, when + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    osc.connect(gain).connect(out);
    osc.start(when);
    osc.stop(when + decay + 0.02);
  };
  const hiss = (peak: number, decay: number) => {
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = noise;
    filter.type = "highpass";
    filter.frequency.value = 5200;
    gain.gain.setValueAtTime(peak, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
    src.connect(filter).connect(gain).connect(out);
    src.start(when);
    src.stop(when + decay + 0.02);
  };
  const loud = level === 2;
  if (role === "bell") {
    const base = loud ? 620 : 930;
    tone(base, base, loud ? 0.22 : 0.12, 0.34);
    tone(base * 2.72, base * 2.72, loud ? 0.07 : 0.04, 0.22);
    tone(base * 5.4, base * 5.4, 0.025, 0.1);
  } else if (role === "shaker") {
    hiss(loud ? 0.16 : 0.08, loud ? 0.09 : 0.05);
  } else if (role === "support") {
    tone(loud ? 300 : 340, 240, loud ? 0.3 : 0.18, 0.12);
  } else {
    tone(loud ? 150 : 190, 100, loud ? 0.5 : 0.3, 0.24);
    hiss(0.03, 0.02);
  }
}

/** Eight cycles of the rhythm as a WAV file. The ring that runs past the end is folded back onto the start, so the loop has no seam. */
async function render(p: Playable, bpm: number, muted: number[]): Promise<{ url: string; cycle: number }> {
  const dur = stepSeconds(p, bpm);
  const one = dur * p.stepCount;
  const length = Math.ceil(one * CYCLES * RATE);
  const tail = Math.ceil(0.5 * RATE);
  const Offline = window.OfflineAudioContext ?? (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  const ctx = new Offline(1, length + tail, RATE);
  const noise = ctx.createBuffer(1, RATE * 0.2, RATE);
  const n = noise.getChannelData(0);
  for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  for (let c = 0; c < CYCLES; c++)
    for (let s = 0; s < p.stepCount; s++)
      p.tracks.forEach((track, i) => {
        const level = track.steps[s];
        if (level && !muted.includes(i)) voice(ctx, master, noise, track.role, level, (c * p.stepCount + s) * dur + 0.002);
      });
  const data = (await ctx.startRendering()).getChannelData(0);
  const pcm = new Int16Array(length);
  for (let i = 0; i < length; i++) {
    const v = data[i] + (i < tail ? data[length + i] : 0);
    pcm[i] = Math.max(-1, Math.min(1, v)) * 0x7fff;
  }
  return { url: URL.createObjectURL(wav(pcm)), cycle: one };
}

function wav(pcm: Int16Array): Blob {
  const head = new DataView(new ArrayBuffer(44));
  const text = (at: number, s: string) => [...s].forEach((ch, i) => head.setUint8(at + i, ch.charCodeAt(0)));
  text(0, "RIFF");
  head.setUint32(4, 36 + pcm.byteLength, true);
  text(8, "WAVE");
  text(12, "fmt ");
  head.setUint32(16, 16, true);
  head.setUint16(20, 1, true);
  head.setUint16(22, 1, true);
  head.setUint32(24, RATE, true);
  head.setUint32(28, RATE * 2, true);
  head.setUint16(32, 2, true);
  head.setUint16(34, 16, true);
  text(36, "data");
  head.setUint32(40, pcm.byteLength, true);
  return new Blob([head, pcm.buffer as ArrayBuffer], { type: "audio/wav" });
}

function element() {
  if (el) return el;
  el = new Audio();
  el.loop = true;
  el.preload = "auto";
  el.setAttribute("playsinline", "");
  return el;
}

function draw() {
  if (!el || !current) return;
  const t = el.currentTime % cycle;
  const step = Math.floor(t / stepSeconds(current, state.bpm)) % current.stepCount;
  if (!el.paused && step !== state.step) emit({ step });
  raf = requestAnimationFrame(draw);
}

function lockScreen(name: string) {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: name, artist: "Ghana Commons", album: "Rhythms" });
  // A pause from the lock screen or a headset holds the rhythm where it is, and play carries on from there.
  navigator.mediaSession.setActionHandler("pause", () => {
    el?.pause();
    navigator.mediaSession.playbackState = "paused";
  });
  navigator.mediaSession.setActionHandler("play", () => {
    if (current) void el?.play();
    navigator.mediaSession.playbackState = "playing";
  });
  navigator.mediaSession.setActionHandler("stop", () => stop());
}

/** Draws the rhythm again at the current tempo and with the current parts, and carries on from the same point in the cycle. */
async function load(p: Playable) {
  const mine = ++ticket;
  const made = await render(p, state.bpm, state.muted);
  if (mine !== ticket || current !== p || !el) return URL.revokeObjectURL(made.url);
  const phase = cycle && el.src === url ? (el.currentTime % cycle) / cycle : 0;
  const old = url;
  url = made.url;
  cycle = made.cycle;
  el.src = url;
  el.currentTime = phase * cycle;
  await el.play().catch(() => {});
  if (old) URL.revokeObjectURL(old);
}

export function stop() {
  ticket++;
  cancelAnimationFrame(raf);
  const was = current;
  current = null;
  if (el && !el.paused) el.pause();
  if (url) URL.revokeObjectURL(url);
  url = "";
  cycle = 0;
  if ("mediaSession" in navigator && was) navigator.mediaSession.playbackState = "none";
  if (state.id !== null) emit({ id: null, step: -1 });
}

export function play(p: Playable, start: { muted?: number[]; bpm?: number; name?: string } = {}) {
  stop();
  const a = element();
  // Played inside the tap, so the phone counts the element as started by the reader.
  a.src = SILENCE;
  void a.play().catch(() => {});
  current = p;
  title = start.name ?? p.name ?? "A rhythm";
  emit({ id: p.id, step: -1, bpm: start.bpm ?? p.bpm, muted: start.muted ?? [] });
  lockScreen(title);
  raf = requestAnimationFrame(draw);
  void load(p);
}

export function toggle(p: Playable, start?: { muted?: number[]; bpm?: number; name?: string }) {
  if (state.id === p.id) stop();
  else play(p, start);
}

export function setTempo(bpm: number) {
  emit({ bpm });
  if (current) void load(current);
}

export function toggleMute(index: number) {
  emit({ muted: state.muted.includes(index) ? state.muted.filter((i) => i !== index) : [...state.muted, index] });
  if (current) void load(current);
}
