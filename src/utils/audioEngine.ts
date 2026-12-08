import type { MusicTrackId } from '../types/invitation';

interface TrackSpec {
  tempoMs: number;
  notes: number[];
  bass: number[];
  waveform: OscillatorType;
  harmonicRatio: number;
}

const TRACKS: Record<MusicTrackId, TrackSpec> = {
  // Soft C major / A minor wedding piano arpeggio
  'piano-senja': {
    tempoMs: 680,
    notes: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46, 493.88, 659.25, 783.99, 987.77, 523.25, 659.25, 783.99, 1046.5],
    bass: [130.81, 130.81, 146.83, 146.83, 110.0, 110.0, 130.81, 130.81],
    waveform: 'triangle',
    harmonicRatio: 2,
  },
  // Gentle Javanese Slendro-inspired chime & saron cadence
  'gamelan-lembut': {
    tempoMs: 820,
    notes: [293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66, 392.0, 440.0, 587.33, 523.25, 440.0, 392.0, 293.66],
    bass: [146.83, 146.83, 196.0, 196.0, 130.81, 130.81, 146.83, 146.83],
    waveform: 'sine',
    harmonicRatio: 2.756,
  },
  // Warm acoustic harp/plucked chord cadence
  'dawai-akustik': {
    tempoMs: 620,
    notes: [392.0, 493.88, 587.33, 739.99, 659.25, 587.33, 493.88, 440.0, 392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 392.0],
    bass: [196.0, 196.0, 164.81, 164.81, 146.83, 146.83, 196.0, 196.0],
    waveform: 'sine',
    harmonicRatio: 2,
  },
  // Sundanese Pelog Degung plucked kecapi melody
  'kecapi-sunda': {
    tempoMs: 560,
    notes: [587.33, 523.25, 440.0, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 587.33, 523.25, 440.0, 392.0, 349.23, 440.0, 523.25],
    bass: [174.61, 174.61, 196.0, 196.0, 146.83, 146.83, 174.61, 174.61],
    waveform: 'triangle',
    harmonicRatio: 2.01,
  },
  // Balinese Rindik bamboo interlocking pentatonic cadence
  'rindik-bali': {
    tempoMs: 440,
    notes: [440.0, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 587.33, 659.25, 880.0, 783.99, 659.25, 587.33, 440.0],
    bass: [220.0, 220.0, 196.0, 196.0, 146.83, 146.83, 220.0, 220.0],
    waveform: 'sine',
    harmonicRatio: 2.98,
  },
  // Minangkabau Talempong warm rhythmic bronze chime cadence
  'talempong-minang': {
    tempoMs: 500,
    notes: [392.0, 440.0, 523.25, 587.33, 659.25, 587.33, 523.25, 440.0, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392.0],
    bass: [196.0, 196.0, 146.83, 146.83, 130.81, 130.81, 196.0, 196.0],
    waveform: 'triangle',
    harmonicRatio: 2.52,
  },
};

export type AudioStateListener = (isPlaying: boolean) => void;

export class WeddingAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private playing = false;
  private pausedByVisibility = false;
  private visibilityListenersBound = false;
  private trackId: MusicTrackId = 'piano-senja';
  private customAudioUrl: string | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private listeners = new Set<AudioStateListener>();
  private contextFactory?: () => AudioContext | null;

  constructor(contextFactory?: () => AudioContext | null) {
    this.contextFactory = contextFactory;
    this.ensureVisibilityListeners();
  }

  public setCustomAudioUrl(url: string | null) {
    const normalized = url && url.trim() ? url.trim() : null;
    if (this.customAudioUrl === normalized) return;
    this.customAudioUrl = normalized;
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
        this.htmlAudio.src = '';
      } catch {
        // ignore cleanup error
      }
      this.htmlAudio = null;
    }
    if (this.playing) {
      this.stop();
      this.start(this.trackId);
    }
  }

  private ensureVisibilityListeners() {
    if (this.visibilityListenersBound) return;
    if (typeof document === 'undefined') return;
    try {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      if (typeof window !== 'undefined') {
        window.addEventListener('pagehide', this.handlePageHide);
      }
      this.visibilityListenersBound = true;
    } catch {
      // Safely ignore if event binding is restricted
    }
  }

  private handleVisibilityChange = () => {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      this.pauseForVisibility();
    } else {
      this.resumeFromVisibility();
    }
  };

  private handlePageHide = () => {
    this.pauseForVisibility();
  };

  private notifyListeners() {
    for (const listener of this.listeners) {
      try {
        listener(this.playing);
      } catch {
        // Isolate subscriber errors so audio playback state remains consistent
      }
    }
  }

  private clearScheduler() {
    if (this.timerId !== null) {
      globalThis.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private startScheduler() {
    this.clearScheduler();
    const spec = TRACKS[this.trackId] || TRACKS['piano-senja'];

    const tick = () => {
      if (!this.playing) return;
      const note = spec.notes[this.step % spec.notes.length];
      const bass =
        this.step % 2 === 0
          ? spec.bass[Math.floor(this.step / 2) % spec.bass.length]
          : null;
      this.scheduleNote(note, bass, spec);
      this.step += 1;
    };

    tick();
    this.timerId = globalThis.setInterval(tick, spec.tempoMs);
  }

  private pauseForVisibility() {
    if (!this.playing) return;
    this.pausedByVisibility = true;
    this.playing = false;
    this.clearScheduler();

    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
      } catch {
        // Ignore pause error
      }
    }

    if (this.ctx) {
      try {
        const suspendResult = this.ctx.suspend();
        if (suspendResult && typeof suspendResult.catch === 'function') {
          suspendResult.catch(() => {});
        }
      } catch {
        // Ignore suspend failures on restricted mobile browsers
      }
    }

    this.notifyListeners();
  }

  private resumeFromVisibility() {
    if (!this.pausedByVisibility) return;
    this.pausedByVisibility = false;

    if (this.customAudioUrl && this.htmlAudio) {
      try {
        const playRes = this.htmlAudio.play();
        if (playRes && typeof playRes.catch === 'function') {
          playRes.catch(() => this.stop());
        }
        this.playing = true;
        this.notifyListeners();
        return;
      } catch {
        this.stop();
        return;
      }
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      this.notifyListeners();
      return;
    }

    try {
      const resumeResult = ctx.resume();
      if (resumeResult && typeof resumeResult.catch === 'function') {
        resumeResult.catch(() => {
          this.stop();
        });
      }
    } catch {
      this.stop();
      return;
    }

    this.playing = true;
    this.startScheduler();
    this.notifyListeners();
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;

    try {
      let created: AudioContext | null = null;
      if (this.contextFactory) {
        created = this.contextFactory();
      } else {
        if (typeof window === 'undefined') return null;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        created = new AudioCtx();
      }

      if (!created) return null;

      const masterGain = created.createGain();
      masterGain.gain.setValueAtTime(0.16, created.currentTime);
      masterGain.connect(created.destination);

      this.ctx = created;
      this.masterGain = masterGain;
      return this.ctx;
    } catch {
      this.ctx = null;
      this.masterGain = null;
      return null;
    }
  }

  private scheduleNote(freq: number, bassFreq: number | null, spec: TrackSpec) {
    if (!this.ctx || !this.masterGain || !this.playing) return;

    try {
      const now = this.ctx.currentTime;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.connect(this.masterGain);

      // Main voice
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = spec.waveform;
      osc.frequency.setValueAtTime(freq, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.24, now + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);

      osc.connect(env);
      env.connect(filter);
      osc.start(now);
      osc.stop(now + 1.5);

      // Soft shimmer overtone
      const overtone = this.ctx.createOscillator();
      const overEnv = this.ctx.createGain();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * spec.harmonicRatio, now);
      overEnv.gain.setValueAtTime(0.0001, now);
      overEnv.gain.linearRampToValueAtTime(0.045, now + 0.03);
      overEnv.gain.exponentialRampToValueAtTime(0.0006, now + 0.75);

      overtone.connect(overEnv);
      overEnv.connect(filter);
      overtone.start(now);
      overtone.stop(now + 0.8);

      // Warm bass pad every 2 steps
      if (bassFreq) {
        const bassOsc = this.ctx.createOscillator();
        const bassEnv = this.ctx.createGain();
        bassOsc.type = 'sine';
        bassOsc.frequency.setValueAtTime(bassFreq, now);
        bassEnv.gain.setValueAtTime(0.0001, now);
        bassEnv.gain.linearRampToValueAtTime(0.16, now + 0.14);
        bassEnv.gain.exponentialRampToValueAtTime(0.0008, now + 1.9);

        bassOsc.connect(bassEnv);
        bassEnv.connect(filter);
        bassOsc.start(now);
        bassOsc.stop(now + 1.95);
      }
    } catch {
      // Safely ignore Web Audio scheduling errors on restricted browsers
    }
  }

  public subscribe(listener: AudioStateListener): () => void {
    this.ensureVisibilityListeners();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Starts either a custom uploaded MP3 or the synthesized regional melody
   * synchronously inside a user click gesture.
   */
  public start(trackId: MusicTrackId = this.trackId, customAudioUrl?: string | null): boolean {
    this.ensureVisibilityListeners();
    if (customAudioUrl !== undefined) {
      this.customAudioUrl = customAudioUrl && customAudioUrl.trim() ? customAudioUrl.trim() : null;
    }

    this.trackId = trackId;
    this.pausedByVisibility = false;

    if (this.customAudioUrl && typeof Audio !== 'undefined') {
      try {
        this.clearScheduler();
        if (!this.htmlAudio || this.htmlAudio.src !== this.customAudioUrl) {
          if (this.htmlAudio) {
            this.htmlAudio.pause();
          }
          this.htmlAudio = new Audio(this.customAudioUrl);
          this.htmlAudio.loop = true;
          this.htmlAudio.volume = 0.55;
        }
        const playResult = this.htmlAudio.play();
        if (playResult && typeof playResult.catch === 'function') {
          playResult.catch(() => {
            // Fall back silently if custom file blocked
            this.stop();
          });
        }
        this.playing = true;
        this.notifyListeners();
        return true;
      } catch {
        // Fall through to Web Audio synthesis if HTMLAudio fails
      }
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      this.pausedByVisibility = false;
      if (this.playing) {
        this.playing = false;
        this.clearScheduler();
        this.notifyListeners();
      }
      return false;
    }

    try {
      if (ctx.state === 'suspended') {
        const resumePromise = ctx.resume();
        if (resumePromise && typeof resumePromise.catch === 'function') {
          resumePromise.catch(() => {
            this.stop();
          });
        }
      }
    } catch {
      this.stop();
      return false;
    }

    this.playing = true;
    this.startScheduler();
    this.notifyListeners();
    return true;
  }

  public stop() {
    this.pausedByVisibility = false;
    this.playing = false;
    this.clearScheduler();
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
      } catch {
        // Ignore HTMLAudio pause errors
      }
    }
    if (this.ctx && this.ctx.state === 'running') {
      try {
        const suspendPromise = this.ctx.suspend();
        if (suspendPromise && typeof suspendPromise.catch === 'function') {
          suspendPromise.catch(() => {});
        }
      } catch {
        // Ignore suspend errors
      }
    }
    this.notifyListeners();
  }

  public toggle(trackId?: MusicTrackId): boolean {
    if (this.playing) {
      this.stop();
      return false;
    }
    return this.start(trackId || this.trackId);
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  /**
   * Detaches visibility/pagehide listeners (useful for clean test teardown).
   */
  public dispose() {
    this.stop();
    if (this.visibilityListenersBound && typeof document !== 'undefined') {
      try {
        document.removeEventListener('visibilitychange', this.handleVisibilityChange);
        if (typeof window !== 'undefined') {
          window.removeEventListener('pagehide', this.handlePageHide);
        }
      } catch {
        // Ignore cleanup errors
      }
      this.visibilityListenersBound = false;
    }
    this.listeners.clear();
  }
}

export const weddingAudio = new WeddingAudioEngine();
