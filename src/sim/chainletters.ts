// Letters about whose word it was (chain.ts, hands.ts). The player gives orders, so somebody can name him: he hears that they are
// asking, and has one man to do something about. Or he is the man in the middle, with a detective on one side of him and somebody
// who is being very pleasant on the other. Also the job of carrying another man's word, and the ways to take a link out from a page.
import { VERBS, type AX } from './approaches';
import { brotherOf, chainHooks, cut, cutCost, cutOdds, live, shooterFor, stepUp, trailOf, wireChain, type Cut, type CutResult } from './chain';
import { raise } from './events';
import { couldCarry, dropHand, gives, handHooks, handOf, muddle, nameHand } from './hands';
import { flip } from './informants';
import { namesUp, pathOf, whatHeKnows, workList } from './knows';
import { caseFor } from './law';
import { infl } from './kit';
import { startScheme } from './schemes';
import { first, He, he, him, his, nm } from './text';
import { YEAR } from './calendar';
import type { Investigation, Person, Trail, World } from './types';
import { ctxOf, ensureIndex, has, isAway, isInside, kinLabel, loyalty, P, remember, skill, type Ctx } from './world';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const pct = (n: number) => `${Math.round(n * 100)}%`;
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
export const pay = (c: Ctx, n: number, line: string) => { if (!n) return; me(c).wealth -= n; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: -n }); };

export function scene(c: Ctx, x: X): { inv: Investigation; t: Trail; v?: Person } | undefined {
  const inv = caseFor(c.w, Number(x.inv));
  if (!inv || inv.phase === 'closed' || !inv.trail) return undefined;
  return { inv, t: inv.trail, v: x.who === undefined ? undefined : P(c.w, Number(x.who)) };
}
const kinWord = (w: World, v: Person, k: Person) => kinLabel(w, v, k) ?? 'cousin';

/** The five ways to do something about a man who can name you, as answers to a letter or on his page. */
export const HINT: Record<Cut, (c: Ctx, v: Person) => string> = {
  kill: (c, v) => { const s = shooterFor(c.w, me(c), v); return `${pct(cutOdds(c, me(c), v, 'kill'))}. What he hasn't said, he never will. ${s ? `${first(s)} would do it, and then ${first(s)} can name you.` : 'There is nobody to send.'} If it goes wrong, he runs straight to them.`.replace(/\bhe\b/g, he(v)); },
  away: (c, v) => `${pct(cutOdds(c, me(c), v, 'away'))} that ${he(v)} goes. ${usd(cutCost(c.w, 'away', v))}. Nobody dies of it. ${He(v)} may get homesick.`,
  kin: (c, v) => { const k = brotherOf(c.w, v); return k ? `${pct(cutOdds(c, me(c), v, 'kin'))}. ${usd(cutCost(c.w, 'kin', v))} for the ticket and the suit. If ${he(v)} cares about ${first(k)}, ${he(v)} takes it all back. Neither of them will forgive you.` : `${He(v)} has nobody.`; },
  carry: (c, v) => `${pct(cutOdds(c, me(c), v, 'carry'))} that ${he(v)} says yes. ${He(v)} swears it was ${his(v)} own idea and does the years. You keep ${his(v)} family, every month, until ${he(v)} is out.`,
  pay: (c, v) => `${usd(cutCost(c.w, 'pay', v))}. ${He(v)} is a good deal less likely to talk for a year and a half. If ${he(v)} already has, you've bought ${him(v)} a coat.`,
};
export const LABEL: Record<Cut, (c: Ctx, v: Person) => string> = {
  kill: (_c, v) => `Have ${first(v)} killed`,
  away: (_c, v) => `Send ${him(v)} out of the country`,
  kin: (c, v) => { const k = brotherOf(c.w, v); return k ? `Send for ${his(v)} ${kinWord(c.w, v, k)}, ${first(k)}` : `Send for ${his(v)} brother`; },
  carry: (_c, v) => `Ask ${him(v)} to say it was all ${his(v)} idea`,
  pay: (_c, v) => `Look after ${him(v)}`,
};
export const WAYS: Cut[] = ['pay', 'away', 'carry', 'kin', 'kill'];
export const barred = (c: Ctx, v: Person, how: Cut): string | undefined => {
  const n = cutCost(c.w, how, v);
  if (how === 'kill' && !shooterFor(c.w, me(c), v)) return 'There is nobody to send.';
  if (how === 'away' && (isInside(c.w, v) || v.fugitive !== undefined)) return `${He(v)} is not going anywhere from in there.`;
  if (me(c).wealth < n) return how === 'carry' ? `Have ${usd(n)} by you first: three months for ${his(v)} family.` : 'You do not have it.';
  return undefined;
};
export const waysFor = (c: Ctx, v: Person) => WAYS.filter((h) => h !== 'kin' || brotherOf(c.w, v));

/** What was done, told. */
export function tell(c: Ctx, v: Person, how: Cut, r: CutResult): string {
  const F = first(v), H = He(v), h = he(v), hi = his(v), hm = him(v);
  if (how === 'kill') {
    if (!r.shooter) return 'There was nobody to send.';
    const S = first(r.shooter);
    return r.ok
      ? `${S} asked ${F} to come and look at a car. It was a good car, too, a Buick. ${S} came to see you after with ${his(r.shooter)} hands washed, and didn't sit down. Whatever ${F} hadn't told them is staying where it is. ${S} knows what you asked for, though.`
      : `${F} got as far as the car, saw there were two men in the back, and remembered something on the stove. ${H} went over a fence at the age of ${Math.floor((c.w.day - v.born) / YEAR)}. ${S} thinks ${h} was heading for the precinct.`;
  }
  if (how === 'away') return r.ok
    ? `You told ${F} ${h} looked pale. ${H} said ${h} felt fine. You put the ticket on the table and said it again, and ${h} looked at the ticket and said ${h} had been feeling a little pale. ${H} sailed on the Saturday, for ${v.away?.where ?? 'the old country'}, with a salami.`
    : `${F} said ${hi} wife wouldn't hear of it. ${H} said the children were settled. ${H} said it all looking at the door, and ${h} left the ticket under the saucer.`;
  if (how === 'kin') {
    const k = r.kin!;
    return r.ok
      ? `${nm(k)} came in on the morning train in a black suit that still had the pins in it, and sat in the third row with ${his(k)} hat on ${his(k)} knees. ${F} came in, saw ${him(k)}, and asked for a glass of water. Then ${h} told the prosecutor ${h} had made the whole thing up, because the prosecutor had such an honest face. ${first(k)} went home on the evening train. ${He(k)} never spoke to you, and neither did ${F}.`
      : `${nm(k)} came, and sat in the third row, and ate a pear. ${F} looked at ${him(k)} for some time. It turns out ${k.sex === 'm' ? 'he' : 'she'} still owes ${F} for a boat. ${F} went on talking, and spoke up, so they could hear it at the back.`;
  }
  if (how === 'carry') return r.ok
    ? `You walked round the block with ${F} four times. On the fifth ${h} said ${h}'d never liked the winters here anyway. ${H} went in with ${hi} own lawyer and told them ${h} had thought of it ${v.sex === 'm' ? 'himself' : 'herself'}, start to finish, and was proud of it. It's ${r.years} years. It's ${usd(r.pay ?? 0)} a month to ${hi} family, and you don't ever want to be late.`
    : has(v, 'twofaced') || has(v, 'smooth') ? `${F} said it would be an honour. ${H} had tears in ${hi} eyes. ${H} hasn't been seen at the courthouse, or at the club, and ${hi} telephone rings and rings.` : `${F} let you get to the end of it. "And what would you be doing," ${h} asked, "while I was doing that?"`;
  return r.ok
    ? `You had ${F} up to the house and gave ${hm} the good chair. ${H} went home with an envelope and the rest of the lasagne. ${H}'d forgotten more by the time ${h} reached the corner than most men ever know.`
    : `${F} took it. ${H} said thank you, twice, and folded it very small. You didn't care for the way ${h} asked if you wanted a receipt.`;
}
export function playerCut(c: Ctx, v: Person, how: Cut): string {
  const no = barred(c, v, how);
  if (no) return no;
  const cost = how === 'carry' ? 0 : cutCost(c.w, how, v), r = cut(c, me(c), v, how);
  if (how !== 'away' || r.ok) pay(c, cost, how === 'pay' ? `looking after ${nm(v)}` : how === 'kin' ? `a train ticket and a black suit` : `a passage for ${nm(v)}`);
  return tell(c, v, how, r);
}

/** The player names a right hand, or does without one. It takes as long as saying so. */
export function cmdHand(c: Ctx, id?: number): string {
  const { w } = c, p = me(c), was = handOf(w, p);
  if (!p || !gives(p)) return 'You have nobody to send your word through.';
  if (id === undefined) { dropHand(w, p); return was ? `You told ${first(was)} you'd do your own talking from now on. ${He(was)} still knows what ${he(was)} knows.` : 'You do your own talking.'; }
  const v = P(w, id);
  if (!couldCarry(w, p, v)) return 'It has to be one of your own, and at liberty.';
  if ((p.handsLost ?? 0) > 0 && loyalty(w, v.id, p.id) < 40 && c.rng.chance(Math.min(0.75, 0.25 * p.handsLost!))) { remember(w, p.id, v.id, { kind: 'slight', act: 'refused_carry', w: 5 }); return `${first(v)} asked what happened to the last one. You said he'd had bad luck. ${first(v)} said luck like that ran in the job, and that ${he(v)} had a bad back.`; }
  if (was) dropHand(w, p);
  nameHand(w, p, v, 'trust');
  return `${first(v)} it is. ${p.rank === 'capo' ? 'Anything serious you want done, you tell' : 'What you want done, you tell'} ${him(v)}, and ${he(v)} tells whoever does it.`;
}

/** The player's man above has decided something about him, and he has only the man's manners to go by. */
export function kindly(c: Ctx, by: Person, how: string, k: string, inv: Investigation | undefined): string {
  const { w, rng } = c, p = me(c), B = first(by), strikes = () => { const s = shooterFor(w, by, p); return startScheme(c, 'murder', by, p, 'he could have named somebody', { accomplices: s ? [s] : [], noRecruit: true }); };
  if (k === 'go') {
    if (how === 'kill') { const s = strikes(); s.progress = 55; return `You went. You caught two flounder and ${he(by)} caught a boot. On the way in ${he(by)} let you walk ahead of ${him(by)} on the jetty, and there was a second car in the lot with its lights off. Somebody's children came along just then with a dog. ${B} said you should do this again.`; }
    if (how === 'pay') { const n = Math.round(300 * infl(w) / 10) * 10; p.wealth += n; (w.ledger ??= []).push({ day: w.day, line: `from ${nm(by)}, for your trouble`, amount: n }); remember(w, p.id, by.id, { kind: 'debt', act: 'made_it_right', w: 8 }); return `You went. You caught two flounder. On the way home ${he(by)} put an envelope in your pocket with ${usd(n)} in it, and said you had the best memory of any man ${he(by)} knew, and you should give it a rest.`; }
    return `You went. You caught two flounder and got sunburnt. ${B} talked about ${his(by)} knees for five hours. As far as you can tell ${he(by)} only wanted to go fishing.`;
  }
  if (k === 'ask') {
    const ok = rng.chance(askOdds(c, by));
    remember(w, by.id, p.id, { kind: ok ? 'esteem' : 'slight', act: 'asked_if_killed', w: ok ? 14 : 6 });
    if (ok) return `You asked ${him(by)} straight out if you'd be coming back from this fishing trip. ${B} looked at the rods. Then ${he(by)} put them back in the closet and shut the door on them, and the two of you had a coffee, and you told ${him(by)} exactly what you hadn't told anybody.`;
    if (how === 'kill') strikes().progress = 30;
    return `You asked ${him(by)} straight out if you'd be coming back from this fishing trip. ${B} laughed a good deal too long. "Listen to this one," ${he(by)} said, to an empty room.`;
  }
  if (k === 'strike') { startScheme(c, 'murder', p, by, 'it was him or you', { noRecruit: true }).progress = 25; return `You said Saturday was no good. You've started finding out what ${he(by)} does with ${his(by)} Saturdays.`; }
  if (k === 'law' && inv) { if (live(inv.trail) && inv.trail.path.indexOf(p.id) > inv.trail.at) stepUp(c, inv, inv.trail, p); else flip(c, p, inv); return `You rang the number on the card from a drugstore on the far side of town. They sent a car with a rug in it. You told them whose word it was, and then you told them how ${he(by)} takes ${his(by)} coffee, because you couldn't seem to stop.`; }
  if (k === 'run') { p.outfitId = null; p.rank = 'none'; p.capo = undefined; ensureIndex(w).gen++; remember(w, by.id, p.id, { kind: 'slight', act: 'refused_favour', w: 8 }); return `You sent word that you had a cold, and by Saturday you had left the outfit, the flat and a good overcoat.`; }
  return 'You said you had a cold.';
}
export const askOdds = (c: Ctx, by: Person) => clamp(0.35 + (skill(me(c), 'presence') - 8) * 0.035 + loyalty(c.w, by.id, me(c).id) / 200 - (has(by, 'cruel') ? 0.15 : 0) - (has(by, 'paranoid') ? 0.12 : 0), 0.1, 0.85);

export function wireChainLetters() {
  wireChain();
  chainHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  handHooks.offer = (c, by, why) => raise(c, 'hand_offer', { by: by.id, patsy: why === 'patsy' ? 1 : 0 });
  handHooks.lost = (c, who) => raise(c, 'hand_lost', { who: who.id });
  wireVerbs();
}
export const slipOdds = (c: Ctx) => clamp(0.3 - (skill(me(c), 'discretion') - 7) * 0.02 - (skill(me(c), 'cunning') - 7) * 0.01, 0.08, 0.45);

// ---------------------------------------------------------------- on a man's page

const canName = (x: AX) => (x.w.work ?? []).filter((y) => namesUp(y, x.t.id) === x.pl.id && pathOf(y).includes(x.t.id));
function wireVerbs() {
  if (VERBS.some((v) => v.key === 'righthand')) return;
  VERBS.push({
    key: 'righthand', group: 'crew', hours: 1, label: 'Your right hand', show: (x) => gives(x.pl) && (x.pl.hand?.who === x.t.id || couldCarry(x.w, x.pl, x.t)),
    hint: 'Serious orders go through {him}, so the man who does the work never heard it from you. You can change your mind any day.',
    opts: [
      { key: 'name', label: (x) => { const h = handOf(x.w, x.pl); return h ? `Use ${him(x.t)} instead of ${first(h)}` : `Make ${him(x.t)} your right hand`; }, show: (x) => x.pl.hand?.who !== x.t.id,
        hint: (x) => `${He(x.t)} works like anybody else, and picks up a little standing for each serious order ${he(x.t)} carries. ${Math.max(1, Math.round(muddle(x.t) * 100))} in 100 that ${he(x.t)} passes one on wrong. ${He(x.t)} becomes the one ${x.t.sex === 'm' ? 'man' : 'woman'} who can name you.`,
        run: (c, x) => cmdHand(c, x.t.id) },
      { key: 'drop', label: 'Do your own talking again', show: (x) => x.pl.hand?.who === x.t.id, hint: 'From today you give your orders yourself. What {he} has already carried, {he} still knows.', run: (c) => cmdHand(c) },
    ],
  });
  VERBS.push({
    key: 'link', group: 'scheme', hours: 2, label: '{He} can name you', show: (x) => x.t.outfitId === x.pl.outfitId && canName(x).length > 0 && !isAway(x.w, x.t),
    hint: (x) => { const xs = whatHeKnows(x.w, x.t, x.pl.id); return `You gave ${him(x.t)} the word for ${workList(xs.length ? xs : canName(x), 2)}. If they ever ask ${him(x.t)} whose idea it was, it was yours.${trailOf(x.w, x.pl.id, x.t.id)?.t.heard?.includes(x.pl.id) ? ' They are asking.' : ''}`; },
    opts: WAYS.map((how) => ({
      key: how, label: (x: AX) => LABEL[how](ctx(x), x.t), hint: (x: AX) => HINT[how](ctx(x), x.t), hours: how === 'kill' ? 3 : 2,
      show: (x: AX) => how !== 'kin' || (!!brotherOf(x.w, x.t) && !!trailOf(x.w, x.pl.id, x.t.id)?.t.heard?.includes(x.pl.id)),
      block: (x: AX) => barred(ctx(x), x.t, how), run: (c: Ctx, x: AX) => playerCut(c, x.t, how),
    })),
  });
}
const ctx = (x: AX): Ctx => ctxOf(x.w);
