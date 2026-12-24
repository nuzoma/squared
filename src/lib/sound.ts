let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, volume: number, type: OscillatorType = 'sine', delay = 0): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playMoveSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(190, 0.06, 0.09, 'triangle');
  playTone(120, 0.04, 0.05, 'sine', 0.01);
}

export function playCaptureSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(145, 0.08, 0.12, 'triangle');
  playTone(260, 0.05, 0.06, 'sine', 0.015);
}

export function playSolvedSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.12, 0.07, 'sine', 0);
  playTone(659.25, 0.14, 0.07, 'sine', 0.08);
  playTone(783.99, 0.22, 0.08, 'sine', 0.16);
}

export function playErrorSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(220, 0.12, 0.08, 'sawtooth', 0);
  playTone(175, 0.16, 0.07, 'sawtooth', 0.08);
}

export function playDayDoneSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 0.14, 0.06, 'sine', 0);
  playTone(554.37, 0.14, 0.06, 'sine', 0.08);
  playTone(659.25, 0.16, 0.06, 'sine', 0.16);
  playTone(880, 0.28, 0.07, 'sine', 0.24);
}
