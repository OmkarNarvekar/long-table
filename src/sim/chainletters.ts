// Letters about whose word it was (chain.ts, hands.ts). The player gives orders, so somebody can name him: he hears that they are
// asking, and has one man to do something about. Or he is the man in the middle, with a detective on one side of him and somebody
// who is being very pleasant on the other. Also the job of carrying another man's word, and the ways to take a link out from a page.
import { VERBS, type AX } from './approaches';
import { act, brotherOf, chainHooks, cut, cutCost, cutOdds, live, shooterFor, stepUp, trailOf, wireChain, type Cut, type CutResult } from './chain';
import { evMonth, evOpt as opt, raise, registerSpecs } from './events';
import { couldCarry, dropHand, gives, handHooks, handOf, muddle, nameHand } from './hands';
import { activeInformant, flip } from './informants';
import { namesUp, pathOf, TONGUE, tongueOf, whatHeKnows, workList } from './knows';
import { addEvidence, caseFor } from './law';
import { infl } from './kit';
import { sendToPrison } from './prison';
import { startScheme } from './schemes';
import { Cap, first, He, he, him, His, his, nm } from './text';
import { YEAR } from './calendar';
import type { Investigation, Person, Trail, World } from './types';
import { ctxOf, ensureIndex, has, isAlive, isAway, isInside, kinLabel, loyalty, P, remember, skill, type Ctx } from './world';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const pct = (n: number) => `${Math.round(n * 100)}%`;
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
export const pay = (c: Ctx, n: number, line: string) => { if (!n) return; me(c).wealth -= n; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: -n }); };
const gone = 'It had settled itself before the letter was opened.';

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
  registerSpecs({
    hand_lost: {
      title: (c, x) => { const v = P(c.w, Number(x.who)); return v ? `${first(v)} has been made capo` : 'A man you used to send word by'; },
      text: (c, x) => {
        const v = P(c.w, Number(x.who));
        if (!isAlive(v)) return gone;
        return `${evMonth(c)}. ${nm(v)} is a capo now, and a capo doesn't carry another capo's word. From today you give your orders to your men yourself. ${He(v)} still knows what ${he(v)} carried for you. If you want somebody new to say it for you, it has to be one of your own soldiers. You don't have to decide today.`;
      },
      options: (c) => {
        const p = me(c);
        const men = Object.values(c.w.people).filter((q) => couldCarry(c.w, p, q)).sort((a, b) => loyalty(c.w, b.id, p.id) - loyalty(c.w, a.id, p.id)).slice(0, 3);
        return [...men.map((q) => opt(`n${q.id}`, `Name ${nm(q)}`, `${He(q)} carries your word from today.`)), opt('hold', 'Hold off', 'Do your own talking for now. You can name somebody later, on the Department page.')];
      },
      auto: () => 'hold',
      resolve: (c, _x, k) => k.startsWith('n') ? cmdHand(c, Number(k.slice(1))) : 'You will go on giving your orders yourself, and think about who.',
    },
    chain_sign: {
      title: () => 'They are asking whose idea it was',
      text: (c, x) => {
        const s = scene(c, x), v = s?.v;
        if (!s || !isAlive(v)) return gone;
        const doer = P(c.w, s.t.path[0]);
        return `${evMonth(c)}. Two detectives had a long lunch at the place across from the club and paid for it themselves, which nobody can remember happening. They were asking about ${s.t.what}. They know who did it. What they want now is who told ${doer && doer.id !== v.id ? nm(doer) : him(v)} to. Somebody has been helping them, and you don't know who, or how far up they've got. You know this much: you said it to ${nm(v)}, and to nobody else. ${first(v)} is the one ${v.sex === 'm' ? 'man' : 'woman'} alive who can put your name to it.`;
      },
      options: (c, x) => {
        const v = scene(c, x)?.v;
        if (!isAlive(v)) return [opt('leave', 'Leave it')];
        return [...waysFor(c, v).map((h) => { const no = barred(c, v, h); return { ...opt(h, LABEL[h](c, v), HINT[h](c, v), no), off: !!no }; }), opt('leave', `"${first(v)}'s all right"`, `Costs nothing. People say ${he(v)} ${TONGUE[tongueOf(c, v)].replace('himself', v.sex === 'm' ? 'himself' : 'herself')}.`)];
      },
      auto: (c, x) => { const v = scene(c, x)?.v; return isAlive(v) && !barred(c, v, 'pay') ? 'pay' : 'leave'; },
      resolve: (c, x, k) => {
        const s = scene(c, x);
        if (!s || !isAlive(s.v)) return gone;
        if (k === 'leave') return `You left ${first(s.v)} alone. ${He(s.v)} waved to you from the barber's chair on Friday, with the sheet on.`;
        return playerCut(c, s.v, k as Cut);
      },
    },
    chain_squeeze: {
      title: () => 'They only want one name',
      text: (c, x) => {
        const s = scene(c, x), p = me(c), i = s ? s.t.path.indexOf(p.id) : -1, up = s && i >= 0 ? P(c.w, s.t.path[i + 1]) : undefined;
        if (!s || !isAlive(up)) return gone;
        const lead = P(c.w, s.inv.lead);
        return `${evMonth(c)}. ${lead ? nm(lead) : 'A detective'} was sitting on your front step when you got home, eating an apple. Somebody has already told ${lead ? him(lead) : 'him'} it was you who passed on the word about ${s.t.what}. ${lead ? He(lead) : 'He'} isn't even angry about it. "You didn't dream it up," ${lead ? he(lead) : 'he'} said. "Somebody told you. I only want the one name, and then you can go in to your dinner." The one name is ${nm(up)}.`;
      },
      options: (c, x) => {
        const s = scene(c, x), p = me(c), up = s ? P(c.w, s.t.path[s.t.path.indexOf(p.id) + 1]) : undefined;
        if (!s || !isAlive(up)) return [opt('shut', 'Go in to dinner')];
        return [
          opt('shut', '"Mind the cat on your way out"', 'They keep what they have on you, and it stays with you. They may be back.'),
          opt('warn', `Go and tell ${first(up)}`, `${He(up)} will think better of you for it. ${He(up)} will also know that you're the only thing between ${him(up)} and them.`),
          opt('carry', '"It was my idea"', `You plead to it and do three to six years. It stops with you. ${first(up)} will owe you for it.`),
          opt('name', `"${nm(up)}"`, 'You become an informant. Your own trouble goes quiet, and every day after this you could be found out.'),
        ];
      },
      auto: () => 'shut',
      resolve: (c, x, k) => {
        const s = scene(c, x), p = me(c), i = s ? s.t.path.indexOf(p.id) : -1, up = s && i >= 0 ? P(c.w, s.t.path[i + 1]) : undefined;
        if (!s || !isAlive(up)) return gone;
        if (k === 'name') { stepUp(c, s.inv, s.t, p); return `You said it to the apple, more or less. ${Cap(he(P(c.w, s.inv.lead) ?? p))} wrote it down, and spelled it right the first time, so they'd had it already and only wanted to hear it. Your dinner was cold.`; }
        if (k === 'carry') {
          const y = c.rng.int(3, 6);
          s.t.end = c.w.day; s.t.how = 'cut'; (s.inv.worked ??= []).push(s.t.work);
          addEvidence(s.inv, 'witness', p.id, 6, c.w.day, 'his own word that it was his idea', p.id);
          remember(c.w, up.id, p.id, { kind: 'debt', act: 'carried_it', w: 34 });
          p.standing = Math.min(100, p.standing + 10);
          const o = up.outfitId !== null ? c.w.outfits[up.outfitId] : undefined, n = Math.round(1500 * infl(c.w) / 50) * 50;
          if (o && o.cash > n * 2) { o.cash -= n; p.wealth += n; (c.w.ledger ??= []).push({ day: c.w.day, line: `from ${nm(up)}, for the family`, amount: n }); }
          sendToPrison(c, p, 'coldwater', c.w.day + y * YEAR, 'something you said was your own idea', s.inv.id);
          return `You told the judge you'd thought of it in the bath. ${y} years. ${first(up)} was in the back of the court with ${his(up)} hat off, and ${he(up)} was at your house before you were in the van.`;
        }
        if (k === 'warn') {
          remember(c.w, up.id, p.id, { kind: 'esteem', act: 'came_and_said', w: 12 });
          const hard = has(up, 'cruel') || has(up, 'paranoid') || has(up, 'coward');
          if (c.rng.chance(hard ? 0.6 : 0.2)) raise(c, 'chain_kind', { inv: s.inv.id, by: up.id, how: hard && c.rng.chance(0.6) ? 'kill' : 'pay' });
          return `${first(up)} thanked you, and asked who else you'd told, and then asked it again while ${he(up)} was pouring. "Nobody," you said, both times.`;
        }
        return `You went in to your dinner. In the morning there was an apple core on the step.`;
      },
    },
    // `how` is what he has in mind. The letter gives only his manners
    chain_kind: {
      title: (c, x) => `${first(P(c.w, Number(x.by)))} wants to take you fishing`,
      text: (c, x) => {
        const by = P(c.w, Number(x.by)), s = scene(c, x);
        if (!isAlive(by)) return gone;
        const sign = x.how === 'kill' ? `When you came into the club ${he(by)} stopped talking, and the man ${he(by)} was talking to went out by the kitchen.` : x.how === 'pay' ? `${He(by)} asked if you were all right for money.` : `${He(by)} has bought a new reel, and will show it to anybody who stands still.`;
        return `${evMonth(c)}. ${nm(by)} has started being nice to you. ${He(by)} asked after your mother by name. ${He(by)} held your coat. Now ${he(by)} wants the two of you to drive out to the island on Saturday, early, for the flounder. In all the time you've known ${him(by)} ${he(by)} has never mentioned a flounder.${s ? ` They have been asking about ${s.t.what} again, and you're the one who could tell them who wanted it.` : ''} ${sign}`;
      },
      options: (c, x) => {
        const by = P(c.w, Number(x.by)), s = scene(c, x);
        if (!isAlive(by)) return [opt('go', 'Leave it')];
        return [
          opt('go', '"I\'ll bring the sandwiches"', 'It may be only fishing.'),
          opt('ask', `(Presence) Ask ${him(by)} what this is`, `${pct(askOdds(c, by))} that it clears the air. If not, ${he(by)} knows that you know.`),
          opt('strike', `Say yes, and get to ${him(by)} first`, `You start arranging it. If you're wrong about ${him(by)}, you've killed a man for asking after your mother.`),
          ...(s && !activeInformant(c.w, me(c).id) ? [opt('law', 'Ring the detective', `You give them ${first(by)}, and you belong to them.`)] : []),
          opt('run', 'Get out while it\'s dark', 'You leave the outfit tonight, with nothing. Nobody will look for you very hard.'),
        ];
      },
      auto: () => 'go',
      resolve: (c, x, k) => { const by = P(c.w, Number(x.by)); return isAlive(by) ? kindly(c, by, String(x.how), k, scene(c, x)?.inv) : gone; },
    },
    chain_counsel: {
      title: () => 'You heard it before the boss did',
      text: (c, x) => {
        const s = scene(c, x), v = s?.v, b = s ? P(c.w, s.t.path[s.t.path.length - 1]) : undefined;
        if (!s || !isAlive(v) || !isAlive(b)) return gone;
        return `${evMonth(c)}. A clerk at the courthouse, who likes his Scotch and never has to buy it, tells you they're asking about ${s.t.what}, and that they've stopped asking who did it. They want who ordered it. You sat in the room when ${first(b)} gave the word, and ${he(b)} gave it to ${nm(v)}. If ${first(v)} goes, it stops at ${him(v)}. If ${first(v)} stays, it goes on up to ${first(b)}, and somebody will have to look after things. ${first(b)} hasn't heard. ${He(b)} is upstairs, asking where ${his(b)} glasses are.`;
      },
      options: (c, x) => {
        const s = scene(c, x), v = s?.v, b = s ? P(c.w, s.t.path[s.t.path.length - 1]) : undefined;
        if (!s || !isAlive(v) || !isAlive(b)) return [opt('tell', 'Leave it')];
        const n = cutCost(c.w, 'away', v), no = me(c).wealth < n ? 'You do not have it.' : isInside(c.w, v) ? `${He(v)} is locked up.` : undefined;
        return [
          opt('tell', `Go up and tell ${him(b)}`, `${He(b)} will thank you, and decide about ${first(v)} ${b.sex === 'm' ? 'himself' : 'herself'}.`),
          { ...opt('see', `See to ${first(v)} yourself`, `${usd(n)} to send ${him(v)} abroad, ${pct(cutOdds(c, b, v, 'away'))} that ${he(v)} goes. ${first(b)} will owe you more for hearing about it afterwards.`, no), off: !!no },
          opt('open', 'Say nothing about it', `The way up to ${first(b)} stays open, and there's a chair at the top of it. ${pct(slipOdds(c))} that it comes back to you.`),
        ];
      },
      auto: () => 'tell',
      resolve: (c, x, k) => {
        const s = scene(c, x), v = s?.v, b = s ? P(c.w, s.t.path[s.t.path.length - 1]) : undefined, p = me(c), w = c.w;
        if (!s || !isAlive(v) || !isAlive(b)) return gone;
        if (k === 'see') {
          if (w.people[p.id].wealth < cutCost(w, 'away', v)) return 'You do not have it.';
          const r = cut(c, b, v, 'away');
          if (r.ok) { pay(c, cutCost(w, 'away', v), `a passage for ${nm(v)}`); remember(w, b.id, p.id, { kind: 'debt', act: 'came_and_said', w: 24 }); p.standing = Math.min(100, p.standing + 3); return `${tell(c, v, 'away', r)} You told ${first(b)} on the Sunday, when it was done. ${He(b)} took ${his(b)} glasses off and looked at you, and put them back on.`; }
          return `${tell(c, v, 'away', r)} You'll have to tell ${first(b)} now, and tell ${him(b)} that you tried.`;
        }
        if (k === 'open') {
          w.metrics.leftOpen = (w.metrics.leftOpen ?? 0) + 1;
          if (c.rng.chance(slipOdds(c))) { remember(w, b.id, p.id, { kind: 'betrayal', act: 'kept_it_back', w: 32 }); return `You found ${his(b)} glasses for ${him(b)}, and said it was a quiet week. On Thursday the clerk had one more Scotch than usual and told ${him(b)} the whole thing, and what day he'd told you.`; }
          return `You found ${his(b)} glasses for ${him(b)}. "Anything?" ${he(b)} asked. You said it was a quiet week.`;
        }
        remember(w, b.id, p.id, { kind: 'esteem', act: 'came_and_said', w: 14 });
        act(c, s.inv, b, v, true);
        return `${first(b)} listened to it standing at the window. "${first(v)}," ${he(b)} said. "I held ${his(v)} kid at the font." Then ${he(b)} asked you to send somebody up, and to shut the door.`;
      },
    },
    hand_offer: {
      title: (c, x) => { const by = P(c.w, Number(x.by)); return by ? `${first(by)} wants somebody to carry ${his(by)} word` : 'A quiet word'; },
      text: (c, x) => {
        const by = P(c.w, Number(x.by));
        if (!isAlive(by)) return gone;
        const sign = Number(x.patsy)
          ? `${He(by)} asked who you had at home, and seemed pleased when it wasn't many. ${(by.handsLost ?? 0) > 0 ? 'Nobody has mentioned the man who did it before you.' : `The two men who have been with ${him(by)} longest are studying their shoes.`}`
          : `${He(by)} said ${he(by)}'d thought about it, and that there were men ${he(by)}'d known longer that ${he(by)} wouldn't ask. ${He(by)} told you which ones, too.`;
        return `${evMonth(c)}. ${nm(by)} doesn't want to be heard giving orders any more. When there's something serious to be done, ${he(by)}'ll tell you, and you'll tell whoever does it. You go on working like everybody else. People will see you coming out of ${his(by)} office, and that's worth something on the street. You'd also be the one ${me(c).sex === 'm' ? 'man' : 'woman'} who can say what was said in there. ${sign}`;
      },
      options: (c, x) => {
        const by = P(c.w, Number(x.by));
        if (!isAlive(by)) return [opt('no', 'Leave it')];
        return [
          opt('yes', '"Who do I tell?"', `A little standing for each serious order you carry. If the man you told talks, he names you. If you talk, you name ${him(by)}.`),
          opt('why', '(Cunning) "Why me?"', `${pct(clamp(0.35 + (skill(me(c), 'cunning') - 7) * 0.05, 0.1, 0.9))} that you see what ${he(by)} has in mind. You can still take it.`),
          opt('no', '"I\'d only get it wrong"', `${He(by)} will find somebody else, and think a little less of you.`),
        ];
      },
      auto: () => 'yes',
      resolve: (c, x, k) => {
        const by = P(c.w, Number(x.by)), p = me(c);
        if (!isAlive(by) || by.outfitId !== p.outfitId) return gone;
        const why = Number(x.patsy) ? 'patsy' as const : 'trust' as const;
        if (k === 'no') { remember(c.w, by.id, p.id, { kind: 'slight', act: 'refused_carry', w: 4 }); return `${first(by)} said that was a pity, and looked past you, at the next man along.`; }
        if (k === 'why') {
          const saw = c.rng.chance(clamp(0.35 + (skill(p, 'cunning') - 7) * 0.05, 0.1, 0.9));
          raise(c, 'hand_offer2', { ...x, saw: saw ? 1 : 0 }, true);
          return saw ? (why === 'patsy' ? `"Because you're reliable," ${he(by)} said, and couldn't remember your middle name, or your wife's first one. You've seen men picked for that before. They get picked because the funeral will be small.` : `"Because the last time you were told to keep your mouth shut you kept it shut for a year and a half," ${he(by)} said, "and I only meant till Tuesday." ${He(by)} means it.`) : `"Why not you?" ${he(by)} said, and laughed, and you laughed. You're no further on.`;
        }
        if (!couldCarry(c.w, by, p)) return gone;
        nameHand(c.w, by, p, why);
        return `The first one came on the Monday. ${first(by)} said it into the sink with the tap running, and you said it again to a man in a parked car. It got shorter on the way.`;
      },
    },
    hand_offer2: {
      title: (c, x) => `${first(P(c.w, Number(x.by)))} is waiting for an answer`,
      text: (c, x) => { const by = P(c.w, Number(x.by)); return isAlive(by) ? `${nm(by)} still wants you to carry ${his(by)} word. ${Number(x.saw) ? (Number(x.patsy) ? `You think ${he(by)} wants somebody who won't be missed.` : `You think ${he(by)} wants somebody ${he(by)} can trust, and has looked for one.`) : `You can't tell what ${he(by)} wants with you.`}` : gone; },
      options: () => [opt('yes', '"All right"', 'You carry the word. A little standing each time it is serious.'), opt('no', '"Find somebody else"', 'He will think a little less of you.')],
      auto: () => 'yes',
      resolve: (c, x, k) => {
        const by = P(c.w, Number(x.by)), p = me(c);
        if (!isAlive(by) || !couldCarry(c.w, by, p)) return gone;
        if (k === 'no') { remember(c.w, by.id, p.id, { kind: 'slight', act: 'refused_carry', w: 4 }); return `${first(by)} said to forget ${he(by)} asked. You could see ${he(by)} wasn't going to.`; }
        nameHand(c.w, by, p, Number(x.patsy) ? 'patsy' : 'trust');
        return `You shook on it. ${first(by)}'s hand was dry and yours wasn't.`;
      },
    },
    carry_missed: {
      title: (c, x) => `${first(P(c.w, Number(x.who)))}'s family has had nothing this month`,
      text: (c, x) => { const v = P(c.w, Number(x.who)); return isAlive(v) ? `${nm(v)} is doing your years, and the envelope you promised didn't go. You didn't have it to send. ${His(v)} people have been polite. ${Number(x.n) >= 2 ? 'That is twice. They have stopped being polite, and somebody has looked up the visiting hours.' : 'They asked if it had been left with a neighbour.'} After the third, ${he(v)} is likely to remember whose idea it was.` : gone; },
      options: () => [opt('ok', 'Find the money')],
      auto: () => 'ok',
      resolve: () => undefined,
    },
  }, { chain_sign: 'law', carry_missed: 'notices' });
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
