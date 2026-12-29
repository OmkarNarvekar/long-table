// The letters about the people who stand at the player's posts (connected.ts): somebody has laid a hand on one of them, one of them
// has been taken in a raid, one owes money or has been at the till, one would like to come in properly, and a man of the crew who
// has stood in another man's place for long enough. Registered at startup (see wire.ts).
import { connAt, connHooks, connOf, dropMan, type Stand, stoodLong, takers, takeOn } from './connected';
import { POSTS, type Post } from './data/houses';
import { allowWait } from './directors/old';
import { evOpt as opt, raise, registerSpecs } from './events';
import { enlist } from './family';
import { handPlace, mayRun, mindBar } from './ground';
import { payFrom } from './house';
import { infl } from './kit';
import { addEvidence, addHeat as manHeat, casesAgainst } from './law';
import { members } from './outfits';
import { addHeat, moveSentiment } from './street';
import { first, He, he, him, His, his, nm } from './text';
import { scuffle } from './threads/rivalry';
import type { Person, Venue, World } from './types';
import { chron, ensureIndex, has, isAlive, isInside, isLawman, loyalty, P, remember, skill, type Ctx } from './world';
import { YEAR } from './calendar';

type X = Record<string, number | string>;
const me = (w: World): Person => w.people[w.player.charId];
export const place = (c: Ctx, x: X): Venue | undefined => c.w.venues.find((v) => v.id === Number(x.venue) && (v.book?.on || v.pit !== undefined));
/** Whoever the letter is about, if he is still standing where he was. */
export const at = (c: Ctx, x: X): { v: Venue; p: Person; k: Stand } | undefined => {
  const v = place(c, x), p = P(c.w, Number(x.man)), k: Stand | undefined = !v || !p ? undefined : v.pit === p.id ? 'pit' : POSTS.find((q) => v.book?.posts[q] === p.id);
  return v && k && isAlive(p) ? { v, p, k } : undefined;
};
const $ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export const era = (c: Ctx, n: number) => Math.max(10, Math.round((n * infl(c.w)) / 10) * 10);
export const reg = (v: Venue, n: number) => { if (!v.book) return; v.book!.reg = Math.max(v.book!.name === 'straight' ? 60 : 0, Math.min(100, v.book!.reg + n)); };
export const short = (c: Ctx, v: Venue, n: number) => (v.book?.till ?? 0) + me(c.w).wealth < n;
const GONE = 'It sorted itself out before you got there.';
const home = [opt('ok', 'Go home')];
const WHERE: Record<Stand, string> = { pit: 'runs the place for you', book: 'keeps the book', floor: 'looks after the floor', door: 'stands on the door', deal: 'does the buying', street: 'stands on the pavement', front: 'has his name on the licence' };
export const does = (p: Person, k: Stand) => WHERE[k].replace('his', his(p));

/** Everybody else who works for the player hears how it was handled. */
export function word(c: Ctx, not: Person, w: number) {
  const { w: world } = c, pl = me(world);
  if (pl.outfitId === null) return;
  for (const x of connOf(world, pl.outfitId)) if (x.id !== not.id && x.tier === 'full') remember(world, x.id, pl.id, w > 0 ? { kind: 'bond', act: 'took_my_part', w, victim: not.id } : { kind: 'slight', act: 'shrugged_off', w: -w, victim: not.id });
}
/** How many of the others go home for good, when one of them has been left to it. */
export function walk(c: Ctx, not: Person, odds: number): number {
  const { w } = c, pl = me(w);
  let n = 0;
  if (pl.outfitId !== null) for (const v of w.venues) if (v.owner === pl.outfitId && !v.book?.auto) for (const { p } of connAt(w, v)) if (p.id !== not.id && c.rng.chance(odds * (has(p, 'coward') ? 2 : has(p, 'fearless') ? 0.3 : 1))) { dropMan(w, v, p); n++; }
  return n;
}
export const went = (n: number) => (n === 0 ? '' : n === 1 ? ' One of the others handed in his apron the same week.' : ` ${n} of the others handed in their aprons the same week.`);

/** The strongest man the player could send, besides himself. */
export const heavy = (w: World): Person | undefined => {
  const pl = me(w), o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  return o && members(w, o).filter((x) => x.id !== pl.id && (x.rank === 'associate' || x.rank === 'soldier') && (x.capo === pl.id || x.sponsor === pl.id || pl.rank === 'boss' || (w.player.guys ?? []).includes(x.id)) && !isInside(w, x)).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve') || a.id - b.id)[0];
};
/** The places he could be given: one nobody minds, or one of the player's own. */
export const openPlace = (w: World, x: Person): Venue | undefined => w.venues.filter((v) => v.racket && mayRun(w, v) && (v.manager === undefined || v.manager === w.player.charId) && !((v.closedUntil ?? 0) > w.day) && !mindBar(w, v, x)).sort((a, b) => Number(a.manager !== undefined) - Number(b.manager !== undefined) || Number(!!a.book?.on) - Number(!!b.book?.on) || a.tier - b.tier || a.id - b.id)[0];

/** What he could tell them, and about whom. A man sees what goes past his post, and one who did work for you before remembers that as well. */
const SAW: Record<Stand, number> = { pit: 10, book: 9, front: 7, deal: 6, floor: 4, door: 3, street: 2 };
export function talks(c: Ctx, v: Venue, p: Person, k: Stand): string {
  const { w } = c, pl = me(w), old = (p.cutout?.jobs ?? 0) > 0, m = P(w, v.manager);
  // the book leads to whoever reads it; the rest only ever saw the man who runs the place
  const who = old || k === 'book' || k === 'pit' || !isAlive(m) ? pl : m, n = SAW[k] + (old ? 8 : 0);
  const inv = v.owner !== undefined ? casesAgainst(w, v.owner)[0] : undefined;
  if (inv) { addEvidence(inv, 'witness', who.id, n, w.day, `what ${nm(p)} saw at ${v.name}`, p.id); if (old && !inv.targets.includes(pl.id)) inv.targets.push(pl.id); }
  manHeat(who, inv ? n : n * 1.5); v.heat = Math.min(100, v.heat + n);
  return `${He(p)} told them what ${he(p)} had seen from where ${he(p)} stood${old ? `, and then ${he(p)} told them about the work ${he(p)} used to do for you` : ''}. It points at ${who.id === pl.id ? 'you' : nm(who)}.`;
}

/** Things done to a man that his friends would be expected to do something about. */
const HURT = new Set(['beat', 'slapped_public', 'squeezed', 'scuffled']);
function hurtBy(w: World, p: Person): Person | undefined {
  const mine = me(w).outfitId;
  for (const r of ensureIndex(w).rm.get(p.id)?.values() ?? []) for (const m of r.mems) if (w.day - m.day <= 31 && HURT.has(m.act) && (m.kind === 'wound' || m.kind === 'humiliation') && m.victim === undefined) {
    const x = P(w, m.subject);
    if (isAlive(x) && x.id !== w.player.charId && x.outfitId !== mine && !isLawman(w, x)) return x;
  }
  return undefined;
}
/** Somebody else's man, from round there if there is one, who has had a drink. */
function stranger(c: Ctx, v: Venue): Person | undefined {
  const { w, rng } = c, all: Person[] = [];
  for (const id of ensureIndex(w).alive) { const x = w.people[id]; if (x.outfitId !== null && x.outfitId !== v.owner && (x.rank === 'associate' || x.rank === 'soldier') && !isInside(w, x) && !w.outfits[x.outfitId]?.dissolved) all.push(x); }
  const near = all.filter((x) => x.hood === v.hood);
  return near.length ? rng.pick(near) : all.length ? rng.pick(all) : undefined;
}

interface Trouble { when: (c: Ctx, v: Venue, p: Person) => boolean; title: string }
const TROUBLES: Record<string, Trouble> = {
  shylock: { title: 'What he owes', when: (_c, _v, p) => has(p, 'gambler') || has(p, 'spendthrift') || has(p, 'addict') || p.wealth < 40 },
  fingers: { title: 'The till is short', when: (c, v, p) => !v.book?.fit.includes('counting') && loyalty(c.w, p.id, c.w.player.charId) < 25 && (has(p, 'greedy') || has(p, 'crooked') || has(p, 'addict') || has(p, 'gambler')) },
  join: { title: 'He would like to come in', when: (c, _v, p) => p.sex === 'm' && c.w.day - (p.conn?.since ?? c.w.day) > 3 * YEAR && !has(p, 'content') && !has(p, 'honest') && Math.max(skill(p, 'nerve'), skill(p, 'cunning'), skill(p, 'acumen')) >= 10 },
};
export const TROUBLE_KEYS = Object.keys(TROUBLES);

function monthly(c: Ctx, live: Venue[]) {
  const { w, rng } = c, cool = (w.player.cool ??= {});
  if (w.pending.length >= 2) return;
  const men = live.flatMap((v) => connAt(w, v).map((x) => ({ v, ...x })));
  // somebody has had a go at one of them
  if ((cool.conn_touched ?? 0) <= w.day) for (const { v, p } of men) {
    const by = hurtBy(w, p);
    if (by) { cool.conn_touched = w.day + 60; raise(c, 'conn_touched', { venue: v.id, man: p.id, by: by.id }); return; }
  }
  if ((cool.conn_touched ?? 0) <= w.day && men.length && rng.chance(Math.min(0.06, men.length * 0.012))) {
    const { v, p } = rng.pick(men), by = stranger(c, v);
    if (by) { scuffle(c, by, p, false); cool.conn_touched = w.day + 200; raise(c, 'conn_touched', { venue: v.id, man: p.id, by: by.id }); return; }
  }
  // a man of the crew who has stood there long enough
  for (const v of live) for (const k of POSTS) {
    const p = P(w, v.book?.posts[k]);
    if (!p || p.conn || !isAlive(p) || (cool[`post:${p.id}`] ?? 0) > w.day || !stoodLong(w, p)) continue;
    cool[`post:${p.id}`] = w.day + 240;
    raise(c, 'post_restless', { venue: v.id, man: p.id });
    return;
  }
  if ((cool.conn_trouble ?? 0) > w.day || !rng.chance(0.08 + men.length * 0.01)) return;
  const list = men.flatMap(({ v, p }) => TROUBLE_KEYS.filter((m) => (cool[`${m}:${p.id}`] ?? 0) <= w.day && TROUBLES[m].when(c, v, p)).map((m) => ({ v, p, m })));
  if (!list.length) return;
  const x = rng.pick(list);
  cool.conn_trouble = w.day + 150; cool[`${x.m}:${x.p.id}`] = w.day + 4 * YEAR;
  raise(c, 'conn_trouble', { venue: x.v.id, man: x.p.id, m: x.m });
}

/** The morning after the law has been through a place. */
function raided(c: Ctx, v: Venue) {
  const { w, rng } = c;
  if (w.player.auto || (!v.book?.on && v.pit === undefined) || v.owner !== me(w).outfitId) return;
  const there = connAt(w, v);
  for (const { p } of there) if (has(p, 'coward') && rng.chance(0.5)) dropMan(w, v, p);
  // the front man is in the file already, and the man on the pavement saw them coming
  const got = there.filter((x) => x.p.conn && x.k !== 'street' && !isInside(w, x.p));
  if (!got.length || (v.book?.auto && v.pit === undefined) || !rng.chance(0.45) || w.pending.some((d) => d.kind === 'conn_pinched')) return;
  const x = got.find((y) => y.k === 'pit') ?? rng.pick(got);
  raise(c, 'conn_pinched', { venue: v.id, man: x.p.id });
}

export function wireConnected() {
  connHooks.monthly = monthly; connHooks.raided = raided;
  registerSpecs({
    conn_touched: {
      title: (c, x) => { const a = at(c, x); return a ? `Somebody hit ${first(a.p)}` : 'It is over'; },
      text: (c, x) => {
        const a = at(c, x), by = P(c.w, Number(x.by));
        if (!a || !by) return GONE;
        const o = by.outfitId !== null ? c.w.outfits[by.outfitId] : undefined;
        return `${nm(a.p)} ${does(a.p, a.k)} at ${a.v.name}. ${He(a.p)} came in on Tuesday with a lip like a plum and said ${he(a.p)} had walked into a door. The door was ${nm(by)}${o ? `, who is with ${o.name}` : ''}. ${He(a.p)} isn't in your outfit and never swore to anything, but the whole street knows whose wages ${he(a.p)} takes. They're waiting to see if that means something.`;
      },
      options: (c, x) => {
        const a = at(c, x), h = heavy(c.w);
        return a ? [
          opt('word', 'Go and see him yourself', 'It goes by your nerve. The street respects and fears you more, or it hears you were laughed at.'),
          { ...opt('back', h ? `Send ${first(h)} to give it back` : 'Send somebody to give it back', 'The street fears you more. His people won\'t like it, and he will remember who came.'), ...(h ? {} : { off: true, req: 'You have nobody to send.' }) },
          opt('settle', 'Have his people pay the doctor', 'It goes by your cunning. No bad blood, and a small gain in respect, or you look as if you asked nicely.'),
          opt('let', 'He should have ducked', 'You lose respect and fear on the street. He may go, and some of the others with him.'.replace('He', He(a.p))),
        ] : home;
      },
      auto: (c, x) => (at(c, x) ? 'settle' : 'ok'),
      resolve: (c, x, k) => {
        const { w, rng } = c, a = at(c, x), by = P(w, Number(x.by)), pl = me(w);
        if (!a || !by) return GONE;
        const { v, p } = a, o = by.outfitId !== null ? w.outfits[by.outfitId] : undefined;
        const stood = (n: number) => { remember(w, p.id, pl.id, { kind: 'bond', act: 'took_my_part', w: n }); word(c, p, 4); };
        if (k === 'word') {
          if (rng.chance(Math.min(0.9, 0.3 + skill(pl, 'nerve') * 0.035))) { moveSentiment(w, v.hood, v.owner, 3, 4); stood(12); return `You found ${first(by)} at ${his(by)} dinner and sat down across from ${him(by)}. You ate one of ${his(by)} potatoes. ${He(by)} was round at ${v.name} on the Wednesday with ${his(by)} hat off, and ${first(p)} made ${him(by)} say it twice.`; }
          moveSentiment(w, v.hood, v.owner, -2, -2); if (o && v.owner !== undefined) (o.grudges ??= {})[v.owner] = (o.grudges[v.owner] ?? 0) + 4;
          stood(6); return `${first(by)} heard you out with ${his(by)} mouth full. Then ${he(by)} asked who was minding the shop while you were out. ${first(p)} was told that you went, at least.`;
        }
        if (k === 'back') {
          const h = heavy(w);
          if (!h) return 'There was nobody to send.';
          scuffle(c, h, by, true); moveSentiment(w, v.hood, v.owner, 2, 6); addHeat(w, v.hood, 4); if (o && v.owner !== undefined) (o.grudges ??= {})[v.owner] = (o.grudges[v.owner] ?? 0) + 10;
          stood(12); return `${first(h)} met ${first(by)} coming out of the barber's and undid most of the barber's work. ${first(p)} has been standing up straighter since, and nobody has mentioned doors.`;
        }
        if (k === 'settle') {
          if (rng.chance(Math.min(0.92, 0.35 + skill(pl, 'cunning') * 0.035))) { const n = era(c, 60); p.wealth += n; moveSentiment(w, v.hood, v.owner, 1, 0); stood(7); return `It took two cups of coffee and a cousin of somebody's. An envelope came for ${first(p)} with ${$(n)} in it, and no name. ${He(p)} bought a coat.`; }
          moveSentiment(w, v.hood, v.owner, -2, 0); stood(2); return `They said they would look into it. They said it again the week after. ${first(p)} paid ${his(p)} own doctor.`;
        }
        moveSentiment(w, v.hood, v.owner, -5, -4); remember(w, p.id, pl.id, { kind: 'slight', act: 'shrugged_off', w: 14 }); word(c, p, -4);
        const off = rng.chance(0.6); if (off) dropMan(w, v, p);
        return `${off ? `${first(p)} worked out the week and didn't come back on Monday.` : `${first(p)} is still there. ${He(p)} has stopped saying good evening.`}${went(walk(c, p, 0.12))} The butcher says he always thought you looked after your own.`;
      },
    },
    conn_pinched: {
      title: (c, x) => { const a = at(c, x); return a ? `They took ${first(a.p)} as well` : 'It is over'; },
      text: (c, x) => {
        const a = at(c, x);
        if (!a) return GONE;
        const old = (a.p.cutout?.jobs ?? 0) > 0, saw = a.k === 'pit' ? `${He(a.p)} ran it for you, so ${he(a.p)} knows all of it, and whose it is.` : a.k === 'book' ? `${He(a.p)} kept the book, so ${he(a.p)} has seen every figure and knows who reads them.` : a.k === 'front' ? `${His(a.p)} name is on the licence, so they'd like to know who gave ${him(a.p)} the pen.` : `${He(a.p)} knows what goes on in that room and who runs it, and not much else.`;
        return `When they came through ${a.v.name} they took ${nm(a.p)} out with the furniture. ${He(a.p)} ${does(a.p, a.k)}. ${saw}${old ? ` ${He(a.p)} also used to do quieter work for you, and ${he(a.p)} hasn't forgotten it.` : ''} A detective has bought ${him(a.p)} a sandwich.`;
      },
      options: (c, x) => {
        const a = at(c, x), n = era(c, 160);
        return a ? [
          { ...opt('lawyer', `Send a lawyer, and something for the family (${$(n)})`, `${He(a.p)} almost certainly says nothing, and comes back to work.`), ...(short(c, a.v, n) ? { off: true, req: 'Neither the till nor your pocket has it.' } : {}) },
          opt('friend', `Have somebody sit with ${his(a.p)} mother`, 'It costs nothing and it goes by your nerve. He says nothing, or he is frightened enough to talk.'.replace(/\b[Hh]e\b/g, (s) => (s === 'He' ? He(a.p) : he(a.p)))),
          opt('leave', `${He(a.p)} doesn't know anything`, `More likely than not ${he(a.p)} tells them what ${he(a.p)} saw. ${He(a.p)} won't be back.`),
        ] : home;
      },
      auto: (c, x) => { const a = at(c, x); return !a ? 'ok' : short(c, a.v, era(c, 160)) ? 'leave' : 'lawyer'; },
      resolve: (c, x, k) => {
        const { w, rng } = c, a = at(c, x), pl = me(w);
        if (!a) return GONE;
        const { v, p } = a, soft = has(p, 'coward') || has(p, 'twofaced') ? 0.12 : has(p, 'standup') ? -0.08 : 0;
        if (k === 'lawyer') {
          const n = era(c, 160); payFrom(c, v, n, `a lawyer for ${nm(p)}`);
          if (rng.chance(Math.max(0.02, 0.06 + soft))) { const t = talks(c, v, p, a.k); dropMan(w, v, p); return `The lawyer was very good. ${first(p)} had already started talking when he got there. ${t}`; }
          remember(w, p.id, pl.id, { kind: 'debt', act: 'stood_behind', w: 14 }); word(c, p, 4);
          return `${first(p)} was out by the Thursday. ${He(p)} had told them ${his(p)} name and what ${he(p)} thought of the sandwich. ${He(p)} was at ${his(p)} post on Friday, telling it to everybody.`;
        }
        if (k === 'friend') {
          if (rng.chance(Math.min(0.88, 0.3 + skill(pl, 'nerve') * 0.03 - soft))) { remember(w, p.id, pl.id, { kind: 'dread', act: 'threatened', w: 10 }); return `Your friend sat in the kitchen for an afternoon and praised the curtains. ${first(p)} got word of it, and remembered nothing at all. ${He(p)} is back at work. ${He(p)} doesn't stay for a drink any more.`; }
          const t = talks(c, v, p, a.k); dropMan(w, v, p); return `${His(p)} mother threw your friend down one flight of stairs and telephoned the precinct. ${t}`;
        }
        dropMan(w, v, p); remember(w, p.id, pl.id, { kind: 'slight', act: 'shrugged_off', w: 14 }); word(c, p, -4);
        return rng.chance(0.6 + soft) ? talks(c, v, p, a.k) : `${first(p)} said nothing for two days and was let go. ${He(p)} walked past ${v.name} on the way home and didn't go in.`;
      },
    },
    post_restless: {
      title: (c, x) => { const a = at(c, x); return a ? `${first(a.p)} is tired of standing there` : 'It is over'; },
      text: (c, x) => {
        const a = at(c, x);
        if (!a) return GONE;
        const m = P(c.w, a.v.manager), whose = isAlive(m) && m.id !== c.w.player.charId ? `${first(m)}'s` : 'your';
        return `${nm(a.p)} caught you on the stairs at ${a.v.name}. ${He(a.p)}'s one of the crew, ${he(a.p)} said, and ${he(a.p)} has been making ${whose} place look good since last year, and people are starting to ask ${him(a.p)} for matches. ${has(a.p, 'proud') ? `${His(a.p)} own brother asked ${him(a.p)} for matches.` : `${He(a.p)} was very polite about it and had plainly practised.`} ${He(a.p)} wants a place of ${his(a.p)} own.`;
      },
      options: (c, x) => {
        const a = at(c, x);
        if (!a) return home;
        const v = openPlace(c.w, a.p), n = era(c, 140);
        return [
          { ...opt('place', v ? `Give ${him(a.p)} ${v.name}` : `Give ${him(a.p)} a place`, `${He(a.p)} runs it for you from now on, and leaves this post. ${He(a.p)} won't forget it.`), ...(v ? {} : { off: true, req: 'You have no place going that he could mind.'.replace('he', he(a.p)) }) },
          { ...opt('money', `Something for ${his(a.p)} trouble (${$(n)})`, `${He(a.p)} stays, and asks again in some months.`), ...(short(c, a.v, n) ? { off: true, req: 'Neither the till nor your pocket has it.' } : {}) },
          opt('free', `Take ${him(a.p)} off the post`, `${He(a.p)} goes back to the crew with no hard feelings. If anybody in the neighbourhood will do it, they start on Monday.`),
          opt('no', 'Tell him he looks good there'.replace('him he', `${him(a.p)} ${he(a.p)}`), `${He(a.p)} holds it against you, and may walk off the post.`),
        ];
      },
      auto: (c, x) => (at(c, x) ? 'free' : 'ok'),
      resolve: (c, x, k) => {
        const { w, rng } = c, a = at(c, x), pl = me(w), cool = (w.player.cool ??= {});
        if (!a) return GONE;
        const { v, p } = a;
        if (k === 'place') {
          const q = openPlace(w, p);
          if (!q) return 'There was nothing to give.';
          dropMan(w, v, p); if (p.want?.kind === 'place') p.want.helped = w.day;
          return `${handPlace(c, q, p)} ${His(p)} post at ${v.name} is empty.`;
        }
        if (k === 'money') { const n = era(c, 140); payFrom(c, v, n, `a present for ${nm(p)}`); p.wealth += n; cool[`post:${p.id}`] = w.day + 300; remember(w, p.id, pl.id, { kind: 'debt', act: 'gift', w: 5 }); return `${first(p)} looked at it, and at you, and put it in ${his(p)} shoe. ${He(p)}'ll stand there till the shoe wears out.`; }
        if (k === 'no') {
          remember(w, p.id, pl.id, { kind: 'slight', act: 'kept_at_post', w: 10 });
          if (!rng.chance(cool[`no:${p.id}`] ? 0.85 : 0.35)) { cool[`no:${p.id}`] = 1; return `${first(p)} said thank you. ${He(p)} has started leaning on things.`; }
          dropMan(w, v, p); return `${first(p)} said thank you, put ${his(p)} apron on the bar, and went out by the front. ${He(p)}'s still with the crew. ${He(p)} isn't at ${v.name}.`;
        }
        dropMan(w, v, p);
        const k0 = a.k as Post, y = takers(w, v, k0).find((z) => !z.cutout);
        if (!y) return `${first(p)} shook your hand and was gone before you'd finished. Nobody in the neighbourhood wants the job yet, so there's a gap where ${he(p)} stood.`;
        v.book!.posts[k0] = y.id; (v.book!.at ??= {})[k0] = w.day; takeOn(c, v, y);
        return `${first(p)} shook your hand and was gone before you'd finished. ${nm(y)} from ${w.hoods[v.hood].name} starts on Monday. ${He(y)} asked about the wages first and the work second.`;
      },
    },
    conn_trouble: {
      title: (_c, x) => TROUBLES[String(x.m)]?.title ?? 'A matter at the place',
      text: (c, x) => {
        const a = at(c, x);
        if (!a) return GONE;
        const { p, v, k } = a;
        if (x.m === 'shylock') return `A man called at ${v.name} about ${nm(p)}, who ${does(p, k)}. ${He(p)} owes ${$(era(c, 170))}, and has since the World Series. The man could go to ${his(p)} house, he said, but ${first(p)} is with you, so he has come to you. He kept his hat on. He seems to think this is good manners.`;
        if (x.m === 'fingers') return `The till at ${v.name} has been short four Saturdays running. It's never much. It's ${$(era(c, 20))}, and it's always on nights when ${nm(p)} is there. ${He(p)} has a new watch, and has told three people three different things about where ${he(p)} got it.`;
        return `${nm(p)} has been at ${v.name} for years. ${He(p)} has never been late, and ${he(p)} has never asked for a thing. On Sunday ${he(p)} put on a tie and asked. ${He(p)} wants to come in properly, with your name behind ${him(p)}. ${He(p)}'d brought a cake, in case it helped.`;
      },
      options: (c, x) => {
        const a = at(c, x);
        if (!a) return home;
        const { p, v } = a, n = era(c, 170);
        if (x.m === 'shylock') return [
          { ...opt('pay', `Pay it (${$(n)})`, `${He(p)} owes you now, and knows it.`), ...(short(c, v, n) ? { off: true, req: 'Neither the till nor your pocket has it.' } : {}) },
          opt('stand', 'Tell the man it is your debt now, and he can try collecting', 'It goes by your nerve. He forgets the money, or he tells people you don\'t pay. Custom down 6.'),
          opt('not', 'Tell him it\'s nothing to do with you', `You lose respect on the street, and ${first(p)} goes.`),
        ];
        if (x.m === 'fingers') return [
          opt('work', `${He(p)} works it off`, `${$(era(c, 80))} back. ${He(p)} stays, and is careful for a while.`),
          opt('out', `${He(p)} goes tonight`, 'The post is empty, and everybody else there counts twice.'),
          opt('blind', 'Say you like the watch', 'Custom down 4. The others have seen the watch too.'),
        ];
        return [
          opt('yes', `Put your name behind ${him(p)}`, `${He(p)} joins the outfit as an associate and goes on the chart. ${He(p)} keeps the post for now, and in time will want more than a post.`),
          opt('wait', 'Tell him there is a list'.replace('him', him(p)), `${He(p)} stays as ${he(p)} is, and doesn't ask again for some years.`),
          opt('no', 'Eat the cake and say no', `${He(p)} holds it against you.`),
        ];
      },
      auto: (c, x) => (!at(c, x) ? 'ok' : x.m === 'shylock' ? 'stand' : x.m === 'fingers' ? 'work' : 'wait'),
      resolve: (c, x, k) => {
        const { w, rng } = c, a = at(c, x), pl = me(w);
        if (!a) return GONE;
        const { p, v } = a;
        if (x.m === 'shylock') {
          if (k === 'pay') { payFrom(c, v, era(c, 170), `what ${nm(p)} owed`); remember(w, p.id, pl.id, { kind: 'debt', act: 'took_my_part', w: 14 }); return `You counted it onto the bar. The man wrote ${first(p)} a receipt, which nobody had asked for. ${first(p)} has offered to paint your house.`; }
          if (k === 'stand') {
            if (rng.chance(Math.min(0.9, 0.3 + skill(pl, 'nerve') * 0.035))) { moveSentiment(w, v.hood, v.owner, 0, 3); remember(w, p.id, pl.id, { kind: 'bond', act: 'took_my_part', w: 10 }); return `He thought about it. He asked if you'd mind telling people he had been paid, for the look of the thing. ${first(p)} has given up baseball.`; }
            reg(v, -6); moveSentiment(w, v.hood, v.owner, -2, 0); return `He said he'd heard you were a man who paid. He says it now in every bar between here and the river, in the past tense.`;
          }
          moveSentiment(w, v.hood, v.owner, -4, -2); dropMan(w, v, p); word(c, p, -3); return `The man was surprised, and said so to everybody. ${first(p)} has gone to stay with an uncle who keeps pigs.`;
        }
        if (x.m === 'fingers') {
          if (k === 'work') { if (v.book?.on) v.book.till += era(c, 80); else me(w).wealth += era(c, 80); return `The watch turned out to be worth ${$(era(c, 30))}. ${first(p)} comes in an hour early now and asks people the time.`; }
          if (k === 'out') { dropMan(w, v, p); return `${first(p)} said there was an explanation, and began it, and you held the door. The till came out right on Saturday, and then ${$(era(c, 5))} over.`; }
          reg(v, -4); if (v.book) v.book.till = Math.max(0, v.book.till - era(c, 60)); return `${He(p)} went the colour of soap and said it was a gift. There are two new watches there this month.`;
        }
        if (k === 'yes') {
          const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
          if (!o) return 'You have nothing to bring him into.'.replace('him', him(p));
          if (a.k === 'front' || a.k === 'pit') dropMan(w, v, p);
          const k1 = a.k; p.conn = undefined; enlist(c, o, p, pl); if (k1 !== 'pit' && v.book?.at) v.book.at[k1] = w.day;
          remember(w, p.id, pl.id, { kind: 'debt', act: 'vouched', w: 16 });
          chron(w, { kind: 'action', text: `${nm(p)} came in from ${v.name}, with your name behind ${him(p)}.`, people: [pl.id, p.id], houses: [pl.houseId], weight: 1, public: false });
          return `${He(p)} cried, and then ${he(p)} was angry that you'd seen it. ${He(p)}'s with ${o.name} now.${a.k === 'front' ? ` ${His(p)} name isn't clean any more, so the licence at ${v.name} needs another.` : ''} It was a good cake.`;
        }
        if (k === 'no') { remember(w, p.id, pl.id, { kind: 'slight', act: 'kept_at_post', w: 9 }); return `It was a very good cake. ${first(p)} took the plate home.`; }
        return `${first(p)} said ${he(p)} understood about lists. ${He(p)} asked whether it was a long one.`;
      },
    },
  }, { conn_touched: 'street', conn_pinched: 'street', post_restless: 'street', conn_trouble: 'street' });
  allowWait('conn_touched', 30); allowWait('conn_pinched', 20); allowWait('post_restless', 60); allowWait('conn_trouble', 40);
}
