// Neon Street Cup — tiny synthesised sounds with plain WebAudio: a kick
// thump, a referee whistle for goals and full time. No audio files, so the
// game stays fully offline. Sound starts only after a user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    } catch {
      this.ctx = null;
    }
  }

  unlock() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  thump() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  whistle(long = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const dur = long ? 0.9 : 0.35;
    for (const [start, len] of [[0, dur * 0.6], [dur * 0.6, dur * 0.4]]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(2350, t + start);
      osc.frequency.setValueAtTime(2450, t + start + len / 2);
      gain.gain.setValueAtTime(0.0001, t + start);
      gain.gain.exponentialRampToValueAtTime(0.08, t + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + start + len);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + start);
      osc.stop(t + start + len);
    }
  }
}
