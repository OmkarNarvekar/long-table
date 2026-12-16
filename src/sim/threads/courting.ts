// Courting: a faction inside the player's own outfit wants him, or, if he is the boss, wants something from him.
// The one-off letter ("a drink after the wake") became a story: the approach, the case they make, what they want of
// him, the day the demand is made, the ultimatum, and what comes of it, with the real faction state under it all
// (family.ts keeps the factions; this is how the player lives alongside one).
import type { Faction, Outfit, Person, Thread, World } from '../types';
import { has, isAlive, loyalty, remember, skill, type Ctx } from '../world';
import { first, nm } from '../text';
import { endFaction, factionLabel } from '../family';
import { esteem, slight, bond, price } from '../stories/kit';
import { bump, close, go, heatBy, isMe, live, me, num, openThread, per, registerArc, say, type Arc, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

const factionOf = (w: World, t: Thread): Faction | undefined => w.factions.find((f) => f.id === num(t, 'faction', -1));
const GOAL: Record<string, string> = { young: 'open the books and give the younger men a say', narcotics: 'let the family take the powder money everyone else is taking', old_guard: 'keep the family out of narcotics, as it was', claimant: 'put a different man in the chair', legit: 'make the family legitimate, a restaurant at a time' };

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
      ? `${nm(l)} and ${factionLabel(f, c.w)}: ${t.stage === 'rumour' ? 'they have started drinking together' : t.stage === 'answer' ? 'the delegation has been, and wants an answer' : 'they are waiting on you'}. They want to ${GOAL[f.kind] ?? 'change something'}.`
      : `${nm(l)} wants you with ${factionLabel(f, c.w)}, who want to ${GOAL[f.kind] ?? 'change something'}. ${t.stage === 'approach' ? 'He has made the approach.' : t.stage === 'case' ? 'You have heard the case.' : t.stage === 'member' ? (p(c)?.faction === f.id ? 'You are one of them.' : 'You have not joined.') : 'The ultimatum has been given.'}`;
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
        if (out === 'backed down' || out === 'faded') { P.standing = Math.max(0, P.standing - 1); if (boss) slight(c.w, boss, P, 'was_one_of_them', 4); say(c, t, `${nm(l)} backed down, and the men who stood with him went home. The old man remembers who they were.`); }
        else if (out === 'coup') { P.standing += 2; say(c, t, `${nm(l)} has gone for the chair. Those who stood with him are with him in whatever comes.`); }
        else if (out === 'split') say(c, t, `${nm(l)} walked out with the men who stood with him. You were one of them.`);
      } else if (!t.vars.boss) say(c, t, out === 'coup' ? `${nm(l)} has gone for the chair, and you are glad you were not in the room.` : `It ended: ${out}.`);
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
    if (t.vars.boss === 1) {
      const strength = f.members.length;
      if (t.stage === 'rumour') return {
        stamp: 'A QUIET WORD', art: 'alley', me: true, title: `${L} and his friends`, text: `It has reached you, the way it always does, from a barber and a waiter. ${nm(l)} has been buying drinks for ${strength > 1 ? `${strength - 1} men` : 'a few men'} in the back of a club, and the talk is of how the family is run. ${f.why ?? ''} They want to ${goal}. Nobody has asked you for anything yet. Nobody will, until they are ready.`,
        opts: [
          mk('listen', 'Have somebody listen in', `Cunning ${skill(P, 'cunning')}. It will tell you what he really wants.`, 3, (c2) => { go(c2, t, 'answer', [40, 90]); return `You put a man at the next table, and he came back with what ${L} says in front of the others and, more usefully, what he says when they have gone. ${f.behind ?? 'It is more personal than the speeches.'}`; }),
          mk('favour', `Do ${L} a favour before he asks for one`, 'A seat at the table, a piece of something. A man bought early is cheap.', 1, (c2) => { l.standing += 3; remember(c2.w, l.id, P.id, { kind: 'debt', act: 'favour', w: 10 }); heatBy(t, -20); go(c2, t, 'answer', [60, 120]); return `You gave ${L} something he had not asked for, in front of nobody. The talk in the club changed its tone. It is not clear yet whether it ended.`; }),
          mk('ignore', 'Pay it no mind', 'Boys talk.', 1, (c2) => { go(c2, t, 'answer', [40, 90]); return 'You told yourself that boys talk. It is a thing men tell themselves for years.'; }),
        ],
      };
      return {
        stamp: 'A QUIET WORD', art: 'table', me: true, title: `${L} wants a word`, text: `${nm(l)} has been to see you, with ${strength - 1 > 0 ? `${strength - 1} men` : 'nobody'} behind him and his hat in his hand. He did not make a demand. He made a suggestion, which is how the demand is made. You have until the next table to make up your mind, and then the thing will have a life of its own.`,
        opts: [
          mk('hear', 'Hear them, and give a little', 'It buys time and costs something. Some will call it wisdom.', 2, (c2) => { heatBy(t, -25); if (f.leader === l.id) l.standing += 2; endFaction(w, f, 'backed down'); close(c2, t, 'conceded', 'You gave a little.'); return `You gave ${L} a seat he had wanted, and a promise about the books. The room relaxed. It will be said that you are a man who listens.`; }),
          mk('crush', 'Take his men from him, one at a time', `Presence ${skill(P, 'presence')}. If it works he is alone. If it does not he is a martyr.`, 1, (c2) => { if (dice(c2, pct(0.4 + (skill(P, 'presence') - 8) * 0.04 + (1 - Math.min(1, strength / 6)) * 0.2))) { l.standing = Math.max(0, l.standing - 10); remember(c2.w, l.id, P.id, { kind: 'humiliation', act: 'crushed_faction', w: 16, witnesses: 8 }); endFaction(w, f, 'backed down'); close(c2, t, 'crushed', 'You broke it.'); return `You took his friends from him a drink at a time, until it was ${L} at a table with an empty chair. It is done. It will not be forgotten.`; } heatBy(t, 20); return `You tried, and ${L} made a story of it. His friends are closer than before.`; }),
          mk('wait', 'Say you will think about it', 'It is not a no. It is not a yes.', 2, (c2) => { heatBy(t, 8); go(c2, t, 'answer', [60, 120]); return `You told ${L} you would think about it. He thanked you for your time. It is known what happens when a man is told that.`; }),
        ],
      };
    }

    // ------------------------------------------------ a man in the crew is courted
    if (t.stage === 'approach') return {
      stamp: 'A QUIET WORD', art: 'alley', me: true, title: 'A drink after the wake', text: `${nm(l)} buys you a drink at the back of the wake, and talks for an hour about how the family is run. ${f.why ?? ''} He wants to ${goal}. He does not ask you for anything. He asks what you think, which is how a man is asked for something.`,
      opts: [
        mk('hear', 'Hear him out', 'No promises. You learn what they want, and what they are prepared to give.', 3, (c2) => { go(c2, t, 'case', [30, 70]); return `You let ${L} talk, and said only that you would think about it. It was true.`; }),
        mk('join', 'Count yourself in', 'You stand with them. When they move, you move.', 1, (c2) => { join(c2); return `You told ${L} you were with him. He nodded and bought you another. You are one of them now.`; }),
        mk('decline', 'Say it is not for you', 'He will not hold it against you. Not for long.', 1, (c2) => { esteem(c2.w, l, P, 'did_not_say_yes', 2); close(c2, t, 'declined', 'You said no.'); return `You said it was not for you. ${L} said he understood, and bought you a drink, and was sorry to hear it, in the way of a man who has already moved on to the next.`; }),
        mk('report', 'Tell the old man', 'It may be the loyal thing. It is also an informer\'s thing.', 0.5, (c2) => { report(c2); return `You told ${boss ? first(boss) : 'the old man'} what was said. He listened and said nothing, and a month later ${L} had been moved to a different crew. ${L} has not said anything. ${L} knows.`; }),
      ],
    };
    if (t.stage === 'case') {
      const cun = skill(P, 'cunning');
      return {
        stamp: 'A QUIET WORD', art: 'table', me: true, title: `What ${L} is offering`, text: `${L} lays it out. It is better than you thought, or worse. ${f.kind === 'claimant' ? `He has no quarrel with the family; he has a quarrel with the chair, and he thinks a different man would run it better. He is not sure which he thinks, and that is the dangerous part.` : `They want to ${goal}, and they say they have the men to ask for it. They want you because you are known, and because you are liked, and because a faction without a face is only a grievance.`} ${cun >= 10 ? `You can see what he is not saying: ${f.behind ?? 'it is more about him than about the family.'}` : ''}`,
        opts: [
          mk('price', 'Ask what is in it for you', `${L} will make a promise. It will not be put in writing.`, 2, (c2) => { t.vars.promise = 1; l.standing += 0; join(c2); P.standing += 2; return `${L} said you would have a crew in a year, if it came off, and the books would be opened for the men you vouch for. It was said with great sincerity. You are one of them now, and you will find out how much it was worth.`; }),
          mk('join', 'Join them', 'No price. It is what you believe.', 1, (c2) => { join(c2); return `You told ${L} you were with them. You did not ask for anything. He will remember that.`; }),
          mk('stall', 'Say you need time', 'Another month, and the thing will have moved.', 2, (c2) => { go(c2, t, 'member', [60, 110]); return `${L} said he understood, and that there was no hurry, which is how you know there is.`; }),
          mk('report', 'Tell the old man', 'Loyal, and a betrayal of a kind. It depends on whose side you are on, and you have not decided.', 0.5, (c2) => { report(c2); return `You told ${boss ? first(boss) : 'the old man'}. ${boss ? first(boss) : 'He'} thanked you and said no more.`; }),
        ],
      };
    }
    if (t.stage === 'member') {
      const inIt = P.faction === f.id;
      if (!f.demanded) return undefined;   // nothing to decide until they have put it to the boss
      return {
        stamp: 'A QUIET WORD', art: 'door', me: true, title: inIt ? 'They have put it to the old man' : `${L} has put it to the old man`, text: `${L} took ${f.members.length - 1} men to the table and put it to ${boss ? nm(boss) : 'the old man'}: they want to ${goal}. The answer was ${f.outcome === 'refused' ? 'no' : f.outcome === 'conceded' ? 'yes, of a kind' : 'a long look'}. ${inIt ? `You were there, standing behind ${L}, and everyone saw you stand. Your name is said at the table now with theirs.` : `You were not there. Everybody noticed that you were not.`}`,
        opts: inIt ? [
          mk('stay', 'Stand with them', 'It is done. The old man knows your face.', 3, (c2) => { bump(t, 'side', 1); remember(c2.w, l.id, P.id, { kind: 'bond', act: 'stood_with_him', w: 14 }); if (boss) slight(c2.w, boss, P, 'was_one_of_them', 6); go(c2, t, 'break', [40, 100]); return `You stayed at ${L}'s back. ${boss ? first(boss) : 'The old man'} did not look at you, which is its own way of looking.`; }),
          mk('quiet', 'Step back, quietly', 'You will not be one of the ones they remember.', 1, (c2) => { P.faction = undefined; f.members = f.members.filter((id) => id !== P.id); slight(c2.w, l, P, 'slipped_away', 6); go(c2, t, 'break', [40, 100]); return `You stepped back from the table and let the others stand. It was done quietly. ${L} noticed, and will remember.`; }),
        ] : [mk('on', 'Wait and see', 'You are watching, which is a choice.', 1, (c2) => { go(c2, t, 'break', [40, 100]); return 'You watched it from the back of the room and did not move.'; })],
      };
    }
    // break: the ultimatum
    if (!f.ultimatum) return undefined;
    const inIt = P.faction === f.id;
    return {
      stamp: 'A QUIET WORD', art: 'telephone', me: true, title: 'The ultimatum', text: `${L} has given ${boss ? nm(boss) : 'the old man'} until the next table. He did not ask for an answer; he said when he would come for it. Everyone knows what ${f.members.length} men and ${L} are capable of. ${inIt ? 'You are one of them, and the old man knows it.' : 'You are not one of them, and ' + L + ' knows it.'} Whatever comes next, a man should decide now which side of it he is on.`,
      opts: inIt ? [
        mk('stand', 'Stay with them', 'Whatever follows, you are with them. If it is a split, you walk out with them. If it is a coup, you are in it.', 1, (c2) => { remember(c2.w, l.id, P.id, { kind: 'bond', act: 'stood_with_him', w: 14 }); close(c2, t, 'stood', 'You stayed to the end.'); return `You told ${L} you would be at his back. He did not thank you, which is how a man thanks you.`; }),
        mk('slip', 'Slip away before it comes', 'It will be remembered who left. It will also be remembered that you were not there.', 2, (c2) => { P.faction = undefined; f.members = f.members.filter((id) => id !== P.id); remember(c2.w, l.id, P.id, { kind: 'betrayal', act: 'left_him', w: 20 }); if (boss) esteem(c2.w, boss, P, 'stayed_loyal', 8); close(c2, t, 'slipped away', 'You left them.'); return `You went to ${boss ? nm(boss) : 'the old man'} and said you were done. He did not ask why. He nodded once. ${L} will not forget the day.`; }),
        mk('warn', 'Warn the old man now', 'Loyalty, at the worst moment. A good deal of blood might be saved. A good deal of it might be yours.', 0.5, (c2) => { P.faction = undefined; f.members = f.members.filter((id) => id !== P.id); remember(c2.w, l.id, P.id, { kind: 'betrayal', act: 'gave_up_plot', w: 44 }); if (boss) remember(c2.w, boss.id, P.id, { kind: 'debt', act: 'warned', w: 28 }); close(c2, t, 'warned', 'You warned him.'); return `You told ${boss ? nm(boss) : 'the old man'} what was coming, and when. It will be remembered that you did, by both of them.`; }),
      ] : [mk('on', 'Stay out of it', 'It is not yours. It might become yours.', 1, (c2) => { close(c2, t, 'stayed out', 'You stayed out.'); return 'You stayed out of it. It will go as it goes.'; })],
    };
  },
  acts: () => [] as TAct[],
};
registerArc(courting);
const p = (c: Ctx) => me(c);
void has; void loyalty; void price; void money; void isMe; void pct;
