// The five kinds of evening: where each is held, the parts of the room, how it looks when the player walks in, how he is
// received, and what goes on in the background. The halls and parlours are the city's own and stay the same for a people.
import type { Heritage, Person, Room, World } from '../types';
import { dateOf, yearOf } from '../calendar';
import { feel, hatred, isAlive, P, type Ctx } from '../world';
import { first, he, him, his, nm } from '../text';
import { sum } from '../talk/places';
import { cleric, registerRooms, type RoomDef, then, turns } from './kit';

const yr = (w: World) => yearOf(w.day);
type By = Partial<Record<Heritage, string[]>> & { default: string[] };
const by = (t: By, h: Heritage) => t[h] ?? t.default;

const HALL_OLD: By = {
  italian: ['the Sons of Ravenna hall, over the bank', "the upstairs room at Vitale's"], irish: ['the Hibernian Hall', "the long room over Murtagh's"],
  jewish: ['the Royal Paradise, second floor', 'the hall over the Royal Dairy'], black: ['the Carver Lodge ballroom', 'the church hall, with the folding doors open'],
  chinese: ['the Peking Pavilion, both floors', 'the association hall on Doyers Bend'], default: ["the Terrace Room at the Delmonte", 'the Odd Fellows hall'],
};
const HALL_NEW: By = {
  italian: ['the Villa Fortuna, which has a fountain', 'the Casa Bellini, out by the parkway'], irish: ['the Shannon Terrace, off the parkway', 'the Hibernian Hall, with the new floor'],
  jewish: ['the Crystal Room, under nine chandeliers', 'the Paradise Manor, out on the boulevard'], black: ['the Carver Lodge ballroom', 'the Blue Room at the Majestic'],
  chinese: ['the Golden Lotus, all three floors', 'the Jade Terrace, eighty tables'], default: ['the Terrace Room at the Delmonte', 'a hall on the parkway with a waterfall in the lobby'],
};
const PARLOUR: By = {
  italian: ["Farrugia's parlour, on the avenue", "Scarpaci and Sons, in the room with the good carpet"], irish: ["Carmody's, two doors from the saloon", 'the front parlour at the house'],
  jewish: ['the house, with the mirrors covered'], black: ["Baxter and Daughter, on the corner", 'the church, with the doors open'], chinese: ['the association hall, hung with white paper'],
  default: ["Harkness and Son"],
};
export const hall = (w: World, h: Heritage, n: number) => { const t = by(yr(w) >= 1952 ? HALL_NEW : HALL_OLD, h); return t[n % t.length]; };
export const parlour = (w: World, h: Heritage, n: number) => { void w; const t = by(PARLOUR, h); return t[n % t.length]; };

const lab = (s: string) => () => s;
const warm = (w: World, x: Person, me: Person) => (hatred(w, x.id, me.id) >= 18 || feel(w, x.id, me.id).affection <= -8 ? -1 : feel(w, x.id, me.id).affection >= 18 ? 1 : 0);
const isJewish = (w: World, r: Room) => P(w, r.host)?.heritage === 'jewish';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "My wife", if there is one. */
const spouse = (w: World, h: Person, or: string) => (isAlive(P(w, h.spouse)) ? (h.sex === 'm' ? 'my wife' : 'my husband') : or);
const lad = (me: Person) => (me.sex === 'm' ? 'him' : 'her');

const wedding: RoomDef = {
  kind: 'wedding', turns: 7, hours: 4, host: 'top', door: 'bar', aside: 'the yard behind the kitchen',
  spots: [{ key: 'top', label: lab('The top table') }, { key: 'floor', label: lab('The dance floor') }, { key: 'band', label: lab('The tables by the band') }, { key: 'bar', label: lab('The bar') }, { key: 'yard', label: lab('Outside, with the cigars') }, { key: 'kitchen', label: lab('The passage to the kitchen') }],
  scene: (c, _me, r) => {
    const { w } = c, a = P(w, r.about[0]), b = P(w, r.about[1]), h = P(w, r.host);
    const bride = a?.sex === 'f' ? a : b, groom = a?.sex === 'f' ? b : a, y = yr(w), of = h?.heritage;
    return turns(c, 'wedding', [
      `The bride was twelve minutes late, and ${h ? first(h) : 'her father'} counted every one of them on ${h ? his(h) : 'his'} watch. That was at eleven. Now it's gone three, there are a hundred and forty people in ${r.at}, and somebody's uncle has found an accordion.`,
      `You could hear it from the corner. Inside, the band was playing something fast for the old people, and the old people were winning. There was a cake with a bridge on it, and a small bride and a small groom on the bridge.`,
      `They'd put paper lilies on everything that stood still. ${bride ? first(bride) : 'The bride'} had cried, and laughed, and eaten nothing since Thursday. ${groom ? first(groom) : 'The groom'} was holding ${groom ? his(groom) : 'his'} own elbows so as to have something to hold.`,
      `Two families, and an aisle of carpet between them that nobody had crossed yet but the waiters. The children had gone under it. You could see the tablecloths move.`,
      of !== 'jewish' && of !== 'chinese' && `The church had gone on for an hour and a half, and everybody had come straight on from it with their knees still hurting. There was a line for the bar before there was a bar.`,
      !!h && `${first(h)} stood at the door of ${then(r.at)} and shook hands with everybody who came in, and with a waiter, twice.`,
      `It had rained on them on the steps, and people said that was luck. It had rained on the cake as well. They'd turned it round so the good side was to the room.`,
      h?.rank === 'boss' && `There were four men on the pavement who weren't guests and weren't coming in. They had on good shoes. One of them held the door for you, and looked at your hands.`,
      of === 'jewish' && `They'd broken the glass at four and danced ever since. The bride and the groom were up on two chairs over everybody's heads, with a napkin between them, holding on with the other hand.`,
      of === 'chinese' && `Eleven courses, and they were at the fish. The bride had changed her dress for the third time. There was a bottle of brandy on every table, and every table stood up and shouted when she came round.`,
      of === 'black' && `The choir had come on from the church and hadn't taken their robes off, and the trio had stopped trying to lead. People were fanning themselves with the programme.`,
      of === 'irish' && `They'd got the breakfast over by two, and the speeches by three, and the priest up on a chair to sing by half past.`,
      y >= 1965 && `The tables had numbers on them, and the numbers had caused trouble. ${bride ? first(bride) : 'The bride'} had a train that needed two cousins to steer.`,
      y >= 1985 && `There was a man with a video camera on his shoulder going from table to table and asking people to say something. They put down their forks and said that they wished them well.`,
      y < 1945 && `They were married from the house, and the whole block had been let in to see the presents. A policeman's wife was standing by the silver. Then everybody walked to the hall behind the band, in the road, and the trolley had to wait.`,
    ]);
  },
  greet: (c, h, me, r) => {
    const { w } = c, n = warm(w, h, me), f = me.first;
    if (r.gave === 3 && n >= 0) return turns(c, `${r.kind}fat`, [`Look at this. Look what ${f} did. No, put it away, ${spouse(w, h, 'my sister')} will faint.`, `You're out of your mind, you know that? Sit up here. Somebody move my brother.`]);
    return n > 0 ? turns(c, 'wed+', [`Don't kiss me, I've been crying. All right, kiss me.`, `I put you a long way from my uncle. You're welcome.`, `You came! ${f} came! Somebody get ${lad(me)} a plate, look at ${lad(me)}, nothing but wrists!`, `There ${me.sex === 'm' ? 'he' : 'she'} is. I said to them, don't start the soup, ${f}'s not here. They'd started the soup.`])
      : n < 0 ? turns(c, 'wed-', [`Well. Everybody's here, then.`, `You'll find there's plenty to drink.`, `I didn't think you'd come. Well. There's a chair somewhere.`, `You found it, then. Mind the cake.`])
        : turns(c, 'wed0', [`That's my brother-in-law. Don't sit near him, he's in insurance.`, `It's costing me $${sum(w, 1400).toLocaleString('en-US')}, and they've both got colds.`, `Is it raining? They said it wouldn't. Go in, go in.`, `Get something in your hand. Nobody trusts a ${me.sex === 'm' ? 'man' : 'woman'} at a wedding with nothing in ${his(me)} hand.`, `Good of you to come. Eat something. It's paid for, God help me, so eat something.`, `You know everybody? You know everybody. If you don't know them, they're from the other side.`]);
  },
  air: (w, r) => ['The band played the one that everybody knows, and an old man who had been asleep got up and did all the steps.', 'A tray went over in the passage. There was a cheer, and then a slap.', "The bride's shoes were under a chair by the wall. The bride was not in them.", 'Somebody has let the children have coffee.', yr(w) >= 1946 ? 'The photographer has asked three different women to be the mother of the bride.' : `${cap(cleric(P(w, r.host)))} is on his fourth plate, and is blessing the fifth.`, 'Two cousins from out of town are dividing up the centrepieces.',
    'Somebody has put a hat on the cake.', 'Two uncles are arm-wrestling among the coffee cups, and each is pretending not to try.', 'The flower girl has been bought off with a second piece of cake, and is open to a third.', 'A very old man is asking every woman in the room to dance, in order, table by table.',
    'There is one shoe in the middle of the dance floor, and people are dancing round it.', 'Somebody asked for a tune the band did not know, and is singing it to them.', 'The men by the door all looked up together, and all looked down together.', 'The waiter has told table nine that there is no more of the veal. Table nine has asked to see the kitchen.'],
  coats: () => ['They were folding the tables up by the door, with people still at them.', 'The band had packed up all but the drum, and the drummer was asleep on it.', 'There was a line for the coats, and a woman crying in it, happily, into somebody else\'s.',
    'The two of them went out under the rice with their heads down. He got it in the eye.', 'Children were being carried out over shoulders, with their shoes in somebody\'s pocket.', 'A woman was going round the tables with a paper bag, for the dog.', 'The last waiter stood by the light switch with his hand on it.'],
};

const wake: RoomDef = {
  kind: 'wake', turns: 5, hours: 3, host: 'front', door: 'rows', aside: 'the alley at the side',
  spots: [{ key: 'front', label: (w, r) => (isJewish(w, r) ? 'The low chairs' : 'Up at the front') }, { key: 'rows', label: (w, r) => (isJewish(w, r) ? 'The front room' : 'The folding chairs') }, { key: 'back', label: lab('The back of the room') }, { key: 'steps', label: lab('Out on the steps') }, { key: 'kitchen', label: lab('Downstairs, with the food') }],
  scene: (c, _me, r) => {
    const { w } = c, d = P(w, r.about[0]), h = P(w, r.host);
    if (!d) return 'The lilies got to you before the family did.';
    if (h?.heritage === 'jewish') return turns(c, 'shiva', [`You washed your hands from the jug on the step and went in. ${first(h)} was on the low stool with a torn lapel, being told a story about ${first(d)} and a goose, and was very nearly smiling.`, `The mirrors were covered and the door was on the latch. You don't knock. The family sat on the low chairs in their stockings, and people came up and said nothing, and sat, and it was the right thing to have said.`, `Somebody had brought a kugel, and somebody else had brought a kugel. ${first(d)}'s chair was where it always was. People walked round it.`]);
    const shut = d.killer !== undefined, of = h?.heritage;
    return turns(c, 'wake', [
      `You could tell the place from the corner by the men standing outside it with their hats on the backs of their heads, talking about something else.`,
      `They'd put ${first(d)} in the room with the good carpet. There was a line, and it moved up a step at a time, and at the front of it people didn't know what to do with their hands.`,
      `Fifty-one baskets of flowers had come, and ${h ? first(h) : 'somebody'} had stood them in order of who had sent them. Nobody mentioned the order. Everybody walked along it.`,
      of === 'irish' && !shut && `They had ${first(d)} in the front parlour with the window open at the top, to let ${him(d)} out, and a glass on the sill in case ${he(d)} was in no hurry.`,
      of === 'black' && `The ladies of the burial society had the door, in white, with gloves on. They had you by the elbow and into a seat before you'd got your hat off. Somebody was humming, and then it was a good many people.`,
      of === 'chinese' && `There was white paper over the mirrors, and the sons were in hemp. There was incense enough to make your eyes run, so nobody had to explain theirs.`,
      shut && `There were two policemen across the road for the licence plates, and a third one inside. He'd known ${first(d)} at school. He signed the book, and he put his real name.`,
      `The lilies got to you before the family did. ${shut ? `The lid was closed, and nobody mentioned it.` : `${first(d)} was up at the front in a suit ${he(d)} had worn twice, with ${his(d)} hands arranged by a stranger.`} There were forty folding chairs, and nobody in the first row but blood.`,
      `There was a book by the door with a pen on a string. You signed it under a judge, and over a man you'd have sworn was dead himself.`,
      `Somebody had stopped the clock. The women were at the front and the men were at the back, and the food was downstairs, where most of the talking was.${shut ? ` The lid was down. It had a photograph of ${first(d)} on it, from before.` : ''}`,
      `“Doesn't ${he(d)} look well,” a woman said, to the wreath. ${first(d)} ${shut ? `was under a closed lid with a great deal of brass on it` : `had never looked well a day in ${his(d)} life, and had been proud of it`}.`,
    ]);
  },
  greet: (c, h, me, r) => {
    const { w } = c, n = warm(w, h, me), d = P(w, r.about[0]), D = d ? he(d) : 'he';
    if (r.gave === 3 && n >= 0) return turns(c, `${r.kind}fat`, [`I opened it. I shouldn't have opened it here. God bless you, I had to sit down.`, `That's too much. ${D === 'he' ? 'He' : 'She'}'d have sent it back. I'm not sending it back.`]);
    return n > 0 ? turns(c, 'wake+', [`Sit with me a minute. You don't have to say anything. Everybody keeps saying something.`, `You. Good. Talk to me about something else.`, `${D === 'he' ? 'He' : 'She'}'d have liked it that you came. ${D === 'he' ? 'He' : 'She'}'d have said you were late.`, `You're cold. You've got cold hands. Go down and have something hot, I mean it, go down.`])
      : n < 0 ? turns(c, 'wake-', [`${D === 'he' ? 'He' : 'She'} used to mention you. I'll leave it at that${isJewish(w, r) ? '' : `, with ${d ? him(d) : 'him'} lying there`}.`, `You've got your nerve. ${isJewish(w, r) ? 'There\'s a chair.' : 'Sign the book.'}`, `I saw you come in. I'd like it if you stood at the back.`])
        : turns(c, 'wake0', [`There's a lot of people. ${D === 'he' ? 'He' : 'She'}'d have hated it.`, `I keep looking round to tell ${d ? him(d) : 'him'} who's here.`, d?.killer !== undefined && `It was quick. Everybody keeps telling me how quick it was.`, `Thank you for coming. There's coffee downstairs.`, `You knew ${d ? him(d) : 'him'}? Everybody knew ${d ? him(d) : 'him'}. I'm finding out who.`]);
  },
  air: (w, r) => ['An old woman you did not know was crying harder than the family. It turned out she was in the wrong room.', 'Somebody laughed on the stairs, and stopped, and could be heard to go on stopping.', 'The men at the back have got on to horses.', `${cap(cleric(P(w, r.host)))} looked at his watch behind ${isJewish(w, r) ? 'the coffee urn' : 'the lilies'}.`, 'A child asked in a clear voice when he was going to get up.', isJewish(w, r) ? 'They are one short for the prayers, and a boy has been sent down to the street for a tenth man.' : 'They are running out of chairs, and the undertaker is counting heads with a pencil.',
    'A man has fallen asleep sitting up with his hat on his knees, and is being allowed to.', 'Somebody has started the prayers again, and the ones who had just sat down are getting up.', isJewish(w, r) ? 'Another platter has come. They have started putting them on the bed.' : 'A wreath has come with the wrong name on the ribbon. A boy is picking the letters off.', 'Two sisters are having an argument in whispers, about a ring.',
    'People are telling each other where they were when they heard.', 'Somebody opened a window, and somebody shut it.', isJewish(w, r) ? 'The telephone is ringing in the hall, and nobody is going.' : 'The telephone is ringing in the undertaker\'s office, and nobody is going.'],
  coats: (w, r) => [isJewish(w, r) ? 'The candle would burn for the week. They left it, and went round putting out the lamps.' : 'The undertaker had begun turning off the lamps, one side at a time, with great tact.', 'By nine there was nobody left but blood, and a man asleep.', 'You took your hat from a row of hats that were all the same hat.', 'They let the family have the last ten minutes. Everybody else stood on the pavement and lit up.', 'Outside it was an ordinary evening. A boy was bouncing a ball against the wall.', 'Somebody had left an umbrella, and nobody would say whose.'],
};

const feast: RoomDef = {
  kind: 'feast', turns: 6, hours: 4, host: 'tables', door: 'church', aside: 'a doorway, off the street',
  spots: [{ key: 'church', label: lab('The church steps') }, { key: 'tables', label: lab('The long tables') }, { key: 'wheel', label: lab('The wheel, and the sausage stand') }, { key: 'band', label: lab('Under the bandstand') }, { key: 'corner', label: lab('The corner, by the parked cars') }],
  scene: (c, _me, r) => turns(c, 'feast', [
    `You could hear the band from the car line. They knew four tunes and had got to the third. Everything in ${r.at} that could be fried was being fried.`,
    `They had the saint stopped at the corner of ${r.at}, because the wires were too low for his halo. There were eight men under him, and a ninth up a ladder with a broom.`,
    `Some of the old women were going up to the church on their knees, and some of the boys were going up after them on theirs, for a bet.`,
    yr(c.w) >= 1968 && `Half of them had come in from the suburbs. They'd brought the children to see the window they used to live behind. There was somebody else's rug hanging out of it.`,
    `They'd carried the saint out at noon with the money pinned on him, and by dark he had more on than anybody who was carrying him. There were lights from one end of ${r.at} to the other, and you could smell it in the next parish.`,
    `Nine hundred people, and one street. The children had been sick once already and had gone back for more. Up on the bandstand a very small man was singing a very large song.`,
    `The saint was back on the church steps with his hand up and the bills lifting on him in the wind. A boy had been put there with a rolled newspaper to see to it that they all stayed on.`,
  ]),
  greet: (c, h, me, r) => {
    const { w } = c, n = warm(w, h, me);
    if (r.gave === 3 && n >= 0) return turns(c, `${r.kind}fat`, [`They saw that. The whole street saw what you pinned on him. You'll never pay for a sausage again.`, `Holy God, you'll tear his robe.`]);
    return n > 0 ? turns(c, 'feast+', [`I've kept you a place, and I've had to hit two people.`, `You've got sugar on you. You've been here a minute. How have you got sugar on you?`, `Here, here, sit, they're holding me a table and there's nobody at it but ${isAlive(P(w, h.spouse)) ? 'my mother-in-law' : 'a priest'}!`, `Eat that. Don't ask. It's better before you know.`])
      : n < 0 ? turns(c, 'feast-', [`I'd heard you were busy.`, `It's a public street. I can't stop you.`, `Oh. You. Well, it's the saint's day, so good evening.`])
        : turns(c, 'feast0', [`Did you see him go by? He looked at me. I'm telling you, he looked right at me.`, `Buy a ticket. Don't buy it off him, buy it off her.`, `Every year I say it's too much, and every year it's more.`, `You want to try your luck on the wheel, wait until the fat fellow's on it. He can't see the brake.`]);
  },
  air: (w) => ['The wheel came up on nine, and nobody had nine, and nobody has ever had nine.', yr(w) >= 1950 ? 'A blown fuse took out half the lights, and there was a good deal of kissing before they came on again.' : 'One of the lamps went out, and there was a good deal of kissing before it was lit again.', 'The priest is dealing cards for charity. The charity is well ahead.', 'A greased pole has been put up with a ham at the top. The ham is winning.', 'The small man has started the large song again from the beginning.', 'Somebody\'s grandmother has been carried out into the street on her own armchair, and is receiving people.',
    'A boy has won a goldfish, and has asked a policeman to hold it.', 'The saint went past again. The women threw kisses and the men took their hats off, and one of them felt for his wallet.', 'There is a line outside the fortune-teller, and it is all men.', 'The clams have run out, and a man is making a speech about it.', 'Somebody is frying something in the road on the lid of a dustbin, and has drawn a crowd.'],
  coats: () => ['They were letting the lights down, a string at a time, and the street was coming back up underneath.', 'The saint had gone in. Two men were sitting on the steps with a cash box and a pencil.', 'It rained a little at the end, and nobody minded, and the paper lanterns ran on to people\'s shoulders.', 'The street cleaners had come round the corner with their hoses, and stood there with their caps off until the church door was shut.', 'You walked home eating something. It was one o\'clock, and people were still at their windows.'],
};

const house = (w: World, r: Room) => { const h = P(w, r.host); return h ? nm(h) : 'the old man'; };
const feastName = (w: World, h?: Person) => {
  const m = dateOf(w.day).m;
  if (h?.heritage === 'jewish') return 'Passover'; if (h?.heritage === 'chinese') return 'the New Year';
  return m === 11 ? 'Christmas' : 'the holiday';
};
const table: RoomDef = {
  kind: 'table', turns: 7, hours: 4, host: 'long', door: 'front', aside: 'the back porch',
  spots: [{ key: 'long', label: lab('The long table') }, { key: 'front', label: (w, r) => { const h = P(w, r.host); return h?.heritage === 'jewish' || h?.heritage === 'chinese' ? 'The front room' : 'The front room, by the tree'; } }, { key: 'kitchen', label: lab('The kitchen') }, { key: 'stairs', label: lab('The stairs') }, { key: 'study', label: lab('The room with the door shut') }],
  scene: (c, _me, r) => {
    const { w } = c, h = P(w, r.host), H = house(w, r);
    if (h?.heritage === 'jewish') return turns(c, 'seder', [`They'd got as far as the plagues. Everybody had a finger in the wine, and ${H} was going round the table with ${his(h)} eyes to see that nobody skipped one.`, `Twenty-six people, and the youngest asked the four questions and was told to speak up. ${H} sat at the head of it on a pillow and corrected the Hebrew.`, `There was a chair for Elijah and there was somebody's coat on it. ${H} made them move the coat.`]);
    if (h?.heritage === 'chinese') return turns(c, 'newyear', [`Nobody had said the word for four, or death, or broom, since midnight. ${H} gave you an envelope with a new note in it, and you gave ${him(h)} one, and they were the same.`, `There was a fish with its head on, pointing at ${H}, and nobody was to turn it over. A child explained this to you, severely.`, `There were tangerines on every flat thing in the house, and red envelopes, and nobody was allowed to sweep. ${H} had a chair by the door so as to see who came, and in what order.`]);
   
    return turns(c, 'table', [
      h?.heritage === 'irish' && `There was a ham you could've sat on. ${H}'s chair was the one with arms. Nobody had ever been told so, and nobody had ever sat in it.`,
      h?.heritage === 'black' && `They'd pushed two tables and a door together and put one cloth over all of it. ${H} said the grace, and it had most of the street in it by name. The greens went cold. Nobody minded.`,
      `There was a row of hats in the hall, in order of who had come first, and every man who came in read it like a newspaper.`,
      yr(w) >= 1950 && `There were eleven cars in the road with their noses all the same way. The children had been put in the basement with a film, and you could hear them not watching it.`,
      h?.heritage === 'italian' ? `Seven kinds of fish, and a chair for everybody, and four of the chairs didn't match. ${H} sat at the head of it and let them all come to ${h ? him(h) : 'him'}. The windows had steamed over by six.` : `There was a goose, and a second goose, in case. ${H} carved, and everybody watched to see who got the first slice.`,
      `There were coats on the bed and coats on top of the coats. The house was too hot and smelled of oranges and wet wool. You were handed a glass by somebody's wife before you had your scarf off.`,
      `Every man who mattered had come, and had brought his children to prove it. The presents made a pile on the piano, and people were reading the cards.`,
    ]);
  },
  greet: (c, h, me, r) => {
    const { w } = c, n = warm(w, h, me), day = feastName(w, h);
    if (r.gave === 3 && n >= 0) return turns(c, `${r.kind}fat`, [`${cap(spouse(w, h, 'my sister'))} is showing it to people. You've made trouble for every man in this house.`, `What did you do, rob somebody? Don't answer that. Sit here.`]);
    return n > 0 ? turns(c, 'table+', [`Give me that face. Look at it. Who's feeding you?`, `This one sits by me. I don't care who's sitting there. Is it my brother? Move my brother.`, `Sit, sit. Not there. There, next to me. Move up, ${me.sex === 'm' ? "he's" : "she's"} thin.`, `You're here. Good. Now it's ${day}.`])
      : n < 0 ? turns(c, 'table-', [`I said to ask everybody, and they asked everybody.`, `You came. ${cap(spouse(w, h, 'somebody'))} set a place, so there's a place.`, `It's ${day}. I'm in a good mood until ten o'clock.`])
        : turns(c, 'table0', [`Take your coat off, you look like you're serving a summons.`, `Who let you stand there? Somebody get a chair. Get the one from the bathroom.`, `You're late. You're not late. I've been sitting here since four.`, `Have you eaten? That isn't a question. Have it again.`, isAlive(P(w, h.spouse)) ? `Say hello to ${spouse(w, h, '')}. Then say it again, ${h.sex === 'm' ? 'she' : 'he'} likes to be told twice.` : `Sit where you like. Not there. Not there either.`]);
  },
  air: (w, r) => ['Somebody has been sent to the cellar for more chairs, and has been gone some time.', 'Two of the children have been found asleep in the coats.', 'An old woman in the good chair asked who you belonged to, and was told, and asked again.', 'A plate came round with something on it that nobody could name, and everybody took one.', yr(w) >= 1955 ? 'The television is on in the front room with the sound down, and nine men are watching a choir.' : 'Somebody is picking out a tune on the piano with one finger, and has got it wrong in the same place six times.', 'The women have closed the kitchen door. There is a lot of laughing behind it.',
    'The dog has got something large out of the kitchen and under the table, and everybody has lifted their feet.', 'A child has been stood on a chair to sing, and will not, and now will not get down.', 'There is a fight going on in the kitchen about how long to leave it in.', 'Somebody has broken a plate, and has been told in a certain voice that it does not matter.', 'The men have undone one button each.', 'There was a knock at the door, and everybody stopped, and it was an aunt.'],
  coats: (_w, _r) => ['They found your coat at the very bottom, with a child on it.', 'It had snowed on the cars. Men were standing in the road being quiet, with their breath going up.', 'You were given a parcel at the door, tied with string, still warm.', 'Everybody said goodnight in the hall for forty minutes, and then again on the step.', 'There were walnut shells all the way down to the gate.', 'Somebody had been put to bed on two chairs. They left the light on in the kitchen.'],
};

const party: RoomDef = {
  kind: 'party', turns: 7, hours: 3, host: 'bar', door: 'bar', aside: 'the fire escape',
  spots: [{ key: 'bar', label: lab('The bar') }, { key: 'tables', label: lab('The tables') }, { key: 'piano', label: lab('Round the piano') }, { key: 'cards', label: lab('The card table, in the back') }, { key: 'stairs', label: lab('The back stairs') }],
  scene: (c, me, r) => { void r; return turns(c, 'party', [
    `You'd told them nine o'clock. At half past eight there were six of them on the stairs, and one of them had brought his mother.`,
    `They'd come to see who else would come. You stood at the top of the stairs in your good ${me.sex === 'm' ? 'suit' : 'dress'} and watched them look past you, one after another, and count.`,
    `The ice had come, and the fish had come. The man who was meant to play had come last night by mistake, and stayed.`,
    `By ten there was a coat on every hook and a coat on every coat. You couldn't have got another man in with a shoehorn, and there were more of them on the stairs.`,
    `You'd paid for a trio and got four men, and the fourth played better than the other three. By nine they were two deep at the bar, and people had stopped looking at the door to see who else was coming.`,
    `The first hour was nobody but the ones who are always early. Then all of them at once, up the stairs, in their good coats, stamping. ${me.sex === 'm' ? 'You had a flower in your buttonhole that somebody had put there and that you could not get out.' : 'Three women had come in the same dress, and were handling it well.'}`,
    `There was enough food for twice the number, and that's the right amount. A man you had never met told you what a fine host he was, and shook your hand.`,
  ]); },
  greet: () => '',
  air: () => ['The fourth man at the piano has taken his jacket off, and then his collar.', 'Somebody has started the story about the goat. It goes better every year, and is less true.', 'A glass broke, and four people said that it was good luck, and one asked what it cost.', 'They have begun singing on the stairs.', 'The ice has run out. Somebody has gone for ice, and somebody has gone to look for him.', 'Somebody asked whose party it was, and somebody pointed at you.', 'The neighbours sent up to complain. They have been given a drink.', 'A man is dancing with the coat stand, and it is going well.', 'The cook has come out to see who sent back the fish.', 'There is a policeman at the bottom of the stairs. He has been brought a sandwich.'],
  coats: () => ['The last of them went down the stairs holding on to each other and the wall.', 'You found a hat, an earring, half a cigar and a man, and sent the man home.', 'You sat down in the middle of it with your shoes off. It looked like the scene of something.', 'One of them shook your hand twice, and called you by your father\'s name.', 'The piano was shut, and there was a plate on it with one olive.', 'They went off down the street singing, and you could hear them for four blocks.'],
};

registerRooms([wedding, wake, feast, table, party]);
