// The page that scripts/sound-check.mjs opens: it renders a stretch of music, air or effects without playing it and says how loud it was.
import { machine, needle, offline, setMix } from '../src/ui/audio/engine';
import { direct, fresh, mourn, only, pump, MANNER_NAMES, type Mood } from '../src/ui/audio/score';
import { airTo, airPump, airFresh } from '../src/ui/audio/air';
import { cue, CUES } from '../src/ui/audio/fx';

function wav(b: AudioBuffer): string {
  const n = b.length, ch = b.numberOfChannels, out = new DataView(new ArrayBuffer(44 + n * ch * 2)), w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, b.sampleRate, true); out.setUint32(28, b.sampleRate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * ch * 2, true);
  const d = Array.from({ length: ch }, (_, c) => b.getChannelData(c));
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) out.setInt16(44 + (i * ch + c) * 2, Math.max(-1, Math.min(1, d[c][i])) * 32767, true);
  let s = ''; const u = new Uint8Array(out.buffer); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
function stats(b: AudioBuffer) {
  const d = b.getChannelData(0), e = b.getChannelData(1); let peak = 0, sum = 0, bad = 0, quiet = 0, run = 0;
  for (let i = 0; i < d.length; i++) { const a = Math.max(Math.abs(d[i]), Math.abs(e[i])); if (!Number.isFinite(a)) bad++; if (a > peak) peak = a; sum += d[i] * d[i]; if (a < 0.001) { run++; quiet = Math.max(quiet, run); } else run = 0; }
  return { peak, rms: Math.sqrt(sum / d.length), bad, silence: quiet / b.sampleRate };
}
export interface Ask { kind: 'music' | 'air' | 'fx'; seconds: number; year?: number; seed?: number; mood?: Mood; grief?: boolean; place?: string; month?: number; name?: string; wav?: boolean; manner?: string }
(window as unknown as { render: (a: Ask) => Promise<unknown> }).render = async (a) => {
  setMix({ on: true, all: 0.8, music: 0.7, air: 0.6, fx: 0.8, period: true });
  const b = await offline(a.seconds, () => {
    machine(a.year ?? 1925, 0);
    if (a.kind === 'music') { fresh(); direct({ year: a.year ?? 1925, seed: a.seed ?? 4242, mood: a.mood ?? 'calm' }); if (a.grief) mourn(); only(a.manner); needle(true); for (let t = 0; t < a.seconds; t += 2) pump(t, t + 2); }
    if (a.kind === 'air') { airFresh(); airTo({ place: a.place ?? 'street', year: a.year ?? 1925, month: a.month ?? 5, seed: a.seed ?? 4242, day: 100, running: true }, 0); airPump(0, a.seconds); }
    if (a.kind === 'fx') cue(a.name!, { at: 0.05, year: a.year });
  });
  return { ...stats(b), wav: a.wav ? wav(b) : undefined, cues: Object.keys(CUES), manners: MANNER_NAMES };
};
(window as unknown as { ready: boolean }).ready = true;
