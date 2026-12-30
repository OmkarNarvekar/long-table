// Bond: a relation inside the family that is built, or lost, one scene at a time. A favour asked, a confidence given, a
// quarrel, a test of what you will stand for, and, years on, what he does when it counts. Each step writes real memories
// between the two, so the dossier tells the same story the Threads page does.
import type { Person, Thread, World } from '../types';
import { age, closeKin, has, isAlive, isJailed, kinLabel, loyalty, remember, skill, type Ctx } from '../world';
import { agree, first, he, him, his, nm } from '../text';
import { schemesAgainst } from '../schemes';
import { addHeat } from '../law';
import { asked, askedOf, bond, dread, esteem, owes, slight, wound } from '../scenekit';
import { bump, close, go, heatBy, isMe, live, me, news, num, openThread, per, registerArc, say, vary, type Arc, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const KIN = new Set(['brother', 'sister', 'cousin', 'nephew', 'niece', 'son', 'daughter', 'father', 'mother', 'uncle', 'aunt']);
/** Has he a mother living, who isn't the one that this is about? */
const mother = ({ w }: Ctx, p: Person, b: Person) => p.mother !== b.id && isAlive(w.people[p.mother ?? -1]);
const warm = (t: Thread) => num(t, 'warm');

const relOf = (c: Ctx, t: Thread): { p: Person; b: Person; kin: string; younger: boolean } | undefined => {
  const p = per(c.w, t.a), b = per(c.w, t.b);
  if (!p || !b || !isAlive(p) || !isAlive(b)) return undefined;
  return { p, b, kin: String(t.vars.kin ?? kinLabel(c.w, p, b) ?? 'kin'), younger: age(c.w, b) < age(c.w, p) - 3 };
};

const bondArc: Arc = {
  kind: 'bond', noun: 'Family', cap: 2,
  name: (c, t) => { const r = relOf(c, t); return r ? `You and your ${r.kin}, ${first(r.b)}` : 'Family'; },
  line: (c, t) => {
    const r = relOf(c, t);
    if (!r) return '';
    const w = warm(t);
    const state = w >= 25 ? 'closer than you have been in years' : w >= 8 ? 'on good terms' : w >= -8 ? 'about where you left it' : w >= -25 ? 'cooler than it was, and getting cooler' : 'strained, and everybody at the table can feel it';
    return `${first(r.b)}, your ${r.kin}: ${state}. ${t.stage === 'favour' ? 'He has something to ask.' : t.stage === 'confidence' ? 'He is sitting on something.' : t.stage === 'quarrel' ? 'There was a row, and nobody has apologised.' : t.stage === 'pledge' ? 'He is in trouble.' : 'It has been years now.'}`.replace('He has', `${he(r.b) === 'he' ? 'He' : 'She'} has`).replace('He is in', `${he(r.b) === 'he' ? 'He' : 'She'} is in`);
  },
  mine: () => true,
  over: (c, t) => {
    const p = me(c), b = per(c.w, t.b);
    if (!p || p.id !== t.a || !isAlive(p)) return 'passed';
    if (!b || !isAlive(b)) return 'death';
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c;
    const p = me(c);
    if (!p || !isAlive(p) || isJailed(w, p) || !rng.chance(0.2)) return;
    const busy = new Set(live(w, 'bond').map((t) => t.b));
    const cands: { q: Person; kin: string; s: number }[] = [];
    const pool = new Map<number, Person>();
    for (const q of closeKin(w, p)) pool.set(q.id, q);
    for (const id of p.children) if (w.people[id]) pool.set(id, w.people[id]);
    for (const q of pool.values()) {
      if (!isAlive(q) || busy.has(q.id) || q.id === p.id || age(w, q) < 16 || isJailed(w, q) || q.tier !== 'full') continue;
      const kin = kinLabel(w, p, q);
      if (!kin || !KIN.has(kin)) continue;
      cands.push({ q, kin, s: 1 + Math.max(0, loyalty(w, p.id, q.id)) / 12 + (q.outfitId !== null && q.outfitId === p.outfitId ? 2 : 0) + (kin === 'brother' || kin === 'son' ? 2 : 0) });
    }
    const pick = rng.weighted(cands, (x) => x.s);
    if (!pick) return;
    openThread(c, 'bond', { a: p.id, b: pick.q.id, outfit: p.outfitId ?? undefined, stage: 'favour', wait: [20, 60], vars: { kin: pick.kin, warm: 0, ask: rng.pick(['money', 'word', 'cover']) } });
  },
  beat: (c, t) => {
    const { w } = c;
    const r = relOf(c, t);
    if (!r) return undefined;
    const { p, b, kin, younger } = r;
    const B = first(b), Hz = he(b), Hs = his(b), Hm = him(b);
    const Cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    const outcomeOpt = (key: string, label: string, hint: string, wt: number, f: (c2: Ctx) => string, extra: Partial<TOpt> = {}): TOpt => ({ key, label, hint, w: wt, ...extra, run: (c2) => f(c2) });

    if (t.stage === 'favour') {
      const ask = String(t.vars.ask ?? 'money');
      const sum = askedOf(w, p, ask === 'money' ? 600 : 300);
      const text = ask === 'money'
        ? `${B}, your ${kin}, came to the house after supper and sat in the kitchen turning ${Hs} hat round and round by the brim. ${Cap(Hz)} owes ${money(sum)} to a man ${Hz} shouldn't owe a nickel, and has till the end of the month. ${Cap(Hz)} ate two plates of your mother's macaroni and never once said why ${Hz} came. ${Cap(Hz)} didn't have to.`
        : ask === 'word'
          ? `${B}, your ${kin}, wants a word put in. ${younger ? `${Cap(Hz)} is young, and wants to be useful, and thinks it's free.` : `${Cap(Hz)} has been passed over twice and says it's no trouble, which is how you know.`} ${Cap(Hz)} figures a man with your ear could do it in a sentence. ${Cap(Hz)} is right. It would be a sentence you'd owe for.`
          : `${B}, your ${kin}, was somewhere ${Hz} had no business being on Thursday night, and ${b.sex === 'm' ? 'the husband of the woman is going door to door asking questions with a tire iron under the seat of his car' : 'the wife of the man is going door to door asking questions with a cast-iron pan in her hand'}. ${Cap(Hz)} wants you to say ${Hz} was with you. It's a small lie. They all start small. So does a snowball.`;
      return {
        stamp: 'THE FAMILY', art: 'door', me: true, title: `${B} has something to ask`, text,
        opts: [
          outcomeOpt('give', ask === 'money' ? `Pay it, all of it (${money(sum)})` : ask === 'word' ? 'Put the word in, and stand behind it' : 'Say he was with you', ask === 'money' ? 'It costs what it costs. He won\'t forget it.' : ask === 'word' ? 'You spend some of what you have with the capo. The capo owes you.' : 'It is a lie, and it is yours.', 2, (c2) => {
            if (ask === 'money') p.wealth -= sum; else if (ask === 'word') p.standing -= 1;
            owes(c2.w, b, p, 'came_through', 14); bump(t, 'warm', 10); go(c2, t, 'confidence', [60, 130]);
            return ask === 'money' ? `You counted the money out on the kitchen table, bill by bill, with the oilcloth showing between. ${B} did not say thank you. ${Cap(Hz)} put ${Hs} hand on yours for a second and took it away, and that was thanks.` : ask === 'word' ? `You said it in a sentence, over a coffee, and it was done by Friday. ${B} will be told how it was done, and by whom, and ${Hz} will tell it for years.` : `You said ${Hz} was with you, at the club, till two, playing gin, and lost. The husband looked at you a long while, tapped the coat he was wearing once, and went away. ${B} studied the floor like it owed ${Hm} money.`;
          }, { off: ask === 'money' && p.wealth < sum, req: ask === 'money' && p.wealth < sum ? money(sum) : undefined }),
          outcomeOpt('some', ask === 'money' ? `Give him part of it (${money(sum / 2)})` : 'Do a little, and say so', 'Half a favour is not half a favour. It gets remembered as a favour and a half-measure.', 1, (c2) => {
            if (ask === 'money') p.wealth -= sum / 2; owes(c2.w, b, p, 'came_through', 6); bump(t, 'warm', 3); go(c2, t, 'confidence', [60, 130]);
            return `You gave what you could and said what you couldn't. ${B} nodded. ${Cap(Hz)} understood both halves, and ${Hz} wasn't happy about either.`;
          }, { off: ask === 'money' && p.wealth < sum / 2, req: ask === 'money' && p.wealth < sum / 2 ? money(sum / 2) : undefined }),
          outcomeOpt('no', 'Tell him no', `A ${kin} who is told no remembers it, and mentions it at Easter.`, 1, (c2) => { slight(c2.w, b, p, 'turned_him_away', 8); bump(t, 'warm', -10); go(c2, t, 'confidence', [60, 130]); return `You told ${B} you couldn't. ${Cap(Hz)} thanked you for your time, the way you thank a stranger at a bank.`; }),
        ],
      };
    }
    if (t.stage === 'confidence') {
      const kind = vary(t, 'k', ['debt', 'leave', 'capo', 'girl']);
      const text = kind === 'debt' ? `${B} took you for a drive on Sunday, which ${Hz} never does, and parked by the water and told you ${Hz} has been losing at cards for a year to people who do not wait. It's more than ${Hz} ever said. It's nearly what ${Hz} earns. ${Cap(Hz)} hasn't told a soul, and ${Hz} cried a little, which is the part you'll remember.`
        : kind === 'leave' ? `${B} said it at the christening, in a corner, while the others were singing. ${Cap(Hz)} wants out. Not the family, the life. ${Cap(Hz)} has an uncle in another city with a hardware shop and a spare room over it. ${Cap(Hz)} hasn't told anybody, and made you swear on ${mother(c, p, b) ? 'your mother' : 'the Bible'} before ${Hz} would say another word.`
          : kind === 'capo' ? `${B} said what ${Hz} thinks of ${Hs} capo, over half a bottle of rye, and what ${Hz} would do about it if a man could. ${Cap(Hz)} said it in detail. ${Cap(Hz)} said it to you and, as far as you know, to nobody else. If it got back, ${Hz}'d be found in the river with ${Hs} shoes on.`
            : `${B} is in love with ${b.sex === 'm' ? 'a girl' : 'a young man'} whose father is a policeman. ${Cap(Hz)} told you in the back of the bakery, whispering over a tray of sfogliatelle. ${Cap(Hz)}'s been seeing ${b.sex === 'm' ? 'the girl' : 'the boy'} three months. The father doesn't know. The capo doesn't know. Now you do, and you'd rather have the sfogliatelle.`;
      const keep = outcomeOpt('keep', 'Keep it, and say so', 'He will know he can tell you things, and he will.', 3, (c2) => { bond(c2.w, b, p, 'told_him_everything', 14); bond(c2.w, p, b, 'was_trusted', 8); bump(t, 'warm', 10); t.vars.secret = kind; go(c2, t, 'quarrel', [60, 120]); return `You said it would go no further, and you meant it. ${B} let out a breath that smelled of garlic and relief. It was the first one ${Hz} had let go in a year.`; });
      const advise = outcomeOpt('advise', 'Tell him what you would do', `Cunning ${skill(p, 'cunning')}. Good advice makes a ${kin} lean on you. Bad advice makes ${Hm} hate your guts.`, 2, (c2) => {
        const ok = dice(c2, pct(0.5 + (skill(p, 'cunning') - 8) * 0.04));
        t.vars.secret = kind; go(c2, t, 'quarrel', [60, 120]);
        if (ok) { bond(c2.w, b, p, 'took_his_advice', 10); bump(t, 'warm', 8); return `You told ${Hm} what you would do, plain, and ${Hz} did most of it. It worked. ${B} will tell it the way a man tells it about the surgeon who took out his appendix.`; }
        bump(t, 'warm', 1); return `You told ${Hm} what you thought. It was not what ${Hz} wanted to hear, and it wasn't as smart as you thought it was either. ${B} was polite about it, which is worse.`;
      }, { facts: { odds: pct(0.5 + (skill(p, 'cunning') - 8) * 0.04), basis: `Cunning ${skill(p, 'cunning')}`, good: 'he leans on you', bad: 'he thinks less of your judgement' } });
      const use = outcomeOpt('use', 'Use it', 'Tell the one man it would help to tell. It would help you. It would not help him.', 0.5, (c2) => {
        const boss = per(c2.w, w.outfits[p.outfitId ?? -1]?.boss);
        if (boss) esteem(c2.w, boss, p, 'brought_him_something', 8);
        p.standing += 1; remember(c2.w, b.id, p.id, { kind: 'betrayal', act: 'told_his_secret', w: 28 }); bump(t, 'warm', -30); t.vars.betrayed = 1; t.vars.secret = kind; go(c2, t, 'quarrel', [30, 70]);
        return `You told the man it would help to tell, and it helped, a bit. ${B} will find out. They always do. ${Cap(Hz)} won't say a word. ${Cap(Hz)} will remember which chair ${Hz} was in when ${Hz} told you, and what was on the radio.`;
      });
      const shake = outcomeOpt('shake', 'Tell him to grow up', 'It might be what he needs. It is not what he came for.', 1, (c2) => { bump(t, 'warm', -5); t.vars.secret = kind; go(c2, t, 'quarrel', [60, 120]); return `You told ${Hm} to grow up. Everybody's got a problem, you said, and this one was a poor excuse for tears. ${B} never raised it again. ${Cap(Hz)} didn't raise much else with you either.`; });
      return { stamp: 'THE FAMILY', art: 'car', me: true, title: `What ${B} told you`, text, opts: [keep, advise, use, shake] };
    }
    if (t.stage === 'quarrel') {
      const betrayed = num(t, 'betrayed') === 1;
      const cause = betrayed ? 'it' : vary(t, 'q', ['money', 'old', 'crew']);
      const text = betrayed ? `${B} knows. It took a year. It always does. ${Cap(Hz)} came to the club on a Friday and stood in the door and looked at you in front of everybody, and said nothing at all, and left. A man with a gun would have been easier to take, and ${Hz} knew it.`
        : cause === 'money' ? `You and ${B} fell out over money, like every family. It began as a remark at the table about the loan, and it ended with both of you screaming across a baptism cake, in front of the priest. Your mother was in the next room, crossing herself.`
          : cause === 'old' ? `${B} said something about the old man, your ${kin === 'father' || kin === 'uncle' ? 'own' : 'family\'s'} name, and what it was worth. You said something back about ${Hs} ${b.sex === 'f' ? 'husband' : 'wife'}, or ${Hs} luck at the track. The room went quiet. Somebody put a plate down very, very carefully.`
            : `${B} said it's easy for some people. You got made, or promoted, or noticed, and ${Hz} didn't. ${Cap(Hz)} never said it to your face. ${Cap(Hz)} said it to a cousin who said it to a barber who said it to you. It's a small thing, and it sits there like a stone in a shoe.`;
      return {
        stamp: 'THE FAMILY', art: 'door', me: true, title: `${B} and you`, text,
        opts: [
          outcomeOpt('go', `Go to ${Hm} first`, 'Swallow it. A man who goes first has nothing to apologise for but the walking over.', betrayed ? 1 : 3, (c2) => {
            if (betrayed && !dice(c2, 35)) { bump(t, 'warm', -6); go(c2, t, 'pledge', [60, 120]); return `You went to ${B}'s door. ${Cap(Hz)} opened it, stood in it, and closed it. You stood on the step a while looking at the number. Then you went home. Some things you don't get back.`; }
            bump(t, 'warm', 10); bond(c2.w, b, p, 'made_it_up', 10); bond(c2.w, p, b, 'made_it_up', 8); go(c2, t, 'pledge', [60, 120]);
            return `You went to ${B}'s door, and ${Hz} let you in, and nobody said sorry, and everybody meant it. By ten you were arguing about the ball game. That's how you knew it was over.`;
          }),
          outcomeOpt('wait', `Wait for ${Hm} to come`, `He will, if he's the sort. If he isn't, it's a long wait, and you'll eat alone on Sundays.`, 1, (c2) => {
            if (warm(t) >= 5 && dice(c2, 55)) { bump(t, 'warm', 6); go(c2, t, 'pledge', [60, 120]); return `${B} came on the third Sunday, with a bottle and no excuse, and a loaf under ${Hs} arm. You sat in the kitchen. Nothing was said that needed saying. Your mother cried at the sink.`; }
            bump(t, 'warm', -6); go(c2, t, 'pledge', [60, 120]); return `${B} did not come. By the time it was clear that ${Hz} wouldn't, it had been too long for either of you to pick up the phone.`;
          }),
          outcomeOpt('out', `Have it out with ${Hm}`, `Nerve ${skill(p, 'nerve')}, or presence. Loud, and afterwards you are either closer or not speaking.`, 1, (c2) => {
            const ok = dice(c2, pct(0.5 + (Math.max(skill(p, 'nerve'), skill(p, 'presence')) - 8) * 0.04));
            if (ok) { bump(t, 'warm', 6); bond(c2.w, p, b, 'cleared_the_air', 8); go(c2, t, 'pledge', [60, 120]); return `You had it out on the pavement in front of the bakery, shouting, both of you, with your hands going. The baker stopped slicing. When it was over ${B} laughed, which neither of you expected.`; }
            bump(t, 'warm', -12); wound(c2.w, b, p, 'said_the_unsayable', 8); go(c2, t, 'pledge', [60, 120]); return `You had it out, and it went somewhere neither of you could take back. ${B} left without ${Hs} coat, in February, and you let ${Hm} go.`;
          }, { facts: { odds: pct(0.5 + (Math.max(skill(p, 'nerve'), skill(p, 'presence')) - 8) * 0.04), basis: `Nerve ${skill(p, 'nerve')} or presence ${skill(p, 'presence')}`, good: 'closer afterwards', bad: 'a good deal less' } }),
          outcomeOpt('let', `Let ${Hm} go`, 'Some men are better at a distance of about three hundred miles.', 0.5, (c2) => { bump(t, 'warm', -12); go(c2, t, 'pledge', [60, 120]); return `You let ${B} go. There was no shouting. That's what made it final.`; }),
        ],
      };
    }
    if (t.stage === 'pledge') {
      const trouble = vary(t, 'p', ['law', 'boss', 'money']);
      const text = trouble === 'law' ? `${B} has been picked up. It was a stupid thing, the kind of stupid that gets worse in a cell with a drunk on the bench. ${Cap(Hz)} got one call, and ${Hz} used it on you, not on a lawyer. Whoever stands up for ${Hm} now does it in the open, under a bad light, and the law will write your name down.`
        : trouble === 'boss' ? `${B} has done something the old man has heard about. Money, maybe, or a word in the wrong ear. There's a table coming, and ${B} has asked you to come and say what you know of ${Hm}. Whoever does it says it to the faces of the men who decide, and then goes home and doesn't sleep.`
          : `${B} is in the water for a lot of money, with men who do not take excuses, and ${Hz} has run out of people to ask. ${Cap(Hz)} didn't call. ${Cap(Hz)} ${mother(c, p, b) ? 'sent word through your mother, which was low' : 'sent a boy round with a note, and had him wait for the answer, which was low'}, and which worked. It's a big favour, and it tells you what you'll do for blood.`;
      const need = askedOf(w, p, 1200), bail = askedOf(w, p, 400), some = askedOf(w, p, 300);
      return {
        stamp: 'THE FAMILY', art: 'bars', me: true, title: `${B} needs you`, text,
        opts: [
          outcomeOpt('stand', `Stand up for ${Hm}`, trouble === 'money' ? `${money(need)}, and nothing said about when. That is what the word means.` : trouble === 'law' ? `${money(bail)}, and your name written down next to ${Hs}. That is what the word means.` : 'It costs you standing. That is what the word means.', 2, (c2) => {
            if (trouble === 'law') { addHeat(p, 8); p.wealth -= Math.min(p.wealth, bail); } else if (trouble === 'boss') { p.standing -= 2; } else { p.wealth -= Math.min(p.wealth, need); }
            owes(c2.w, b, p, 'stood_by_him', 24); bond(c2.w, p, b, 'stood_by_him', 14); bump(t, 'warm', 18); t.vars.sworn = 1; go(c2, t, 'payoff', [180, 420]);
            return trouble === 'law' ? `You went down to the station and sat four hours in the room with the bad light and the coffee that tasted of pennies, and said that ${B} was with you on the night, and that you would say it again. ${Cap(Hz)} walked at ten. ${Cap(Hz)} said nothing on the steps. ${Cap(Hz)} put a hand on your arm and left it there.` : trouble === 'boss' ? `You went to the table and said what you knew of ${B}, which was everything good and nothing untrue. It was enough, or nearly. It was noticed that you came, which counted for more than the speech.` : `You found the money. It took two weeks, three people, and one pawned watch, and you don't want to think about what it will cost later. ${B} will pay it back or ${Hz} won't. Either way it's done.`;
          }, { off: trouble === 'money' && p.wealth < need, req: trouble === 'money' && p.wealth < need ? money(need) : undefined }),
          outcomeOpt('help', 'Help from a distance', `${money(some)}. A lawyer, an envelope, a word. Not your own neck.`, 2, (c2) => { p.wealth -= Math.min(p.wealth, some); owes(c2.w, b, p, 'helped_him', 8); bump(t, 'warm', 4); go(c2, t, 'payoff', [180, 420]); return `You sent what you could from where you were standing: an envelope, a lawyer's number, a message by way of a cousin. It was enough to be said you'd helped. It wasn't enough to be said you came.`; }),
          outcomeOpt('leave', 'Leave him to it', `${Hz === 'he' ? 'He' : 'She'} is a grown ${Hz === 'he' ? 'man' : 'woman'}, and ${Hz} made this bed.`, 0.3, (c2) => { remember(c2.w, b.id, p.id, { kind: 'betrayal', act: 'left_him_to_it', w: 22 }); bump(t, 'warm', -22); go(c2, t, 'payoff', [180, 420]); return `You said you couldn't. ${B} didn't argue. ${Cap(Hz)} just hung up softly. ${Cap(Hz)} has a long memory for what ${Hz} was told on the worst night of ${Hs} life.`; }),
        ],
      };
    }
    // payoff
    const w1 = warm(t);
    if (w1 >= 18) {
      const plots = schemesAgainst(w, p.id);
      return {
        stamp: 'THE FAMILY', art: 'door', me: true, title: `What ${B} did`, text: plots.length
          ? `${B} came to the house at six in the morning with no hat on, which scared you, and told you the name of a man and a place and a day. ${Cap(Hz)} had it from somebody who talks too much when he drinks. ${Cap(Hz)} hasn't slept. You don't ask who told ${Hm}. You're alive to ask.`
          : `Years on, in a bad week, ${B} turned up at your side without being asked, with a cigar in ${Hs} mouth, as if ${Hz} had never been anywhere else. ${Cap(Hz)} didn't mention the last time. A man doesn't.`,
        opts: [outcomeOpt('take', plots.length ? 'Thank him, and move' : 'Take him in', plots.length ? 'He has saved you something you cannot repay.' : 'He runs with you from now on. A man you can send.', 1, (c2) => {
          if (plots.length) for (const s of plots) { s.done = true; s.exposed = true; }
          (c2.w.player.guys ??= []).includes(b.id) || c2.w.player.guys!.push(b.id);
          bond(c2.w, p, b, 'saved_his_neck', 18); b.standing += 2;
          close(c2, t, 'sworn', `${B} is yours now.`); news(c2, t, `${nm(b)} has been at ${nm(p)}'s elbow ever since, the way a ${kin} ought to be and mostly isn't.`, 1);
          return plots.length ? `${B} saved you from a man you didn't know was coming. The plot against you came to nothing, and nobody will say why, and nobody asks. ${B} runs with you now, and not because you asked.` : `${B} runs with you now. You didn't ask. You didn't have to. It's the best thing that ever came out of anything you did for ${Hm}.`;
        })],
      };
    }
    if (w1 <= -15) {
      return {
        stamp: 'THE FAMILY', art: 'telephone', me: true, title: `What ${B} did`, text: `${B} was always going to, in the end. ${Cap(Hz)} said something to somebody who writes things down, or to the capo, or to a man who owes another man a favour. It was true, and it wasn't necessary. You'll learn the shape of it from other people's faces, over the next week, one at a time.`,
        opts: [outcomeOpt('face', 'Take it', 'It is what it is.', 1, (c2) => {
          addHeat(p, 8); p.standing -= 2; const boss = per(c2.w, w.outfits[p.outfitId ?? -1]?.boss); if (boss) slight(c2.w, boss, p, 'talked_about', 6);
          wound(c2.w, p, b, 'sold_him', 16); close(c2, t, 'betrayed', `${B} turned on you.`);
          return `${B} gave something of yours to somebody who kept it. It cost you standing and some heat. It cost more than that, in ways nobody counts. ${Cap(Hz)} is your ${kin}. You'll see ${Hm} at the next christening, and you'll both hold a glass.`;
        })],
      };
    }
    return {
      stamp: 'THE FAMILY', art: 'church', me: true, title: `${B}`, text: `${B}, your ${kin}, has drifted. It happens in families. Nothing breaks and nothing gets built. You see ${Hm} at christenings and funerals and the odd Sunday, and you ask after ${Hs} mother. You know where ${Hz} lives. ${Cap(Hz)} knows where you live. It'll do.`,
      opts: [outcomeOpt('ok', 'Leave it', 'Some things are best left.', 1, (c2) => { close(c2, t, 'drifted', `${B} drifted.`); return `You and ${B} are on good terms, which means you have nothing to say to each other that can't be said at a christening.`; })],
    };
  },
  acts: (c, t) => {
    const r = relOf(c, t);
    if (!r) return [];
    const { p, b } = r;
    const recent = (c.w.day - num(t, 'last', -999)) < 45;
    return [
      { key: 'evening', label: `Spend an evening with ${first(b)}`, hint: 'Dinner, a drive, a ball game. A bond is mostly time. 3h.', hours: 3, off: recent, req: recent ? 'You saw him lately' : undefined,
        run: (c2) => { t.vars.last = c2.w.day; bump(t, 'warm', 4); remember(c2.w, p.id, b.id, { kind: 'bond', act: 'long_evenings', w: 5, stack: 120 }); remember(c2.w, b.id, p.id, { kind: 'bond', act: 'long_evenings', w: 5, stack: 120 }); return `You and ${first(b)} spent the evening the way family does. Nothing was settled and nothing was asked, and there was a lot of food. He walked you to the car.`.replace('He walked', `${he(b) === 'he' ? 'He' : 'She'} walked`); } },
      { key: 'gift', label: `Put something in ${first(b)}'s hand`, hint: `${money(asked(c.w, p, 250))}, for no reason. Nobody forgets an envelope from family. 1h.`, hours: 1, off: p.wealth < asked(c.w, p, 250), req: p.wealth < asked(c.w, p, 250) ? money(asked(c.w, p, 250)) : undefined,
        run: (c2) => { p.wealth -= asked(c2.w, p, 250); bump(t, 'warm', 3); owes(c2.w, b, p, 'came_through', 6); return `You gave ${first(b)} an envelope and said it was for the christening. There was no christening.`; } },
    ] satisfies TAct[];
  },
};
// Written about a brother, but the relation may be a sister or a mother: the beat reads true for whoever she is
const rawBeat = bondArc.beat;
bondArc.beat = (c, t) => {
  const beat = rawBeat(c, t);
  const b = per(c.w, t.b);
  if (!beat || !b || b.sex === 'm') return beat;
  const say2 = (f: (cc: Ctx) => string | void) => (cc: Ctx) => { const r = f(cc); return typeof r === 'string' ? agree(r, b) : r; };
  return { ...beat, title: agree(beat.title, b), text: agree(beat.text, b), opts: beat.opts.map((o) => ({ ...o, label: agree(o.label, b), hint: o.hint ? agree(o.hint, b) : o.hint, run: say2(o.run) })) };
};
registerArc(bondArc);
void dread; void isMe; void say; void heatBy; void has;
