// The reporter. Something comes in at nine, and the paper goes to print at one. In between there are about nine telephone calls, and people who
// tell the truth, and people who have been told what to say. Then there's a front page, and it's his name on it, and in the morning everybody
// that he's written about can read.
import { nm } from '../../../text';
import { age } from '../../../world';
import { somebody } from '../../../somebody';
import { acts, era, free, isAlive, me, members, offers, orgs, P, pay, yearOf, type Ctx, type Person, type World, type Z } from '../../kit';
import type { Offer } from '../../../directors/caller';
import { Life } from '../kit';
import { STORIES } from './data/stories';
import { alone, nightView, openNight, press } from './night';
import type { FrontV2, PressV2, TipV2 } from './types';

export const PAPERS = [['The Clarion', 'The Star'], ['The Evening Lamp', 'The Globe'], ['The Harrow Post', 'The Courier']] as const;
class Press extends Life<'press'> {
  readonly key = 'press'; readonly label = 'The Paper'; readonly path = 'press'; readonly role = 'reporter';
  readonly day = 'You\'ve got the night desk, a telephone, and a spike with things on it. It\'s all on the page called The Paper.';
  readonly rungs = [
    { at: 0, label: 'The night desk', line: 'Your chair has only got three wheels. Whoever had it before you got used to it.' }, { at: 24, label: 'A name at the top', line: 'They put your name over it now, in small letters. Your mother has got a drawer.' },
    { at: 48, label: 'The one that they ask for', line: 'People ring up, and won\'t talk to anybody else. Some of them ring up and don\'t say anything.' }, { at: 72, label: 'The one that they buy it for', line: 'Men in good offices send out for it before they\'ve taken off their coats, and they read it standing up.' },
  ] as const;
  readonly starts = { age: 24, wealth: 70, skills: { cunning: 11, presence: 9, nerve: 9 } };
  fresh(w: World): PressV2 { const [paper, rival] = PAPERS[(me(w).id + me(w).houseId!) % PAPERS.length] ?? PAPERS[0]; return { since: w.day, who: w.player.charId, name: 7, had: {}, log: [], paper, rival, editor: -1, sold: 21000, tips: [], n: 0, pages: [], friends: [], foes: [], wrong: 0, right: 0, used: [] }; }
  open(c: Ctx, b: PressV2) { b.editor = somebody(c, { age: [44, 66] })?.id ?? -1; tip(c, b); tip(c, b); }
  busy(b: PressV2) { return !!b.now; } now(z: Z, b: PressV2) { return b.now ? nightView(z.w, b) : null; } press(c: Ctx, b: PressV2, arg: unknown) { return press(c, b, arg); } alone(c: Ctx, b: PressV2) { alone(c, b); }
  income(w: World, b: PressV2) { return era(w, 19 + this.rung(w) * 16) * (b.had.chair ? 1.9 : 1); }
  people(b: PressV2) { return [b.who, b.editor, ...b.friends, ...b.foes.map((f) => f.id), ...b.tips.flatMap((t) => Object.values(t.cast)), ...Object.values(b.now?.tip.cast ?? {})]; }
  month(c: Ctx, b: PressV2) {
    const { w, rng } = c; pay(w, this.income(w, b), b.paper); b.sold = Math.max(4000, Math.round(b.sold * (0.995 + (b.name - 18) / 9000)));
    if (!isAlive(P(w, b.editor))) b.editor = somebody(c, { age: [40, 66] })?.id ?? -1; b.friends = b.friends.filter((x) => isAlive(P(w, x))); b.foes = b.foes.filter((f) => isAlive(P(w, f.id)) && w.day - f.d < 3300);
    b.tips = b.tips.filter((t) => w.day - t.since < 100 && !(['v', 'dead'] as string[]).some((k) => k === 'v' && !isAlive(P(w, t.cast[k])))); while (b.tips.length < 2) if (!tip(c, b)) break; if (b.tips.length < 3 && rng.chance(0.35)) tip(c, b);
  }
  protected calls(c: Ctx, b: PressV2): Offer[] {
    const { w, rng } = c, out: Offer[] = [], last = b.pages.at(-1), foe = b.foes.at(-1), when = last ? w.day - last.d : 9999;
    if (last?.wrong && when < 200 && this.since(w, 'wrong') > 300) out.push({ kind: 'v2_l_wrong', with: { who: b.had.framed, page: last.n }, weight: 4, matters: 0.9, taken: () => this.mark(w, 'wrong') });
    if (foe && when < 260 && b.had[`brick:${foe.id}`] === undefined && P(w, foe.id)?.outfitId !== null && free(w, P(w, foe.id)) && rng.chance(0.55)) out.push({ kind: 'v2_l_brick', with: { who: foe.id }, weight: 2, matters: 0.8, taken: () => this.mark(w, `brick:${foe.id}`) });
    if (foe && b.name > 18 && when < 260 && b.friends.length && this.since(w, 'source') > 2400 && rng.chance(0.33)) out.push({ kind: 'v2_l_source', with: { who: b.friends.at(-1)!, page: last!.n }, matters: 0.7, taken: () => this.mark(w, 'source') });
    if (b.name > 26 && this.since(w, 'envelope') > 1500 && rng.chance(0.09)) { const [a, z] = rng.shuffle(orgs(w, 1, 2).filter((o) => free(w, P(w, o.boss)))); if (a && z) out.push({ kind: 'v2_l_envelope', with: { who: a.boss!, from: z.boss! }, taken: () => this.mark(w, 'envelope') }); }
    if (b.name > 66 && !b.had.chair && b.had.asked === undefined && isAlive(P(w, b.editor))) out.push({ kind: 'v2_l_chair', with: { who: b.editor }, matters: 0.8, taken: () => this.mark(w, 'asked') });
    return out;
  }
  page(z: Z, b: PressV2) {
    const { w } = z; return {
      paper: b.paper, rival: b.rival, editor: { id: b.editor }, sold: Math.round(b.sold / 100) * 100, wage: Math.round(this.income(w, b)), right: b.right, wrong: b.wrong, chair: !!b.had.chair, friends: b.friends.map((id) => ({ id })), foes: [...b.foes].reverse().slice(0, 6).map((f) => ({ id: f.id, year: yearOf(f.d), head: f.head })), inRoom: [b.editor, ...b.friends],
      tips: b.tips.map((t) => ({ n: t.n, label: STORIES[t.key].label, wire: fill(w, t, STORIES[t.key].wire), hood: w.hoods[t.hood].name, days: w.day - t.since, acts: offers(z, t.n, 'pr.work') })), pages: [...b.pages].reverse().slice(0, 8).map(front), acts: offers(z, 0, 'pr.desk', 'pr.lunch'),
    };
  }
}
export const PRESS = new Press();
export const front = (f: FrontV2) => ({ n: f.n, year: yearOf(f.d), d: f.d, head: f.head, under: f.under, lines: f.lines, good: f.good, sold: f.sold, wrong: f.wrong });
/** Words about whoever is in a story: {v}, {v.last}, {v.he}. */
export function fill(w: World, t: TipV2, s: string, x: Record<string, string> = {}): string {
  return s.replace(/\{(\w+)(?:\.(\w+))?\}/g, (a, k: string, how?: string) => { if (x[k] !== undefined) return x[k]; const p = P(w, t.cast[k]); if (!p) return a; const f = p.sex === 'f', d: Record<string, string> = { first: p.first, last: p.last, he: f ? 'she' : 'he', him: f ? 'her' : 'him', his: f ? 'her' : 'his', He: f ? 'She' : 'He', His: f ? 'Her' : 'His' }; return how ? d[how] ?? a : nm(p); });
}
const mobbed = (c: Ctx, not: number[]): Person | undefined => c.rng.pick(orgs(c.w, 1, 2, 3).flatMap((o) => members(c.w, o)).filter((p) => p.sex === 'm' && p.rank !== 'associate' && free(c.w, p) && age(c.w, p) > 27 && !not.includes(p.id) && p.houseId !== me(c.w).houseId));
/** A killing that people are still talking about, with both of them known. */
const shot = (w: World, b: PressV2) => [...(w.killings ?? [])].reverse().slice(0, 40).find((k) => w.day - k.day < 130 && k.killer !== undefined && k.killer !== w.player.charId && k.victim !== k.killer && P(w, k.killer)?.sex === 'm' && P(w, k.victim)?.sex === 'm' && isAlive(P(w, k.killer)) && !b.had[`dead:${k.victim}`]);
export function tip(c: Ctx, b: PressV2, want?: string): TipV2 | undefined {
  const { w, rng } = c, y = yearOf(w.day), dead = shot(w, b), keys = Object.keys(STORIES).filter((k) => { const s = STORIES[k]; return (!s.years || (y >= s.years[0] && y <= s.years[1])) && !b.tips.some((t) => t.key === k) && (k === 'killing' ? !!dead : !b.used.slice(-6).includes(k)); }), key = want ?? rng.weighted(keys, (k) => STORIES[k].weight ?? 1); if (!key || (key === 'killing' && !dead)) return;
  const s = STORIES[key], cast: Record<string, number> = {}, not = [b.who, b.editor];
  for (const [k, r] of Object.entries(s.cast)) { const real = key === 'killing' && k === 'v' ? P(w, dead!.killer) : key === 'killing' && k === 'dead' ? P(w, dead!.victim) : undefined, p = real ?? (r.mob ? mobbed(c, not) : undefined) ?? (r.roles ? somebody(c, { sex: r.sex, age: r.age ?? [20, 70], roles: r.roles }, { not }) : undefined) ?? somebody(c, { sex: r.sex, age: r.age ?? [22, 70] }, { not }); if (!p) return; cast[k] = p.id; not.push(p.id); }
  if (dead && key === 'killing') b.had[`dead:${dead.victim}`] = w.day; const t: TipV2 = { n: ++b.n, key, since: w.day, cast, hood: (P(w, cast[Object.keys(s.cast).find((k) => s.cast[k].says)!]) ?? me(w)).hood }; b.tips.push(t); return t;
}
const it = (z: Z) => PRESS.of(z.w)!, can = (z: Z) => (!PRESS.holds(z.w) ? '' : undefined);
acts('pr', {
  work: { label: 'Take it off the spike', hint: 'It\'s nine o\'clock. The paper goes to print at one.', hours: 4, tip: 'You\'ve got about nine telephone calls. Everybody who picks up knows two or three things, and some of what they know is what they\'ve been told to say. You choose what goes on the front page.', can: (z, n) => can(z) ?? (!it(z).tips.some((t) => t.n === n) ? '' : PRESS.since(z.w, 'night') < 24 ? 'You had the front page this month. It\'s somebody else\'s turn.' : undefined), run: (z, n) => { openNight(z.c, it(z), it(z).tips.find((t) => t.n === n)!); return ''; } },
  desk: { label: 'Stay by the telephone', hint: 'All night, with your feet on the radiator.', hours: 3, tip: 'Something else comes in. If somebody has been killed lately, it might be that.', can: (z) => can(z) ?? (PRESS.since(z.w, 'desk') < 40 ? 'You\'ve done your nights.' : it(z).tips.length >= 4 ? 'The spike\'s full.' : undefined), run: (z) => { PRESS.mark(z.w, 'desk'); const t = tip(z.c, it(z)); return t ? `It rang at ten past three. "${fill(z.w, t, STORIES[t.key].wire)}"` : 'It rang once. It was somebody who wanted a taxi, and you talked for quite a while.'; } },
  lunch: { label: 'Buy somebody lunch', hint: 'Somebody who hears things. You wouldn\'t ask them for anything.', hours: 2, price: (z) => era(z.w, 9), tip: 'They\'ll pick up when you ring. In the middle of any night, you can ask one of your friends about one thing for nothing, and they\'ll tell you if it\'s only been going round.', can: (z) => can(z) ?? (PRESS.since(z.w, 'lunch') < 150 ? 'You\'ve had lunch.' : it(z).friends.length >= 6 ? 'You\'ve got enough friends for one telephone.' : undefined), run: (z) => { const b = it(z), p = somebody(z.c, { age: [26, 68], roles: ['clerk', 'patrolman', 'lawyer', 'official', 'priest', 'baker', 'seamstress'] }, { not: b.friends }) ?? somebody(z.c, { age: [26, 68] }, { not: b.friends }); if (!p) return 'Nobody was hungry.'; PRESS.mark(z.w, 'lunch'); b.friends.push(p.id); return `${nm(p)} had the fish. You talked about ${p.sex === 'f' ? 'her' : 'his'} mother, and shoes. When the coffee came ${p.sex === 'f' ? 'she' : 'he'} looked at the door, and wrote down a number for you on the back of a match box.`; } },
});
