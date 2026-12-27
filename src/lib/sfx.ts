/**
 * Lightweight zero-latency procedural Web Audio sound effects
 * for tactile children's interactions (tap, pop, pack-ten chime, celebrate, gentle nudge).
 */
class SfxEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    this.unlock();
    return this.ctx;
  }

  private tone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    endFreq?: number
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  playTap() {
    this.tone(520, 0, 0.08, 'sine', 0.08, 620);
  }

  playPop() {
    this.tone(360, 0, 0.11, 'sine', 0.12, 720);
  }

  playPackTen() {
    // Sparkling "ding-dong!" bell chord (F major)
    this.tone(698.46, 0.0, 0.45, 'triangle', 0.16);
    this.tone(880.0, 0.12, 0.48, 'triangle', 0.14);
    this.tone(1046.5, 0.24, 0.65, 'sine', 0.18);
    this.tone(1396.91, 0.36, 0.85, 'sine', 0.12);
  }

  playCorrect() {
    // Joyful glockenspiel fanfare
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.tone(f, idx * 0.09, 0.4, 'triangle', 0.15);
    });
  }

  playGentleNudge() {
    // Soft warm marimba nudge (never harsh buzzer)
    this.tone(330, 0.0, 0.18, 'sine', 0.11, 290);
    this.tone(262, 0.14, 0.24, 'sine', 0.1, 246);
  }
}

export const sfx = new SfxEngine();
