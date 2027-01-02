// The sound of a courtroom, and of a few other rooms. A scene's noises are made here out of noise and a few plain waves, and its tune is played on
// the band's instruments (src/ui/audio/): while a scene has a tune on, the band's own music waits. It follows the one switch that there is for sound. A tune is a table of steps: to add one, add a row.
import { hush, setSoundEnabled, soundEnabled } from '../audio';
import { note } from '../audio/band';
import { bandIn, bus, ensure, load, type Bus } from '../audio/engine';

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
  // the long nights: iron on iron, water on wood, a hot street with nothing working, a room where everybody is listening
  rails: { bpm: 100, steps: 16, play: (o, i, t) => { if (i % 8 === 0 || i % 8 === 1) { o.hiss('bandpass', i % 8 ? 620 : 480, t, 0.16, 0.002, 0.07, o.band, 2); o.wave('sine', 74, t, 0.2, 0.002, 0.1, o.band, 0, 50); } if (i % 4 === 0) o.hiss('lowpass', 260, t, 0.11, 0.3, 0.9, o.band); if (i % 2) o.hiss('highpass', 5200, t, 0.012, 0.02, 0.2, o.band); if (i === 0) o.bow(45, t, 0.03, 4); } },
  sea: { bpm: 40, steps: 32, play: (o, i, t) => { if (i % 4 === 0) o.hiss('lowpass', 420, t, 0.2, 0.9, 1.5, o.band); if (i % 8 === 3) o.hiss('bandpass', 1500, t, 0.03, 0.5, 0.9, o.band); if (i % 6 === 5) o.wave('sine', 190, t, 0.05, 0.02, 0.16, o.band, 0, 120); if (i === 20) FX.horn(o, t, 0); if (i % 16 === 0) o.bow(38, t, 0.045, 6); } },
  heat: { bpm: 90, steps: 32, play: (o, i, t) => { if (i % 2 === 0) for (const q of [0, 0.03, 0.06]) o.wave('sine', 4300, t + q, 0.012, 0.004, 0.018, o.band); if (i % 16 === 6) o.wave('sine', 520, t, 0.018, 0.6, 1.4, o.band, 0, 760); if (i % 16 === 0) { o.bass(33, t, 0.2); o.bow(45, t, 0.028, 5); } if (i === 25) o.hiss('highpass', 2600, t, 0.05, 0.002, 0.3, o.band); } },
  room: { bpm: 54, steps: 16, play: (o, i, t) => { if (i % 2 === 0) o.hiss('highpass', 3600, t, 0.03, 0.001, 0.02, o.band, 2); if (i % 8 === 0) o.wave('sine', 62, t, 0.24, 0.01, 0.2, o.band, 0, 42); if (i % 8 === 1) o.wave('sine', 58, t, 0.16, 0.01, 0.2, o.band, 0, 40); if (i === 0) o.bow(41, t, 0.045, 6); if (i === 8) o.bow(44, t, 0.04, 6); } },
  hush: { bpm: 60, steps: 16, play: (o, i, t) => { if (i % 2 === 0) o.hiss('highpass', 3800, t, i % 4 ? 0.04 : 0.065, 0.001, 0.02, o.band, 2); if (i === 0) o.bow(50, t, 0.035, 5); if (i === 8) o.bow(53, t, 0.03, 5); } },
};
const FX: Record<string, (o: Room, t: number, n: number) => void> = {
  blip: (o, t, n) => o.wave('triangle', n || 330, t, 0.07, 0.002, 0.03, o.out, 1800),
  page: (o, t) => { o.hiss('bandpass', 2600, t, 0.22, 0.03, 0.16, o.out); o.hiss('lowpass', 700, t + 0.18, 0.2, 0.004, 0.07, o.out); },
  ask: (o, t) => o.wave('triangle', 520, t, 0.16, 0.003, 0.09, o.out),
  horn: (o, t) => { for (const f of [87, 88.4]) o.wave('sawtooth', f, t, 0.16, 0.18, 1.7, o.out, 380); },
  bell: (o, t) => { for (const q of [0, 0.22]) for (const [f, v] of [[1180, 0.2], [2370, 0.08]]) o.wave('sine', f, t + q, v, 0.002, 0.5, o.out); },
  phone: (o, t) => { for (let i = 0; i < 26; i++) o.wave('sine', i % 2 ? 1330 : 1080, t + i * 0.04 + (i > 12 ? 0.35 : 0), 0.13, 0.003, 0.05, o.out); },
  siren: (o, t) => { for (const q of [0, 0.9]) { o.wave('triangle', 430, t + q, 0.09, 0.2, 0.7, o.out, 1500, 880); } },
  shot: (o, t) => { o.hiss('lowpass', 2600, t, 1, 0.001, 0.16, o.out); o.wave('sine', 110, t, 0.9, 0.001, 0.22, o.out, 0, 30); o.hiss('bandpass', 700, t + 0.12, 0.2, 0.05, 0.7, o.out); },
  glass: (o, t) => { o.hiss('highpass', 4200, t, 0.5, 0.001, 0.14, o.out); for (let i = 0; i < 7; i++) o.wave('sine', 2300 + ((i * 731) % 2600), t + 0.04 + i * 0.05, 0.07, 0.001, 0.16, o.out); },
  match: (o, t) => { o.hiss('highpass', 2800, t, 0.24, 0.05, 0.2, o.out); o.hiss('bandpass', 900, t + 0.14, 0.12, 0.08, 0.6, o.out); },
  knock: (o, t) => { for (const q of [0, 0.19, 0.38]) { o.wave('sine', 170, t + q, 0.5, 0.001, 0.09, o.out, 0, 90); o.hiss('lowpass', 1100, t + q, 0.25, 0.001, 0.04, o.out); } },
  flash: (o, t) => { o.hiss('highpass', 3000, t, 0.4, 0.001, 0.05, o.out); o.hiss('bandpass', 1200, t + 0.03, 0.14, 0.02, 0.4, o.out); },
  engine: (o, t) => { for (let i = 0; i < 16; i++) o.wave('sawtooth', 52 + i * 0.8, t + i * 0.085, 0.16, 0.01, 0.07, o.out, 300); },
  coin: (o, t) => { for (const [q, f] of [[0, 2600], [0.07, 3400], [0.13, 2900]]) o.wave('sine', f, t + q, 0.12, 0.001, 0.12, o.out); },
  water: (o, t) => { o.hiss('lowpass', 900, t, 0.35, 0.05, 0.5, o.out); o.hiss('bandpass', 2200, t + 0.1, 0.1, 0.05, 0.4, o.out); },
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
  private ac?: AudioContext; private players?: Bus; private noise!: AudioBuffer; private tune = ''; private timer = 0; private step = 0; private at = 0;
  get on() { return soundEnabled(); }
  private ready(): boolean {
    if (!this.on) return false;
    const k = ensure(); if (!k) return false;
    if (this.ac !== k.ac) { // the scene sits at the same desk as everything else: its noises on the effects line, its tune where the band plays
      const fx = bus('fx'), band = this.players = bus('band'); if (!fx || !band) return false;
      this.ac = k.ac; this.out = k.ac.createGain(); this.out.gain.value = 0.55; this.out.connect(fx.dry); this.band = k.ac.createGain(); this.band.gain.value = 0.5; this.band.connect(band.dry); this.noise = k.noise;
      void load();
    }
    return true;
  }
  private env(t: number, peak: number, up: number, down: number, to: AudioNode) { const g = this.ac!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + up + down); g.connect(to); return g; }
  wave(type: OscillatorType, f: number, t: number, peak: number, up: number, down: number, to: AudioNode, low = 0, end = 0) {
    const o = this.ac!.createOscillator(), g = this.env(t, peak, up, down, to); o.type = type; o.frequency.setValueAtTime(f, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + down);
    if (low) { const q = this.ac!.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(low, t); q.frequency.exponentialRampToValueAtTime(Math.max(120, low * 0.25), t + down); o.connect(q).connect(g); } else o.connect(g);
    o.start(t); o.stop(t + up + down + 0.05);
  }
  hiss(type: BiquadFilterType, f: number, t: number, peak: number, up: number, down: number, to: AudioNode, q = 0.8) { const s = this.ac!.createBufferSource(), b = this.ac!.createBiquadFilter(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(this.env(t, peak, up, down, to)); s.start(t, Math.random() * 0.5); s.stop(t + up + down + 0.05); }
  // the band's own instruments, once they are unpacked; until then, plain waves
  bass(m: number, t: number, v: number) { if (bandIn()) { note('bass', m, t, 0.5, { vel: Math.min(1, v * 2), to: this.players }); return; } this.wave('triangle', hz(m), t, v, 0.008, 0.42, this.band, 900); this.wave('sine', hz(m), t, v * 0.6, 0.006, 0.3, this.band); }
  pluck(m: number, t: number, v: number) { if (bandIn()) { note('piano', m, t, 0.3, { vel: Math.min(1, 0.35 + v * 3), to: this.players }); return; } this.wave('sawtooth', hz(m), t, v, 0.005, 0.17, this.band, 1700); }
  bow(m: number, t: number, v: number, d: number) { if (bandIn()) { note('cellos', m, t, d * 0.8, { vel: Math.min(1, 0.3 + v * 8), to: this.players }); return; } for (const x of [-0.06, 0.05]) this.wave('sawtooth', hz(m + x), t, v, d * 0.35, d * 0.75, this.band, 1000); }

  play(name: string, n = 0) { if (!this.ready()) return; try { FX[name]?.(this, this.ac!.currentTime, n); } catch { /* a browser without the nodes: no sound, no harm */ } }
  /** Changes the tune. The same one again goes on without a break. */
  music(name: string) { if (name === this.tune && (this.timer || !name)) return; this.tune = name; this.stop(); hush(!!TUNES[name] && this.on); if (!TUNES[name] || !this.ready()) return; this.step = 0; this.at = this.ac!.currentTime + 0.06; this.timer = window.setInterval(() => this.tick(), 40); }
  private tick() { const m = TUNES[this.tune], now = this.ac!.currentTime; if (!m || document.hidden) return; while (this.at < now + 0.18) { if (this.at < now - 0.3) this.at = now + 0.03; try { m.play(this, this.step, this.at); } catch { /* as above */ } this.step = (this.step + 1) % m.steps; this.at += 30 / m.bpm; } }
  private stop() { clearInterval(this.timer); this.timer = 0; }
  toggle(on = !this.on) { setSoundEnabled(on); if (on) this.music(this.tune); else this.stop(); return on; }
}
export const room = new Room();
