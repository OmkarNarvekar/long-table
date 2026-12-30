// Courting: a faction inside the player's own outfit wants him, or, if he is the boss, wants something from him.
// The one-off letter ("a drink after the wake") became a story: the approach, the case they make, what they want of
// him, the day the demand is made, the ultimatum, and what comes of it, with the real faction state under it all
// (family.ts keeps the factions; this is how the player lives alongside one).
import type { Faction, Outfit, Person, Thread, World } from '../types';
import { has, isAlive, loyalty, remember, skill, type Ctx } from '../world';
import { Cap, first, nm, him, he, his, He, numberWord } from '../text';
import { yearOf } from '../calendar';
import { endFaction, factionLabel } from '../family';
import { esteem, slight, bond, price } from '../scenekit';
import { bump, close, go, heatBy, isMe, live, me, num, openThread, per, registerArc, say, type Arc, type TAct, type TOpt } from './kit';
import { answers, ending, one, put } from './ladder';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

const factionOf = (w: World, t: Thread): Faction | undefined => w.factions.find((f) => f.id === num(t, 'faction', -1));
const GOAL: Record<string, string> = { young: 'open the books and give the younger men a say, and a bigger piece', narcotics: 'let the family take the powder money everybody else is taking', old_guard: 'keep the family out of narcotics, the way the old man wanted it', claimant: 'put a different man in the chair', blood: 'have the right son named, and the wrong one thanked', legit: 'make the family legitimate, one restaurant at a time' };

type Told = [string, string];
const RUMOUR = (some: string, why: string, goal: string): Told[] => [
  ['{m} and {his} friends', `It reached you the way it always does, from a barber and a waiter, in that order. {M} has been buying drinks for ${some} in the back of a club, and the talk is all about how the family is run, and who's eating well and who isn't. ${why} They want to ${goal}. Nobody has asked you for anything yet.`],
  ['A table that goes quiet', `There's a table in the club that goes quiet when you come in, and starts up again too soon. {M} sits at it with ${some}. ${why} What they'd like, you're told, is to ${goal}. They've all begun to stand up for you very politely.`],
  ['Who was at the christening', `Somebody's wife mentioned who had been at a christening, and then mentioned who had been in the garage. It was {M}, with ${some}, for two hours, in their good shoes. ${why} They mean to ${goal}, when they've found out how many of them there are.`],
  ['{m} is paying', `{M} has never been known to pay for a round, and this month {he} has paid for six. ${why} The ones who drank them, ${some}, have all come away of the opinion that somebody ought to ${goal}. The barman kept the bills for you.`],
];
const ANSWER = (n: number, goal: string): Told[] => { const behind = n > 0 ? `${numberWord(n)} ${n === 1 ? 'man' : 'men'}` : 'nobody'; return [
  ['{m} wants a word', `{M} came to see you with ${behind} behind {him} and {his} hat in {his} hand. {He} made no demand. {He} made a suggestion: somebody ought to ${goal}. Everybody in the room knew what a suggestion is.`],
  ['After the coffee', `{M} waited until the coffee had been cleared, which was well brought up of {him}, and then put it to you that you might ${goal}. There was ${behind} standing by the door, looking at the ceiling. They'd like to know by the next table.`],
  ['It had been written down', `{M} had it written down on a card, in capitals, and read it to you: they would like you to ${goal}. {He} turned the card over and there was a second part, about respect. ${n > 0 ? `${Cap(behind)} at the back moved ${n === 1 ? 'his' : 'their'} lips along with it.` : 'Nobody had come with {him} to hear it.'}`],
]; };
/** He was told that you'd think about it, and he has come to hear what you thought. */
const PUTOFF = (some: string, n: number): Told[] => [
  ['Have you thought about it?', `"Have you thought about it?" said {M}. You'd told {him} that you would. {He} had brought {his} own chair this time, and ${some} came in after {him} and found somewhere to lean.`],
  ['{m} is back', `{M} is back, and {he} hasn't brought the hat. You asked {him} for time and {he}'s been counting it. The thing {he} wants is the same thing. ${n > 1 ? 'You\'ve run out of ways to look surprised.' : 'You could see that {he}\'d expected not to have to say it again.'}`],
  ['The drawer', `Everybody in the club has begun to ask you how the thinking is going. {M} has been telling them that you're a careful thinker. {He} came in today for the result, and so did ${some}.`],
  ['The same stairs', `They were on your stairs when you came down, {M} and ${some}, all with the same face on. Nothing had been decided, you told them. {m} said that a good deal had been decided, by them, while they were waiting.`],
];
/** You went for his men, and it didn't come off. */
const CRUSHED = (some: string): Told[] => [
  ['{m} knows what you offered', `{M} came in and put a list on your table. It was everything that you'd offered {his} friends to stop being {his} friends, with the sums. ${Cap(some)} stood behind {him}, and one of them said that his was wrong, it had been more.`],
  ['They came all together', `You'd meant to see them one at a time. They came all together, {M} in front and ${some} behind. {m} said that {he} understood you'd been asking after them. They want what they wanted before, and now they want it with an apology.`],
  ['A martyr, in a new tie', `Being gone after has done wonders for {M}. People stand up for {him}. {He} came to see you in a new tie, with ${some}, and said that {he} bore no grudge, loudly enough for the kitchen. {He}'d still like an answer.`],
];
const APPROACH = (why: string, goal: string): Told[] => [
  ['A drink after the wake', `{M} buys you a drink at the back of the wake, between the ham and the dead man's brothers, and talks for an hour about how the family is run. ${why} {He} wants to ${goal}. {He} doesn't ask you for anything. {He} asks what you think, and you know what that means.`],
  ['A lift home', `It was raining, and {M} said that {he} was going your way. {He} went round your block three times. ${why} Somebody ought to ${goal}, {he} said, watching the road. {He}'d been wondering who else thought so. It had stopped raining by the time that {he} let you out.`],
  ['Two tickets', `{M} had two tickets for the ball game and had thought of you. {He} didn't look at the field once. ${why} By the seventh inning {he} had got as far as saying that some of them would like to ${goal}, and asked if you wanted a hot dog.`],
  ['{m} asks after you', `{M} has started to ask how you are, and to wait for the answer. Today {he} shut the door first. ${why} There are a few of them, it seems, who would like to ${goal}. {He} said "a few" the way people say it when they've been counting.`],
];
const CASE = (claimant: boolean, goal: string): Told[] => { const it = claimant ? 'There\'s no quarrel with the family, {he} says. There\'s a quarrel with the chair, and somebody else would sit in it better, and {he} won\'t tell you who {he} has in mind.' : `They want to ${goal}, and they say they've got the people to ask for it.`; return [
  ['What {m} is offering', `{m} lays it out over a plate of tripe you didn't order. ${it} They want you because you're known, and because a thing like this has to have a face on it, and most of them have seen theirs.`],
  ['The back of an envelope', `{m} drew it for you on the back of an envelope: a square for the table, a cross for each of them, and a cross with a question mark, which was you. ${it} Then {he} set light to the envelope, and burned {his} thumb.`],
  ['Three rooms', `You were taken through three rooms to hear it, and there was nobody in the first two. ${it} {m} has asked everybody else on {his} list, you gathered, and most of them had asked if you were in it yet.`],
]; };

/** Offered by the quarterly faction round: the player is of the kind this faction wants. True when a story has taken the place of the letter. */
export function courtViaThread(c: Ctx, f: Faction): boolean {
  const { w } = c;
  const p = me(c);
  if (!p || w.player.auto || w.player.delegate?.factions || live(w, 'courting').some((t) => num(t, 'faction') === f.id) || live(w, 'courting').length >= 1) return false;
  const l = per(w, f.leader);
  if (!l || !isAlive(l)) return false;
  openThread(c, 'courting', { a: p.id, b: l.id, c: per(w, w.outfits[f.outfit]?.boss)?.id, outfit: f.outfit, stage: 'approach', wait: [10, 30], heat: 10, vars: { faction: f.id, side: 0 } });
  return true;
}

/** Offered when a faction forms in the player's own outfit and he is the boss. */
export function bossHearsOf(c: Ctx, o: Outfit, f: Faction) {
  const { w } = c;
  const p = me(c);
  if (!p || p.rank !== 'boss' || p.outfitId !== o.id || w.player.auto || live(w, 'courting').length >= 1) return;
  openThread(c, 'courting', { a: p.id, b: f.leader, outfit: o.id, stage: 'rumour', wait: [20, 50], heat: 20, vars: { faction: f.id, boss: 1 } });
}

const courting: Arc = {
  kind: 'courting', noun: 'A faction', cap: 1,
  name: (c, t) => { const f = factionOf(c.w, t); return f ? factionLabel(f, c.w).replace(/^./, (s) => s.toUpperCase()) : 'A faction'; },
  line: (c, t) => {
    const f = factionOf(c.w, t), l = per(c.w, t.b);
    if (!f || !l) return 'It has blown over.';
    const boss = t.vars.boss === 1;
    return boss
      ? `${nm(l)} and ${factionLabel(f, c.w)}: ${t.stage === 'rumour' ? 'they have started drinking together, loudly' : t.stage === 'answer' ? 'the delegation has come, and wants an answer' : 'they are waiting on you'}. They want to ${GOAL[f.kind] ?? 'change something'}.`
      : `${nm(l)} wants you with ${factionLabel(f, c.w)}, who want to ${GOAL[f.kind] ?? 'change something'}. ${t.stage === 'approach' ? `${He(l)} has made ${his(l)} approach.` : t.stage === 'case' ? `You have heard ${him(l)} out.` : t.stage === 'member' ? (p(c)?.faction === f.id ? 'You are one of them.' : 'You have not joined.') : 'The ultimatum has been given.'}`;
  },
  mine: () => true,
  over: (c, t) => {
    const f = factionOf(c.w, t), P = me(c);
    if (!P || !isAlive(P) || P.id !== t.a) return 'passed';
    if (!f) return 'it blew over';
    if (f.ended) {
      const out = String(f.outcome ?? 'faded');
      const l = per(c.w, f.leader), boss = per(c.w, c.w.outfits[f.outfit]?.boss);
      const mine = P.faction === f.id || f.members.includes(P.id);
      if (mine && !t.vars.boss) {
        if (out === 'backed down' || out === 'faded') { P.standing = Math.max(0, P.standing - 1); if (boss) slight(c.w, boss, P, 'was_one_of_them', 4); say(c, t, `${nm(l)} backed down, and the men who stood with ${him(l!)} went home with their hats low. The old man remembers every one of them, and what they ordered.`); }
        else if (out === 'coup') { P.standing += 2; say(c, t, `${nm(l)} has gone for the chair. Those who stood with ${him(l!)} stand where ${he(l!)} stands now, and there is no going home.`); }
        else if (out === 'split') say(c, t, `${nm(l)} walked out with the men who stood with ${him(l!)}, down the middle of the room with the whole club watching. You were one of them.`);
      } else if (!t.vars.boss) say(c, t, out === 'coup' ? `${nm(l)} has gone for the chair, and you thank God and your mother's candles you were not in the room.` : `It ended: ${out}.`);
      else say(c, t, `The matter of ${factionLabel(f, c.w)} ended: ${out}.`);
      return `ended: ${out}`;
    }
    if (!t.vars.boss && P.outfitId !== t.outfit) return 'you left the outfit';
    return undefined;
  },
  beat: (c, t) => {
    const { w } = c;
    const f = factionOf(w, t), P = me(c), l = per(w, t.b);
    if (!f || !P || !l || !isAlive(l)) return undefined;
    const o = w.outfits[f.outfit];
    const boss = per(w, o?.boss);
    const L = first(l);
    const goal = GOAL[f.kind] ?? 'change something';
    const mk = (key: string, label: string, hint: string, wt: number, fn: (c2: Ctx) => string, extra: Partial<TOpt> = {}): TOpt => ({ key, label, hint, w: wt, ...extra, run: (c2) => fn(c2) });
    const join = (c2: Ctx) => { P.faction = f.id; if (!f.members.includes(P.id)) f.members.push(P.id); bond(c2.w, l, P, 'friends', 10); remember(c2.w, P.id, l.id, { kind: 'bond', act: 'friends', w: 10 }); go(c2, t, 'member', [60, 110]); };
    const report = (c2: Ctx) => { if (boss) remember(c2.w, boss.id, P.id, { kind: 'debt', act: 'warned', w: 22 }); if (dice(c2, 40)) remember(c2.w, l.id, P.id, { kind: 'betrayal', act: 'gave_up_plot', w: 36 }); close(c2, t, 'reported', 'You told the old man.'); };

    // ------------------------------------------------ the boss hears of one
    const L2 = (x: Told) => ({ title: put(w, l, x[0]), text: put(w, l, x[1]) }), say1 = (c2: Ctx, key: string, xs: (string | false | undefined)[]) => put(w, l, ending(c2, `courting.${key}`, xs));
    const men = (n: number) => `${numberWord(n)} ${n === 1 ? 'man' : 'men'}`, why = f.why ?? '', B = boss ? nm(boss) : 'the old man', bf = boss ? first(boss) : 'the old man', bhe = boss ? he(boss) : 'he', bhis = boss ? his(boss) : 'his', bhim = boss ? him(boss) : 'him';
    if (t.vars.boss === 1) {
      const strength = f.members.length, n = strength - 1, some = n > 0 ? men(n) : 'a few people';
      if (t.stage === 'rumour') return {
        stamp: 'A QUIET WORD', art: 'alley', me: true, ...L2(one(c, t, 'r', RUMOUR(some, why, goal))!),
        opts: answers(t, [
          mk('listen', 'Have somebody listen in', `Cunning ${skill(P, 'cunning')}. It tells you what ${he(l)} really wants.`, 3, (c2) => { go(c2, t, 'answer', [40, 90]); return `${say1(c2, 'listen', [
            'You put a man at the next table with a newspaper and a bad cough. He came back with what {m} says in front of the others and, more useful, what {m} says after they\'ve gone home.',
            'The boy who collects the glasses in there has an aunt who owes you a kindness. He can\'t read, but he can do {m}\'s voice.',
            'You had a man fall asleep in the corner of that room, three nights running. He\'s good at it. He dreamed the whole conversation.'])} ${f.behind ?? 'It is more personal than the speeches.'}`; }),
          mk('favour', `Do ${L} a favour before ${he(l)} asks for one`, 'A seat at the table, a piece of something. Somebody bought early comes cheap.', 1, (c2) => { l.standing += 3; remember(c2.w, l.id, P.id, { kind: 'debt', act: 'favour', w: 10 }); heatBy(t, -20); go(c2, t, 'answer', [60, 120]); return say1(c2, 'favour', [
            'You gave {m} something {he} hadn\'t asked for, with nobody watching, like slipping a bill to a headwaiter. The talk in the club changed its tune. Whether it stopped is another matter.',
            'You moved {m} up two places at the table and asked after {his} knee. {He} sat there all evening with nothing to complain of, and it didn\'t suit {him}.',
            '{m} got a small piece of something, and a word from you with it. {He} bought the drinks that night as usual, and for once {he} talked about baseball.']); }),
          mk('ignore', 'Pay it no mind', 'Boys talk.', 1, (c2) => { go(c2, t, 'answer', [40, 90]); return say1(c2, 'ignore', [
            'You told yourself that boys talk. Men tell themselves that for years, up until the morning somebody doesn\'t.',
            'You said that if you listened to everything that\'s said in the back of a club you\'d never hear the band.',
            'You thanked the barber and overtipped him. You didn\'t ask the waiter anything, and he looked sorry about it.']); }),
        ]),
      };
      const last = String(t.vars.since ?? ''), again = num(t, 'waits');
      // a man who has been told to wait is told so for longer the second time
      const back = (c2: Ctx, how: string) => { t.vars.since = how; const k = bump(t, 'waits', 1); go(c2, t, 'answer', k < 2 ? [60, 120] : [90, 150]); };
      return {
        stamp: 'A QUIET WORD', art: 'table', me: true, ...L2(last === 'crush' ? one(c, t, 'crushed', CRUSHED(some))! : last === 'wait' ? one(c, t, 'waited', PUTOFF(some, again))! : one(c, t, 'a', ANSWER(n, f.kind === 'claimant' ? 'think about stepping down' : goal))!),
        opts: answers(t, [
          mk('hear', 'Hear them, and give a little', 'It buys time and costs something. Some will call it wisdom. Some will call it something else.', 2, (c2) => { heatBy(t, -25); if (f.leader === l.id) l.standing += 2; endFaction(w, f, 'backed down'); close(c2, t, 'conceded', 'You gave a little.'); return say1(c2, 'hear', [
            'You gave {m} the seat {he}\'d wanted, and a promise about the books, and a cigar for good measure. The room let its breath out. It\'ll be said that you listen. It\'ll be said by people who want something.',
            'They had asked for four things. You gave them the second one, and a smaller version of the third, and {m} shook your hand before {he} had worked out which was which.',
            'You said yes to a part of it so quickly that {m} had most of a speech left over. {He} gave it anyway, on the stairs.',
            'You let {m} have it, near enough, and asked {him} to stay to supper. {He} ate like somebody who had expected to be thrown out.']); }),
          mk('crush', `Take ${his(l)} men from ${him(l)}, one at a time`, `Presence ${skill(P, 'presence')}. If it works ${he(l)}'s alone. If it doesn't ${he(l)}'s a martyr, and martyrs get statues.`, 1, (c2) => { if (dice(c2, pct(0.4 + (skill(P, 'presence') - 8) * 0.04 + (1 - Math.min(1, strength / 6)) * 0.2))) { l.standing = Math.max(0, l.standing - 10); remember(c2.w, l.id, P.id, { kind: 'humiliation', act: 'crushed_faction', w: 16, witnesses: 8 }); endFaction(w, f, 'backed down'); close(c2, t, 'crushed', 'You broke it.'); return say1(c2, 'crush', [
            'You took {his} friends from {him} a drink at a time, until it was {m} alone at a table with three empty chairs. It is done. {He} won\'t forget, and neither will they.',
            'You asked each of them, separately, what {m} had promised him. Then you let them compare. By the Sunday they\'d stopped speaking to {him}, and to each other.',
            'One was given a racket, one was given a talking to, and one found his car on its roof. {m} came to see you by {self}, and stood, as nobody had thought to bring a chair.']); } heatBy(t, 20); back(c2, 'crush'); return say1(c2, 'crushfail', [
            'You tried, and {m} made a story of it, with {self} in the part of the injured party. {His} friends are closer than before, and louder.',
            'The first one that you spoke to went straight to {m} and told {him} what you\'d offered. The second one had heard what you offered the first, and wanted more.',
            'You sat down next to {m}\'s best friend and put an arm round him. He looked at the arm. He was back at {m}\'s table before the ice had melted.']); }),
          mk('wait', 'Say you will think about it', 'It is not a no, and it is not a yes.', 2, (c2) => { heatBy(t, 8); back(c2, 'wait'); return say1(c2, 'wait', [
            'You told {m} you would think about it. {He} thanked you for your time and put {his} hat on slowly. Everybody knows what it means to be told that.',
            'You said that it was a big thing to ask on a small breakfast. {m} looked at your plate, which had been a large one, and said {he}\'d come back.',
            '"Leave it with me," you said. {m} asked where, exactly. You pointed at the drawer. {He} watched you shut it.',
            'You wrote it down while {m} watched, every word, and read it back to {him}, and thanked {him}. {He} was in the street before {he} noticed that it was all you\'d done.']); }),
        ]),
      };
    }

    // ------------------------------------------------ a man in the crew is courted
    if (t.stage === 'approach') return {
      stamp: 'A QUIET WORD', art: 'alley', me: true, ...L2(one(c, t, 'a', APPROACH(why, goal))!),
      opts: answers(t, [
        mk('hear', `Hear ${him(l)} out`, 'No promises. You learn what they want and what they will give.', 3, (c2) => { go(c2, t, 'case', [30, 70]); return say1(c2, 'hearout', [
          'You let {m} talk and said only that you would think about it. It was true. You thought about it all the way home.',
          'You nodded in the places where a person nods. {m} said that you were easy to talk to, and paid.',
          'You asked two questions. {m} answered a third one, that you hadn\'t asked, and looked round to see who was near.']); }),
        mk('join', 'Count yourself in', 'You stand with them. When they move, you move.', 1, (c2) => { join(c2); return say1(c2, 'join', [
          'You told {m} you were with {him}. {He} bought you another, and shook your hand with both of {his}. You are one of them now.',
          '"You haven\'t heard the rest of it," said {m}. You said that you\'d heard enough. You\'re one of them now, and you still don\'t know the rest of it.']); }),
        mk('decline', 'Say it is not for you', `${He(l)} will not hold it against you. Not for long, anyway.`, 1, (c2) => { esteem(c2.w, l, P, 'did_not_say_yes', 2); close(c2, t, 'declined', 'You said no.'); return say1(c2, 'decline', [
          'You said it was not for you. {m} said {he} understood, and was sorry to hear it, like a salesman already looking over your shoulder at the next customer.',
          'You said no, and that you hadn\'t heard a word. "A word of what?" said {m}, and that was both of you out of it.']); }),
        mk('report', `Tell ${bf}`, 'It may be the loyal thing. It is also an informer\'s thing, and the street has one word for those.', 0.5, (c2) => { report(c2); return say1(c2, 'report', [
          `You told ${bf} what was said. ${Cap(bhe)} listened, said nothing, and ate ${bhis} soup. {m} hasn't said anything to you since. You keep waiting for {him} to.`,
          `${Cap(bf)} thanked you for coming, and asked who else had been in the room. You hadn't thought about who had seen you there. {m} had.`]); }),
      ]),
    };
    if (t.stage === 'case') {
      const cun = skill(P, 'cunning');
      const x = L2(one(c, t, 'c', CASE(f.kind === 'claimant', goal))!);
      return {
        stamp: 'A QUIET WORD', art: 'table', me: true, title: x.title, text: `${x.text} ${cun >= 10 ? `You see what ${he(l)} isn't saying: ${f.behind ?? 'it is more about the one who is asking than about the family.'}` : ''}`.trim(),
        opts: answers(t, [
          mk('price', 'Ask what is in it for you', `${L} will make a promise. It will not be put in writing, and ${he(l)} will have forgotten the date by Christmas.`, 2, (c2) => { t.vars.promise = 1; join(c2); P.standing += 2; return say1(c2, 'price', [
            '{m} said you\'d have a crew of your own in a year, if it came off, and the books would be opened for anybody you vouched for. {He} said it with {his} hand over {his} heart. You are one of them now, and you\'ll find out what it was worth.',
            '"What do you want?" said {m}. You told {him}. {He} agreed to it so fast that you wished you\'d asked for more, and then you wondered about it. You\'re one of them now.']); }),
          mk('join', 'Join them', 'No price. You believe in it.', 1, (c2) => { join(c2); return say1(c2, 'joinfree', [
            `You told {m} you were with them. You asked for nothing. {He}'ll remember that, and so will {his} friends, and so will whoever it is that reports to ${bf}.`,
            'You said that you\'d do it for nothing. {m} told the others, and one of them asked what was wrong with you. You are one of them now.']); }),
          mk('stall', 'Say you need time', 'Another month, and the thing will have moved on without you.', 2, (c2) => { go(c2, t, 'member', [60, 110]); return say1(c2, 'stall', [
            '{m} said {he} understood, and that there was no hurry. {He} said it twice. There is a hurry.',
            'You said that you\'d have to sleep on it. {m} told you to sleep quickly.']); }),
          mk('report', `Tell ${bf}`, 'Loyal to one, a traitor to the other. It depends whose side you are on, and you haven\'t decided.', 0.5, (c2) => { report(c2); return say1(c2, 'report2', [
            `You told ${bf}. ${Cap(bhe)} thanked you, patted your cheek like a nephew's, and said no more.`,
            `You told ${bf} all of it. ${Cap(bhe)} had most of it already, from somebody else, and corrected you on the date.`]); }),
        ]),
      };
    }
    if (t.stage === 'member') {
      const inIt = P.faction === f.id;
      if (!f.demanded) return undefined;   // nothing to decide until they have put it to the boss
      const said = f.outcome === 'refused' ? 'no' : f.outcome === 'conceded' ? 'yes, of a kind' : 'a long look, and a pause for the coffee', took = f.members.length - (inIt ? 2 : 1), with_ = took > 0 ? men(took) : 'nobody';
      return {
        stamp: 'A QUIET WORD', art: 'door', me: true, ...L2(inIt ? one(c, t, 'in', [
          ['They have put it to the boss', `{M} went to the table${took > 0 ? ` with ${with_}` : ''} and put it to ${B}: they want to ${goal}. The answer was ${said}. You were there, standing behind {m} with your coat buttoned, and everybody saw you stand. Your name is said at the table now with theirs.`],
          ['Where you stood', `It has been said out loud, to ${B}: they want to ${goal}. {M} did the talking and you did the standing. There was a mirror behind ${bf}, and you could see your own face in it. The answer was ${said}.`],
        ] as Told[])! : one(c, t, 'out', [
          ['{m} has put it to the boss', `{M} went to the table${took > 0 ? ` with ${with_}` : ''} and put it to ${B}: they want to ${goal}. The answer was ${said}. You weren't there. Everybody noticed you weren't.`],
          ['You heard about it after', `You heard it from the cloakroom girl: {M}, ${took > 0 ? with_ : 'alone'}, and ${B} with ${bhis} napkin still on. They want to ${goal}. The answer was ${said}. Both sides have asked her where you were.`],
        ] as Told[])!),
        opts: answers(t, inIt ? [
          mk('stay', 'Stand with them', `It is done. ${Cap(bf)} knows your face.`, 3, (c2) => { bump(t, 'side', 1); remember(c2.w, l.id, P.id, { kind: 'bond', act: 'stood_with_him', w: 14 }); if (boss) slight(c2.w, boss, P, 'was_one_of_them', 6); go(c2, t, 'break', [40, 100]); return say1(c2, 'stay', [
            `You stayed at {m}'s back. ${Cap(bf)} never looked at you once, and that was how ${bhe} looked at you.`,
            `You stayed where you were. ${Cap(bf)} asked everybody's name on the way out, and ${bhe} has known yours for some time.`]); }),
          mk('quiet', 'Step back, quietly', 'You will not be one of the ones they remember, if you are lucky.', 1, (c2) => { P.faction = undefined; f.members = f.members.filter((id) => id !== P.id); slight(c2.w, l, P, 'slipped_away', 6); go(c2, t, 'break', [40, 100]); return say1(c2, 'back', [
            'You stepped back from the table and let the others stand. You did it with your eyes on the carpet. {m} noticed. {m} has a long list.',
            'You went to see about the car and didn\'t come back. When they counted themselves in the street they were one short, and {m} said your name.']); }),
        ] : [mk('on', 'Wait and see', 'You are watching, and watching is a choice.', 1, (c2) => { go(c2, t, 'break', [40, 100]); return say1(c2, 'watch', ['You watched it from the back of the room with your hands in your pockets and did not move.', 'You told both sides that you\'d had a cold. You bought a handkerchief, to go with it.']); })]),
      };
    }
    // break: the ultimatum
    if (!f.ultimatum) return undefined;
    const inIt = P.faction === f.id, whose = inIt ? `You are one of them, and ${bf} knows it.` : 'You are not one of them, and {m} knows it.';
    return {
      stamp: 'A QUIET WORD', art: 'telephone', me: true, ...L2(one(c, t, 'u', [
        ['The ultimatum', `{M} has given ${B} until the next table. {He} didn't ask for an answer. {He} said what day {he}'d be coming for it. ${whose} You had better know which side of the door you're on.`],
        ['A day has been named', `There's a day. {M} named it to ${B} politely, and left ${bhim} to finish ${bhis} lunch, and ${bhe} hasn't. Somebody has been round the club counting the doors. ${whose}`],
        ['Everybody has gone home early', `The club was empty by nine. {M} has told ${B} to choose, and by when, and nobody wants to be seen sitting next to anybody until it's done. ${whose}`],
      ] as Told[])!),
      opts: answers(t, inIt ? [
        mk('stand', 'Stay with them', 'Whatever follows, you are with them. A split, you walk out with them. A coup, you are in it to your neck.', 1, (c2) => { remember(c2.w, l.id, P.id, { kind: 'bond', act: 'stood_with_him', w: 14 }); close(c2, t, 'stood', 'You stayed to the end.'); return say1(c2, 'stand', [
          'You told {m} you would be at {his} back. {He} didn\'t thank you. {He} took off {his} hat and put it back on.',
          'You said that you\'d be there. {m} asked if you had anybody who ought to be told, and gave you a minute with the telephone.'].slice(0, yearOf(w.day) < 1925 ? 1 : 2)); }),
        mk('slip', 'Slip away before it comes', 'It will be remembered who left. It will also be remembered that you were not there when it counted.', 2, (c2) => { P.faction = undefined; f.members = f.members.filter((id) => id !== P.id); remember(c2.w, l.id, P.id, { kind: 'betrayal', act: 'left_him', w: 20 }); if (boss) esteem(c2.w, boss, P, 'stayed_loyal', 8); close(c2, t, 'slipped away', 'You left them.'); return say1(c2, 'slip', [
          `You went to ${B} and said you were done. ${Cap(bhe)} didn't ask why. ${Cap(bhe)} nodded once, and went on eating. {m} will not forget the day. {He}'ll remember what the weather was.`,
          `You went in by the kitchen and told ${B} that you'd been standing in the wrong place. "I saw," ${bhe} said. Out by the bins you met another of them, coming in to say the same.`]); }),
        mk('warn', `Warn ${bf} now`, 'Loyalty, at the worst moment. It might save a lot of blood. A lot of it might be yours.', 0.5, (c2) => { P.faction = undefined; f.members = f.members.filter((id) => id !== P.id); remember(c2.w, l.id, P.id, { kind: 'betrayal', act: 'gave_up_plot', w: 44 }); if (boss) remember(c2.w, boss.id, P.id, { kind: 'debt', act: 'warned', w: 28 }); close(c2, t, 'warned', 'You warned the boss.'); return say1(c2, 'warn', [
          `You told ${B} what was coming, and when. Both of them will remember that you did, and neither will send flowers.`,
          `You told ${B} the hour, the car and the door. ${Cap(bhe)} wrote down the hour. You've had the light on since.`]); }),
      ] : [mk('on', 'Stay out of it', 'It is not yours yet. It may be.', 1, (c2) => { close(c2, t, 'stayed out', 'You stayed out.'); return say1(c2, 'out', ['You stayed out of it and ate your supper. It will go the way it goes.', 'You went to the shore for the day. It rained, and the man with the deckchairs asked who you were hiding from.']); })]),
    };
  },
  acts: () => [] as TAct[],
};
registerArc(courting);
const p = (c: Ctx) => me(c);
void has; void loyalty; void price; void money; void isMe; void pct;
