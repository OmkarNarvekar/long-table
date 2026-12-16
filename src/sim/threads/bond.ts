// Bond: a relation inside the family that is built, or lost, one scene at a time. A favour asked, a confidence given, a
// quarrel, a test of what you will stand for, and, years on, what he does when it counts. Each step writes real memories
// between the two, so the dossier tells the same story the Threads page does.
import type { Person, Thread, World } from '../types';
import { age, closeKin, has, isAlive, isJailed, kinLabel, loyalty, remember, skill, type Ctx } from '../world';
import { first, he, him, his, nm } from '../text';
import { schemesAgainst } from '../schemes';
import { addHeat } from '../law';
import { bond, dread, esteem, owes, price, slight, wound } from '../stories/kit';
import { bump, close, go, heatBy, isMe, live, me, news, num, openThread, per, registerArc, say, vary, type Arc, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const KIN = new Set(['brother', 'sister', 'cousin', 'nephew', 'niece', 'son', 'daughter', 'father', 'mother', 'uncle', 'aunt']);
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
    const state = w >= 25 ? 'closer than you have been' : w >= 8 ? 'on good terms' : w >= -8 ? 'where you were' : w >= -25 ? 'cooler than it was' : 'badly strained';
    return `${first(r.b)}, your ${r.kin}: ${state}. ${t.stage === 'favour' ? 'He has something to ask.' : t.stage === 'confidence' ? 'There is something he has not said.' : t.stage === 'quarrel' ? 'There has been a falling out.' : t.stage === 'pledge' ? 'He is in trouble.' : 'It is years now.'}`.replace('He has', `${he(r.b) === 'he' ? 'He' : 'She'} has`).replace('He is in', `${he(r.b) === 'he' ? 'He' : 'She'} is in`);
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
      const sum = price(w, ask === 'money' ? 600 : 300);
      const text = ask === 'money'
        ? `${B}, your ${kin}, came to the house after supper and sat in the kitchen with ${Hs} hat in ${Hs} hands. ${Cap(Hz)} owes ${money(sum)} to a man ${Hz} should not owe anything to, and has until the end of the month. ${Cap(Hz)} did not ask. ${Cap(Hz)} did not need to.`
        : ask === 'word'
          ? `${B}, your ${kin}, wants a word put in. ${younger ? `${Cap(Hz)} is young, and wants to be useful, and does not know yet what that costs.` : `${Cap(Hz)} has been passed over twice and does not say it.`} ${Cap(Hz)} thinks a man who has your ear could do it in a sentence. ${Cap(Hz)} is right. It would be a sentence you would owe.`
          : `${B}, your ${kin}, was somewhere ${Hz} should not have been on Thursday night, and a woman's husband is asking questions. ${Cap(Hz)} wants you to say ${Hz} was with you. It is a small lie. It is the kind that gets bigger.`;
      return {
        stamp: 'THE FAMILY', art: 'door', me: true, title: `${B} has something to ask`, text,
        opts: [
          outcomeOpt('give', ask === 'money' ? `Pay it, all of it (${money(sum)})` : ask === 'word' ? 'Put the word in, and stand behind it' : 'Say he was with you', ask === 'money' ? 'It costs what it costs. He will not forget.' : ask === 'word' ? 'You spend a little of what you have with the capo. He owes you.' : 'It is a lie. It is also yours.', 2, (c2) => {
            if (ask === 'money') p.wealth -= sum; else if (ask === 'word') p.standing -= 1;
            owes(c2.w, b, p, 'came_through', 14); bump(t, 'warm', 10); go(c2, t, 'confidence', [60, 130]);
            return ask === 'money' ? `You counted the money out on the kitchen table. ${B} did not say thank you, which is how you know ${Hz} meant it.` : ask === 'word' ? `You said it in a sentence, over a coffee, and it was done by Friday. ${B} will be told how it was done, and by whom.` : `You said ${Hz} was with you, at the club, till two. The husband looked at you for a while and went away. ${B} looked at the floor.`;
          }, { off: ask === 'money' && p.wealth < sum, req: ask === 'money' && p.wealth < sum ? money(sum) : undefined }),
          outcomeOpt('some', ask === 'money' ? `Give him part of it (${money(sum / 2)})` : 'Do a little, and say so', 'Half a favour is not half a favour. It is remembered as a favour and a half-measure.', 1, (c2) => {
            if (ask === 'money') p.wealth -= sum / 2; owes(c2.w, b, p, 'came_through', 6); bump(t, 'warm', 3); go(c2, t, 'confidence', [60, 130]);
            return `You gave what you could and said what you could not. ${B} nodded, and understood both halves.`;
          }, { off: ask === 'money' && p.wealth < sum / 2, req: ask === 'money' && p.wealth < sum / 2 ? money(sum / 2) : undefined }),
          outcomeOpt('no', 'Tell him no', `A ${kin} who is told no remembers it.`, 1, (c2) => { slight(c2.w, b, p, 'turned_him_away', 8); bump(t, 'warm', -10); go(c2, t, 'confidence', [60, 130]); return `You told ${B} you could not. ${Cap(Hz)} thanked you for your time, as though you were somebody else.`; }),
        ],
      };
    }
    if (t.stage === 'confidence') {
      const kind = vary(t, 'k', ['debt', 'leave', 'capo', 'girl']);
      const text = kind === 'debt' ? `${B} took you for a drive on Sunday, which ${Hz} does not do, and told you ${Hz} has been losing money at cards for a year to people who will not wait. It is more than ${Hz} said before. It is nearly what ${Hz} earns. ${Cap(Hz)} has told nobody.`
        : kind === 'leave' ? `${B} said it at the christening, in a corner, while the others were singing. ${Cap(Hz)} wants out. Not the family; the life. ${Cap(Hz)} has an uncle in another city with a shop. ${Cap(Hz)} has told nobody, and ${Hz} asked you not to either.`
          : kind === 'capo' ? `${B} said what ${Hz} thinks of ${Hs} capo, over a bottle, and what ${Hz} would do about it if a man could. ${Cap(Hz)} has said it to you and, as far as you know, to nobody else. It would end ${Hm} if it were repeated.`
            : `${B} is in love with a girl whose father is a policeman. ${Cap(Hz)} told you in the back of the bakery, whispering. ${Cap(Hz)} has been seeing ${Hm}r for three months. The father does not know. The capo does not know. You do.`;
      const keep = outcomeOpt('keep', 'Keep it, and say so', 'He will know he can tell you things.', 3, (c2) => { bond(c2.w, b, p, 'told_him_everything', 14); bond(c2.w, p, b, 'was_trusted', 8); bump(t, 'warm', 10); t.vars.secret = kind; go(c2, t, 'quarrel', [60, 120]); return `You said it would go no further, and meant it. ${B} breathed out for what looked like the first time in a year.`; });
      const advise = outcomeOpt('advise', 'Tell him what you would do', `Cunning ${skill(p, 'cunning')}. Good advice makes a ${kin} lean on you. Bad advice makes ${Hm} resent you.`, 2, (c2) => {
        const ok = dice(c2, pct(0.5 + (skill(p, 'cunning') - 8) * 0.04));
        t.vars.secret = kind; go(c2, t, 'quarrel', [60, 120]);
        if (ok) { bond(c2.w, b, p, 'took_his_advice', 10); bump(t, 'warm', 8); return `You told ${Hm} what you would do, plainly, and ${Hz} did most of it. It worked. ${B} will tell the story the way a man tells it about a doctor.`; }
        bump(t, 'warm', 1); return `You told ${Hm} what you thought. It was not what ${Hz} wanted to hear, and not as good as you thought it was. ${B} was polite about it.`;
      }, { facts: { odds: pct(0.5 + (skill(p, 'cunning') - 8) * 0.04), basis: `Cunning ${skill(p, 'cunning')}`, good: 'he leans on you', bad: 'he thinks less of your judgement' } });
      const use = outcomeOpt('use', 'Use it', 'Tell the one man it would help to tell. It would help you. It would not help him.', 0.5, (c2) => {
        const boss = per(c2.w, w.outfits[p.outfitId ?? -1]?.boss);
        if (boss) esteem(c2.w, boss, p, 'brought_him_something', 8);
        p.standing += 1; remember(c2.w, b.id, p.id, { kind: 'betrayal', act: 'told_his_secret', w: 28 }); bump(t, 'warm', -30); t.vars.betrayed = 1; t.vars.secret = kind; go(c2, t, 'quarrel', [30, 70]);
        return `You told the man it would help to tell, and it helped, a little. ${B} will find out, as ${Hz} always does. ${Cap(Hz)} will not say anything. ${Cap(Hz)} will remember where ${Hz} was sitting when ${Hz} told you.`;
      });
      const shake = outcomeOpt('shake', 'Tell him to grow up', 'It might be what he needs. It is not what he came for.', 1, (c2) => { bump(t, 'warm', -5); t.vars.secret = kind; go(c2, t, 'quarrel', [60, 120]); return `You told ${Hm} to grow up, that everybody has a problem, and that this was a poor sort of thing to be sorry about. ${B} did not come back to it.`; });
      return { stamp: 'THE FAMILY', art: 'car', me: true, title: `What ${B} told you`, text, opts: [keep, advise, use, shake] };
    }
    if (t.stage === 'quarrel') {
      const betrayed = num(t, 'betrayed') === 1;
      const cause = betrayed ? 'it' : vary(t, 'q', ['money', 'old', 'crew']);
      const text = betrayed ? `${B} knows. It took a year, which is how long it takes. ${Cap(Hz)} came to the club on a Friday and stood in the door and looked at you in front of everyone, and said nothing at all, and left. It is the worst thing ${Hz} could have done, and ${Hz} knew it.`
        : cause === 'money' ? `You and ${B} fell out over money, which is how families fall out. It started as a remark at the table about the loan, and it ended with both of you saying things that cannot be taken back at a christening. Your mother was in the next room.`
          : cause === 'old' ? `${B} said something about the old man, your ${kin === 'father' || kin === 'uncle' ? 'own' : 'family\'s'} name, and what it was worth. You said something back. It was a remark about ${Hs} wife, or ${Hs} luck. The room went quiet, and a plate was put down more carefully than it needed to be.`
            : `${B} said it is easy for some. You were made, or promoted, or noticed, and ${Hz} was not. ${Cap(Hz)} did not say it to your face; ${Hz} said it to someone who said it to you. It is a small thing and it will not go away.`;
      return {
        stamp: 'THE FAMILY', art: 'door', me: true, title: `${B} and you`, text,
        opts: [
          outcomeOpt('go', `Go to ${Hm} first`, 'Swallow it. A man who goes first has nothing to apologise for but the going.', betrayed ? 1 : 3, (c2) => {
            if (betrayed && !dice(c2, 35)) { bump(t, 'warm', -6); go(c2, t, 'pledge', [60, 120]); return `You went to ${B}'s door, and ${Hz} opened it, and stood in it, and closed it. You went home. Some things you do not get back.`; }
            bump(t, 'warm', 10); bond(c2.w, b, p, 'made_it_up', 10); bond(c2.w, p, b, 'made_it_up', 8); go(c2, t, 'pledge', [60, 120]);
            return `You went to ${B}'s door, and ${Hz} let you in, and nobody said sorry, and everybody meant it. By the end of the evening you were arguing about something else, which is how you know it is over.`;
          }),
          outcomeOpt('wait', `Wait for ${Hm} to come`, `He will, if he is the sort. If he is not, it is a long wait.`, 1, (c2) => {
            if (warm(t) >= 5 && dice(c2, 55)) { bump(t, 'warm', 6); go(c2, t, 'pledge', [60, 120]); return `${B} came on the third Sunday, with a bottle and no excuse. You sat in the kitchen. Nothing was said that needed to be.`; }
            bump(t, 'warm', -6); go(c2, t, 'pledge', [60, 120]); return `${B} did not come. By the time it was clear that ${Hz} would not, it had been too long for either of you to say so.`;
          }),
          outcomeOpt('out', `Have it out with ${Hm}`, `Nerve ${skill(p, 'nerve')}, or presence. Louder, and either closer afterwards or a good deal less.`, 1, (c2) => {
            const ok = dice(c2, pct(0.5 + (Math.max(skill(p, 'nerve'), skill(p, 'presence')) - 8) * 0.04));
            if (ok) { bump(t, 'warm', 6); bond(c2.w, p, b, 'cleared_the_air', 8); go(c2, t, 'pledge', [60, 120]); return `You had it out on the pavement in front of the bakery, and shouted, and said what you meant. When it was over ${B} laughed, which neither of you expected.`; }
            bump(t, 'warm', -12); wound(c2.w, b, p, 'said_the_unsayable', 8); go(c2, t, 'pledge', [60, 120]); return `You had it out, and it went somewhere neither of you could take back. ${B} left without his coat.`;
          }, { facts: { odds: pct(0.5 + (Math.max(skill(p, 'nerve'), skill(p, 'presence')) - 8) * 0.04), basis: `Nerve ${skill(p, 'nerve')} or presence ${skill(p, 'presence')}`, good: 'closer afterwards', bad: 'a good deal less' } }),
          outcomeOpt('let', `Let ${Hm} go`, 'Some men are better at a distance.', 0.5, (c2) => { bump(t, 'warm', -12); go(c2, t, 'pledge', [60, 120]); return `You let ${B} go. It was done without any anger, which is what made it final.`; }),
        ],
      };
    }
    if (t.stage === 'pledge') {
      const trouble = vary(t, 'p', ['law', 'boss', 'money']);
      const text = trouble === 'law' ? `${B} has been picked up. It was a stupid thing, and the sort of stupid thing that gets worse in a cell. ${Cap(Hz)} has one call and has used it on you. Whoever stands up for ${Hm} now stands up in the open, and the law knows your name.`
        : trouble === 'boss' ? `${B} has done something that the old man has heard about. It might be money, it might be a word said in the wrong room. There is a table, soon, and ${B} has asked you to come to it and say what you know of ${Hm}. Whoever does will be asked to say it in front of the men who decide.`
          : `${B} is in the water for a good deal of money, with men who do not take excuses, and ${Hz} has run out of people to ask. ${Cap(Hz)} did not call; ${Hz} sent word, through your mother. It is a favour, and a large one, and a real test of what you will do for blood.`;
      const need = price(w, 1200);
      return {
        stamp: 'THE FAMILY', art: 'bars', me: true, title: `${B} needs you`, text,
        opts: [
          outcomeOpt('stand', `Stand up for ${Hm}`, 'It costs standing, or heat, or money. It is also what the word means.', 2, (c2) => {
            if (trouble === 'law') { addHeat(p, 8); p.wealth -= Math.min(p.wealth, price(w, 400)); } else if (trouble === 'boss') { p.standing -= 2; } else { p.wealth -= Math.min(p.wealth, need); }
            owes(c2.w, b, p, 'stood_by_him', 24); bond(c2.w, p, b, 'stood_by_him', 14); bump(t, 'warm', 18); t.vars.sworn = 1; go(c2, t, 'payoff', [180, 420]);
            return trouble === 'law' ? `You went down to the station, and sat in the room with the bad light for four hours, and said that ${B} was with you on the night, and that you would say it again. He walked at ten. He did not say anything on the steps; he put his hand on your arm.` : trouble === 'boss' ? `You went to the table and said what you knew of ${B}, which was everything good and nothing that was not true. It was enough, or it was nearly enough. It was noticed that you came.` : `You found the money. It took two weeks and three people, and you do not want to think about what it will cost. ${B} will pay it back, or will not; either way it was done.`;
          }, { off: trouble === 'money' && p.wealth < need, req: trouble === 'money' && p.wealth < need ? money(need) : undefined }),
          outcomeOpt('help', 'Help from a distance', 'A lawyer, an envelope, a word. Not your own neck.', 2, (c2) => { p.wealth -= Math.min(p.wealth, price(w, 300)); owes(c2.w, b, p, 'helped_him', 8); bump(t, 'warm', 4); go(c2, t, 'payoff', [180, 420]); return `You sent what you could from where you were standing. It was enough to be said that you had. It was not enough to be said that you came.`; }),
          outcomeOpt('leave', 'Leave him to it', `He is a grown ${Hz === 'he' ? 'man' : 'woman'}.`, 0.3, (c2) => { remember(c2.w, b.id, p.id, { kind: 'betrayal', act: 'left_him_to_it', w: 22 }); bump(t, 'warm', -22); go(c2, t, 'payoff', [180, 420]); return `You said you could not. ${B} did not argue. ${Cap(Hz)} has a good memory for what ${Hz} was told at the worst time.`; }),
        ],
      };
    }
    // payoff
    const w1 = warm(t);
    if (w1 >= 18) {
      const plots = schemesAgainst(w, p.id);
      return {
        stamp: 'THE FAMILY', art: 'door', me: true, title: `What ${B} did`, text: plots.length
          ? `${B} came to the house at six in the morning, with no hat, and told you the name of a man and a place and a day. ${Cap(Hz)} had heard it from someone who talks. ${Cap(Hz)} has not slept. You do not ask who told ${Hm}. You are alive to be asked.`
          : `Years on, in a bad week, ${B} turned up at your side without being asked, as though ${Hz} had never been anywhere else. ${Cap(Hz)} said nothing about the last time. It was not the sort of thing a man says.`,
        opts: [outcomeOpt('take', plots.length ? 'Thank him, and move' : 'Take him in', plots.length ? 'He has saved you something, and you cannot repay it.' : 'He runs with you from now on. A man you can send.', 1, (c2) => {
          if (plots.length) for (const s of plots) { s.done = true; s.exposed = true; }
          (c2.w.player.guys ??= []).includes(b.id) || c2.w.player.guys!.push(b.id);
          bond(c2.w, p, b, 'saved_his_neck', 18); b.standing += 2;
          close(c2, t, 'sworn', `${B} is yours now.`); news(c2, t, `${nm(b)} has been seen at ${nm(p)}'s elbow ever since, the way a ${kin} should be and often is not.`, 1);
          return plots.length ? `${B} had saved you from a man you did not know was coming. The plot against you came to nothing, and nobody will say why. ${B} runs with you now, and not because you asked.` : `${B} runs with you now. You did not ask, and you did not need to. It is the best thing that has come out of anything you did for ${Hm}.`;
        })],
      };
    }
    if (w1 <= -15) {
      return {
        stamp: 'THE FAMILY', art: 'telephone', me: true, title: `What ${B} did`, text: `${B} was always going to, in the end. ${Cap(Hz)} said something to somebody who writes things down, or to the capo, or to a man who owes someone else a favour. It was true, and it was not necessary. You will learn the shape of it from other people's faces.`,
        opts: [outcomeOpt('face', 'Take it', 'It is what it is.', 1, (c2) => {
          addHeat(p, 8); p.standing -= 2; const boss = per(c2.w, w.outfits[p.outfitId ?? -1]?.boss); if (boss) slight(c2.w, boss, p, 'talked_about', 6);
          wound(c2.w, p, b, 'sold_him', 16); close(c2, t, 'betrayed', `${B} turned on you.`);
          return `${B} gave something of yours to someone who kept it. It cost you standing and a little heat. It cost more than that, but not in a way anyone can count. ${Cap(Hz)} is your ${kin}. You will see ${Hm} at the next christening.`;
        })],
      };
    }
    return {
      stamp: 'THE FAMILY', art: 'church', me: true, title: `${B}`, text: `${B}, your ${kin}, has drifted. It happens in families: nothing breaks, and nothing is built. You see ${Hm} at christenings and funerals and the odd Sunday. You know where ${Hz} is. ${Cap(Hz)} knows where you are. It is what it is, and it will do.`,
      opts: [outcomeOpt('ok', 'Leave it', 'A thing that was left.', 1, (c2) => { close(c2, t, 'drifted', `${B} drifted.`); return `You and ${B} are on good terms, which is to say you have nothing to say to each other that cannot be said at a christening.`; })],
    };
  },
  acts: (c, t) => {
    const r = relOf(c, t);
    if (!r) return [];
    const { p, b } = r;
    const recent = (c.w.day - num(t, 'last', -999)) < 45;
    return [
      { key: 'evening', label: `Spend an evening with ${first(b)}`, hint: 'Dinner, a drive, a ball game. A bond is mostly time. 3h.', hours: 3, off: recent, req: recent ? 'You saw him lately' : undefined,
        run: (c2) => { t.vars.last = c2.w.day; bump(t, 'warm', 4); remember(c2.w, p.id, b.id, { kind: 'bond', act: 'long_evenings', w: 5, stack: 120 }); remember(c2.w, b.id, p.id, { kind: 'bond', act: 'long_evenings', w: 5, stack: 120 }); return `You and ${first(b)} spent the evening the way family does: nothing was settled and nothing was asked. He walked you to the car.`.replace('He walked', `${he(b) === 'he' ? 'He' : 'She'} walked`); } },
      { key: 'gift', label: `Put something in ${first(b)}'s hand`, hint: `${money(price(c.w, 250))}, for no reason. A gift from a ${t.vars.kin} is a thing that is remembered. 1h.`, hours: 1, off: p.wealth < price(c.w, 250), req: p.wealth < price(c.w, 250) ? money(price(c.w, 250)) : undefined,
        run: (c2) => { p.wealth -= price(c2.w, 250); bump(t, 'warm', 3); owes(c2.w, b, p, 'came_through', 6); return `You gave ${first(b)} an envelope and said it was for the christening. It was not for the christening.`; } },
    ] satisfies TAct[];
  },
};
registerArc(bondArc);
void dread; void isMe; void say; void heatBy; void has;
