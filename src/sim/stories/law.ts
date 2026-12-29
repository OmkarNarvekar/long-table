// The law: the reporter, the detective with something to sell, the grand jury, the clicking telephone, the tax man.
import { holds } from '../fits';
import { jail } from '../prison';
import { yearOf } from '../calendar';
import { addHeat, addOutfitHeat } from '../law';
import { He, he, him, his, nm } from '../text';
import type { Person } from '../types';
import { isJailed, P, remember, type Ctx } from '../world';
import {
  ageOf, bond, civilians, crew, dread, esteem, inLife, isAlive, me, money, note, off, opt, outfitOf, owes, pay, per, pickFrom, price, rep, short,
  slight, standing, stories, variant, vary, wound, year, type Story, type X,
} from './kit';
import { mainStreet } from './flavor';
import { newcomer, somebody } from '../somebody';

const paper = (c: Ctx) => (['the Herald', 'the Courier', 'the Evening Ledger'] as const)[c.w.player.houseId % 3];
const heatOf = (p: Person) => p.heat ?? 0;
/** What a bondsman wants for putting up somebody's bail: a tenth. */
/** Who in the man's own life would telephone at two in the morning: a mother, a wife, or nobody. */
const kinOf = (c: Ctx, q: Person) => {
  const m = P(c.w, q.mother), s = P(c.w, q.spouse);
  return isAlive(m) ? 'mother' : isAlive(s) ? 'wife' : 'nobody';
};
const fee = (x: X) => Math.max(10, Math.round(Number(x.cost) / 100) * 10);
const outfitHeat = (c: Ctx, p: Person, n: number) => addOutfitHeat(outfitOf(c.w, p), n);

export const LAW: Story[] = stories([
  // ------------------------------------------------------------- the reporter
  {
    key: 'reporter', where: 'law', stamp: 'THE PAPERS', art: 'paper', every: 48, weight: (c, p) => (inLife(p) && (heatOf(p) > 15 || p.standing > 30) ? 1.8 : 0),
    cast: (c) => { const q = somebody(c, { roles: ['reporter', 'editor'], age: [20, 70] }); return q && { v: variant(c, 2), who: q.id, name: nm(q), cost: price(c.w, 800) }; },
    title: () => 'A reporter is asking questions',
    text: (c, x) => vary(x, [
      `A reporter from ${paper(c)} named ${String(x.name)} has been on ${mainStreet(c.w, me(c))} all week, buying coffee for old men and asking about you. What you do. Who you know. Where the money for the new car came from. ${String(x.name).split(' ')[0]} wears a hat with a press card in the band, like in the pictures, and is better at the job than the hat. The old men are flattered. One old man has already told the story of your christening twice, and he was not at your christening.`,
      `${String(x.name)} of ${paper(c)} sent a note to the club on newspaper letterhead, asking for an interview. It is a series on "the men who really run the neighbourhoods," and you are in it whether you talk or not. The note ends: "I would prefer to get it right." The bartender read it out loud to the whole room before anybody thought to stop him.`,
    ]),
    options: (c, x) => [
      opt('talk', '"Lunch. My treat. I\'ll tell you the truth. Some of it."', `Your story, your way, if the reporter prints it your way. Cunning ${me(c).skills.cunning}.`),
      off('editor', '"Talk to the editor. Ink costs money. So does a front page."', `${money(Number(x.cost))}. The series may never run.`, short(me(c), Number(x.cost))),
      opt('scare', '"Somebody ought to tell this reporter how dangerous the neighbourhood gets after dark."', 'It might work. If it does not, it is the story.'),
      opt('nothing', '"No comment. Not now, not ever, not at my funeral."', 'The story runs without your side of it. You are in it anyway.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), name = String(x.name), q = per(c, x.who);
      if (k === 'talk') {
        if (q) esteem(w, q, p, 'gave_lunch', 4);
        if (rng.chance(0.4 + p.skills.cunning / 40)) { rep(p, 'honour', 2); addHeat(p, -3); return `You took ${name} to the restaurant with the tablecloths and fed ${name.split(' ')[0]} the veal, and talked for two hours about your mother, the old country, the parish, and the bad men in other boroughs. The article ran on a Sunday under the headline A NEIGHBOURHOOD MAN. Your mother has it framed over the stove. She dusts it more than she dusts the saints.`; }
        addHeat(p, 6); outfitHeat(c, p, 3);
        return `You took ${name} to lunch and talked for two hours, carefully, and picked up the cheque. The article ran on a Sunday. Every word was something you said, in an order you never meant. ${holds(c.w, 'a boss over him') ? 'Your boss read it at breakfast. Nothing has been said about it, and something is said about everything, so it was read twice.' : 'Everybody you know read it at breakfast. Nobody has mentioned it, so they read it twice.'}`;
      }
      if (k === 'editor') { pay(p, Number(x.cost)); if (rng.chance(0.7)) return `The editor had lunch with a man from a laundry company that wanted to advertise, generously, all year. The series on the men who really run the neighbourhoods was postponed, then lost, then never heard of. ${name} covers traffic court now, and drinks ${q ? his(q) : 'a'} lunch at a place on the corner where nobody asks ${q ? him(q) : 'anybody'} anything.`; addHeat(p, 4); return `The editor took the advertising and ran the series anyway, a week later, with a paragraph added at the end about attempts to influence the newspaper. He kept the money, too. You would not have kept the money.`; }
      if (k === 'scare') { if (q) dread(w, q, p, 'threatened', 12); if (rng.chance(0.5)) { rep(p, 'menace', 2); return `${name} came out of the office one night and found two large men leaning on a car, doing nothing. The next night they were back, doing nothing, and one of them was eating an apple. ${name} asked to be moved to the sports desk by Friday, and got it.`; } addHeat(p, 12); outfitHeat(c, p, 6); rep(p, 'menace', 2); return `${name} wrote that too. The two men, the car, the apple. It ran on the front page with a photograph of the car and the licence plate, which some genius at the paper thought was a nice touch. A detective came by the club the next day to ask whose car it was. Nobody could remember. Nobody ever can.`; }
      addHeat(p, 3);
      return `The series ran over four Sundays. You are in the third one, in a paragraph that calls you "a figure well known on ${mainStreet(w, p)}". Your children read it. Your mother read it, and called your aunt, and your aunt called everybody. The man at the newsstand gives you your paper now with two fingers, like it might be hot.`;
    },
  },

  // ------------------------------------------------------------- a detective with something to sell
  {
    key: 'dirty_cop', men: ['cop'], where: 'law', stamp: 'THE LAW', art: 'telephone', every: 48, weight: (c, p) => (inLife(p) ? 1.6 : 0),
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
      return `${who} sat down next to you at the counter of a diner on the far side of the river, ordered the cherry pie, and while he waited for it said he knew where the microphones were, and whose telephones, and which of the men around you had been talking. Quiet, like he was asking you to pass the salt. He would tell you for ${money(Number(x.cost))}. He ate the pie, all of it, with the crust. He left his telephone number on the back of the check.`;
    },
    options: (c, x) => [
      off('buy', '"All right. Talk. And it better be worth the pie."', `${money(Number(x.cost))}. If he is selling the truth, it is worth more than that.`, short(me(c), Number(x.cost))),
      opt('own', '"I don\'t buy information, friend. I buy detectives."', 'A monthly envelope instead: a man of your own, on the inside.'),
      opt('no', '(Leave the check on the counter, and the number with it.)', 'It may be a trap. It may not be.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), d = per(c, x.cop), real = Number(x.real);
      if (k === 'no') return real ? 'You left the check. Three months later a cleaning woman at one of your outfit\'s clubs found a microphone in the back room, behind the radiator, when she went after a dropped earring. It had been there since the spring. Everybody who ever talked in that room has been thinking about it since.' : 'You left the check. He never called again. Maybe he was a straight crook with a pie habit. Maybe he was wearing a wire under the vest. You will think about that every time you eat pie.';
      if (k === 'buy') {
        pay(p, Number(x.cost));
        if (real && rng.chance(0.75)) { outfitHeat(c, p, -10); addHeat(p, -6); standing(p, 3); return `He told you three addresses and a name. The addresses were right. You had the rooms swept, and for a month the men in them talked about baseball and their wives\' sisters, loudly, for whoever was listening. The name you gave to your capo. What happened to the name was not your business, and you did not ask.`; }
        if (rng.chance(0.4)) { addHeat(p, 8); return `He told you three addresses and a name. None of it was true. A week later your conversation at the diner was quoted back to you, word for word, by a man from the District Attorney's office, who thought it was very funny. He did the voice.`; }
        return `He told you three addresses. Two were empty and one was a dentist. He had nothing. He needed the money, the bum. You could have him hurt. You think about it for a while, and then you have another piece of pie yourself.`;
      }
      if (d && isAlive(d)) { if (d.tier !== 'full') { d.tier = 'full'; w.idx?.full.add(d.id); } remember(w, d.id, p.id, { kind: 'debt', act: 'offered_bribe', w: 10 }); }
      outfitHeat(c, p, -4); pay(p, Number(x.cost) / 3);
      return `An envelope goes to a mailbox in Ashgrove on the first of every month now. In return, now and then, the telephone rings at the club and a voice says the name of a street and hangs up. It has been right twice. Twice it paid for the whole year, and the man in the mailbox still wants a raise.`;
    },
  },

  // ------------------------------------------------------------- the grand jury
  {
    key: 'grand_jury', men: ['man'], where: 'law', stamp: 'A SUBPOENA', art: 'court', every: 72, weight: (c, p) => (inLife(p) && year(c.w) >= 1930 ? 1.2 : 0),
    cast: (c, p) => {
      const q = pickFrom(c, crew(c.w, p, (z) => z.rank !== 'associate'));
      if (!q) return;
      return { man: q.id };
    },
    title: () => 'A subpoena',
    text: (c, x) => {
      const q = per(c, x.man)!;
      return `A man in a grey suit put a paper in your hand on the steps of the church, in front of your mother, in front of the priest, in front of a christening party. You are to appear before a grand jury on Tuesday and answer questions about ${q.first} ${q.last}. You are not accused of anything, the paper says. You are a witness. In this neighbourhood, a witness is a man who may be getting ideas.`;
    },
    options: () => [
      opt('fifth', '"On the advice of counsel, I decline to answer." (Say it forty times.)', 'Every time. The newspapers will count how many times.'),
      opt('forget', '"I don\'t recall."', 'Your memory has always been terrible. A judge may take a view.'),
      opt('lie', '"Him? From church. A fine man. Lights a candle every Sunday."', 'Perjury, if they can prove otherwise.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), q = per(c, x.man);
      if (q && isAlive(q)) esteem2(c, q, p);
      if (k === 'fifth') { addHeat(p, 4); standing(p, 2); return `You declined to answer forty-one times, by the newspaper's count, and the newspaper put the number in a headline. The men at the club bought you drinks all night. One of them had it engraved on a cigarette lighter, 41, and now he lights everybody's cigarette whether they want it or not.`; }
      if (k === 'forget') { if (rng.chance(0.3)) { jail(c, p, 1, 'contempt of court'); return 'The judge took a view. Contempt of court. You are to sit in the House of Detention and work on your memory until the grand jury expires or you remember something, whichever comes first. The men at the club say it shows class. They send over cannoli on visiting day, and the guards eat them.'; } standing(p, 2); return `You did not recall. You did not recall his first name, or where you met him, or whether you had ever met him at all. The prosecutor went red from the collar up. A woman in the second row of the jury had to cough into her glove.`; }
      if (rng.chance(0.35)) { addHeat(p, 14); return `You told them ${q?.first ?? 'he'} was a fine man you knew from church. They had a photograph of the two of you at the track. Then they had a second photograph, and a third, from a different day, with the same hat. The prosecutor never said perjury. He just wrote it on his pad where you could read it upside down.`; }
      addHeat(p, 3); standing(p, 2);
      return `You said he was a fine man you knew from church, and kept on about the parish, the bazaar, the new roof, until the prosecutor begged you to stop. Nothing in the record contradicts you. A clerk in the back underlined it anyway, twice.`;
    },
  },

  // ------------------------------------------------------------- the click on the line
  {
    key: 'wiretap', where: 'law', stamp: 'A TELEPHONE CALL', art: 'telephone', every: 48, weight: (c, p) => (inLife(p) && year(c.w) >= 1928 ? 1.4 : 0),
    cast: (c) => ({ cost: price(c.w, 400), real: c.rng.chance(0.6) ? 1 : 0 }),
    title: () => 'The telephone',
    text: () => 'There is a click on the line at the club when you pick up, then a hum, like a man far away breathing through a straw. It has been there a week. Your sister says hers does it too, and your sister\'s line is only good for complaining about your brother-in-law. The telephone company says there is nothing wrong with the telephone. They said it very fast.',
    options: (c, x) => [
      off('sweep', '"Get the little guy who knows about these things. Every wire in the building. Every one."', `${money(Number(x.cost))}. If there is something, you will know.`, short(me(c), Number(x.cost))),
      opt('feed', '"Good. Let them listen. We\'ll give them something to hear."', 'A careful man could send them somewhere very far from where you are. Cunning ' + me(c).skills.cunning + '.'),
      opt('stop', '"Nobody says one word on a telephone again. Not hello. Not goodbye."', 'Business slows down. Nobody goes to prison for a telephone call.'),
    ],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c), real = Number(x.real);
      if (k === 'sweep') { pay(p, Number(x.cost)); if (real) { outfitHeat(c, p, -6); return 'The man who knows about these things found it in the junction box in the cellar, a little thing with wires, no bigger than a cigar. He left it where it was. Now you know which room not to talk in, and they don\'t know you know. He also found a dead mouse, and charged for that too.'; } return 'The man who knows about these things went over every wire in the building and found nothing. He said that if they were any good, he wouldn\'t find anything. Then he charged you for the nothing, and for the ladder.'; }
      if (k === 'feed') {
        if (real && rng.chance(0.4 + p.skills.cunning / 50)) { outfitHeat(c, p, -10); addHeat(p, -4); return `For a month you talked on that telephone about a shipment that did not exist, coming into a pier you never use, on a night you were all at a christening. On the night, forty agents stood on the pier in the rain until dawn, and one of them fell in. It was in nobody's newspaper. It was in every bar from here to the river.`; }
        if (real) { addHeat(p, 6); return 'You talked about a shipment that did not exist. Then, one night, tired, with a drink in you, you talked about one that did. Madonn\'.'; }
        return 'You talked for a month about a shipment that did not exist. Nobody came. Either nobody was listening, or whoever was listening is smarter than you, and you don\'t like that either.';
      }
      for (const m of crew(c.w, p).slice(0, 2)) slight(c.w, m, p, 'kept_waiting', 1);
      p.wealth = Math.max(0, p.wealth - price(c.w, 150));
      return 'From now on everything goes by hand and by mouth, in the back of a car or on a bench by the river in January. It is slow. The men complain about their feet. But nobody in your crew will ever sit in a courtroom and hear a tape of his own voice call the judge\'s mother a name.';
    },
  },

  // ------------------------------------------------------------- the tax man
  {
    key: 'tax_man', where: 'law', stamp: 'THE TREASURY', art: 'paper', every: 96, weight: (c, p) => (p.wealth > price(c.w, 10000) && year(c.w) >= 1930 ? 1.5 : 0),
    cast: (c) => ({ cost: price(c.w, 2500) }),
    title: () => 'A letter from the Treasury',
    text: (c, x) => `The letter is polite and very short, and that is never good. The Bureau of Internal Revenue would like to discuss your income for the last three years, and in particular how a ${me(c).role === 'clerk' ? 'clerk' : 'man of your stated occupation'} came to pay cash for ${year(c.w) < 1950 ? 'a Packard' : 'a Cadillac'} and a house with a fountain. The agent's name is at the bottom. He has a reputation. Men who laughed at him are doing time in Atlanta, and they are not laughing.`,
    options: (c, x) => [
      off('accountant', '"Get me the accountant on Exchange Hill. The one who went to Harvard. The crooked one."', `${money(Number(x.cost))}. Papers will be found that explain everything.`, short(me(c), Number(x.cost))),
      off('pay', '"Pay what they say I owe. Penalties too. Send the man a fruit basket."', `${money(Number(x.cost) * 2)}. Expensive, final, legal.`, short(me(c), Number(x.cost) * 2)),
      opt('fight', '"Let them prove it. Let them come up with a number."', 'They prove things for a living.'),
    ],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c), cost = Number(x.cost);
      if (k === 'accountant') { pay(p, cost); if (rng.chance(0.8)) { addHeat(p, -5); return 'Within a month the accountant from Exchange Hill produced two years of a laundry business you never knew you owned, with receipts, and a photograph of a delivery truck. The agent read every page, slowly, with a wet thumb. Then he closed the file and wrote something on the cover that you could not read upside down.'; } addHeat(p, 8); return 'The accountant produced two years of a laundry business. The agent produced the laundry, which has been a vacant lot with a goat on it since the war. The accountant has stopped returning your calls. His wife says he is in Florida. Nobody goes to Florida in this weather.'; }
      if (k === 'pay') { pay(p, cost * 2); addHeat(p, -10); return 'You paid. The agent shook your hand, which surprised you both, and said he wished more men in your line of work understood arithmetic. You are now a taxpayer in good standing, with a receipt. The men at the club have not stopped laughing. One of them asked to see the receipt and then kissed it.'; }
      if (rng.chance(0.4)) { jail(c, p, 2, 'tax evasion'); return 'They proved it, with a chart. Two years for tax evasion. Not for the things you did. For not giving the government its cut of the things you did. The men at the club say it is the most respectable thing that ever happened to anyone they know, and they are going to send you a cake with a file in it. As a joke.'; }
      addHeat(p, 10);
      return 'They couldn\'t prove it. This time. The agent wrote you a polite letter saying the matter was closed for now. He underlined "for now." He used a ruler.';
    },
  },

  // ------------------------------------------------------------- bail
  {
    key: 'bail', men: ['man'], where: 'law', stamp: 'A TELEPHONE CALL', art: 'telephone', every: 30, weight: (c, p) => (inLife(p) ? 1.4 : 0),
    cast: (c, p) => {
      const q = pickFrom(c, crew(c.w, p, (z) => z.rank === 'associate' || z.rank === 'soldier'));
      if (!q) return;
      return { man: q.id, cost: price(c.w, 1000) };
    },
    title: (c, x) => `${per(c, x.man)!.first} was picked up`,
    text: (c, x) => {
      const q = per(c, x.man)!;
      const k = kinOf(c, q);
      const caller = k === 'mother' ? `${q.first} ${q.last}'s mother telephoned the club at two in the morning, crying in two languages.` : k === 'wife' ? `${q.first} ${q.last}'s wife telephoned the club at two in the morning, very quietly, which was worse.` : `The night sergeant telephoned the club at two in the morning. ${q.first} ${q.last} has nobody of his own to ring, and he gave your number.`;
      return `${caller} They took him out of the bar on ${mainStreet(c.w, me(c))} in handcuffs, for an assault that happened more or less the way they say it did. Bail is ${money(Number(x.cost))}. Until somebody pays it he sits in a cell with a detective who brings him coffee and wants to talk about his future. ${q.first} is ${Math.floor(ageOf(c.w, q))}, and he has never once thought about his future.`;
    },
    options: (c, x) => [
      off('bail', '"Pay it. Tonight. Send the lawyer with the money, and tell him to wear a tie."', `${money(Number(x.cost))}. Out by breakfast. He will remember who came.`, short(me(c), Number(x.cost))),
      off('sign', '"Get the bondsman out of bed. I will sign for him."', `${money(fee(x))} to the bondsman, and your name on the paper. If ${per(c, x.man)!.first} isn't in court on the day, you owe him the rest.`, short(me(c), fee(x))),
      opt('wait', '"A night in a cell never killed anybody. In the morning."', 'Free. A long night, and a detective with coffee.'),
      opt('leave', '"He did it. He can sit. Let him think about it."', 'The rule is the rule. Some rules have consequences.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), q = per(c, x.man);
      if (!q || !isAlive(q)) return;
      if (k === 'bail') { pay(p, Number(x.cost)); owes(w, q, p, 'was_there', 16); bond(w, q, p, 'stood_up', 8); return `${q.first} walked out at six in the morning with his tie in his pocket and the lawyer's hand on his shoulder, and saw your car across the street with the engine running. He did not wave. He didn't have to. ${({ mother: 'His mother lit a candle for you at the early Mass, a big one, forty cents.', wife: 'His wife lit a candle for you at the early Mass, a big one, forty cents.', nobody: 'He has nobody to light a candle, so he says he will do it himself, and he has never done it.' } as Record<string, string>)[kinOf(c, q)]}`; }
      if (k === 'sign') {
        pay(p, fee(x)); owes(w, q, p, 'was_there', 13); bond(w, q, p, 'stood_up', 6);
        if (!rng.chance(0.12)) return `The bondsman came out in his slippers, and you signed where he put his thumb. ${q.first} was home by three. On the day, ${he(q)} was in court twenty minutes early in a borrowed suit, ${kinOf(c, q) === 'nobody' ? 'because he knew whose name was on the paper' : `because ${kinOf(c, q) === 'mother' ? 'his mother' : 'his wife'} had told him whose name was on the paper`}.`;
        pay(p, Math.min(p.wealth * 0.6, Number(x.cost) - fee(x)));
        return `The bondsman came out in his slippers, and you signed where he put his thumb. ${q.first} was home by three. On the day, he slept through it, and the judge did not. The bondsman came round to your door for the rest of it, very politely, with his brother. ${q.first} has offered to pay you back at five dollars a week. He is good for about three weeks.`;
      }
      if (k === 'wait') { if (rng.chance(0.15)) { addHeat(p, 6); return `${q.first} drank the coffee. He swears he never said a word that mattered. He said a few things that did not matter, who drinks where, who drives what, who is sweet on whose sister. A detective can build a house out of what doesn't matter.`; } return `${q.first} sat through the night with the detective and the coffee and said nothing, the way his father taught him. You had him out by ten. He has told the story of the coffee every night this week at the bar, and the detective is now six foot four and cried.`; }
      wound(w, q, p, 'not_there', 18);
      if (rng.chance(0.25)) { addHeat(p, 10); outfitHeat(c, p, 4); return `${q.first} sat for three weeks. Around the second week he stopped waiting for you. The detective with the coffee came to the club in the spring with two other detectives and a warrant, and went straight to the one floorboard, and did not even look around first.`; }
      return `${q.first} sat for three weeks, ${kinOf(c, q) === 'nobody' ? 'until the court gave up on him' : `until ${kinOf(c, q) === 'mother' ? 'his mother' : 'his wife'} sold her rings`}. He never said a word to the cops. He hasn\'t said a word to you since, either, and he looks through you at the bar like you were a window.`;
    },
  },

  // ------------------------------------------------------------- the woman who saw
  {
    key: 'witness_neighbour', women: ['woman'], where: 'law', stamp: 'A WITNESS', art: 'door', every: 48, weight: (c, p) => (inLife(p) && (heatOf(p) > 10 || p.kills > 0) ? 1.4 : 0),
    cast: (c, p) => {
      const q = pickFrom(c, civilians(c.w, p, (z) => ageOf(c.w, z) >= 30, 40));
      if (!q) return;
      return { woman: q.id, cost: price(c.w, 1000) };
    },
    title: (c, x) => `${per(c, x.woman)!.first} ${per(c, x.woman)!.last} saw something`,
    text: (c, x) => {
      const q = per(c, x.woman)!;
      return `${q.first} ${q.last} lives on the second floor across from the alley behind the club, and ${he(q)} was at the window the night of the thing in the alley, with the curtain pulled back the width of an eye. The detectives have been to ${his(q)} door twice. ${He(q)} has told them nothing yet. ${He(q)} has told you nothing either. ${He(q)} looks at the pavement when you pass and crosses ${him(q)}self. ${He(q)} has two children and a husband who drinks.`;
    },
    options: (c, x) => [
      off('help', '"A new apartment in another borough, and money for the move. A fresh start. Nice place. Elevator."', `${money(Number(x.cost))}. ${He(per(c, x.woman)!)} will be grateful and far away.`, short(me(c), Number(x.cost))),
      opt('visit', '"I\'ll pay a call. Bring a cake. Ask after the children, by name."', 'No threat is spoken. None needs to be.'),
      opt('trust', '"Leave her alone. She knows how it is around here."', 'Most people do.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), q = per(c, x.woman);
      if (!q || !isAlive(q)) return;
      if (k === 'help') { pay(p, Number(x.cost)); owes(w, q, p, 'favour_large', 16); addHeat(p, -4); return `${q.first} and the children moved to a building near the park in Northmoor, with an elevator, which the little one rode up and down for a week. The husband followed, eventually, with a suitcase and a hangover. When the detectives came back to the second floor across from the alley, a new family was living there who had never seen anything in their lives.`; }
      if (k === 'visit') { dread(w, q, p, 'threatened', 16); rep(p, 'menace', 2); if (rng.chance(0.85)) return `You sat in ${his(q)} kitchen for half an hour and ate the cake you brought, and asked about the children by name, all of them, and about the school, which you named, and the street they take to get there. ${He(q)} told the detectives on their third visit that ${he(q)} had been asleep. Out cold. Slept like the dead.`; addHeat(p, 12); return `You sat in ${his(q)} kitchen and asked about the children. The next morning ${he(q)} put on ${his(q)} good coat, took the children downtown, and told the detectives about the alley, and about the cake. There is a policeman on ${his(q)} door now, eating ${his(q)} bread.`; }
      if (rng.chance(0.75)) return `${q.first} told the detectives ${he(q)} had been asleep, that ${he(q)} sleeps very soundly, and shut the door in their faces. You sent nothing. A person like that you remember at Christmas.`;
      addHeat(p, 10);
      return `${q.first} told the detectives nothing for a month. Then ${his(q)} husband, drunk, told them for ${him(q)}, for the reward, and said it twice so they could write it down. There is a statement now, with a signature on it, in a file. His signature, which wobbles.`;
    },
  },

  // ------------------------------------------------------------- the boy from the block who went federal
  {
    key: 'old_friend_fed', men: ['who'], where: 'law', stamp: 'A QUIET WORD', art: 'bar', every: 120, weight: (c, p) => (inLife(p) && year(c.w) >= 1935 ? 0.9 : 0),
    // a federal man of about his own age, or one who has just been posted home
    cast: (c, p) => { const mine = ageOf(c.w, p); if (p.sex !== 'm' || mine < 25 || mine > 60) return undefined; const q = somebody(c, { sex: 'm', roles: ['agent'], age: [mine - 3, mine + 3] }) ?? newcomer(c, { role: 'agent', heritage: p.heritage, years: Math.floor(mine), hood: p.hood }); return { who: q.id, name: nm(q), v: variant(c, 2) }; },
    title: (c, x) => String(x.name),
    text: (c, x) => `${String(x.name)} grew up on your block. You played stickball in the same street until he was sent to the Jesuits and you were sent to work. He came back last year as a federal agent, and this week he slid onto the stool next to you at the lunch counter on ${mainStreet(c.w, me(c))} like it was ${yearOf(me(c).born + 3653)} and you were both ten and the ball had gone down the sewer. He asked about your mother. He asked about nothing else. He said he'd be there again Thursday, same stool, and he paid for your coffee.`,
    options: () => [
      opt('cut', '(Get up and walk out. Never sit at that counter again.)', 'The block will see you walk out on him. So will he.'),
      opt('thursday', '(Go on Thursday.)', 'He wants something, or he is giving something. You will find out which, and somebody will see you finding out.'),
      opt('tell', '"Tell the boss there\'s a fed eating lunch next to me."', 'Correct. Also an admission that a fed thinks you are worth sitting with.'),
    ],
    resolve: (c, x, k) => {
      const { w, rng } = c;
      const p = me(c), name = String(x.name), q = per(c, x.who);
      if (k === 'thursday' && q) esteem(w, q, p, 'gave_lunch', 4);
      if (k === 'cut') { if (q) slight(w, q, p, 'cut_dead', 5); rep(p, 'honour', 1); return `You put down a dime for the coffee and left. ${name.split(' ')[0]} watched you go and finished his sandwich. It was the right thing to do. It still felt like leaving your own hat on the counter, with the old street under it.`; }
      if (k === 'tell') { standing(p, 2); const b = outfitOf(w, p)?.boss; if (b !== undefined) remember(w, b, p.id, { kind: 'esteem', act: 'warned_boss', w: 6 }); return `The boss heard you out and nodded and said it was good of you to come to him. Then he asked you twice if there was anything else. Anything at all. A man from the crew drives you everywhere now, a big quiet fellow who eats a lot of nuts. You have not decided whether he is there to protect you.`; }
      if (rng.chance(0.5)) { addHeat(p, 6); return `On Thursday he talked about stickball, and the Jesuits, and his wife\'s cooking, and on the way out he said that when it comes, and it is coming, a man who already talked to somebody he trusts has choices, and a man who didn\'t has none. He left his card under your saucer. You burned it in the ashtray. You remember the number. Of course you do. You never forget a number.`; }
      addHeat(p, 10); standing(p, -3);
      return `On Thursday you had lunch with ${name.split(' ')[0]} and talked about stickball. Somebody from the outfit was at the end of the counter, behind a newspaper, with a sandwich he never touched. By Friday, people at the club were breaking off in the middle of their sentences when you came in. A man asked about the weather. In March.`;
    },
  },

  // ------------------------------------------------------------- the lineup
  {
    key: 'lineup', where: 'law', stamp: 'PICKED UP', art: 'court', every: 60, weight: (c, p) => (inLife(p) && heatOf(p) > 20 ? 1.5 : 0),
    cast: (c) => ({ v: variant(c, 2) }),
    title: () => 'The lineup',
    text: () => 'They picked you up outside the barber\'s with a hot towel still on your neck, drove you downtown, and stood you in a row of six men under a white light, holding a card with a number on it. Behind the glass somebody is looking at you. A shopkeeper, the detectives say, who saw a face. You can feel him looking. You know which shop. You still owe him for the cigars.',
    options: (c) => [
      opt('stare', '(Look straight at the glass. Give him the whole face, nice and slow.)', `Menace ${me(c).rep.menace}. A man behind glass is still a man.`),
      opt('down', '(Look at the floor, like the other five.)', 'Nothing to remember.'),
      opt('lawyer', '"I want my lawyer. I want him before anybody looks at anything, including me."', 'Slow and legal. The lawyer will have things to say about the other five men.'),
    ],
    resolve: (c, x, k) => {
      const { rng } = c;
      const p = me(c);
      if (k === 'stare') { if (rng.chance(0.5 + p.rep.menace / 200)) { rep(p, 'menace', 2); return 'The shopkeeper looked a long time, the detective said afterwards, and then said he wasn\'t sure. He said it twice. Then he said he would like to go home, please, to his wife. They let you go at midnight and you gave the desk sergeant your regards.'; } addHeat(p, 10); return 'The shopkeeper looked at you a long time, and then said, in a very small voice, "Number four." You were number four. He also told them you stared at him, and they wrote that down too, in ink.'; }
      if (k === 'lawyer') { pay(p, price(c.w, 300)); addHeat(p, 2); return 'The lawyer arrived in forty minutes and spent ten of them pointing out that the other five men in the lineup were policemen, two of them still in the police shoes. There was no lineup. There was a joke, and the joke was on the department. They let you go at nine.'; }
      if (rng.chance(0.65)) return 'You looked at the floor like the others. The shopkeeper said it could have been number four, or number two, he couldn\'t say, he was very sorry, the light was very bright. You were home for dinner. Your wife had made the baked ziti and said nothing, loudly.';
      addHeat(p, 8); return 'You looked at the floor. The shopkeeper said "Number four" without even breathing in first. Your lawyer says it means nothing in court. Your lawyer gets paid to say that, and he said it twice.';
    },
  },
]);

function esteem2(c: Ctx, a: Person, b: Person) { remember(c.w, a.id, b.id, { kind: 'esteem', act: 'stood_up', w: 8 }); }
void him; void nm; void note; void wound; void rep;
