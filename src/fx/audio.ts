// Zero-asset modular Web Audio hardware synth (opt-in, muted by default).

class BenchSynth {
  private ctx: AudioContext | null = null;
  private enabled = false;

  isEnabled(): boolean {
    return this.enabled;
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.ensure();
      this.playRelay();
    }
    return this.enabled;
  }

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playRelay(): void {
    this.tone(1120, 0.022, 0.04, 'triangle');
    this.tone(440, 0.03, 0.03, 'square', 0.014);
  }

  playTick(): void {
    this.tone(680, 0.018, 0.022, 'triangle');
  }

  playPacket(pitch = 1): void {
    this.tone(360 + pitch * 210, 0.038, 0.024, 'sine');
  }

  playFault(): void {
    this.tone(150, 0.14, 0.055, 'sawtooth');
    this.tone(112, 0.16, 0.045, 'square', 0.06);
  }

  playQuery(ok: boolean): void {
    if (ok) {
      this.tone(520, 0.04, 0.03, 'sine');
      this.tone(780, 0.06, 0.028, 'sine', 0.04);
    } else {
      this.tone(190, 0.12, 0.045, 'sawtooth');
    }
  }

  playSonar(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.28);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  playSecret(): void {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => this.tone(f, 0.11, 0.032, 'triangle', i * 0.055));
  }

  playCrtBoot(): void {
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
    notes.forEach((f, i) => this.tone(f, 0.16, 0.036, 'square', i * 0.06));
  }

  private tone(
    freq: number,
    duration: number,
    volume: number,
    type: OscillatorType,
    delay = 0,
  ): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }
}

export const synth = new BenchSynth();
