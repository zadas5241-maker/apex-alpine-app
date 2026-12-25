export class RacingAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private beatStep = 0;
  private unlocked = false;
  private musicEnabled = true;
  private sfxEnabled = true;
  private engineActive = false;

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.musicEnabled && this.musicTimer === null) {
        this.startMusicLoop();
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      this.ctx = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      // Gentle master limiter/compressor so music + engine + SFX stay punchy without clipping
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.14;
      compressor.connect(ctx.destination);

      const master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(compressor);
      this.masterGain = master;

      const engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;
      engineGain.connect(master);
      this.engineGain = engineGain;

      const musicGain = ctx.createGain();
      musicGain.gain.value = this.musicEnabled ? 0.58 : 0.0;
      musicGain.connect(master);
      this.musicGain = musicGain;

      const sfxGain = ctx.createGain();
      sfxGain.gain.value = this.sfxEnabled ? 0.55 : 0.0;
      sfxGain.connect(master);
      this.sfxGain = sfxGain;

      // Pre-build reusable white noise buffer for snare, hi-hat, near-miss, and crash
      const nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
      const nd = nb.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.noiseBuffer = nb;

      // Silent 1-sample unlock ping for mobile WebViews / Safari
      const wake = ctx.createBufferSource();
      wake.buffer = ctx.createBuffer(1, 1, 22050);
      wake.connect(ctx.destination);
      wake.start(0);

      // Multi-harmonic sports car engine
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 3.0;
      filter.connect(engineGain);
      this.engineFilter = filter;

      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.value = 82;
      oscA.connect(filter);

      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.value = 164.5;
      const gB = ctx.createGain();
      gB.gain.value = 0.42;
      oscB.connect(gB);
      gB.connect(filter);

      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.value = 41;
      const gSub = ctx.createGain();
      gSub.gain.value = 0.52;
      sub.connect(gSub);
      gSub.connect(filter);

      const turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.value = 950;
      const turboGain = ctx.createGain();
      turboGain.gain.value = 0.0;
      turboOsc.connect(turboGain);
      turboGain.connect(engineGain);

      oscA.start();
      oscB.start();
      sub.start();
      turboOsc.start();

      this.engineOscA = oscA;
      this.engineOscB = oscB;
      this.engineSub = sub;
      this.turboOsc = turboOsc;
      this.turboGain = turboGain;

      this.unlocked = true;
      this.startMusicLoop();
    } catch {
      // Audio unavailable
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.58 : 0.0, this.ctx.currentTime, 0.06);
    }
    if (enabled && this.unlocked && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.55 : 0.0, this.ctx.currentTime, 0.05);
    }
    if (this.engineGain && this.ctx && !enabled) {
      this.engineGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.06);
    }
  }

  public setEngineActive(active: boolean): void {
    this.engineActive = active;
    if (!this.engineGain || !this.ctx) return;
    const target = active && this.sfxEnabled ? 0.14 : 0.0;
    this.engineGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  public updateEngine(rpmRatio: number, speedNorm: number, nitroActive: boolean): void {
    if (!this.unlocked || !this.ctx || !this.engineActive || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const baseHz = 62 + rpmRatio * 135 + speedNorm * 45 + (nitroActive ? 32 : 0);
    this.engineOscA?.frequency.setTargetAtTime(baseHz, now, 0.045);
    this.engineOscB?.frequency.setTargetAtTime(baseHz * 2.008, now, 0.045);
    this.engineSub?.frequency.setTargetAtTime(baseHz * 0.5, now, 0.045);
    this.engineFilter?.frequency.setTargetAtTime(
      340 + rpmRatio * 980 + (nitroActive ? 450 : 0),
      now,
      0.05
    );
    this.engineGain?.gain.setTargetAtTime(
      0.1 + rpmRatio * 0.06 + (nitroActive ? 0.04 : 0),
      now,
      0.06
    );

    if (this.turboOsc && this.turboGain) {
      this.turboOsc.frequency.setTargetAtTime(
        900 + rpmRatio * 880 + (nitroActive ? 600 : 0),
        now,
        0.06
      );
      this.turboGain.gain.setTargetAtTime(nitroActive ? 0.05 : 0.008 * rpmRatio, now, 0.06);
    }
  }

  public playCoin(combo: number): void {
    if (!this.unlocked || !this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const pitchBoost = Math.min(8, combo) * 48;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784 + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(1175 + pitchBoost * 1.15, now + 0.075);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.38, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playNearMiss(): void {
    if (!this.unlocked || !this.ctx || !this.sfxGain || !this.sfxEnabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.28);
    filter.Q.value = 1.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.5, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.3);
  }

  public playNitroSurge(): void {
    if (!this.unlocked || !this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playCrash(): void {
    if (!this.unlocked || !this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.36);
    og.gain.setValueAtTime(0.82, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.45);

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(260, now + 0.55);

      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.7, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      noise.connect(filter);
      filter.connect(ng);
      ng.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.56);
    }
  }

  private playMusicStep(): void {
    if (!this.ctx || !this.musicGain || !this.musicEnabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const step = this.beatStep % 64; // 4 bars of 16 sixteenth-notes at ~128 BPM
    const bar = Math.floor(step / 16);
    const localStep = step % 16;

    // 4-bar energetic progression: Dm -> Bb -> F -> C
    const bassRoots = [73.42, 58.27, 87.31, 65.41];
    const chords: number[][] = [
      [293.66, 349.23, 440.0], // Dm
      [233.08, 293.66, 349.23], // Bb
      [261.63, 349.23, 440.0], // F
      [261.63, 329.63, 392.0], // C
    ];
    // Catchy bright synthwave lead melody across 4 bars (0 = rest)
    const melody: number[] = [
      // Bar 1 (Dm)
      587.33, 0, 523.25, 0, 440.0, 0, 523.25, 0, 587.33, 0, 698.46, 0, 659.25, 0, 523.25, 0,
      // Bar 2 (Bb)
      466.16, 0, 587.33, 0, 466.16, 0, 392.0, 0, 440.0, 0, 466.16, 0, 587.33, 0, 523.25, 0,
      // Bar 3 (F)
      698.46, 0, 659.25, 0, 523.25, 0, 440.0, 0, 523.25, 0, 698.46, 0, 783.99, 0, 698.46, 0,
      // Bar 4 (C)
      659.25, 0, 587.33, 0, 523.25, 0, 392.0, 0, 440.0, 0, 523.25, 0, 587.33, 0, 523.25, 0,
    ];

    // 1. Punchy 4-on-the-floor kick
    if (localStep % 4 === 0) {
      const kick = this.ctx.createOscillator();
      const kg = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(155, now);
      kick.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      kg.gain.setValueAtTime(0.85, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      kick.connect(kg);
      kg.connect(this.musicGain);
      kick.start(now);
      kick.stop(now + 0.23);
    }

    // 2. Crisp snare/clap on beats 2 & 4
    if ((localStep === 4 || localStep === 12) && this.noiseBuffer) {
      const snare = this.ctx.createBufferSource();
      snare.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 0.8;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.42, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      snare.connect(bp);
      bp.connect(sg);
      sg.connect(this.musicGain);
      snare.start(now);
      snare.stop(now + 0.15);
    }

    // 3. Driving crisp hi-hat on every offbeat & subtle 16th pulse
    if (this.noiseBuffer && (localStep % 2 === 1 || localStep % 4 === 2)) {
      const hat = this.ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const hg = this.ctx.createGain();
      const vol = localStep % 4 === 2 ? 0.2 : 0.11;
      hg.gain.setValueAtTime(vol, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + (localStep % 4 === 2 ? 0.08 : 0.04));
      hat.connect(hp);
      hp.connect(hg);
      hg.connect(this.musicGain);
      hat.start(now);
      hat.stop(now + 0.09);
    }

    // 4. Rolling octave synthwave bassline (every 8th note)
    if (localStep % 2 === 0) {
      const root = bassRoots[bar];
      const octaveUp = (localStep / 2) % 2 === 1;
      const bass = this.ctx.createOscillator();
      const bf = this.ctx.createBiquadFilter();
      const bg = this.ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(octaveUp ? root * 2 : root, now);
      bf.type = 'lowpass';
      bf.frequency.setValueAtTime(680, now);
      bf.frequency.exponentialRampToValueAtTime(180, now + 0.18);
      bg.gain.setValueAtTime(0.4, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      bass.connect(bf);
      bf.connect(bg);
      bg.connect(this.musicGain);
      bass.start(now);
      bass.stop(now + 0.22);
    }

    // 5. Warm shimmering chord pad stab on beat 1 of each bar
    if (localStep === 0) {
      const chord = chords[bar];
      for (const hz of chord) {
        const pad = this.ctx.createOscillator();
        const pf = this.ctx.createBiquadFilter();
        const pg = this.ctx.createGain();
        pad.type = 'triangle';
        pad.frequency.setValueAtTime(hz, now);
        pf.type = 'lowpass';
        pf.frequency.value = 1400;
        pg.gain.setValueAtTime(0.001, now);
        pg.gain.linearRampToValueAtTime(0.11, now + 0.08);
        pg.gain.exponentialRampToValueAtTime(0.001, now + 1.75);
        pad.connect(pf);
        pf.connect(pg);
        pg.connect(this.musicGain);
        pad.start(now);
        pad.stop(now + 1.8);
      }
    }

    // 6. Bright catchy melodic lead synth
    const leadHz = melody[step];
    if (leadHz > 0) {
      const lead = this.ctx.createOscillator();
      const lf = this.ctx.createBiquadFilter();
      const lg = this.ctx.createGain();
      lead.type = 'sawtooth';
      lead.frequency.setValueAtTime(leadHz, now);
      lf.type = 'lowpass';
      lf.frequency.setValueAtTime(2800, now);
      lf.frequency.exponentialRampToValueAtTime(900, now + 0.22);
      lg.gain.setValueAtTime(0.001, now);
      lg.gain.linearRampToValueAtTime(0.18, now + 0.012);
      lg.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      lead.connect(lf);
      lf.connect(lg);
      lg.connect(this.musicGain);
      lead.start(now);
      lead.stop(now + 0.24);
    }

    this.beatStep++;
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null) return;
    // 128 BPM 16th-note step = ~117ms
    this.playMusicStep();
    this.musicTimer = window.setInterval(() => this.playMusicStep(), 117);
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    try {
      this.engineOscA?.stop();
      this.engineOscB?.stop();
      this.engineSub?.stop();
      this.turboOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore already closed
    }
    this.ctx = null;
    this.unlocked = false;
  }
}
