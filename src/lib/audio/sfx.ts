import type { SpeciesId } from '../pixel/types';

export type SfxName =
  | 'click'
  | 'tab'
  | 'equip'
  | 'locked'
  | 'pet'
  | 'eat'
  | 'bath'
  | 'sleep'
  | 'wake'
  | 'coin'
  | 'buy'
  | 'win'
  | 'lose'
  | 'hurt'
  | 'levelUp'
  | 'poopClean'
  | 'play'
  | 'dance'
  | 'explore'
  | 'camera'
  | 'chat'
  | 'jump'
  | 'favorite'
  | 'shuffle'
  | 'cardFlip'
  | 'note0'
  | 'note1'
  | 'note2'
  | 'note3';

let audioCtx: AudioContext | null = null;
let masterBus: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

function ensureAudio(): { ctx: AudioContext; bus: AudioNode } | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, audioCtx.currentTime);
      comp.ratio.setValueAtTime(6, audioCtx.currentTime);

      masterBus = audioCtx.createGain();
      masterBus.gain.setValueAtTime(0.9, audioCtx.currentTime);
      masterBus.connect(comp);
      comp.connect(audioCtx.destination);
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return masterBus ? { ctx: audioCtx, bus: masterBus } : null;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const len = Math.floor(ctx.sampleRate * 0.5);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

interface ToneStep {
  freq: number;
  freqEnd?: number;
  duration: number;
  delay: number;
  type?: OscillatorType;
  gain?: number;
  noise?: boolean;
  filterType?: BiquadFilterType;
  filterFreq?: number;
  q?: number;
}

const SFX_SEQUENCES: Record<SfxName, ToneStep[]> = {
  click: [{ freq: 540, freqEnd: 620, duration: 0.04, delay: 0, type: 'square', gain: 0.06 }],
  tab: [{ freq: 420, freqEnd: 560, duration: 0.045, delay: 0, type: 'triangle', gain: 0.07 }],
  equip: [
    { freq: 659, duration: 0.045, delay: 0, type: 'triangle', gain: 0.08 },
    { freq: 988, duration: 0.08, delay: 0.045, type: 'triangle', gain: 0.08 }
  ],
  locked: [
    { freq: 210, freqEnd: 160, duration: 0.055, delay: 0, type: 'triangle', gain: 0.08 },
    { freq: 170, freqEnd: 130, duration: 0.065, delay: 0.065, type: 'triangle', gain: 0.07 }
  ],
  pet: [
    { freq: 523, freqEnd: 659, duration: 0.08, delay: 0, type: 'triangle', gain: 0.09 },
    { freq: 659, freqEnd: 880, duration: 0.11, delay: 0.07, type: 'triangle', gain: 0.09 }
  ],
  eat: [
    { freq: 0, duration: 0.04, delay: 0, noise: true, filterType: 'bandpass', filterFreq: 1300, q: 2, gain: 0.11 },
    { freq: 340, freqEnd: 260, duration: 0.055, delay: 0.01, type: 'square', gain: 0.05 },
    { freq: 0, duration: 0.04, delay: 0.11, noise: true, filterType: 'bandpass', filterFreq: 1500, q: 2, gain: 0.11 },
    { freq: 440, freqEnd: 350, duration: 0.055, delay: 0.12, type: 'square', gain: 0.05 },
    { freq: 523, freqEnd: 659, duration: 0.09, delay: 0.22, type: 'triangle', gain: 0.08 }
  ],
  bath: [
    { freq: 0, duration: 0.16, delay: 0, noise: true, filterType: 'highpass', filterFreq: 2400, gain: 0.05 },
    { freq: 360, freqEnd: 720, duration: 0.07, delay: 0.02, type: 'sine', gain: 0.08 },
    { freq: 480, freqEnd: 920, duration: 0.07, delay: 0.09, type: 'sine', gain: 0.08 },
    { freq: 640, freqEnd: 1180, duration: 0.09, delay: 0.16, type: 'sine', gain: 0.08 }
  ],
  sleep: [
    { freq: 523, duration: 0.13, delay: 0, type: 'triangle', gain: 0.08 },
    { freq: 392, duration: 0.15, delay: 0.12, type: 'triangle', gain: 0.07 },
    { freq: 330, freqEnd: 262, duration: 0.25, delay: 0.25, type: 'triangle', gain: 0.07 }
  ],
  wake: [
    { freq: 392, duration: 0.07, delay: 0, type: 'square', gain: 0.06 },
    { freq: 523, duration: 0.07, delay: 0.07, type: 'square', gain: 0.06 },
    { freq: 659, freqEnd: 784, duration: 0.14, delay: 0.14, type: 'triangle', gain: 0.08 }
  ],
  coin: [
    { freq: 988, duration: 0.055, delay: 0, type: 'square', gain: 0.07 },
    { freq: 1319, duration: 0.14, delay: 0.055, type: 'square', gain: 0.07 },
    { freq: 659, duration: 0.14, delay: 0.055, type: 'triangle', gain: 0.05 }
  ],
  buy: [
    { freq: 523, duration: 0.06, delay: 0, type: 'square', gain: 0.07 },
    { freq: 659, duration: 0.06, delay: 0.06, type: 'square', gain: 0.07 },
    { freq: 784, duration: 0.08, delay: 0.12, type: 'square', gain: 0.07 },
    { freq: 1047, duration: 0.16, delay: 0.19, type: 'square', gain: 0.07 },
    { freq: 523, duration: 0.16, delay: 0.19, type: 'triangle', gain: 0.06 }
  ],
  win: [
    { freq: 523, duration: 0.08, delay: 0, type: 'square', gain: 0.07 },
    { freq: 659, duration: 0.08, delay: 0.08, type: 'square', gain: 0.07 },
    { freq: 784, duration: 0.08, delay: 0.16, type: 'square', gain: 0.07 },
    { freq: 1047, duration: 0.24, delay: 0.24, type: 'square', gain: 0.08 },
    { freq: 262, duration: 0.22, delay: 0, type: 'triangle', gain: 0.06 },
    { freq: 523, duration: 0.24, delay: 0.24, type: 'triangle', gain: 0.07 }
  ],
  lose: [
    { freq: 349, duration: 0.11, delay: 0, type: 'square', gain: 0.06 },
    { freq: 311, duration: 0.11, delay: 0.11, type: 'square', gain: 0.06 },
    { freq: 262, freqEnd: 196, duration: 0.24, delay: 0.22, type: 'triangle', gain: 0.08 }
  ],
  hurt: [
    { freq: 220, freqEnd: 75, duration: 0.14, delay: 0, type: 'sawtooth', gain: 0.08 },
    { freq: 0, duration: 0.09, delay: 0, noise: true, filterType: 'lowpass', filterFreq: 650, gain: 0.12 }
  ],
  levelUp: [
    { freq: 523, duration: 0.07, delay: 0, type: 'square', gain: 0.07 },
    { freq: 659, duration: 0.07, delay: 0.07, type: 'square', gain: 0.07 },
    { freq: 784, duration: 0.07, delay: 0.14, type: 'square', gain: 0.07 },
    { freq: 1047, duration: 0.1, delay: 0.21, type: 'square', gain: 0.08 },
    { freq: 1319, duration: 0.26, delay: 0.31, type: 'square', gain: 0.08 },
    { freq: 392, duration: 0.14, delay: 0.14, type: 'triangle', gain: 0.06 },
    { freq: 659, duration: 0.26, delay: 0.31, type: 'triangle', gain: 0.07 }
  ],
  poopClean: [
    { freq: 440, freqEnd: 587, duration: 0.055, delay: 0, type: 'triangle', gain: 0.08 },
    { freq: 660, freqEnd: 880, duration: 0.08, delay: 0.055, type: 'triangle', gain: 0.08 }
  ],
  play: [
    { freq: 523, duration: 0.06, delay: 0, type: 'square', gain: 0.06 },
    { freq: 659, duration: 0.06, delay: 0.07, type: 'square', gain: 0.06 },
    { freq: 784, duration: 0.08, delay: 0.14, type: 'square', gain: 0.07 },
    { freq: 1047, freqEnd: 1175, duration: 0.11, delay: 0.22, type: 'triangle', gain: 0.08 }
  ],
  dance: [
    { freq: 523, duration: 0.09, delay: 0.0, type: 'square', gain: 0.06 },
    { freq: 262, duration: 0.09, delay: 0.0, type: 'triangle', gain: 0.06 },
    { freq: 659, duration: 0.09, delay: 0.12, type: 'square', gain: 0.06 },
    { freq: 784, duration: 0.09, delay: 0.24, type: 'square', gain: 0.06 },
    { freq: 392, duration: 0.09, delay: 0.24, type: 'triangle', gain: 0.06 },
    { freq: 659, duration: 0.09, delay: 0.36, type: 'square', gain: 0.06 },
    { freq: 880, duration: 0.11, delay: 0.48, type: 'square', gain: 0.07 },
    { freq: 440, duration: 0.11, delay: 0.48, type: 'triangle', gain: 0.06 },
    { freq: 784, duration: 0.1, delay: 0.62, type: 'square', gain: 0.06 },
    { freq: 659, duration: 0.1, delay: 0.76, type: 'square', gain: 0.06 },
    { freq: 587, duration: 0.1, delay: 0.9, type: 'square', gain: 0.06 },
    { freq: 659, duration: 0.09, delay: 1.04, type: 'square', gain: 0.06 },
    { freq: 784, duration: 0.09, delay: 1.16, type: 'square', gain: 0.06 },
    { freq: 1047, duration: 0.22, delay: 1.28, type: 'square', gain: 0.07 },
    { freq: 523, duration: 0.22, delay: 1.28, type: 'triangle', gain: 0.07 }
  ],
  explore: [
    { freq: 392, duration: 0.07, delay: 0, type: 'triangle', gain: 0.08 },
    { freq: 494, duration: 0.07, delay: 0.08, type: 'triangle', gain: 0.08 },
    { freq: 587, duration: 0.08, delay: 0.16, type: 'triangle', gain: 0.08 },
    { freq: 784, freqEnd: 880, duration: 0.15, delay: 0.25, type: 'square', gain: 0.07 }
  ],
  camera: [
    { freq: 0, duration: 0.035, delay: 0, noise: true, filterType: 'bandpass', filterFreq: 2200, q: 1.5, gain: 0.14 },
    { freq: 1319, duration: 0.045, delay: 0.045, type: 'triangle', gain: 0.07 },
    { freq: 1760, duration: 0.07, delay: 0.09, type: 'triangle', gain: 0.06 }
  ],
  chat: [
    { freq: 580, freqEnd: 680, duration: 0.055, delay: 0, type: 'triangle', gain: 0.08 },
    { freq: 700, freqEnd: 820, duration: 0.07, delay: 0.06, type: 'triangle', gain: 0.08 }
  ],
  jump: [{ freq: 240, freqEnd: 640, duration: 0.11, delay: 0, type: 'square', gain: 0.06 }],
  favorite: [
    { freq: 587, duration: 0.06, delay: 0, type: 'triangle', gain: 0.08 },
    { freq: 784, duration: 0.06, delay: 0.07, type: 'triangle', gain: 0.08 },
    { freq: 988, duration: 0.07, delay: 0.14, type: 'triangle', gain: 0.08 },
    { freq: 1175, duration: 0.18, delay: 0.21, type: 'triangle', gain: 0.09 },
    { freq: 587, duration: 0.18, delay: 0.21, type: 'sine', gain: 0.07 }
  ],
  shuffle: [
    { freq: 0, duration: 0.06, delay: 0, noise: true, filterType: 'bandpass', filterFreq: 950, q: 1.2, gain: 0.08 }
  ],
  cardFlip: [
    { freq: 0, duration: 0.03, delay: 0, noise: true, filterType: 'highpass', filterFreq: 1800, gain: 0.07 },
    { freq: 620, freqEnd: 740, duration: 0.035, delay: 0, type: 'triangle', gain: 0.05 }
  ],
  note0: [{ freq: 523, duration: 0.18, delay: 0, type: 'triangle', gain: 0.1 }],
  note1: [{ freq: 587, duration: 0.18, delay: 0, type: 'triangle', gain: 0.1 }],
  note2: [{ freq: 659, duration: 0.18, delay: 0, type: 'triangle', gain: 0.1 }],
  note3: [{ freq: 784, duration: 0.18, delay: 0, type: 'triangle', gain: 0.1 }]
};

function scheduleSteps(steps: readonly ToneStep[]): void {
  const audio = ensureAudio();
  if (!audio) return;
  const { ctx, bus } = audio;
  const now = ctx.currentTime;

  try {
    for (const step of steps) {
      const start = now + step.delay;
      const end = start + step.duration;
      const peak = step.gain ?? 0.08;

      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.0001, start);
      gainNode.gain.linearRampToValueAtTime(peak, start + 0.008);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, end);

      if (step.noise) {
        const src = ctx.createBufferSource();
        src.buffer = getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = step.filterType ?? 'bandpass';
        filter.frequency.setValueAtTime(step.filterFreq ?? 1200, start);
        if (step.q) filter.Q.setValueAtTime(step.q, start);
        src.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(bus);
        src.start(start);
        src.stop(end + 0.01);
      } else {
        const osc = ctx.createOscillator();
        osc.type = step.type ?? 'square';
        const f0 = Math.max(40, step.freq);
        osc.frequency.setValueAtTime(f0, start);
        if (step.freqEnd && step.freqEnd > 0) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, step.freqEnd), end);
        }

        if (step.filterType && step.filterFreq) {
          const filter = ctx.createBiquadFilter();
          filter.type = step.filterType;
          filter.frequency.setValueAtTime(step.filterFreq, start);
          osc.connect(filter);
          filter.connect(gainNode);
        } else {
          osc.connect(gainNode);
        }

        gainNode.connect(bus);
        osc.start(start);
        osc.stop(end + 0.01);
      }
    }
  } catch {
    // Ignore audio errors in restricted browser environments
  }
}

export function playSfx(name: SfxName, enabled: boolean): void {
  if (!enabled) return;
  scheduleSteps(SFX_SEQUENCES[name]);
}

const COMBO_SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

export function playComboSfx(streak: number, enabled: boolean): void {
  if (!enabled) return;
  const idx = Math.max(0, Math.min(COMBO_SCALE.length - 1, Math.floor(streak) - 1));
  const freq = COMBO_SCALE[idx];
  scheduleSteps([
    { freq, duration: 0.055, delay: 0, type: 'square', gain: 0.06 },
    { freq: freq * 1.25, duration: 0.1, delay: 0.05, type: 'triangle', gain: 0.07 }
  ]);
}

export function playPetVoice(
  species: SpeciesId,
  tone: 'greet' | 'happy' | 'sad' | 'play',
  enabled: boolean
): void {
  if (!enabled) return;

  if (species === 'dog') {
    const steps: ToneStep[] =
      tone === 'sad'
        ? [{ freq: 260, freqEnd: 170, duration: 0.16, delay: 0, type: 'triangle', gain: 0.09 }]
        : tone === 'play' || tone === 'happy'
          ? [
              { freq: 300, freqEnd: 460, duration: 0.07, delay: 0, type: 'square', gain: 0.06 },
              { freq: 340, freqEnd: 520, duration: 0.08, delay: 0.1, type: 'square', gain: 0.06 }
            ]
          : [{ freq: 280, freqEnd: 440, duration: 0.08, delay: 0, type: 'triangle', gain: 0.09 }];
    scheduleSteps(steps);
    return;
  }

  if (species === 'cat') {
    const steps: ToneStep[] =
      tone === 'sad'
        ? [{ freq: 660, freqEnd: 420, duration: 0.2, delay: 0, type: 'triangle', gain: 0.08 }]
        : [
            { freq: 540, freqEnd: 820, duration: 0.09, delay: 0, type: 'triangle', gain: 0.09 },
            { freq: 820, freqEnd: 610, duration: 0.12, delay: 0.08, type: 'triangle', gain: 0.08 }
          ];
    scheduleSteps(steps);
    return;
  }

  if (species === 'fox') {
    const steps: ToneStep[] =
      tone === 'sad'
        ? [{ freq: 620, freqEnd: 440, duration: 0.14, delay: 0, type: 'triangle', gain: 0.08 }]
        : [
            { freq: 680, freqEnd: 1040, duration: 0.055, delay: 0, type: 'square', gain: 0.06 },
            { freq: 760, freqEnd: 1120, duration: 0.065, delay: 0.08, type: 'square', gain: 0.06 }
          ];
    scheduleSteps(steps);
    return;
  }

  if (species === 'frog') {
    const steps: ToneStep[] =
      tone === 'sad'
        ? [{ freq: 140, freqEnd: 95, duration: 0.18, delay: 0, type: 'sawtooth', filterType: 'lowpass', filterFreq: 480, gain: 0.08 }]
        : [
            { freq: 120, freqEnd: 240, duration: 0.075, delay: 0, type: 'sawtooth', filterType: 'lowpass', filterFreq: 540, gain: 0.08 },
            { freq: 145, freqEnd: 290, duration: 0.09, delay: 0.095, type: 'sawtooth', filterType: 'lowpass', filterFreq: 620, gain: 0.08 }
          ];
    scheduleSteps(steps);
    return;
  }

  // bee
  const steps: ToneStep[] =
    tone === 'sad'
      ? [{ freq: 420, freqEnd: 310, duration: 0.16, delay: 0, type: 'triangle', gain: 0.07 }]
      : [
          { freq: 440, freqEnd: 510, duration: 0.07, delay: 0, type: 'sawtooth', filterType: 'lowpass', filterFreq: 950, gain: 0.05 },
          { freq: 540, freqEnd: 740, duration: 0.09, delay: 0.07, type: 'triangle', gain: 0.08 }
        ];
  scheduleSteps(steps);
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
