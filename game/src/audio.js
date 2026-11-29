// Sound, synthesized live with WebAudio — no audio files, no network.
// Every effect is a short burst of oscillators and filtered noise.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Create the AudioContext on the first user gesture. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
    } catch {
      this.ctx = null;
    }
  }

  /** The single entry point the world calls: play(name). */
  play(name) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    if (name === 'hit') this.thud(t, 160, 0.12, 0.5);
    else if (name === 'echo') this.thud(t, 90, 0.16, 0.4);
    else if (name === 'block') this.clink(t);
    else if (name === 'shatter') this.shatter(t);
    else if (name === 'burst') this.burst(t);
    else if (name === 'bell') this.bell(t);
    else if (name === 'ko') this.koBoom(t);
  }

  tone(t, type, from, to, duration, gain) {
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + duration);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  noise(t, duration, gain, filterFreq) {
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.ctx.destination);
    src.start(t);
  }

  /** A fist landing: low sine drop plus a noise thump. */
  thud(t, freq, duration, gain) {
    this.tone(t, 'sine', freq, 55, duration, gain);
    this.noise(t, 0.07, 0.3, 900);
  }

  /** A blocked hit: a bright metallic clink. */
  clink(t) {
    this.tone(t, 'square', 1250, 900, 0.07, 0.12);
    this.tone(t, 'square', 1870, 1400, 0.05, 0.08);
  }

  /** A ghost shattering: a glassy descending shimmer. */
  shatter(t) {
    this.tone(t, 'triangle', 1900, 700, 0.18, 0.14);
    this.tone(t, 'sine', 2600, 1200, 0.14, 0.08);
  }

  /** Echo Burst: three rising tones as the ghosts go out. */
  burst(t) {
    this.tone(t, 'sawtooth', 220, 660, 0.28, 0.12);
    this.tone(t + 0.09, 'sawtooth', 330, 990, 0.28, 0.12);
    this.tone(t + 0.18, 'sine', 440, 1320, 0.3, 0.16);
  }

  /** The round bell: a struck temple gong. */
  bell(t) {
    this.tone(t, 'sine', 520, 510, 0.7, 0.2);
    this.tone(t, 'sine', 780, 770, 0.5, 0.1);
    this.tone(t, 'sine', 1040, 1030, 0.35, 0.06);
  }

  /** A knockout: a deep boom that falls away. */
  koBoom(t) {
    this.tone(t, 'sine', 110, 28, 0.7, 0.6);
    this.noise(t, 0.4, 0.4, 500);
  }
}
