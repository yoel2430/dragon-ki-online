class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private masterVolume = 0.85;
  private musicVolume = 0.65;
  private sfxVolume = 0.85;
  private muted = false;
  private chargeOsc: OscillatorNode | null = null;
  private chargeGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private currentMusicZone: string | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.syncGainNodes();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private syncGainNodes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.musicVolume, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.02);
  }

  private getSfxDest(ctx: AudioContext): AudioNode {
    return this.sfxGain ?? ctx.destination;
  }

  private getMusicDest(ctx: AudioContext): AudioNode {
    return this.musicGain ?? ctx.destination;
  }

  setVolumes(vols: { master?: number; music?: number; sfx?: number }): void {
    if (typeof vols.master === 'number' && Number.isFinite(vols.master)) {
      this.masterVolume = Math.max(0, Math.min(1, vols.master));
    }
    if (typeof vols.music === 'number' && Number.isFinite(vols.music)) {
      this.musicVolume = Math.max(0, Math.min(1, vols.music));
    }
    if (typeof vols.sfx === 'number' && Number.isFinite(vols.sfx)) {
      this.sfxVolume = Math.max(0, Math.min(1, vols.sfx));
    }
    this.syncGainNodes();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    this.syncGainNodes();
    if (m) {
      this.stopChargeHum();
      this.stopZoneMusic();
    } else if (this.currentMusicZone) {
      this.startZoneMusic(this.currentMusicZone);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  startZoneMusic(zoneId: string): void {
    if (this.currentMusicZone === zoneId && this.musicTimer !== null) return;
    this.currentMusicZone = zoneId;
    this.stopZoneMusic(false);
    if (this.muted) return;

    const scales: Record<string, number[]> = {
      pueblo_aru: [261.63, 329.63, 392.0, 523.25], // Calm Tierra major
      montana_paozu: [293.66, 349.23, 440.0, 587.33], // Mountain adventure
      planeta_namek: [220.0, 261.63, 329.63, 415.3], // Mystic emerald Namek
      planeta_yardrat: [246.94, 311.13, 369.99, 493.88], // Alien crystalline Yardrat
      yermo_guerreros: [196.0, 233.08, 293.66, 349.23], // Intense warrior arena
      planeta_kaio: [261.63, 293.66, 392.0, 440.0], // Celestial Kaio serenity
      mundo_androide: [174.61, 207.65, 261.63, 311.13], // Dark ruined future
      reino_supremo: [293.66, 369.99, 440.0, 587.33], // Sacred Kaioshin realm
      planeta_bills: [207.65, 246.94, 311.13, 392.0], // Cosmic destruction temple
      excursion_dimensional: [164.81, 196.0, 246.94, 311.13, 329.63], // Cosmic excursion rift
      cuartel_patrulla_roja: [146.83, 174.61, 207.65, 220.0, 261.63], // Red Ribbon fortress raid
      raid_futuro: [164.81, 196.0, 220.0, 261.63, 329.63, 392.0], // Epic Future Trunks raid
      habitacion_tiempo: [261.63, 329.63, 392.0, 493.88, 523.25], // Serene endless white meditation chamber
    };
    const notes = scales[zoneId] ?? scales.pueblo_aru;
    this.musicStep = 0;

    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const freq = notes[this.musicStep % notes.length];
      this.musicStep += 1;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type =
        zoneId === 'yermo_guerreros' ||
        zoneId === 'mundo_androide' ||
        zoneId === 'planeta_bills' ||
        zoneId === 'excursion_dimensional' ||
        zoneId === 'cuartel_patrulla_roja' ||
        zoneId === 'raid_futuro'
          ? 'triangle'
          : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.018, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
      osc.connect(gain);
      gain.connect(this.getMusicDest(ctx));
      osc.start(now);
      osc.stop(now + 1.6);
    }, 1700);
  }

  stopZoneMusic(clearZone = true): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (clearZone) this.currentMusicZone = null;
  }

  playFusion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + idx * 0.06 + 0.38);
      gain.gain.setValueAtTime(0.001, now + idx * 0.06);
      gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.06 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.48);
      osc.connect(gain);
      gain.connect(this.getSfxDest(ctx));
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.52);
    });
  }

  playMeleeHit(comboStep: number, isCrit: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitch = 115 + comboStep * 24 + (isCrit ? 45 : 0);

    // Punch thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isCrit ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(pitch * 1.9, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(isCrit ? 0.24 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.17);

    // Noise snap
    this.playNoiseBurst(0.055, isCrit ? 0.14 : 0.08, 1200 + comboStep * 320);
  }

  playMeleeSwing(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playNoiseBurst(0.07, 0.05, 700);
  }

  playKiBlast(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.18);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playBeam(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.65);
    osc2.frequency.setValueAtTime(440, now);
    osc2.frequency.exponentialRampToValueAtTime(880, now + 0.2);
    osc2.frequency.exponentialRampToValueAtTime(260, now + 0.65);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.7);
    osc2.stop(now + 0.7);
    this.playNoiseBurst(0.55, 0.08, 1800);
  }

  playTransform(active: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    if (active) {
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.35);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.85);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      this.playNoiseBurst(0.65, 0.14, 900);
    } else {
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.32);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    }
    osc.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + (active ? 0.92 : 0.38));
  }

  playHeal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.055);
      gain.gain.setValueAtTime(0.001, now + i * 0.055);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.055 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.3);
      osc.connect(gain);
      gain.connect(this.getSfxDest(ctx));
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.32);
    });
  }

  playDash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playNoiseBurst(0.13, 0.11, 2200);
  }

  playLoot(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1174.66, now + 0.06);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.23);
  }

  playQuestComplete(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      gain.gain.setValueAtTime(0.12, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.38);
      osc.connect(gain);
      gain.connect(this.getSfxDest(ctx));
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.4);
    });
  }

  playPlayerHurt(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.14);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.17);
  }

  setChargeHum(active: boolean): void {
    if (!active) {
      this.stopChargeHum();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || this.chargeOsc) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(88, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(155, ctx.currentTime + 0.8);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.065, ctx.currentTime + 0.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start();
    this.chargeOsc = osc;
    this.chargeGain = gain;
  }

  playChargeUp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.55);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.62);
  }

  playExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.65);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    osc.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.75);
    this.playNoiseBurst(0.65, 0.22, 650);
  }

  playStunFlash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1800, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.35);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 0.4);
  }

  playBookLearn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.085);
      gain.gain.setValueAtTime(0.001, now + i * 0.085);
      gain.gain.linearRampToValueAtTime(0.12, now + i * 0.085 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.42);
      osc.connect(gain);
      gain.connect(this.getSfxDest(ctx));
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.45);
    });
  }

  playForgeResult(success: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = success ? [523.25, 659.25, 1046.5] : [220, 174.61, 130.81];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = success ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      gain.gain.setValueAtTime(0.14, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.28);
      osc.connect(gain);
      gain.connect(this.getSfxDest(ctx));
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.3);
    });
  }

  playShenlongRoar(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.linearRampToValueAtTime(115, now + 0.35);
    osc.frequency.exponentialRampToValueAtTime(48, now + 1.45);
    osc2.frequency.setValueAtTime(130, now);
    osc2.frequency.exponentialRampToValueAtTime(92, now + 1.45);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.55);
    osc2.stop(now + 1.55);
    this.playNoiseBurst(1.1, 0.12, 420);
  }

  playChocolate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [660, 880, 520, 990].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      gain.gain.setValueAtTime(0.09, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.14);
      osc.connect(gain);
      gain.connect(this.getSfxDest(ctx));
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.16);
    });
  }

  playVortex(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.4);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.9);
    gain.gain.setValueAtTime(0.02, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    osc.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    osc.start(now);
    osc.stop(now + 1.0);
    this.playNoiseBurst(0.8, 0.12, 1400);
  }

  private stopChargeHum(): void {
    if (this.chargeOsc && this.chargeGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.chargeGain.gain.cancelScheduledValues(now);
      this.chargeGain.gain.setValueAtTime(this.chargeGain.gain.value, now);
      this.chargeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      const oldOsc = this.chargeOsc;
      setTimeout(() => {
        try {
          oldOsc.stop();
          oldOsc.disconnect();
        } catch {
          // ignore
        }
      }, 150);
    }
    this.chargeOsc = null;
    this.chargeGain = null;
  }

  private playNoiseBurst(duration: number, volume: number, cutoff: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const size = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.getSfxDest(ctx));
    source.start();
  }
}

export const soundEngine = new SoundEngine();
