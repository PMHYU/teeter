/**
 * Procedural sound: every effect and the music are synthesized with Web Audio.
 * Nothing is sampled, so there's zero copyright risk and nothing to download.
 */

type Wave = OscillatorType;

interface ToneOpts {
  freq: number;
  to?: number;          // slide target frequency
  dur: number;
  type?: Wave;
  vol?: number;
  attack?: number;
  delay?: number;
  vibrato?: number;     // vibrato depth in Hz
  filter?: number;      // lowpass cutoff
}

interface NoiseOpts {
  dur: number;
  vol?: number;
  freq?: number;
  to?: number;
  q?: number;
  type?: BiquadFilterType;
  delay?: number;
}

// Major pentatonic steps: any combination sounds pleasant, so streak pitch can climb safely.
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];
const semi = (base: number, n: number) => base * Math.pow(2, n / 12);

export class Sfx {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private noiseBuf!: AudioBuffer;
  enabled = true;
  music: Music | null = null;

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      comp.connect(this.ctx.destination);
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.9 : 0;
      this.master.connect(comp);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.master);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.music = new Music(this.ctx, this.master, this);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (this.ctx) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.02);
  }

  get now() { return this.ctx?.currentTime ?? 0; }

  tone(o: ToneOpts, bus?: AudioNode) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const t0 = ctx.currentTime + (o.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + o.dur);
    const vol = o.vol ?? 0.3;
    const atk = o.attack ?? 0.005;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    let node: AudioNode = osc;
    if (o.vibrato) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 7;
      lg.gain.value = o.vibrato;
      lfo.connect(lg).connect(osc.frequency);
      lfo.start(t0);
      lfo.stop(t0 + o.dur + 0.05);
    }
    if (o.filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.filter;
      node.connect(f);
      node = f;
    }
    node.connect(g).connect(bus ?? this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + o.dur + 0.05);
  }

  noise(o: NoiseOpts) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const t0 = ctx.currentTime + (o.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.type ?? 'lowpass';
    f.frequency.setValueAtTime(o.freq ?? 2000, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
    f.Q.value = o.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.vol ?? 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(f).connect(g).connect(this.sfxBus);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + o.dur + 0.05);
  }

  // ---------------------------------------------------------------- UI / generic
  tap() { this.tone({ freq: 900, to: 1300, dur: 0.05, type: 'square', vol: 0.08 }); }
  tick(urgent = false) { this.tone({ freq: urgent ? 1400 : 1000, dur: 0.04, type: 'square', vol: urgent ? 0.1 : 0.05 }); }
  good(step = 0) {
    const f = semi(660, PENTA[Math.min(step, PENTA.length - 1)]);
    this.tone({ freq: f, dur: 0.12, type: 'triangle', vol: 0.22 });
    this.tone({ freq: f * 2, dur: 0.08, type: 'sine', vol: 0.06 });
  }
  bad() {
    this.tone({ freq: 220, to: 140, dur: 0.22, type: 'sawtooth', vol: 0.12, filter: 900 });
  }
  pop(step = 0) {
    const f = 380 + (step % 12) * 45;
    this.tone({ freq: f, to: f * 3, dur: 0.06, type: 'sine', vol: 0.25 });
    this.noise({ dur: 0.04, vol: 0.08, freq: 4000, type: 'highpass' });
  }
  whoosh(dur = 0.35, delay = 0) { this.noise({ dur, vol: 0.18, freq: 400, to: 5000, type: 'bandpass', q: 2, delay }); }

  /** Each challenge family gets its own short motif, so the ear learns them. */
  sting(index: number) {
    const base = 523;
    const motifs = [[0, 7], [0, 4, 7], [7, 0], [0, 12], [4, 7, 12], [0, 3, 7], [12, 7, 4], [0, 5, 9], [9, 4], [0, 2, 4, 7], [7, 12, 16], [5, 0]];
    const m = motifs[index % motifs.length];
    m.forEach((n, i) => this.tone({ freq: semi(base, n), dur: 0.14, type: 'square', vol: 0.09, delay: i * 0.07, filter: 3000 }));
  }

  // ---------------------------------------------------------------- tower
  /** Creak while previewing risk: bigger block = deeper, longer groan. */
  creak(intensity: number) {
    const f = 90 - intensity * 40;
    this.tone({ freq: f, to: f * 1.35, dur: 0.35 + intensity * 0.4, type: 'sawtooth', vol: 0.05 + intensity * 0.08, filter: 500, vibrato: 6 });
    this.noise({ dur: 0.2 + intensity * 0.3, vol: 0.04 + intensity * 0.05, freq: 700, type: 'bandpass', q: 8 });
  }

  select(size: number) {
    this.tone({ freq: semi(392, size * 4), dur: 0.1, type: 'square', vol: 0.1 });
    this.tone({ freq: semi(392, size * 4 + 7), dur: 0.14, type: 'square', vol: 0.08, delay: 0.06 });
  }

  slam(size: number, streak: number) {
    const weight = [0.6, 0.85, 1.1][size];
    this.tone({ freq: 160 - size * 30, to: 40, dur: 0.25 + size * 0.1, type: 'sine', vol: 0.55 * weight });
    this.noise({ dur: 0.18 + size * 0.08, vol: 0.25 * weight, freq: 1800, to: 200 });
    // Rising chime on streaks: the ear hears progress.
    const step = Math.min(streak, PENTA.length - 3);
    this.tone({ freq: semi(523, PENTA[step]), dur: 0.25, type: 'triangle', vol: 0.18, delay: 0.03 });
    this.tone({ freq: semi(523, PENTA[step + 2]), dur: 0.3, type: 'triangle', vol: 0.14, delay: 0.1 });
  }

  perfect() {
    [0, 4, 7, 12, 16].forEach((n, i) => this.tone({ freq: semi(784, n), dur: 0.16, type: 'triangle', vol: 0.13, delay: i * 0.045 }));
    this.tone({ freq: semi(784, 24), dur: 0.5, type: 'sine', vol: 0.06, delay: 0.22, vibrato: 8 });
  }

  fail(size: number) {
    this.tone({ freq: 330, to: 110, dur: 0.45, type: 'sawtooth', vol: 0.16, filter: 1200, vibrato: 10 });
    this.tone({ freq: 70, to: 35, dur: 0.4 + size * 0.15, type: 'sine', vol: 0.5 });
    this.noise({ dur: 0.3 + size * 0.15, vol: 0.3, freq: 2500, to: 300 });
    this.crack(0.05);
  }

  crack(delay = 0) {
    this.noise({ dur: 0.08, vol: 0.3, freq: 3000, type: 'highpass', delay });
    this.noise({ dur: 0.05, vol: 0.2, freq: 5000, type: 'highpass', delay: delay + 0.06 });
  }

  girder() {
    [1, 2.76, 5.4, 8.93].forEach((m, i) => this.tone({ freq: 196 * m, dur: 1.2 - i * 0.2, type: 'sine', vol: 0.12 / (i + 1) }));
    this.noise({ dur: 0.1, vol: 0.25, freq: 6000, type: 'highpass' });
    this.tone({ freq: 90, to: 50, dur: 0.3, type: 'sine', vol: 0.4 });
  }

  /** A cartoon "AAAAH": sawtooth through a vowel-ish bandpass, sliding down. */
  scream(pitch = 1, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const t0 = ctx.currentTime + delay;
    const dur = 1.1 + Math.random() * 0.4;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const f0 = 520 * pitch;
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.linearRampToValueAtTime(f0 * 1.15, t0 + 0.15);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.45, t0 + dur);
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 9;
    lg.gain.value = 18 * pitch;
    lfo.connect(lg).connect(osc.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    // Two formants of "ah"
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 800; f1.Q.value = 5;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1200; f2.Q.value = 6;
    osc.connect(f1).connect(g);
    osc.connect(f2).connect(g);
    g.connect(this.sfxBus);
    osc.start(t0); lfo.start(t0);
    osc.stop(t0 + dur + 0.05); lfo.stop(t0 + dur + 0.05);
  }

  collapse() {
    this.noise({ dur: 2.2, vol: 0.45, freq: 900, to: 60 });
    this.tone({ freq: 60, to: 28, dur: 2, type: 'sine', vol: 0.6 });
    for (let i = 0; i < 7; i++) {
      this.noise({ dur: 0.12, vol: 0.25, freq: 1500 + Math.random() * 2000, to: 200, delay: 0.15 + i * 0.18 + Math.random() * 0.1 });
    }
    // Steel groaning and glass breaking (no cartoon voices)
    this.groan(0.05);
    this.groan(0.5, 0.7);
    this.glass(0.25);
    this.glass(0.7);
  }

  /** Bending steel: a low detuned saw sliding down through a resonant filter. */
  groan(delay = 0, pitch = 1) {
    this.tone({ freq: 110 * pitch, to: 48 * pitch, dur: 1.1, type: 'sawtooth', vol: 0.14, delay, filter: 420, vibrato: 3 });
    this.tone({ freq: 116 * pitch, to: 51 * pitch, dur: 1.0, type: 'sawtooth', vol: 0.1, delay: delay + 0.04, filter: 380 });
  }

  /** Glass shards: bright noise bursts and a few high pings. */
  glass(delay = 0) {
    this.noise({ dur: 0.35, vol: 0.28, freq: 5200, to: 2500, type: 'highpass', delay });
    for (let i = 0; i < 4; i++) this.tone({ freq: 2400 + Math.random() * 2600, dur: 0.18 + Math.random() * 0.2, type: 'sine', vol: 0.05, delay: delay + i * 0.04 });
  }

  /** Heavy lock-in: sub-bass hit + metallic clank. */
  lock(big = false) {
    this.tone({ freq: big ? 70 : 90, to: 32, dur: big ? 0.6 : 0.35, type: 'sine', vol: big ? 0.7 : 0.5 });
    this.noise({ dur: 0.08, vol: 0.3, freq: 2600, type: 'bandpass', q: 3 });
    [1, 2.76, 5.4].forEach((m, i) => this.tone({ freq: 240 * m, dur: 0.35 - i * 0.08, type: 'triangle', vol: 0.07 / (i + 1), delay: 0.01 }));
  }

  fanfare() {
    const notes = [0, 4, 7, 12, 7, 12, 16, 19];
    notes.forEach((n, i) => this.tone({ freq: semi(523, n), dur: i === notes.length - 1 ? 0.8 : 0.16, type: 'square', vol: 0.1, delay: i * 0.1, filter: 3500 }));
    notes.forEach((n, i) => this.tone({ freq: semi(261, n), dur: 0.16, type: 'triangle', vol: 0.12, delay: i * 0.1 }));
  }

  /**
   * Pencil on paper: short band-passed noise strokes, one per zigzag, alternating pitch like
   * a real scribble. `dur` in seconds; `soft` for a quick sketch.
   */
  scribble(dur: number, soft = false, delay = 0) {
    const n = Math.max(2, Math.round(dur * (soft ? 10 : 13)));
    for (let i = 0; i < n; i++) {
      const up = i % 2 === 0;
      this.noise({
        dur: dur / n * 0.9, vol: (soft ? 0.05 : 0.085) * (0.75 + Math.random() * 0.5),
        freq: (up ? 3200 : 2400) + Math.random() * 600, to: up ? 4200 : 1900, type: 'bandpass', q: 1.6,
        delay: delay + (i * dur) / n,
      });
    }
  }

  /** The pencil touching down. */
  pencilTap(delay = 0) {
    this.noise({ dur: 0.03, vol: 0.12, freq: 4500, type: 'highpass', delay });
  }

  /** A soft dust puff landing ("fwump"). */
  puff(size = 1, delay = 0) {
    this.noise({ dur: 0.18 + size * 0.1, vol: 0.12 + size * 0.06, freq: 500, to: 120, delay });
  }

  /** The crane climbing a mast section: a quick ratchet. */
  ratchet(delay = 0) {
    for (let i = 0; i < 5; i++) this.noise({ dur: 0.025, vol: 0.09, freq: 2200 + i * 150, type: 'bandpass', q: 6, delay: delay + i * 0.045 });
    this.tone({ freq: 120, to: 160, dur: 0.25, type: 'sawtooth', vol: 0.04, filter: 600, delay });
  }

  /** One rivet going in: a bright metallic tink, rising with i. */
  rivet(i: number, delay = 0) {
    const f = semi(1046, PENTA[i % PENTA.length]);
    this.tone({ freq: f, dur: 0.12, type: 'triangle', vol: 0.09, delay });
    this.tone({ freq: f * 2.76, dur: 0.06, type: 'sine', vol: 0.03, delay });
    this.noise({ dur: 0.03, vol: 0.08, freq: 6000, type: 'highpass', delay });
  }

  /** The blueprint sheet peeling up and rolling away. */
  paperCurl(delay = 0) {
    this.noise({ dur: 0.9, vol: 0.16, freq: 700, to: 3600, type: 'bandpass', q: 0.9, delay });
    this.noise({ dur: 0.5, vol: 0.06, freq: 5000, type: 'highpass', delay: delay + 0.3 });
  }

  /** A rubber stamp hitting paper. */
  stamp(delay = 0) {
    this.tone({ freq: 110, to: 60, dur: 0.18, type: 'sine', vol: 0.45, delay });
    this.noise({ dur: 0.09, vol: 0.22, freq: 1400, to: 300, delay });
  }

  /** Chain rattling as the wrecking ball is lowered. */
  chain(dur = 0.8, delay = 0) {
    const n = Math.round(dur * 14);
    for (let i = 0; i < n; i++) {
      this.noise({ dur: 0.04, vol: 0.07 + Math.random() * 0.05, freq: 2600 + Math.random() * 2400, type: 'bandpass', q: 9, delay: delay + i / 14 + Math.random() * 0.03 });
    }
  }

  /** The ball connecting: a deep thud, a crunch, then everything coming down. */
  wreck() {
    this.tone({ freq: 70, to: 26, dur: 0.9, type: 'sine', vol: 0.8 });
    this.noise({ dur: 0.35, vol: 0.5, freq: 2400, to: 200 });
    this.lock(true);
    this.collapse();
  }

  /** An ink-stamp button press: a soft thunk. */
  press() {
    this.tone({ freq: 160, to: 90, dur: 0.07, type: 'sine', vol: 0.22 });
    this.noise({ dur: 0.04, vol: 0.08, freq: 1200, type: 'bandpass', q: 2 });
  }

  /** A push-pin going into the board. */
  pin(delay = 0) {
    this.tone({ freq: 900, to: 500, dur: 0.05, type: 'triangle', vol: 0.1, delay });
    this.noise({ dur: 0.03, vol: 0.1, freq: 3000, type: 'bandpass', q: 3, delay });
  }

  /** Paper sliding over paper. */
  slide(delay = 0) {
    this.noise({ dur: 0.35, vol: 0.09, freq: 1800, to: 900, type: 'bandpass', q: 0.8, delay });
  }

  /** Plain beep used by sound challenges. */
  beep(freq: number, dur = 0.15, delay = 0) {
    this.tone({ freq, dur, type: 'triangle', vol: 0.25, delay });
  }
}

/**
 * Tiny adaptive music: a lookahead step sequencer.
 * Tempo and layers rise with the level. Intensity 0..1 adds hats, bass movement, arps.
 */
export class Music {
  private bus: GainNode;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  bpm = 100;
  intensity = 0;
  danger = 0; // 0..1: tower stability danger adds a tense pulse
  /** 0..1: the construction-site percussion (hammer and ratchet). Drops away during reveals. */
  site = 1;
  private siteNow = 1;
  playing = false;

  constructor(private ctx: AudioContext, out: AudioNode, private sfx: Sfx) {
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.55;
    this.bus.connect(out);
  }

  start() {
    if (this.playing) return;
    this.playing = true;
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  duck(amount: number, time = 0.4) {
    const g = this.bus.gain;
    const t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.55 * (1 - amount), t, 0.03);
    g.setTargetAtTime(0.55, t + time, 0.2);
  }

  private schedule() {
    const spb = 60 / this.bpm / 4; // 16th notes
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      this.play16(this.step, this.nextTime);
      this.nextTime += spb;
      this.step = (this.step + 1) % 64;
    }
  }

  private play16(s: number, t: number) {
    if (!this.sfx.enabled) return;
    const ctx = this.ctx;
    const beat = s % 16;
    const bar = Math.floor(s / 16);
    const delay = Math.max(0, t - ctx.currentTime);
    const I = this.intensity;
    this.siteNow += (this.site - this.siteNow) * 0.15;
    const S = this.siteNow;
    // Site percussion: a hammer on the off-beats, a ratchet run at the end of each phrase
    if (S > 0.05) {
      if (beat === 3 || beat === 11 || (beat === 7 && bar % 2 === 1)) {
        this.sfx.tone({ freq: beat === 7 ? 2350 : 1980, to: 1500, dur: 0.045, type: 'triangle', vol: 0.05 * S, delay }, this.bus);
        this.sfx.noise({ dur: 0.02, vol: 0.03 * S, freq: 5200, type: 'bandpass', q: 4, delay });
      }
      if (bar % 4 === 3 && beat >= 13) this.sfx.noise({ dur: 0.018, vol: 0.05 * S, freq: 3400, type: 'bandpass', q: 6, delay });
    }
    // Kick
    if (beat % 4 === 0) this.sfx.tone({ freq: 140, to: 45, dur: 0.18, type: 'sine', vol: 0.32, delay }, this.bus);
    // Snare-ish clap on 2 and 4
    if (beat === 4 || beat === 12) this.sfx.noise({ dur: 0.1, vol: 0.06 + I * 0.05, freq: 1800, type: 'bandpass', q: 1, delay });
    // Hats
    if (I > 0.2 && beat % 2 === 1) this.sfx.noise({ dur: 0.03, vol: 0.025 + I * 0.02, freq: 8000, type: 'highpass', delay });
    // Bass line: i - VI - III - VII in A minor (darker, same groove)
    const roots = [55, 43.65, 65.4, 49];
    const root = roots[bar % 4];
    if (beat === 0 || beat === 6 || beat === 10 || (I > 0.5 && beat === 14)) {
      const f = beat === 10 ? root * 1.5 : root;
      this.sfx.tone({ freq: f * 2, dur: 0.18, type: 'sawtooth', vol: 0.11, delay, filter: 520 }, this.bus);
      this.sfx.tone({ freq: f, dur: 0.22, type: 'sine', vol: 0.18, delay }, this.bus);
    }
    // Arp layer at high intensity
    if (I > 0.55 && beat % 2 === 0) {
      const arp = [0, 3, 7, 12, 7, 3, 12, 15];
      const f = semi(root * 8, arp[(beat / 2) % arp.length]);
      this.sfx.tone({ freq: f, dur: 0.08, type: 'square', vol: 0.025 + (I - 0.55) * 0.05, delay, filter: 2500 }, this.bus);
    }
    // Danger heartbeat
    if (this.danger > 0.5 && (beat === 0 || beat === 3)) {
      this.sfx.tone({ freq: 55, dur: 0.12, type: 'sine', vol: 0.25 * this.danger, delay }, this.bus);
    }
  }
}
