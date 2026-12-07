// Little synthesized sound effects (no audio files needed).
let ac = null;
let on = true;

function audio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function tone(freq, dur = 0.1, type = 'sine', vol = 0.15, slide = 1, delay = 0) {
  if (!on) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.03);
}

const seq = (notes, step, type = 'triangle', vol = 0.14, len = 0.18) =>
  notes.forEach((f, i) => tone(f, len, type, vol, 1, i * step));

export const sfx = {
  setOn(v) { on = !!v; },
  isOn() { return on; },
  tap() { tone(620, 0.08, 'triangle', 0.12, 1.6); },
  pop() { tone(880, 0.06, 'sine', 0.1, 1.8); },
  move() { tone(240, 0.07, 'sine', 0.07, 1.4); },
  merge(v) {
    const s = Math.log2(v);
    tone(260 + s * 55, 0.15, 'triangle', 0.16, 1.5);
    if (v >= 128) tone(520 + s * 55, 0.12, 'sine', 0.08, 1.3, 0.05);
  },
  bump() { tone(150, 0.12, 'square', 0.04, 0.7); },
  nope() { seq([300, 220], 0.09, 'square', 0.04, 0.1); },
  undo() { tone(500, 0.12, 'triangle', 0.1, 0.6); },
  cheer() { seq([660, 880, 1100], 0.07, 'triangle', 0.12, 0.14); },
  win() { seq([523, 659, 784, 1046, 784, 1046], 0.11, 'triangle', 0.15, 0.22); },
  chomp() { tone(180 + Math.random() * 60, 0.07, 'square', 0.05, 0.6); },
  coin() { seq([988, 1319], 0.07, 'square', 0.06, 0.12); },
  crack() { tone(120, 0.18, 'sawtooth', 0.06, 0.5); tone(900, 0.05, 'square', 0.04, 0.4, 0.02); },
  bell() { tone(1568, 0.35, 'sine', 0.1, 1); tone(2093, 0.3, 'sine', 0.05, 1, 0.03); },
  lose() { seq([392, 330, 262], 0.16, 'triangle', 0.12, 0.25); },
};
