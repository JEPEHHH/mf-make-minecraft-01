// Sandcipher ships no audio files: every sound is a short oscillator tone or a burst of noise made with the
// Web Audio API. The context opens on the first key or click, and staged takes keep it silent.
let context = null;
let muted = false;

export function openAudio() {
  const Ctor = window.AudioContext || window.webkitAudioContext;

  if (context === null && Ctor) context = new Ctor();
  if (context && context.state === 'suspended') context.resume();
}

export function quietAudio(on) {
  muted = on;
}

function audible() {
  return context !== null && muted === false;
}

// One fading oscillator, optionally sliding away from its starting pitch.
function tone(freq, length, shape = 'sine', level = 0.06, glide = 0) {
  if (!audible()) return;

  const at = context.currentTime;
  const osc = context.createOscillator();
  const amp = context.createGain();

  osc.type = shape;
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.linearRampToValueAtTime(Math.max(40, freq + glide), at + length);

  amp.gain.setValueAtTime(level, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length);

  osc.connect(amp);
  amp.connect(context.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

// A one-shot noise buffer that fades over its own length.
function burst(length, level = 0.05) {
  if (!audible()) return;

  const size = Math.floor(context.sampleRate * length);
  const buffer = context.createBuffer(1, size, context.sampleRate);
  const samples = buffer.getChannelData(0);

  for (let i = 0; i < size; i++) {
    samples[i] = (Math.random() * 2 - 1) * (1 - i / size);
  }

  const source = context.createBufferSource();
  const amp = context.createGain();

  amp.gain.value = level;
  source.buffer = buffer;
  source.connect(amp);
  amp.connect(context.destination);
  source.start();
}

// A small melody: each note begins a gap after the one before it.
function chime(notes, length, shape, level, gap) {
  notes.forEach((freq, index) => {
    setTimeout(() => tone(freq, length, shape, level), index * gap);
  });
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
  home: () => chime([523, 784, 1046], 0.16, 'sine', 0.06, 80),
  bite: () => burst(0.3, 0.07),
  fall: () => tone(220, 0.4, 'sawtooth', 0.06, -180),
  gate: () => tone(680, 0.18, 'triangle', 0.05, -320),
  leap: () => burst(0.1, 0.05),
  win: () => chime([523, 659, 784, 1046], 0.3, 'triangle', 0.06, 130),
};
