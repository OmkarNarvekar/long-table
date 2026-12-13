// Orders: what the people above a man ask of him. A capo does not give an associate instructions; he asks, in a way that is
// not a request, and what the man does about it is remembered. Most of these come by way of the capo and say so ("it is from
// the old man, I am only the messenger"); a few are the old man's own. They cost money, nights and nerve, and none of them
// has a right answer, only answers that are remembered differently.
import { addHeat } from '../law';
import { addHeat as hoodHeat, moveSentiment } from '../street';
import type { Person } from '../types';
import { isJailed, skill, type Ctx } from '../world';
import {
  above, ageOf, bond, bossOf, capoOf, crew, dread, esteem, inLife, me, money, off, opt, outfitOf, owes, parish, pay, per, pickFrom, price, rep, short,
  slight, standing, stories, variant, vary, wound, type Story, type X,
} from './kit';

/** The chance in a month that somebody above a man asks him for something: more for the man at the bottom, none for the boss. */
export const ordersRate = (c: Ctx, p: Person): number => {
  if (!inLife(p) || !above(c.w, p)) return 0;
  return p.rank === 'associate' ? 0.32 : p.rank === 'soldier' ? 0.28 : p.rank === 'capo' ? 0.16 : 0.08;
};
/** Orders come to a man who has somebody above him. The lower he is, the more of them there are. */
const demand = (base: number) => (c: Ctx, p: Person) => {
  if (!inLife(p) || !above(c.w, p)) return 0;
  return base * (p.rank === 'associate' ? 1.6 : p.rank === 'soldier' ? 1.3 : p.rank === 'capo' ? 0.8 : 0.4);
};
/** The man who asks, and whether he is only the messenger for the boss. */
const asker = (c: Ctx, p: Person): { up: Person; boss: Person; routed: number } | undefined => {
  const up = above(c.w, p), boss = bossOf(c.w, p);
  if (!up || !boss) return undefined;
  return { up, boss, routed: capoOf(c.w, p) && capoOf(c.w, p)!.id !== boss.id ? 1 : 0 };
};
const rivals = (c: Ctx, p: Person, test: (q: Person) => boolean = () => true) => {
  const out: Person[] = [];
  for (const id of c.w.idx?.alive ?? []) { const q = c.w.people[id]; if (q.outfitId !== null && q.outfitId !== p.outfitId && q.rank !== 'none' && !isJailed(c.w, q) && test(q)) out.push(q); if (out.length > 40) break; }
  return out;
};
const messenger = (x: X, up: Person, boss: Person) => (Number(x.routed) ? `"This is from ${boss.first} ${boss.last}, not from me. I am only the one who says it."` : `"I would not ask, if I had a choice."`);

export const ORDERS: Story[] = stories([
  // ------------------------------------------------------------- a little more this month
  {
    key: 'kick_up', where: 'table', stamp: 'FROM ABOVE', art: 'envelope', every: 7, weight: demand(3.2),
    cast: (c, p) => {
      const a = asker(c, p);
      if (!a) return;
      return { capo: a.up.id, boss: a.boss.id, routed: a.routed, amount: price(c.w, 120 + Math.round(p.standing * 3)), v: variant(c, 4) };
    },
    title: () => 'A little more this month',
    text: (c, x) => {
      const up = per(c, x.capo)!, boss = per(c, x.boss)!;
      const why = vary(x, ['the lawyers have sent another bill', 'the roof of the club has to be done before the winter', 'the old man is burying somebody important, and it will be done properly', 'there are widows to be seen to before the holiday']);
      return `${up.first} ${up.last} found you at the club, took you by the elbow and walked you to the far end of the bar. ${messenger(x, up, boss)} The family is short this month: ${why}. Everybody is giving a little more, and ${up.first} has a figure in mind for you. ${money(Number(x.amount))}. He did not say what happens to a man who gives less. He did not need to.`;
    },
    options: (c, x) => {
      const n = Number(x.amount), p = me(c), more = Math.round((n * 1.5) / 10) * 10, half = Math.round(n / 20) * 10;
      return [
        off('pay', '"Of course. Whatever is needed."', `${money(n)}. It is noticed that you did not ask why.`, short(p, n)),
        off('more', `"Take ${money(more)}, and say it is from me."`, `${money(more)}. The old man hears the name of the man who gave more.`, short(p, more)),
        off('half', '"I am short this month. Half now, half in the spring."', `${money(half)} now. Understood by most, remembered by some.`, short(p, half)),
        opt('squeeze', '"Leave it with me. I will raise it on the street."', 'It comes out of the shops on your street, not out of your pocket. The street will notice, and so will the precinct.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), up = per(c, x.capo), boss = per(c, x.boss), n = Number(x.amount);
      if (!up || !boss) return;
      if (k === 'pay') { pay(p, n); esteem(w, up, p, 'kicked_up', 5); standing(p, 1); return `${up.first} did not count it. That is how you know he would, later, in private.`; }
      if (k === 'more') { const more = Math.round((n * 1.5) / 10) * 10; pay(p, more); esteem(w, up, p, 'kicked_up_more', 8); esteem(w, boss, p, 'kicked_up_more', 6); standing(p, 2); rep(p, 'generosity', 2); return `It was in the old man's hands by Sunday, and your name was said out loud once, at the table, by somebody who did not look at you while he said it.`; }
      if (k === 'half') { pay(p, Math.round(n / 20) * 10); slight(w, up, p, 'came_up_short', 5); return `${up.first} nodded and wrote nothing down. You understood that he did not need to write it down.`; }
      moveSentiment(w, p.hood, p.outfitId, -3, 3); hoodHeat(w, p.hood, 3); esteem(w, up, p, 'kicked_up', 4);
      return `Nobody was hurt. A baker who has paid for years was reminded that he does, and a barber learned what a long conversation costs. ${up.first} did not ask where it came from. The shops will.`;
    },
  },

  // ------------------------------------------------------------- stand behind my chair
  {
    key: 'sit_down', where: 'table', stamp: 'FROM ABOVE', art: 'table', every: 11, weight: demand(2.4),
    cast: (c, p) => {
      const a = asker(c, p);
      const r = pickFrom(c, rivals(c, p, (q) => q.rank === 'soldier' || q.rank === 'capo'));
      if (!a || !r) return;
      return { capo: a.up.id, boss: a.boss.id, routed: a.routed, rival: r.id, v: variant(c, 3) };
    },
    title: () => 'Stand behind my chair',
    text: (c, x) => {
      const up = per(c, x.capo)!, r = per(c, x.rival)!;
      const o = outfitOf(c.w, r)?.name ?? 'the other side';
      return `${up.first} ${up.last} is meeting ${r.first} ${r.last}, of ${o}, over something that began as a parking space and is now a matter of principle. Neutral ground, the back room of a restaurant, two men each. ${up.first} wants you behind his chair. "Not to say anything. To be seen not saying anything."`;
    },
    options: () => [
      opt('armed', '"I will be there, and I will be carrying."', 'They will see the shape under the coat, and everybody will behave. If it goes wrong, you are ready.'),
      opt('clean', '"I will be there, with my hands empty."', 'The room notices. The man across the table remembers who came unarmed and sat still.'),
      opt('watch', '"I will sit by the door and watch his hands."', 'Cunning, not muscle. You may learn more than the men at the table.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo), r = per(c, x.rival);
      if (!up || !r) return;
      if (k === 'armed') {
        esteem(w, up, p, 'stood_behind_chair', 8); rep(p, 'menace', 2);
        if (rng.chance(0.25)) { addHeat(p, 3); return `Nobody touched anything. On the way out a man across the street wrote down the number of the car, and you have not stopped thinking about the pencil.`; }
        return `The whole thing took forty minutes and nobody raised his voice, because everybody could see what everybody else was carrying. ${up.first} drove you home and said nothing, which was the compliment.`;
      }
      if (k === 'clean') {
        if (rng.chance(0.55)) { esteem(w, up, p, 'stood_behind_chair', 6); esteem(w, r, p, 'noticed_nerve', 5); return `${r.first} looked at your hands once, and then at your face, and did not look at your hands again. At the door he nodded to you, which he did not do for ${up.first}.`; }
        slight(w, up, p, 'came_up_short', 5); return `It went well enough. In the car ${up.first} asked, in a voice with no expression in it, whether you were out of your mind. He is not wrong, and you will hear it again.`;
      }
      if (rng.chance(0.4 + (skill(p, 'cunning') - 10) * 0.04)) { rep(p, 'cunning', 2); esteem(w, up, p, 'stood_behind_chair', 8); return `${r.first} touched his left cuff every time ${up.first} named a number, and never when he named a street. You told ${up.first} in the car. By the end of the week he had changed what he was asking for, and got it.`; }
      esteem(w, up, p, 'stood_behind_chair', 3); return `You watched his hands for an hour and saw a man's hands. ${up.first} did not say it was a waste of your evening, which is a way of saying it.`;
    },
  },

  // ------------------------------------------------------------- I was with you on Tuesday
  {
    key: 'alibi', where: 'table', stamp: 'FROM ABOVE', art: 'telephone', every: 14, weight: demand(2.2),
    cast: (c, p) => {
      const a = asker(c, p);
      if (!a) return;
      return { capo: a.up.id, boss: a.boss.id, routed: a.routed, v: variant(c, 2) };
    },
    title: () => 'I was with you on Tuesday',
    text: (c, x) => {
      const up = per(c, x.capo)!;
      return `${up.first} ${up.last} telephoned the house at an hour that is not a telephone hour. Two detectives have been asking where he was on Tuesday night. "I was with you. At the club, until two. You remember. We had the fish." He waits. The line is very clear, and he does not say anything more, because he has already said it.`;
    },
    options: () => [
      opt('swear', '"Tuesday. The fish. Until two."', 'You are now a man who was somewhere. It will cost you some attention, and he will owe you.'),
      opt('ask', '"Where were you, really?"', 'Presence. A man who asks is a man who might be told. It could go either way.'),
      opt('refuse', '"I cannot swear to a Tuesday I did not spend with you."', 'Clean, and honest, and he will not forget that you were either.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo);
      if (!up) return;
      if (k === 'swear') {
        addHeat(p, 4); owes(w, up, p, 'covered_for_me', 16); standing(p, 1);
        if (rng.chance(0.15)) { addHeat(p, 8); return `The barman remembered a different Tuesday, and the detectives wrote it down. You will be asked again, in a smaller room, and ${up.first} will be very kind about it.`; }
        return `You told it twice to two detectives, the same way both times, the way you would tell something that had happened. ${up.first} sent a case of whisky to the house, which is the kind of thanks you can hide from a wife.`;
      }
      if (k === 'ask') {
        if (rng.chance(0.5 + (skill(p, 'presence') - 10) * 0.04)) { esteem(w, up, p, 'trusted_with', 8); return `He told you, in a parked car with the radio on, and then he looked at you for a while, the way a man looks at somebody he has just handed something heavy. You are not the only one who knows now. You are one of three.`; }
        slight(w, up, p, 'refused_alibi', 8); return `${up.first} said it was better you did not know, and that a man who asks is a man who might tell. Then he got somebody else to remember the fish.`;
      }
      slight(w, up, p, 'refused_alibi', 14); rep(p, 'honour', 2);
      return `${up.first} said that was fine. It was not fine. For some months, whenever the two of you are in a room with other men, he will be exactly as polite as it takes to be seen to be polite.`;
    },
  },

  // ------------------------------------------------------------- take the boy along
  {
    key: 'nephew', where: 'table', stamp: 'FROM ABOVE', art: 'bar', every: 20, weight: demand(1.8),
    cast: (c, p) => {
      const a = asker(c, p);
      if (!a) return;
      const boy = pickFrom(c, crew(c.w, p, (q) => q.rank === 'associate' && ageOf(c.w, q) >= 17 && ageOf(c.w, q) <= 26 && (q.capo === a.up.id || q.sponsor === a.up.id)));
      if (!boy) return;
      return { capo: a.up.id, boss: a.boss.id, routed: a.routed, boy: boy.id, v: variant(c, 2) };
    },
    title: (c, x) => `Take ${per(c, x.boy)!.first} along`,
    text: (c, x) => {
      const up = per(c, x.capo)!, boy = per(c, x.boy)!;
      return `${up.first} ${up.last} has a problem, and the problem is ${boy.first} ${boy.last}, who is ${Math.floor(ageOf(c.w, boy))} and has more mouth than sense. "He is one of mine. He is not a bad kid. He needs to be around a man who keeps quiet. Take him with you for a while. Let him see how it is done."`;
    },
    options: (c) => [
      opt('take', '"I will keep him with me."', 'He comes on your work for a while. He may learn something. He may learn it out loud.'),
      off('busy', `"I will find him something to do at the bakery."`, `${money(price(c.w, 100))}. He sweeps, he lifts, he stays out of trouble. It is a favour, and a smaller one.`, short(me(c), price(c.w, 100))),
      opt('decline', '"I am not a nursemaid."', 'True, and he will not forget that you said it.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo), boy = per(c, x.boy);
      if (!up || !boy) return;
      if (k === 'decline') { slight(w, up, p, 'refused_favour', 10); return `${up.first} said he understood. He said it the way a man says it when he has put your name in a different column.`; }
      if (k === 'busy') { pay(p, price(w, 100)); esteem(w, up, p, 'took_the_boy', 4); return `${boy.first} sweeps the floor at the bakery and complains to the flour. ${up.first} sent word that he heard about it, and that he would not forget it, in the voice he uses for good news.`; }
      (w.player.set ??= {})[boy.id] = Math.max(1, w.player.set?.[boy.id] ?? 0);
      bond(w, boy, p, 'took_the_boy', 8); esteem(w, up, p, 'took_the_boy', 8);
      if (rng.chance(0.55)) { boy.skills.discretion = Math.min(20, boy.skills.discretion + 1); return `For a month ${boy.first} said nothing at all, which in him was a kind of illness. By the end of it he had learned to look at a door before he went through it. ${up.first} noticed, and told the old man, who noticed that you had been the one.`; }
      addHeat(p, 5); return `${boy.first} told a joke at the wrong table, about the wrong man's wife, and you paid for it with a week of apologies and a bottle you will not be thanked for. He is learning. It is slow, and it is yours.`;
    },
  },

  // ------------------------------------------------------------- carry this across town
  {
    key: 'envelope_run', where: 'table', stamp: 'FROM ABOVE', art: 'envelope', every: 9, weight: demand(3),
    cast: (c, p) => {
      const a = asker(c, p);
      if (!a) return;
      const seat = pickFrom(c, (c.w.seats ?? []).filter((s) => s.holder !== undefined && ['captain', 'ward', 'clerk', 'judge', 'union', 'council'].includes(s.kind) && c.w.people[s.holder!]?.died === undefined));
      if (!seat) return;
      return { capo: a.up.id, boss: a.boss.id, routed: a.routed, man: seat.holder!, post: seat.title, v: variant(c, 3) };
    },
    title: () => 'Carry this across town',
    text: (c, x) => {
      const up = per(c, x.capo)!, m = per(c, x.man)!;
      const place = vary(x, ['a table at the back of a diner on the avenue', 'the third pew at St. Anthony\'s, on a weekday, after the last Mass', 'a barber\'s chair that has been kept free all afternoon']);
      return `${up.first} ${up.last} gives you an envelope. It is thicker than a letter and lighter than a brick, and it has been sealed twice. "${m.first} ${m.last}. ${String(x.post)}. You will find him at ${place}. Hand it over. Do not wait, do not talk, do not ask what it is. It is from ${Number(x.routed) ? 'the top' : 'me'}."`;
    },
    options: () => [
      opt('deliver', '"I will take it now."', 'Do what you are asked and nothing else. It is noticed.'),
      opt('peek', '"I will take it. After I see what is in it."', 'Discretion. A man who is trusted with an envelope who opens it is not a man who should be trusted. If you are careful, nobody knows.'),
      opt('late', '"Tomorrow. Tonight I have something."', 'It waits a night. He will wonder what you had that mattered more.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo), m = per(c, x.man);
      if (!up || !m) return;
      if (k === 'deliver') {
        esteem(w, up, p, 'carried_envelope', 6); standing(p, 1);
        if (rng.chance(0.1)) { addHeat(p, 5); return `${m.first} took it without a glance, as if it were a menu. Afterwards, on the avenue, a man in a grey coat crossed the road to avoid you, which is not how men in grey coats behave unless they have been told to.`; }
        return `${m.first} took it without looking at it, as if it were a menu, and put it somewhere you did not see. You were gone in under a minute. ${up.first} did not ask how it went, only whether you had been seen. You had not.`;
      }
      if (k === 'late') { slight(w, up, p, 'waited', 6); if (rng.chance(0.15)) slight(w, m, p, 'waited', 6); return `It went across town the next afternoon. ${up.first} said "Good" in a voice that had been saving a different word.`; }
      if (rng.chance(0.55 + (skill(p, 'discretion') - 10) * 0.03)) { rep(p, 'cunning', 1); return `Five thousand dollars, in used bills, and a name written on a slip of paper that was not the name on the envelope. You sealed it again with steam from a kettle and a pencil eraser, and handed it over. Nobody will ever know that you know, and you will not forget which of them was getting paid.`; }
      dread(w, up, p, 'opened_envelope', 12); slight(w, up, p, 'opened_envelope', 16);
      return `The flap had been sealed with the wrong glue. ${m.first} looked at it, and at you, and said nothing, and by the evening ${up.first} had heard. He did not shout. He asked how your wife was, and where the children were at school.`;
    },
  },

  // ------------------------------------------------------------- a christening on Sunday
  {
    key: 'christening', where: 'table', stamp: 'THE TABLE', art: 'church', every: 40, weight: demand(1.6),
    cast: (c, p) => {
      const a = asker(c, p);
      if (!a) return;
      return { capo: a.up.id, boss: a.boss.id, routed: a.routed, v: variant(c, 2) };
    },
    title: () => 'A christening on Sunday',
    text: (c, x) => {
      const up = per(c, x.capo)!, boss = per(c, x.boss)!, p = me(c);
      return `${boss.first} ${boss.last}'s grandson is being christened at ${parish(c.w, p)} on Sunday. ${up.first} passed it down at the club: everybody will be there, in the good suit, with an envelope, and the old man will notice who is not, and he will notice who gave what, and he will not say a word about either.`;
    },
    options: (c) => {
      const p = me(c), a = price(c.w, 60), b = price(c.w, 200), d = price(c.w, 600);
      return [
        off('modest', `"A small envelope. Nothing that would embarrass anybody."`, `${money(a)}. Correct, and forgotten by Monday.`, short(p, a)),
        off('fine', `"A proper gift. A silver cup, with the date."`, `${money(b)}. The kind of gift that is put on the sideboard where visitors see it.`, short(p, b)),
        off('lavish', `"Something nobody will forget."`, `${money(d)}. It will be remembered. By your capo too, who gave less.`, short(p, d)),
        opt('skip', '"I cannot be there."', 'The old man does not say a word. That is the worst part.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo), boss = per(c, x.boss);
      if (!up || !boss) return;
      if (k === 'skip') { slight(w, boss, p, 'skipped_christening', 8); slight(w, up, p, 'skipped_christening', 6); return `The church was full. Your place was noticed by a man who does not look as if he notices things. Nobody mentioned it at the table on Sunday, and you were not asked to pass the bread.`; }
      const n = { modest: price(w, 60), fine: price(w, 200), lavish: price(w, 600) }[k] ?? 0;
      pay(p, n);
      esteem(w, boss, p, 'christening_gift', k === 'lavish' ? 10 : k === 'fine' ? 6 : 3);
      standing(p, k === 'lavish' ? 3 : k === 'fine' ? 1 : 0);
      if (k === 'lavish') { rep(p, 'generosity', 2); if (rng.chance(0.35)) { slight(w, up, p, 'outshone', 5); return `${boss.first} held the baby up to the light and said the name of the family, and then he looked down the church until he found you. ${up.first}, two pews ahead, did not turn round. He has not mentioned it. It will be a long winter.`; } }
      return k === 'lavish' ? `The baby was baptised under the biggest cup in the church. ${boss.first} put his hand on your shoulder on the steps, and kept it there a second longer than he needed to.` : k === 'fine' ? `The cup went on the sideboard, between the Madonna and the photograph of the old country, where it will be seen by everybody who comes to the house for the next forty years.` : `The envelope went into a bowl with thirty others. Nobody could tell which was yours, which was the point, and which was the problem.`;
    },
  },

  // ------------------------------------------------------------- the lawyers
  {
    key: 'legal_fund', where: 'table', stamp: 'FROM ABOVE', art: 'court', every: 16, weight: demand(2.4),
    cast: (c, p) => {
      const a = asker(c, p);
      if (!a) return;
      return { capo: a.up.id, boss: a.boss.id, routed: a.routed, amount: price(c.w, 90 + Math.round(p.standing * 2)), v: variant(c, 2) };
    },
    title: () => 'The lawyers',
    text: (c, x) => {
      const up = per(c, x.capo)!, boss = per(c, x.boss)!;
      return `The lawyers have sent the bill for the season, the same lawyers who stand up for every one of the men when a case comes round. ${up.first} ${up.last} has the list. ${Number(x.routed) ? `It is ${boss.first}'s list, copied out by hand.` : ''} Each man's share is ${money(Number(x.amount))}. "It is not a tax," ${up.first} says. "It is what a man pays to be able to stand up in a courtroom and not be alone."`;
    },
    options: (c, x) => {
      const n = Number(x.amount), p = me(c), d = n * 2;
      return [
        off('chip', '"Put me down for my share."', `${money(n)}. Everybody is giving it. Nobody remembers who gave it.`, short(p, n)),
        off('double', `"Put me down for double."`, `${money(d)}. The men who are in trouble one day will remember who was generous.`, short(p, d)),
        opt('plead', '"I am short. Half, and the rest after the holidays."', 'Understood. Not forgotten.'),
        opt('refuse', '"I have never needed a lawyer."', 'You will. Everybody does. He will remember you said that.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), up = per(c, x.capo), boss = per(c, x.boss), n = Number(x.amount);
      if (!up || !boss) return;
      if (k === 'chip') { pay(p, n); esteem(w, up, p, 'lawyers_fund', 4); return `${up.first} ticked your name without looking up. It is the sound of a man being counted, and counted in.`; }
      if (k === 'double') { pay(p, n * 2); esteem(w, up, p, 'lawyers_fund', 7); esteem(w, boss, p, 'lawyers_fund', 5); rep(p, 'generosity', 2); standing(p, 1); return `"The old man will hear of this," ${up.first} said, and made sure of it, at the right table, in front of the right people.`; }
      if (k === 'plead') { pay(p, Math.round(n / 20) * 10); slight(w, up, p, 'came_up_short', 4); return `${up.first} wrote your name in a different place on the list. The place where the names of men who will pay later are kept.`; }
      slight(w, up, p, 'refused_favour', 12); rep(p, 'honour', -1);
      return `${up.first} put away the list without a word. A man in the outfit who says he has never needed a lawyer has said something about what he thinks the rest of them need one for.`;
    },
  },

  // ------------------------------------------------------------- drive the old man
  {
    key: 'drive_the_old_man', where: 'table', stamp: 'FROM ABOVE', art: 'car', every: 28, weight: demand(1.6),
    cast: (c, p) => {
      const a = asker(c, p);
      if (!a || a.up.id === a.boss.id) return;
      const other = pickFrom(c, crew(c.w, p, (q) => (q.rank === 'capo' || q.rank === 'soldier') && q.id !== a.up.id && q.id !== a.boss.id));
      if (!other) return;
      return { capo: a.up.id, boss: a.boss.id, routed: 1, other: other.id, v: variant(c, 2) };
    },
    title: () => 'Drive the old man',
    text: (c, x) => {
      const up = per(c, x.capo)!, boss = per(c, x.boss)!, other = per(c, x.other)!;
      return `${up.first} ${up.last} says ${boss.first} ${boss.last}'s own driver has a cold, and that the old man asked for you. By name. "Be at the door at eight. Do not talk unless he does." You drive him across the river and back, and at the second red light on the way home, without turning his head, he asks what the men are saying about ${other.first} ${other.last}.`;
    },
    options: (c, x) => {
      const other = per(c, x.other)!;
      return [
        opt('tell', `"They say ${other.first} is not what he was."`, 'The truth, or what you take for it. The old man will remember that you told him.'),
        opt('shade', `"They respect ${other.first}. Nobody says a word."`, 'Safe. He knows you are shading it, and you know he knows.'),
        opt('nothing', '"I do not listen to talk, sir."', 'Discretion. He may like it, or he may think you are hiding something.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), boss = per(c, x.boss), other = per(c, x.other);
      if (!boss || !other) return;
      if (k === 'tell') {
        esteem(w, boss, p, 'told_the_boss', 8); standing(p, 1);
        if (rng.chance(0.35)) { wound(w, other, p, 'talked', 10); return `${boss.first} said "I thought so," and nothing else for the rest of the drive. Within the month ${other.first} was moved off the best of his work, and knew, somehow, whose voice it had been.`; }
        return `${boss.first} said "I thought so," and nothing else for the rest of the drive. Whatever was done about it was done a long way from you, and nobody ever said your name.`;
      }
      if (k === 'shade') { if (rng.chance(0.5)) { esteem(w, boss, p, 'drove_the_boss', 3); return `He laughed, once, quietly, and said it was good to hear that. He did not believe a word of it, and he respected you for knowing that he did not.`; } slight(w, boss, p, 'waited', 3); return `He said "Good," and looked out of the window. When you pulled up he thanked the car, not you.`; }
      esteem(w, boss, p, 'drove_the_boss', 6); rep(p, 'honour', 1);
      return `"No," he said. "You do not." He was quiet for two more blocks. Then he said that a man who keeps his ears closed is a man who can be told things, and the next time you were at the table he sat you where he could see you.`;
    },
  },
]);
for (const o of ORDERS) o.lane = 'orders';
