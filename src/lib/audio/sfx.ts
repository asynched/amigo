export type SfxName =
  | 'click'
  | 'pet'
  | 'eat'
  | 'bath'
  | 'sleep'
  | 'wake'
  | 'coin'
  | 'buy'
  | 'win'
  | 'lose'
  | 'levelUp'
  | 'poopClean';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

interface ToneStep {
  freq: number;
  duration: number;
  delay: number;
  type?: OscillatorType;
  gain?: number;
}

const SFX_SEQUENCES: Record<SfxName, ToneStep[]> = {
  click: [{ freq: 520, duration: 0.045, delay: 0, type: 'square', gain: 0.07 }],
  pet: [
    { freq: 587, duration: 0.07, delay: 0, type: 'triangle', gain: 0.1 },
    { freq: 784, duration: 0.1, delay: 0.06, type: 'triangle', gain: 0.1 }
  ],
  eat: [
    { freq: 330, duration: 0.055, delay: 0, type: 'square', gain: 0.07 },
    { freq: 440, duration: 0.055, delay: 0.07, type: 'square', gain: 0.07 },
    { freq: 523, duration: 0.08, delay: 0.14, type: 'square', gain: 0.07 }
  ],
  bath: [
    { freq: 659, duration: 0.06, delay: 0, type: 'triangle', gain: 0.08 },
    { freq: 784, duration: 0.06, delay: 0.06, type: 'triangle', gain: 0.08 },
    { freq: 988, duration: 0.07, delay: 0.12, type: 'triangle', gain: 0.08 },
    { freq: 1175, duration: 0.09, delay: 0.18, type: 'triangle', gain: 0.07 }
  ],
  sleep: [
    { freq: 523, duration: 0.12, delay: 0, type: 'triangle', gain: 0.09 },
    { freq: 392, duration: 0.14, delay: 0.11, type: 'triangle', gain: 0.08 },
    { freq: 330, duration: 0.22, delay: 0.23, type: 'triangle', gain: 0.07 }
  ],
  wake: [
    { freq: 392, duration: 0.08, delay: 0, type: 'square', gain: 0.07 },
    { freq: 523, duration: 0.08, delay: 0.08, type: 'square', gain: 0.07 },
    { freq: 659, duration: 0.12, delay: 0.16, type: 'square', gain: 0.07 }
  ],
  coin: [
    { freq: 988, duration: 0.06, delay: 0, type: 'square', gain: 0.08 },
    { freq: 1319, duration: 0.14, delay: 0.06, type: 'square', gain: 0.08 }
  ],
  buy: [
    { freq: 523, duration: 0.06, delay: 0, type: 'square', gain: 0.08 },
    { freq: 659, duration: 0.06, delay: 0.06, type: 'square', gain: 0.08 },
    { freq: 784, duration: 0.08, delay: 0.12, type: 'square', gain: 0.08 },
    { freq: 1047, duration: 0.14, delay: 0.19, type: 'square', gain: 0.08 }
  ],
  win: [
    { freq: 523, duration: 0.08, delay: 0, type: 'square', gain: 0.08 },
    { freq: 659, duration: 0.08, delay: 0.08, type: 'square', gain: 0.08 },
    { freq: 784, duration: 0.08, delay: 0.16, type: 'square', gain: 0.08 },
    { freq: 1047, duration: 0.22, delay: 0.24, type: 'square', gain: 0.09 }
  ],
  lose: [
    { freq: 349, duration: 0.11, delay: 0, type: 'square', gain: 0.07 },
    { freq: 311, duration: 0.11, delay: 0.11, type: 'square', gain: 0.07 },
    { freq: 262, duration: 0.22, delay: 0.22, type: 'square', gain: 0.07 }
  ],
  levelUp: [
    { freq: 523, duration: 0.07, delay: 0, type: 'square', gain: 0.08 },
    { freq: 659, duration: 0.07, delay: 0.07, type: 'square', gain: 0.08 },
    { freq: 784, duration: 0.07, delay: 0.14, type: 'square', gain: 0.08 },
    { freq: 1047, duration: 0.1, delay: 0.21, type: 'square', gain: 0.09 },
    { freq: 1319, duration: 0.24, delay: 0.31, type: 'square', gain: 0.09 }
  ],
  poopClean: [
    { freq: 440, duration: 0.05, delay: 0, type: 'triangle', gain: 0.09 },
    { freq: 660, duration: 0.08, delay: 0.05, type: 'triangle', gain: 0.09 }
  ]
};

export function playSfx(name: SfxName, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const steps = SFX_SEQUENCES[name];
  const now = ctx.currentTime;

  try {
    for (const step of steps) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = step.type ?? 'square';
      osc.frequency.setValueAtTime(step.freq, now + step.delay);

      const peak = step.gain ?? 0.08;
      const start = now + step.delay;
      const end = start + step.duration;

      gainNode.gain.setValueAtTime(0.0001, start);
      gainNode.gain.linearRampToValueAtTime(peak, start + 0.008);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(start);
      osc.stop(end + 0.01);
    }
  } catch {
    // Ignore audio errors in restricted browser environments
  }
}

export function triggerHaptic(pattern: number | number[], enabled: boolean): void {
  if (!enabled || typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration errors
    }
  }
}
