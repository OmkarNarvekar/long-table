#!/usr/bin/env node
// Builds src/ui/audio/bank.gen.ts: the recorded instruments that the music and the effects are played on.
//
// The recordings are the Versilian Studios Chamber Orchestra 2, Community Edition (https://github.com/sgossner/VSCO-2-CE),
// which its makers gave to the public domain (CC0 1.0). Nothing of it is kept in this repo but the few notes chosen below,
// cut short, made mono and packed as MP3 inside the one generated file.
//
//   git clone --filter=blob:none --no-checkout --depth 1 https://github.com/sgossner/VSCO-2-CE /tmp/vsco
//   node scripts/sound-bank.mjs /tmp/vsco
//
// It needs git and ffmpeg. It fetches only the files it uses, finds the true pitch of every note by listening to it (the
// library's octave names are not all alike), finds a stretch of each held note that can go round and round without a seam,
// and prints what it made.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SR = 32000, src = process.argv[2], out = new URL('../src/ui/audio/bank.gen.ts', import.meta.url).pathname;
if (!src) { console.error('usage: node scripts/sound-bank.mjs <a checkout of VSCO-2-CE>'); process.exit(1); }
const tmp = mkdtempSync(join(tmpdir(), 'bank-'));

/** An instrument: where its notes are, how long to keep of each, and whether a held note goes round. */
const INSTRUMENTS = {
  piano: { dir: 'Keys/Upright Nr1', files: ['G1', 'C2', 'G2', 'C3', 'G3', 'C4', 'G4', 'C5', 'G5', 'C6', 'G6', 'C7'].map((n) => `UR1_${n}_mf_RR1.wav`), keep: 3.4, kbps: 48 },
  bass: { dir: 'Strings/Solo Contrabass/Pizz', files: ['E0', 'G0', 'A#0', 'D1', 'F#1', 'A1', 'C#2', 'E2', 'G#2'].map((n) => `BKCtbss_Pizz_${n}_v1_rr1.wav`), keep: 2.2, kbps: 40, up: 1 },
  trumpet: { dir: 'Brass/Trumpet/harmonM-sus', files: ['A#2', 'C3', 'D#3', 'G#3', 'A#3', 'D4', 'F4', 'A4'].map((n) => `Sum_SHTrumpet_harmonM-sus_${n}_v1_rr1.wav`), loop: true, kbps: 48 },
  clarinet: { dir: 'Woodwinds/Clarinet/susLong', files: ['D2', 'A#2', 'D3', 'F3', 'A#3', 'D4', 'F4', 'A#4', 'D5'].map((n) => `DCClar_susLong_${n}_v2_rr1_sum.wav`), loop: true, kbps: 40 },
  tuba: { dir: 'Brass/Tuba/stac', files: ['A#0', 'D#1', 'A#1', 'D2', 'A#2'].map((n) => `Tuba3_stac_${n}_v2_rr1_Sum.wav`), keep: 1.1, kbps: 40 },
  violin: { dir: 'Strings/Solo Violin/Arco Vib', files: ['G3', 'C4', 'E4', 'A4', 'C5', 'E5', 'A5', 'C6'].map((n) => `LLVln_ArcoVib_${n}_f.wav`), loop: true, kbps: 48 },
  cellos: { dir: 'Strings/Cello Section/susvib', files: ['C1', 'G1', 'D2', 'A2', 'E3', 'B3'].map((n) => `susvib_${n}_v1_1.wav`), loop: true, kbps: 40 },
  violins: { dir: 'Strings/Violin Section/susVib', files: ['G2', 'D3', 'A3', 'E4', 'B4', 'D5'].map((n) => `VlnEns_susVib_${n}_v1.wav`), loop: true, kbps: 48 },
  organ: { dir: 'Keys/Organ/Quiet', files: ['NT5_PedalQuiet_070_rr1.wav', 'NT5_PedalQuiet_082_rr1.wav', ...[125, 137, 149, 161, 173].map((n) => `NT5_Man3Quiet_${n}_rr1.wav`)], loop: true, kbps: 40 },
  harp: { dir: 'Strings/Harp', files: ['D2', 'A2', 'E3', 'B3', 'F4', 'C5', 'G5', 'D6'].map((n) => `KSHarp_${n}_mf.wav`), keep: 2.6, kbps: 40 },
  glock: { dir: 'Percussion/Glock', files: ['G4', 'C5', 'G5', 'C6', 'G6'].map((n) => `glock_medium_${n}.wav`), keep: 1.6, kbps: 48 },
};
/** Things that are struck once and have no note to speak of. */
const HITS = {
  snare: ['VSCO 1 Percussion/drums/snare/OldSnare/snare_mf.wav', 0.5], ghost: ['VSCO 1 Percussion/drums/snare/OldSnare/snare_pp.wav', 0.35], rim: ['VSCO 1 Percussion/drums/snare/OldSnare/snare_rim.wav', 0.3],
  crack: ['VSCO 1 Percussion/drums/snare/drum1/snare1_rimshot_fff_1.wav', 0.7], click: ['VSCO 1 Percussion/drums/snare/drum1/snare1_click.wav', 0.2],
  kick: ['VSCO 1 Percussion/drums/bass/bdrum_muted_mp_1.wav', 0.6], boom: ['VSCO 1 Percussion/drums/bass/bdrum_fff_1.wav', 2.4],
  timp: ['Percussion/Timpani/Timpani2_Hit_v3_rr1_Sum.wav', 2.2], roll: ['Percussion/Timpani/Rolls/Timpani3_Roll_v3_rr1_Sum.wav', 3.2],
  ride: ['VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_woodmall_p.wav', 1.6], swell: ['VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_roll2_cresc.wav', 3.6], crash: ['VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_mp_loose.wav', 2.6],
  gong: ['Miscellania Raw/Misc 1/cymb_gong.wav', 4], ting: ['Percussion/temp/Triangle6-Hit_v1_rr1_Sum.wav', 1.6],
  glass: ['Miscellania Raw/Misc 1/glass_break2.wav', 1.4], glass2: ['Miscellania Raw/Misc 1/glass_break5.wav', 1.4],
  clang: ['Miscellania Raw/Misc 1/metal_hit1.wav', 1.8], clank: ['Miscellania Raw/Misc 1/metal_hit5.wav', 1.2], chain: ['Miscellania Raw/Misc 1/chain_grind.wav', 1.8], scrape: ['Miscellania Raw/Misc 1/brick_scrape.wav', 1.2],
};

const git = (...a) => execFileSync('git', ['-C', src, ...a], { maxBuffer: 1 << 28 });
const all = [...Object.values(INSTRUMENTS).flatMap((i) => i.files.map((f) => `${i.dir}/${f}`)), ...Object.values(HITS).map((h) => h[0])];
git('checkout', 'HEAD', '--', ...all);
const commit = git('rev-parse', 'HEAD').toString().trim();

function read(path) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', join(src, path), '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  const x = new Float32Array(b.buffer, b.byteOffset, b.byteLength >> 2).slice();
  let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
  let i = 0; while (i < x.length && Math.abs(x[i]) < peak * 0.012) i++;
  return x.subarray(Math.max(0, i - 32)); // from just before it speaks
}
function mp3(x, kbps) {
  const raw = join(tmp, 'x.f32'), f = join(tmp, 'x.mp3');
  writeFileSync(raw, Buffer.from(x.buffer, x.byteOffset, x.byteLength));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', raw, '-c:a', 'libmp3lame', '-b:a', `${kbps}k`, '-write_xing', '0', '-id3v2_version', '0', f]);
  return readFileSync(f).toString('base64');
}
function level(x, to = 0.8) { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= to / p; return x; }
function fade(x, s) { const n = Math.min(x.length, Math.round(s * SR)); for (let i = 0; i < n; i++) { const w = i / n; x[x.length - n + i] *= Math.cos(w * Math.PI / 2) ** 2; } return x; }

/** The note it is, as a MIDI number with a fraction, by the way the wave repeats (YIN). */
function pitch(x, near) {
  const from = Math.min(Math.round(0.25 * SR), x.length >> 2), W = Math.min(Math.round(0.28 * SR), (x.length - from) >> 1), max = Math.min(W, Math.round(SR / 24));
  const d = new Float64Array(max + 1);
  for (let tau = 1; tau <= max; tau++) { let s = 0; for (let i = 0; i < W; i++) { const q = x[from + i] - x[from + i + tau]; s += q * q; } d[tau] = s; }
  let run = 0; const n = new Float64Array(max + 1); n[0] = 1;
  for (let tau = 1; tau <= max; tau++) { run += d[tau]; n[tau] = d[tau] * tau / (run || 1); }
  let best = -1;
  // when the file says what it is, look only round there: a plucked bass is easily heard an octave out
  if (near !== undefined) { const lo = Math.max(2, Math.floor(SR / (440 * 2 ** ((near + 1.2 - 69) / 12)))), hi = Math.min(max - 1, Math.ceil(SR / (440 * 2 ** ((near - 1.2 - 69) / 12)))); best = lo; for (let tau = lo; tau <= hi; tau++) if (n[tau] < n[best]) best = tau; }
  else for (let tau = Math.round(SR / 4400); tau < max; tau++) if (n[tau] < 0.12 && n[tau] <= n[tau + 1]) { best = tau; break; }
  if (best < 0) { best = 2; for (let tau = Math.round(SR / 4400); tau < max; tau++) if (n[tau] < n[best]) best = tau; }
  const a = n[best - 1], b = n[best], c = n[best + 1], fine = best + (a - c) / (2 * (a - 2 * b + c) || 1);
  return 69 + 12 * Math.log2(SR / fine / 440);
}
/** A held note, cut so that a stretch of it can go round: where the stretch begins and ends, and the note with a little of the beginning on the end. */
function round(x, period) {
  const a = Math.round(0.7 * SR), X = Math.round(0.09 * SR), win = Math.round(Math.max(0.03 * SR, 3 * period));
  let best = 0, at = 0;
  for (let b = a + Math.round(1.5 * SR); b < Math.min(x.length - win - X, a + Math.round(2.3 * SR)); b++) {
    let s = 0, e1 = 0, e2 = 0;
    for (let i = 0; i < win; i += 2) { s += x[a + i] * x[b + i]; e1 += x[a + i] ** 2; e2 += x[b + i] ** 2; }
    const c = s / Math.sqrt(e1 * e2 || 1) - Math.abs(Math.log(e1 / (e2 || 1))) * 0.1;
    if (c > best) { best = c; at = b; }
  }
  if (!at) return undefined;
  const pad = Math.round(0.12 * SR), y = new Float32Array(at + pad);
  y.set(x.subarray(0, at));
  for (let i = 0; i < X; i++) { const w = i / X; y[at - X + i] = x[at - X + i] * Math.cos(w * Math.PI / 2) + x[a - X + i] * Math.sin(w * Math.PI / 2); }
  y.set(x.subarray(a, a + pad), at);
  return { y, a: a / SR, b: at / SR, fit: best };
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
let text = `// Made by scripts/sound-bank.mjs. Do not edit: run the script again.\n// The recordings are from the Versilian Studios Chamber Orchestra 2, Community Edition (github.com/sgossner/VSCO-2-CE, commit ${commit.slice(0, 10)}),\n// which is in the public domain (CC0 1.0). Each note here is cut short, mono, ${SR} Hz, MP3.\n\n/** A note: what it is (MIDI, with a fraction), where a held one goes round (seconds), and the sound itself. */\nexport interface Note { n: number; a?: number; b?: number; d: string }\n\nexport const BANK: Record<string, Note[]> = {\n`;
let bytes = 0;
for (const [name, ins] of Object.entries(INSTRUMENTS)) {
  text += `  ${name}: [\n`;
  for (const f of ins.files) {
    let x = read(`${ins.dir}/${f}`);
    const said = /_([A-G]#?)(\d)[_.]/.exec(f), org = /_(\d{3})_/.exec(f);
    const near = ins.up !== undefined && said ? NAMES.indexOf(said[1]) + 12 * (Number(said[2]) + 1 + ins.up) : org ? Number(org[1]) - 86 + (f.includes('Pedal') ? 58 : 0) : undefined;
    const n = pitch(x, near);
    let a, b, note = '';
    if (ins.loop) {
      const r = round(x, SR / (440 * 2 ** ((n - 69) / 12)));
      if (!r) throw new Error(`no loop in ${f}`);
      x = r.y; a = r.a; b = r.b; note = ` loop ${a.toFixed(2)}-${b.toFixed(2)} fit ${r.fit.toFixed(3)}`;
    } else x = fade(x.slice(0, Math.round(ins.keep * SR)), Math.min(0.5, ins.keep / 3));
    const d = mp3(level(x), ins.kbps);
    bytes += d.length;
    const pc = NAMES[((Math.round(n) % 12) + 12) % 12];
    console.log(`${name.padEnd(9)} ${f.padEnd(44)} ${n.toFixed(2).padStart(6)} ${pc}${Math.floor(Math.round(n) / 12) - 1}${said && said[1] !== pc ? '  NOT AS NAMED' : ''} ${(x.length / SR).toFixed(1)}s${note}`);
    text += `    { n: ${n.toFixed(2)}, ${a ? `a: ${a.toFixed(4)}, b: ${b.toFixed(4)}, ` : ''}d: '${d}' },\n`;
  }
  text += '  ],\n';
}
text += '};\n\n/** Things struck once. */\nexport const HITS: Record<string, string> = {\n';
for (const [name, [path, keep]] of Object.entries(HITS)) {
  const x = read(path), d = mp3(level(fade(x.slice(0, Math.round(keep * SR)), keep / 3)), 48);
  bytes += d.length;
  console.log(`hit       ${name.padEnd(8)} ${(Math.min(x.length / SR, keep)).toFixed(1)}s`);
  text += `  ${name}: '${d}',\n`;
}
text += '};\n';
writeFileSync(out, text);
console.log(`${out}: ${(bytes / 1e6).toFixed(2)} MB`);
