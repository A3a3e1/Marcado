const MUTE_STORAGE_KEY = 'marcade_muted';

type MusicTimbre = 'marimba' | 'kalimba' | 'bell';

interface MusicTrack {
  stepMs: number;
  timbre: MusicTimbre;
  beatsPerBar: number;
  melody: number[];
  bass: number[];
  chords: number[][];
}

// Note frequencies (Hz)
const N = {
  _: 0,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  Bb5: 932.33,
  B5: 987.77,
  C6: 1046.5
} as const;

const TRACKS: MusicTrack[] = [
  // 1. Sunny Kitchen (C Major, 4/4 marimba)
  {
    stepMs: 235,
    timbre: 'marimba',
    beatsPerBar: 4,
    melody: [
      N.E5, N.G5, N.C6, N.G5,
      N.D5, N.G5, N.B5, N._,
      N.E5, N.A5, N.C6, N.A5,
      N.F5, N.A5, N.G5, N._,
      N.A5, N.G5, N.F5, N.E5,
      N.G5, N.E5, N.C5, N._,
      N.D5, N.F5, N.A5, N.F5,
      N.G5, N.E5, N.C5, N._
    ],
    bass: [N.C3, N.G3, N.A3, N.F3, N.F3, N.C3, N.D3, N.G3],
    chords: [
      [N.C4, N.E4, N.G4],
      [N.G3, N.B3, N.D4],
      [N.A3, N.C4, N.E4],
      [N.F3, N.A3, N.C4],
      [N.F3, N.A3, N.C4],
      [N.C4, N.E4, N.G4],
      [N.D4, N.F4, N.A4],
      [N.G3, N.B3, N.D4]
    ]
  },
  // 2. Happy Bistro (F Major, cozy 3/4 waltz kalimba)
  {
    stepMs: 260,
    timbre: 'kalimba',
    beatsPerBar: 3,
    melody: [
      N.C5, N.F5, N.A5,
      N.G5, N.E5, N.C5,
      N.D5, N.F5, N.A5,
      N.Bb5, N.A5, N.G5,
      N.F5, N.A5, N.C6,
      N.G5, N.E5, N.C5,
      N.D5, N.G5, N.E5,
      N.F5, N._, N._
    ],
    bass: [N.F3, N.C3, N.D3, N.Bb3, N.F3, N.C3, N.G3, N.F3],
    chords: [
      [N.F4, N.A4, N.C5],
      [N.C4, N.E4, N.G4],
      [N.D4, N.F4, N.A4],
      [N.Bb3, N.D4, N.F4],
      [N.F4, N.A4, N.C5],
      [N.C4, N.E4, N.G4],
      [N.G3, N.Bb3, N.D4],
      [N.F4, N.A4, N.C5]
    ]
  },
  // 3. Playful Picnic (G Major, bouncy marimba)
  {
    stepMs: 225,
    timbre: 'marimba',
    beatsPerBar: 4,
    melody: [
      N.G5, N.B5, N.D5, N.B5,
      N.A5, N.Fs5, N.D5, N._,
      N.E5, N.G5, N.B5, N.G5,
      N.C5, N.E5, N.G5, N._,
      N.D5, N.G5, N.B5, N.G5,
      N.A5, N.Fs5, N.D5, N.Fs5,
      N.E5, N.G5, N.A5, N.Fs5,
      N.G5, N._, N.D5, N._
    ],
    bass: [N.G3, N.D3, N.E3, N.C3, N.G3, N.D3, N.C3, N.G3],
    chords: [
      [N.G3, N.B3, N.D4],
      [N.D4, N.Fs4, N.A4],
      [N.E4, N.G4, N.B4],
      [N.C4, N.E4, N.G4],
      [N.G3, N.B3, N.D4],
      [N.D4, N.Fs4, N.A4],
      [N.C4, N.E4, N.G4],
      [N.G3, N.B3, N.D4]
    ]
  },
  // 4. Sweet Bakery (C Major, music-box bell)
  {
    stepMs: 250,
    timbre: 'bell',
    beatsPerBar: 4,
    melody: [
      N.C5, N.E5, N.G5, N.E5,
      N.B4, N.E5, N.G5, N._,
      N.A4, N.C5, N.F5, N.C5,
      N.B4, N.D5, N.G5, N._,
      N.C5, N.E5, N.A5, N.E5,
      N.A5, N.F5, N.C5, N._,
      N.D5, N.F5, N.G5, N.B5,
      N.C6, N._, N.G5, N._
    ],
    bass: [N.C3, N.E3, N.F3, N.G3, N.A3, N.F3, N.D3, N.C3],
    chords: [
      [N.C4, N.E4, N.G4],
      [N.E3, N.G3, N.B3],
      [N.F3, N.A3, N.C4],
      [N.G3, N.B3, N.D4],
      [N.A3, N.C4, N.E4],
      [N.F3, N.A3, N.C4],
      [N.D4, N.F4, N.A4],
      [N.C4, N.E4, N.G4]
    ]
  }
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastSpreadTime = 0;
  private lastSquishTime = 0;
  private lastSprayTime = 0;
  private muted = false;
  private musicTimer: number | null = null;
  private trackIndex = 0;
  private musicStep = 0;
  private passCount = 0;
  private restCountdown = 0;
  private unlocked = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      this.muted = false;
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopMusic();
          if (this.ctx && this.ctx.state === 'running') {
            void this.ctx.suspend();
          }
        } else if (this.unlocked && !this.muted) {
          if (this.ctx && this.ctx.state === 'suspended') {
            void this.ctx.resume();
          }
          this.startMusic();
        }
      });
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
    if (muted) {
      this.stopMusic();
    } else if (this.unlocked) {
      this.unlock();
      this.startMusic();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    this.unlocked = true;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.7;
      this.musicGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended' && !document.hidden) {
      void this.ctx.resume();
    }
    if (!this.muted) {
      this.startMusic();
    }
  }

  public nextTrack(): void {
    this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
    this.musicStep = 0;
    this.passCount = 0;
    this.restCountdown = 0;
    if (!this.muted && this.unlocked && this.musicTimer !== null) {
      this.stopMusic();
      this.startMusic();
    }
  }

  public startMusic(): void {
    if (this.muted || this.musicTimer !== null || !this.ctx || document.hidden) return;
    const track = TRACKS[this.trackIndex];
    this.musicTimer = window.setInterval(() => {
      this.tickMusic();
    }, track.stepMs);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private tickMusic(): void {
    if (this.muted || !this.ctx || !this.musicGain || this.ctx.state !== 'running' || document.hidden) {
      return;
    }

    if (this.restCountdown > 0) {
      this.restCountdown--;
      if (this.restCountdown === 0) {
        this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
        this.musicStep = 0;
        this.passCount = 0;
        this.stopMusic();
        this.startMusic();
      }
      return;
    }

    const track = TRACKS[this.trackIndex];
    const step = this.musicStep;
    const barIdx = Math.floor(step / track.beatsPerBar) % track.bass.length;
    const beatInBar = step % track.beatsPerBar;

    // Lead melody voice
    const leadFreq = track.melody[step];
    if (leadFreq > 0) {
      this.playLeadVoice(this.ctx, this.musicGain, leadFreq, track.stepMs / 1000, track.timbre);
      // Gentle upper-octave sparkle on pass 2 downbeats
      if (this.passCount === 1 && beatInBar === 0) {
        this.playLeadVoice(this.ctx, this.musicGain, leadFreq * 2, 0.22, 'bell', 0.014);
      }
    }

    // Warm bass note on bar downbeat
    if (beatInBar === 0) {
      const bassFreq = track.bass[barIdx];
      if (bassFreq > 0) {
        this.playBassVoice(this.ctx, this.musicGain, bassFreq, (track.stepMs * track.beatsPerBar) / 1000);
      }
    }

    // Soft strummed ukulele-like chord on offbeats
    if (beatInBar === 1 || (track.beatsPerBar === 3 && beatInBar === 2)) {
      const chord = track.chords[barIdx];
      if (chord) {
        this.playChordPluck(this.ctx, this.musicGain, chord, 0.013);
      }
    }

    // Light playful shaker on alternating steps
    if (step % 2 === 1) {
      this.playShaker(this.ctx, this.musicGain, 0.01);
    }

    this.musicStep++;
    if (this.musicStep >= track.melody.length) {
      this.musicStep = 0;
      this.passCount++;
      if (this.passCount >= 2) {
        this.restCountdown = 2;
      }
    }
  }

  private playLeadVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    duration: number,
    timbre: MusicTimbre,
    volume = 0.036
  ): void {
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(timbre === 'bell' ? 3800 : 2400, now);

    const osc1 = ctx.createOscillator();
    osc1.type = timbre === 'bell' ? 'sine' : 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(timbre === 'kalimba' ? freq * 2 : freq * 3, now);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const decay = Math.min(0.45, duration * 1.45);

    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(volume, now + 0.014);
    g1.gain.exponentialRampToValueAtTime(0.001, now + decay);

    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(volume * (timbre === 'bell' ? 0.35 : 0.2), now + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.001, now + decay * 0.45);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(filter);
    g2.connect(filter);
    filter.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + decay + 0.02);
    osc2.stop(now + decay * 0.5 + 0.02);
  }

  private playBassVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    duration: number
  ): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);

    const len = Math.min(0.7, duration * 0.85);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + len);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + len + 0.02);
  }

  private playChordPluck(
    ctx: AudioContext,
    dest: AudioNode,
    freqs: number[],
    volume: number
  ): void {
    const now = ctx.currentTime;
    freqs.forEach((f, idx) => {
      const start = now + idx * 0.012;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  private playShaker(ctx: AudioContext, dest: AudioNode, volume: number): void {
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5200, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.055);
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') {
      return this.ctx;
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public playPop(pitch = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(340 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(640 * pitch, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(420 * pitch, now + 0.11);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playSquish(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const nowMs = performance.now();
    if (nowMs - this.lastSquishTime < 140) return;
    this.lastSquishTime = nowMs;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playSpread(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const nowMs = performance.now();
    if (nowMs - this.lastSpreadTime < 120) return;
    this.lastSpreadTime = nowMs;

    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900 + Math.random() * 250, now);
    filter.Q.setValueAtTime(1.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);
    source.stop(now + 0.11);
  }

  public playChop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Crisp wood thud + slice transient
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.075);

    oscGain.gain.setValueAtTime(0.28, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1800, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.06);
  }

  public playSizzle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2800, now);
    filter.Q.setValueAtTime(0.9, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.45);
  }

  public playDing(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freqs = [1046.5, 1567.98];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[i], now + i * 0.06);

      gain.gain.setValueAtTime(0.001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.24 / (i + 1), now + i * 0.06 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.7);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.72);
    }
  }

  public playCrunch(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.045;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400 + i * 350, t);
      filter.Q.setValueAtTime(1.5, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.07);
    }
  }

  public playFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  public playSplash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.setValueAtTime(1.2, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.2);
  }

  public playBubble(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 260 + Math.random() * 180;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.1, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playFlip(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.26);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playBlow(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.35);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.38);
  }

  public playSlurp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.2);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.17, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playHonk(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.17;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(i === 0 ? 392 : 440, start);
      osc2.frequency.setValueAtTime(i === 0 ? 493.88 : 554.37, start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + 0.15);
      osc2.stop(start + 0.15);
    }
  }

  public playSpray(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const nowMs = performance.now();
    if (nowMs - this.lastSprayTime < 110) return;
    this.lastSprayTime = nowMs;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200 + Math.random() * 500, now);
    filter.Q.setValueAtTime(1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.12);
  }

  public playXylophoneNote(freq: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    overGain.gain.setValueAtTime(0.001, now);
    overGain.gain.linearRampToValueAtTime(0.11, now + 0.006);
    overGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.68);
    overtone.stop(now + 0.22);
  }

  public playDrum(
    kind: 'kick' | 'bongo' | 'cymbal' | 'tambourine' | 'triangle'
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.42, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
      return;
    }

    if (kind === 'bongo') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.14);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    if (kind === 'tambourine') {
      // Wood frame tap
      const tap = ctx.createOscillator();
      const tapGain = ctx.createGain();
      tap.type = 'triangle';
      tap.frequency.setValueAtTime(260, now);
      tap.frequency.exponentialRampToValueAtTime(140, now + 0.06);
      tapGain.gain.setValueAtTime(0.18, now);
      tapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      tap.connect(tapGain);
      tapGain.connect(ctx.destination);
      tap.start(now);
      tap.stop(now + 0.08);

      // Dual-burst metallic jingle
      for (const offset of [0, 0.065]) {
        const jingle = ctx.createBufferSource();
        jingle.buffer = this.getNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(5500, now + offset);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.22, now + offset + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);

        jingle.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        jingle.start(now + offset);
        jingle.stop(now + offset + 0.16);
      }
      return;
    }

    if (kind === 'triangle') {
      const partials = [
        { f: 2400, amp: 0.2, dec: 0.9 },
        { f: 4180, amp: 0.1, dec: 0.68 },
        { f: 6250, amp: 0.055, dec: 0.48 }
      ];
      for (const p of partials) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.f, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(p.amp, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, now + p.dec);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + p.dec + 0.02);
      }
      return;
    }

    // Cymbal splash
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(3200, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.26, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.5);
  }

  public playMelodicNote(
    instrument: 'xylophone' | 'piano' | 'guitar' | 'trumpet',
    freq: number
  ): void {
    if (instrument === 'xylophone') {
      this.playXylophoneNote(freq);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (instrument === 'piano') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, now);
      master.gain.linearRampToValueAtTime(0.32, now + 0.008);
      master.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      filter.connect(master);
      master.connect(ctx.destination);

      const specs: [OscillatorType, number, number][] = [
        ['triangle', 1, 0.7],
        ['sine', 2, 0.22],
        ['sine', 3, 0.08]
      ];
      for (const [type, mult, weight] of specs) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * mult, now);
        g.gain.setValueAtTime(weight, now);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 0.88);
      }
      return;
    }

    if (instrument === 'guitar') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, now);
      filter.frequency.exponentialRampToValueAtTime(650, now + 0.45);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, now);
      master.gain.linearRampToValueAtTime(0.28, now + 0.007);
      master.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      filter.connect(master);
      master.connect(ctx.destination);

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 1.003, now);
      osc1.connect(filter);
      osc2.connect(filter);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.68);
      osc2.stop(now + 0.68);
      return;
    }

    // Trumpet: brass horn with filter swell and gentle vibrato
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.5, now);
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.linearRampToValueAtTime(1900, now + 0.045);
    filter.frequency.exponentialRampToValueAtTime(1250, now + 0.44);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.04);
    gain.gain.setValueAtTime(0.22, now + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(6, now);
    lfoGain.gain.setValueAtTime(4.5, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.5);
    lfo.stop(now + 0.5);
  }

  public playChirp(pitch = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const base = 520 * pitch;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base * 1.18, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }
}

export const audio = new SoundEngine();
