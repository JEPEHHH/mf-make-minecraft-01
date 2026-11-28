// Sandcipher ships no audio files: every sound is a short oscillator tone or a burst of noise made by
// the Web Audio API. The context is built on the first key or click and muted for staged screenshots.
let ctx = null;
let silent = false;

export function openAudio() {
  if (ctx === null) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio) ctx = new Audio();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function quietAudio(on) {
  silent = on;
}

// One fading oscillator, optionally sliding from its starting pitch.
function tone(freq, length, type = 'sine', gain = 0.06, slide = 0) {
  if (!ctx || silent) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.linearRampToValueAtTime(Math.max(40, freq + slide), now + length);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + length + 0.02);
}

// A one-shot noise buffer that fades out over its length.
function burst(length, gain = 0.05) {
  if (!ctx || silent) return;
  const size = Math.floor(ctx.sampleRate * length);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
  const src = ctx.createBufferSource();
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.buffer = buffer;
  src.connect(amp).connect(ctx.destination);
  src.start();
}

export const sound = {
  bind: () => tone(470, 0.07, 'triangle', 0.045, 120),
  rune: () => tone(620, 0.06, 'triangle', 0.03, 60),
  refuse: () => tone(160, 0.1, 'square', 0.035, -40),
  carry: () => tone(300, 0.07, 'triangle', 0.045, 90),
  spell: () => {
    tone(300, 0.16, 'sawtooth', 0.05, 520);
    tone(640, 0.2, 'sine', 0.04, 240);
  },
  fizzle: () => tone(220, 0.09, 'sine', 0.03, -60),
  shard: () => {
    tone(880, 0.08, 'sine');
    tone(1330, 0.16, 'sine');
  },
  home: () => [523, 784, 1046].forEach((freq, i) => setTimeout(() => tone(freq, 0.16, 'sine'), i * 80)),
  bite: () => burst(0.3, 0.07),
  fall: () => tone(220, 0.4, 'sawtooth', 0.06, -180),
  gate: () => tone(680, 0.18, 'triangle', 0.05, -320),
  leap: () => burst(0.1, 0.05),
  win: () => [523, 659, 784, 1046].forEach((freq, i) => setTimeout(() => tone(freq, 0.3, 'triangle', 0.06), i * 130)),
};
