// Orders: what the people above a man ask of him. A capo does not give an associate instructions; he asks, in a way that is
// not a request, and what the man does about it is remembered. Most of these come by way of the capo and say so ("it is from
// the old man, I am only the messenger"); a few are the old man's own. They cost money, nights and nerve, and none of them
// has a right answer, only answers that are remembered differently.
import { He, he } from '../text';
import { addHeat } from '../law';
import { addHeat as hoodHeat, moveSentiment } from '../street';
import type { Person } from '../types';
import { isJailed, skill, type Ctx } from '../world';
import {
  above, ageOf, asked, bond, bossOf, capoOf, crew, dread, esteem, inLife, me, money, off, opt, outfitOf, owes, parish, pay, per, pickFrom, price, rep, short,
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
  if (!up || !boss || up.sex !== 'm' || boss.sex !== 'm') return undefined;   // the orders are written about men
  return { up, boss, routed: capoOf(c.w, p) && capoOf(c.w, p)!.id !== boss.id ? 1 : 0 };
};
const rivals = (c: Ctx, p: Person, test: (q: Person) => boolean = () => true) => {
  const out: Person[] = [];
  for (const id of c.w.idx?.alive ?? []) { const q = c.w.people[id]; if (q.outfitId !== null && q.outfitId !== p.outfitId && q.rank !== 'none' && !isJailed(c.w, q) && test(q)) out.push(q); if (out.length > 40) break; }
  return out;
};
const messenger = (x: X, up: Person, boss: Person) => (Number(x.routed) ? `"This is from ${boss.first} ${boss.last}, not from me. Don't look at me like that. I'm the mailman."` : `"I wouldn't ask if I had a choice. I got no choice."`);

export const ORDERS: Story[] = stories([
  // ------------------------------------------------------------- a little more this month
  {
    key: 'kick_up', where: 'table', stamp: 'FROM ABOVE', art: 'envelope', every: 15, weight: demand(3.2),
    cast: (c, p) => {
      const a = asker(c, p);
      if (!a) return;
      return { capo: a.up.id, boss: a.boss.id, routed: a.routed, amount: price(c.w, 120 + Math.round(p.standing * 3)), v: variant(c, 4) };
    },
    title: () => 'A little more this month',
    text: (c, x) => {
      const up = per(c, x.capo)!, boss = per(c, x.boss)!;
      const why = vary(x, ['the lawyers sent another bill, and the lawyers do not take cannoli', 'the roof of the club leaks on the card table and has to be done before the winter', 'the old man is burying somebody important, and it will be done properly, with horses', 'there are widows to be seen to before the holiday, and widows remember']);
      return `${up.first} ${up.last} found you at the club, took you by the elbow and walked you to the far end of the bar, past the man asleep over the racing form. ${messenger(x, up, boss)} The family is short this month: ${why}. Everybody is giving a little more, and ${up.first} has a figure in mind for you. ${money(Number(x.amount))}. He doesn't say what happens to a man who gives less. He orders you a drink instead.`;
    },
    options: (c, x) => {
      const n = Number(x.amount), p = me(c), more = Math.round((n * 1.5) / 10) * 10, half = Math.round(n / 20) * 10;
      return [
        off('pay', '"Of course. Whatever you need. Don\'t even say it."', `${money(n)}. It is noticed that you did not ask why.`, short(p, n)),
        off('more', `"Take ${money(more)}. And say it\'s from me, so they spell it right."`, `${money(more)}. The old man hears the name of the man who gave more.`, short(p, more)),
        off('half', '"I\'m short this month. Half now, half in the spring. On my mother."', `${money(half)} now. Understood by most, remembered by some.`, short(p, half)),
        opt('squeeze', '"Leave it with me. I\'ll raise it on the street."', 'It comes out of the shops on your street, not out of your pocket. The street will notice, and so will the precinct.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), up = per(c, x.capo), boss = per(c, x.boss), n = Number(x.amount);
      if (!up || !boss) return;
      if (k === 'pay') { pay(p, n); esteem(w, up, p, 'kicked_up', 5); standing(p, 1); return `${up.first} didn't count it. ${He(up)} will count it later, in the car, with the dome light on.`; }
      if (k === 'more') { const more = Math.round((n * 1.5) / 10) * 10; pay(p, more); esteem(w, up, p, 'kicked_up_more', 8); esteem(w, boss, p, 'kicked_up_more', 6); standing(p, 2); rep(p, 'generosity', 2); return `It was in the old man's hands by Sunday, and your name was said out loud once, at the table, by a man who studied the tablecloth the whole time he said it. Your name has not been said at that table in a good way before.`; }
      if (k === 'half') { pay(p, Math.round(n / 20) * 10); slight(w, up, p, 'came_up_short', 5); return `${up.first} nodded and wrote nothing down. A man like that doesn't write things down. He has a head like a ledger and it's got your name in it, in pencil.`; }
      moveSentiment(w, p.hood, p.outfitId, -3, 3); hoodHeat(w, p.hood, 3); esteem(w, up, p, 'kicked_up', 4);
      return `Nobody was hurt. A baker who has paid for years was reminded that he does, and a barber learned what a long conversation costs. A man who sells fish cried, which was embarrassing for everybody. ${up.first} did not ask where it came from. The shops will.`;
    },
  },

  // ------------------------------------------------------------- stand behind my chair
  {
    key: 'sit_down', men: ['rival'], where: 'table', stamp: 'FROM ABOVE', art: 'table', every: 18, weight: demand(2.4),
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
      return `${up.first} ${up.last} is meeting ${r.first} ${r.last}, of ${o}, over something that began as a parking space and is now a matter of principle, and a cousin's wedding, and a dog. Neutral ground, the back room of a restaurant that does a decent veal, two men each. ${up.first} wants you behind his chair. "You don't say nothing. You get seen not saying nothing. It's an art. Wear the blue suit."`;
    },
    options: () => [
      opt('armed', '"I\'ll be there. And I\'ll be carrying."', 'They will see the shape under the coat, and everybody will behave. If it goes wrong, you are ready.'),
      opt('clean', '"I\'ll be there. Hands empty. Let them look."', 'The room notices. The man across the table remembers who came unarmed and sat still.'),
      opt('watch', '"I\'ll sit by the door and watch his hands."', 'Cunning, not muscle. You may learn more than the men at the table.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo), r = per(c, x.rival);
      if (!up || !r) return;
      if (k === 'armed') {
        esteem(w, up, p, 'stood_behind_chair', 8); rep(p, 'menace', 2);
        if (rng.chance(0.25)) { addHeat(p, 3); return `Nobody touched anything. On the way out a man across the street, in a coat too warm for the weather, wrote down the number of the car. You have not stopped thinking about the pencil. It was a very small pencil.`; }
        return `The whole thing took forty minutes and nobody raised his voice, because everybody could see the shape of what everybody else was carrying. They split a plate of calamari like brothers. ${up.first} drove you home and said nothing the whole way. For him that is a medal.`;
      }
      if (k === 'clean') {
        if (rng.chance(0.55)) { esteem(w, up, p, 'stood_behind_chair', 6); esteem(w, r, p, 'noticed_nerve', 5); return `${r.first} looked at your hands once, then at your face, and never looked at your hands again. At the door he nodded to you, and he did not nod to ${up.first}, who noticed, and who ate the last of the bread in a way that could be heard.`; }
        slight(w, up, p, 'came_up_short', 5); return `It went well enough. In the car ${up.first} asked, in a voice you could have ironed a shirt on, whether you were out of your mind. ${He(up)}'s not wrong. You will hear it again, probably at a wedding.`;
      }
      if (rng.chance(0.4 + (skill(p, 'cunning') - 10) * 0.04)) { rep(p, 'cunning', 2); esteem(w, up, p, 'stood_behind_chair', 8); return `${r.first} touched his left cuff every time ${up.first} named a number, and never once when he named a street. You told ${up.first} in the car. By the end of the week he'd changed what he was asking for, and got it, and bought you a very good pair of gloves.`; }
      esteem(w, up, p, 'stood_behind_chair', 3); return `You watched his hands for an hour and saw a man's hands. Thick, clean, a ring on the wrong finger. ${up.first} never said it was a waste of your evening. He said "Good job," twice, in the voice of a man talking to a dog.`;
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
      return `${up.first} ${up.last} telephoned the house at an hour that is not a telephone hour, so your wife answered, in her robe, and held out the receiver like a dead fish. Two detectives have been asking where he was on Tuesday night. "I was with you. At the club, till two. You remember. We had the fish. The sole." He waits. The line is very clear. He says nothing more, because he already said it.`;
    },
    options: () => [
      opt('swear', '"Tuesday. The sole. Till two. I remember it like yesterday."', 'You are now a man who was somewhere. It will cost you some attention, and he will owe you.'),
      opt('ask', '"Where were you? Really? Tell me, so I get it right."', 'Presence. A man who asks is a man who might be told. It could go either way.'),
      opt('refuse', '"I can\'t swear to a Tuesday I didn\'t spend with you."', 'Clean, and honest, and he will not forget that you were either.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo);
      if (!up) return;
      if (k === 'swear') {
        addHeat(p, 4); owes(w, up, p, 'covered_for_me', 16); standing(p, 1);
        if (rng.chance(0.15)) { addHeat(p, 8); return `The barman remembered a different Tuesday, and the detectives wrote it down on a pad with a coffee ring. You will be asked again, in a smaller room, and ${up.first} will be very kind about it. He will send a ham.`; }
        return `You told it twice to two detectives, the same way both times, the way you tell something that happened. You even remembered the lemon. ${up.first} sent a case of whisky to the house, which is a thanks you can hide from a wife for about a day.`;
      }
      if (k === 'ask') {
        if (rng.chance(0.5 + (skill(p, 'presence') - 10) * 0.04)) { esteem(w, up, p, 'trusted_with', 8); return `He told you, in a parked car with the radio up loud, and then he looked at you a good while, the way you look at a man you just handed a piano. You are not the only one who knows. You are one of three, and you can count the other two on one hand with a finger to spare.`; }
        slight(w, up, p, 'refused_alibi', 8); return `${up.first} said it was better you didn't know, that a man who asks is a man who might tell. Then he got some other mook to remember the fish.`;
      }
      slight(w, up, p, 'refused_alibi', 14); rep(p, 'honour', 2);
      return `${up.first} said that was fine. It was not fine. For months, whenever the two of you are in a room with other men, he will be exactly as polite as it takes to be seen to be polite, and not one inch past it. He will say "good evening" like he is reading it off a card.`;
    },
  },

  // ------------------------------------------------------------- take the boy along
  {
    key: 'nephew', men: ['boy'], where: 'table', stamp: 'FROM ABOVE', art: 'bar', every: 20, weight: demand(1.8),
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
      return `${up.first} ${up.last} has a problem, and the problem is ${boy.first} ${boy.last}, who is ${Math.floor(ageOf(c.w, boy))}, wears a hat three sizes too confident, and has more mouth than sense. "He's one of mine. He ain't a bad kid. He needs to be around a man who knows when to shut up. Take him along a while. Let him see how it's done. And if he talks about his car one more time, I swear to God."`;
    },
    options: (c) => [
      opt('take', '"I\'ll keep him with me. I\'ll sit on him."', 'He comes on your work for a while. He may learn something. He may learn it out loud.'),
      off('busy', `"I'll find him something to do at the bakery. Let him lift sacks."`, `${money(price(c.w, 100))}. He sweeps, he lifts, he stays out of trouble. It is a favour, and a smaller one.`, short(me(c), price(c.w, 100))),
      opt('decline', '"I ain\'t a nursemaid."', 'True, and he will not forget that you said it.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo), boy = per(c, x.boy);
      if (!up || !boy) return;
      if (k === 'decline') { slight(w, up, p, 'refused_favour', 10); return `${up.first} said he understood. He said it like a man putting your name in a different column, in a different book, in a different drawer, in another house.`; }
      if (k === 'busy') { pay(p, price(w, 100)); esteem(w, up, p, 'took_the_boy', 4); return `${boy.first} sweeps the floor at the bakery and complains to the flour. The baker's wife has taken to feeding him. ${up.first} sent word that he heard about it, and that he will not forget it, in the voice he saves for good news.`; }
      (w.player.set ??= {})[boy.id] = Math.max(1, w.player.set?.[boy.id] ?? 0);
      bond(w, boy, p, 'took_the_boy', 8); esteem(w, up, p, 'took_the_boy', 8);
      if (rng.chance(0.55)) { boy.skills.discretion = Math.min(20, boy.skills.discretion + 1); return `For a month ${boy.first} said nothing at all, which in him was an illness. By the end of it he'd learned to look at a door before he went through it. Then he learned to look at the man behind the door. ${up.first} noticed, and told the old man, who noticed that you were the one.`; }
      addHeat(p, 5); return `${boy.first} told a joke at the wrong table about the wrong man's wife, and you paid for it with a week of apologies and a bottle of Strega nobody will thank you for. He is learning. It is slow, and he is yours, and he laughs at his own punch lines.`;
    },
  },

  // ------------------------------------------------------------- carry this across town
  {
    key: 'envelope_run', men: ['man'], where: 'table', stamp: 'FROM ABOVE', art: 'envelope', every: 16, weight: demand(3),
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
      const place = vary(x, ['a table at the back of a diner on the avenue, under the clock that has been wrong since the war', 'the third pew at St. Anthony\'s, on a weekday, after the last Mass, when it smells of candles and old coats', 'a barber\'s chair that has been kept free all afternoon, with a hot towel waiting']);
      return `${up.first} ${up.last} gives you an envelope. It is thicker than a letter and lighter than a brick, and it has been sealed twice, once by somebody who was nervous. "${m.first} ${m.last}. ${String(x.post)}. You'll find him at ${place}. You hand it over. You don't wait, you don't talk, you don't ask what's in it. It's from ${Number(x.routed) ? 'the top' : 'me'}. Go on. Walk, don't run."`;
    },
    options: () => [
      opt('deliver', '"I\'ll take it now. Where\'s my hat?"', 'Do what you are asked and nothing else. It is noticed.'),
      opt('peek', '"I\'ll take it. After I see what\'s in it."', 'Discretion. A man trusted with an envelope who opens it is not a man to be trusted. If you are careful, nobody knows.'),
      opt('late', '"Tomorrow. Tonight I got something."', 'It waits a night. He will wonder what you had that mattered more.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo), m = per(c, x.man);
      if (!up || !m) return;
      if (k === 'deliver') {
        esteem(w, up, p, 'carried_envelope', 6); standing(p, 1);
        if (rng.chance(0.1)) { addHeat(p, 5); return `${m.first} took it without a glance, like a menu he had read before. Afterwards, on the avenue, a man in a grey coat crossed the road to avoid you. Men in grey coats do not cross roads to avoid anybody. They have been told to look like they do.`; }
        return `${m.first} took it without looking at it, like a menu he had read before, and put it somewhere you did not see. You were gone in under a minute. ${up.first} did not ask how it went. He asked if you were seen. You were not seen. He bought you a coffee anyway.`;
      }
      if (k === 'late') { slight(w, up, p, 'waited', 6); if (rng.chance(0.15)) slight(w, m, p, 'waited', 6); return `It went across town the next afternoon. ${up.first} said "Good" in a voice that was saving a different word for later, in private, with the door shut.`; }
      if (rng.chance(0.55 + (skill(p, 'discretion') - 10) * 0.03)) { rep(p, 'cunning', 1); return `Five thousand dollars in used bills, and a name written on a slip of paper that was not the name on the envelope. You sealed it again with steam from your mother's kettle and a pencil eraser, and handed it over. Nobody will ever know that you know. You will not forget who was getting paid, or who was paying.`; }
      dread(w, up, p, 'opened_envelope', 12); slight(w, up, p, 'opened_envelope', 16);
      return `The flap had been sealed with the wrong glue. ${m.first} looked at it, then at you, and said nothing, and by evening ${up.first} had heard. He didn't shout. He asked how your wife was. ${p.children.some((id) => { const k = w.people[id]; return !!k && k.died === undefined && ageOf(w, k) >= 5 && ageOf(w, k) < 18; }) ? 'He asked where the children go to school. He asked what time they get out.' : 'He asked which side of the street you walk home on. He asked if it was well lit.'}`;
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
      return `${boss.first} ${boss.last}'s grandson is being christened at ${parish(c.w, p)} on Sunday. ${up.first} passed it down at the club. Everybody will be there, in the good suit, with an envelope. The old man will notice who isn't. He will notice who gave what. He will not say a word about either, and by Tuesday every wife in the parish will have the numbers.`;
    },
    options: (c) => {
      const p = me(c), a = asked(c.w, p, 60), b = asked(c.w, p, 200), d = asked(c.w, p, 600);
      return [
        off('modest', `"A small envelope. Nothing that embarrasses anybody."`, `${money(a)}. Correct, and forgotten by Monday.`, short(p, a)),
        off('fine', `"A proper gift. A silver cup, with the date, engraved."`, `${money(b)}. The kind of gift that is put on the sideboard where visitors see it.`, short(p, b)),
        off('lavish', `"Something they'll talk about at the wake."`, `${money(d)}. It will be remembered, and by the men who gave less.`, short(p, d)),
        opt('skip', '"I can\'t be there. Something came up."', 'The old man does not say a word. That is the worst part.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo), boss = per(c, x.boss);
      if (!up || !boss) return;
      if (k === 'skip') { slight(w, boss, p, 'skipped_christening', 8); slight(w, up, p, 'skipped_christening', 6); return `The church was full. Your empty place was noticed by a man who does not look like he notices things. Nobody mentioned it at the table on Sunday, and you were not asked to pass the bread. You were not asked to pass anything.`; }
      const n = asked(w, p, { modest: 60, fine: 200, lavish: 600 }[k] ?? 60);
      pay(p, n);
      esteem(w, boss, p, 'christening_gift', k === 'lavish' ? 10 : k === 'fine' ? 6 : 3);
      standing(p, k === 'lavish' ? 3 : k === 'fine' ? 1 : 0);
      if (k === 'lavish') { rep(p, 'generosity', 2); if (up.id !== boss.id && rng.chance(0.35)) { slight(w, up, p, 'outshone', 5); return `${boss.first} held the baby up to the light and said the name of the family, and then looked down the church until he found you. ${up.first}, two pews ahead, never turned around. His neck went red above the collar. He hasn't mentioned it. It will be a long winter, and a cold one.`; } }
      return k === 'lavish' ? `The baby was baptised in front of the biggest cup in the church, and the priest had to move the candles. ${boss.first} put his hand on your shoulder on the steps and kept it there a second longer than he needed to, and every man within thirty feet saw the second.` : k === 'fine' ? `The cup went on the sideboard, between the Madonna and the photograph of the old country, where every visitor will see it for the next forty years, and some will pick it up to look at the price on the bottom.` : `The envelope went into a bowl with thirty others, between a lace handkerchief and a tin of anchovies. Nobody could tell which was yours. That was the idea. That was also the trouble.`;
    },
  },

  // ------------------------------------------------------------- the lawyers
  {
    key: 'legal_fund', where: 'table', stamp: 'FROM ABOVE', art: 'court', every: 26, weight: demand(2.4),
    cast: (c, p) => {
      const a = asker(c, p);
      if (!a) return;
      return { capo: a.up.id, boss: a.boss.id, routed: a.routed, amount: price(c.w, 90 + Math.round(p.standing * 2)), v: variant(c, 2) };
    },
    title: () => 'The lawyers',
    text: (c, x) => {
      const up = per(c, x.capo)!, boss = per(c, x.boss)!;
      return `The lawyers have sent the bill for the season. These are the same lawyers who stand up for every one of the men when a case comes round, and who also bill for the pencil. ${up.first} ${up.last} has the list. ${Number(x.routed) ? `It is ${boss.first}'s list, copied out by hand.` : ''} Each man's share is ${money(Number(x.amount))}. "It ain't a tax," ${up.first} says. "It's what you pay so that, the day they got you in a courtroom, there's somebody standing next to you in a nice suit."`;
    },
    options: (c, x) => {
      const n = Number(x.amount), p = me(c), d = n * 2;
      return [
        off('chip', '"Put me down for my share. Spell it right."', `${money(n)}. Everybody is giving it. Nobody remembers who gave it.`, short(p, n)),
        off('double', `"Double. Put me down for double. In ink."`, `${money(d)}. The men who are in trouble one day will remember who was generous.`, short(p, d)),
        opt('plead', '"I\'m short. Half now, the rest after the holidays."', 'Understood. Not forgotten.'),
        opt('refuse', '"Me? I never needed a lawyer in my life."', 'You will. Everybody does. He will remember you said that.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), up = per(c, x.capo), boss = per(c, x.boss), n = Number(x.amount);
      if (!up || !boss) return;
      if (k === 'chip') { pay(p, n); esteem(w, up, p, 'lawyers_fund', 4); return `${up.first} ticked your name without looking up. That small scratch of the pencil is the sound of a man being counted, and counted in.`; }
      if (k === 'double') { pay(p, n * 2); esteem(w, up, p, 'lawyers_fund', 7); esteem(w, boss, p, 'lawyers_fund', 5); rep(p, 'generosity', 2); standing(p, 1); return `"The old man's gonna hear about this," ${up.first} said, and made sure of it, at the right table, in front of the right people, with his mouth full.`; }
      if (k === 'plead') { pay(p, Math.round(n / 20) * 10); slight(w, up, p, 'came_up_short', 4); return `${up.first} wrote your name in a different place on the list. Down at the bottom, where the men who pay later are kept, next to the man who owes for a funeral.`; }
      slight(w, up, p, 'refused_favour', 12); rep(p, 'honour', -1);
      return `${up.first} put away the list without a word. A man in the outfit who says he never needed a lawyer has just told the room what he thinks the rest of them need one for. Somebody coughed. Somebody else crossed himself.`;
    },
  },

  // ------------------------------------------------------------- drive the old man
  {
    key: 'drive_the_old_man', men: ['other'], where: 'table', stamp: 'FROM ABOVE', art: 'car', every: 28, weight: demand(1.6),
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
      return `${up.first} ${up.last} says ${boss.first} ${boss.last}'s own driver has a cold, and that the old man asked for you. By name. "Be at the door at eight. Polish the shoes. Don't talk unless he does." You drive him across the river and back, and he says nothing the whole way but hums something from the old country. Then at the second red light on the way home, without turning his head, he asks what the men are saying about ${other.first} ${other.last}.`;
    },
    options: (c, x) => {
      const other = per(c, x.other)!;
      return [
        opt('tell', `"They say ${other.first} ain't what ${he(other)} was."`, 'The truth, or what you take for it. The old man will remember that you told him.'),
        opt('shade', `"They respect ${other.first}. Nobody says a word. Not a word."`, 'Safe. He knows you are shading it, and you know he knows.'),
        opt('nothing', '"I don\'t listen to talk, sir. I drive."', 'Discretion. He may like it, or he may think you are hiding something.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), boss = per(c, x.boss), other = per(c, x.other);
      if (!boss || !other) return;
      if (k === 'tell') {
        esteem(w, boss, p, 'told_the_boss', 8); standing(p, 1);
        if (rng.chance(0.35)) { wound(w, other, p, 'talked', 10); return `${boss.first} said "I thought so," and nothing else for the rest of the drive. Inside the month ${other.first} lost the best of his work, and knew, the way a man knows the weather in his knee, whose voice it had been.`; }
        return `${boss.first} said "I thought so," and nothing else for the rest of the drive. Whatever was done about it was done a long way from you, over a plate of something, and your name never came up. You checked.`;
      }
      if (k === 'shade') { if (rng.chance(0.5)) { esteem(w, boss, p, 'drove_the_boss', 3); return `He laughed once, through his nose, and said it was good to hear it. He did not believe a word, and he respected you for knowing that he didn't, and he gave you a peppermint from his pocket, which was probably the nicest thing he had done all week.`; } slight(w, boss, p, 'waited', 3); return `He said "Good" and looked out the window. When you pulled up he thanked the car. He did not thank you. You have been thinking about it since.`; }
      esteem(w, boss, p, 'drove_the_boss', 6); rep(p, 'honour', 1);
      return `"No," he said. "You don't." He was quiet for two more blocks. Then he said a man who keeps his ears shut is a man you can tell things to, and the next time you were at the table he sat you where he could see you, on his left, by the bread.`;
    },
  },
]);
for (const o of ORDERS) o.lane = 'orders';
