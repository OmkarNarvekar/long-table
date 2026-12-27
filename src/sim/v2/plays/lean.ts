// Leaning on a man. He is somebody in particular, and what he is like decides what he is afraid of. Each thing you try tells you a
// little about him. There is a point at which he'll do it and a point past which he can't do anything, and they are different for
// each man. You choose when to ask.
import { labelOf, pickVictim } from '../../jobs';
import { He, nm } from '../../text';
import { loyalty, remember } from '../../world';
import { castOf } from '../casting';
import { loose } from '../after';
import { BROKE, COMPANY, EASED, FEARS, LAUGHED_AT, PAID, PART, SAT, TOUCH, WORDS, type Fear } from '../data/lean';
import { work } from '../heard';
import { anew, has, isAlive, lim, me, P, skill, type Person } from '../kit';
import { able, type End, type Opt, type Play, type Table } from './kit';

export interface Lean { who?: number; fear: Fear; heat: number; need: number; edge: number; round: number; tried: Fear[]; told?: Fear; laughed: number; look: Fear[] }
const ALL = Object.keys(TOUCH) as Fear[], ROUNDS = 6;
/** The lines are written about a man. When it is a woman they are turned, all but what is said out loud. */
export function as(p: Person | undefined, s: string): string {
  if (p?.sex !== 'f') return s;
  return s.split('"').map((x, i) => (i % 2 ? x : x.replace(/\bhis wife/g, 'her husband').replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bHis\b/g, 'Her').replace(/\bhis\b/g, 'her').replace(/\bhim\b/g, 'her').replace(/\bhimself\b/g, 'herself'))).join('"');
}
export function fearOf(p: Person | undefined, n: number): Fear { const t = p?.traits.find((x) => FEARS[x]); return (t && FEARS[t]) || ALL[Math.abs(n) % ALL.length]; }
const strength = (t: Table) => 0.72 + t.base * 0.4 + (skill(me(t.w), 'presence') - 9) * 0.02 + able(t, 'muscle') * 0.04;
const word = (n: number) => WORDS.find(([k]) => n >= k)![1];
function asks(t: Table, s: Lean): End | void {
  const p = P(t.w, s.who), mem = (w: number) => { if (p && isAlive(p)) remember(t.w, p.id, me(t.w).id, { kind: 'dread', act: 'threatened', w }); };
  if (s.heat < s.need - 16) { s.laughed++; s.need += 7; t.met('silence'); t.say(as(p, anew(t.c, 'v2:laughed', LAUGHED_AT))); if (s.laughed >= 2) return { end: 'home', said: as(p, 'He held the door open for you. He was still smiling when he shut it.') }; return; }
  if (s.heat < s.need) { t.say(as(p, anew(t.c, 'v2:part', PART))); mem(8); return { end: 'won', pay: lim(s.heat / s.need, 0.3, 0.85) }; }
  if (s.heat < s.edge) {
    t.say(as(p, anew(t.c, 'v2:paid', PAID))); mem(12); const quiet = t.knows('door'); t.met('door');
    if (p && isAlive(p) && !quiet && t.c.rng.chance(0.16 + (loyalty(t.w, p.id, me(t.w).id) < -20 ? 0.12 : 0))) loose(t.c, 'face', p.id, labelOf(t.job), t.job.hood, 0); return { end: 'won', pay: 1 };
  }
  t.say(as(p, anew(t.c, 'v2:broke', BROKE))); t.met('faces'); mem(20); t.louder(24); if (p && isAlive(p)) { loose(t.c, 'face', p.id, labelOf(t.job), t.job.hood, 0); t.mark(`${nm(p)} hasn't been to work since. ${He(p)} has told the doctor why.`); }
  return { end: 'won', pay: 0.45 };
}
export const lean = {
  begin(t) {
    const { rng } = t.c, f = work(t.w).faces[t.job.id], alive = (id?: number) => { const p = P(t.w, id); return p && isAlive(p) && p.id !== me(t.w).id && !t.job.crew.includes(p.id) ? p : undefined; };
    const p = alive(t.job.target) ?? alive(f?.loser) ?? castOf(t.w, t.job, 'mark') ?? pickVictim(t.c, t.job.hood, 'civilian'), fear = fearOf(p, t.job.id);
    const tough = (p ? (skill(p, 'nerve') - 8) * 1.6 : 0) + (p && has(p, 'fearless') ? 12 : 0) - (p && has(p, 'coward') ? 12 : 0), need = lim(54 + tough + rng.int(-5, 6), 34, 78);
    return { who: p?.id, fear, heat: p ? lim(8 - loyalty(t.w, p.id, me(t.w).id) / 12 + (t.w.rels[`${p.id}>${me(t.w).id}`]?.f?.fear ?? 0) / 4, 0, 30) : 8, need, edge: lim(need + rng.int(17, 26), need + 14, 97), round: 0, tried: [], laughed: 0, told: (f?.seen ?? 0) > 0 || f?.known ? fear : undefined, look: rng.shuffle([fear, ...rng.shuffle(ALL.filter((q) => q !== fear)).slice(0, 3)]) };
  },
  view(t, s) {
    const p = P(t.w, s.who), over = s.round >= ROUNDS, opts: Opt[] = [];
    if (!over) { for (const f of s.look) if (!s.tried.includes(f)) opts.push({ key: `on:${f}`, label: as(p, TOUCH[f].label), hint: as(p, TOUCH[f].hint) }); if (s.look.every((f) => s.tried.includes(f))) opts.push({ key: `on:${s.fear}`, label: 'The same again, harder', hint: as(p, 'He knows that you know.') }); opts.push({ key: 'sit', label: 'Sit there, and say nothing', hint: 'It works slowly, and you\'ll see something.' }); if (s.heat > 40) opts.push({ key: 'ease', label: as(p, 'Let him breathe'), hint: as(p, 'He\'s no use to you in pieces.') }); }
    opts.push({ key: 'ask', label: as(p, 'Ask him for it'), hint: as(p, over ? 'Now, whatever he says.' : 'You think that he\'s ready.') });
    if (over) opts.push({ key: 'go', label: 'Leave it, and go', hint: 'By the back.' });
    return { text: over ? COMPANY : as(p, s.round ? `${word(s.heat)}. ${s.heat > 60 ? 'He\'s holding on to the table.' : s.heat > 30 ? 'He keeps looking at the door.' : 'He hasn\'t taken his hat off.'}` : `${p ? nm(p) : 'He'} let you in, because you had your foot there. He has asked what this is about, and he knows what it's about.`),
      board: { kind: 'lean' as const, who: s.who, heat: Math.round(s.heat), word: as(p, word(s.heat)), left: Math.max(0, ROUNDS - s.round), band: t.knows('faces') ? { from: Math.round(s.need), to: Math.round(s.edge) } : undefined, tell: s.told ? as(p, TOUCH[s.told].tell) : undefined, tried: s.tried.map((f) => ({ key: f, hit: f === s.fear })) }, opts };
  },
  act(t, s, k) {
    const { rng } = t.c, p = P(t.w, s.who), [op, arg] = k.split(':'), over = s.round >= ROUNDS, power = strength(t);
    if (op === 'ask') return asks(t, s) ?? (over ? { end: 'home', said: 'You went down one lot of stairs while somebody came up the other.' } : undefined);
    if (over) return op === 'go' ? { end: 'home', said: as(p, 'You went out by the back, and he held the coats for you.') } : undefined;
    if (op === 'on') {
      const f = arg as Fear; if (!TOUCH[f] || !(s.look.includes(f) || f === s.fear)) return; const hit = f === s.fear, again = s.tried.includes(f); if (!again) s.tried.push(f);
      s.heat = lim(s.heat + (hit ? rng.int(24, 33) * (again ? 0.6 : 1) : rng.int(3, 12)) * power); if (!hit) s.need = Math.min(s.edge - 8, s.need + 2); t.say(as(p, anew(t.c, `v2:lean:${f}:${hit ? 'y' : 'n'}`, hit ? TOUCH[f].hit : TOUCH[f].miss))); if (f === 'pain') t.louder(6); t.louder(3);
    } else if (op === 'sit') { s.heat = lim(s.heat + (t.knows('silence') ? 16 : 8) * power); s.told = s.fear; t.met('silence'); t.say(as(p, anew(t.c, 'v2:sat', SAT))); }
    else if (op === 'ease') { s.heat = lim(s.heat - rng.int(13, 19)); t.met('faces'); t.say(as(p, anew(t.c, 'v2:eased', EASED))); } else return;
    s.round++; t.later(0.5); if (s.round === ROUNDS) t.louder(10);
  },
  best(t, s) {
    const seen = t.knows('faces') ? s.need + 2 : 60, most = t.knows('faces') ? s.edge - 3 : 80; if (s.round >= ROUNDS) return s.heat > 34 ? 'ask' : 'go'; if (s.heat >= seen && s.heat < most) return 'ask'; if (s.heat >= most) return 'ease';
    if (!s.told) return 'sit'; if (!s.tried.includes(s.told)) return `on:${s.told}`; return s.heat > 45 ? 'sit' : s.look.every((f) => s.tried.includes(f)) ? `on:${s.fear}` : 'sit';
  },
} satisfies Play<Lean>;
