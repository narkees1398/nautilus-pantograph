// Lightweight procedural Web Audio sound effects (no external assets)

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastWarnTime = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = "sine", volume = 0.08, endFreq = null) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playPulse() {
    this.playTone(620, 0.35, "sine", 0.09, 280);
  }

  playCheckpoint() {
    this.playTone(540, 0.14, "triangle", 0.08, 760);
  }

  playModeSwitch(mode) {
    if (mode === "high") {
      this.playTone(150, 0.22, "sawtooth", 0.05, 85);
    } else if (mode === "zero") {
      this.playTone(320, 0.24, "sine", 0.06, 640);
    } else {
      this.playTone(260, 0.14, "triangle", 0.05);
    }
  }

  playPatternComplete() {
    this.playTone(440, 0.22, "triangle", 0.08);
    setTimeout(() => this.playTone(660, 0.28, "triangle", 0.08), 90);
  }

  playHazardWarning() {
    const now = performance.now();
    if (now - this.lastWarnTime < 750) return;
    this.lastWarnTime = now;
    this.playTone(115, 0.25, "square", 0.035, 92);
  }

  playVictory() {
    this.playTone(440, 0.2, "triangle", 0.09);
    setTimeout(() => this.playTone(554, 0.2, "triangle", 0.09), 110);
    setTimeout(() => this.playTone(659, 0.35, "triangle", 0.09), 220);
  }

  playGameOver() {
    this.playTone(220, 0.35, "sawtooth", 0.07, 90);
  }
}
