// On the street: the shops, the stoops, the beat cop, the fire, the feast, the corner. The neighbourhood is the
// family's other family, and it keeps its own accounts.
import { beating, doFavour } from '../acts';
import { grantFavour } from '../favours';
import { addHeat } from '../law';
import { cover } from '../seats';
import { addHeat as hoodHeat, moveSentiment } from '../street';
import { VENUE_KINDS } from '../data/rackets';
import { dateOf } from '../calendar';
import { Cap, He, he, him, His, his, nm } from '../text';
import type { Person, Venue } from '../types';
import { isJailed, P, remember, skill, type Ctx } from '../world';
import {
  ageOf, bond, civilians, crew, esteem, hoodName, inLife, isAlive, mark, marked, me, money, note, off, opt, outfitOf, owes, pay, per, pickFrom,
  price, rep, short, slight, standing, stories, variant, vary, wound, year, clamp, has, type Story, type X,
} from './kit';
import { drink, game, mainStreet } from './flavor';

const venueOf = (c: Ctx, x: X): Venue | undefined => c.w.venues.find((v) => v.id === Number(x.venue));
const vlabel = (v: Venue) => VENUE_KINDS[v.kind]?.label ?? 'place';
const ours = (c: Ctx, p: Person, test: (v: Venue) => boolean = () => true) => c.w.venues.filter((v) => v.owner === p.outfitId && p.outfitId !== null && v.hood === p.hood && test(v));
const layoffOdds = (p: Person) => clamp(0.3 + skill(p, 'cunning') * 0.03 + skill(p, 'acumen') * 0.015, 0.2, 0.9);
const talkOdds = (p: Person) => clamp(0.3 + skill(p, 'presence') * 0.035 + (has(p, 'generous') ? 0.1 : 0) - (has(p, 'cruel') ? 0.12 : 0), 0.15, 0.92);
const sentiment = (c: Ctx, p: Person, respect: number, fear: number) => { if (p.outfitId !== null) moveSentiment(c.w, p.hood, p.outfitId, respect, fear); };

export const STREET: Story[] = stories([
  // ------------------------------------------------------------- a shopkeeper stops paying
  {
    key: 'wont_pay', where: 'street', stamp: 'THE STREET', art: 'street', every: 24, weight: (c, p) => (inLife(p) && ours(c, p).length ? 2.5 : 0),
    cast: (c, p) => {
      const v = pickFrom(c, ours(c, p, (v) => v.kind !== 'social_club' && v.kind !== 'union_hall'));
      if (!v) return;
      const m = P(c.w, v.manager);
      return { venue: v.id, man: m && isAlive(m) ? m.id : '', why: c.rng.pick(['priest', 'rival', 'broke', 'nephew']), cost: price(c.w, 60) };
    },
    title: (c, x) => `The ${vlabel(venueOf(c, x)!)} on ${venueOf(c, x)!.street}`,
    text: (c, x) => {
      const v = venueOf(c, x)!, m = per(c, x.man);
      const who = m ? `${m.first} ${m.last}, who runs ${v.name},` : `The man who runs ${v.name}`;
      switch (String(x.why)) {
        case 'priest': return `${who} did not pay on Friday. He told the boy who collects that he has been to confession, and the new priest told him that paying is the same as stealing, and that he would rather be robbed than be a thief. He said it politely. He said it loud enough for the customers to hear.`;
        case 'rival': return `${who} did not pay on Friday. He says some other people came in on Tuesday and told him he pays them now. He does not want trouble, he says. He just wants to know who to pay, and he would like everybody to make up their minds.`;
        case 'broke': return `${who} did not pay on Friday, or the Friday before. He showed the boy his books, which are honest, and terrible. His wife is sick, the rent went up, and the new place across the street is selling for less. He will pay when he can, he says. He is crying a little, which embarrassed the boy.`;
        default: return `${who} did not pay on Friday. His nephew, who is nineteen and has been watching too many pictures, came out from the back and told the boy who collects to tell his bosses to come themselves next time. The nephew has a friend who is a policeman, he says.`;
      }
    },
    options: (c, x) => {
      const os = [opt('example', '"Make an example. Everybody on the street watches what happens to the first one."', 'Fear on the block. The police may notice the example.')];
      if (String(x.why) === 'broke') os.unshift(opt('carry', '"Carry him until he is back on his feet."', 'Nothing for a few months. The block will hear you are a reasonable man.'));
      if (String(x.why) === 'rival') os.unshift(opt('find', '"Find out who came in on Tuesday."', 'Somebody is testing your people. You want a name.'));
      if (String(x.why) === 'priest') os.unshift(opt('priest', '"I will go and see the new priest."', 'A conversation about the poor box. Careful: priests have friends.'));
      os.push(opt('visit', '"I will go in myself, and buy something, and talk about his family."', 'No violence. Your face in his doorway is the message.'));
      return os;
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), v = venueOf(c, x), m = per(c, x.man);
      if (!v) return;
      const why = String(x.why);
      if (k === 'example') {
        if (m && isAlive(m)) beating(c, p, m, `in the back of ${v.name}`);
        sentiment(c, p, -3, 8); hoodHeat(w, p.hood, 5); rep(p, 'menace', 3);
        if (why === 'rival') standing(p, 2);
        return m ? `Two of your men went in at closing time. ${m.first} spent a week in the hospital and paid, through his wife, on the Friday he got out. Every shopkeeper on ${v.street} paid early that week. Some of them would not look the boy in the eye.` : `Two of your men went in at closing time and broke everything that could be broken. ${v.name} paid on Monday. So did everybody else on ${v.street}, early.`;
      }
      if (k === 'carry') { sentiment(c, p, 5, -1); rep(p, 'generosity', 2); rep(p, 'honour', 1); if (m && isAlive(m)) owes(w, m, p, 'favour', 12); return `You sent word that ${v.name} could skip until the spring. ${m ? `${m.first} came to the club to thank you in person, in his good coat, and brought a cake.` : 'The cake came anyway.'} The whole street knew by the weekend. Two other shopkeepers paid more than they owed that month, to be thought well of.`; }
      if (k === 'find') {
        const theirs = w.venues.filter((u) => u.hood === p.hood && u.owner !== undefined && u.owner !== p.outfitId);
        const o = theirs.length ? w.outfits[rng.pick(theirs).owner!] : undefined;
        if (o) { if (o.boss !== undefined) remember(w, p.id, o.boss, { kind: 'slight', act: 'took_venue', w: 8 }); const own = outfitOf(w, p); if (own) (own.grudges ??= {})[o.id] = (own.grudges[o.id] ?? 0) + 6; standing(p, 2); return `It took two days. The men who came in on Tuesday were from ${o.name}, testing the edges the way young men do when their bosses are not paying attention, or are. Your capo has the name now. So does your boss. Nobody has done anything yet.`; }
        return `It took two days to find out that nobody came in on Tuesday. The shopkeeper made it up, to see what would happen. Now he knows.`;
      }
      if (k === 'priest') {
        if (rng.chance(0.55)) { pay(p, Number(x.cost) * 5); sentiment(c, p, 3, 0); return `You sat in the rectory parlour with your hat on your knee and talked to the new priest about the roof, and the orphans, and the poor box, and your mother. At the end he took the envelope. ${v.name} paid on Friday. The priest's next sermon was about the sin of pride.`; }
        addHeat(p, 4); rep(p, 'honour', -2);
        return `The new priest listened to you for ten minutes and then told you, very gently, to leave his house. The next Sunday's sermon was about the moneylenders in the temple, and half the church turned round to look at your pew.`;
      }
      sentiment(c, p, 1, 3);
      return `You went in on a Saturday morning when it was full, bought a loaf of bread, asked after his mother by name, and his children by name, and the nephew by name. You paid for the bread. ${v.name} paid on Monday, with an apology, and the nephew has gone to live with relatives in another state.`;
    },
  },

  // ------------------------------------------------------------- boys robbing the old
  {
    key: 'boys', where: 'street', stamp: 'THE STREET', art: 'alley', every: 36, weight: (c, p) => (inLife(p) ? 1.6 : 0.6),
    cast: (c, p) => ({ v: variant(c, 2), n: c.rng.int(3, 6), cost: price(c.w, 100) }),
    title: () => 'The boys on the corner',
    text: (c, x) => vary(x, [
      `A pack of ${x.n} boys from the next block have been taking purses off the old women on ${mainStreet(c.w, me(c))} on pension days. Last week one of the women fell and broke her hip. The old women know who you are; they have stopped you on the street to say so, and to ask what kind of neighbourhood this has become.`,
      `Somebody broke into the church poor box, and the candy store, and Mrs. ${['Russo', 'Feeney', 'Klein', 'Ortiz', 'Wong'][me(c).hood % 5]}'s apartment while she was at Mass. Everybody on the block knows it was the same ${x.n} boys. Everybody on the block is waiting to see what you do about it, because the police are not going to.`,
    ]),
    options: (c, x) => [
      opt('scare', '"Bring them to the cellar of the club. Let them see what a real man looks like when he is angry."', 'Nobody touched. The boys will never forget it. Neither will the block.'),
      opt('recruit', '"Find out which of them has brains. They can run for us instead."', 'Useful boys, off the old women\'s backs and onto your payroll.'),
      off('repay', '"Pay back the old women. Then deal with the boys."', `${money(Number(x.cost))}. A generous house is a loved house.`, short(me(c), Number(x.cost))),
      opt('police', '"This is a matter for the police."', 'The block will be surprised. Some of your own men more than surprised.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c);
      if (k === 'scare') { sentiment(c, p, 4, 4); rep(p, 'menace', 2); return `Two of your men brought the boys into the cellar of the club one at a time and sat them on a crate under a bare bulb, and you came down the stairs very slowly and said nothing at all for a full minute. Then you told them. The old women walk to the bank in pairs now, out of habit, and nobody bothers them.`; }
      if (k === 'recruit') {
        const boy = pickFrom(c, civilians(w, p, (q) => q.sex === 'm' && ageOf(w, q) >= 14 && ageOf(w, q) <= 19, 40));
        sentiment(c, p, 1, 2);
        if (boy) { boy.role = 'runner'; owes(w, boy, p, 'gave_work', 10); if (boy.tier !== 'full') { boy.tier = 'full'; w.idx?.full.add(boy.id); } return `The smartest of them is ${nm(boy)}, who is ${Math.floor(ageOf(w, boy))} and can add up a column of numbers in his head faster than the bookkeeper. He runs slips for your people now. The others got the message without needing to be told.`; }
        return `None of them had brains, it turned out. They have legs, though, and they used them: they are robbing old women in another borough now.`;
      }
      if (k === 'repay') { pay(p, Number(x.cost)); sentiment(c, p, 6, 2); rep(p, 'generosity', 3); return `Every woman who lost a purse found an envelope under her door with the same amount in it, and a little more. Then the boys stopped, all at once, and one of them moved to his aunt's in another city. Nobody asked why. Everybody knew.`; }
      rep(p, 'honour', 2); standing(p, -1);
      if (rng.chance(0.5)) return 'The police picked up two of the boys, and let them go, and picked them up again. It took a month. The old women thanked you for something you had not done, which is how the street works.';
      return `The police came, took a report, and did nothing. The old women stopped asking you about anything. A capo from your own outfit asked you, at the club, in front of people, when you had joined the Boy Scouts.`;
    },
  },

  // ------------------------------------------------------------- the new beat cop
  {
    key: 'beat_cop', where: 'street', stamp: 'THE LAW', art: 'street', every: 48, weight: (c, p) => (inLife(p) ? 1.8 : 0),
    cast: (c, p) => {
      const { w } = c;
      const cop = pickFrom(c, (() => { const out: Person[] = []; for (const id of w.idx?.alive ?? []) { const q = w.people[id]; if (q.role === 'patrolman' && ageOf(w, q) < 35 && !isJailed(w, q)) out.push(q); if (out.length > 30) break; } return out; })());
      return { cop: cop?.id ?? '', cost: price(w, 50), v: variant(c, 2) };
    },
    title: () => 'A new man on the beat',
    text: (c, x) => {
      const cop = per(c, x.cop);
      const name = cop ? `${cop.first} ${cop.last}` : 'Officer Halloran';
      return vary(x, [
        `There is a new patrolman on ${mainStreet(c.w, me(c))}: ${name}, young, with a fresh haircut and a fresh uniform. On his second day he gave back the envelope the candy store leaves for the beat man. On his third day he wrote down the licence numbers of every car parked outside the club, and nodded to you very politely while he did it.`,
        `The beat cop who had been on ${mainStreet(c.w, me(c))} for eleven years, and whose children you sent to summer camp, has been moved to the docks. The new one is ${name}. He walks slower than the old one did, and he looks in windows.`,
      ]);
    },
    options: (c, x) => {
      const p = me(c), capt = p.outfitId !== null && cover(c.w, p.outfitId, ['captain'], p.hood) > 0;
      return [
        off('transfer', '"Have the captain find him a nice quiet beat in another borough."', 'He is gone by the end of the month. The captain will want something for it.', capt ? undefined : 'no captain of yours here'),
        off('envelope', '"A bigger envelope. Every man has a number."', `${money(Number(x.cost) * 10)}. If he takes it, he is yours. If he does not, he has it in writing.`, short(p, Number(x.cost) * 10)),
        opt('dirt', '"Find out about him. Everybody has something."', 'A week of asking. It could go either way.'),
        opt('leave', '"Leave him alone. Be careful for a while."', 'Business slows down on that street. Nothing else happens.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), cop = per(c, x.cop);
      if (k === 'transfer') { standing(p, 1); return `By the first of the month ${cop ? cop.first + ' ' + cop.last : 'the new man'} was walking a beat in a part of Ashgrove where the most exciting thing that happens is a dog. The captain sent word that he would be grateful for a little something at Christmas, and named the something.`; }
      if (k === 'envelope') {
        if (rng.chance(0.6)) { pay(p, Number(x.cost) * 10); if (cop && isAlive(cop)) { remember(w, cop.id, p.id, { kind: 'debt', act: 'offered_bribe', w: 8 }); if (cop.tier !== 'full') { cop.tier = 'full'; w.idx?.full.add(cop.id); } } return `He took it. He looked at it for a long time first, in the doorway of the candy store, and then he put it in his inside pocket and walked on, slower. He has a wife and twins. The licence numbers stopped.`; }
        addHeat(p, 6); return `He took it, and logged it, and gave it to his sergeant, and the sergeant gave it to somebody downtown. Nothing has come of it yet. There is a file now, though, and your name is on the tab.`;
      }
      if (k === 'dirt') {
        if (rng.chance(0.5)) { if (cop && isAlive(cop)) { cop.secrets.push({ id: w.nextId++, kind: 'vice', day: w.day, severity: 1, knownBy: [p.id] }); } return `It took a week. ${cop ? cop.first : 'He'} has a girl in a rooming house on the river side, and a wife in Ashgrove who does not know about her. You have not said anything to him. You have only nodded to him, on the street, in a particular way. He has stopped writing down licence numbers.`; }
        return `He is clean. He goes to Mass, he gives his pay packet to his mother, he does not drink. There is nothing, and he knows you looked, because the man you sent to look asked the wrong person.`;
      }
      if (p.outfitId !== null) { const o = outfitOf(w, p); if (o) o.heat = Math.max(0, (o.heat ?? 0) - 2); }
      return `You told the men to move the card game upstairs and keep the cars off the avenue. In a year he will be a sergeant somewhere else, or he will be like the others. Most of them are, eventually.`;
    },
  },

  // ------------------------------------------------------------- fire
  {
    key: 'fire', where: 'street', stamp: 'FIRE', art: 'fire', every: 60, weight: (c) => (year(c.w) >= 1969 && year(c.w) < 1980 ? 2.5 : 1),
    cast: (c, p) => ({ arson: year(c.w) >= 1969 && year(c.w) < 1980 ? 1 : c.rng.chance(0.25) ? 1 : 0, cost: price(c.w, 500), n: c.rng.int(9, 24) }),
    title: (c) => `Fire on ${mainStreet(c.w, me(c))}`,
    text: (c, x) => `The tenement at the end of ${mainStreet(c.w, me(c))} went up a little after two in the morning. By the time the engines came, the stairs were gone. ${x.n} families are standing on the sidewalk in blankets, and the Red Cross will not be there until the afternoon.${Number(x.arson) ? ' The firemen are saying, not quietly, that it started in three places at once. The landlord has been trying to empty that building for a year.' : ''}`,
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      const os = [
        off('rooms', '"Rooms for everybody at the hotel on the avenue. Tonight."', `${money(cost)}. The block will never forget it.`, short(p, cost)),
        opt('hall', '"Open the social club. Cots, coffee, and the women will bring food."', 'Your club full of strangers for a week. The block will see your doors open.'),
      ];
      if (Number(x.arson)) os.push(opt('landlord', '"Find the landlord. I want to talk to him about his building."', 'A different kind of justice. The police may see it as a different kind of crime.'));
      os.push(opt('none', '"The Red Cross will be here in the afternoon."', 'Nothing. People notice nothing, too.'));
      return os;
    },
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), cost = Number(x.cost);
      if (k === 'rooms') { pay(p, cost); sentiment(c, p, 8, 0); rep(p, 'generosity', 4); note(c, p, `${nm(p)} paid for rooms for the families burned out on ${mainStreet(w, p)}.`, [], 1, true); return `By dawn every family from the building was in a hotel room with clean sheets, and the hotel manager had been told whose account to send the bill to. The ${(['Herald', 'Courier'] as const)[p.id % 2]} ran a paragraph about an anonymous benefactor. Nobody on the block thinks it was anonymous.`; }
      if (k === 'hall') { sentiment(c, p, 6, 0); rep(p, 'generosity', 2); hoodHeat(w, p.hood, 1); return `For a week the club was full of cots and crying babies and old women playing ${game(p.heritage)} at the card tables, and the men did business in the car. At the end of the week the families found places, and the club smelled of talcum powder for a month. Nobody on the block will hear a word against you now.`; }
      if (k === 'landlord') {
        sentiment(c, p, 5, 6); rep(p, 'menace', 3); addHeat(p, 6); hoodHeat(w, p.hood, 4);
        if (rng.chance(0.5)) { pay(p, -cost * 2); return `The landlord was found on his own doorstep in Kestrel Ridge, in his slippers, with his jaw wired shut by the morning. He paid every family a year's rent through his lawyer, and a little for you, for your trouble. He has sold his other buildings.`; }
        return `The landlord went to the police before you got to him, and the police gave him a man on his door. He has sold the lot to a developer. The block thinks you tried. The detectives think so too.`;
      }
      sentiment(c, p, -3, 0);
      return `The Red Cross came in the afternoon with blankets and coffee. Two of the families went to relatives, the rest to a shelter in another borough. You passed the building on the way to the club for a year, with the windows black, until they tore it down.`;
    },
  },

  // ------------------------------------------------------------- the numbers widow
  {
    key: 'big_hit', where: 'street', stamp: 'THE NUMBER', art: 'paper', every: 48, weight: (c, p) => (inLife(p) ? 1.5 : 0),
    cast: (c, p) => {
      const widow = pickFrom(c, civilians(c.w, p, (q) => q.sex === 'f' && ageOf(c.w, q) >= 45, 40));
      if (!widow) return;
      // what she is owed follows the money you can actually put your hand on, so it is always a hard choice and never an impossible one
      const means = Math.max(0, p.wealth);
      const cap = price(c.w, c.rng.int(30, 60) * 100);
      const raw = clamp(means * (0.55 + c.rng.next() * 0.8), price(c.w, 60), cap);
      const step = raw >= 2000 ? 100 : raw >= 500 ? 50 : 10;
      const cost = Math.max(step, Math.round(raw / step) * step);
      return { widow: widow.id, cost, num: String(c.rng.int(100, 999)) };
    },
    title: (c, x) => `${per(c, x.widow)!.first} hit the number`,
    text: (c, x) => {
      const q = per(c, x.widow)!;
      return `${q.first} ${q.last}, a widow on ${mainStreet(c.w, me(c))}, has played ${String(x.num)} every day for nineteen years, a dime at a time: her late husband's birthday. Yesterday it came in. At six hundred to one she is owed ${money(Number(x.cost))}, which is more than the drawer at the bank on your block has in it this week, and every runner in the neighbourhood already knows.`;
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      const cun = skill(p, 'cunning'), pres = skill(p, 'presence');
      const out = [
        off('pay', '"Pay her. Every cent. In person."', `${money(cost)}. Every player in the borough will hear the bank pays. They will play more.`, short(p, cost)),
        off('half', '"Half now, and a little every week until it is paid."', `${money(cost / 2)} now. Honest, slow.`, short(p, cost / 2)),
      ];
      if (cun >= 8) out.push(off('layoff', '"Lay it off with a bigger bank."', `Cunning ${cun}. ${money(cost * 0.35)} up front, and about ${Math.round(layoffOdds(p) * 100)} in 100 that the bigger bank takes the rest. If it will not, you are left owing the widow the difference.`, short(p, cost * 0.35)));
      if (pres >= 8) out.push(off('talk', '"Sit with her, and ask what she needs it for."', `Presence ${pres}. About ${money(cost * 0.3)}, a job for her boy, and about ${Math.round(talkOdds(p) * 100)} in 100 that she takes it as respect and not as an insult.`, short(p, cost * 0.3)));
      out.push(opt('lost', '"The slip got lost. These things happen."', has(p, 'cruel') || has(p, 'greedy') ? 'Free, and you will sleep. The neighbourhood will know exactly what happened.' : 'Free. The neighbourhood will know exactly what happened, and you may not sleep as well.'));
      return out;
    },
    auto: (c, x) => { const p = me(c), cost = Number(x.cost); return p.wealth >= cost * 1.4 ? 'pay' : p.wealth >= cost / 2 ? 'half' : 'lost'; },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), q = per(c, x.widow), cost = Number(x.cost);
      if (!q || !isAlive(q)) return;
      if (k === 'pay') { pay(p, cost); sentiment(c, p, 7, 0); rep(p, 'honour', 3); owes(w, q, p, 'favour_large', 10); const o = outfitOf(w, p); if (o) o.cash += Math.round(cost * 0.6); return `You took it to her yourself in a paper bag from the bakery, and sat in her kitchen while she counted it, and drank her terrible coffee. By the next week the runners on the avenue were taking a third more slips than before. The bank always pays, people say now. They say your name with it.`; }
      if (k === 'half') { pay(p, cost / 2); sentiment(c, p, 2, 0); return `${q.first} took half and a promise. A boy brings an envelope every Friday. She is very grateful. She is also, it turns out, telling everyone on the block exactly how much is left.`; }
      if (k === 'layoff') {
        pay(p, cost * 0.35);
        if (c.rng.chance(layoffOdds(p))) { sentiment(c, p, 6, 0); rep(p, 'honour', 2); rep(p, 'cunning', 2); owes(w, q, p, 'favour_large', 8); return `A man on the far side of the river who writes bigger books than yours took the bet at a discount and sent a car with the money in it. You walked it up her stairs yourself. Nobody on the avenue knew how it was done, only that it was done, and that the bank pays.`; }
        sentiment(c, p, -2, 0); rep(p, 'honour', -1);
        return `The bigger bank looked at the slip, looked at your face, and named a number that was not the number. ${q.first} got a part of what she was owed, and a promise about the rest. She did not say anything about it. The runners did.`;
      }
      if (k === 'talk') {
        pay(p, cost * 0.3);
        if (c.rng.chance(talkOdds(p))) { sentiment(c, p, 5, 0); rep(p, 'honour', 2); owes(w, q, p, 'favour_large', 12); return `You sat in her front room under the picture of the husband and asked about the boy before you asked about the money. She took a third, and the boy starts at the bakery on Monday, and she told the whole block you were a gentleman. Nobody on the avenue thinks the bank is cheating her.`; }
        sentiment(c, p, -3, 0); wound(w, q, p, 'welshed', 6);
        return `She heard you out, and then she said that her husband had played that number for nineteen years so that she would not have to be talked to by men like you. You left the envelope on the table. She did not touch it until you had gone, and she told people so.`;
      }
      sentiment(c, p, -8, 3); rep(p, 'honour', has(p, 'cruel') || has(p, 'greedy') ? -2 : -4); wound(w, q, p, 'welshed', has(p, 'cruel') || has(p, 'greedy') ? 10 : 14);
      return `The slip got lost. ${q.first} came to the club and stood outside it for an afternoon in her black coat, not saying anything, just standing. The next week the runners on the avenue took half the slips they used to. People are playing with the other bank now.`;
    },
  },

  // ------------------------------------------------------------- the pushcart judge
  {
    key: 'pushcarts', where: 'street', stamp: 'A JUDGMENT', art: 'street', every: 30, weight: (c, p) => (p.standing >= 15 || inLife(p) ? 1.5 : 0.4),
    cast: (c, p) => {
      const a = pickFrom(c, civilians(c.w, p, (q) => q.sex === 'm' && ageOf(c.w, q) >= 55, 30));
      const b = pickFrom(c, civilians(c.w, p, (q) => q.sex === 'm' && ageOf(c.w, q) >= 20 && ageOf(c.w, q) <= 35, 30));
      if (!a || !b || a.id === b.id) return;
      return { old: a.id, man: b.id, goods: c.rng.pick(['fruit', 'fish', 'hot chestnuts', 'shoelaces and razor blades', 'ices']) };
    },
    title: () => 'A question of a corner',
    text: (c, x) => {
      const a = per(c, x.old)!, b = per(c, x.man)!;
      return `${a.first} ${a.last} has sold ${String(x.goods)} from a pushcart on the corner of ${mainStreet(c.w, me(c))} for thirty-one years. This spring ${b.first} ${b.last}, who is young and has a louder voice and a better cart, started setting up on the same corner an hour earlier. They have fought twice, once with fists and once with a herring. Neither will go to the police. Both have come to you.`;
    },
    options: (c, x) => {
      const a = per(c, x.old)!, b = per(c, x.man)!;
      return [opt('old', `"The corner is ${a.first}'s. Thirty-one years is thirty-one years."`, 'Custom. The old men will approve.'), opt('young', `"The corner goes to whoever is there first. ${b.first} is there first."`, 'The new way. The young will approve.'), opt('split', '"Mornings for one, afternoons for the other. And if I hear about a herring again, nobody has a corner."', 'Solomon. Neither will be happy. Both will obey.')];
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), a = per(c, x.old), b = per(c, x.man);
      if (!a || !b) return;
      rep(p, 'honour', 1); standing(p, 1);
      if (k === 'old') { owes(w, a, p, 'favour', 10); slight(w, b, p, 'ruled_against', 6); return `${b.first} moved his cart two blocks down, where he does better, as it happens, being louder. ${a.first} sends a bag of ${String(x.goods)} to the club every Friday, whether anybody wants it or not.`; }
      if (k === 'young') { owes(w, b, p, 'favour', 10); slight(w, a, p, 'ruled_against', 10); return `${a.first} stood on the corner the next morning with his cart, looking at the younger man's cart, and then went home. He has not come out since. The young man sells a great deal of ${String(x.goods)}. Some of the old women have stopped buying from him.`; }
      esteem(w, a, p, 'listened', 6); esteem(w, b, p, 'listened', 6);
      return `For a week they both grumbled. Then the old man started taking his afternoons at the café, and the young man started watching the old man's cart for him while he did, and now they split a sandwich at noon. The block calls it your judgment. It is told at weddings.`;
    },
  },

  // ------------------------------------------------------------- the boxer
  {
    key: 'boxer', where: 'street', stamp: 'THE FIGHT', art: 'ring', every: 60, weight: (c, p) => (inLife(p) && year(c.w) < 1990 ? 1.3 : 0),
    cast: (c, p) => {
      const b = pickFrom(c, civilians(c.w, p, (q) => q.sex === 'm' && ageOf(c.w, q) >= 18 && ageOf(c.w, q) <= 26, 40));
      if (!b) return;
      return { boy: b.id, cost: price(c.w, 2000) };
    },
    title: (c, x) => `${per(c, x.boy)!.first} can fight`,
    text: (c, x) => {
      const b = per(c, x.boy)!;
      return `${b.first} ${b.last}, from the block, has won eleven fights at the athletic club on ${mainStreet(c.w, me(c))}, nine of them before the third round. A manager from downtown wants him for a card at the Garden, against a man who is supposed to win. The people who decide who is supposed to win have asked your people, through a friend, whether ${b.first} could be persuaded to go down in the sixth. There would be ${money(Number(x.cost) * 3)} on the other man, and some of it could be yours.`;
    },
    options: (c, x) => [
      opt('fix', '"Tell him to go down in the sixth. He will be looked after."', `Money: about ${money(Number(x.cost))}. The boy will do what he is told. He will know.`),
      opt('clean', '"He fights to win. And we put our money on him."', 'He might win. He might not. Either way, the block will love you for it.'),
      off('buy', '"Buy his contract. He fights for us now, and we decide."', `${money(Number(x.cost))}. A fighter of your own: a business, a pleasure, a responsibility.`, short(me(c), Number(x.cost))),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), b = per(c, x.boy), cost = Number(x.cost);
      if (!b || !isAlive(b)) return;
      if (b.tier !== 'full') { b.tier = 'full'; w.idx?.full.add(b.id); }
      if (k === 'fix') { p.wealth += cost; wound(w, b, p, 'shamed', 14); sentiment(c, p, -2, 1); return `${b.first} went down in the sixth, from a punch that a man in the third row said would not have knocked over his grandmother. The crowd booed him out of the building. He took the envelope. He has not fought since. He drives a truck now, and when he sees you on the street he crosses it.`; }
      if (k === 'buy') { pay(p, cost); owes(w, b, p, 'gave_work', 12); if (rng.chance(0.5)) { p.wealth += cost * 2; sentiment(c, p, 5, 0); note(c, p, `${nm(b)}, a fighter out of ${hoodName(w, p)} managed by ${nm(p)}, won at the Garden.`, [b.id], 2, true); return `He won at the Garden in the eighth, and then twice more. The whole block came to the fights in a bus you hired. You have made back the contract twice over, and the boy calls you "boss" in a way that has nothing to do with business.`; } return `He lost at the Garden, honestly, to a better man, and you lost the money you had on him. He fights on the small cards now, and wins more than he loses, and the block still comes. It is costing you. You do not mind as much as you expected.`; }
      if (rng.chance(0.35)) { p.wealth += cost; sentiment(c, p, 6, 0); esteem(w, b, p, 'stood_up', 14); note(c, p, `${nm(b)} of ${hoodName(w, p)} knocked out the favourite at the Garden.`, [b.id], 2, true); return `${b.first} knocked him out in the fourth. The people who decide who is supposed to win were not pleased, and said so, through a friend. You had money on the boy at eight to one. The block carried him down ${mainStreet(w, p)} on their shoulders at two in the morning, and the bars stayed open until it was light.`; }
      esteem(w, b, p, 'stood_up', 8); pay(p, cost / 4);
      return `He lost on points, on his feet, with his face cut open, after ten rounds nobody who saw them will forget. You lost your money. The people who decide who is supposed to win sent word that they were disappointed in your answer. The boy came by the club afterwards to thank you for letting him fight.`;
    },
  },

  // ------------------------------------------------------------- the blizzard
  {
    key: 'blizzard', where: 'street', stamp: 'THE WEATHER', art: 'street', every: 72, weight: (c) => { const m = dateOf(c.w.day).m; return m === 11 || m <= 1 ? 3 : 0; },
    cast: (c) => ({ cost: price(c.w, 400) }),
    title: () => 'The snow',
    text: (c) => `It has snowed for two days and the city has stopped. The trucks cannot get up ${mainStreet(c.w, me(c))}, the ${year(c.w) < 1950 ? 'coal man' : 'oil man'} will not come, and on the top floors the old people are burning furniture. Your people have trucks with chains, and a warehouse.`,
    options: (c, x) => [
      off('coal', '"Send the trucks. Every building on the block, free."', `${money(Number(x.cost))}. The whole block warm, and knowing why.`, short(me(c), Number(x.cost))),
      opt('sell', '"Sell it. At a price the weather deserves."', 'Money. People pay what they must in a blizzard, and remember what they paid.'),
      opt('none', '"Everybody looks after their own."', 'Nothing. A cold week.'),
    ],
    resolve: (c, x, k) => {
      const p = me(c), cost = Number(x.cost);
      if (k === 'coal') { pay(p, cost); sentiment(c, p, 7, 0); rep(p, 'generosity', 3); return `Your trucks went up the block with chains on their wheels and men on the back with shovels, and every cellar on ${mainStreet(c.w, p)} got its ${year(c.w) < 1950 ? 'coal' : 'oil'}. An old woman on the top floor of number nine sent down a jar of something she had been saving since the old country. It is still on the shelf at the club.`; }
      if (k === 'sell') { p.wealth += cost * 1.5; sentiment(c, p, -6, 2); rep(p, 'generosity', -3); return `People paid. They paid in cash and in rings and in promises, at three times the usual price, and they were warm. When the snow melted they remembered what they had paid. Prices like that are always remembered.`; }
      sentiment(c, p, -1, 0);
      return 'The snow stopped on the third day. Two old men on the top floors of the next block did not make it through. The church bell rang for them on Sunday, and the block looked at the men in front of the club, and did not say anything.';
    },
  },

  // ------------------------------------------------------------- the old friend
  {
    key: 'old_friend', where: 'street', stamp: 'AN OLD FRIEND', art: 'bar', every: 48, weight: 1.4,
    cast: (c, p) => {
      const { w } = c;
      const f = pickFrom(c, civilians(w, p, (q) => q.sex === p.sex && Math.abs(ageOf(w, q) - ageOf(w, p)) <= 3 && q.wealth < 300, 40));
      if (!f) return;
      return { friend: f.id, v: variant(c, 3), cost: price(w, 300) };
    },
    title: (c, x) => `${per(c, x.friend)!.first} from the old block`,
    text: (c, x) => {
      const f = per(c, x.friend)!;
      return vary(x, [
        `${f.first} ${f.last} grew up two doors down from you. You stole apples together, and were beaten for it together. ${He(f)} came into the club today in a coat that was good ten years ago and stood at the bar until you noticed ${him(f)}. ${He(f)} lost ${his(f)} job at the plant in the spring. ${He(f)} has three children. ${He(f)} is not asking for money. ${He(f)} is asking whether you know anybody.`,
        `${f.first} ${f.last}, who once took a beating for you that was meant for you, has been drinking. You can see it in ${his(f)} hands. ${He(f)} wants to borrow money and does not want to say what for, and is too proud to lie about it.`,
        `${f.first} ${f.last} is a ${f.role === 'clerk' ? 'clerk' : f.role} now, and has stayed honest, which is more than either of you expected. ${His(f)} son has been picked up for something stupid. ${He(f)} hates coming to you. ${He(f)} came anyway.`,
      ]);
    },
    options: (c, x) => {
      const p = me(c), cost = Number(x.cost);
      return [
        opt('work', '"Come see me on Monday. I have something."', inLife(p) ? 'A job at one of your places. A friend in your debt; also a friend in your business.' : 'A job through somebody you know.'),
        off('money', '"Here. Do not insult me by paying it back."', `${money(cost)}.`, short(p, cost)),
        opt('no', '"I wish I could. Times are hard for everybody."', 'A lie, and you both know it.'),
      ];
    },
    resolve: (c, x, k) => {
      const { w } = c;
      const p = me(c), f = per(c, x.friend);
      if (!f || !isAlive(f)) return;
      if (f.tier !== 'full') { f.tier = 'full'; w.idx?.full.add(f.id); }
      if (k === 'work') { owes(w, f, p, 'gave_work', 16); f.role = inLife(p) ? 'clerk' : f.role; bond(w, f, p, 'grew_up_together', 8); return `${f.first} started on Monday at a place you have an interest in, in a job that is mostly honest. ${He(f)} is good at it. On ${his(f)} first payday ${he(f)} brought a bottle of ${drink(p.heritage)} to the club and the two of you drank it in the back, and talked about the apples.`; }
      if (k === 'money') { pay(p, Number(x.cost)); owes(w, f, p, 'favour', 12); return `${f.first} put the money in ${his(f)} inside pocket and held your hand a moment longer than a handshake. ${He(f)} did pay it back, eight months later, every cent, in an envelope with a note that said only "Apples."`; }
      wound(w, f, p, 'turned_away', 12);
      return `${f.first} said ${he(f)} understood, and finished ${his(f)} beer, and left. Later you heard ${he(f)} had gone to somebody else, somebody worse. You did not ask who.`;
    },
  },

  // ------------------------------------------------------------- a reformer on a box
  {
    key: 'reformer', where: 'street', stamp: 'THE STREET', art: 'paper', every: 60, weight: (c, p) => (inLife(p) ? 1.2 : 0),
    cast: (c) => ({ v: variant(c, 2), cost: price(c.w, 400), name: c.rng.pick(['the Reverend Amos Fell', 'Miss Ida Kessler of the Citizens\' League', 'Father Daniel Shea', 'Dr. Marian Coyle of the Settlement House']) }),
    title: (c, x) => `${String(x.name).replace(/^the /, 'The ')}`,
    text: (c, x) => vary(x, [
      `${Cap(String(x.name))} has been standing on a box at the corner of ${mainStreet(c.w, me(c))} every evening this month, talking about the gambling and the shylocks and the men in good coats who own the neighbourhood. At first people laughed. This week a crowd of forty stood and listened, and somebody from the ${(['Herald', 'Courier'] as const)[me(c).id % 2]} took notes.`,
      `${Cap(String(x.name))} has printed a pamphlet with a map of the neighbourhood on it and little black crosses: the card rooms, the bookmakers, the club. Children are handing it out at the subway. One of the crosses is very close to your front door.`,
    ]),
    options: (c, x) => [
      off('fund', '"Give to the cause. Generously. Anonymously, but not too anonymously."', `${money(Number(x.cost))}. Hard to denounce a man who paid for your soup kitchen.`, short(me(c), Number(x.cost))),
      opt('scare', '"Somebody should explain to this person how dangerous this neighbourhood is."', 'It usually works. When it does not, it is in the newspapers.'),
      opt('wait', '"Let them talk. Nobody ever closed a card room by talking."', 'True, mostly. The talk goes on.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), cost = Number(x.cost);
      if (k === 'fund') { pay(p, cost); rep(p, 'generosity', 2); if (rng.chance(0.7)) return `The soup kitchen at the settlement house has a new stove and a new roof. ${String(x.name)} preaches against the Prohibition laws now, and the price of coal, and does not come to your corner any more. Your corner is grateful.`; addHeat(p, 3); return `${String(x.name)} took the money, thanked you publicly, by name, and went on preaching. The black cross on the map is now a bigger cross, with your name beside it.`; }
      if (k === 'scare') {
        if (rng.chance(0.55)) { sentiment(c, p, -2, 4); return `Two men in good coats stood on either side of the box for an evening, not saying anything. The next evening there was no box. ${String(x.name)} has taken up a ministry in another city, somewhere quieter.`; }
        addHeat(p, 8); hoodHeat(w, p.hood, 6); sentiment(c, p, -5, 2);
        return `The newspapers had it by Thursday: threats against a reformer on ${mainStreet(w, p)}. There was a photograph of the box, and a bigger crowd, and two detectives from downtown standing at the back of it, looking at the club.`;
      }
      hoodHeat(w, p.hood, 2);
      return `The talking went on through the summer. In the autumn it rained, and the crowds got smaller, and then it was cold, and there was only ${String(x.name)} and the box and three old women. In the spring there may be talking again.`;
    },
  },

  // ------------------------------------------------------------- a loan
  {
    key: 'merchant_loan', where: 'street', stamp: 'A REQUEST', art: 'envelope', every: 30, weight: (c, p) => (p.wealth > price(c.w, 2000) ? 1.4 : 0),
    cast: (c, p) => {
      const m = pickFrom(c, civilians(c.w, p, (q) => ageOf(c.w, q) >= 30 && ageOf(c.w, q) <= 60 && ['shopkeeper', 'baker', 'clerk', 'seamstress'].includes(q.role), 40));
      if (!m) return;
      return { man: m.id, cost: price(c.w, c.rng.int(8, 20) * 100) };
    },
    title: (c, x) => `${per(c, x.man)!.first} ${per(c, x.man)!.last} needs money`,
    text: (c, x) => {
      const m = per(c, x.man)!;
      return `${m.first} ${m.last} ${m.role === 'baker' ? 'has the bakery' : m.role === 'shopkeeper' ? 'has the shop' : 'works'} on ${mainStreet(c.w, me(c))}. The bank downtown will not lend to ${him(m)}, because of where ${he(m)} lives, and how ${he(m)} talks, and what ${his(m)} name is. ${He(m)} needs ${money(Number(x.cost))} for a new oven, or a lease, or a sister's dowry; it does not matter which. ${He(m)} knows what borrowing from your sort of people costs. ${He(m)} has come anyway.`;
    },
    options: (c, x) => [
      off('vig', '"The usual terms. A point a week."', `${money(Number(x.cost))} out. A great deal more back, if ${per(c, x.man)!.first} can pay.`, short(me(c), Number(x.cost))),
      off('friend', '"No interest. Pay me back when you can. And remember who helped you."', `${money(Number(x.cost))} out. A family that owes yours.`, short(me(c), Number(x.cost))),
      opt('no', '"I am not a bank."', 'Free. True.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), m = per(c, x.man), cost = Number(x.cost);
      if (!m || !isAlive(m)) return;
      if (k === 'vig') {
        pay(p, cost);
        if (rng.chance(0.65)) { p.wealth += Math.round(cost * 1.6); dreadOf(c, m, p); return `${m.first} paid, every week, on Friday, for two years: the vig and then the principal. It came out to a great deal more than the oven. ${He(m)} is very polite to you on the street. ${His(m)} children are told to be polite too.`; }
        p.wealth += Math.round(cost * 0.5); wound(w, m, p, 'greedy', 10); rep(p, 'menace', 2);
        return `${m.first} paid for six months and then could not. Your collector was patient once and less patient twice. In the end ${he(m)} signed the business over, and now you own half of a bakery on ${mainStreet(w, p)} and a family that crosses the street when they see you.`;
      }
      if (k === 'friend') { pay(p, cost); grantFavour(c, p, m, 'large', 'lent money without interest when the bank would not'); doFavour(c, p, m, 'small'); if (rng.chance(0.8)) { p.wealth += cost; return `${m.first} paid it back in three years, a little at a time, with a card every Christmas. ${His(m)} family owes yours a great deal, and they know it, and one day you will ask.`; } return `${m.first}'s business failed anyway. ${He(m)} came to tell you in person and offered you ${his(m)} watch. You told ${him(m)} to keep it. ${His(m)} family owes yours more than ever.`; }
      return `${m.first} thanked you for your time and went to the shylock on the avenue instead, the one who works for nobody. You will hear about how that went.`;
    },
  },
]);

function dreadOf(c: Ctx, a: Person, b: Person) { remember(c.w, a.id, b.id, { kind: 'dread', act: 'greedy', w: 6 }); }
void bond; void crew; void esteem; void slight; void mark; void marked;
