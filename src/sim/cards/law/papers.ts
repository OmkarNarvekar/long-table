// What comes on paper and over the wire: the reporter, the detective with something to sell, the grand jury, the clicking telephone, the tax man.
import { jail } from '../../prison';
import { remember } from '../../world';
import { known } from '../../somebody';
import { crew, inLife, price, year } from '../../scenekit';
import { NotePart, ReasonPart, SumPart } from '../../directors/parts';
import { EVENT, Offer } from '../formula';
import { Mates, Office } from '../people';
import { Dread, Esteem, Gain, Heat, Name, Pay, Slight, Standing } from '../results';
import { costs } from '../scene';
import { outfitHeat, scene, spend } from './kit';

const reporter = scene('reporter', {
  mood: 'tense', size: 0.45,
  formula: new Offer('who'),
  stamp: 'THE PAPERS', art: 'paper', every: 48, weight: (s) => (inLife(s.you) && ((s.you.heat ?? 0) > 15 || s.you.standing > 30) ? 1.8 : 0),
  cast: { who: new Office(['reporter', 'editor'], { age: [20, 70], life: false }), cost: costs(800) },
  title: `A reporter is asking questions`,
  words: [
    `A reporter from {lawpaper} named {who.full} has been on {street} all week, buying coffee for old men and asking about you. What you do. Who you know. Where the money for the new car came from. {who} wears a hat with a press card in the band, like in the pictures, and is better at the job than the hat. The old men are flattered. One old man has already told the story of your christening twice, and he was not at your christening.`,
    `{who.full} of {lawpaper} sent a note to the club on newspaper letterhead, asking for an interview. It is a series on "the men who really run the neighbourhoods," and you are in it whether you talk or not. The note ends: "I would prefer to get it right." The bartender read it out loud to the whole room before anybody thought to stop him.`,
  ],
  answers: {
    talk: {
      is: 'take', say: `"Lunch. My treat. I'll tell you the truth. Some of it."`, hint: `Your story, your way, if the reporter prints it your way. Cunning {lawcunning}.`,
      does: [new Esteem('who', 'gave_lunch', 4)],
      goes: [
        { odds: (s) => 0.4 + s.you.skills.cunning / 40, does: [new Name('honour', 2), new Heat(-3)], ends: `You took {who.full} to the restaurant with the tablecloths and fed {who} the veal, and talked for two hours about your mother, the old country, the parish, and the bad men in other boroughs. The article ran on a Sunday under the headline A NEIGHBOURHOOD MAN. Your mother has it framed over the stove. She dusts it more than she dusts the saints.` },
        { does: [new Heat(6), outfitHeat(3)], ends: `You took {who.full} to lunch and talked for two hours, carefully, and picked up the cheque. The article ran on a Sunday. Every word was something you said, in an order you never meant. [a boss over him? Your boss read it at breakfast. Nothing has been said about it, and something is said about everything, so it was read twice.|Everybody you know read it at breakfast. Nobody has mentioned it, so they read it twice.]` },
      ],
    },
    editor: {
      is: 'refuse', say: `"Talk to the editor. Ink costs money. So does a front page."`, cost: 'cost', hint: `{cost}. The series may never run.`,
      goes: [
        { odds: 0.7, ends: `The editor had lunch with a man from a laundry company that wanted to advertise, generously, all year. The series on the men who really run the neighbourhoods was postponed, then lost, then never heard of. {who.full} covers traffic court now, and drinks {who.his} lunch at a place on the corner where nobody asks {who.him} anything.` },
        { does: [new Heat(4)], ends: `The editor took the advertising and ran the series anyway, a week later, with a paragraph added at the end about attempts to influence the newspaper. The paper kept the money, too. You would not have kept the money.` },
      ],
    },
    scare: {
      is: 'refuse', say: `"Somebody ought to tell this reporter how dangerous the neighbourhood gets after dark."`, hint: `It might work. If it does not, it is the story.`,
      does: [new Dread('who', 'threatened', 12)],
      goes: [
        { odds: 0.5, does: [new Name('menace', 2)], ends: `{who.full} came out of the office one night and found two large men leaning on a car, doing nothing. The next night they were back, doing nothing, and one of them was eating an apple. {who.full} asked to be moved to the sports desk by Friday, and got it.` },
        { does: [new Heat(12), outfitHeat(6), new Name('menace', 2)], ends: `{who.full} wrote that too. The two men, the car, the apple. It ran on the front page with a photograph of the car and the licence plate, which some genius at the paper thought was a nice touch. A detective came by the club the next day to ask whose car it was. Nobody could remember. Nobody ever can.` },
      ],
    },
    nothing: {
      is: 'refuse', say: `"No comment. Not now, not ever, not at my funeral."`, hint: `The story runs without your side of it. You are in it anyway.`,
      does: [new Heat(3)],
      ends: `The series ran over four Sundays. You are in the third one, in a paragraph that calls you "a figure well known on {street}". Your children read it. Your mother read it, and called your aunt, and your aunt called everybody. The man at the newsstand gives you your paper now with two fingers, like it might be hot.`,
    },
  },
});

const dirtyCop = scene('dirty_cop', {
  mood: 'tense', size: 0.65,
  formula: new Offer('cop'),
  stamp: 'THE LAW', art: 'telephone', every: 48, weight: (s) => (inLife(s.you) ? 1.6 : 0),
  cast: {
    cop: new Office(['detective'], { sex: 'm', optional: true }),
    real: new NotePart(({ w }) => ((w.cases ?? []).some((q) => q.outfit === w.people[w.player.charId].outfitId && q.phase !== 'closed') ? 1 : 0)),
    cost: costs(1500),
  },
  title: `A detective with something to sell`,
  words: `[cop? Detective {cop.name}|A detective from downtown] sat down next to you at the counter of a diner on the far side of the river, ordered the cherry pie, and while he waited for it said he knew where the microphones were, and whose telephones, and which of the men around you had been talking. Quiet, like he was asking you to pass the salt. He would tell you for {cost}. He ate the pie, all of it, with the crust. He left his telephone number on the back of the check.`,
  answers: {
    buy: {
      is: 'take', say: `"All right. Talk. And it better be worth the pie."`, cost: 'cost', hint: `{cost}. If he is selling the truth, it is worth more than that.`,
      goes: [
        { when: (s) => !!s.n('real'), odds: 0.75, does: [outfitHeat(-10), new Heat(-6), new Standing(3)], ends: `He told you three addresses and a name. The addresses were right. You had the rooms swept, and for a month the men in them talked about baseball and their wives' sisters, loudly, for whoever was listening. [a capo over him? The name you gave to your capo.|The name you passed on.] What happened to the name was not your business, and you did not ask.` },
        { odds: 0.4, does: [new Heat(8)], ends: `He told you three addresses and a name. None of it was true. A week later your conversation at the diner was quoted back to you, word for word, by a man from the District Attorney's office, who thought it was very funny. He did the voice.` },
        { ends: `He told you three addresses. Two were empty and one was a dentist. He had nothing. He needed the money, the bum. You could have him hurt. You think about it for a while, and then you have another piece of pie yourself.` },
      ],
    },
    own: {
      is: 'take', say: `"I don't buy information, friend. I buy detectives."`, hint: `A monthly envelope instead: a man of your own, on the inside.`,
      does: [(s) => { const d = s.p('cop'); if (d && d.died === undefined) { known(s.w, d); remember(s.w, d.id, s.you.id, { kind: 'debt', act: 'offered_bribe', w: 10 }); } }, outfitHeat(-4), new Pay('cost', 3)],
      ends: `An envelope goes to a mailbox in Ashgrove on the first of every month now. In return, now and then, the telephone rings at the club and a voice says the name of a street and hangs up. It has been right twice. Twice it paid for the whole year, and the man in the mailbox still wants a raise.`,
    },
    no: {
      is: 'refuse', say: `(Leave the check on the counter, and the number with it.)`, hint: `It may be a trap. It may not be.`,
      goes: [
        { when: (s) => !!s.n('real'), ends: `You left the check. Three months later a cleaning woman at one of your outfit's clubs found a microphone in the back room, behind the radiator, when she went after a dropped earring. It had been there since the spring. Everybody who ever talked in that room has been thinking about it since.` },
        { ends: `You left the check. He never called again. Maybe he was a straight crook with a pie habit. Maybe he was wearing a wire under the vest. You will think about that every time you eat pie.` },
      ],
    },
  },
});

const grandJury = scene('grand_jury', {
  mood: 'tense', size: 0.7,
  formula: EVENT,
  stamp: 'A SUBPOENA', art: 'court', every: 72, weight: (s) => (inLife(s.you) && year(s.w) >= 1930 ? 1.2 : 0),
  cast: { man: new Mates({ sex: 'm', also: (q) => q.rank !== 'associate' }) },
  title: `A subpoena`,
  words: `A man in a grey suit put a paper in your hand on the steps of the church, in front of your mother, in front of the priest, in front of a christening party. You are to appear before a grand jury on Tuesday and answer questions about {man.name}. You are not accused of anything, the paper says. You are a witness. In this neighbourhood, a witness is a man who may be getting ideas.`,
  answers: {
    fifth: {
      say: `"On the advice of counsel, I decline to answer." (Say it forty times.)`, hint: `Every time. The newspapers will count how many times.`,
      does: [new Esteem('man', 'stood_up', 8), new Heat(4), new Standing(2)],
      ends: `You declined to answer forty-one times, by the newspaper's count, and the newspaper put the number in a headline. The men at the club bought you drinks all night. One of them had it engraved on a cigarette lighter, 41, and now he lights everybody's cigarette whether they want it or not.`,
    },
    forget: {
      say: `"I don't recall."`, hint: `Your memory has always been terrible. A judge may take a view.`,
      does: [new Esteem('man', 'stood_up', 8)],
      goes: [
        { odds: 0.3, does: [(s) => jail(s.c, s.you, 1, 'contempt of court')], ends: `The judge took a view. Contempt of court. You are to sit in the House of Detention and work on your memory until the grand jury expires or you remember something, whichever comes first. The men at the club say it shows class. They send over cannoli on visiting day, and the guards eat them.` },
        { does: [new Standing(2)], ends: `You did not recall. You did not recall his first name, or where you met him, or whether you had ever met him at all. The prosecutor went red from the collar up. A woman in the second row of the jury had to cough into her glove.` },
      ],
    },
    lie: {
      say: `"Him? From church. A fine man. Lights a candle every Sunday."`, hint: `Perjury, if they can prove otherwise.`,
      does: [new Esteem('man', 'stood_up', 8)],
      goes: [
        { odds: 0.35, does: [new Heat(14)], ends: `You told them {man} was a fine man you knew from church. They had a photograph of the two of you at the track. Then they had a second photograph, and a third, from a different day, with the same hat. The prosecutor never said perjury. He just wrote it on his pad where you could read it upside down.` },
        { does: [new Heat(3), new Standing(2)], ends: `You said he was a fine man you knew from church, and kept on about the parish, the bazaar, the new roof, until the prosecutor begged you to stop. Nothing in the record contradicts you. A clerk in the back underlined it anyway, twice.` },
      ],
    },
  },
});

const wiretap = scene('wiretap', {
  mood: 'tense', size: 0.55,
  needs: ['people of his own'],
  formula: EVENT,
  stamp: 'A TELEPHONE CALL', art: 'telephone', every: 48, weight: (s) => (inLife(s.you) && year(s.w) >= 1928 ? 1.4 : 0),
  cast: { cost: costs(400), real: new ReasonPart({ '1': () => 6, '0': () => 4 }) },
  title: `The telephone`,
  words: `There is a click on the line at the club when you pick up, then a hum, like a man far away breathing through a straw. It has been there a week. Your sister says hers does it too, and your sister's line is only good for complaining about your brother-in-law. The telephone company says there is nothing wrong with the telephone. They said it very fast.`,
  answers: {
    sweep: {
      say: `"Get the little guy who knows about these things. Every wire in the building. Every one."`, cost: 'cost', hint: `{cost}. If there is something, you will know.`,
      goes: [
        { when: (s) => !!s.n('real'), does: [outfitHeat(-6)], ends: `The man who knows about these things found it in the junction box in the cellar, a little thing with wires, no bigger than a cigar. He left it where it was. Now you know which room not to talk in, and they don't know you know. He also found a dead mouse, and charged for that too.` },
        { ends: `The man who knows about these things went over every wire in the building and found nothing. He said that if they were any good, he wouldn't find anything. Then he charged you for the nothing, and for the ladder.` },
      ],
    },
    feed: {
      say: `"Good. Let them listen. We'll give them something to hear."`, hint: `A careful man could send them somewhere very far from where you are. Cunning {lawcunning}.`,
      goes: [
        { when: (s) => !!s.n('real'), odds: (s) => 0.4 + s.you.skills.cunning / 50, does: [outfitHeat(-10), new Heat(-4)], ends: `For a month you talked on that telephone about a shipment that did not exist, coming into a pier you never use, on a night you were all at a christening. On the night, forty agents stood on the pier in the rain until dawn, and one of them fell in. It was in nobody's newspaper. It was in every bar from here to the river.` },
        { when: (s) => !!s.n('real'), does: [new Heat(6)], ends: `You talked about a shipment that did not exist. Then, one night, tired, with a drink in you, you talked about one that did. Madonn'.` },
        { ends: `You talked for a month about a shipment that did not exist. Nobody came. Either nobody was listening, or whoever was listening is smarter than you, and you don't like that either.` },
      ],
    },
    stop: {
      say: `"Nobody says one word on a telephone again. Not hello. Not goodbye."`, hint: `Business slows down. Nobody goes to prison for a telephone call.`,
      does: [new Slight((s) => crew(s.w, s.you).slice(0, 2), 'kept_waiting', 1), spend(150)],
      ends: `From now on everything goes by hand and by mouth, in the back of a car or on a bench by the river in January. It is slow. The men complain about their feet. But nobody in your crew will ever sit in a courtroom and hear a tape of his own voice call the judge's mother a name.`,
    },
  },
});

const taxMan = scene('tax_man', {
  mood: 'tense', size: 0.7,
  formula: EVENT,
  stamp: 'THE TREASURY', art: 'paper', every: 96, weight: (s) => (s.you.wealth > price(s.w, 10000) && year(s.w) >= 1930 ? 1.5 : 0),
  cast: { cost: costs(2500), double: new SumPart((_c, x) => Number(x.cost) * 2) },
  title: `A letter from the Treasury`,
  words: `The letter is polite and very short, and that is never good. The Bureau of Internal Revenue would like to discuss your income for the last three years, and in particular how a {lawcalling} came to pay cash for {lawcar} and a house with a fountain. The agent's name is at the bottom. He has a reputation. Men who laughed at him are doing time in Atlanta, and they are not laughing.`,
  answers: {
    accountant: {
      say: `"Get me the accountant on Exchange Hill. The one who went to Harvard. The crooked one."`, cost: 'cost', hint: `{cost}. Papers will be found that explain everything.`,
      goes: [
        { odds: 0.8, does: [new Heat(-5)], ends: `Within a month the accountant from Exchange Hill produced two years of a laundry business you never knew you owned, with receipts, and a photograph of a delivery truck. The agent read every page, slowly, with a wet thumb. Then he closed the file and wrote something on the cover that you could not read upside down.` },
        { does: [new Heat(8)], ends: `The accountant produced two years of a laundry business. The agent produced the laundry, which has been a vacant lot with a goat on it since the war. The accountant has stopped returning your calls. His wife says he is in Florida. Nobody goes to Florida in this weather.` },
      ],
    },
    pay: {
      // twice the sum
      say: `"Pay what they say I owe. Penalties too. Send the man a fruit basket."`, cost: ['cost', 0.5], hint: `{double}. Expensive, final, legal.`,
      does: [new Heat(-10)],
      ends: `You paid. The agent shook your hand, which surprised you both, and said he wished more men in your line of work understood arithmetic. You are now a taxpayer in good standing, with a receipt. The men at the club have not stopped laughing. One of them asked to see the receipt and then kissed it.`,
    },
    fight: {
      say: `"Let them prove it. Let them come up with a number."`, hint: `They prove things for a living.`,
      goes: [
        { odds: 0.4, does: [(s) => jail(s.c, s.you, 2, 'tax evasion')], ends: `They proved it, with a chart. Two years for tax evasion. Not for the things you did. For not giving the government its cut of the things you did. The men at the club say it is the most respectable thing that ever happened to anyone they know, and they are going to send you a cake with a file in it. As a joke.` },
        { does: [new Heat(10)], ends: `They couldn't prove it. This time. The agent wrote you a polite letter saying the matter was closed for now. He underlined "for now." He used a ruler.` },
      ],
    },
  },
});

export const PAPER_CARDS = [reporter, dirtyCop, grandJury, wiretap, taxMan];
