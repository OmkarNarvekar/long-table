// What goes wrong on a big day, and what now and then goes right. Each finds the people that it needs among whoever is really there, and
// isn't told if it can't. An answer does something to the day: who's away, who's tired, how much is done, how the front of the shop feels.
import type { Job } from '../../../data/shops/kit';
import { He, he, him, his, nm } from '../../../text';
import type { SkillKey } from '../../../types';
import { age, remember } from '../../../world';
import { cap, era, free, isAlive, lim, me, P, pay, skill, $, type Ctx, type Person, type World } from '../../kit';
import { MARKET } from '../../honest/data/markets';
import { mainOf } from '../../honest/market';
import { did, glad, honestOf, isHonest, named, side } from '../../honest/state';
import type { ShopV2 } from '../../honest/types';
import { wasAsked, whoCould } from '../../room';
import type { DayV2, MateV2 } from '../types';

/** What a snag can see and do. */
export interface Told {
  c: Ctx; w: World; d: DayV2; s: ShopV2; x: Record<string, number>; jobs: Job[]; p: (k: string) => Person; mate: (id: number) => MateV2 | undefined;
  /** How likely he is to bring it off himself, and whether he does. */
  odds: (k: SkillKey, base: number) => number; try: (k: SkillKey, base: number) => boolean;
  away: (id: number, hours: number) => void; tire: (id: number | undefined, n: number) => void;
  /** A share of a job done or undone, and more of everything to do. */
  push: (job: number, share: number) => void; more: (n: number) => void; join: (id: number) => void;
}
export interface SnagOpt { key: string; label: string; hint: string; block?: string; /** It isn't something that an honest man does, so nobody does it unless he says so. */ crooked?: boolean; run: () => string }
export interface Snag { key: string; weight?: number; when: (t: Told) => Record<string, number> | undefined; title: (t: Told) => string; text: (t: Told) => string; opts: (t: Told) => SnagOpt[] }

const o = (key: string, label: string, hint: string, run: () => string, block?: string): SnagOpt => ({ key, label, hint, run, ...(block ? { block } : {}) });
const mates = (t: Told) => t.d.team.filter((m) => m.id !== t.w.player.charId && (m.away ?? 0) <= t.d.hour && P(t.w, m.id)).map((m) => m.id);
const one = (t: Told, k = 'who') => { const l = mates(t); return l.length ? { [k]: t.c.rng.pick(l) } : undefined; };
const mood = (t: Told, n: number) => { t.d.mood = lim(t.d.mood + n); };
const small = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const word = (t: Told, k: SkillKey, base: number) => { const p = t.odds(k, base); return `It goes by your ${k}: ${p > 0.7 ? 'likely' : p > 0.48 ? 'better than even' : 'a long shot'}.`; };
/** A job that has been begun and isn't finished. */
const going = (t: Told, from = 0) => t.jobs.findIndex((_j, i) => i >= from && t.d.done[i] > t.d.need[i] * 0.12 && t.d.done[i] < t.d.need[i]);

export const SNAGS: Snag[] = [
  {
    key: 'quarrel', when: (t) => { const l = t.c.rng.shuffle(mates(t)); return l.length > 1 ? { who: l[0], two: l[1] } : undefined; }, title: (t) => `${t.p('who').first} and ${t.p('two').first} aren't speaking`,
    text: (t) => `It's about a spoon. It isn't about a spoon. ${nm(t.p('who'))} has told the wall that some people want watching, and ${nm(t.p('two'))} has put something down so hard that it bent.`,
    opts: (t) => [
      o('apart', 'Send one of them out for some air', `${t.p('who').first} would be gone for an hour.`, () => { t.away(t.x.who, 1); return `${He(t.p('who'))} walked round the block, and came back with a new spoon.`; }),
      o('both', '"Not today."', word(t, 'presence', 0.55), () => { if (t.try('presence', 0.55)) { t.tire(t.x.who, -1); t.tire(t.x.two, -1); return 'You didn\'t raise your voice. They looked at the floor, and then one of them laughed, and that was the end of it.'; } t.away(t.x.who, 1); t.away(t.x.two, 1); return 'It turned out to be about somebody\'s sister, in 1911. They went out in the yard to settle it, and you were two pairs of hands short.'; }),
      o('leave', 'Leave them to it', 'They\'d both work, and they wouldn\'t do it well.', () => { t.d.flaws++; t.tire(t.x.who, 1); return 'They worked back to back. Something was spoiled, and each of them told you who had done it.'; }),
    ],
  },
  {
    key: 'child', weight: 1.3, when: (t) => { for (const id of t.c.rng.shuffle(mates(t))) { const kid = P(t.w, id)!.children.map((k) => P(t.w, k)).find((k) => isAlive(k) && age(t.w, k!) < 12); if (kid) return { who: id, kid: kid.id }; } return undefined; }, title: (t) => `${t.p('kid').first} has a fever`,
    text: (t) => `Somebody's girl ran all the way. ${nm(t.p('who'))}'s ${t.p('kid').sex === 'f' ? 'daughter' : 'son'} ${t.p('kid').first} is burning up, and asking for ${him(t.p('who'))}. ${He(t.p('who'))} hasn't said anything. ${He(t.p('who'))} has gone on working, and has done the same one twice.`,
    opts: (t) => [
      o('go', '"Go home. Go on."', `You'd be without ${him(t.p('who'))} for the rest of the day.`, () => { t.away(t.x.who, 20); glad(t.w, t.x.who, 30); remember(t.w, t.x.who, me(t.w).id, { kind: 'debt', act: 'v2_h_fever', w: 26 }); return `${He(t.p('who'))} went without ${his(t.p('who'))} coat. Everybody moved up one, without being told.`; }),
      o('doctor', `Send a doctor, and pay for it: ${$(era(t.w, 15))}`, `${He(t.p('who'))}'d be gone for an hour, to see.`, () => { pay(t.w, -era(t.w, 15), 'a doctor'); t.away(t.x.who, 1); glad(t.w, t.x.who, 16); return `The doctor said that it was a tooth. ${t.p('who').first} was back inside the hour, singing.`; }),
      o('stay', '"When this is done."', `${He(t.p('who'))}'d stay. You'd both know what you'd said.`, () => { t.d.flaws++; glad(t.w, t.x.who, -34); return `${He(t.p('who'))} stayed. ${He(t.p('who'))} didn't look at you again all day. It was only a tooth, as it turned out.`; }),
    ],
  },
  {
    key: 'broken', weight: 1.4, when: (t) => { const i = going(t); return i >= 0 ? { job: i } : undefined; }, title: () => 'It has stopped',
    text: (t) => `There was a bang, and then there was a smell. ${t.jobs[t.x.job].label}: whatever does that has stopped doing it. Everybody is standing round it with their hands on their hips.`,
    opts: (t) => { const best = [...mates(t)].sort((a, b) => skill(P(t.w, b)!, 'nerve') - skill(P(t.w, a)!, 'nerve'))[0]; return [
      o('kick', 'Kick it', word(t, 'nerve', 0.42), () => { if (t.try('nerve', 0.42)) return 'You kicked it where your father used to. It coughed, and went on as if nothing had been said.'; t.push(t.x.job, -0.22); return 'You kicked it. Some of what was in it is on the ceiling.'; }),
      o('man', `Send for the man: ${$(era(t.w, 22))}`, 'He\'s good, and he knows what day it is.', () => { pay(t.w, -era(t.w, 22), 'a repair'); return 'He put one finger in it, and turned something, and held his hand out. It took him nine seconds, and you counted every one of them.'; }),
      ...(best !== undefined ? [o('next', 'Carry it to next door\'s', `${P(t.w, best)!.first} would be back and forth for two hours.${(honestOf(t.w)?.sides.trade ?? 0) > 45 ? ' They\'d be glad to.' : ' They may not be pleased.'}`, () => { t.away(best, 2); side(t.w, 'trade', -3); return (honestOf(t.w)?.sides.trade ?? 0) > 45 ? 'Next door cleared a space before you\'d finished asking. They\'ve all come out to watch.' : 'Next door said that they supposed so, and looked at the clock while they said it.'; })] : []),
    ]; },
  },
  {
    key: 'changed', weight: 1.2, when: (t) => (t.d.done[1] > 0 ? {} : undefined), title: () => 'They\'d like it a little different',
    text: (t) => `${nm(P(t.w, t.d.who)!)} is at the side door, and is so sorry, and has been thinking. It's still ${t.d.what}. It's only that it ought to be the other way about.\n\nEverybody in the back has stopped to listen.`,
    opts: (t) => [
      o('yes', '"Of course."', 'Some of what\'s done would have to be done again.', () => { t.push(1, -0.14); t.push(2, -0.2); mood(t, 4); named(t.s, 2); return 'You said it with a smile, and you were still smiling when you\'d shut the door, and nobody liked to look at it.'; }),
      o('price', '"That\'ll be extra."', word(t, 'cunning', 0.45), () => { if (t.try('cunning', 0.45)) { t.d.pay = Math.round(t.d.pay * 1.2 / 5) * 5; t.push(2, -0.12); return 'You named a figure. There was a silence, and then a purse. You\'d have done it for half of that.'; } t.d.pay = Math.round(t.d.pay * 0.93 / 5) * 5; t.push(2, -0.12); return 'You were told what a cousin in Baltimore would have charged. You did it, and it came off the price.'; }),
      o('no', '"It\'s too late for that."', word(t, 'presence', 0.5), () => { if (t.try('presence', 0.5)) return 'You took a hand in both of yours, and said that it was going to be beautiful. That was all that anybody had wanted to hear.'; t.d.pay = Math.round(t.d.pay * 0.85 / 5) * 5; return 'There were tears. They went on for longer than it would have taken to change it.'; }),
    ],
  },
  {
    key: 'inspector', when: () => ({}), title: () => 'There\'s a man with a form', text: () => 'He\'s from the city, and he has picked today. He says that he can come back, but he\'d have to write down that he had to. He\'s already looking at the stairs.',
    opts: (t) => { const h = whoCould(t.c, 'hall', t.s.hood)[0], l = mates(t), g = l[0]; return [
      ...(h ? [o('ring', 'Ring somebody who can ring somebody', 'It\'d be one more thing that they\'ve done for you.', () => { wasAsked(t.c, h.key, 'hall', 'Had an inspector called away on a busy day'); return 'The telephone went, and it was for him. He said "Now?" and then he said "Yes, sir." He left his pencil.'; })] : []),
      ...(g !== undefined ? [o('show', `Have ${P(t.w, g)!.first} show him round`, 'It would take an hour, and he might like what he saw.', () => { t.away(g, 1); side(t.w, 'city', 4); return `${P(t.w, g)!.first} showed him everything, including a photograph of a dog. He signed it on the way out without reading it.`; })] : []),
      o('carry', 'Put something in his arms', word(t, 'presence', 0.4), () => { if (t.try('presence', 0.4)) { t.push(3, 0.16); return '"Mind your back," you said, and gave him a tray. He carried for an hour with his hat on. He says that he hasn\'t enjoyed himself so much since the army.'; } side(t.w, 'city', -6); t.d.hour = Math.min(t.d.hours - 1, t.d.hour + 1); return 'He put it down, and got out a second form. It cost you an hour.'; }),
    ]; },
  },
  {
    key: 'short', weight: 1.3, when: (t) => (t.d.done[0] < t.d.need[0] ? { who: mates(t)[0] ?? -1 } : undefined), title: (t) => `You're running out of ${MARKET[mainOf(t.s)].one}`,
    text: (t) => `Somebody counted, and somebody else counted, and there isn't enough ${MARKET[mainOf(t.s)].one} to finish. It's too early for the wholesaler, and it's too late to have thought of it yesterday.`,
    opts: (t) => [
      ...(t.s.stock ? [o('store', 'Fetch it up from the store room', 'You bought ahead. There\'s plenty.', () => { t.tire(undefined, -0.5); return 'You went down with a lamp, and there it was, up to the ceiling. Somebody cheered. You tried to look as if you\'d planned it.'; })] : []),
      ...(t.x.who >= 0 ? [o('send', `Send ${P(t.w, t.x.who)!.first} across town`, 'An hour there and back, at a run.', () => { t.away(t.x.who, 1); pay(t.w, -era(t.w, 9), MARKET[mainOf(t.s)].one); return `${P(t.w, t.x.who)!.first} came back in the front seat of a milk van. Nobody has asked about it.`; })] : []),
      o('ask', 'Knock on the other shops', (honestOf(t.w)?.sides.trade ?? 0) > 42 ? 'They think well of you. They\'d open up.' : 'You haven\'t been much of a neighbour lately.', () => { if ((honestOf(t.w)?.sides.trade ?? 0) > 42) { t.push(0, 0.08); return 'Four doors opened. You came back with a bit from each of them, and one had a boy attached to it who wanted to help.'; } t.d.hour = Math.min(t.d.hours - 1, t.d.hour + 1); return 'One of them opened a window and asked if you knew what time it was. You found some in the end. It took an hour.'; }),
      o('thin', 'Make it go further', 'It\'ll be done in time. It won\'t be what they ordered.', () => { t.d.flaws += 2; t.push(0, 0.2); return 'Nobody said anything while you did it. You\'ve all eaten worse.'; }),
    ],
  },
  {
    key: 'hands', weight: 1.4, when: (t) => { const r = t.s.regulars.filter((q) => q.glad > 58 && free(t.w, P(t.w, q.id)) && age(t.w, P(t.w, q.id)!) < 72 && !t.mate(q.id)).sort((a, b) => b.glad - a.glad)[0]; return r ? { who: r.id } : undefined; }, title: (t) => `${t.p('who').first} has rolled up ${his(t.p('who'))} sleeves`,
    text: (t) => `${nm(t.p('who'))} came in for the usual, and looked past you into the back, and took off ${his(t.p('who'))} coat. "Well," ${he(t.p('who'))} said, "where do you want me?"`,
    opts: (t) => [
      o('yes', 'Find an apron', 'Another pair of hands until it\'s finished. They\'ve never done it before.', () => { t.join(t.x.who); glad(t.w, t.x.who, 12); return `It goes round ${him(t.p('who'))} twice. ${He(t.p('who'))} asked what everything was called.`; }),
      o('front', '"Could you talk to them, out there?"', `${He(t.p('who'))} knows everybody.`, () => { mood(t, 34); glad(t.w, t.x.who, 8); return `${He(t.p('who'))} stood on a box and told them all about it, with gestures. They've stopped minding. Some of them have gone home for their mothers.`; }),
    ],
  },
  {
    key: 'usual', when: (t) => { const r = t.c.rng.shuffle(t.s.regulars.filter((q) => free(t.w, P(t.w, q.id)) && age(t.w, P(t.w, q.id)!) > 48 && !t.mate(q.id)))[0]; return r ? { who: r.id } : undefined; }, title: (t) => `${t.p('who').first} only wants the usual`,
    text: (t) => `There are forty things on fire, and ${nm(t.p('who'))} is at the counter with the right money in ${his(t.p('who'))} hand. ${He(t.p('who'))}'s been coming in since you opened. ${He(t.p('who'))}'d like the usual. ${He(t.p('who'))} doesn't want to be any trouble.`,
    opts: (t) => [
      o('serve', 'Go out and do it yourself, properly', 'It\'d take you an hour, by the time you\'d heard about the knee.', () => { if (t.mate(me(t.w).id)) t.away(me(t.w).id, 1); glad(t.w, t.x.who, 30); mood(t, 18); named(t.s, 2); return `You wrapped it, and asked about the knee, and listened. When you went back in they'd managed without you. That was a surprise to everybody.`; }),
      o('seat', 'Find a chair, and something hot', 'It isn\'t the usual. It\'s something.', () => { mood(t, 8); glad(t.w, t.x.who, 4); return `${He(t.p('who'))} sat by the wall all morning, giving advice.`; }),
      o('wait', '"You\'ll have to come back."', 'You haven\'t got the time.', () => { glad(t.w, t.x.who, -26); mood(t, -10); return `${He(t.p('who'))} said that ${he(t.p('who'))} quite understood, and put the money away one coin at a time.`; }),
    ],
  },
  {
    key: 'dropped', weight: 1.2, when: (t) => { const x = one(t), i = going(t, 1); return x && i > 0 ? { ...x, job: i } : undefined; }, title: (t) => `${t.p('who').first} has dropped it`,
    text: (t) => `It wasn't one of them. It was a whole load, down the cellar steps, and it went on falling for some time. ${nm(t.p('who'))} is standing at the top with ${his(t.p('who'))} arms still held out.`,
    opts: (t) => [
      o('laugh', 'Laugh', 'It\'s gone. You may as well.', () => { t.push(t.x.job, -0.18); t.tire(undefined, -2); glad(t.w, t.x.who, 10); return 'You couldn\'t help it, and then nobody could. Somebody had to go and stand in the yard. You all went back to it as if you\'d slept.'; }),
      o('shout', 'Say what you think', 'It\'d wake them up.', () => { t.push(t.x.job, -0.07); t.tire(undefined, 1); glad(t.w, t.x.who, -16); return 'You said it, and they heard it across the road. They saved what they could, very fast, with their heads down.'; }),
      o('self', 'Make up for it yourself', 'You\'d get it back. You\'d feel it later.', () => { if (t.mate(me(t.w).id)) t.tire(me(t.w).id, 3); t.push(t.x.job, -0.03); return 'You did two people\'s work for an hour without looking up. Somebody put a glass of water near you, and took it away empty.'; }),
    ],
  },
  {
    key: 'wheels', when: (t) => (t.d.hour >= 3 ? {} : undefined), title: () => 'It won\'t start', text: () => 'It started yesterday. It\'s started every day for a year. It\'s sitting at the kerb with its doors open, and everything that\'s finished has to go in it.',
    opts: (t) => { const h = whoCould(t.c, 'raid', t.s.hood)[0]; return [
      o('push', 'Everybody out, and push', 'They\'d be tired. It might go.', () => { t.tire(undefined, 1.5); return t.try('nerve', 0.6) ? 'It went at the bottom of the hill. The whole street clapped, and it came back round the corner sounding its horn.' : 'You pushed it to the bottom of the hill, and then you had to carry everything down to it.'; }),
      o('prams', 'Ask the street', t.s.name_ > 52 ? 'People like you. They\'ve got prams.' : 'You\'re not sure that they\'d come.', () => { if (t.s.name_ > 52) { t.push(3, 0.2); mood(t, 10); return 'Nineteen prams, two handcarts and a priest\'s bicycle. It went down the avenue like a procession, and people took their hats off to it.'; } t.push(3, -0.1); return 'One man came, with a barrow. He wanted to talk about the barrow.'; }),
      ...(isHonest(t.w) && honestOf(t.w)?.envelope ? [{ crooked: true, ...o('friend', 'There\'s a man with a lorry who\'d do it for nothing', 'It wouldn\'t be for nothing.', () => { t.push(3, 0.15); side(t.w, 'street', 10); did(t.w, 'Borrowed a lorry from the people who collect the envelope.', { crossed: true, knows: honestOf(t.w)!.envelope!.who }); return 'It was there in four minutes, very clean, with two quiet men who wouldn\'t take anything. One of them asked how you\'d been keeping.'; }) }] : []),
      ...(h && !isHonest(t.w) ? [o('patrol', 'Ask a policeman that you know for his wagon', 'It\'d be one more thing that he\'s done for you.', () => { wasAsked(t.c, h.key, 'raid', 'Lent a police wagon for a delivery'); t.push(3, 0.15); return 'It went across town with the bell ringing. Everybody got out of the way. There was a drunk in the back, and he held the big one steady.'; })] : []),
    ]; },
  },
  {
    key: 'song', weight: 0.9, when: (t) => one(t), title: (t) => `${t.p('who').first} has begun to sing`, text: (t) => `Nobody asked ${him(t.p('who'))} to. It's an old one, with a great many verses, and ${he(t.p('who'))} has a voice like a gate. One at a time the others are coming in on the end of the line.`,
    opts: (t) => [
      o('join', 'Come in on the chorus', 'You\'d all forget your feet.', () => { t.tire(undefined, -2.5); glad(t.w, t.x.who, 6); return 'There were people at the back window, listening. You did all the verses, including the one about the bishop.'; }),
      o('beat', 'Bang out the time on a tin', 'It\'d go faster if they kept time.', () => { const i = going(t); if (i >= 0) t.push(i, 0.12); return 'By the fourth verse you could have set a clock by them.'; }),
    ],
  },
  {
    key: 'count', when: (t) => (t.d.hour <= 3 ? {} : undefined), title: () => 'It says sixty more than you thought', text: () => 'You\'ve found the bit of paper, and it was behind the clock. There\'s a number on it, and it isn\'t the number that you\'ve been working to. It has been behind the clock for eleven days.',
    opts: (t) => [
      o('do', 'Do sixty more', 'They\'d pay for them.', () => { t.more(0.13); t.d.pay = Math.round(t.d.pay * 1.2 / 5) * 5; return 'You told them. Nobody spoke, and then somebody turned the lamp up.'; }),
      o('less', 'Make them a little smaller', word(t, 'cunning', 0.5), () => { if (t.try('cunning', 0.5)) return 'You did it with a ruler. If they notice, they\'ll think it\'s the plates.'; t.d.flaws += 2; return 'They look like samples.'; }),
      o('say', 'Send somebody to tell them', 'They\'d know that you\'d lost the paper.', () => { t.d.pay = Math.round(t.d.pay * 0.9 / 5) * 5; mood(t, 3); return 'They were very nice about it. Eleven of them weren\'t coming anyway, on account of a lawsuit.'; }),
    ],
  },
  {
    key: 'photo', when: (t) => (t.d.hour >= 2 ? {} : undefined), title: () => 'There\'s somebody from the Clarion', text: () => 'He\'s got a camera and a cold, and he\'s heard what you\'re doing in here. He\'d like to stand in the corner. If it comes out right, everybody will see it. If it doesn\'t, everybody will see it.',
    opts: (t) => [
      o('in', '"Mind the floor. It\'s wet."', 'It\'ll be in the paper, however it turns out.', () => { t.d.shot = true; return 'He stood on a chair. Everybody\'s back is straighter, and somebody has put on lipstick.'; }),
      o('no', '"Come back when we\'ve washed."', 'Nobody will know how it went but you.', () => 'He took one of the door, so as not to have wasted the trip.'),
    ],
  },
  {
    key: 'heat', weight: 1.1, when: (t) => (t.d.team.some((m) => m.tired >= 3) ? {} : undefined), title: () => 'They\'re on their last legs', text: (t) => `Nobody has complained. It's the quiet that you notice. ${cap(small(P(t.w, [...t.d.team].sort((a, b) => b.tired - a.tired)[0].id)!.first))} has been wiping the same bit of table for some time.`,
    opts: (t) => [
      o('stop', 'Everybody sit down', 'You\'d lose the whole of an hour, and get it back.', () => { t.tire(undefined, -5); t.d.hour = Math.min(t.d.hours - 1, t.d.hour + 1); return 'You sat on sacks in the yard and ate standing-up food sitting down. Somebody told the one about the nun. You went back in like new people.'; }),
      o('coffee', `Coffee, and something in it: ${$(era(t.w, 6))}`, 'It\'d help. It wouldn\'t last.', () => { pay(t.w, -era(t.w, 6), 'coffee'); t.tire(undefined, -2); return 'It was mostly something.'; }),
      o('on', '"Nearly there."', 'You aren\'t, and they can count.', () => { t.tire(undefined, 0.5); return 'They nodded. You\'d have preferred it if somebody had argued.'; }),
    ],
  },
  {
    key: 'collector', weight: 1.3, when: (t) => { const e = honestOf(t.w)?.envelope; return isHonest(t.w) && e && (e.stands === 'paying' || e.stands === 'refusing') && free(t.w, P(t.w, e.who)) ? { who: e.who } : undefined; }, title: (t) => `It's Friday, and it's ${t.p('who').first}`,
    text: (t) => `${nm(t.p('who'))} has come about the envelope, and has stopped in the doorway with ${his(t.p('who'))} hat in ${his(t.p('who'))} hand. ${He(t.p('who'))} can see what sort of day it is. ${He(t.p('who'))} says that ${he(t.p('who'))} can wait.`,
    opts: (t) => [
      o('tray', '"Hold this."', word(t, 'nerve', 0.42), () => { if (t.try('nerve', 0.42)) { t.join(t.x.who); const e = honestOf(t.w)!.envelope!; e.press = lim(e.press - 16); return `${He(t.p('who'))} held it. Then ${he(t.p('who'))} held another one. It has been two hours, and ${he(t.p('who'))}'s asked if there's an apron.`; } const e = honestOf(t.w)!.envelope!; e.press = lim(e.press + 8); mood(t, -14); return `${He(t.p('who'))} looked at it, and put it down on the floor, and stood next to it. People have started leaving.`; }),
      o('feed', 'Give him something to eat, and a stool', 'He\'d be out of the way.', () => { mood(t, -4); const e = honestOf(t.w)!.envelope!; e.press = lim(e.press - 5); return `${He(t.p('who'))} had three. ${He(t.p('who'))} went away without mentioning it, and came back for ${his(t.p('who'))} hat.`; }),
      o('out', '"Not today. Look at us."', 'He\'d go. He\'d remember.', () => { const e = honestOf(t.w)!.envelope!; e.press = lim(e.press + 10); named(t.s, 2); return `Everybody had stopped, and everybody was holding something. ${He(t.p('who'))} counted them, and put ${his(t.p('who'))} hat back on.`; }),
    ],
  },
];
