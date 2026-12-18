// TIDE LEDGER — all sound is synthesised live with WebAudio. No audio files.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.08, slide = 0, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  select() { tone(660, 0.07, "triangle", 0.05); },
  play() { tone(220, 0.12, "triangle", 0.09, 180); tone(880, 0.08, "sine", 0.04, 0, 0.03); },
  borrow() { tone(180, 0.25, "sawtooth", 0.04, -90); tone(1240, 0.1, "sine", 0.05, 0, 0.05); },
  reveal() { tone(392, 0.15, "triangle", 0.07); tone(523, 0.15, "triangle", 0.07, 0, 0.09); tone(659, 0.22, "triangle", 0.08, 0, 0.18); },
  hit() { tone(140, 0.2, "square", 0.06, -70); },
  hurt() { tone(110, 0.3, "sawtooth", 0.06, -50); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, "triangle", 0.08, 0, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "triangle", 0.08, 0, i * 0.16)); },
  draft() { tone(784, 0.2, "sine", 0.07); tone(1175, 0.3, "sine", 0.06, 0, 0.1); },
};
