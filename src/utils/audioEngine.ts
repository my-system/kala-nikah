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
};

class WeddingAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private playing = false;
  private trackId: MusicTrackId = 'piano-senja';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.16, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private scheduleNote(freq: number, bassFreq: number | null, spec: TrackSpec) {
    if (!this.ctx || !this.masterGain || !this.playing) return;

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
  }

  /**
   * Starts the synthesized ambient melody synchronously inside a user click gesture.
   */
  public start(trackId: MusicTrackId = this.trackId): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.trackId = trackId;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }

    this.playing = true;
    const spec = TRACKS[this.trackId] || TRACKS['piano-senja'];

    const tick = () => {
      if (!this.playing) return;
      const note = spec.notes[this.step % spec.notes.length];
      const bass = this.step % 2 === 0 ? spec.bass[Math.floor(this.step / 2) % spec.bass.length] : null;
      this.scheduleNote(note, bass, spec);
      this.step += 1;
    };

    tick();
    this.timerId = window.setInterval(tick, spec.tempoMs);
    return true;
  }

  public stop() {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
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
}

export const weddingAudio = new WeddingAudioEngine();
