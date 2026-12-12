// audio.js — tiny WebAudio synth: every sound is generated, no audio files.
// Browsers require a user gesture first, so the context starts lazily on the
// first click or key press. Mute is a plain flag the UI toggles.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, seconds, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const audio = ensureContext();
  if (!audio) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(audio.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export function playSound(name) {
  switch (name) {
    case 'play': tone(520, 0.12, 'triangle', 0.10, 760); break;
    case 'hit': tone(180, 0.16, 'sawtooth', 0.10, 70); break;
    case 'hurt': tone(140, 0.25, 'sawtooth', 0.13, 60); break;
    case 'block': tone(320, 0.14, 'square', 0.06, 240); break;
    case 'heal': tone(660, 0.2, 'sine', 0.10); tone(880, 0.25, 'sine', 0.10, null, 0.12); break;
    case 'gold': tone(1180, 0.1, 'triangle', 0.09); tone(1560, 0.16, 'triangle', 0.09, null, 0.08); break;
    case 'turn': tone(440, 0.12, 'triangle', 0.08, 560); break;
    case 'select': tone(700, 0.07, 'sine', 0.06); break;
    case 'victory': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, null, i * 0.14)); break;
    case 'defeat': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.11, null, i * 0.2)); break;
    case 'enrage': tone(98, 0.6, 'sawtooth', 0.14, 196); break;
    default: break;
  }
}
