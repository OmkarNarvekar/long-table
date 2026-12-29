// Holding a line until it gets light. There are places to stand and not enough men, and every hour somebody comes to one of them. You
// hear them first, from a long way off, and you can be wrong about where. Standing there wears a man down, and being pushed wears him
// down faster. Between hours you do one thing: move them, or feed them, or go out and talk.
import { JOB } from '../../data/jobs';
import { He, nm, him, he } from '../../text';
import { COFFEE, COMERS, LIGHT, NERVE_WORD, OUT, OUT_BAD, PLACES, ROOM_OUT, ROOM_OUT_BAD, QUIET, SPOKE, SPOKE_BAD, type Scene } from '../data/hold';
import { work } from '../heard';
import { anew, has, isAlive, lim, me, skill, type Person } from '../kit';
import { tradeLevel } from '../../trades';
import type { End, Opt, Play, Table } from './kit';

export interface Hold { scene: Scene; posts: { name: string; lost?: boolean }[]; at: Record<number, number>; nerve: Record<number, number>; hour: number; coming: { post: number; heard: number; who: number; soft?: number; feint?: number }; did?: boolean; pick?: number }
const HOURS = 5;
const stern = (p: Person) => 11 + (skill(p, 'nerve') - 8) * 0.9 + tradeLevel(p, 'muscle') * 4 + tradeLevel(p, 'gun') * 2 + (has(p, 'robust') ? 3 : 0) - (has(p, 'sickly') ? 3 : 0);
const manned = (t: Table, s: Hold, i: number) => t.men.filter((p) => s.at[p.id] === i);
const weight = (t: Table, s: Hold, i: number) => manned(t, s, i).reduce((n, p) => n + stern(p) * (0.35 + (s.nerve[p.id] ?? 60) / 125), 0) * (t.knows('doorway') ? 1.22 : 1) + (manned(t, s, i).length ? 4 + t.base * 12 : 0);
const push = (t: Table, s: Hold) => { const x = COMERS[s.scene][s.coming.who]; return (x.push * 0.62 + s.hour * 2.2) * (1 - (s.coming.soft ?? 0)) * (0.72 + Math.min(4, t.men.length) * 0.12); };
const holds = (t: Table, s: Hold, i: number) => (manned(t, s, i).length ? lim(0.5 + (weight(t, s, i) - push(t, s)) * 0.032, 0.04, 0.97) : 0);
function comes(t: Table, s: Hold): Hold['coming'] {
  const { rng } = t.c, open = s.posts.map((p, i) => (p.lost ? -1 : i)).filter((i) => i >= 0), post = rng.pick(open), looked = work(t.w).faces[t.job.id]?.known, ear = t.knows('boots') || looked ? 1 : 0.72 + (t.men.some((p) => tradeLevel(p, 'eyes') > 0) ? 0.18 : 0);
  const heard = open.length > 1 && !rng.chance(ear) ? rng.pick(open.filter((i) => i !== post)) : post, who = lim(Math.floor(s.hour / 2) + rng.int(-1, 1), 0, 2); return { post, heard, who };
}
const speaks = (t: Table) => lim(0.45 + (skill(me(t.w), 'presence') - 8) * 0.05, 0.12, 0.95), meets = (t: Table) => lim(0.4 + t.base * 0.2 + (skill(me(t.w), 'presence') + skill(me(t.w), 'nerve') - 17) * 0.03, 0.1, 0.92);
const all = (s: Hold, t: Table, n: number) => { for (const p of t.men) s.nerve[p.id] = lim((s.nerve[p.id] ?? 60) + n); };

export const hold = {
  begin(t) {
    const scene = JOB[t.job.def].scene ?? 'street', n = Math.min(3, Math.max(1, t.men.length)), s: Hold = { scene, posts: PLACES[scene].slice(0, n).map((name) => ({ name })), at: {}, nerve: {}, hour: 0, coming: { post: 0, heard: 0, who: 0 } };
    t.men.forEach((p, i) => { s.at[p.id] = i % n; s.nerve[p.id] = lim(62 + (skill(p, 'nerve') - 9) * 3 + (has(p, 'fearless') ? 14 : 0) - (has(p, 'coward') ? 20 : 0) + (has(p, 'veteran') ? 8 : 0), 25, 98); });
    s.coming = comes(t, s); return s;
  },
  view(t, s) {
    const x = COMERS[s.scene][s.coming.who], opts: Opt[] = [], live = s.posts.map((p, i) => ({ ...p, i })).filter((p) => !p.lost);
    opts.push({ key: 'stand', label: 'Let them come', hint: 'Everybody stays where he is for the next hour.', p: holds(t, s, s.coming.heard) || 0.02 });
    if (!s.did) opts.push({ key: 'coffee', label: 'See that they get something hot', hint: 'Everybody feels better for it.' }, { key: 'speak', label: 'Say a few words', hint: 'It might be what they need, or it might be a speech.', p: speaks(t) }, { key: 'meet', label: JOB[t.job.def].scene === 'room' ? 'Get between them yourself' : 'Go out and meet them', hint: JOB[t.job.def].scene === 'room' ? 'On your own, with your hands empty. It takes some of the push out of it.' : 'On your own, in the road. It takes some of the push out of it.', p: meets(t) });
    if (live.length > 1) for (const p of t.men) for (const q of live) if (s.at[p.id] !== q.i) opts.push({ key: `put:${p.id}:${q.i}`, label: `${p.id === me(t.w).id ? 'You' : p.first} to ${q.name.replace(/^The/, 'the')}`, hint: '' });
    return {
      text: `You can hear ${x.far}${s.posts.length > 1 ? `. It's coming from ${s.posts[s.coming.heard].name.replace(/^The/, 'the')}, or it sounds like it` : ''}.${s.did ? ' You\'ve done what you can this hour.' : ''}`,
      board: { kind: 'hold' as const, hour: s.hour, hours: HOURS, heard: s.coming.heard, sure: t.knows('boots') || !!work(t.w).faces[t.job.id]?.known, posts: s.posts.map((p, i) => ({ name: p.name, lost: !!p.lost, men: manned(t, s, i).map((q) => ({ id: q.id, n: Math.round(s.nerve[q.id] ?? 60), word: NERVE_WORD.find(([k]) => (s.nerve[q.id] ?? 60) >= k)![1] })), p: p.lost ? undefined : holds(t, s, i) })), did: !!s.did },
      opts,
    };
  },
  act(t, s, k): End | void {
    const { rng } = t.c, [op, a, b] = k.split(':'), x = COMERS[s.scene][s.coming.who];
    if (op === 'put') { const id = Number(a), i = Number(b); if (t.men.some((p) => p.id === id) && s.posts[i] && !s.posts[i].lost) s.at[id] = i; return; }
    if (op === 'coffee' && !s.did) { s.did = true; all(s, t, t.knows('coffee') ? 22 : 11); t.met('coffee'); t.say(anew(t.c, 'v2:coffee', COFFEE)); return; }
    if (op === 'speak' && !s.did) { s.did = true; const ok = rng.chance(speaks(t)); all(s, t, ok ? 19 : -7); t.say(anew(t.c, `v2:spoke${ok}`, ok ? SPOKE : SPOKE_BAD)); return; }
    if (op === 'meet' && !s.did) { s.did = true; if (rng.chance(meets(t))) { s.coming.soft = 0.42; t.say(JOB[t.job.def].scene === 'room' ? anew(t.c, 'v2:outr', ROOM_OUT) : anew(t.c, 'v2:out', OUT)); } else { const p = me(t.w); p.health = Math.max(25, p.health - rng.int(6, 16)); s.nerve[p.id] = lim((s.nerve[p.id] ?? 60) - 15); t.say(anew(t.c, 'v2:outbad', JOB[t.job.def].scene === 'room' ? ROOM_OUT_BAD : OUT_BAD)); } return; }
    if (op !== 'stand') return;
    const i = s.coming.post, here = manned(t, s, i), P0 = s.posts[i]; t.later(1);
    if (s.coming.heard !== i) { t.met('boots'); t.say(`It was ${P0.name.replace(/^The/, 'the')}, all the time.`); }
    const p = here.length ? holds(t, s, i) : 0, ok = rng.chance(p); if (p < 0.8) t.met('doorway'); t.say(`${x.near} ${ok ? x.held : x.lost}`); t.louder(ok ? 5 : 15);
    for (const q of t.men) s.nerve[q.id] = lim((s.nerve[q.id] ?? 60) - (here.includes(q) ? (ok ? 11 : 26) : 7));
    if (!ok) { P0.lost = true; const q = here.length ? rng.pick(here) : undefined; if (q && rng.chance(0.5)) { q.health = Math.max(20, q.health - rng.int(10, 26)); t.mark(q.id === me(t.w).id ? 'You were hurt, holding a door.' : `${nm(q)} was hurt. ${He(q)} was still standing there when you got to ${him(q)}.`.replace('to him', q.sex === 'f' ? 'to her' : 'to him')); } }
    else if (s.posts.length > 1) { const other = rng.pick(s.posts.filter((q, j) => j !== i && !q.lost)); if (other) t.say(anew(t.c, 'v2:quietpost', QUIET).replace('{p}', other.name.replace(/^The/, 'the'))); }
    const left = s.posts.map((q, j) => (q.lost ? -1 : j)).filter((j) => j >= 0), broke = s.posts.length - left.length;
    if (!left.length || broke >= 2) return { end: 'turn' };
    for (const q of t.men) if (s.posts[s.at[q.id]]?.lost) s.at[q.id] = left[0];
    const runs = t.men.find((q) => q.id !== me(t.w).id && (s.nerve[q.id] ?? 60) < 10); if (runs && isAlive(runs)) { t.say(`${nm(runs)} said that ${he(runs)}'d just go and see about the car. There isn't a car.`.replace('he\'d', runs.sex === 'f' ? 'she\'d' : 'he\'d')); t.job.crew = t.job.crew.filter((id) => id !== runs.id); delete s.at[runs.id]; t.met('coffee'); }
    s.hour++; s.did = false; if (s.hour >= HOURS) { t.say(anew(t.c, 'v2:light', LIGHT)); return { end: 'won', pay: broke ? 0.7 : 1 }; } s.coming = comes(t, s);
  },
  best(t, s) {
    if (!s.did) { const low = t.men.reduce((n, p) => n + (s.nerve[p.id] ?? 60), 0) / t.men.length; if (holds(t, s, s.coming.heard) < 0.7 && meets(t) > 0.55) return 'meet'; if (low < 72) return 'coffee'; }
    const i = s.coming.heard; if (holds(t, s, i) < 0.75) { const p = t.men.filter((q) => s.at[q.id] !== i && (manned(t, s, s.at[q.id]).length > 1 || t.knows('boots') || !manned(t, s, i).length)).sort((a, b) => stern(b) - stern(a))[0]; if (p) return `put:${p.id}:${i}`; } return 'stand';
  },
} satisfies Play<Hold>;
