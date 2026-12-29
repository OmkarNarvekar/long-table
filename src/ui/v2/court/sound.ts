// The sound of a courtroom, made in the browser out of noise and a few plain waves, like the rest of the game's. It follows the one
// switch that there is for sound. A tune is a table of steps: to add one, add a row.
import { setSoundEnabled, soundEnabled } from '../../sound';

type Step = (o: Room, i: number, t: number) => void;
interface Tune { bpm: number; steps: number; play: Step }
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12), _ = 0;

const WALK = [38, _, 45, _, 41, _, 45, _, 36, _, 43, _, 40, _, 43, _, 34, _, 41, _, 38, _, 41, _, 33, _, 40, _, 37, _, 40, 43];
const PRESS_BASS = [38, _, 38, 45, _, 38, 44, 45, 38, _, 38, 45, _, 48, 46, 45, 34, _, 34, 41, _, 34, 40, 41, 33, _, 33, 40, _, 43, 41, 37];
const PRESS_TOP = [62, _, _, 65, _, _, 64, _, 62, _, _, 69, _, _, 68, _, 58, _, _, 65, _, _, 64, _, 57, _, 61, _, 64, _, 67, _];
const CHASE_ROOT = [38, 38, 34, 36, 38, 38, 41, 33];
const CHASE_TOP = [74, _, _, 77, _, _, 76, 74, 81, _, 80, 81, _, 77, _, _, 74, _, _, 77, _, _, 79, 77, 76, _, 72, _, 76, _, _, _, 74, _, _, 77, _, _, 76, 74, 81, _, 80, 81, _, 84, _, _, 86, _, 84, _, 81, _, 79, _, 77, _, 76, _, 73, _, 76, _];
const TUNES: Record<string, Tune> = {
  court: { bpm: 96, steps: 32, play: (o, i, t) => { if (WALK[i]) o.bass(WALK[i], t, 0.4); if (i % 4 === 2) for (const m of [[62, 65], [60, 64], [58, 65], [57, 61]][i >> 3]) o.pluck(m, t, 0.06); o.hiss('highpass', 6500, t, i % 2 ? 0.012 : 0.026, 0.003, 0.05, o.band); } },
  press: { bpm: 118, steps: 32, play: (o, i, t) => { if (PRESS_BASS[i]) o.bass(PRESS_BASS[i], t, 0.44); if (PRESS_TOP[i]) o.pluck(PRESS_TOP[i] + 12, t, 0.09); if (i % 8 === 4) o.hiss('bandpass', 1900, t, 0.11, 0.002, 0.11, o.band); o.hiss('highpass', 7000, t, 0.022, 0.002, 0.04, o.band); } },
  chase: { bpm: 152, steps: 64, play: (o, i, t) => {
    const r = CHASE_ROOT[i >> 3], j = i % 8; o.bass(j % 2 && j !== 3 ? r + 12 : r, t, 0.42);
    if (j === 2 || j === 6) o.hiss('bandpass', 2100, t, 0.2, 0.002, 0.12, o.band); if (j === 0 || j === 3) o.wave('sine', 120, t, 0.5, 0.002, 0.13, o.band, 0, 45);
    o.hiss('highpass', 7600, t, 0.028, 0.002, 0.035, o.band); if (CHASE_TOP[i]) { o.pluck(CHASE_TOP[i], t, 0.11); o.pluck(CHASE_TOP[i] - 12, t, 0.08); } if (j === 0) for (const m of [0, 7]) o.pluck(r + 24 + m, t, 0.07);
  } },
  hush: { bpm: 60, steps: 16, play: (o, i, t) => { if (i % 2 === 0) o.hiss('highpass', 3800, t, i % 4 ? 0.04 : 0.065, 0.001, 0.02, o.band, 2); if (i === 0) o.bow(50, t, 0.035, 5); if (i === 8) o.bow(53, t, 0.03, 5); } },
};
const FX: Record<string, (o: Room, t: number, n: number) => void> = {
  blip: (o, t, n) => o.wave('triangle', n || 330, t, 0.07, 0.002, 0.03, o.out, 1800),
  page: (o, t) => { o.hiss('bandpass', 2600, t, 0.22, 0.03, 0.16, o.out); o.hiss('lowpass', 700, t + 0.18, 0.2, 0.004, 0.07, o.out); },
  ask: (o, t) => o.wave('triangle', 520, t, 0.16, 0.003, 0.09, o.out),
  shut: (o, t) => { o.wave('sine', 150, t, 0.6, 0.002, 0.14, o.out, 0, 60); o.hiss('lowpass', 900, t, 0.35, 0.001, 0.06, o.out); },
  slam: (o, t) => { o.wave('sine', 130, t, 1, 0.002, 0.5, o.out, 0, 34); o.hiss('lowpass', 1700, t, 0.8, 0.001, 0.2, o.out); o.hiss('highpass', 3000, t, 0.2, 0.001, 0.07, o.out); },
  gavel: (o, t) => { for (const q of [0, 0.24]) { o.wave('sine', 310, t + q, 0.55, 0.001, 0.08, o.out, 0, 150); o.hiss('bandpass', 1300, t + q, 0.5, 0.001, 0.05, o.out); } },
  heart: (o, t) => { for (const q of [0, 0.2]) o.wave('sine', 70, t + q, 0.8, 0.01, 0.16, o.out, 0, 42); },
  gasp: (o, t) => { o.hiss('bandpass', 1500, t, 0.3, 0.16, 0.4, o.out, 1.2); FX.crowd(o, t, 0); },
  crowd: (o, t) => { for (let i = 0; i < 9; i++) o.hiss('bandpass', 280 + Math.random() * 520, t + 0.25 + i * 0.13 + Math.random() * 0.1, 0.13, 0.07, 0.22, o.out, 3); },
  juror: (o, t, n) => o.wave('triangle', hz(62 + [0, 3, 5, 7, 10, 12][n % 6]), t, 0.3, 0.003, 0.24, o.out, 2400),
  fall: (o, t) => o.wave('triangle', 220, t, 0.3, 0.004, 0.3, o.out, 900, 110),
  win: (o, t) => { for (const [m, q] of [[62, 0.05], [66, 0.21], [69, 0.37], [74, 0.55]]) for (const d of [0, -12]) o.wave('sawtooth', hz(m + d), t + q, 0.13, 0.02, q > 0.5 ? 1.6 : 0.3, o.out, 2200); for (const m of [66, 69]) o.wave('sawtooth', hz(m), t + 0.55, 0.09, 0.02, 1.6, o.out, 1800); o.wave('sine', hz(38), t + 0.55, 0.5, 0.01, 1.2, o.out); },
  lose: (o, t) => { for (const [m, q] of [[57, 0.05], [56, 0.45], [53, 0.85], [50, 1.25]]) o.wave('sawtooth', hz(m), t + q, 0.16, 0.04, q > 1 ? 1.8 : 0.45, o.out, 900); },
};

class Room {
  out!: GainNode; band!: GainNode;
  private ac?: AudioContext; private noise!: AudioBuffer; private tune = ''; private timer = 0; private step = 0; private at = 0;
  get on() { return soundEnabled(); }
  private ready(): boolean {
    if (!this.on) return false;
    if (!this.ac) {
      const Make = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!Make) return false;
      const ac = this.ac = new Make(), press = ac.createDynamicsCompressor(); this.out = ac.createGain(); this.out.gain.value = 0.7; this.out.connect(press).connect(ac.destination); this.band = ac.createGain(); this.band.gain.value = 0.5; this.band.connect(this.out);
      this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ac.state === 'suspended' && !document.hidden) void this.ac.resume(); return true;
  }
  private env(t: number, peak: number, up: number, down: number, to: AudioNode) { const g = this.ac!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + up + down); g.connect(to); return g; }
  wave(type: OscillatorType, f: number, t: number, peak: number, up: number, down: number, to: AudioNode, low = 0, end = 0) {
    const o = this.ac!.createOscillator(), g = this.env(t, peak, up, down, to); o.type = type; o.frequency.setValueAtTime(f, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + down);
    if (low) { const q = this.ac!.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(low, t); q.frequency.exponentialRampToValueAtTime(Math.max(120, low * 0.25), t + down); o.connect(q).connect(g); } else o.connect(g);
    o.start(t); o.stop(t + up + down + 0.05);
  }
  hiss(type: BiquadFilterType, f: number, t: number, peak: number, up: number, down: number, to: AudioNode, q = 0.8) { const s = this.ac!.createBufferSource(), b = this.ac!.createBiquadFilter(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(this.env(t, peak, up, down, to)); s.start(t, Math.random() * 0.5); s.stop(t + up + down + 0.05); }
  bass(m: number, t: number, v: number) { this.wave('triangle', hz(m), t, v, 0.008, 0.42, this.band, 900); this.wave('sine', hz(m), t, v * 0.6, 0.006, 0.3, this.band); }
  pluck(m: number, t: number, v: number) { this.wave('sawtooth', hz(m), t, v, 0.005, 0.17, this.band, 1700); }
  bow(m: number, t: number, v: number, d: number) { for (const x of [-0.06, 0.05]) this.wave('sawtooth', hz(m + x), t, v, d * 0.35, d * 0.75, this.band, 1000); }

  play(name: string, n = 0) { if (!this.ready()) return; try { FX[name]?.(this, this.ac!.currentTime, n); } catch { /* a browser without the nodes: no sound, no harm */ } }
  /** Changes the tune. The same one again goes on without a break. */
  music(name: string) { if (name === this.tune && (this.timer || !name)) return; this.tune = name; this.stop(); if (!TUNES[name] || !this.ready()) return; this.step = 0; this.at = this.ac!.currentTime + 0.06; this.timer = window.setInterval(() => this.tick(), 40); }
  private tick() { const m = TUNES[this.tune], now = this.ac!.currentTime; if (!m || document.hidden) return; while (this.at < now + 0.18) { if (this.at < now - 0.3) this.at = now + 0.03; try { m.play(this, this.step, this.at); } catch { /* as above */ } this.step = (this.step + 1) % m.steps; this.at += 30 / m.bpm; } }
  private stop() { clearInterval(this.timer); this.timer = 0; }
  toggle(on = !this.on) { setSoundEnabled(on); if (on) this.music(this.tune); else this.stop(); return on; }
}
export const room = new Room();
