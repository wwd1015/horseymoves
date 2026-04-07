// Web Audio API based sound effects — no external files needed
const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();

function ensureContext() {
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume = 0.15) {
  ensureContext();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

export function playMoveSound() {
  playTone(523, 0.15, 'sine', 0.12); // C5 — soft pop
}

export function playBounceSound() {
  playTone(200, 0.2, 'triangle', 0.1); // low boing
  setTimeout(() => playTone(160, 0.15, 'triangle', 0.08), 80);
}

export function playCelebrationSound() {
  // Ascending arpeggio
  playTone(523, 0.2, 'sine', 0.12); // C5
  setTimeout(() => playTone(659, 0.2, 'sine', 0.12), 120); // E5
  setTimeout(() => playTone(784, 0.2, 'sine', 0.12), 240); // G5
  setTimeout(() => playTone(1047, 0.4, 'sine', 0.15), 360); // C6
}

export function playTurnSwitchSound() {
  playTone(440, 0.1, 'sine', 0.1); // A4
  setTimeout(() => playTone(554, 0.15, 'sine', 0.1), 100); // C#5
}

export function playEggWiggleSound() {
  playTone(350, 0.1, 'triangle', 0.08);
  setTimeout(() => playTone(400, 0.1, 'triangle', 0.08), 80);
}

export function playHatchSound() {
  playTone(440, 0.15, 'sine', 0.12);
  setTimeout(() => playTone(554, 0.15, 'sine', 0.12), 100);
  setTimeout(() => playTone(659, 0.15, 'sine', 0.12), 200);
  setTimeout(() => playTone(880, 0.3, 'sine', 0.15), 300);
}

export function playPickupSound() {
  playTone(600, 0.08, 'sine', 0.08);
}
