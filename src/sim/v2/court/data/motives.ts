// Why somebody lied. A reason is only the truth when it is true of the people in the case, and the others that are offered beside it are
// about people it could have been. Saying one out loud costs somebody something, for good.
import { hatredOf, remember, ensureIndex, age } from '../../../world';
import { addHeat } from '../../../law';
import { him, memoryLine } from '../../../text';
import { related, wedTo } from '../near';
import type { Memory, Person, World } from '../../../types';
import { free, me, mine, nid, orgs, P, venuesOf, type Ctx } from '../../kit';
import { work } from '../../heard';
import { Motive, Table, fill, num, type Facts } from '../kit';
import { HABITS } from './habits';

const taken = (f: Facts) => [f.w, f.c, f.x, f.da, f.judge, f.b];
/** Somebody who would do for it, the likeliest first. */
function find(c: Ctx, f: Facts, how: (p: Person) => number): Person | undefined {
  const { w } = c, not = taken(f), you = w.player.charId, pool: [Person, number][] = [];
  for (const id of ensureIndex(w).alive) { const p = w.people[id]; if (id === you || not.includes(id) || p.houseId === w.player.houseId || !free(w, p)) continue; const n = how(p); if (n > 0) pool.push([p, n]); }
  return c.rng.weighted(pool, ([, n]) => n)?.[0];
}
/** One of the witness's own. They don't have to be paid, frightened or drawn from memory. */
const kin = (w: World, f: Facts, p: Person | undefined) => related(w, w.people[f.w], p);
const hates = (w: World, a: Person, b: number) => { const r = w.rels[`${a.id}>${b}`]; return r ? hatredOf(r) : 0; };
const named = (c: Ctx, who: number | undefined, act = 'v2_court_named', w = 8) => { const p = P(c.w, who); if (p && p.id !== c.w.player.charId) remember(c.w, p.id, me(c.w).id, { kind: 'slight', act, w }); };

class Paid extends Motive {
  readonly paper = { name: 'Bank slip', text: '{w}. {Bribe}, in cash, {D+6}. Handed in at the counter by {o}.' };
  readonly says = '{o} paid for it.';
  readonly spills = ['{Bribe}. That\'s what it was. {o} said that nobody would get hurt.', '{o} was in the fourth row, and then wasn\'t.'] as const;
  so(c: Ctx, f: Facts) { const o = find(c, f, (p) => (kin(c.w, f, p) ? 0 : Math.max(0, hates(c.w, p, f.c) - 6))); return o && { o: o.id, weight: 3 }; }
  could(c: Ctx, f: Facts) { const o = find(c, f, (p) => (!kin(c.w, f, p) && p.outfitId !== null && p.outfitId !== c.w.people[f.c].outfitId ? (['boss', 'capo'].includes(p.rank) ? 4 : 1) : 0)); return o && { o: o.id }; }
  told(c: Ctx, f: Facts) { named(c, f.o, 'v2_court_named', 12); }
}
class Affair extends Motive {
  readonly paper = { name: 'Florist\'s card', text: '“Thursdays aren\'t enough. Tell them anything you like about where you were. Yours, {o}.” It was sent to {w}.', hand: true };
  readonly says = '{He} was with {o}, and couldn\'t say so.';
  readonly spills = ['I couldn\'t say where I was. I was with {o}. I\'m always with {o}.', 'Somebody at the back stood up and left. It was the person that {o} is married to.'] as const;
  face(f: Facts) { return { who: f.o, mood: 'warm' as const }; }
  private other(c: Ctx, f: Facts) { const { w } = c, p = w.people[f.w]; return find(c, f, (q) => { const s = wedTo(w, q); return q.sex !== p.sex && s && s.id !== p.id && !kin(w, f, q) && q.houseId !== p.houseId && q.outfitId === null && q.role !== 'priest' && Math.abs(age(w, q) - age(w, p)) < 13 && age(w, q) >= 21 ? (q.hood === p.hood ? 20 : 1) : 0; }); }
  so(c: Ctx, f: Facts) {
    const { w } = c, p = w.people[f.w]; if (p.role === 'priest' || age(w, p) < 21) return undefined;
    const real = p.secrets.find((s) => s.kind === 'affair' && s.about !== undefined && free(w, w.people[s.about]) && !taken(f).includes(s.about) && wedTo(w, w.people[s.about]) && wedTo(w, w.people[s.about])!.id !== p.id && w.people[s.about].houseId !== w.player.houseId); if (real) return { o: real.about, weight: 12 };
    const o = this.other(c, f); return o && { o: o.id, weight: 2 };
  }
  could(c: Ctx, f: Facts) { const o = c.w.people[f.w].role === 'priest' ? undefined : this.other(c, f); return o && { o: o.id }; }
  made(c: Ctx, f: Facts) {
    const { w } = c, a = w.people[f.w], b = P(w, f.o); if (!b) return; const you = w.player.charId;
    for (const [p, q] of [[a, b], [b, a]]) { const s = p.secrets.find((x) => x.kind === 'affair' && x.about === q.id); if (s) { if (!s.knownBy.includes(you)) s.knownBy.push(you); } else p.secrets.push({ id: nid(w), kind: 'affair', about: q.id, day: w.day - 400, severity: 2, knownBy: [you] }); }
  }
  told(c: Ctx, f: Facts) { named(c, f.o, 'v2_court_named', 12); }
}
class Helped extends Motive {
  readonly paper = { name: 'Jeweller\'s receipt', text: '{w}, {D+2}. Paid in full, {bribe}, all of it in small wet notes.' };
  readonly says = '{He} helped {himself} to some of it.';
  readonly spills = ['It was just lying there afterwards. Anybody would have. I thought, if they\'re looking at {cf}, they won\'t look at me.', 'Two policemen at the back stood up, and looked at each other.'] as const;
  face(f: Facts) { return { who: f.w, mood: 'sly' as const }; }
  so(_c: Ctx, f: Facts) { return f.theft ? { weight: 2 } : undefined; }
  told(c: Ctx, f: Facts) { addHeat(c.w.people[f.w], 12); }
}
class Licence extends Motive {
  readonly paper = { name: 'Note about a licence', text: '“{w}\'s trouble over the licence has gone away, as agreed. {o}, {D+4}.” It\'s on police paper.' };
  readonly says = 'The police promised {him} something.';
  readonly spills = ['{o} said that my trouble over the licence would go away. It was {cf} or me.', '{o} found something to look at on the ceiling.'] as const;
  face(f: Facts) { return { who: f.o, mood: 'hard' as const }; }
  so(c: Ctx, f: Facts) { const { w } = c, t = P(w, work(w).tec), o = t && free(w, t) && !taken(f).includes(t.id) && !kin(w, f, t) ? t : find(c, f, (p) => (kin(w, f, p) ? 0 : p.role === 'detective' ? 6 : p.role === 'sergeant' ? 2 : 0)); return o && { o: o.id, weight: 3 }; }
  told(c: Ctx, f: Facts) { named(c, f.o); addHeat(me(c.w), 3); }
}
/** Only when there is something to remember. What the witness says then is what the witness remembers. */
class Grudge extends Motive {
  readonly paper = { name: 'Old dance card', text: 'On the back, in {w}\'s own hand, in pencil: “{c}. I\'ll remember it.” It has been gone over so often that it\'s nearly through.', hand: true };
  readonly says = '{You} did something to {him} once.';
  readonly spills = ['You don\'t remember, do you? I knew that you wouldn\'t.', '{memory}'] as const;
  face(f: Facts) { return { who: f.c, mood: 'calm' as const }; }
  static worst(w: World, f: Facts): Memory | undefined { return w.rels[`${f.w}>${f.c}`]?.mems.filter((m) => ['wound', 'slight', 'betrayal', 'humiliation', 'dread'].includes(m.kind) && !m.act.startsWith('v2_court')).sort((a, b) => b.w - a.w)[0]; }
  so(c: Ctx, f: Facts) { return Grudge.worst(c.w, f) ? { weight: 14 } : undefined; }
  could() { return {}; }
}
class Other extends Motive {
  readonly paper = { name: 'Police sketch', text: '“Done from what {w} told us on the night.” It has been folded very small. It\'s {b} to the life.' };
  readonly says = 'It was {b} all along.';
  readonly spills = ['It was {b}. I knew it as soon as I sat down here. I\'d said a name by then, and I didn\'t like to change it.', 'The clerk wrote down {b}, and asked how it was spelt.'] as const;
  face(f: Facts) { return { who: f.b, mood: 'wary' as const }; }
  so(c: Ctx, f: Facts) { return P(c.w, f.b) && f.b !== c.w.player.charId && !kin(c.w, f, P(c.w, f.b)) ? { weight: 0 } : undefined; }
  told(c: Ctx, f: Facts) { named(c, f.b, 'v2_court_said_my_name', 14); }
}
class Leant extends Motive {
  readonly paper = { name: 'Envelope with no stamp', text: '“{w}. We know where {threat}. Say that it was {cf}.” It\'s from the back room of {club}, and that belongs to {o}.' };
  readonly says = '{o} frightened {him} into it.';
  readonly spills = ['{visit} in their hats. They said that {o} would be very grateful.', 'Everybody looked round for {o}, and then everybody looked at the floor.'] as const;
  face(f: Facts) { return { who: f.o, mood: 'hard' as const }; }
  private bosses(c: Ctx, f: Facts, sore: boolean) {
    const { w } = c, own = mine(w), his = w.people[f.c].outfitId, not = taken(f);
    return orgs(w).filter((o) => { const b = P(w, o.boss); return o.id !== own?.id && o.id !== his && b && free(w, b) && !not.includes(b.id) && !kin(w, f, b) && venuesOf(w, o).length && (!sore || (own && (o.grudges?.[own.id] ?? 0) > 12) || (his !== null && (o.grudges?.[his] ?? 0) > 12)); });
  }
  so(c: Ctx, f: Facts) { const xs = this.bosses(c, f, true); return xs.length ? { o: c.rng.pick(xs).boss!, weight: 5 } : undefined; }
  could(c: Ctx, f: Facts) { const xs = this.bosses(c, f, false); return xs.length ? { o: c.rng.pick(xs).boss! } : undefined; }
  told(c: Ctx, f: Facts) { named(c, f.o, 'v2_court_named', 12); }
}
/** He wrote it himself, and he knows better. */
class Coached extends Motive {
  readonly paper = { name: 'Receipt', text: '“{Bribe}. Say it on the day just as we said it in my office.” Made out to {w}. {mark} Nobody has signed it.', hand: true };
  readonly says = 'Somebody in an office paid for it.';
  readonly spills = ['I never knew his name. He had a nice office. He made me say it over and over until I had it right.', 'You looked at the receipt again, and put it in your inside pocket. {da} was packing up some papers very quickly.'] as const;
  face() { return { mood: 'calm' as const }; }
  so() { return { weight: 0 }; }
}

// ------------------------------------------------------------------ the prosecutor's own reasons, when he is the one in the chair

class Beaten extends Motive {
  readonly paper = { name: 'Scrapbook', text: 'Every newspaper page with your name on it, cut out with nail scissors. {lost}. The last one has been cut out twice.' };
  readonly says = 'You\'ve never got over losing to me.';
  readonly spills = ['Do you know what they call me, on the stairs? They think that I can\'t hear it.', '{da} sat down on the step of the witness chair, and nobody told {da.him} not to.'] as const;
  face(f: Facts) { return { who: f.da, mood: 'grief' as const }; }
  so() { return { weight: 1 }; }
}
class Votes extends Motive {
  readonly paper = { name: 'Poster', text: '' }; readonly says = 'You want to be mayor.'; readonly spills = ['', ''] as const;
  face(f: Facts) { return { who: f.da, mood: 'haughty' as const }; }
  so() { return undefined; } could() { return {}; }
}
class Bought extends Motive {
  readonly paper = { name: 'Envelope', text: '' }; readonly says = 'Somebody is paying you, too.'; readonly spills = ['', ''] as const;
  face(f: Facts) { return { who: f.da, mood: 'sly' as const }; }
  so() { return undefined; } could() { return {}; }
}

export const MOTIVES = new Table<Motive>([new Paid('paid'), new Affair('affair'), new Helped('helped'), new Licence('licence'), new Grudge('grudge'), new Other('other'), new Leant('leant'), new Coached('coached')]);
export const HIS_OWN = new Table<Motive>([new Beaten('beaten'), new Votes('votes'), new Bought('bought')]);
export const motive = (k: string): Motive => (HIS_OWN.all.some((m) => m.key === k) ? HIS_OWN : MOTIVES).get(k);

/** What some of the reasons need to know that isn't in the facts. */
export function extras(w: World, f: Facts, lost = 0): Record<string, string> {
  const o = P(w, f.o), out = o?.outfitId != null ? w.outfits[o.outfitId] : undefined, club = out && venuesOf(w, out)[0]?.name, m = Grudge.worst(w, f), p = w.people[f.w];
  const say = (t: string) => fill(w, f, t), near = P(w, f.k);
  return { club: club ?? 'a club', threat: near ? say('your {kin} lives') : 'you live', visit: near ? say('They came to my {kin}\'s. They sat in {k.his} kitchen') : 'They came to my house. They sat in my kitchen', mark: HABITS.get(f.habit).mark, memory: m ? `Then it all came out. ${memoryLine(w, p, m, false)}` : `Nobody has ever found out what it was. You asked ${him(p)}, and ${him(p) === 'him' ? 'he' : 'she'} looked at you.`, lost: lost === 1 ? 'There\'s one that somebody has cried on' : `There are ${num(lost)} that somebody has cried on` };
}
export { fill };
