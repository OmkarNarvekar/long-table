// The law: the reporter, the detective with something to sell, the grand jury, the clicking telephone, the tax man.
import { jail } from '../prison';
import { yearOf } from '../calendar';
import { addHeat, addOutfitHeat } from '../law';
import { He, he, him, his, nm } from '../text';
import type { Person } from '../types';
import { isJailed, remember, type Ctx } from '../world';
import {
  ageOf, bond, civilians, crew, dread, inLife, isAlive, me, money, note, off, opt, outfitOf, owes, pay, per, pickFrom, price, rep, short,
  slight, standing, stories, variant, vary, wound, year, type Story,
} from './kit';
import { mainStreet } from './flavor';

const paper = (c: Ctx) => (['the Herald', 'the Courier', 'the Evening Ledger'] as const)[c.w.player.houseId % 3];
const heatOf = (p: Person) => p.heat ?? 0;
const outfitHeat = (c: Ctx, p: Person, n: number) => addOutfitHeat(outfitOf(c.w, p), n);

export const LAW: Story[] = stories([
  // ------------------------------------------------------------- the reporter
  {
    key: 'reporter', where: 'law', stamp: 'THE PAPERS', art: 'paper', every: 48, weight: (c, p) => (inLife(p) && (heatOf(p) > 15 || p.standing > 30) ? 1.8 : 0),
    cast: (c) => ({ v: variant(c, 2), name: c.rng.pick(['Walter Brandt', 'Nora Tierney', 'Sam Levitt', 'Grace Whitlow', 'Frank Ocasio']), cost: price(c.w, 800) }),
    title: () => 'A reporter is asking questions',
    text: (c, x) => vary(x, [
      `A reporter from ${paper(c)} named ${String(x.name)} has been on ${mainStreet(c.w, me(c))} all week, buying coffee for old men and asking about you: what you do, who you know, where the money for the new car came from. ${String(x.name).split(' ')[0]} is polite, patient, and very good at it. The old men are flattered. Some of them have been talking.`,
      `${String(x.name)} of ${paper(c)} sent a note to the club, on newspaper letterhead, asking for an interview: a series on "the men who really run the neighbourhoods," and you are to be in it, whether you talk or not. The note ends: "I would prefer to get it right."`,
    ]),
    options: (c, x) => [
      opt('talk', '"Lunch. My treat. I will tell the truth, some of it."', `Your story, your way. The reporter may print it your way. Cunning ${me(c).skills.cunning}.`),
      off('editor', '"Talk to the editor. Advertising is expensive, and so is coal for the presses."', `${money(Number(x.cost))}. The series may never run.`, short(me(c), Number(x.cost))),
      opt('scare', '"Somebody should tell this reporter how dangerous the neighbourhood is at night."', 'It might work. If it does not, it is the story.'),
      opt('nothing', '"No comment. Ever."', 'The story runs without you in it, except where you are.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), name = String(x.name);
      if (k === 'talk') {
        if (rng.chance(0.4 + p.skills.cunning / 40)) { rep(p, 'honour', 2); addHeat(p, -3); return `You took ${name} to the restaurant with the tablecloths and talked for two hours about your mother, the old country, the parish, and the bad men in other boroughs. The article ran on a Sunday under the headline A NEIGHBOURHOOD MAN. Your mother has it framed.`; }
        addHeat(p, 6); outfitHeat(c, p, 3);
        return `You took ${name} to lunch and talked for two hours, carefully. The article ran on a Sunday, every word of it accurate, arranged in an order you had not intended. Your boss read it at breakfast. He has not said anything about it, which is how you know he read it twice.`;
      }
      if (k === 'editor') { pay(p, Number(x.cost)); if (rng.chance(0.7)) return `The editor had lunch with a man from a laundry company that wanted to advertise, generously, all year. The series about the men who really run the neighbourhoods was postponed, and then forgotten. ${name} is covering the courts now, and drinks.`; addHeat(p, 4); return `The editor took the advertising and ran the series anyway, a week later, with a paragraph added at the end about attempts to influence the newspaper. He kept the money. Editors are not stupid.`; }
      if (k === 'scare') { if (rng.chance(0.5)) { rep(p, 'menace', 2); return `${name} came out of the office one night and found two large men leaning on a car, doing nothing. The next night they were there again, doing nothing. ${name} asked to be moved to the sports desk, and was.`; } addHeat(p, 12); outfitHeat(c, p, 6); rep(p, 'menace', 2); return `${name} wrote that too: the two men, the car, the nothing. It ran on the front page with a photograph of the car, and the licence plate. A detective came by the club the next day to ask whose car it was.`; }
      addHeat(p, 3);
      return `The series ran over four Sundays. You are in the third one, in a paragraph that calls you "a figure well known on ${mainStreet(w, p)}". Your children read it. Your mother read it. The man at the newsstand gave you a look you have not had from him before.`;
    },
  },

  // ------------------------------------------------------------- a detective with something to sell
  {
    key: 'dirty_cop', where: 'law', stamp: 'THE LAW', art: 'telephone', every: 48, weight: (c, p) => (inLife(p) ? 1.6 : 0),
    cast: (c, p) => {
      const { w } = c;
      const d = pickFrom(c, (() => { const out: Person[] = []; for (const id of w.idx?.alive ?? []) { const q = w.people[id]; if (q.role === 'detective' && !isJailed(w, q)) out.push(q); if (out.length > 20) break; } return out; })());
      const case_ = (w.cases ?? []).find((cs) => cs.outfit === p.outfitId && cs.phase !== 'closed');
      return { cop: d?.id ?? '', real: case_ ? 1 : 0, cost: price(w, 1500) };
    },
    title: () => 'A detective with something to sell',
    text: (c, x) => {
      const d = per(c, x.cop);
      const who = d ? `Detective ${d.first} ${d.last}` : 'A detective from downtown';
      return `${who} sat down next to you at the counter of a diner on the far side of the river, ordered pie, and while he was waiting for it said that he knows where the microphones are, and whose telephones, and which of the men around you has been talking. He would tell you, for ${money(Number(x.cost))}. He finished his pie. He left his telephone number written on the check.`;
    },
    options: (c, x) => [
      off('buy', '"All right. Tell me."', `${money(Number(x.cost))}. If he is selling the truth, it is worth more than that.`, short(me(c), Number(x.cost))),
      opt('own', '"I do not buy information. I buy detectives."', 'A monthly envelope instead: a man of your own, on the inside.'),
      opt('no', '(Leave the check on the counter.)', 'It may be a trap. It may not be.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), d = per(c, x.cop), real = Number(x.real);
      if (k === 'no') return real ? 'You left the check. Three months later a microphone was found in the back room of a club belonging to your outfit, by accident, by a cleaner. It had been there since the spring.' : 'You left the check. He did not call again. Maybe he was what he said he was. Maybe he was wearing one himself.';
      if (k === 'buy') {
        pay(p, Number(x.cost));
        if (real && rng.chance(0.75)) { outfitHeat(c, p, -10); addHeat(p, -6); standing(p, 3); return `He told you three addresses and a name. The addresses were right: you had the rooms swept and the men talked about baseball in them for a month, for the benefit of whoever was listening. The name you gave to your capo. What happened then was not your business.`; }
        if (rng.chance(0.4)) { addHeat(p, 8); return `He told you three addresses and a name. None of it was true. A week later your conversation at the diner was quoted back to you, word for word, by a man from the District Attorney's office, who seemed to find it funny.`; }
        return `He told you three addresses. Two were empty, one was a dentist. He had nothing; he needed the money. You could have him hurt. You think about it.`;
      }
      if (d && isAlive(d)) { if (d.tier !== 'full') { d.tier = 'full'; w.idx?.full.add(d.id); } remember(w, d.id, p.id, { kind: 'debt', act: 'offered_bribe', w: 10 }); }
      outfitHeat(c, p, -4); pay(p, Number(x.cost) / 3);
      return `An envelope goes to a mailbox in Ashgrove on the first of every month now. In return, sometimes, the telephone rings at the club and a voice says the name of a street and hangs up. It has been right twice. It has been worth it twice.`;
    },
  },

  // ------------------------------------------------------------- the grand jury
  {
    key: 'grand_jury', where: 'law', stamp: 'A SUBPOENA', art: 'court', every: 72, weight: (c, p) => (inLife(p) && year(c.w) >= 1930 ? 1.2 : 0),
    cast: (c, p) => {
      const q = pickFrom(c, crew(c.w, p, (z) => z.rank !== 'associate'));
      if (!q) return;
      return { man: q.id };
    },
    title: () => 'A subpoena',
    text: (c, x) => {
      const q = per(c, x.man)!;
      return `A man in a grey suit put a paper in your hand on the steps of the church, in front of your mother. You are to appear before a grand jury on Tuesday, to answer questions about ${q.first} ${q.last}. You are not accused of anything, the paper says. You are a witness. In this neighbourhood, that is worse.`;
    },
    options: () => [
      opt('fifth', '"On the advice of counsel, I decline to answer."', 'Every time. The newspapers will count how many times.'),
      opt('forget', '"I do not recall."', 'Your memory has always been terrible. A judge may take a view on that.'),
      opt('lie', '"I know him from church. A fine man."', 'Perjury, if they can prove otherwise.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), q = per(c, x.man);
      if (q && isAlive(q)) esteem2(c, q, p);
      if (k === 'fifth') { addHeat(p, 4); standing(p, 2); return `You declined to answer forty-one times, by the newspaper's count. They printed the number in a headline. The men at the club bought you drinks, and one of them had it engraved on a cigarette lighter: 41.`; }
      if (k === 'forget') { if (rng.chance(0.3)) { jail(c, p, 1, 'contempt of court'); return 'The judge took a view. Contempt of court: you are to remember things in the House of Detention until the grand jury expires, or you remember, whichever comes first. The men say it shows class.'; } standing(p, 2); return `You did not recall. You did not recall his first name, or where you met him, or whether you had ever met him at all. The prosecutor was very patient. The jury, you noticed, was trying not to laugh.`; }
      if (rng.chance(0.35)) { addHeat(p, 14); return `You told them ${q?.first ?? 'he'} was a fine man you knew from church. They had a photograph of the two of you at the track, and a second photograph, and a third. The word perjury was not said aloud. It was written down.`; }
      addHeat(p, 3); standing(p, 2);
      return `You said he was a fine man you knew from church, and talked about the parish for ten minutes until the prosecutor stopped you. Nothing in the record contradicts you. Somewhere a clerk underlined it anyway.`;
    },
  },

  // ------------------------------------------------------------- the click on the line
  {
    key: 'wiretap', where: 'law', stamp: 'A TELEPHONE CALL', art: 'telephone', every: 48, weight: (c, p) => (inLife(p) && year(c.w) >= 1928 ? 1.4 : 0),
    cast: (c) => ({ cost: price(c.w, 400), real: c.rng.chance(0.6) ? 1 : 0 }),
    title: () => 'The telephone',
    text: () => 'There is a click on the line at the club when you pick up, and a little hum, as if somebody far away were breathing through a straw. It has been there for a week. Your sister says hers does it too. The telephone company says there is nothing wrong with the telephone.',
    options: (c, x) => [
      off('sweep', '"Get the man who knows about these things. Go over every wire in the building."', `${money(Number(x.cost))}. If there is something, you will know.`, short(me(c), Number(x.cost))),
      opt('feed', '"Good. Let them listen. We will give them something to hear."', 'A careful man could send them somewhere very far from where you are. Cunning ' + me(c).skills.cunning + '.'),
      opt('stop', '"Nobody says anything on a telephone again. Ever."', 'Business slows down. Nobody goes to prison for a telephone call.'),
    ],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c), real = Number(x.real);
      if (k === 'sweep') { pay(p, Number(x.cost)); if (real) { outfitHeat(c, p, -6); return 'The man who knows about these things found it inside the junction box in the cellar, a little thing with wires the size of a cigar. He left it where it was. Now you know which room not to talk in, and they do not know you know.'; } return 'The man who knows about these things went over every wire in the building and found nothing, and said that if they were good, he would not find anything, and charged you anyway.'; }
      if (k === 'feed') {
        if (real && rng.chance(0.4 + p.skills.cunning / 50)) { outfitHeat(c, p, -10); addHeat(p, -4); return `For a month you talked on that telephone about a shipment that did not exist, coming into a pier you do not use, on a night you were all at a christening. On the night, forty agents waited on the pier in the rain until dawn. It was in nobody's newspaper. It was in everybody's conversation.`; }
        if (real) { addHeat(p, 6); return 'You talked about a shipment that did not exist. Unfortunately you also talked, one night when you were tired, about one that did.'; }
        return 'You talked for a month about a shipment that did not exist. Nobody came. Either nobody was listening, or the people who were listening were cleverer than you.';
      }
      for (const m of crew(c.w, p).slice(0, 2)) slight(c.w, m, p, 'kept_waiting', 1);
      p.wealth = Math.max(0, p.wealth - price(c.w, 150));
      return 'From now on everything goes by hand, in person, in the back of a car or on a bench by the river. It is slow. The men complain. Nobody in your crew will ever be played a tape of his own voice in a courtroom.';
    },
  },

  // ------------------------------------------------------------- the tax man
  {
    key: 'tax_man', where: 'law', stamp: 'THE TREASURY', art: 'paper', every: 96, weight: (c, p) => (p.wealth > price(c.w, 10000) && year(c.w) >= 1930 ? 1.5 : 0),
    cast: (c) => ({ cost: price(c.w, 2500) }),
    title: () => 'A letter from the Treasury',
    text: (c, x) => `The letter is polite and very short. The Bureau of Internal Revenue would like to discuss your income for the last three years, and specifically how a ${me(c).role === 'clerk' ? 'clerk' : 'man of your stated occupation'} came to pay cash for ${year(c.w) < 1950 ? 'a Packard' : 'a Cadillac'} and a house. The agent's name is at the bottom. He has a reputation. Men who laughed at him are doing time in Atlanta.`,
    options: (c, x) => [
      off('accountant', '"Get me the accountant on Exchange Hill. The one who went to Harvard."', `${money(Number(x.cost))}. Papers will be found that explain everything.`, short(me(c), Number(x.cost))),
      off('pay', '"Pay what they say I owe. And penalties. And thank them."', `${money(Number(x.cost) * 2)}. Expensive, final, legal.`, short(me(c), Number(x.cost) * 2)),
      opt('fight', '"Let them prove it."', 'They prove things for a living.'),
    ],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c), cost = Number(x.cost);
      if (k === 'accountant') { pay(p, cost); if (rng.chance(0.8)) { addHeat(p, -5); return 'The accountant from Exchange Hill produced, within a month, two years of a laundry business you did not know you owned, with receipts. The agent read them all, slowly, and closed the file, and wrote something on the cover that you could not read upside down.'; } addHeat(p, 8); return 'The accountant produced two years of a laundry business. The agent produced the laundry, which had been a vacant lot since the war. The accountant has stopped returning your calls.'; }
      if (k === 'pay') { pay(p, cost * 2); addHeat(p, -10); return 'You paid. The agent shook your hand, which surprised you both, and said he wished more men in your line of work understood arithmetic. You are now a taxpayer in good standing. The men at the club think this is the funniest thing they have ever heard.'; }
      if (rng.chance(0.4)) { jail(c, p, 2, 'tax evasion'); return 'They proved it, with a chart. Two years, for tax evasion: not for anything you did, only for not paying the government its share of it. The men at the club say it is the most respectable thing that has ever happened to anybody they know.'; }
      addHeat(p, 10);
      return 'They could not prove it, this time. The agent wrote you a polite letter saying the matter was closed for now. "For now" was underlined.';
    },
  },

  // ------------------------------------------------------------- bail
  {
    key: 'bail', where: 'law', stamp: 'A TELEPHONE CALL', art: 'telephone', every: 30, weight: (c, p) => (inLife(p) ? 1.4 : 0),
    cast: (c, p) => {
      const q = pickFrom(c, crew(c.w, p, (z) => z.rank === 'associate' || z.rank === 'soldier'));
      if (!q) return;
      return { man: q.id, cost: price(c.w, 1000) };
    },
    title: (c, x) => `${per(c, x.man)!.first} was picked up`,
    text: (c, x) => {
      const q = per(c, x.man)!;
      return `${q.first} ${q.last}'s mother telephoned the club at two in the morning. They took him from the bar on ${mainStreet(c.w, me(c))} in handcuffs, for an assault that happened, more or less, the way they say it did. Bail is ${money(Number(x.cost))}. Until it is paid he is in a cell with a detective who brings him coffee and talks to him about his future. ${q.first} is ${Math.floor(ageOf(c.w, q))}.`;
    },
    options: (c, x) => [
      off('bail', '"Pay it. Tonight. And send the lawyer with the money."', `${money(Number(x.cost))}. Out by breakfast. He will remember who came.`, short(me(c), Number(x.cost))),
      opt('wait', '"A night in a cell never hurt anybody. In the morning."', 'Free. A long night, and a detective with coffee.'),
      opt('leave', '"He did it. He can sit."', 'The rule is the rule. Some rules have consequences.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), q = per(c, x.man);
      if (!q || !isAlive(q)) return;
      if (k === 'bail') { pay(p, Number(x.cost)); owes(w, q, p, 'was_there', 16); bond(w, q, p, 'stood_up', 8); return `${q.first} walked out at six in the morning with his tie in his pocket and the lawyer's hand on his shoulder, and saw your car across the street. He did not wave. He did not have to. His mother lit a candle for you at the early Mass.`; }
      if (k === 'wait') { if (rng.chance(0.15)) { addHeat(p, 6); return `${q.first} drank the coffee. He did not say anything that mattered, he swears. He said a few things that did not matter, about who drinks where and who drives what. Detectives can make a great deal out of what does not matter.`; } return `${q.first} sat through the night with the detective and the coffee and said nothing, as he was taught. You had him out by ten. He has been telling the story of the coffee all week, at the bar, and getting better at it.`; }
      wound(w, q, p, 'not_there', 18);
      if (rng.chance(0.25)) { addHeat(p, 10); outfitHeat(c, p, 4); return `${q.first} sat for three weeks. Then he stopped waiting for you. The detective with the coffee came to the club in the spring with two other detectives and a warrant, and knew exactly which floorboard to lift.`; }
      return `${q.first} sat for three weeks until his mother sold her rings. He has not said a word to anybody, and he has not said a word to you either, since.`;
    },
  },

  // ------------------------------------------------------------- the woman who saw
  {
    key: 'witness_neighbour', where: 'law', stamp: 'A WITNESS', art: 'door', every: 48, weight: (c, p) => (inLife(p) && (heatOf(p) > 10 || p.kills > 0) ? 1.4 : 0),
    cast: (c, p) => {
      const q = pickFrom(c, civilians(c.w, p, (z) => ageOf(c.w, z) >= 30, 40));
      if (!q) return;
      return { woman: q.id, cost: price(c.w, 1000) };
    },
    title: (c, x) => `${per(c, x.woman)!.first} ${per(c, x.woman)!.last} saw something`,
    text: (c, x) => {
      const q = per(c, x.woman)!;
      return `${q.first} ${q.last} lives on the second floor across from the alley behind the club, and ${he(q)} was at the window the night of the thing in the alley. The detectives have been to ${his(q)} door twice. ${He(q)} has not said anything to them yet. ${He(q)} has not said anything to you, either; ${he(q)} looks at the pavement when you pass. ${He(q)} has two children and a husband who drinks.`;
    },
    options: (c, x) => [
      off('help', '"A new apartment in another borough, and money for the move. A fresh start."', `${money(Number(x.cost))}. ${He(per(c, x.woman)!)} will be grateful and far away.`, short(me(c), Number(x.cost))),
      opt('visit', '"I will pay a call, and bring a cake, and ask about the children."', 'No threat is spoken. None needs to be.'),
      opt('trust', '"Leave the woman alone. She knows how it is here."', 'Most people do.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), q = per(c, x.woman);
      if (!q || !isAlive(q)) return;
      if (k === 'help') { pay(p, Number(x.cost)); owes(w, q, p, 'favour_large', 16); addHeat(p, -4); return `${q.first} and the children moved to a building near the park in Northmoor, with an elevator. The husband went too, eventually. When the detectives came back to the second floor across from the alley, a new family was living there who had not seen anything at all.`; }
      if (k === 'visit') { dread(w, q, p, 'threatened', 16); rep(p, 'menace', 2); if (rng.chance(0.85)) return `You sat in ${his(q)} kitchen for half an hour and ate cake and asked about the children by name, all of them, and about the school, which you named, and the route they walk. ${He(q)} told the detectives on their third visit that ${he(q)} had been asleep.`; addHeat(p, 12); return `You sat in ${his(q)} kitchen and asked about the children. The next morning ${he(q)} went downtown with the children and told the detectives about the alley, and about the cake. There is a policeman on ${his(q)} door now.`; }
      if (rng.chance(0.75)) return `${q.first} told the detectives ${he(q)} had been asleep, and that ${he(q)} sleeps very soundly, and closed the door. You sent nothing. You will not forget it.`;
      addHeat(p, 10);
      return `${q.first} did not tell the detectives anything for a month. Then ${his(q)} husband, drunk, told them for ${him(q)}, for a reward. There is a statement now, with a signature on it, in a file.`;
    },
  },

  // ------------------------------------------------------------- the boy from the block who went federal
  {
    key: 'old_friend_fed', where: 'law', stamp: 'A QUIET WORD', art: 'bar', every: 120, weight: (c, p) => (inLife(p) && year(c.w) >= 1935 ? 0.9 : 0),
    cast: (c, p) => ({ name: c.rng.pick(['Danny Corcoran', 'Eddie Marchetti', 'Joe Feldman', 'Ray Santos', 'Tommy Breen']), v: variant(c, 2) }),
    title: (c, x) => String(x.name),
    text: (c, x) => `${String(x.name)} grew up on your block. You played stickball in the same street until he was sent to the Jesuits and you were sent to work. He came back last year as a federal agent, and this week he sat down across from you at the lunch counter on ${mainStreet(c.w, me(c))} as if it were ${yearOf(me(c).born + 3653)} and you were both ten. He asked about your mother. He did not ask about anything else. He said he would be there again on Thursday.`,
    options: () => [
      opt('cut', '(Get up and leave. Never sit at that counter again.)', 'The block will see you walk out on him. So will he.'),
      opt('thursday', '(Go on Thursday.)', 'He wants something, or he is giving something. You will find out which, and somebody will see you finding out.'),
      opt('tell', '"Tell the boss that a fed is sitting at my lunch counter."', 'Correct. Also an admission that a fed thinks you are worth sitting with.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), name = String(x.name);
      if (k === 'cut') { rep(p, 'honour', 1); return `You put down a dime for the coffee and left. ${name.split(' ')[0]} watched you go and finished his sandwich. It was the right thing to do. It felt like leaving a piece of the old street on the counter.`; }
      if (k === 'tell') { standing(p, 2); const b = outfitOf(w, p)?.boss; if (b !== undefined) remember(w, b, p.id, { kind: 'esteem', act: 'warned_boss', w: 6 }); return `The boss heard you out and nodded and said that it was good of you to tell him, and asked you twice whether there was anything else. A man in the crew drives you everywhere now. You have not decided whether he is there to protect you.`; }
      if (rng.chance(0.5)) { addHeat(p, 6); return `On Thursday he talked about stickball, and the Jesuits, and his wife, and on the way out he said that when it comes, and it is coming, a man who has already talked to somebody he trusts has choices, and a man who has not has none. He left his card under your saucer. You burned it. You remember the number.`; }
      addHeat(p, 10); standing(p, -3);
      return `On Thursday you had lunch with ${name.split(' ')[0]} and talked about stickball. Somebody from the outfit was at the end of the counter. By Friday, people at the club were not finishing their sentences when you came in.`;
    },
  },

  // ------------------------------------------------------------- the lineup
  {
    key: 'lineup', where: 'law', stamp: 'PICKED UP', art: 'court', every: 60, weight: (c, p) => (inLife(p) && heatOf(p) > 20 ? 1.5 : 0),
    cast: (c) => ({ v: variant(c, 2) }),
    title: () => 'The lineup',
    text: () => 'They picked you up outside the barber\'s and drove you downtown and stood you in a row of six men under a white light, holding a card with a number on it. Behind the glass somebody is looking at you: a shopkeeper, the detectives say, who saw a face. You can feel the shopkeeper looking. You know which shop.',
    options: (c) => [
      opt('stare', '(Look straight at the glass. Let him see your face, all of it.)', `Menace ${me(c).rep.menace}. A man behind glass is still a man.`),
      opt('down', '(Look at the floor, like the others.)', 'Nothing to remember.'),
      opt('lawyer', '"I want my lawyer, and I want him before anybody looks at anything."', 'Slow and legal. The lawyer will have things to say about the other five men.'),
    ],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c);
      if (k === 'stare') { if (rng.chance(0.5 + p.rep.menace / 200)) { rep(p, 'menace', 2); return 'The shopkeeper looked for a long time, the detective said afterwards, and then he said he was not sure. He said it twice. Then he said he would like to go home. They let you go at midnight.'; } addHeat(p, 10); return 'The shopkeeper looked at you for a long time, and then said, very quietly, "Number four." You were number four. He also told them that you stared at him, and they wrote that down too.'; }
      if (k === 'lawyer') { pay(p, price(c.w, 300)); addHeat(p, 2); return 'The lawyer arrived in forty minutes, and spent ten of them pointing out that the other five men in the lineup were policemen, two of them in police shoes. There was no lineup. They let you go at nine.'; }
      if (rng.chance(0.65)) return 'You looked at the floor, as the others did. The shopkeeper said it could have been number four, or number two, and he was very sorry, and the light was very bright. You were home for dinner.';
      addHeat(p, 8); return 'You looked at the floor. The shopkeeper said, "Number four," with no hesitation at all. Your lawyer says it means nothing in court. Your lawyer is paid to say that.';
    },
  },
]);

function esteem2(c: Ctx, a: Person, b: Person) { remember(c.w, a.id, b.id, { kind: 'esteem', act: 'stood_up', w: 8 }); }
void him; void nm; void note; void wound; void rep;
