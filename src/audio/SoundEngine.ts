import { GameSettings, ItemRarity, WeaponId } from '../types/game';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private masterVol = 0.75;
  private musicVol = 0.45;
  private sfxVol = 0.85;
  private musicEnabled = true;

  private musicTimer: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private isPlayingMusic = false;

  // Bouncy 16-step toy-synth melody (C major pentatonic / mixolydian feel)
  private readonly leadNotes = [
    523.25, 0, 659.25, 783.99, 659.25, 0, 880.0, 783.99,
    587.33, 0, 698.46, 880.0, 783.99, 659.25, 587.33, 523.25,
    523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 0,
    587.33, 698.46, 783.99, 659.25, 587.33, 0, 493.88, 523.25,
  ];
  private readonly bassNotes = [
    130.81, 130.81, 196.0, 130.81, 164.81, 164.81, 196.0, 164.81,
    146.83, 146.83, 220.0, 146.83, 196.0, 196.0, 146.83, 196.0,
    130.81, 130.81, 196.0, 130.81, 174.61, 174.61, 220.0, 174.61,
    146.83, 146.83, 196.0, 196.0, 130.81, 130.81, 196.0, 130.81,
  ];

  public init(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Pre-allocate reusable 1.0s white noise buffer for blast/mechanical audio
      const sampleCount = Math.floor(this.ctx.sampleRate * 1.0);
      const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      this.applyGains();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public updateSettings(settings: GameSettings): void {
    this.masterVol = settings.masterVolume;
    this.musicVol = settings.musicVolume;
    this.sfxVol = settings.sfxVolume;
    this.musicEnabled = settings.musicEnabled;
    this.applyGains();

    if (!this.musicEnabled && this.isPlayingMusic) {
      this.stopMusic();
    } else if (this.musicEnabled && this.ctx && !this.isPlayingMusic) {
      this.startMusic();
    }
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.masterVol, now, 0.02);
    this.musicGain.gain.setTargetAtTime(
      this.musicEnabled ? this.musicVol * 0.45 : 0,
      now,
      0.03,
    );
    this.sfxGain.gain.setTargetAtTime(this.sfxVol, now, 0.02);
  }

  public startMusic(): void {
    this.init();
    if (!this.ctx || !this.musicEnabled || this.isPlayingMusic) return;

    this.isPlayingMusic = true;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 45);
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleMusic(): void {
    if (!this.ctx || !this.musicGain || !this.musicEnabled) return;
    if (this.ctx.state === 'suspended') return;

    const secondsPerStep = 60 / 132 / 2; // Eighth notes at 132 BPM
    while (this.nextNoteTime < this.ctx.currentTime + 0.16) {
      const idx = this.stepIndex % this.leadNotes.length;
      const leadFreq = this.leadNotes[idx];
      const bassFreq = this.bassNotes[idx];

      if (leadFreq > 0) {
        this.triggerMusicNote(
          leadFreq,
          this.nextNoteTime,
          secondsPerStep * 0.72,
          'square',
          0.11,
        );
      }

      this.triggerMusicNote(
        bassFreq,
        this.nextNoteTime,
        secondsPerStep * 0.85,
        'triangle',
        0.18,
      );

      if (idx % 2 === 1) {
        this.triggerSoftHat(this.nextNoteTime, 0.045);
      }

      this.nextNoteTime += secondsPerStep;
      this.stepIndex++;
    }
  }

  private triggerMusicNote(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private triggerSoftHat(startTime: number, peakGain: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(3400, startTime);
    osc.frequency.exponentialRampToValueAtTime(1200, startTime + 0.03);

    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.035);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + 0.04);
  }

  private triggerNoiseBurst(
    startTime: number,
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    peakGain: number,
  ): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        startTime + duration,
      );
    }

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(startTime);
    src.stop(startTime + duration + 0.015);
  }

  public playWeaponShot(
    weaponId: WeaponId,
    isPlayer: boolean,
    distanceFactor = 1,
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const atten = Math.max(0.05, Math.min(1, distanceFactor));
    const baseVol = atten * (isPlayer ? 0.3 : 0.14);
    if (baseVol <= 0.01) return;

    const now = this.ctx.currentTime;

    if (weaponId === 'shotgun') {
      // Heavy chest thump + wide gritty blast + delayed pump "chk-chk"
      const punch = this.ctx.createOscillator();
      const punchGain = this.ctx.createGain();
      punch.type = 'triangle';
      punch.frequency.setValueAtTime(195, now);
      punch.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      punchGain.gain.setValueAtTime(baseVol * 1.15, now);
      punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      punch.connect(punchGain);
      punchGain.connect(this.sfxGain);
      punch.start(now);
      punch.stop(now + 0.17);

      this.triggerNoiseBurst(now, 0.16, 'lowpass', 2400, 320, 1.2, baseVol * 1.1);

      if (isPlayer) {
        // Two-stroke pump-action rack clack (140ms & 215ms)
        this.triggerNoiseBurst(now + 0.14, 0.045, 'bandpass', 1800, 2400, 3.5, 0.16);
        this.triggerNoiseBurst(now + 0.215, 0.05, 'bandpass', 2400, 1500, 3.2, 0.19);
      }
      return;
    }

    if (weaponId === 'railgun') {
      // High-voltage capacitor crack + supersonic downward chirp + sub tail
      const zap = this.ctx.createOscillator();
      const zapGain = this.ctx.createGain();
      zap.type = 'sawtooth';
      zap.frequency.setValueAtTime(2400, now);
      zap.frequency.exponentialRampToValueAtTime(180, now + 0.24);

      const res = this.ctx.createBiquadFilter();
      res.type = 'bandpass';
      res.Q.setValueAtTime(4.0, now);
      res.frequency.setValueAtTime(2600, now);
      res.frequency.exponentialRampToValueAtTime(340, now + 0.24);

      zapGain.gain.setValueAtTime(baseVol * 0.95, now);
      zapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      zap.connect(res);
      res.connect(zapGain);
      zapGain.connect(this.sfxGain);
      zap.start(now);
      zap.stop(now + 0.27);

      // Sharp crackle transient
      this.triggerNoiseBurst(now, 0.09, 'highpass', 3200, 1200, 1.0, baseVol * 0.9);

      if (isPlayer) {
        const sub = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(140, now);
        sub.frequency.exponentialRampToValueAtTime(48, now + 0.22);
        subGain.gain.setValueAtTime(0.24, now);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        sub.connect(subGain);
        subGain.connect(this.sfxGain);
        sub.start(now);
        sub.stop(now + 0.25);
      }
      return;
    }

    if (weaponId === 'launcher') {
      // Deep hollow mortar *thump* + pneumatic air puff
      const thump = this.ctx.createOscillator();
      const thumpGain = this.ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(210, now);
      thump.frequency.exponentialRampToValueAtTime(52, now + 0.2);
      thumpGain.gain.setValueAtTime(baseVol * 1.25, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      thump.connect(thumpGain);
      thumpGain.connect(this.sfxGain);
      thump.start(now);
      thump.stop(now + 0.23);

      this.triggerNoiseBurst(now, 0.14, 'bandpass', 620, 220, 1.8, baseVol * 0.85);

      if (isPlayer) {
        // Drum chamber index click
        this.triggerNoiseBurst(now + 0.18, 0.04, 'bandpass', 1400, 1900, 4.0, 0.12);
      }
      return;
    }

    if (weaponId === 'smg') {
      // Crisp suppressed PDW chirp + rapid mechanical bolt tap
      const chirp = this.ctx.createOscillator();
      const chirpGain = this.ctx.createGain();
      chirp.type = 'triangle';
      chirp.frequency.setValueAtTime(1180, now);
      chirp.frequency.exponentialRampToValueAtTime(320, now + 0.055);
      chirpGain.gain.setValueAtTime(baseVol * 0.72, now);
      chirpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      chirp.connect(chirpGain);
      chirpGain.connect(this.sfxGain);
      chirp.start(now);
      chirp.stop(now + 0.065);

      this.triggerNoiseBurst(now, 0.045, 'highpass', 2200, 1100, 1.4, baseVol * 0.65);
      return;
    }

    if (weaponId === 'gatling') {
      // Punchy rapid rotary bark + brief motor whine
      const bark = this.ctx.createOscillator();
      const barkGain = this.ctx.createGain();
      bark.type = 'sawtooth';
      bark.frequency.setValueAtTime(560, now);
      bark.frequency.exponentialRampToValueAtTime(145, now + 0.055);
      barkGain.gain.setValueAtTime(baseVol * 0.78, now);
      barkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      bark.connect(barkGain);
      barkGain.connect(this.sfxGain);
      bark.start(now);
      bark.stop(now + 0.065);

      this.triggerNoiseBurst(now, 0.05, 'bandpass', 1500, 750, 1.6, baseVol * 0.6);
      return;
    }

    // Pulse Carbine (default): dual-layer tactical plasma crack + crisp bolt snap
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isPlayer ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isPlayer ? 860 : 660, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.1);
    gain.gain.setValueAtTime(baseVol * 0.85, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);

    this.triggerNoiseBurst(now, 0.06, 'bandpass', 2400, 900, 1.5, baseVol * 0.55);

    if (isPlayer) {
      const punch = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      punch.type = 'sine';
      punch.frequency.setValueAtTime(240, now);
      punch.frequency.exponentialRampToValueAtTime(68, now + 0.055);
      pGain.gain.setValueAtTime(0.18, now);
      pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      punch.connect(pGain);
      pGain.connect(this.sfxGain);
      punch.start(now);
      punch.stop(now + 0.065);
    }
  }

  public playWeaponExplosion(distanceFactor = 1): void {
    if (!this.ctx || !this.sfxGain) return;
    const atten = Math.max(0.08, Math.min(1, distanceFactor));
    const now = this.ctx.currentTime;

    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(135, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    boomGain.gain.setValueAtTime(0.32 * atten, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    boom.connect(boomGain);
    boomGain.connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + 0.31);

    this.triggerNoiseBurst(now, 0.26, 'lowpass', 1400, 180, 0.9, 0.28 * atten);
  }

  public playCrouch(crouching: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(crouching ? 240 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(crouching ? 110 : 250, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);

    this.triggerNoiseBurst(
      now,
      0.06,
      'bandpass',
      crouching ? 900 : 1200,
      crouching ? 500 : 1600,
      2.0,
      0.065,
    );
  }

  public playWeaponEquip(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.triggerNoiseBurst(now, 0.045, 'bandpass', 1600, 2600, 3.0, 0.14);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now + 0.025);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.075);
    gain.gain.setValueAtTime(0.11, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now + 0.025);
    osc.stop(now + 0.09);
  }

  public playGachaTick(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playGachaReveal(rarity: ItemRarity): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const chord =
      rarity === 'mythic'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : rarity === 'legendary'
          ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
          : rarity === 'epic'
            ? [493.88, 659.25, 783.99, 987.77]
            : rarity === 'rare'
              ? [440, 554.37, 659.25]
              : [392, 523.25];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playHitmarker(isKill: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isKill ? 1480 : 1120, now);
    osc.frequency.exponentialRampToValueAtTime(isKill ? 1960 : 760, now + 0.06);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.075);

    if (isKill) {
      [1046.5, 1318.5].forEach((freq, i) => {
        if (!this.ctx || !this.sfxGain) return;
        const cOsc = this.ctx.createOscillator();
        const cGain = this.ctx.createGain();
        const t = now + i * 0.065;
        cOsc.type = 'triangle';
        cOsc.frequency.setValueAtTime(freq, t);
        cGain.gain.setValueAtTime(0.22, t);
        cGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        cOsc.connect(cGain);
        cGain.connect(this.sfxGain);
        cOsc.start(t);
        cOsc.stop(t + 0.17);
      });
    }
  }

  public playReload(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const click = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(320, now);
    click.frequency.exponentialRampToValueAtTime(180, now + 0.06);
    cGain.gain.setValueAtTime(0.16, now);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    click.connect(cGain);
    cGain.connect(this.sfxGain);
    click.start(now);
    click.stop(now + 0.075);

    const charge = this.ctx.createOscillator();
    const chGain = this.ctx.createGain();
    charge.type = 'sine';
    charge.frequency.setValueAtTime(280, now + 0.45);
    charge.frequency.exponentialRampToValueAtTime(880, now + 0.92);
    chGain.gain.setValueAtTime(0.001, now + 0.45);
    chGain.gain.linearRampToValueAtTime(0.18, now + 0.72);
    chGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.96);
    charge.connect(chGain);
    chGain.connect(this.sfxGain);
    charge.start(now + 0.45);
    charge.stop(now + 0.98);
  }

  public playJump(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.12);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playDamage(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playRespawn(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [392, 523.25, 659.25].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.07;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playMatchEnd(victory: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = victory ? [523.25, 659.25, 783.99, 1046.5] : [440, 392, 349.23, 293.66];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.11;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playUiClick(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.04);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playEmote(category: 'callout' | 'cheer' | 'taunt'): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes =
      category === 'callout'
        ? [587.33, 880]
        : category === 'cheer'
          ? [523.25, 659.25, 783.99]
          : [440, 392, 523.25];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.065;
      osc.type = category === 'taunt' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(category === 'taunt' ? 0.14 : 0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.14);
    });
  }

  public playScopeToggle(scoped: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(scoped ? 520 : 680, now);
    osc.frequency.exponentialRampToValueAtTime(scoped ? 840 : 410, now + 0.065);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
