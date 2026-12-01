// Cuelume-inspired Web Audio "ready" cue (MIT reference: glass G4 + twin 1.2 Hz sharp + 250ms stereo room).

type Layer = {
  noise?: BiquadFilterType;
  hz: number;
  q?: number;
  attack: number;
  ring: number;
  peak: number;
  from?: "subtle" | "normal" | "strong";
};

const READY_RECIPE: { gain: number; room: number; layers: Layer[] } = {
  gain: 0.467,
  room: 2,
  layers: [
    { noise: "lowpass", hz: 1500, q: -3, attack: 1, ring: 3.5, peak: 0.02 },
    { hz: 392, attack: 3, ring: 497, peak: 0.026 },
    { from: "normal", hz: 1081.92, attack: 3, ring: 232.1, peak: 0.0078 },
    { from: "normal", hz: 2116.8, attack: 3, ring: 140.3, peak: 0.0026 },
    { hz: 393.2, attack: 3, ring: 462, peak: 0.012 },
    { from: "strong", hz: 196, attack: 3, ring: 612, peak: 0.016 },
    { from: "strong", hz: 540.96, attack: 3, ring: 285.8, peak: 0.0048 },
    { from: "strong", hz: 1058.4, attack: 3, ring: 172.8, peak: 0.0016 },
  ],
};

let ctx: AudioContext | null = null;
let bus: GainNode | null = null;
let room: BiquadFilterNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let activeMaster: GainNode | null = null;

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let m = Math.imul(s ^ (s >>> 15), 1 | s);
    m = (m + Math.imul(m ^ (m >>> 7), 61 | m)) ^ m;
    return ((m ^ (m >>> 14)) >>> 0) / 2 ** 32;
  };
}

function initEngine() {
  if (typeof window === "undefined" || !window.AudioContext || ctx) return;
  ctx = new window.AudioContext();
  const rate = ctx.sampleRate;

  bus = ctx.createGain();
  bus.gain.value = 5.8;

  const sub = ctx.createBiquadFilter();
  sub.type = "highpass";
  sub.frequency.value = 40;
  sub.Q.value = -3;

  const clip = ctx.createWaveShaper();
  clip.curve = Float32Array.from({ length: 1025 }, (_, i) => {
    const x = i / 512 - 1;
    const o = Math.abs(x) - 0.7;
    return o <= 0 ? x : Math.sign(x) * (0.7 + o - (o * o) / 0.6);
  });

  bus.connect(sub).connect(clip).connect(ctx.destination);

  noiseBuf = ctx.createBuffer(1, 2 * rate, rate);
  const rand = seeded(1);
  const chan = noiseBuf.getChannelData(0);
  for (let i = 0; i < chan.length; i++) chan[i] = 2 * rand() - 1;

  const ir = ctx.createBuffer(2, (rate / 4) | 0, rate);
  [3110, 5639].forEach((seed, c) => {
    const r = seeded(seed);
    const data = ir.getChannelData(c);
    let energy = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      data[i] = t < 0.008 ? 0 : (2 * r() - 1) * Math.exp((-6.908 * t) / 0.25);
      energy += data[i] * data[i];
    }
    const norm = Math.sqrt(energy) || 1;
    for (let i = 0; i < data.length; i++) data[i] /= norm;
  });

  const conv = ctx.createConvolver();
  conv.normalize = false;
  conv.buffer = ir;

  room = ctx.createBiquadFilter();
  room.type = "lowpass";
  room.frequency.value = 3500;
  room.Q.value = -3;
  room.connect(conv).connect(bus);
}

/** Call inside a user click gesture before starting async export work. */
export function unlockReadyCue(): void {
  if (typeof window === "undefined" || !window.AudioContext) return;
  if (!ctx) initEngine();
  if (ctx && ctx.state !== "running") {
    void ctx.resume().catch(() => {});
  }
}

/** Plays the warm glass G4 "ready" chime when an export completes. */
export function playReadyCue(emphasis: "subtle" | "normal" | "strong" = "normal"): void {
  if (typeof window === "undefined" || !window.AudioContext) return;
  unlockReadyCue();
  if (!ctx || !bus || !room || !noiseBuf) return;

  const rank = { subtle: 0, normal: 1, strong: 2 }[emphasis];
  const now = ctx.currentTime;

  const master = ctx.createGain();
  const send = ctx.createGain();
  master.gain.value = READY_RECIPE.gain;
  send.gain.value = 0.08 * READY_RECIPE.room;
  master.connect(bus);
  master.connect(send).connect(room);

  if (activeMaster) {
    activeMaster.gain.setValueAtTime(activeMaster.gain.value, now);
    activeMaster.gain.exponentialRampToValueAtTime(1e-4, now + 0.08);
  }
  activeMaster = master;

  let end = now;
  for (const layer of READY_RECIPE.layers) {
    const req = layer.from ? ({ subtle: 0, normal: 1, strong: 2 }[layer.from]) : 0;
    if (req > rank) continue;

    const attack = layer.attack / 1000;
    const ring = layer.ring / 1000;
    const stop = now + attack + ring + 0.05;
    if (stop > end) end = stop;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(layer.peak, now + attack);
    g.gain.setTargetAtTime(0, now + attack, ring / 6.908);

    if (layer.noise) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const bq = ctx.createBiquadFilter();
      bq.type = layer.noise;
      bq.frequency.value = layer.hz;
      bq.Q.value = layer.q ?? -3;
      src.connect(bq).connect(g);
      src.start(now, Math.random() * 2);
      src.stop(stop);
    } else {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(layer.hz, now);
      osc.connect(g);
      osc.start(now);
      osc.stop(stop);
    }

    g.connect(master);
  }

  window.setTimeout(() => {
    if (activeMaster === master) activeMaster = null;
    master.disconnect();
    send.disconnect();
  }, (end - now + 0.05) * 1000);
}
