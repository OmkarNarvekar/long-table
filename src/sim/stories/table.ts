// At the table: the outfit as a family of its own, with its own feasts and grudges, its own weddings and wakes.
import { jail } from '../prison';
import { addSecret, mentor, reconcile } from '../acts';
import { addHeat } from '../law';
import { He, he, him, his, His, nm } from '../text';
import type { Person } from '../types';
import { feel, isJailed, P, remember, type Ctx } from '../world';
import {
  above, ageOf, asked, bond, bossOf, capoOf, crew, dread, esteem, inLife, isAlive, made, mark, marked, me, money, note, off, opt, outfitOf, owes, pay, per,
  pickFrom, price, rep, short, slight, spouseOf, standing, stories, variant, vary, wound, year, type Story,
} from './kit';
import { drink, game } from './flavor';

const outfitName = (c: Ctx, p: Person) => outfitOf(c.w, p)?.name ?? 'the outfit';
const rivals = (c: Ctx, p: Person, test: (q: Person) => boolean = () => true) => {
  const out: Person[] = [];
  for (const id of c.w.idx?.alive ?? []) { const q = c.w.people[id]; if (q.outfitId !== null && q.outfitId !== p.outfitId && q.rank !== 'none' && !isJailed(c.w, q) && test(q)) out.push(q); if (out.length > 40) break; }
  return out;
};

export const TABLE: Story[] = stories([
  // ------------------------------------------------------------- the fall
  {
    key: 'take_fall', men: ['capo'], where: 'table', stamp: 'A REQUEST', art: 'court', every: 96, weight: (c, p) => (inLife(p) && !made(p) || p.rank === 'soldier' ? 1.2 : 0),
    cast: (c, p) => {
      const up = above(c.w, p);
      if (!up || !inLife(p)) return;
      return { capo: up.id, years: c.rng.int(2, 4), cost: price(c.w, 3000), v: variant(c, 2) };
    },
    title: () => 'Somebody has to go',
    text: (c, x) => {
      const up = per(c, x.capo)!;
      return vary(x, [
        `${up.first} ${up.last} took you for a drive along the river and talked about his tomatoes for twenty minutes. Then he said it. There's a case: a truck, a warehouse, a watchman who saw a face. The face belongs to somebody too important to go away, and it so happens it looks enough like yours that you could stand up in court and say yes. ${x.years} years, ${up.first} says, maybe less, with good behaviour. The family would be looked after. You'd come home to something. He patted your knee at the word something.`,
        `The lawyer was already at the club when you got there, which is never good. Nobody offers a lawyer a sandwich unless it's bad. ${up.first} ${up.last} explained it while the lawyer nodded: the District Attorney needs somebody for the thing on the docks, and he doesn't much care who, so long as it's somebody. If it isn't somebody, it'll be ${up.first}. ${x.years} years. You'd be remembered. ${up.first} put a hand on your shoulder when he said remembered, and left it there a little long.`,
      ]);
    },
    options: (c, x) => [
      opt('take', '"All right. I\'ll go."', `${x.years} years inside. When you come out, you will have a name, and the family will owe you.`),
      opt('price', '"I\'ll go. While I\'m inside my family gets an envelope every week, and when I come out, I\'m made. Say it back to me."', 'The same years, and a bargain, said out loud. Some men respect that. Some men remember it.'),
      opt('no', '"I can\'t. I got kids."', 'Everyone has children. You will be passed over for a long time.'),
    ],
    auto: () => 'no',
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), up = per(c, x.capo);
      if (!up || !isAlive(up)) return `By the time you had an answer, the man who asked wasn't in any position to need one.`;
      const years = Number(x.years);
      if (k === 'no') { wound(w, up, p, 'let_me_fall', 16); standing(p, -6); return `${up.first} nodded slow and said he understood, which is the worst thing a man like ${up.first} can say. Somebody else went: a quiet soldier named for his uncle, with four kids and a bad back. You'll see the kids at Mass for ${years} years, in clothes that don't fit, and they'll look at you.`; }
      owes(w, up, p, 'took_the_fall', 30);
      const b = bossOf(w, p);
      if (b && b.id !== up.id) owes(w, b, p, 'took_the_fall', 16);
      standing(p, 12); rep(p, 'honour', 6);
      if (k === 'price') { if (rng.chance(0.6)) { esteem(w, up, p, 'stood_up', 6); p.noMakeUntil = undefined; } else slight(w, up, p, 'greedy', 8); }
      jail(c, p, years, 'a warehouse on the docks');
      note(c, p, `${nm(p)} stood up in court for a warehouse job ${his(p)} people needed somebody to stand up for, and took ${years} years without a word.`, [up.id], 2, true);
      return `You stood up in court in your good suit and said yes to every question, and the watchman pointed at you and was sure, God bless his eyes. The judge gave you ${years} years. ${up.first} was in the back row with a rosary he'd never owned before. He didn't look away once, which is the most a man in his position can do.${spouseOf(w, p) ? ` An envelope came to ${spouseOf(w, p)!.first} the first Friday, and the next.` : ''}`;
    },
  },

  // ------------------------------------------------------------- the boss's day
  {
    key: 'tribute', men: ['boss'], where: 'table', stamp: 'THE TABLE', art: 'envelope', every: 24, weight: (c, p) => (bossOf(c.w, p) ? 2 : 0),
    cast: (c, p) => { const b = bossOf(c.w, p); if (!b) return; return { boss: b.id, occ: c.rng.pick(['birthday', 'daughter', 'anniversary']), cost: asked(c.w, p, 250) }; },
    title: (c, x) => `${per(c, x.boss)!.first} ${per(c, x.boss)!.last}'s ${String(x.occ) === 'daughter' ? 'daughter is married' : String(x.occ) === 'birthday' ? 'birthday' : 'anniversary'}`,
    text: (c, x) => {
      const b = per(c, x.boss)!;
      const occ = String(x.occ);
      const what = occ === 'daughter' ? `${b.first} ${b.last}'s daughter is being married on Saturday at the cathedral, and the reception is at a hotel on Fifth Parade with an orchestra and an ice swan that cost more than your car.` : occ === 'birthday' ? `${b.first} ${b.last} is sixty, or says he is, and the party is in the back room of a restaurant that closes to the public for the night. There will be veal. There will be a speech. There will be a second speech by a man who wasn't asked.` : `${b.first} ${b.last} has been married thirty years, which in this life is a miracle on the order of the loaves and fishes, and the party is at ${his(b)} house, with the whole outfit and their wives, and a cake the size of a hubcap.`;
      return `${what} Everybody from ${outfitName(c, me(c))} will be there with an envelope. Nobody opens an envelope in front of anybody. Somebody opens them afterwards, in a back room, and writes the amounts in a book, and the book is read very carefully.`;
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      return [
        off('big', '"Something people will talk about. Something with ribbon."', `${money(cost * 4)}. More than men of your rank give.`, short(p, cost * 4)),
        off('right', '"The right amount. Not a dollar more, not a dollar less."', `${money(cost)}. Correct.`, short(p, cost)),
        opt('gift', '"Not money. Something personal, from the heart."', 'A risk: a gift is remembered either far better or far worse than money.'),
      ];
    },
    auto: (c, x) => (me(c).wealth > Number(x.cost) * 10 ? 'big' : 'right'),
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), b = per(c, x.boss), cost = Number(x.cost);
      if (!b || !isAlive(b)) return;
      if (k === 'big') { pay(p, cost * 4); standing(p, 3); esteem(w, b, p, 'generous', 6); const peers = crew(w, p, (q) => q.rank === p.rank); for (const q of peers.slice(0, 3)) slight(w, q, p, 'jumped_the_line', 3); return `On Monday ${b.first} stopped beside your chair at the club and put a hand on the back of it, and walked on, whistling. That was the whole thank-you. A few men of your rank noticed the hand. One of them has been eating his cigar since.`; }
      if (k === 'right') { pay(p, cost); return `You gave the right amount, in a plain envelope, and danced with ${b.first}'s wife, who dances well and talks the whole time about her grandchildren and her feet. Nobody noticed you at all, which is the purpose of the right amount.`; }
      if (rng.chance(0.5 + p.skills.cunning / 60)) { esteem(w, b, p, 'generous', 10); standing(p, 2); return `You gave ${b.first} a ${rng.pick(['bottle from the year he was born', 'framed photograph of the street he grew up on, before it was torn down', 'box of cigars from a shop in Havana that does not sell to anybody'])}. He looked at it a long time, and then at you, and then he blew his nose. It's on the shelf in his office now, where every man who comes to see him can see it.`; }
      slight(w, b, p, 'cheap', 6); standing(p, -2);
      return `You gave ${b.first} a ${rng.pick(['silver cigarette case', 'painting of the harbour', 'set of crystal glasses'])}. He thanked you warmly, with both hands. You heard later, from a man who was there when the gifts were opened, what he said about it. It wasn't warm. It involved a pawnshop.`;
    },
  },

  // ------------------------------------------------------------- a partner who skims
  {
    key: 'partner_skims', men: ['mate'], where: 'table', stamp: 'THE ENVELOPES', art: 'envelope', every: 48, weight: (c, p) => (inLife(p) && crew(c.w, p).length ? 1.6 : 0),
    cast: (c, p) => {
      const q = pickFrom(c, crew(c.w, p, (z) => z.rank === 'associate' || z.rank === 'soldier'));
      if (!q) return;
      return { mate: q.id, cost: price(c.w, c.rng.int(4, 12) * 100) };
    },
    title: (c, x) => `${per(c, x.mate)!.first} is skimming`,
    text: (c, x) => {
      const q = per(c, x.mate)!;
      return `You and ${q.first} ${q.last} split the collections on two streets, and for three months the second street has come in light. You counted it yourself last week, before ${he(q)} did, and then watched ${him(q)} count it, with a wet thumb, sweating. About ${money(Number(x.cost))} so far, a bit at a time, the way men do when they mean to pay it back and never do. Nobody else knows. Yet.`;
    },
    options: (c) => {
      const up = above(c.w, me(c));
      return [
        opt('quiet', '"Take him aside. He pays it back, and now he owes me. For life."', 'He keeps his life. You keep him.'),
        opt('share', '"Half for me, and we both keep counting wrong. Smile."', 'More money. A secret you share with a thief.'),
        ...(up ? [opt('report', `"Tell ${up.first}. It is the rule."`, 'What happens to him then is not up to you.')] : []),
        opt('nothing', '"Say nothing. I\'ll count it myself from now on."', 'The skimming stops or it does not. Either way, he does not know you know.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), q = per(c, x.mate), cost = Number(x.cost);
      if (!q || !isAlive(q)) return;
      if (k === 'quiet') { owes(w, q, p, 'kept_secret', 22); dread(w, q, p, 'kept_secret', 6); p.wealth += cost / 2; return `You took ${q.first} for coffee and told ${him(q)} the number to the dollar. ${He(q)} went white and then red and then paid half that night, out of a coffee can, and the rest by Christmas. ${He(q)} is the most reliable man you've got now. ${He(q)} is also afraid of you, and has taken up the rosary, and neither of those hurts.`; }
      if (k === 'share') { p.wealth += cost / 2; addSecret(w, p, { kind: 'skim', severity: 2, about: q.id }); addSecret(w, q, { kind: 'skim', severity: 2, about: p.id }); bond(w, q, p, 'kept_secret', 10); return `${q.first} understood immediately, which tells you how many times ${he(q)} has had this conversation before. The second street comes in lighter now, and your half comes to you in a folded newspaper on Tuesdays, like a racing form. Two men know. That's one more than is safe.`; }
      if (k === 'report') {
        const up = above(w, p);
        standing(p, 3); if (up) esteem(w, up, p, 'warned_boss', 10);
        if (rng.chance(0.35)) { wound(w, q, p, 'sold_out', 25); q.standing = Math.max(0, q.standing - 20); return `${q.first} was taken for a drive by two men from another crew. ${He(q)} came back, which not everybody does, minus two fingers and the second street. ${He(q)} hasn't spoken to you since, except once, at a wedding, to say good evening, very slowly, with the hand in his pocket.`; }
        wound(w, q, p, 'sold_out', 18); q.standing = Math.max(0, q.standing - 12);
        return `${q.first} paid it back with interest, in front of the capo, with his hat in his hand, and got moved to a crew in another borough. ${He(q)} knows who told. Men like that wait a long time, and they send a nice card first.`;
      }
      if (rng.chance(0.5)) return `The second street came in right the following week, and every week after. Maybe ${q.first} noticed you counting. Maybe ${he(q)} just lost ${his(q)} nerve. You'll never know which, and you'll never trust ${him(q)} with a sandwich again.`;
      p.wealth -= Math.min(p.wealth, cost / 4);
      return `The second street kept coming in light. You made it up from your own pocket for a while, so the envelope upstairs would come out right, and then you couldn't anymore, and now you have a problem bigger than the one you started with, and it's yours.`;
    },
  },

  // ------------------------------------------------------------- vouching
  {
    key: 'vouch', men: ['boy'], where: 'table', stamp: 'A REQUEST', art: 'table', every: 36, weight: (c, p) => (made(p) ? 1.8 : 0),
    cast: (c, p) => {
      const q = pickFrom(c, crew(c.w, p, (z) => z.rank === 'associate' && ageOf(c.w, z) >= 19 && ageOf(c.w, z) <= 35));
      if (!q) return;
      return { boy: q.id, bad: c.rng.chance(0.25) ? 1 : 0 };
    },
    title: (c, x) => `${per(c, x.boy)!.first} wants you to vouch`,
    text: (c, x) => {
      const q = per(c, x.boy)!;
      return `${q.first} ${q.last} has been around ${Math.max(2, Math.floor((c.w.day - (q.born + 18 * 365)) / 365 / 3))} years: reliable, quiet, never asks questions, shows up early and eats whatever's put in front of him. When the books open, a man needs somebody made to stand up and say: I know him, I answer for him. ${q.first} has asked you. It's an honour. It's also a debt. If he ever goes bad, it goes on your account, and your account is you.`;
    },
    options: () => [opt('yes', '"I\'ll stand up for you. Don\'t make me sorry."', 'He will be yours, in a way. So will his mistakes.'), opt('look', '"Let me watch you a while longer, kid."', 'Prudent. He will hear it as a no.'), opt('no', '"Ask somebody else. I got my own troubles."', 'He will.')],
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), q = per(c, x.boy);
      if (!q || !isAlive(q)) return;
      if (k === 'yes') {
        bond(w, q, p, 'vouched', 20); owes(w, q, p, 'vouched', 12); standing(p, 1);
        if (Number(x.bad)) { addSecret(w, q, { kind: 'informant', severity: 3 }); addHeat(p, 4); return `You told the capo you'd answer for ${q.first}. ${q.first} shook your hand in both of his, grinning like a puppy. What you don't know, and won't for some time, is that he's been meeting a man in a parked car on the far side of the river every second Thursday since the spring, and the man brings doughnuts.`; }
        return `You told the capo you'd answer for ${q.first}. When the books open, his name will be on the list with yours beside it. He shook your hand in both of his, and he hasn't stopped trying to deserve it. He shines your car. You never asked him to shine your car.`;
      }
      if (k === 'look') { slight(w, q, p, 'kept_waiting', 8); return `${q.first} said he understood, and went back to work, and worked harder, and that's what a man does when he's been told no and means to make it expensive. In a year you'll know more about him. So will he about you.`; }
      slight(w, q, p, 'kept_waiting', 14);
      return `${q.first} asked somebody else, from the other side of the outfit, who said yes before the question was done. ${q.first} will be grateful for that the rest of his life. He remembers who said no, too, and what you were wearing.`;
    },
  },

  // ------------------------------------------------------------- a drink from the other side
  {
    key: 'rival_drink', men: ['rival'], needs: ['a boss over him'], where: 'table', stamp: 'A QUIET WORD', art: 'bar', every: 48, weight: (c, p) => (inLife(p) ? 1.4 : 0),
    cast: (c, p) => {
      const r = pickFrom(c, rivals(c, p, (q) => ['soldier', 'capo'].includes(q.rank)));
      if (!r) return;
      return { rival: r.id, cost: price(c.w, 2000) };
    },
    title: (c, x) => `A drink with ${per(c, x.rival)!.first} ${per(c, x.rival)!.last}`,
    text: (c, x) => {
      const r = per(c, x.rival)!, o = outfitOf(c.w, r);
      return `${r.first} ${r.last}${o ? ` of ${o.name}` : ''} sat down at your table at a bar that belongs to nobody, bought a round, and talked about the fights for ten minutes like you were cousins. Then, to his glass: his people have been watching you. They think you're not appreciated where you are. A man like you, with them, would be a capo in a year. There'd be ${money(Number(x.cost))} on the table the day you walked in. He's not asking for an answer tonight. He finishes his drink and tips the barman too much.`;
    },
    options: (c) => {
      const b = bossOf(c.w, me(c));
      return [
        opt('listen', '"Go on. I\'m listening."', 'Nothing is agreed. But you heard him out, and that will be known to somebody.'),
        ...(b ? [opt('report', `"I\'m going to tell ${b.first} about this conversation. All of it."`, 'Loyal. He may wonder why they thought to ask you.')] : []),
        opt('drink', '(Throw the drink in his face.)', 'Everybody in the bar will see it. So will his people.'),
        opt('laugh', '"Thanks for the drink. My mother raised me to say thanks."', 'Polite. Nothing said.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), r = per(c, x.rival);
      if (!r || !isAlive(r)) return;
      if (k === 'listen') { bond(w, r, p, 'did_business', 6); if (rng.chance(0.3)) { const b = bossOf(w, p); if (b) slight(w, b, p, 'seen_with_rivals', 10); return `You listened, and said nothing, and paid for the next round. A week later your boss asked you, very casual, at the club, with a toothpick, whether you'd been drinking anywhere interesting lately. Somebody saw. Somebody always saw.`; } return `You listened. He laid it out: the money, the rank, the borough. You said you'd think about it, and you're thinking about it, which is exactly what he wanted.`; }
      if (k === 'report') { const b = bossOf(w, p); standing(p, 3); if (b) esteem(w, b, p, 'warned_boss', 10); return `${b ? b.first : 'The boss'} listened, and thanked you, and asked who else was at the bar, and what they were drinking. A month later ${r.first} ${r.last}'s people lost a card game they'd been running for years. Nobody told you how. You didn't ask.`; }
      if (k === 'drink') { remember(w, r.id, p.id, { kind: 'humiliation', act: 'slapped_public', w: 16, witnesses: 9 }); rep(p, 'menace', 2); standing(p, 2); return `The whole bar went quiet. A man at the end dropped a glass. ${r.first} wiped his face with his handkerchief, folded it, and put it back in his pocket, and said, pleasant as a priest, "That was a mistake," and left. Your boss heard about it before you got back to the club, and laughed so hard he had to sit down.`; }
      return `${r.first} nodded and said the offer would stand. Offers like that don't stand. You both knew it. You finished your drink and he finished his, and the piano man played something from the old days, badly.`;
    },
  },

  // ------------------------------------------------------------- the gold watch
  {
    key: 'gold_watch', men: ['boss', 'capo'], where: 'table', stamp: 'THE TABLE', art: 'table', every: 60, weight: (c, p) => (bossOf(c.w, p) && capoOf(c.w, p) && p.standing >= 20 ? 1.4 : 0),
    cast: (c, p) => { const b = bossOf(c.w, p), k = capoOf(c.w, p); if (!b || !k || b.id === k.id) return; return { boss: b.id, capo: k.id }; },
    title: () => 'A gift from the head of the table',
    text: (c, x) => {
      const b = per(c, x.boss)!, k = per(c, x.capo)!;
      return `At the Sunday table, in front of everybody, with the gravy still going round, ${b.first} ${b.last} took a gold watch out of his waistcoat and handed it to you, for the thing last month, the one that went well. The whole table applauded. ${k.first} ${k.last}, your capo, who planned the thing last month, applauded too. He applauded the longest. His smile had a lot of teeth in it.`;
    },
    options: (c, x) => {
      const k = per(c, x.capo)!;
      return [opt('share', `"It was ${k.first}\'s plan. I just carried the bag."`, 'Humble. Your capo will love you. The boss may wonder why you contradicted him.'), opt('take', '"Thank you. I won\'t forget this."', 'You keep the watch and the credit. Your capo keeps his thoughts.'), opt('father', '"I\'ll give it to my father. It was his kind of work before it was mine."', 'A graceful answer. Old men at the table will like it.')];
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), b = per(c, x.boss), cp = per(c, x.capo);
      if (!b || !cp) return;
      if (k === 'share') { bond(w, cp, p, 'spoke_for', 14); if (feel(w, b.id, p.id).respect < 20) slight(w, b, p, 'overruled', 4); return `${cp.first} looked at you across the table the way a man looks at somebody who's done him a favour he didn't expect and can't repay. ${b.first} smiled and said a man who knows who to thank will go far. You still have the watch. It loses a minute a day. You've decided that's a joke.`; }
      if (k === 'take') { standing(p, 3); slight(w, cp, p, 'jumped_the_line', 12); return `You wear it on Sundays. ${cp.first} has started giving you the jobs nobody wants, on the nights nobody wants them, and every time he sees you he says what a beautiful watch it is. He says it like a man pricing a coffin.`; }
      esteem(w, b, p, 'humble', 6); bond(w, cp, p, 'humble', 6); rep(p, 'honour', 2);
      const f = P(w, p.father);
      return f && isAlive(f) ? `Your father wore the watch to Mass for the rest of his life, and showed it to anybody who stood still long enough, and never once said what it was for. When he died it came back to you in a handkerchief, still ticking, and you'll give it to your boy.` : `Your father's been dead for years. You put the watch on his stone and left it there, and by morning it was gone, the way things go in a cemetery. The old men at the table loved that story. They've told it so often there's a priest in it now.`;
    },
  },

  // ------------------------------------------------------------- an errand out of town
  {
    key: 'out_of_town', men: ['boss'], where: 'table', stamp: 'AN ERRAND', art: 'car', every: 60, weight: (c, p) => (bossOf(c.w, p) && p.standing >= 15 ? 1.3 : 0),
    cast: (c, p) => {
      const y = year(c.w);
      const place = y < 1959 && y >= 1946 ? 'Havana' : y < 1945 ? c.rng.pick(['Chicago', 'Hot Springs', 'Saratoga']) : y < 1980 ? c.rng.pick(['Las Vegas', 'Miami', 'Chicago']) : c.rng.pick(['Atlantic City', 'Miami', 'Montreal']);
      const b = bossOf(c.w, p);
      if (!b) return;
      return { boss: b.id, place, cost: price(c.w, 1500) };
    },
    title: (c, x) => `To ${String(x.place)}`,
    text: (c, x) => {
      const b = per(c, x.boss)!;
      return `${b.first} ${b.last} wants somebody to go to ${String(x.place)} and sit at a table with some people from other cities, and listen, and say very little, and come back and tell him everything. Somebody whose face nobody down there knows. Somebody who can sit at a table and not fidget with the sugar. He's asked you. The hotel room is paid for. Everything else is up to you, including the tie.`;
    },
    options: (c, x) => [
      opt('listen', '"I\'ll go, keep my mouth shut, and come back."', 'Exactly what you were asked. Your boss will learn what you learn.'),
      off('impress', '"I\'ll go. And I\'ll make friends. Everybody likes me."', `${money(Number(x.cost))} spent where it shows. Men from other cities will know your name.`, short(me(c), Number(x.cost))),
      opt('send', '"Send somebody else. I\'m needed here."', 'You stay home. Somebody else sits at the table, and is remembered.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), b = per(c, x.boss), place = String(x.place);
      if (!b || !isAlive(b)) return;
      if (k === 'send') { slight(w, b, p, 'waited', 6); return `${b.first} sent a man from the other side of the outfit, who came back from ${place} with a tan and a story about a man from Detroit that he tells at the club every Friday. Your boss laughs every time, and looks at you while he does.`; }
      if (k === 'listen') { standing(p, 3); esteem(w, b, p, 'trusted_with', 6); return `You sat at a table in ${place} for three days with men from five cities and said nearly nothing. On the train home you wrote it all down from memory on hotel paper and gave it to ${b.first}, who read it twice, burned it in the ashtray, and looked at you like he was seeing you for the first time.`; }
      pay(p, Number(x.cost)); standing(p, 5);
      if (rng.chance(0.7)) { esteem(w, b, p, 'trusted_with', 10); rep(p, 'cunning', 2); return `You picked up every check in ${place} for three days. By the second night the man from Chicago was calling you by your first name, and on the last day he said if you ever needed anything in his city, you only had to ask. ${b.first} said, when you told him, "Good." From ${b.first}, that's a speech.`; }
      slight(w, b, p, 'careless', 6); addHeat(p, 4);
      return `You spent like a capo in ${place} and somebody noticed, and the somebody was a man from the Justice Department with a camera, in the lobby, behind a newspaper with two holes in it. There's a photograph of you now, in a file, with men from five cities. ${b.first} has seen it. He didn't say a word. He just asked if you liked the weather down there.`;
    },
  },

  // ------------------------------------------------------------- the old soldier
  {
    key: 'old_soldier', men: ['old', 'capo'], where: 'table', stamp: 'THE OLD DAYS', art: 'table', every: 60, weight: (c, p) => (inLife(p) ? 1.2 : 0),
    cast: (c, p) => {
      const o = pickFrom(c, crew(c.w, p, (q) => ageOf(c.w, q) >= 68));
      if (!o) return;
      const k = pickFrom(c, crew(c.w, p, (q) => ['capo', 'underboss', 'consigliere'].includes(q.rank) && q.id !== o.id));
      return { old: o.id, capo: k?.id ?? '' };
    },
    title: (c, x) => `${per(c, x.old)!.first} remembers`,
    text: (c, x) => {
      const o = per(c, x.old)!, k = per(c, x.capo);
      return `${o.first} ${o.last} is ${Math.floor(ageOf(c.w, o))} and dying, slowly and with a lot of complaint, in a room above a bakery that makes the stairs smell of anisette. You've been visiting Thursdays with ${drink(o.heritage)} and the racing pages. This Thursday he grabbed your wrist and told you a story from before you were born, about a night on the river${k ? ` and what ${k.first} ${k.last} did on it, and to whom, and why nobody ever said` : ' and the men who were there, and what they did'}. He made you promise not to tell anybody till he was dead. He didn't say a word about after.`;
    },
    options: (c, x) => {
      const k = per(c, x.capo);
      return [opt('keep', '"I\'ll keep it. It dies with me."', 'A secret is money in the mattress. You need not spend it.'), ...(k ? [opt('use', `"Let ${k.first} know, nice and quiet, that I know."`, 'Leverage over a man above you. Dangerous to have. More dangerous to use.')] : []), opt('forget', '"Let it die with the old man. Let them all rest."', 'You let it go. The old man will be pleased.')];
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), o = per(c, x.old), cp = per(c, x.capo);
      if (o && isAlive(o)) bond(w, o, p, 'kept_in_touch', 12);
      if (k === 'use' && cp && isAlive(cp)) { dread(w, cp, p, 'knows_past', 14); standing(p, 3); return `You said three words to ${cp.first} at the bar, the name of the boat and the date. ${He(cp)} didn't look at you. ${He(cp)} finished ${his(cp)} drink and ordered another and paid for yours. Since then ${he(cp)}'s been very generous to you at the table, and very careful, and you've taken to sitting with your back to the wall.`; }
      if (k === 'keep' && cp) { remember(w, p.id, cp.id, { kind: 'dread', act: 'his_past', w: 6 }); return `You kept it. It sits in you like a stone in a shoe. Every time you see ${cp.first} at the table you think about the river and the boat, and you smile, and ${he(cp)} smiles back, and you both pass the bread.`; }
      return `The old man died in the spring. At the funeral you were the only one who knew all of it, and then you decided you didn't, and you watched them lower the box, and ate two plates of the baked ziti after, and felt lighter than you had in years.`;
    },
  },

  // ------------------------------------------------------------- the wedding table
  {
    key: 'wedding_table', men: ['man'], where: 'table', stamp: 'A WEDDING', art: 'table', every: 36, weight: (c, p) => (inLife(p) ? 1.5 : 0),
    cast: (c, p) => {
      const h = pickFrom(c, crew(c.w, p, (q) => q.rank !== 'associate' && q.standing >= p.standing));
      if (!h) return;
      return { man: h.id, n: c.rng.int(17, 24) };
    },
    title: (c, x) => `At ${per(c, x.man)!.first} ${per(c, x.man)!.last}'s daughter's wedding`,
    text: (c, x) => {
      const h = per(c, x.man)!;
      return `${h.first} ${h.last}'s daughter was married this afternoon, and the reception is in a hall with chandeliers and two bands that hate each other. You and ${spouseOf(c.w, me(c))?.first ?? 'your sister'} have been put at table ${x.n}, beside the kitchen door, with a dentist and a cousin from Baltimore. Every man from the outfit can see where you're sitting. They're looking now. Somebody has pointed.`;
    },
    options: (c, x) => [opt('grace', '"Beautiful table. You can see the band from here, you can hear the plates."', 'Grace. Nobody will mention it, but they will notice that you did not.'), opt('leave', '(Kiss the bride, leave the envelope, and go home early.)', 'A message, delivered politely.'), opt('word', `"I\'m going to have a word with ${per(c, x.man)!.first}."`, 'At his daughter\'s wedding. He will apologise. He will not forget.')],
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), h = per(c, x.man);
      if (!h) return;
      if (k === 'grace') { rep(p, 'honour', 2); esteem(w, h, p, 'humble', 6); return `You danced with the dentist's wife, and with the bride, and with the cousin from Baltimore, who turned out to know everything about horses and nothing else. At the end of the night ${h.first} came over to your table himself and said there'd been a mix-up with the cards. There hadn't. It was a lovely table. Every man there knows what it cost him.`; }
      if (k === 'leave') { slight(w, h, p, 'left_early', 8); return `You kissed the bride, left the envelope, shook ${h.first}'s hand, and were in the car before the cake. It was noticed. The next wedding in the outfit, your card will be at a better table, and the man who seated you here will be sitting at table ${x.n}, by the kitchen.`; }
      remember(w, h.id, p.id, { kind: 'humiliation', act: 'made_demands', w: 12 }); standing(p, 1); rep(p, 'menace', 1);
      return `You took ${h.first} aside by the coat check and said four sentences, quiet, with a hand on his lapel. By the soup a waiter had moved your place cards to table three, beside the priest. ${h.first} smiled at you all night. He'll smile at you for years. It's a very good smile. It never reaches his ears.`;
    },
  },

  // ------------------------------------------------------------- a quarrel in the crew
  {
    key: 'crew_quarrel', men: ['a', 'b'], where: 'table', stamp: 'A JUDGMENT', art: 'bar', every: 30, weight: (c, p) => (['capo', 'underboss', 'boss'].includes(p.rank) ? 2 : made(p) ? 0.8 : 0),
    cast: (c, p) => {
      const men = c.rng.shuffle(crew(c.w, p, (q) => q.rank === 'soldier' || q.rank === 'associate')).slice(0, 2);
      if (men.length < 2) return;
      return { a: men[0].id, b: men[1].id, over: c.rng.pick(['money', 'woman', 'insult', 'corner']) };
    },
    title: (c, x) => `${per(c, x.a)!.first} and ${per(c, x.b)!.first}`,
    text: (c, x) => {
      const a = per(c, x.a)!, b = per(c, x.b)!;
      const over = String(x.over);
      const what = over === 'money' ? `${a.first} says ${b.first} owes him for a load of cigarettes from the spring. ${b.first} says the load was short, three cartons short, and he paid for what came, and he's got the receipt, and the receipt's in his mother's house.` : over === 'woman' ? `It's about a woman. It's always about a woman, except when it's about money, and this time it's both, and she's married to neither of them.` : over === 'insult' ? `${b.first} said something about ${a.first}'s mother at a card game, as a joke. ${a.first} didn't take it as a joke. There were chairs. A chair is in the street.` : `They both want the same corner for the same game on the same nights, and neither will move his table, and neither will deal to the other.`;
      return `${a.first} ${a.last} and ${b.first} ${b.last} came to blows at the club on Saturday and had to be pulled apart by four men and a waiter. ${what} Each of them has come to you separately to explain why the other one is a liar and a pig. Each of them is waiting, with his hat on.`;
    },
    options: (c, x) => [opt('a', `"${per(c, x.a)!.first} is right. End of story."`, 'One satisfied man, one who is not.'), opt('b', `"${per(c, x.b)!.first} is right. End of story."`, 'One satisfied man, one who is not.'), opt('both', '"You two shake hands at the bar tonight, in front of everybody. Or you both answer to me, and I\'m not in a good mood."', 'Neither satisfied. Both obedient, probably.')],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), a = per(c, x.a), b = per(c, x.b);
      if (!a || !b || !isAlive(a) || !isAlive(b)) return;
      if (k === 'a' || k === 'b') { const win = k === 'a' ? a : b, lose = k === 'a' ? b : a; owes(w, win, p, 'ruled_for', 10); slight(w, lose, p, 'ruled_against', 10); return `${win.first} thanked you, and bought a round. ${lose.first} said, "If that's how it is," and went home, and for a month did exactly what he was told and not one thing more. You can feel it from across a room.`; }
      if (rng.chance(0.65 + p.standing / 200)) { reconcile(c, a, b, 'at the bar, in front of everybody'); esteem(w, a, p, 'listened', 4); esteem(w, b, p, 'listened', 4); return `They shook hands at the bar in front of everybody, both looking at you. Then, because they're both idiots, they got drunk together and sang "Danny Boy," badly, with their arms around each other. It's finished.`; }
      remember(w, a.id, b.id, { kind: 'wound', act: 'insulted', w: 10 }); remember(w, b.id, a.id, { kind: 'wound', act: 'insulted', w: 10 });
      return `They shook hands at the bar, because you were watching. On the way out ${a.first} said something under his breath, and ${b.first} heard it. It's not finished. It's just gone somewhere you can't see it, like a rat under a floor.`;
    },
  },

  // ------------------------------------------------------------- the boss's boy
  {
    key: 'boss_son', men: ['boss'], where: 'table', stamp: 'A REQUEST', art: 'car', every: 72, weight: (c, p) => { const b = bossOf(c.w, p); return b && b.children.some((id) => { const q = c.w.people[id]; return isAlive(q) && q.sex === 'm' && ageOf(c.w, q) >= 18 && ageOf(c.w, q) <= 30; }) ? 1.4 : 0; },
    cast: (c, p) => {
      const b = bossOf(c.w, p);
      const s = b ? pickFrom(c, b.children.map((id) => c.w.people[id]).filter((q) => isAlive(q) && q.sex === 'm' && ageOf(c.w, q) >= 18 && ageOf(c.w, q) <= 30 && !isJailed(c.w, q))) : undefined;
      if (!b || !s) return;
      return { boss: b.id, son: s.id };
    },
    title: (c, x) => `${per(c, x.boss)!.first}'s boy`,
    text: (c, x) => {
      const b = per(c, x.boss)!, s = per(c, x.son)!;
      return `${b.first} ${b.last} wants his son ${s.first} to learn the business properly, from the street up, and he's decided the street ${s.first} should learn it on is yours. ${s.first} is ${Math.floor(ageOf(c.w, s))}, drives a car you couldn't afford at his age, wears a camel coat indoors, and has opinions. ${b.first} said, "Treat him like anybody else." Nobody in history has ever meant that sentence.`;
    },
    options: (c, x) => [opt('hard', '"Like anybody else, then. He starts at the bottom, with a mop."', 'He learns. He may resent it. His father may not like the way he learns.'), opt('soft', `"${per(c, x.son)!.first} rides with me. Nothing dangerous. He can hold the coats."`, 'Safe for everybody. He learns nothing, and knows it.'), opt('teach', '"I\'ll teach him myself. Everything I know."', 'You take him under your wing. If he rises, he rises remembering you.')],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), b = per(c, x.boss), s = per(c, x.son);
      if (!b || !s || !isAlive(s)) return;
      if (k === 'hard') { if (rng.chance(0.6)) { esteem(w, s, p, 'stood_up', 12); esteem(w, b, p, 'stood_up', 8); s.skills.nerve = Math.min(20, s.skills.nerve + 2); return `You had ${s.first} collecting on the worst street you've got, in the rain, for three months. He complained the first month, stopped in the second, and in the third he came back with a cut on his cheek and the whole envelope, and a story about a dog. His father hasn't stopped talking about it. He tells it at dinner.`; } wound(w, s, p, 'shamed', 12); slight(w, b, p, 'shamed', 8); return `${s.first} lasted two weeks on the street before he told his father what you had him doing, crying, in the camel coat. His father said nothing to you about it. He said nothing to you about anything for a month, and when he did speak he asked how your mother was.`; }
      if (k === 'soft') { bond(w, s, p, 'was_there', 4); return `${s.first} rode with you for a year, and you taught him which restaurants not to eat in and which judges like the opera. He calls you "Uncle" now. When he's boss, and he will be, he'll remember you as the man who drove him around and let him pick the radio.`; }
      mentor(c, p, s); bond(w, s, p, 'mentored', 16); standing(p, 2);
      return `You taught him everything: how to count, how to listen, how to sit in a room so people tell you things, how to take a compliment without checking his pockets. He's quick. He's quicker than his father, and his father knows it, and doesn't love it. Some night, years from now, he'll sit at the head of the table, and the first thing he'll think, when there's trouble, is what you would have done.`;
    },
  },

  // ------------------------------------------------------------- the apprentice
  {
    key: 'apprentice', men: ['boy'], where: 'table', stamp: 'THE YOUNG ONES', art: 'street', every: 48, weight: (c, p) => (made(p) && ageOf(c.w, p) >= 35 ? 1.4 : 0),
    cast: (c, p) => { const q = pickFrom(c, crew(c.w, p, (z) => z.rank === 'associate' && ageOf(c.w, z) <= 24 && z.mentor === undefined)); if (!q) return; return { boy: q.id }; },
    title: (c, x) => `${per(c, x.boy)!.first} watches you`,
    text: (c, x) => {
      const q = per(c, x.boy)!;
      return `${q.first} ${q.last} is ${Math.floor(ageOf(c.w, q))} and has started turning up wherever you are: the club, the barber's, the corner where you buy the paper. He doesn't say much. He watches how you talk to people, and how you don't talk to people, and copies it, badly. He's started parting his hair like yours. Yesterday he asked if he could carry your coat. He meant something else.`;
    },
    options: () => [opt('take', '"All right, kid. Stay close, keep quiet, keep your eyes open."', 'You take him under your wing. You will be responsible for what he becomes.'), opt('no', '"Go find your own way. That\'s how I learned, and look at me."', 'True, and lonely.')],
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), q = per(c, x.boy);
      if (!q || !isAlive(q)) return;
      if (k === 'take') { mentor(c, p, q); return `${q.first} goes where you go now. He's stopped copying the way you talk and started copying the way you think, which is harder to see and more useful. The other men call him your shadow. He takes it as a compliment. He's wearing your hat, or one just like it.`; }
      slight(w, q, p, 'turned_away', 6);
      return `${q.first} found somebody else to follow, a soldier with a loud laugh and no patience and a cousin in the Teamsters. You see him sometimes, laughing the same laugh, a half-beat late.`;
    },
  },

  // ------------------------------------------------------------- the wake
  {
    key: 'wake', men: ['dead'], women: ['widow'], where: 'table', stamp: 'THE WAKE', art: 'church', every: 24, weight: (c, p) => (inLife(p) ? 1.6 : 0),
    cast: (c, p) => {
      const { w } = c;
      let dead: Person | undefined;
      for (const id of [...(w.idx?.full ?? [])]) { const q = w.people[id]; if (q.died !== undefined && w.day - q.died < 30 && q.outfitId === p.outfitId && q.id !== p.id && q.cause !== 'witsec' && !marked(w, `wake:${q.id}`)) { dead = q; break; } }
      if (!dead) for (const q of Object.values(w.people)) { if (q.died !== undefined && w.day - q.died < 30 && q.outfitId === p.outfitId && q.id !== p.id && q.tier === 'full' && q.cause !== 'witsec' && !marked(w, `wake:${q.id}`)) { dead = q; break; } }
      if (!dead) return;
      mark(w, `wake:${dead.id}`);
      const widow = P(w, dead.spouse);
      return { dead: dead.id, widow: widow && isAlive(widow) ? widow.id : '', killed: dead.killer !== undefined ? 1 : 0, cost: price(w, 500) };
    },
    title: (c, x) => `The wake for ${c.w.people[Number(x.dead)].first} ${c.w.people[Number(x.dead)].last}`,
    text: (c, x) => {
      const d = c.w.people[Number(x.dead)], wd = per(c, x.widow);
      return `${d.first} ${d.last} is laid out at the funeral parlour on ${['the avenue', 'Mulberry', 'the Concourse', 'Ditmars Road'][d.id % 4]}${Number(x.killed) ? ', with the lid closed, which tells everybody how he died' : ', in his good suit, looking better than he ever did alive'}. The place smells of lilies and cigars. The men of ${outfitName(c, me(c))} are standing in the back in twos and threes, talking about the ${['Giants', 'fights', 'weather'][d.id % 3]}, and somebody's already told the one about the priest. ${wd ? `${wd.first}, his widow, is in the front row in black, and keeps turning round to see who came, and who didn't, and writing it down in her head.` : 'There is nobody in the front row except a sister from New Jersey, who keeps asking where the coffee is.'}`;
    },
    options: (c, x) => {
      const wd = per(c, x.widow), cost = Number(x.cost);
      return [
        ...(wd ? [off('widow', `"${wd.first} won\'t want for anything. I\'ll see to it myself."`, `${money(cost)}, and a promise. Promises at wakes are kept or remembered.`, short(me(c), cost))] : []),
        opt('envelope', '"An envelope, and a few words in the front row. Sorry for your loss."', 'What is done. Correct.'),
        opt('listen', '(Stand in the back with the men and listen.)', 'Wakes are where the outfit says what it thinks, when it has had a drink.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), wd = per(c, x.widow), d = w.people[Number(x.dead)];
      if (k === 'widow' && wd && isAlive(wd)) { pay(p, Number(x.cost)); owes(w, wd, p, 'paid_widow', 20); rep(p, 'generosity', 3); standing(p, 2); return `${wd.first} held both your hands and didn't say anything, and then said something in the old language that you won't repeat. Every month an envelope goes to her apartment, third floor, with a pastry. The men know. That's the sort of thing that gets known.`; }
      if (k === 'envelope') return `You put an envelope in ${wd ? wd.first : 'the sister'}'s hand and said ${d.first} was a good man, which was mostly true, and knelt at the coffin for the right amount of time, no more, and went to stand with the men and eat a cookie.`;
      const cap = pickFrom(c, crew(w, p, (q) => ['capo', 'underboss', 'consigliere'].includes(q.rank)));
      if (cap && rng.chance(0.6)) { remember(w, p.id, cap.id, { kind: 'slight', act: 'suspect', w: 4 }); return `By the second bottle the men in the back were talking more than they should. ${cap.first} ${cap.last}, you learned, was the last man to see ${d.first} alive, and he's been telling it different ways to different people. You haven't said anything to anyone. You're counting the ways.`; }
      return `The men in the back talked about the ${game(p.heritage)} game, and the fights, and whether the new kid was any good, and once, for about a minute, about ${d.first}, before somebody changed the subject to the Giants. That's about as much as a wake ever says.`;
    },
  },
]);

void His; void he; void him; void his; void nm;
