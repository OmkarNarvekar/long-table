// Standing under somebody else's umbrella. It has terms: so many telephone calls a year, and sometimes your friends as well as your money.
import { evOpt as opt } from '../../events';
import { Live, type LiveDef } from '../../cards/live';
import type { Stage } from '../../cards/stage';
import { OutfitPart } from '../../directors/parts';
import { He, he, nm } from '../../text';
import { remember } from '../../world';
import { director, SubDirector, type Cast, type Word } from '../../director';
import { anew, another, boss, $, cap, known, leads, lim, mine, me, teach, tell, v2, type Ctx, type Outfit, type Part, type World } from '../kit';
import { cover, open, priceOf, umbrellaOf } from '../law';
import { consOf } from '../office';
import { friends, jotCover, weigh } from './state';

export interface Terms { key: string; label: string; hint: string; calls: number; price: number; both?: boolean; says: string }
/** A new sort of bargain is one more row. */
export const TERMS: readonly Terms[] = [
  { key: 'thin', label: 'Two calls a year', hint: 'For when it matters. They\'ll keep count, and so should you.', calls: 2, price: 0.55, says: '"Twice," he said. "So don\'t ring me about a parking ticket."' },
  { key: 'full', label: 'Five calls a year', hint: 'Most years you won\'t need them all. You\'ll have paid for them all.', calls: 5, price: 1.1, says: 'He wrote a telephone number on the inside of a matchbook. "Day or night," he said. "Within reason."' },
  { key: 'both', label: 'Four calls, and they can use your friends', hint: 'It costs very little. Whoever you know, they\'ll know, and they won\'t be careful with them.', calls: 4, price: 0.35, both: true, says: 'He didn\'t talk about money at all. He asked for your address book, and read it, and gave it back open at a page.' },
];
const yours = (w: World) => { const o = mine(w); return o && leads(w, o) ? umbrellaOf(w, o) : undefined; };
/** What's left of it. An old one that never had terms has as many calls as it needs. */
export const callsLeft = (u: { calls?: number; left?: number } | undefined) => (!u ? 0 : u.calls === undefined ? 9 : u.left ?? u.calls);

class Patron extends SubDirector {
  readonly name = 'whoever holds the umbrella';
  hears(c: Ctx, word: Word): Cast | undefined {
    const { w } = c, x = word.about, u = yours(w), from = u && w.outfits[u.from], who = from && (consOf(w, from) ?? boss(w, from)); if (!u || !from || !who || !x) return undefined;
    if (word.what === 'who could') return (x.need === 'raid' || x.need === 'bench') && callsLeft(u) > 0 ? { key: `p:${from.id}`, who: who.id, sure: cover(w, from) + 0.08, t: x.need === 'raid' ? '' : `${nm(who)} rang somebody, and somebody rang the magistrate.`, how: `It's what you pay ${from.name} for. ${u.calls === undefined ? '' : `${callsLeft(u)} ${callsLeft(u) === 1 ? 'call' : 'calls'} left this year.`}`.trim() } : undefined;
    if (word.what !== 'was asked' || x.key !== `p:${from.id}`) return undefined;
    if (u.calls !== undefined) u.left = Math.max(0, callsLeft(u) - 1); jotCover(w, `Used one of the calls to ${from.name}.`); return { t: x.need === 'raid' ? `The telephone rang in the shop downstairs, and nobody ever rings it. "You'll have company at five," somebody said. It was one of ${from.name}'s people. That's what you pay them for.` : u.left === 0 ? 'That was the last one that you had this year.' : '' };
  }
}
export function monthly(c: Ctx) {
  const { w, rng } = c, u = yours(w), from = u && w.outfits[u.from]; if (!u || !from || w.player.auto) return;
  if (u.calls !== undefined && w.day >= (u.turn ?? 0)) { u.left = u.calls; u.turn = w.day + 365; }
  if (u.both && rng.chance(0.14)) { const f = rng.pick(friends(w).filter((q) => q.did.length < 14)); if (f) { weigh(w, f, 1, `Did something for ${from.name}, because you'd said that they could ask`); teach(c, 'cv:both', 'Somebody else has your address book', `${nm(w.people[f.id])} rang to ask if it was really all right. Somebody from ${from.name} had wanted a thing done, and had said your name. It's in the bargain that you made. Everything they ask for is a weight on somebody you know.`); } }
}
/** One of theirs, whom you said you'd keep dry, was in the rain. */
export function letDown(c: Ctx, o: Outfit) { const { w } = c, l = v2(w).law, b = boss(w, o), d = v2(w).deals.find((q) => q.gang === o.id); if (d) d.leash = lim(d.leash - 9); if (b) remember(w, b.id, me(w).id, { kind: 'slight', act: 'v2_cover_wet', w: 9 }); const goes = c.rng.chance(0.45); if (goes) l.umbrellas = l.umbrellas.filter((u) => u.gang !== o.id); known(w, mine(w), 0, -3); tell(c, anew(c, 'v2:wet:title', ['They rang, and nobody answered', 'The rain got in']), `${another(c, 'v2:wet', [`${cap(o.name)} pay you to keep the rain off, and the police went through their place on Friday. You had nobody who could have rung them.`, `What ${o.name} pay you for is a telephone call, an hour before. There wasn't one. They were still eating when the door came in.`, `The police went in to ${o.name} with an axe. They pay you for a name to say at a time like that, and you hadn't one to give them.`])}${b ? ` ${nm(b)} asked what the money was for. ${goes ? `${He(b)} won't be sending any more of it.` : `${He(b)} said it quite nicely, and ${he(b)} will only say it nicely once.`}` : ''}`); }

/** What is being haggled over: whose it would be, and over whom. */
class Bargain extends Live<{ o: Outfit; f: Outfit }> {
  constructor(id: string, def: LiveDef<{ o: Outfit; f: Outfit }>) { super(id, { stamp: 'THE UMBRELLA', art: 'telephone', waits: null, ...def }); }
  protected matter(s: Stage) { const o = mine(s.w), f = s.w.outfits[s.n('from')]; return o && f ? { o, f } : undefined; }
  protected get over() { return { title: 'What they\'d want for it', words: '"Take your time," he said. He looked out of the window, at the sky.' }; }
}
const BARGAINS = [
  new Bargain('v2_umbrella_terms', {
    cast: { from: new OutfitPart() },
    title: 'What they\'d want for it',
    words: (s, { f }) => { const b = consOf(s.w, f) ?? boss(s.w, f); return `${b ? nm(b) : 'He'} knew what you'd come about before you sat down. An umbrella is only a few people who'll pick up a telephone, and each of them will only pick it up so many times. So how many times did you have in mind?`; },
    choices: (s, { o, f }) => [...TERMS.map((t) => opt(t.key, `${t.label}: ${$(round(priceOf(s.w, o, f) * t.price))} a month`, t.hint)), opt('no', 'Think about it', 'It\'ll cost more after a raid.')],
    auto: 'full',
    chosen: (s, { o, f }, k) => { const t = TERMS.find((q) => q.key === k); if (!t) return '"Take your time," he said. He looked out of the window, at the sky.'; sign(s.c, o, f, t); return t.says; },
  }),
];
const round = (n: number) => Math.max(5, Math.round(n / 5) * 5);
export function sign(c: Ctx, o: Outfit, f: Outfit, t: Terms) { const { w } = c, b = boss(w, f); open(w, o, f, round(priceOf(w, o, f) * t.price)); const u = umbrellaOf(w, o); if (u) Object.assign(u, { calls: t.calls, left: t.calls, turn: w.day + 365, both: t.both }); if (b) remember(w, b.id, me(w).id, { kind: 'esteem', act: 'asked_advice', w: 5 }); jotCover(w, `${f.name.charAt(0).toUpperCase()}${f.name.slice(1)} hold one over you: ${t.label.toLowerCase()}.`); }
export const patron: Part = { key: 'patron', wire: () => { director.add(...BARGAINS); director.hire(new Patron()); }, month: monthly };
